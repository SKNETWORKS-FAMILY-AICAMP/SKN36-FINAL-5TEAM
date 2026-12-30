"""⑥ 단비 응답: Claude가 후보 안에서 고르고 말을 쓴다. 실패하면 미리 쓴 대사로 답한다.

한 번에 하나만 건넨다. 숲길의 작품이 먼저라 구절이 기본이고, 책은 책을 부탁했거나 맞는 구절이 없을 때 건넨다. 둘이 함께 나오면 서로 다른 작품이라 오류처럼 보인다.
주인장의 서가와 위기 신호에서는 책과 구절을 함께 건넨다."""
import random
import re
import time
from difflib import SequenceMatcher
from concurrent.futures import TimeoutError as FutureTimeout

from django.conf import settings

from .. import lines, llm, privacy, rules
from ..state import State, llm_pool, trace
from . import books as book_agent
from . import quote as quote_agent


def _prompt(text, feel, crisis, maybe, books, quotes, drink_name, season, night, weather):
    out = [f"계절: {season}, {'밤' if night else '낮'}", f"서가: {rules.SHELVES[feel['shelf']]}"]
    if feel["label"] and feel["source"] == "model":
        out.append(f"감정 분석: {feel['label']} (확신도 {feel['confidence']})")
    out += [f"위기 단계: {'살펴보기' if maybe else crisis}", f"되묻기: {'예' if feel['ask_again'] else '아니요'}", f"함께 나가는 음료: {drink_name}"]
    if weather in lines.WEATHER_SAY:
        out.append(f"날씨: {'비' if weather == 'rain' else '눈'}")
    if not crisis and (rules.ASK_BOOK.search(text) or not quotes):
        out.append("손님이 책을 부탁함: 책을 골라")
    elif not crisis:
        out.append("손님이 책을 부탁하지 않음: 구절을 골라")
    out.append("\n책 후보")
    out += [f"{i}. 『{b['title']}』 {b['author']} - {b['summary']}" for i, b in enumerate(books, 1)]
    out.append("\n구절 후보")
    out += [f"{i}. {q['work']}, {q['author']}: {q['text']}" for i, q in enumerate(quotes, 1)] or ["없음"]
    safe = privacy.mask_private(text)[0].replace("<", "〈").replace(">", "〉")
    return "\n".join(out) + f"\n\n<손님의 말>\n{safe}\n</손님의 말>"


NAMED = re.compile(r"([가-힣]{2,4}|[A-Za-z]+ [A-Za-z]+)\s?(?:시인|작가|소설가|선생)")


def _spoken(say, number, quotes):
    """단비의 말이 고른 구절이 아니라 다른 구절을 이야기하면, 말한 쪽의 번호로 바꾼다. 겹치는 글자 토막(세 글자 이상)의 길이로 견준다."""
    chosen = quotes[number - 1]
    if chosen["author"] in say or chosen["work"] in say:
        return number
    bare = lambda t: re.sub(r"[^가-힣]", "", t)
    said = bare(re.sub(r"^.*?[.!?]\s+", "", say))  # 첫 문장은 손님의 말을 받아 준 것이라 뺀다

    def shared(q):
        return sum(m.size for m in SequenceMatcher(None, bare(q["text"]), said, autojunk=False).get_matching_blocks() if m.size > 2)

    best = max(range(1, len(quotes) + 1), key=lambda i: (shared(quotes[i - 1]), i == number))
    return best if shared(quotes[best - 1]) >= max(6, shared(chosen) + 3) else number


def _wrong_author(sentence, quote):
    """다른 사람을 이 구절의 작가라고 말한 문장인지. 남의 글로 소개하면 작가님께 큰 실례다."""
    names = set(NAMED.findall(sentence)) | set(re.findall(r"(?<![가-힣])(이상|이란)의\s", sentence)) | {n for n in quote_agent.author_names() if n in sentence}
    return any(n not in quote["author"] for n in names - {"이", "그"})


def _check(ans, books, quotes, crisis):
    """단비의 말이 규칙을 지켰는지 보고, 위기 단계를 마지막으로 정한다. 건네지 않는 작품의 제목을 말해도 어긋난 것이다. 어긋나면 다시 부르지 않고 미리 쓴 대사로 바꾼다."""
    number = ans["quote"] if 1 <= ans["quote"] <= len(quotes) else 0
    if not 1 <= ans["book"] <= len(books) and not number:
        raise llm.LLMError("book_range")
    say = re.sub(r"(마침\s)?후보 (중에서는?|가운데서?는?)\s", "", " ".join(ans["say"].split()))
    say = re.sub(r"후보 (중|가운데)에는", "서가에는", say)
    if not say:
        raise llm.LLMError("empty")
    if ans.get("cut") and crisis and "109" not in say:  # 답이 끊기면서 109 문장이 떨어져 나갔을 수 있다
        raise llm.LLMError("truncated")
    if ans.get("care") or "109" in say:  # 규칙이 놓친 위기를 Claude가 읽었으면 그 답을 살리고 위기로 다룬다
        crisis = 2
    if any(label in say + ans["why"] for label, _ in privacy.PRIVATE):
        raise llm.LLMError("mask_label")
    book = books[ans["book"] - 1] if 1 <= ans["book"] <= len(books) else books[0]
    names = {book["title"], re.sub(r"^\(.*?\)\s*", "", book["title"])}
    if number and not crisis:  # 구절을 건네면서 책도 권했으면 책을 말한 문장만 덜어 낸다. 화면에는 구절만 나오기 때문이다
        number = _spoken(say, number, quotes)
        writer = quotes[number - 1]["author"]
        if len(writer) > 2:  # "김윤동주"처럼 이름 앞에 다른 글자를 붙여 말하면 바로잡는다
            say = re.sub(rf"(?<![가-힣])[가-힣]{writer}", writer, say)
        kept = [x for x in re.split(r"(?<=[.!?])\s+", say) if not any(n in x for n in names - {quotes[number - 1]["work"]}) and not re.search(r"책(을|도|이에요|이|은|한)", x) and not _wrong_author(x, quotes[number - 1])]
        if not kept:
            raise llm.LLMError("quote_unsaid")
        say = " ".join(kept)
        if not quote_agent.is_poem(quotes[number - 1]["work"]):  # 소설이나 산문을 쓴 분을 시인이라고 부르지 않는다
            say = say.replace("시인", "작가")
    named = set(re.findall(r"『(.+?)』", say))
    known = names | {q["work"] for q in quotes} if crisis else {quotes[number - 1]["work"]} if number else names
    if named - known:
        raise llm.LLMError("unknown_title")
    # 150자를 넘으면 뒤 문장부터 덜어 낸다 (문장 중간에서는 자르지 않는다)
    while crisis != 2 and len(say) > settings.SAY_MAX_CHARS:
        shorter = llm.last_sentence(say[:-1])
        if not shorter:
            break
        say = shorter
    return book, number, ans["why"].strip(), say, crisis


def _dark(row, *keys):
    return bool(rules.DARK.search(" ".join(str(row.get(k) or "") for k in keys)))


def _choose(number, quotes, crisis):
    """(구절, 어떻게 정했는지). 맞는 구절이 있는지는 Claude가 읽고 정한다. 낱말이 가까운 정도(fit)만으로는 가려지지 않는다."""
    if 1 <= number <= len(quotes):
        return quotes[number - 1], "claude"
    if not quotes:
        return None, "no_candidates"
    return None, "crisis_none" if crisis else "none_fits"


def run(s: State):
    """Claude가 후보 안에서 고르고 말을 쓴다. Claude를 부르는 곳은 여기뿐이고, 한 번만 부른다."""
    t = time.perf_counter()
    books, quotes, crisis = s["books"][:3 if s["crisis"] else book_agent.CHOICES], s["quotes"], s["crisis"]
    try:
        settle = s["start_llm"]()
    except llm.CapReached as e:
        return {"route": "cap", "trace": trace("danbi", t, "fallback", error=str(e))}
    try:
        future = llm_pool.submit(llm.ask, _prompt(
            s["text"], s["feel"], crisis, s["maybe"], books, quotes, s["drink"]["name"], s["season"], s["night"], s["weather"]))
        ans, usage = future.result(timeout=settings.LLM_TIMEOUT_SECONDS)
        settle(usage["cost_krw"])
        book, number, why, say, found = _check(ans, books, quotes, crisis)
        if found == 2 and "109" not in say:
            return {"route": "fallback", "crisis": 2, "trace": trace("danbi", t, "fallback", error="care_line", **usage)}
        if found == 2 and crisis == 0:  # 후보를 고를 때는 위기인 줄 몰랐으니, 무거운 책과 구절이 섞였는지 다시 본다
            if _dark(book, "title", "summary", "description_for_search"):
                return {"route": "fallback", "crisis": 2, "trace": trace("danbi", t, "fallback", error="dark_book", **usage)}
            quotes = [q for q in quotes if q.get("care", True) and not _dark(q, "work", "text")]
        crisis = found
        quote, chosen = _choose(number if quotes == s["quotes"] else 0, quotes, crisis)
        if quote and not crisis:
            book = None
        return {"route": "llm", "crisis": crisis, "book": book, "quote": quote, "why": why or lines.WHY[s["feel"]["shelf"]], "say": say,
                "trace": trace("danbi", t, chars=len(say), quote=chosen, **usage)}
    except Exception as e:
        if getattr(e, "free", False):
            settle(0)
        reason = str(e) if isinstance(e, llm.LLMError) else type(e).__name__
        return {"route": "fallback", "trace": trace("danbi", t, "timeout" if isinstance(e, FutureTimeout) else "fallback", error=reason)}


def run_by_rule(s: State):
    """대체 경로: Claude 없이 미리 쓴 대사로 답한다. 칩, 짧고 분명한 말, 한도, Claude 실패가 모두 여기로 온다.

    그 서가에 어울린다고 골라 둔 구절 가운데 손님 말에 가까운 것을 건넨다. 그런 구절이 없거나 책을 부탁했으면 책을 건넨다.
    손님이 작품이나 작가를 이름으로 찾았으면 그 글의 구절만 건넨다."""
    feel, books, quotes, work, weather = s["feel"], s["books"], s["quotes"], s["work"], s["weather"]
    if s["crisis"] == 2:
        books = [b for b in books if not _dark(b, "title", "summary", "description_for_search")] or books
        quotes = [q for q in quotes if not _dark(q, "work", "text")]
    if s["crisis"]:
        quotes = [q for q in quotes if q.get("care", True)]
    seen_books, seen_quotes = s["visit"].get("book_ids", []), s["visit"].get("quote_ids", [])
    turn = len(seen_books)
    # 앞쪽 후보에서 골라, 같은 칩을 눌러도 늘 같은 책만 나오지 않게 한다. 비·눈 책은 먼저.
    books = [b for b in books if b.get("shelf_id") == feel["shelf"]] or books
    first = feel["shelf"] == rules.OWNER or (weather and book_agent.fits_weather(books[0], weather))
    book, quote = books[0] if first else random.choice(books), quotes[0] if quotes and (s["crisis"] or feel["shelf"] == rules.OWNER) else None
    if not s["crisis"] and not s["flag"] and feel["shelf"] != rules.OWNER:
        near = [q for q in quotes if feel["shelf"] in q.get("shelves", [feel["shelf"]])][:5]  # 가장 가까운 다섯 가운데서, 늘 같은 구절만 나오지 않게
        if near:
            book, quote = None, random.choice(near)
            turn = len(seen_quotes)
    say = lines.template_say(feel["shelf"], s["crisis"], turn, feel["ask_again"], s["flag"], s["maybe"], quote_only=bool(quote and not book))
    if s["more"] == "quote" and quote and not book:
        say = lines.SAY_MORE_QUOTE[turn % len(lines.SAY_MORE_QUOTE)]
    elif s["more"]:
        say = lines.SAY_MORE[turn % len(lines.SAY_MORE)]
    elif work:
        try:
            quote = quote_agent.work_quote(work, seen_quotes)
            if quote:
                book, say = None, lines.SAY_FOUND.format(work.split(" (")[0])
        except Exception:
            pass
    elif s["author"] and not s["crisis"]:
        try:
            quote = random.choice(quotes[:5]) if quotes else quote_agent.author_quote(s["author"], seen_quotes)
            if quote:
                book, say = None, lines.SAY_AUTHOR.format(quote["author"], quote_agent.count_works(s["author"]), quote["work"])
        except Exception:
            pass
    return {"route": s.get("route", "rule"), "book": book, "quote": quote, "why": lines.WHY[feel["shelf"]], "say": say}

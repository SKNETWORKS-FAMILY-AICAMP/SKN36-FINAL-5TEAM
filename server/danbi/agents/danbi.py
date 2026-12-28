"""⑥ 단비 응답: Claude가 후보 안에서 책과 구절을 고르고 말을 쓴다. 실패하면 미리 쓴 대사로 답한다."""
import random
import re
import time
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
    out.append("\n책 후보")
    out += [f"{i}. 『{b['title']}』 {b['author']} - {b['summary']}" for i, b in enumerate(books, 1)]
    out.append("\n구절 후보")
    out += [f"{i}. {q['work']}, {q['author']}: {q['text']}" for i, q in enumerate(quotes, 1)] or ["없음"]
    safe = privacy.mask_private(text)[0].replace("<", "〈").replace(">", "〉")
    return "\n".join(out) + f"\n\n<손님의 말>\n{safe}\n</손님의 말>"


def _check(ans, books, quotes, crisis):
    """단비의 말이 규칙을 지켰는지 보고, 위기 단계를 마지막으로 정한다. 어긋나면 다시 부르지 않고 미리 쓴 대사로 바꾼다."""
    if not 1 <= ans["book"] <= len(books):
        raise llm.LLMError("book_range")
    say = " ".join(ans["say"].split())
    if not say:
        raise llm.LLMError("empty")
    if ans.get("cut") and crisis and "109" not in say:  # 답이 끊기면서 109 문장이 떨어져 나갔을 수 있다
        raise llm.LLMError("truncated")
    if ans.get("care") or "109" in say:  # 규칙이 놓친 위기를 Claude가 읽었으면 그 답을 살리고 위기로 다룬다
        crisis = 2
    if any(label in say + ans["why"] for label, _ in privacy.PRIVATE):
        raise llm.LLMError("mask_label")
    book = books[ans["book"] - 1]
    known = {book["title"], re.sub(r"^\(.*?\)\s*", "", book["title"])} | {q["work"] for q in quotes}
    if any(t not in known for t in re.findall(r"『(.+?)』", say)):
        raise llm.LLMError("unknown_title")
    # 150자를 넘으면 뒤 문장부터 덜어 낸다 (문장 중간에서는 자르지 않는다)
    while crisis != 2 and len(say) > settings.SAY_MAX_CHARS:
        shorter = llm.last_sentence(say[:-1])
        if not shorter:
            break
        say = shorter
    return book, ans["why"].strip(), say, crisis


def _dark(row, *keys):
    return bool(rules.DARK.search(" ".join(str(row.get(k) or "") for k in keys)))


def _choose(number, quotes, crisis):
    """(구절, 어떻게 정했는지). 평소에는 구절을 늘 함께 건넨다. 위기 신호가 있을 때만 Claude가 구절을 뺄 수 있다."""
    if 1 <= number <= len(quotes):
        return quotes[number - 1], "claude"
    if not quotes:
        return None, "no_candidates"
    if crisis:
        return None, "crisis_none"
    return max(quotes, key=lambda q: q.get("fit", 0)), "closest"


def run(s: State):
    """Claude가 후보 안에서 책과 구절을 고르고 말을 쓴다. Claude를 부르는 곳은 여기뿐이고, 한 번만 부른다."""
    t = time.perf_counter()
    books, quotes, crisis = s["books"][:3], s["quotes"], s["crisis"]
    try:
        settle = s["start_llm"]()
    except llm.CapReached as e:
        return {"route": "cap", "trace": trace("danbi", t, "fallback", error=str(e))}
    try:
        future = llm_pool.submit(llm.ask, _prompt(
            s["text"], s["feel"], crisis, s["maybe"], books, quotes, s["drink"]["name"], s["season"], s["night"], s["weather"]))
        ans, usage = future.result(timeout=settings.LLM_TIMEOUT_SECONDS)
        settle(usage["cost_krw"])
        book, why, say, found = _check(ans, books, quotes, crisis)
        if found == 2 and "109" not in say:
            return {"route": "fallback", "crisis": 2, "trace": trace("danbi", t, "fallback", error="care_line", **usage)}
        if found == 2 and crisis == 0:  # 후보를 고를 때는 위기인 줄 몰랐으니, 무거운 책과 구절이 섞였는지 다시 본다
            if _dark(book, "title", "summary", "description_for_search"):
                return {"route": "fallback", "crisis": 2, "trace": trace("danbi", t, "fallback", error="dark_book", **usage)}
            quotes = [q for q in quotes if not _dark(q, "work", "text")]
        crisis = found
        number = ans["quote"] if quotes == s["quotes"] else 0
        quote, chosen = _choose(number, quotes, crisis)
        return {"route": "llm", "crisis": crisis, "book": book, "quote": quote, "why": why, "say": say,
                "trace": trace("danbi", t, chars=len(say), quote=chosen, **usage)}
    except Exception as e:
        if getattr(e, "free", False):
            settle(0)
        reason = str(e) if isinstance(e, llm.LLMError) else type(e).__name__
        return {"route": "fallback", "trace": trace("danbi", t, "timeout" if isinstance(e, FutureTimeout) else "fallback", error=reason)}


def run_by_rule(s: State):
    """대체 경로: Claude 없이 미리 쓴 대사로 답한다. 칩, 짧고 분명한 말, 한도, Claude 실패가 모두 여기로 온다."""
    feel, books, quotes, work, weather = s["feel"], s["books"], s["quotes"], s["work"], s["weather"]
    if s["crisis"] == 2:
        books = [b for b in books if not _dark(b, "title", "summary", "description_for_search")] or books
        quotes = [q for q in quotes if not _dark(q, "work", "text")]
    seen_books, seen_quotes = s["visit"].get("book_ids", []), s["visit"].get("quote_ids", [])
    turn = len(seen_books)
    # 앞쪽 후보에서 골라, 같은 칩을 눌러도 늘 같은 책만 나오지 않게 한다. 비·눈 책은 먼저.
    first = feel["shelf"] == rules.OWNER or (weather and book_agent.fits_weather(books[0], weather))
    book, quote = books[0] if first else random.choice(books), quotes[0] if quotes else None
    say = lines.template_say(feel["shelf"], s["crisis"], turn, feel["ask_again"], s["flag"], s["maybe"])
    if s["more"]:
        say = lines.SAY_MORE[turn % len(lines.SAY_MORE)]
    elif work:
        try:
            quote = quote_agent.work_quote(work, seen_quotes) or quote
            say = lines.SAY_FOUND.format(work.split(" (")[0])
        except Exception:
            pass
    return {"route": s.get("route", "rule"), "book": book, "quote": quote, "why": lines.WHY[feel["shelf"]], "say": say}

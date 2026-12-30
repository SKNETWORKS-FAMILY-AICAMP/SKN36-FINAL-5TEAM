"""⑤ 구절 인용: 읽는 서가의 작품에서 손님 마음에 어울리는 한 대목을 고른다."""
import hashlib
import json
import logging
import os
import random
import re
import time
from collections import deque
from functools import lru_cache
from types import SimpleNamespace

import numpy as np
from django.conf import settings

from .. import rules
from ..library import WEATHER_WORDS, not_ready, reading_shelf
from ..passages import excerpts
from ..state import State, skipped, trace, within
from . import books

log = logging.getLogger("danbi")

INDEX = settings.BASE_DIR / "data" / "quote_index.npz"  # 구절을 미리 숫자로 바꿔 둔 값. 글은 담지 않는다
GOOD = settings.GOYO_DATA_DIR / "reading_shelf" / "good_quotes.json"  # 작품을 읽고 미리 골라 둔, 앞뒤 없이 건네도 좋은 구절. 글이 들어 있어 공개하지 않는다
COVERS = settings.GOYO_DATA_DIR / "reading_shelf" / "covers.json"  # 작품별로 확인한 책과 표지, 필명을 쓰는 작가의 이름. 없으면 표지 없이 보여 준다
SHOPS = settings.GOYO_DATA_DIR / "reading_shelf" / "shops.json"  # 작품별로 직접 열어 확인한 온라인 서점의 책 페이지. 고르는 일에는 쓰지 않고 화면에 링크로만 보인다
ALIASES = settings.GOYO_DATA_DIR / "reading_shelf" / "aliases.json"
WEATHER_ASK = {"rain": "비 오는 날 빗소리", "snow": "눈 내리는 겨울날"}
CHOICES = 16  # Claude에게 보여 줄 구절 후보 수. 맞는 것이 있어야 건네므로 넉넉히 보여 준다
# 손님이 읽는 서가의 작품을 이름으로 찾을 때 (RF-5.5)
SEEK = r"[』」\"'”’]?\s?(을|를|이|가|도|은|는)?\s?(좀\s?)?(읽|펼쳐|펼치|찾|보여|꺼내|들려|있나|있어|있을)"


@lru_cache(maxsize=1)
def covers():
    return json.loads(COVERS.read_text(encoding="utf-8")) if COVERS.exists() else {}


@lru_cache(maxsize=1)
def shops():
    return json.loads(SHOPS.read_text(encoding="utf-8")) if SHOPS.exists() else {}


def _quote(h, text):
    info = covers().get(h.title)
    return {"id": h.id, "work": h.title.split(" (")[0], "author": (info or {}).get("author") or h.author, "section": h.section,
            "text": text, "passage": h.text, "rights": h.rights, "warning": None,
            "in_book": info, "buy": shops().get(h.title)}


_precomputed = {}  # chunk id → 그 대목 구절들의 벡터


def load_vectors():
    """읽는 서가의 모든 구절을 미리 숫자로 바꿔 둔다. 손님이 몰려도 구절마다 다시 셈하지 않는다.

    구절이나 모델이 하나라도 바뀌면 key가 달라져, 서버를 켤 때 새로 만든다."""
    rs = reading_shelf()
    rows = [(r["id"], [m for _, m in excerpts(SimpleNamespace(**{"section": "", **r}))]) for r in rs.rows]
    key = hashlib.sha256(json.dumps([rs.model_name, rows], ensure_ascii=False).encode()).hexdigest()
    vectors = None
    if INDEX.exists():
        try:
            with np.load(INDEX) as z:
                if str(z["key"]) == key:
                    vectors = z["vectors"]
        except Exception:  # 파일이 깨졌으면 새로 만든다
            pass
    if vectors is None:
        log.info("구절을 미리 계산하는 중이에요. 몇 분 걸려요.")
        texts = list(dict.fromkeys(m for _, ms in rows for m in ms))  # 같은 구절은 한 번만 셈한다
        at = {m: i for i, m in enumerate(texts)}
        vectors = np.asarray(rs.embedder(texts, True), dtype=np.float32)[[at[m] for _, ms in rows for m in ms]]
        INDEX.parent.mkdir(exist_ok=True)
        part = INDEX.with_suffix(".part.npz")  # 다 쓴 뒤에 이름을 바꿔, 도중에 꺼져도 반쪽 파일이 남지 않게 한다
        np.savez(part, key=key, vectors=vectors)
        os.replace(part, INDEX)
    out, start = {}, 0
    for chunk_id, ms in rows:
        out[chunk_id] = vectors[start:start + len(ms)]
        start += len(ms)
    _precomputed.update(out)


@lru_cache(maxsize=None)
def _vectors(chunk_id):
    """작품 한 대목의 짧은 구절들을 숫자로 바꾼 값. 미리 셈해 둔 것이 아직 없으면 그 자리에서 셈한다."""
    if chunk_id in _precomputed:
        return _precomputed[chunk_id]
    return np.asarray(reading_shelf().embedder([m for _, m in _excerpts(chunk_id)], True), dtype=np.float32)


_found = {}  # 검색에서 만난 글 (chunk id → 검색 결과)


@lru_cache(maxsize=None)
def _excerpts(chunk_id):
    return excerpts(_found[chunk_id])


def _shuffled(hits):
    """잘 맞는 글일수록 앞에 올 가능성이 크게 섞는다. 분량이 긴 한 작품만 늘 뽑히는 일을 막는다 (RF-2.6)."""
    keyed = [(random.random() ** (rank + 2), rank) for rank in range(len(hits))]
    return [hits[rank] for _, rank in sorted(keyed, reverse=True)]


def _warning(title):
    """내용 경고가 있는 작품이면 화면에서 먼저 알릴 말."""
    found = list(dict.fromkeys(w for r in works()[title] for w in r["content_warnings"])) if any(r["content_warnings"] for r in works()[title]) else []
    return f"무거운 이야기({', '.join(found)})가 담긴 작품이에요." if found else None


@lru_cache(maxsize=1)
def _work_names():
    return {title.split(" (")[0] for title in works()} - {books.OWNER_BOOK["title"]}


def mark_works(say, book_title=None):
    """시나 소설 한 편은 「」, 책은 『』로 적는다. 카드에 적는 모양과 같다. 함께 권하는 책의 제목은 그대로 둔다."""
    return re.sub(r"『([^』]+)』", lambda m: f"「{m[1]}」" if m[1] in _work_names() and m[1] != book_title else m[0], say)


@lru_cache(maxsize=1)
def good():
    """미리 골라 둔 구절 [{구절, shelves, author, at}]. 파일이 없거나 글이 바뀌어 맞지 않으면 그 구절은 뺀다."""
    if not GOOD.exists():
        return []
    rows, out = {r["id"]: r for chunks in works().values() for r in chunks}, []
    for g in json.loads(GOOD.read_text(encoding="utf-8")):
        r = rows.get(g["id"])
        if not r:
            continue
        h = SimpleNamespace(**{"section": "", **r})
        _found.setdefault(h.id, h)
        at = next((i for i, (raw, _) in enumerate(_excerpts(h.id)) if raw == g["text"]), None)
        if at is not None:
            out.append({"quote": {**_quote(h, g["text"]), "warning": _warning(r["title"]), "shelves": g["shelves"], "care": g.get("care", False)}, "shelves": g["shelves"], "care": g.get("care", False), "by": h.author, "at": at, "modern": _excerpts(h.id)[at][1]})
    return out


PER_AUTHOR = 2  # 후보에 한 작가의 구절은 둘까지, 한 작품에서는 하나만. 짧은 글이 많은 작가가 그만큼 자주 뽑히지 않게 한다


_recent = deque(maxlen=4)  # 서버가 가장 최근에 건넨 구절의 작가들. 손님이 누구인지는 남기지 않는다


def remember(quote):
    """한 번 건넨 작가는 다른 작가들이 나오는 동안 잠시 쉰다. 두루 어울리는 말이 많은 작가만 자꾸 나오지 않게 한다."""
    _recent.append(quote["author"])


def _shown(seen):
    """이번 방문에서 이미 건넨 작품들과, 바로 앞에 건넨 구절의 작가. seen은 최근 것이 앞에 온다."""
    rows = [r for i in seen for r in works().values() for r in r if r["id"] == i]
    return {r["title"] for r in rows}, rows[0]["author"] if rows else None


def _even(rows):
    """작가를 먼저 고르고 그 작가의 구절 하나를 고른다. 구절 수가 많은 작가도 다른 작가와 같은 만큼만 뽑힌다."""
    author = random.choice(sorted({q["author"] for q in rows}))
    return random.choice([q for q in rows if q["author"] == author])


def _pick_good(text, shelf, seen, crisis, k, weather, author):
    """골라 둔 구절을 손님 말에 가까운 순서로 k개. 여러 작가가 고루 들어가게 하고, 이번 방문에 건넨 작품과 바로 앞의 작가는 건너뛴다.

    작가를 찾은 손님에게는 그 작가의 구절만 준다. 위기 신호에는 조심해서 골라 둔 구절이 적어 고루 나누지 않는다."""
    from rag import COMFORT
    rs = reading_shelf()
    owner = shelf == rules.OWNER
    by = None if crisis else "이란" if owner else author
    rows = [g for g in good() if g["quote"]["id"] not in seen and (g["by"] == by if by else not _found[g["quote"]["id"]].content_warnings)
            and (g["care"] or not crisis)]  # 위기 신호에는 따로 골라 둔 구절만. "끝나도 괜찮다" 같은 말이 다르게 들릴 수 있다
    if not by and not crisis:
        titles, last = _shown(seen)
        resting = {last, *_recent}
        asked = {g["quote"]["work"] for g in rows if g["quote"]["work"] in text}  # 손님이 말 속에 꺼낸 작품은 쉬지 않는다
        rows = [g for g in rows if g["quote"]["work"] in asked
                or _found[g["quote"]["id"]].title not in titles and g["quote"]["author"] not in resting] or rows
    if not rows:
        return []
    q = np.asarray(rs.embedder([text], True)[0], dtype=np.float32)
    # 작품 분위기까지 본 검색에서 앞에 나온 작품은 조금 앞으로
    near = {} if by else {h.title: 0.02 * (1 - i / 16) for i, h in enumerate(
        rs.search(f"{text} {rules.SHELVES[shelf]}", mode=COMFORT, k=16, one_per_work=True))}
    wet = WEATHER_WORDS.get(weather) if not crisis and not owner else None
    scored = []
    for g in rows:
        fit = float(_vectors(g["quote"]["id"])[g["at"]] @ q)
        title = _found[g["quote"]["id"]].title
        score = fit + near.get(title, 0) + (0.01 if shelf in g["shelves"] else 0) + random.uniform(0, 0.01)
        score += 0.03 if wet and wet.search(g["modern"]) else 0
        scored.append((score, title, {**g["quote"], "fit": fit}))
    out, count = [], {}
    for _, title, found in sorted(scored, key=lambda x: -x[0]):
        writer = found["author"]
        if by or crisis or not count.get(title) and count.get(writer, 0) < PER_AUTHOR:
            count[title], count[writer] = 1, count.get(writer, 0) + 1
            out.append(found)
    return out[:k]


def pick(text, shelf, seen=(), crisis=0, k=CHOICES, weather=None, author=None):
    """어울리는 구절 후보. 미리 골라 둔 구절에서 먼저 찾고, 그 목록이 없을 때만 작품 전체에서 찾는다."""
    found = _pick_good(text, shelf, seen, crisis, k, weather, author)
    return found if found or crisis and good() else _pick_all(text, shelf, seen, crisis, k, weather, author)


def _pick_all(text, shelf, seen=(), crisis=0, k=CHOICES, weather=None, author=None):
    """작품 전체에서 고른 구절 후보. fit은 손님 말과 얼마나 가까운지. 느린 걸음이 아닌 서가와 위기 신호에서는 내용 경고가 붙은 글을 뺀다."""
    from rag import COMFORT
    rs = reading_shelf()
    strict = bool(crisis) or shelf != rules.SLOW
    wet = WEATHER_WORDS.get(weather) if not crisis and shelf != rules.OWNER else None
    q = np.asarray(rs.embedder([text], True)[0], dtype=np.float32)
    out, close = [], set()  # close: 가장 가까운 글. 구절을 둘씩 보여 준다

    def take(hits, must=None):
        for h in hits:
            if len(out) >= k:
                return
            if h.id in seen or (strict and h.content_warnings) or any(h.id == o["id"] for o in out):
                continue
            _found.setdefault(h.id, h)
            ex = [i for i, e in enumerate(_excerpts(h.id)) if not must or must.search(e[1])]
            if ex:
                sims = (_vectors(h.id) @ q)[ex]
                for best in sims.argsort()[::-1][:2 if h.id in close else 1]:
                    out.append({**_quote(h, _excerpts(h.id)[ex[best]][0]), "fit": float(sims[best])})

    if shelf == rules.OWNER or author:
        take(_shuffled(rs.search(text, mode=COMFORT, k=12, author=author or "이란")))
        return out
    if wet:  # 비·눈 구절이 있으면 먼저, 모자라면 평소처럼
        hits = rs.search(f"{WEATHER_ASK[weather]} {text}", mode=COMFORT, k=40, one_per_work=True)
        take(_shuffled([h for h in hits if wet.search(h.search_text)]), wet)
    hits = rs.search(f"{text} {rules.SHELVES[shelf]}", mode=COMFORT, k=16, one_per_work=True)
    close.update(h.id for h in hits[:4])
    take(_shuffled(hits))
    return out[:k]


_ready = {}  # 서가 번호 → 미리 골라 둔 구절


def prepare():
    """서가마다 구절을 미리 골라 둔다. 검색이 늦거나 실패해도 이 가운데서 바로 꺼낸다. 내용 경고가 붙은 글은 넣지 않는다."""
    from rag import COMFORT
    rs = reading_shelf()
    for shelf, name in rules.SHELVES.items():
        hits = rs.search(name, mode=COMFORT, k=12, **({"author": "이란"} if shelf == rules.OWNER else {"one_per_work": True}))
        chosen = [g for g in good() if (g["by"] == "이란" if shelf == rules.OWNER else shelf in g["shelves"])]
        if chosen:
            _ready[shelf] = [g["quote"] for g in chosen]
            continue
        _ready[shelf] = [_quote(h, ex[0][0]) for h in hits if not h.content_warnings and (ex := excerpts(h))]


# 모델 없이 고를 때 보는 작품 분위기 (reading_shelf/_work_info.json의 moods)
EARLY_MOODS = {
    rules.CLEAR: {"성찰", "고요", "산사", "바람", "길", "하늘", "산책", "다짐"},
    rules.SLEEP: {"밤", "별", "달", "달밤", "고요", "잠 못 드는 밤"},
    rules.TIRED: {"위로", "희망", "다시 시작", "따뜻함", "감사"},
    rules.SLOW: {"설렘", "봄", "꽃", "일상", "산책", "웃음"},
}
HEAVY_MOODS = {"이별", "상실", "비극", "애도", "체념", "슬픔", "무기력"}


@lru_cache(maxsize=1)
def early():
    """서버를 막 켰거나 모델을 올리지 못했을 때 쓸 구절. 골라 둔 구절을 쓰고, 그 목록이 없으면 작품에 적어 둔 분위기만 보고 고른다. 모델이 없어도 바로 된다."""
    if good():
        return {shelf: [g["quote"] for g in good() if (g["by"] == "이란" if shelf == rules.OWNER else shelf in g["shelves"])] for shelf in rules.SHELVES}
    from rag.reading_shelf import load_work_info
    info, out = load_work_info(), {shelf: [] for shelf in rules.SHELVES}
    for title, rows in works().items():
        moods = set(info.get(title, {}).get("moods", []))
        if rows[0]["author"] == "이란":
            shelves, most, words = [rules.OWNER], 12, re.compile("사랑이란|사랑은|영혼|인간은")
        elif len(rows) <= 3 and not moods & HEAVY_MOODS:  # 소설은 앞뒤를 모르고 첫 문장만 보면 어색해서 짧은 작품만
            shelves, most, words = [shelf for shelf, want in EARLY_MOODS.items() if want & moods], 1, re.compile("")
        else:
            continue
        calm = [SimpleNamespace(**{"section": "", **r}) for r in rows if r["calm_ok"] and not r["content_warnings"]]
        found = [_quote(h, ex[0]) for h in calm if (ex := [raw for raw, _ in excerpts(h) if words.search(raw)])][:most]
        for shelf in shelves:
            out[shelf] += found
    return out


def spare(shelf, seen=(), crisis=0):
    """미리 골라 둔 구절 하나. 되도록 아직 보여 주지 않은 것으로. 위기 신호에는 분위기만 보고 고른 구절을 쓰지 않는다."""
    rows = _ready.get(shelf, [])
    if not rows and not crisis:
        try:
            rows = early()[shelf]
        except Exception:
            rows = []
    return [_even([q for q in rows if q["id"] not in seen] or rows)] if rows else []


@lru_cache(maxsize=1)
def works():
    """작품 제목 → 대목들. 원고는 저장소에 없으므로, 파일이 없으면 비워 두고 책으로 답한다."""
    from rag.reading_shelf import CHUNKS, load_chunks
    out = {}
    for r in load_chunks() if CHUNKS.exists() else []:
        out.setdefault(r["title"], []).append(r)
    return out


def find_work(text):
    """손님이 이름으로 찾은 읽는 서가 작품의 제목. 없으면 None."""
    names = {t.split(" (")[0]: t for t in works()}
    for name in sorted(names, key=len, reverse=True):
        if f"『{name}』" in text or re.search(rf"(?<![가-힣]){re.escape(name)}{SEEK}", text):
            return names[name]
    return None


# 이름이 흔한 낱말과 같아서, 작가를 말한 것이 분명할 때만 알아듣는 이름. 이란은 rules.OWNER_ASK가 먼저 본다
ONLY_WHEN_CLEAR = {"이상": re.compile(r"(시인|작가|소설가)\s?이상(?![가-힣])|(?<![가-힣])이상\s?(시인|작가|선생)|(?<![가-힣])이상의\s?(시|소설|글|작품|수필|날개|권태)"),
                   "이란": re.compile(r"(?<![가-힣])이란\s?(작가|선생)|(작가|소설가)\s?이란(?![가-힣])")}


@lru_cache(maxsize=1)
def authors():
    """손님이 부를 수 있는 이름 → 읽는 서가의 작가. 필명도 넣는다."""
    out = {r["author"]: r["author"] for chunks in works().values() for r in chunks}
    out.update({info["author"].lower(): works()[title][0]["author"] for title, info in covers().items() if info.get("author") and title in works()})
    out.update({name.replace(" ", ""): author for name, author in out.items() if " " in name})
    if ALIASES.exists():  # 영어 필명을 한글로 부르는 이름 {부르는 이름: 필명}
        out.update({said: out[name] for said, name in json.loads(ALIASES.read_text(encoding="utf-8")).items() if name in out})
    return out


def find_author(text):
    """손님이 이름으로 찾은 읽는 서가의 작가. 없으면 None. 긴 이름부터 보아 이상화를 이상으로 읽지 않는다."""
    said = text.lower().replace("희", "회")  # 이름의 희와 회를 바꿔 적어도 알아듣는다
    for name in sorted(authors(), key=len, reverse=True):
        if ONLY_WHEN_CLEAR[name].search(text) if name in ONLY_WHEN_CLEAR else re.search(rf"(?<![가-힣]){re.escape(name.replace('희', '회'))}", said):
            return authors()[name]
    return None


@lru_cache(maxsize=1)
def author_names():
    """단비의 말에서 작가 이름을 알아볼 때 쓰는 이름들. 흔한 낱말과 같은 두 글자 이름은 뺀다."""
    try:
        return {q for t, chunks in works().items() for q in (chunks[0]["author"], (covers().get(t) or {}).get("author")) if q and len(q) > 2}
    except Exception:
        return set()


def is_poem(title):
    return any("시" in re.split(r"[^가-힣]", r.get("genre") or "") for r in works().get(title, []))


def count_works(author):
    return sum(chunks[0]["author"] == author for chunks in works().values())


def author_quote(author, seen=()):
    """찾은 작가의 작품 가운데 한 대목."""
    mine = [g["quote"] for g in good() if g["by"] == author]
    if mine:
        return random.choice([q for q in mine if q["id"] not in seen] or mine)
    titles = [t for t, chunks in works().items() if chunks[0]["author"] == author]
    random.shuffle(titles)
    return next((q for t in titles if (q := work_quote(t, seen))), None)


def work_quote(title, seen=()):
    """찾은 작품의 한 대목. 내용 경고가 있으면 warning에 담아 화면에서 먼저 알리게 한다."""
    rows = works()[title]
    mine = [g["quote"] for g in good() if _found[g["quote"]["id"]].title == title]
    if mine:
        return random.choice([q for q in mine if q["id"] not in seen] or mine)
    for r in sorted(rows, key=lambda r: r["id"] in seen):
        h = SimpleNamespace(**{"section": "", **r})
        ex = excerpts(h)
        if ex:
            return {**_quote(h, ex[0][0]), "warning": _warning(title)}
    return None


def _wants_book(text):
    """시중 책이나 그 작가를 이름으로 찾았는지."""
    try:
        return bool(books.named(text))
    except Exception:
        return False


def run(s: State):
    """읽는 서가에서 구절을 고른다. 늦거나 못 찾으면 그 서가에 미리 골라 둔 구절을 쓴다.

    숲길의 작품이 먼저다. 책을 추천해 달라고 직접 말했을 때만 찾지 않는다. 주인장의 서가와 위기 신호에서는 늘 찾는다."""
    shelf, seen = s["feel"]["shelf"], s["visit"].get("quote_ids", [])
    if not s["crisis"] and shelf != rules.OWNER and not s["author"] and (s["more"] == "book" or rules.ASK_BOOK.search(s["text"]) or _wants_book(s["text"])):
        return {"quotes": [], "trace": trace("quote", time.perf_counter(), "book_only")}
    if not_ready(s["crisis"]):
        quotes, steps = [], skipped("quote")
    else:
        quotes, steps = within("quote", pick, s["query"], shelf, seen, s["crisis"], CHOICES, s["weather"], s["author"])
    if not quotes and not s["author"]:
        quotes = spare(shelf, seen, s["crisis"])
        steps[0]["spare"] = len(quotes)
    return {"quotes": quotes, "trace": steps}

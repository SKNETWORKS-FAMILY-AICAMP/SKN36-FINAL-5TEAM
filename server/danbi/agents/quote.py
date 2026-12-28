"""⑤ 구절 인용: 읽는 서가의 작품에서 손님 마음에 어울리는 한 대목을 고른다."""
import hashlib
import json
import logging
import os
import random
import re
from functools import lru_cache
from types import SimpleNamespace

import numpy as np
from django.conf import settings

from .. import rules
from ..library import WEATHER_WORDS, not_ready, reading_shelf
from ..passages import excerpts
from ..state import State, skipped, within

log = logging.getLogger("danbi")

INDEX = settings.BASE_DIR / "data" / "quote_index.npz"  # 구절을 미리 숫자로 바꿔 둔 값. 글은 담지 않는다
COVERS = settings.GOYO_DATA_DIR / "reading_shelf" / "covers.json"  # 작품별로 확인한 책과 표지, 필명을 쓰는 작가의 이름. 없으면 표지 없이 보여 준다
WEATHER_ASK = {"rain": "비 오는 날 빗소리", "snow": "눈 내리는 겨울날"}
CHOICES = 4  # Claude에게 보여 줄 구절 후보 수
# 손님이 읽는 서가의 작품을 이름으로 찾을 때 (RF-5.5)
SEEK = r"[』」\"'”’]?\s?(을|를|이|가|도|은|는)?\s?(좀\s?)?(읽|펼쳐|펼치|찾|보여|꺼내|들려|있나|있어|있을)"


@lru_cache(maxsize=1)
def covers():
    return json.loads(COVERS.read_text(encoding="utf-8")) if COVERS.exists() else {}


def _quote(h, text):
    info = covers().get(h.title)
    return {"id": h.id, "work": h.title.split(" (")[0], "author": (info or {}).get("author") or h.author, "section": h.section,
            "text": text, "passage": h.text, "rights": h.rights, "warning": None,
            "in_book": info}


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


def pick(text, shelf, seen=(), crisis=0, k=CHOICES, weather=None):
    """어울리는 구절 후보. fit은 손님 말과 얼마나 가까운지. 느린 걸음이 아닌 서가와 위기 신호에서는 내용 경고가 붙은 글을 뺀다."""
    from rag import COMFORT
    rs = reading_shelf()
    strict = bool(crisis) or shelf != rules.SLOW
    wet = WEATHER_WORDS.get(weather) if not crisis and shelf != rules.OWNER else None
    q = np.asarray(rs.embedder([text], True)[0], dtype=np.float32)
    out = []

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
                best = int(sims.argmax())
                out.append({**_quote(h, _excerpts(h.id)[ex[best]][0]), "fit": float(sims[best])})

    if shelf == rules.OWNER:
        take(_shuffled(rs.search(text, mode=COMFORT, k=12, author="이란")))
        return out
    if wet:  # 비·눈 구절이 있으면 먼저, 모자라면 평소처럼
        hits = rs.search(f"{WEATHER_ASK[weather]} {text}", mode=COMFORT, k=40, one_per_work=True)
        take(_shuffled([h for h in hits if wet.search(h.search_text)]), wet)
    take(_shuffled(rs.search(f"{text} {rules.SHELVES[shelf]}", mode=COMFORT, k=8, one_per_work=True)))
    return out


_ready = {}  # 서가 번호 → 미리 골라 둔 구절


def prepare():
    """서가마다 구절을 미리 골라 둔다. 검색이 늦거나 실패해도 이 가운데서 바로 꺼낸다. 내용 경고가 붙은 글은 넣지 않는다."""
    from rag import COMFORT
    rs = reading_shelf()
    for shelf, name in rules.SHELVES.items():
        hits = rs.search(name, mode=COMFORT, k=12, **({"author": "이란"} if shelf == rules.OWNER else {"one_per_work": True}))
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
    """서버를 막 켰거나 모델을 올리지 못했을 때 쓸 구절. 작품에 적어 둔 분위기만 보고 고르므로 모델이 없어도 바로 된다."""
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
    return [random.choice([q for q in rows if q["id"] not in seen] or rows)] if rows else []


@lru_cache(maxsize=1)
def works():
    from rag.reading_shelf import load_chunks
    out = {}
    for r in load_chunks():
        out.setdefault(r["title"], []).append(r)
    return out


def find_work(text):
    """손님이 이름으로 찾은 읽는 서가 작품의 제목. 없으면 None."""
    names = {t.split(" (")[0]: t for t in works()}
    for name in sorted(names, key=len, reverse=True):
        if f"『{name}』" in text or re.search(rf"(?<![가-힣]){re.escape(name)}{SEEK}", text):
            return names[name]
    return None


def work_quote(title, seen=()):
    """찾은 작품의 한 대목. 내용 경고가 있으면 warning에 담아 화면에서 먼저 알리게 한다."""
    rows = works()[title]
    warnings = list(dict.fromkeys(w for r in rows for w in r["content_warnings"]))
    for r in sorted(rows, key=lambda r: r["id"] in seen):
        h = SimpleNamespace(**{"section": "", **r})
        ex = excerpts(h)
        if ex:
            return {**_quote(h, ex[0][0]), "warning": f"무거운 이야기({', '.join(warnings)})가 담긴 작품이에요." if warnings else None}
    return None


def run(s: State):
    """읽는 서가에서 구절을 고른다. 늦거나 못 찾으면 그 서가에 미리 골라 둔 구절을 쓴다."""
    shelf, seen = s["feel"]["shelf"], s["visit"].get("quote_ids", [])
    if not_ready(s["crisis"]):
        quotes, steps = [], skipped("quote")
    else:
        quotes, steps = within("quote", pick, s["query"], shelf, seen, s["crisis"], CHOICES, s["weather"])
    if not quotes:
        quotes = spare(shelf, seen, s["crisis"])
        steps[0]["spare"] = len(quotes)
    return {"quotes": quotes, "trace": steps}

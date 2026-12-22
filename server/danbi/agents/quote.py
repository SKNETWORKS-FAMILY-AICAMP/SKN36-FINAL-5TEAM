"""⑤ 구절 인용: 읽는 서가의 작품에서 손님 마음에 어울리는 한 대목을 고른다."""
import json
import random
import re
from functools import lru_cache
from types import SimpleNamespace

import numpy as np
from django.conf import settings

from .. import rules
from ..library import WEATHER_WORDS, reading_shelf
from ..passages import excerpts
from ..state import State, within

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


@lru_cache(maxsize=None)
def _vectors(chunk_id):
    """작품 한 대목의 짧은 구절들을 숫자로 바꾼 값. 한 번 셈하면 기억해 두어 노트북이 바빠도 빨리 고른다."""
    rs = reading_shelf()
    return np.asarray(rs.embedder([m for _, m in _excerpts(chunk_id)], True), dtype=np.float32)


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


def spare(shelf, seen=()):
    """미리 골라 둔 구절 하나. 되도록 아직 보여 주지 않은 것으로."""
    rows = _ready.get(shelf, [])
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
    quotes, steps = within("quote", pick, s["query"], shelf, seen, s["crisis"], CHOICES, s["weather"])
    if not quotes:
        quotes = spare(shelf, seen)
        steps[0]["spare"] = len(quotes)
    return {"quotes": quotes, "trace": steps}

"""③ 서가·도서 추천: 서가 안에서 비슷한 책을 찾고 감정·계절·시간·날씨로 다시 줄 세운다."""
import hashlib
import re
from functools import lru_cache

import numpy as np
from django.conf import settings

from .. import rules
from ..library import WEATHER_WORDS, books, not_ready, reading_shelf
from ..state import State, skipped, within

CHOICES = 10  # Claude에게 보여 줄 책 후보 수
INDEX = settings.BASE_DIR / "data" / "book_index.npz"
MOOD = {
    "불안": {"불안", "명상", "사색"}, "당황": {"사색", "불안"}, "분노": {"쉼", "명상", "자연"},
    "상처": {"위로", "관계"}, "슬픔": {"위로", "희망"}, "기쁨": {"일상", "자연", "걷기", "희망"},
}
OWNER_BOOK = {"id": "own:love6", "title": "사랑에 관한 6가지 단상", "author": "이란", "publisher": "퍼플", "pub_year": 2023,
              "summary": "숲길 북카페의 주인장 이란 작가가 쓴 소설집.", "cover_url": "", "external_url": ""}


def _doc(b):
    return (f"{b['title']} / {b['author']}. {b['summary']} 분위기: {', '.join(b['mood_tags'])}. "
            f"{', '.join(b['keywords'][:10])}\n{b['description_for_search'][:400]}")


@lru_cache(maxsize=1)
def book_vectors():
    embed = reading_shelf().embedder
    docs = [_doc(b) for b in books()]
    key = hashlib.sha256(("\n".join(docs) + reading_shelf().model_name).encode()).hexdigest()
    if INDEX.exists():
        with np.load(INDEX) as z:
            if str(z["key"]) == key:
                return z["vectors"]
    vectors = np.asarray(embed(docs, False), dtype=np.float32)
    INDEX.parent.mkdir(exist_ok=True)
    np.savez(INDEX, key=key, vectors=vectors)
    return vectors


def _allowed(b, shelf, seen, heavy, crisis, text=""):
    if b["id"] in seen or (shelf and b["shelf_id"] != shelf) or rules.presumes(b["title"], text):
        return False
    if crisis:
        return not rules.DARK.search(f"{b['title']} {b['summary']} {b['description_for_search']}")
    return not (heavy and rules.DARK.search(f"{b['title']} {b['summary']}"))


@lru_cache(maxsize=1)
def _authors():
    return {name: b["id"] for b in books() for name in (b["authors"] or [b["author"]]) if re.fullmatch(r"[가-힣]{2,}(\s[가-힣]+)*", name)}


def named(text):
    """손님이 이름으로 찾은 책의 id들: 작가 이름이나 다섯 글자 넘는 제목. 두 글자 이름은 낱말과 헷갈리지 않게 뒤에 작가, 책 같은 말이 올 때만."""
    who = {n for n in _authors() if n in text and (len(n) > 2 or re.search(rf"(?<![가-힣]){n}\s?(작가|시인|스님|님|의\s|소설|책|시집|에세이)", text))}
    return [b["id"] for b in books() if who & set(b["authors"] or [b["author"]]) or f"『{b['title']}』" in text or len(b["title"]) >= 5 and b["title"] in text]


def pick(text, shelf, label, season, night, weather, seen=(), crisis=0, k=3, others=0):
    """서가 안에서 비슷한 책 20권을 찾고, 감정·계절·시간으로 다시 줄 세워 k권. 비·눈 오는 날은 같은 서가의 날씨 책이 맨 앞 (RF-2.2).

    others: 다른 서가에서 손님 말에 가장 가까운 책을 이만큼 더 붙인다. 꼭 맞는 책이 옆 서가에 있을 때가 있다."""
    heavy = crisis > 0 or shelf in (rules.TIRED, rules.SLEEP)
    all_books = books()
    idx = [i for i, b in enumerate(all_books) if _allowed(b, shelf, seen, heavy, crisis, text)]
    if not idx:
        idx = [i for i, b in enumerate(all_books) if _allowed(b, None, seen, heavy, crisis, text)]
    q = np.asarray(reading_shelf().embedder([f"{text} ({rules.SHELVES[shelf]})"], True)[0], dtype=np.float32)
    sims = book_vectors()[idx] @ q
    top = np.argsort(-sims)[:20]
    z = (sims[top] - sims[top].mean()) / (sims[top].std() + 1e-6)

    def bonus(b):
        s = 0.4 * bool(MOOD.get(label, set()) & set(b["mood_tags"]))
        if b["season_tags"]:
            s += 0.5 if season in b["season_tags"] else -0.8
        if night and "밤" in b["time_tags"]:
            s += 0.4
        return s

    ranked = sorted(((float(z[n]) + bonus(all_books[idx[i]]), idx[i]) for n, i in enumerate(top)), reverse=True)
    order = [i for _, i in ranked]
    asked = set(named(text)) - set(seen)
    if asked and not crisis:  # 이름으로 찾은 책이 맨 앞
        order = [i for i, b in enumerate(all_books) if b["id"] in asked][:k] + [i for i in order if all_books[i]["id"] not in asked]
    if weather in WEATHER_WORDS and not crisis:
        wet = [idx[j] for j in np.argsort(-sims) if fits_weather(all_books[idx[j]], weather)]
        order = wet + [i for i in order if i not in wet]
    order = order[:k]
    if others:
        near = [i for i, b in enumerate(all_books) if i not in order and b["shelf_id"] != shelf and _allowed(b, None, seen, True, crisis, text)]
        q = np.asarray(reading_shelf().embedder([text], True)[0], dtype=np.float32)
        order += [near[j] for j in np.argsort(-(book_vectors()[near] @ q))[:others]]
    names = set()  # 여러 권으로 나온 책은 한 번만
    return [all_books[i] for i in order if not (all_books[i]["title"] in names or names.add(all_books[i]["title"]))]


def fits_weather(b, weather):
    return weather in WEATHER_WORDS and bool(WEATHER_WORDS[weather].search(f"{b['title']} {b['summary']} {b['description_for_search']}"))


def popular(shelf, seen=(), crisis=0, k=3, text=""):
    """검색이 안 될 때: 그 서가에서 대출이 많은, 아직 추천하지 않은 책."""
    rows = [b for b in books() if _allowed(b, shelf, seen, True, crisis, text)] or books()
    return sorted(rows, key=lambda b: -b["loan_count"])[:k]


def run(s: State):
    """서가에서 책 후보를 고른다. 검색이 실패하면 그 서가에서 많이 읽힌 책으로 바꾼다."""
    shelf_id, seen = s["feel"]["shelf"], s["visit"].get("book_ids", [])
    if shelf_id == rules.OWNER:
        return {"books": [OWNER_BOOK]}
    if not_ready(s["crisis"]):
        return {"books": popular(shelf_id, seen, text=s["text"]), "trace": skipped("books")}
    found, steps = within("books", pick, s["query"], shelf_id, s["feel"]["label"], s["season"], s["night"],
                           s["weather"], seen, s["crisis"], 6, 0 if s["crisis"] or s["chip"] or s["more"] else CHOICES - 6)
    return {"books": found or popular(shelf_id, seen, s["crisis"], text=s["text"]), "trace": steps}

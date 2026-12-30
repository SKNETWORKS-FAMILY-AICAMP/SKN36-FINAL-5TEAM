"""② 감정 읽기: TF-IDF + 로지스틱 회귀 (2026-12-15 선정). 모델 파일은 emotion-eval/save_service_model.py가 만든다."""
import time
from functools import lru_cache

import joblib
from django.conf import settings

from .. import rules
from ..library import warming
from ..state import State, trace
from . import quote

LABELS = ["기쁨", "당황", "분노", "불안", "상처", "슬픔"]


@lru_cache(maxsize=1)
def _model():
    return joblib.load(settings.BASE_DIR / "models" / "emotion_tfidf_lr.joblib")


def classify(text):
    p = _model().predict_proba([text])[0]
    i = int(p.argmax())
    return LABELS[i], round(float(p[i]), 3)


def read(text, crisis):
    """문장 → 감정과 서가. source: crisis / keyword / model / default"""
    try:
        if warming.is_set() and not _model.cache_info().currsize:  # 막 켜서 모델이 아직 안 올라왔으면 기다리지 않는다. 위기 신호의 서가는 감정과 상관없이 정해진다
            raise LookupError("warming")
        label, conf = classify(text)
    except Exception:  # 모델이 아직 없거나, 파일이 없거나 깨져도 단어 규칙으로 이어 간다
        label, conf = None, 0.0
    out = {"label": label, "confidence": conf, "ask_again": False}
    if crisis:
        return out | {"shelf": rules.TIRED, "source": "crisis"}
    if rules.SLEEPLESS.search(rules.LOOKALIKE.sub(" ", text)):
        return out | {"shelf": rules.SLEEP, "source": "keyword"}
    if label and conf >= settings.EMOTION_MIN_CONFIDENCE:
        shelf = rules.EMOTION_SHELF[label]
        # 말뭉치에 없던 말투를 기쁨으로 잘못 읽는 일을 막는다: 부정 표현이 있으면 기쁨으로 두지 않는다
        if not (shelf == rules.SLOW and rules.keyword_shelf(text) not in (None, rules.SLOW)):
            return out | {"shelf": shelf, "source": "model"}
    shelf = rules.keyword_shelf(text)
    if shelf:
        return out | {"shelf": shelf, "source": "keyword"}
    return out | {"shelf": rules.SLOW, "source": "default", "ask_again": True}


def run(s: State):
    """감정을 읽어 서가를 정한다. 모델이 실패하거나 자신이 없으면 단어 규칙으로 정한다."""
    t = time.perf_counter()
    text, crisis, flag, visit = s["text"], s["crisis"], s["flag"], s["visit"]
    more, work, author = None, None, None
    if flag:
        feel = {"label": None, "confidence": 0.0, "shelf": rules.SLOW, "source": "guardrail", "ask_again": False}
    elif not crisis and visit.get("shelf") in rules.SHELVES and (rules.MORE.search(text) or rules.MORE_QUOTE.search(text)) and not rules.keyword_shelf(text):
        # "다른 책도 보여 주세요": 바로 앞의 서가와 감정을 이어 쓴다 (RF-2.4)
        more = "quote" if rules.MORE_QUOTE.search(text) else "book"
        feel = {"label": visit.get("label"), "confidence": 0.0, "shelf": visit["shelf"], "source": "visit", "ask_again": False}
    elif not crisis and rules.OWNER_ASK.search(text):
        feel = {"label": None, "confidence": 0.0, "shelf": rules.OWNER, "source": "keyword", "ask_again": False}
    else:
        feel = read(text, crisis)
        if not crisis:
            try:
                work = quote.find_work(text)
                author = None if work else quote.find_author(text)
            except Exception:
                work = author = None
            if work or author:
                feel["ask_again"] = False
    query = "천천히 쉬어 가는 하루" if flag else rules.SHELVES[feel["shelf"]] if more else text
    return {"feel": feel, "more": more, "work": work, "author": author, "query": query,
            "trace": trace("emotion", t, label=feel["label"], confidence=feel["confidence"], source=feel["source"])}

"""오케스트레이터: 손님의 한마디 → 단비의 답. 에이전트 여섯이 일하는 순서를 LangGraph 상태 그래프로 정한다.

가드레일 → 감정 읽기 → (책 ∥ 음료 ∥ 구절) → 단비 응답. 어느 단계가 실패해도 규칙으로 채워 늘 같은 모양으로 답한다.
손님이 쓴 글과 단비의 답은 저장하거나 로그에 남기지 않는다. 로그에는 경로·시간·토큰 같은 숫자만 남긴다.
"""
import json
import logging
import re
import time

from django.conf import settings
from django.utils import timezone
from langgraph.graph import END, START, StateGraph
from langsmith import tracing_context

from . import rules
from .agents import books, danbi, drink, emotion, guardrail, quote
from .lines import WEATHER_SAY
from .state import State

log = logging.getLogger("danbi")
SEASONS = ("봄", "여름", "가을", "겨울")
PICKERS = ["books", "drink", "quote"]


def now_season():
    return SEASONS[(timezone.localtime().month % 12) // 3 - 1]


def now_night():
    return not 6 <= timezone.localtime().hour < 19


# ---- 갈림길 ----
def _after_start(s: State):
    """칩은 서가가 이미 정해져 있어 바로 고르러 간다."""
    return PICKERS if s["chip"] else "guardrail"


def _needs_llm(s: State):
    if s["chip"] or s["flag"] or s["more"] or s["work"] or s["author"] or s["feel"]["shelf"] == rules.OWNER:
        return "danbi_rule"
    if not s["crisis"] and rules.is_clear_short(s["text"], settings.RULE_MAX_CHARS):
        return "danbi_rule"
    return "danbi_llm"


def _after_llm(s: State):
    return END if s["route"] == "llm" else "danbi_rule"


def _build():
    g = StateGraph(State)
    for name, agent in (("guardrail", guardrail.run), ("emotion", emotion.run), ("books", books.run), ("drink", drink.run),
                        ("quote", quote.run), ("danbi_llm", danbi.run), ("danbi_rule", danbi.run_by_rule)):
        g.add_node(name, agent)
    g.add_node("ready", lambda s: {})  # 셋이 모두 끝나기를 기다리는 자리
    g.add_conditional_edges(START, _after_start, ["guardrail", *PICKERS])
    g.add_edge("guardrail", "emotion")
    for name in PICKERS:  # 셋은 동시에 일한다
        g.add_edge("emotion", name)
    g.add_edge(PICKERS, "ready")
    g.add_conditional_edges("ready", _needs_llm, ["danbi_llm", "danbi_rule"])
    g.add_conditional_edges("danbi_llm", _after_llm, ["danbi_rule", END])
    g.add_edge("danbi_rule", END)
    return g.compile()


GRAPH = _build()


def _book_card(b):
    """현대 도서는 서지와 자체 요약, 외부 링크만 내보낸다 (NFR-6.1)."""
    return {k: b[k] for k in ("id", "title", "author", "publisher", "pub_year", "summary", "cover_url", "external_url")}


def answer(text="", chip=None, season=None, night=None, weather=None, visit=None, *, start_llm):
    """상태를 채워 그래프를 돌리고, 끝난 상태를 화면에 보낼 모양으로 바꾼다.

    start_llm(): LLM을 부르기 직전에 한도를 센다. 한도에 닿았으면 CapReached, 아니면 실제 비용을 적는 함수를 돌려준다."""
    started = time.perf_counter()
    state = {
        "text": text, "chip": chip, "season": season if season in SEASONS else now_season(),
        "night": now_night() if night is None else night, "weather": weather, "visit": visit or {}, "start_llm": start_llm,
        "crisis": 0, "maybe": False, "flag": None, "more": None, "work": None, "author": None, "trace": [],
    }
    if chip:
        shelf_id, state["text"] = rules.CHIPS[chip]
        state["query"] = state["text"]
        state["feel"] = {"label": None, "confidence": 0.0, "shelf": shelf_id, "source": "chip", "ask_again": False}
    # 손님 말이 밖으로 나가지 않게, 환경변수가 켜져 있어도 LangSmith 추적은 늘 끈다
    with tracing_context(enabled=False):
        s = GRAPH.invoke(state)

    feel, crisis, book, passage, cup, say, steps = (s[k] for k in ("feel", "crisis", "book", "quote", "drink", "say", "trace"))
    shelf_id = feel["shelf"]
    extra = WEATHER_SAY.get(weather) if book else None
    if extra and not (crisis or s["flag"]) and not re.search(r"빗|비 오|눈 내|눈 오", say) and len(say) + len(extra) < settings.SAY_MAX_CHARS:
        say = f"{say} {extra}"

    say = quote.mark_works(say, book and book["title"])

    log.info(json.dumps({"route": s["route"], "shelf": shelf_id, "crisis": crisis,
                         "ms": round((time.perf_counter() - started) * 1000), "trace": steps}, ensure_ascii=False))
    owner = shelf_id == rules.OWNER
    if passage and not (owner or crisis or state.get("author") or state.get("work")):
        quote.remember(passage)
    # 다른 서가에서 꺼낸 책이면 화면에는 그 책이 꽂힌 서가를 적는다. visit에는 손님 마음에 맞춘 서가를 남긴다
    from_shelf = shelf_id if owner or crisis or not book else book.get("shelf_id", shelf_id)
    seen_books, seen_quotes = state["visit"].get("book_ids", []), state["visit"].get("quote_ids", [])
    out = {
        "say": say,
        "route": s["route"],
        "shelf": {"id": from_shelf, "name": rules.SHELVES[from_shelf]},
        "book": book and {**(book if owner else _book_card(book)), "why": s["why"]},  # 구절만 건넬 때는 None
        # 위기 신호에는 책을 파는 곳을 함께 보이지 않는다
        "quote": passage and {k: None if k == "buy" and crisis else v for k, v in passage.items() if k not in ("fit", "shelves", "care")},
        "drink": {k: cup.get(k) for k in ("drink_id", "name", "cup_model", "topping_ko", "description")},
        "crisis_level": crisis,
        "ask_again": feel["ask_again"],
        # 브라우저 sessionStorage에 두었다가 다음 요청에 그대로 돌려보내는 값 (서버에는 저장하지 않음)
        "visit": {
            "book_ids": ([] if owner or not book else [book["id"]]) + [i for i in seen_books if not book or i != book["id"]],
            "quote_ids": ([passage["id"]] if passage else []) + [i for i in seen_quotes if not passage or i != passage["id"]],
            "shelf": shelf_id,
            "label": feel["label"],
        },
    }
    if settings.DEBUG:
        out["trace"] = {"emotion": {k: feel[k] for k in ("label", "confidence", "source")}, "steps": steps}
    return out

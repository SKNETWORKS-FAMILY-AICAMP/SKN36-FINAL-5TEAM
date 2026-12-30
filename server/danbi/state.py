"""에이전트들이 함께 보는 상태. 에이전트끼리는 서로 부르지 않고, 여기서 읽고 자기 칸만 채운다."""
import time
from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as FutureTimeout
from operator import add
from typing import Annotated, Any, TypedDict

from django.conf import settings

pool = ThreadPoolExecutor(max_workers=8, thread_name_prefix="danbi")  # 책과 구절 고르기 (CPU를 쓰는 일)
# Claude의 답은 기다리기만 하므로 자리를 따로 넉넉히 둔다. 손님이 몰려도 고르기에 밀려 Claude를 못 부르는 일이 없다
llm_pool = ThreadPoolExecutor(max_workers=100, thread_name_prefix="danbi-llm")


class State(TypedDict, total=False):
    """요청 하나를 처리하는 동안만 메모리에 있는 공통 상태. 답이 나가면 사라진다 (저장 장치를 붙이지 않음)."""
    # 처음에 받는 값
    text: str
    chip: str | None
    season: str
    night: bool
    weather: str | None
    visit: dict
    start_llm: Any
    # 가드레일이 채우는 칸
    crisis: int
    maybe: bool
    flag: str | None
    # 감정 읽기가 채우는 칸
    feel: dict
    more: str | None  # "book" 다른 책, "quote" 다른 구절
    work: str | None
    author: str | None
    query: str
    # 책, 음료, 구절이 채우는 칸
    books: list
    drink: dict
    quotes: list
    # 단비 응답이 채우는 칸
    route: str
    book: dict
    quote: dict | None
    why: str
    say: str
    # 단계마다 걸린 시간과 결과 (글은 넣지 않음)
    trace: Annotated[list, add]


def trace(agent, t0, status="ok", **detail):
    """로그에 남길 기록 한 줄. 손님 글과 단비의 말은 넣지 않는다."""
    return [{"agent": agent, "status": status, "ms": round((time.perf_counter() - t0) * 1000), **detail}]


def skipped(agent):
    """모델을 올리는 중이라 검색을 건너뛴 기록."""
    return trace(agent, time.perf_counter(), "warming")


def within(agent, pick, *args):
    """제한 시간 안에 골라 온다. 늦거나 실패하면 빈 목록을 돌려주고 기다리지 않는다."""
    t = time.perf_counter()
    try:
        got = pool.submit(pick, *args).result(timeout=settings.PICK_TIMEOUT_SECONDS)
        return got, trace(agent, t, count=len(got))
    except Exception as e:
        return [], trace(agent, t, "timeout" if isinstance(e, FutureTimeout) else "error", error=type(e).__name__)

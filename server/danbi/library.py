"""책 목록, 읽는 서가 검색기, 날씨 말. 책과 구절 에이전트가 함께 쓴다. 임베딩 모델은 한 번만 올린다."""
import json
import re
import threading
from functools import lru_cache

from django.conf import settings

BOOKS = settings.GOYO_DATA_DIR / "books_data" / "processed" / "books.jsonl"
# "빗나가다", "나비가", 잡지 겨울호, 작품 이름 〈소나기〉 같은 말은 날씨로 보지 않는다
WEATHER_WORDS = {
    "rain": re.compile(r"빗(소리|물|방울|줄기|속|길)|우산|(?<!포)장마|(?<![〈《「『])소나기|봄비|가을비|겨울비|(?<![가-힣])비(가|는|를)? ?(오|온|올|내리|내린|그치|그친|맞)"),
    "snow": re.compile(r"눈송이|함박눈|첫눈|싸락눈|눈꽃|눈발|눈보라|눈길을 걷|(흰|하얀) 눈(이|을|은|의|밭)|(?<![가-힣])눈(이|은)? ?(내리|내린|쌓|펑펑)|겨울(밤|날| 시골| 숲| 산)|(한|의) 겨울(?!호)"),
}
_lock = threading.Lock()
warming = threading.Event()  # 서버를 켜고 모델을 올리는 동안만 켜져 있다


@lru_cache(maxsize=1)
def books():
    with open(BOOKS, encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]


_reading = None


def reading_shelf():
    """읽는 서가 검색기. 처음 한 번 몇 초~수십 초 걸리므로 서버가 켜질 때 미리 부른다."""
    global _reading
    with _lock:
        if _reading is None:
            from rag import ReadingShelf
            _reading = ReadingShelf()
        return _reading


def warm_up():
    """서버가 켜질 때 모델을 미리 올린다."""
    warming.set()
    try:
        from .agents import books as book_agent, emotion, quote
        from .rules import SLOW
        emotion._model()
        book_agent.book_vectors()
        quote.pick("따뜻한 차 한 잔", SLOW)
        quote.prepare()
        quote.load_vectors()
    finally:
        warming.clear()


def not_ready(crisis):
    """아직 모델을 올리는 중인지. 이때는 검색을 기다리지 않고 미리 정한 책과 구절로 바로 답한다. 위기 신호에는 평소처럼 기다린다."""
    return warming.is_set() and not crisis

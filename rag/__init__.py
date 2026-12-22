"""고요서가 숲길 검색 모듈 (RAG).

에이전트(서가·도서 추천, 구절 인용)는 이렇게 불러 쓴다:

    from rag import ReadingShelf
    shelf = ReadingShelf()                      # 색인이 없으면 처음 한 번 자동으로 만든다
    hits = shelf.search("잠 못 드는 밤에 읽을 시", mode="comfort", k=3)
    for h in hits:
        print(h.title, h.author, h.text)       # text = 원문 (화면 표시·인용용)
"""
from .reading_shelf import ReadingShelf, Hit, COMFORT, LOOKUP

__all__ = ["ReadingShelf", "Hit", "COMFORT", "LOOKUP"]

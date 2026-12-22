"""명령줄 사용법 (goyo-data 폴더에서):

    python -m rag build                          색인 만들기 (처음 한 번, 또는 chunks.jsonl 이 바뀌었을 때)
    python -m rag search "잠 못 드는 밤"          위로 추천 모드로 찾기
    python -m rag search "진달래꽃" --mode lookup  모든 작품에서 찾기
    python -m rag works                          색인된 작품 목록
"""
import argparse
import sys

from .reading_shelf import ReadingShelf, COMFORT, LOOKUP, STORE


def main(argv=None):
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")  # 윈도우 PowerShell 한글 깨짐 방지
    p = argparse.ArgumentParser(prog="python -m rag", description="읽는 서가 검색")
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("build", help="색인 다시 만들기")
    s = sub.add_parser("search", help="검색")
    s.add_argument("query")
    s.add_argument("--mode", choices=[COMFORT, LOOKUP], default=COMFORT)
    s.add_argument("-k", type=int, default=5)
    s.add_argument("--title")
    s.add_argument("--author")
    s.add_argument("--one-per-work", action="store_true")
    sub.add_parser("works", help="작품 목록")
    a = p.parse_args(argv)

    if a.cmd == "build":
        shelf = ReadingShelf(auto_build=False)
        print(f"청크 {shelf.build()}개 색인 완료 → {STORE}")
    elif a.cmd == "search":
        shelf = ReadingShelf()
        for i, h in enumerate(shelf.search(a.query, a.mode, a.k, a.title, a.author, a.one_per_work), 1):
            warn = f"  [경고: {', '.join(h.content_warnings)}]" if h.content_warnings else ""
            print(f"\n{i}. {h.title} / {h.author}  (유사도 {h.score}){warn}\n   {h.text[:160]}…")
    elif a.cmd == "works":
        for t, au, ok in ReadingShelf().works():
            print(f"{'○' if ok else '×'} {t} / {au}")
        print("\n○ = 위로 추천 가능, × = 내용 경고로 위로 추천 제외")


if __name__ == "__main__":
    main()

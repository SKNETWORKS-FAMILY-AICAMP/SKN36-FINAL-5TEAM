"""긴 글을 조각으로 나눠 색인하는 방식의 자동 시험. 모델 대신 가짜 임베딩을 쓰고, 색인은 임시 폴더에 만든다."""
import json
import re
import tempfile
from pathlib import Path

import numpy as np
from django.test import SimpleTestCase

from rag import LOOKUP, ReadingShelf
from rag.reading_shelf import PIECE_MARK, PIECE_TOKENS, doc_text, split_text

WORDS = ["나무", "바람", "호수", "별빛", "우산", "편지", "국수", "기차"]
INFO = {f"긴 글{n}": {"summary": "숲에서 하루를 보내는 이야기", "moods": ["고요"]} for n in range(3)}


def count(text):
    return len(re.findall(r"\w+|[^\w\s]", text)) + 2


def embed(texts, is_query):
    """낱말이 몇 번 나오는지로 만든 벡터."""
    v = np.array([[t.count(w) + 0.01 for w in WORDS] for t in texts])
    return (v / np.linalg.norm(v, axis=1, keepdims=True)).tolist()


embed.model_name, embed.count_tokens = "fake", count


def row(n, i, body):
    return {"id": f"글{n}#{i}", "title": f"긴 글{n}", "author": "작가", "lang": "ko", "category": "소설", "source": f"글{n}",
            "text": body, "search_text": body, "content_warnings": [], "calm_ok": True, "rights": "own"}


def long_body(word):
    return "나무 아래에서 바람 소리를 들었다.\n\n" * 60 + f"그리고 {word} {word} {word} 이야기를 했다."


ROWS = [row(n, i, long_body(WORDS[2 + n * 2 + i])) for n in range(3) for i in range(2)] + [row(0, 9, "짧은 글이다.")]


class SplitTests(SimpleTestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)  # 윈도우에서는 Chroma가 파일을 잡고 있을 때가 있다
        self.addCleanup(tmp.cleanup)
        self.dir = Path(tmp.name)
        (self.dir / "chunks.jsonl").write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in ROWS), encoding="utf-8")
        (self.dir / "_work_info.json").write_text(json.dumps(INFO, ensure_ascii=False), encoding="utf-8")

    def shelf(self, embedder=embed, **k):
        return ReadingShelf(self.dir / "chunks.jsonl", self.dir / "store", embedder, **k)

    def test_pieces_are_short_and_lose_nothing(self):
        one_line = row(0, 0, "쉼표로만 이어지는 아주 긴 문장이고, " * 200)
        for r in ROWS + [one_line]:
            pieces = split_text(r, INFO, count)
            head = doc_text(dict(r, _summary=True), INFO)
            self.assertLessEqual(max(map(count, pieces)), PIECE_TOKENS)
            self.assertTrue(all(p.startswith(head) for p in pieces))
            at = 0  # 조각을 차례로 이으면(겹친 곳 빼고) 본문이 빠짐없이 나온다
            for body in (p[len(head) + 1:] for p in pieces):
                start = max(i for i in range(at + 1) if r["search_text"].startswith(body, i))
                at = max(at, start + len(body))
            self.assertEqual(at, len(r["search_text"]))
        self.assertEqual(len(split_text(ROWS[-1], INFO, count)), 1)
        self.assertEqual(len(split_text(ROWS[0], INFO, None)), 1)

    def test_search_returns_different_chunks_and_reads_the_end(self):
        s = self.shelf()
        self.assertGreater(s.col.count(), len(s.rows))
        self.assertEqual(len(s._emb_ids), len(s.rows))
        for n, r in enumerate(ROWS[:-1]):
            hits = s.search(WORDS[2 + n] if 2 + n < len(WORDS) else "나무", mode=LOOKUP, k=5)
            self.assertEqual(len({h.id for h in hits}), 5)
            self.assertFalse([h.id for h in hits if PIECE_MARK in h.id])
            self.assertEqual(hits[0].id, r["id"])  # 끝에만 나오는 낱말로 찾는다
            self.assertEqual(hits[0].text, r["text"])
        self.assertEqual([t for t, _, _ in s.works()], sorted(INFO))

    def test_cut_index_is_built_again(self):
        calls = []

        def dies(texts, is_query):
            calls.append(1)
            if len(calls) == 2:
                raise KeyboardInterrupt
            return embed(texts, is_query)
        dies.model_name, dies.count_tokens = embed.model_name, count
        with self.assertRaises(KeyboardInterrupt):
            self.shelf(dies, auto_build=False).build(batch=8)
        cut = self.shelf(auto_build=False)
        self.assertEqual(cut.col.count(), 8)
        self.assertTrue(cut.needs_rebuild())
        whole = self.shelf()  # 다시 켜면 스스로 새로 만든다
        self.assertFalse(whole.needs_rebuild())
        self.assertFalse(self.shelf(auto_build=False).needs_rebuild())
        whole.col.delete(ids=[whole.rows[0]["id"]])
        self.assertTrue(self.shelf(auto_build=False).needs_rebuild())  # 개수가 맞지 않아도

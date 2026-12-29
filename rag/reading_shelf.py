"""읽는 서가(reading_shelf/chunks.jsonl) 벡터 검색.

- 임베딩: 청크의 search_text (현대 한글). 결과로는 원문 text 를 돌려준다.
- 모드
    comfort : 감정·위로 추천. calm_ok == True 인 작품만 (폭력·성매매 등 내용 경고 작품 제외)
    lookup  : 작품 직접 찾기·구절 인용. 거르지 않는다. title/author 로 좁힐 수 있다.
- 하이브리드 검색: 의미 검색(임베딩)과 키워드 검색(BM25, 글자 2개 단위)을 순위 융합(RRF)으로 섞는다.
  '인력거꾼', '별'처럼 낱말이 분명한 질문은 키워드 쪽이, 분위기 질문은 의미 쪽이 잡아 준다.
- 각 청크 앞에 작품 제목·작가·줄거리·분위기(reading_shelf/_work_info.json)를 붙여 색인한다.
  청크 하나만 봐서는 어떤 작품인지 알기 어려운 문제를 줄인다.
- 긴 청크는 벡터만 여러 조각(머리글까지 256토큰)으로 나눠 만든다. 모델이 읽는 길이를 넘는 뒷부분도 뜻으로 찾기 위해서다.
  청크의 의미 점수는 조각 점수 중 가장 높은 값이다. 결과로 돌려주는 글, 청크 번호, 키워드 검색은 나누지 않는다.
- 저장: Chroma (로컬 폴더에 저장, 다시 실행하면 그대로 씀). chunks.jsonl 이 바뀌면 자동으로 다시 만든다.
- 저작권 구분: 청크마다 rights 가 있다. public_domain(만료 저작물) / author_consent(계약 작가 이용 허락 작품,
  동의를 받은 작품) / own(본인 작품). 작가 이용 허락 작품을 인용할 때는 작가 이름을 꼭 함께 보여 준다.
- 임베딩 모델: 기본 intfloat/multilingual-e5-small (무료, 한국어 지원, 최대 512토큰, CPU로 충분).
  바꾸려면 환경변수 GOYO_EMBED_MODEL 에 다른 sentence-transformers 모델 이름을 준다.
"""
from __future__ import annotations

import hashlib
import json
import math
import os
import pathlib
import re
from collections import Counter
from dataclasses import dataclass, field, asdict
from typing import Callable, Optional, Sequence

import numpy as np

COMFORT = "comfort"
LOOKUP = "lookup"

ROOT = pathlib.Path(__file__).resolve().parent.parent          # goyo-data/
CHUNKS = ROOT / "reading_shelf" / "chunks.jsonl"
WORK_INFO = ROOT / "reading_shelf" / "_work_info.json"   # 작품별 줄거리·분위기 (검색 보강용)
INDEX_VERSION = "5"  # 색인 만드는 방식이 바뀌면 올린다 (자동 재색인)
RRF_K = 60
PIECE_TOKENS = 256    # 벡터 하나에 담는 글의 최대 길이 (머리글 포함)
PIECE_OVERLAP = 30    # 이웃한 조각끼리 겹치는 길이
PIECE_MARK = "@@"     # 둘째 조각부터의 색인 번호: '청크 번호@@1'
STORE = pathlib.Path(os.environ.get("GOYO_RAG_STORE", ROOT / "rag_store"))
COLLECTION = "reading_shelf"
DEFAULT_MODEL = os.environ.get("GOYO_EMBED_MODEL", "intfloat/multilingual-e5-small")

Embedder = Callable[[Sequence[str], bool], list]  # (texts, is_query) -> vectors


@dataclass
class Hit:
    id: str
    title: str
    author: str
    text: str                    # 원문 (화면 표시·인용)
    search_text: str             # 현대 한글 (검색에 쓴 글)
    score: float                 # 융합 점수 (높을수록 잘 맞음, 순위 비교용)
    calm_ok: bool
    content_warnings: list = field(default_factory=list)
    source: str = ""
    dense_score: Optional[float] = None   # 의미 검색 코사인 유사도 (의미 쪽에서 안 잡혔으면 None)
    summary: str = ""                      # 작품 줄거리 (추천 이유 설명에 쓸 수 있음)
    rights: str = "public_domain"          # public_domain / author_consent(작가 이용 허락) / own
    section: str = ""                      # 소설의 장 이름 (예: 'Part 3 : 도윤이 내려오다'). 시·만료 저작물은 빈 값

    def to_dict(self):
        return asdict(self)


def sentence_transformer_embedder(model_name: str = DEFAULT_MODEL) -> Embedder:
    """sentence-transformers 임베더. e5 계열은 query:/passage: 머리말을 붙여야 성능이 난다."""
    from sentence_transformers import SentenceTransformer
    model = SentenceTransformer(model_name)
    e5 = "e5" in model_name.lower()

    def embed(texts, is_query):
        if e5:
            texts = [("query: " if is_query else "passage: ") + t for t in texts]
        return model.encode(list(texts), normalize_embeddings=True,
                            batch_size=16, show_progress_bar=not is_query).tolist()
    embed.model_name = model_name
    embed.count_tokens = lambda t: len(model.tokenizer(("passage: " if e5 else "") + t, truncation=False, verbose=False)["input_ids"])
    return embed


def _file_hash(*paths) -> str:
    h = hashlib.sha256(INDEX_VERSION.encode())
    for p in paths:
        p = pathlib.Path(p)
        if p.exists():
            h.update(p.read_bytes())
    return h.hexdigest()[:16]


def load_work_info(path: pathlib.Path = WORK_INFO) -> dict:
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}


def doc_text(row: dict, info: dict) -> str:
    """색인에 넣는 글: 제목·작가·줄거리·분위기 + 현대 한글 본문. 작품 요약 항목은 머리글만."""
    w = info.get(row["title"], {})
    head = f"{row['title']} / {row['author']}."
    if w.get("summary"):
        head += f" {w['summary']}"
    if w.get("moods"):
        head += f" 분위기: {', '.join(w['moods'])}."
    if row.get("_summary"):
        return head
    return f"{head}\n{row['search_text']}"


def _units(body: str, budget: int, count: Callable[[str], int]) -> list:
    """글을 문장·행 단위로 나눈다. 이어 붙이면 원래 글과 같다. 한 단위가 budget 보다 길면 띄어쓰기에서 나눈다."""
    out = []
    for u in re.findall(r".+?(?:[.!?。…]+[\"'”’」』)]*\s+|\n+|$)", body, flags=re.S):
        if count(u) <= budget:
            out.append(u)
            continue
        cur = ""
        for w in re.findall(r"\s*\S+\s*", u):
            if cur and count(cur + w) > budget:
                out.append(cur)
                cur = ""
            cur += w
        out.append(cur)
    return out


def split_text(row: dict, info: dict, count: Optional[Callable[[str], int]]) -> list:
    """doc_text 를 PIECE_TOKENS 이하 조각으로 나눈다. 조각마다 머리글을 붙인다. 토큰을 셀 수 없으면 나누지 않는다."""
    full = doc_text(row, info)
    if count is None or row.get("_summary") or count(full) <= PIECE_TOKENS:
        return [full]
    head = doc_text(dict(row, _summary=True), info) + "\n"
    empty = count("")  # 접두어와 문장 기호의 길이
    units = _units(row["search_text"], max(20, PIECE_TOKENS - count(head)), lambda t: count(t) - empty)

    def fits(i, j):
        return count(head + "".join(units[i:j])) <= PIECE_TOKENS

    out, i = [], 0
    while True:
        j = i + 1
        while j < len(units) and fits(i, j + 1):
            j += 1
        out.append(head + "".join(units[i:j]))
        if j >= len(units):
            return out
        start = j  # 다음 조각은 앞 조각 끝의 문장 몇 개부터 겹쳐 시작한다
        while start - 1 > i and count("".join(units[start - 1:j])) - empty <= PIECE_OVERLAP and fits(start - 1, j + 1):
            start -= 1
        i = start


class _Pooled:
    """조각 벡터 묶음. `묶음 @ 질문` 은 청크마다 가장 높은 조각 점수를 돌려준다."""

    def __init__(self, vectors: np.ndarray, starts: np.ndarray):
        self.vectors, self.starts = vectors, starts  # starts: 청크마다 첫 조각이 있는 줄
        self.shape, self.nbytes = (len(starts), vectors.shape[1]), vectors.nbytes

    def __matmul__(self, q):
        return np.maximum.reduceat(self.vectors @ q, self.starts)


def index_rows(rows: list, info: dict) -> list:
    """청크 + 작품마다 '요약 항목' 하나. 청크가 1개뿐인 짧은 시도 긴 소설과 같은 조건으로 겨루게 한다.
    요약 항목이 검색되면 그 작품의 첫 청크 원문을 보여 준다."""
    out, seen = list(rows), set()
    for r in rows:
        if r["title"] in seen or r["title"] not in info:
            continue
        seen.add(r["title"])
        out.append(dict(r, id=f"{r['source']}#요약", _summary=True))
    return out


def _terms(text: str) -> list:
    """키워드 검색용 낱말: 띄어쓰기 단위 낱말 + 글자 2개 묶음 (한국어 조사·어미 차이를 흡수)."""
    out = []
    for tok in re.findall(r"\w+", text.lower()):
        if len(tok) <= 2:
            out.append(tok)
        out.extend(tok[i:i + 2] for i in range(len(tok) - 1))
    return out


class _BM25:
    def __init__(self, docs: list, k1: float = 1.2, b: float = 0.75):
        self.tfs = [Counter(_terms(d)) for d in docs]
        self.lens = [sum(tf.values()) for tf in self.tfs]
        self.avg = sum(self.lens) / max(len(self.lens), 1)
        df = Counter(t for tf in self.tfs for t in tf)
        n = len(docs)
        self.idf = {t: math.log(1 + (n - d + 0.5) / (d + 0.5)) for t, d in df.items()}
        self.k1, self.b = k1, b

    def scores(self, query: str) -> list:
        q = set(_terms(query))
        out = []
        for tf, ln in zip(self.tfs, self.lens):
            s = 0.0
            for t in q:
                if t in tf:
                    f = tf[t]
                    s += self.idf[t] * f * (self.k1 + 1) / (f + self.k1 * (1 - self.b + self.b * ln / self.avg))
            out.append(s)
        return out


def load_chunks(path: pathlib.Path = CHUNKS) -> list:
    with open(path, encoding="utf-8") as f:
        rows = [json.loads(line) for line in f if line.strip()]
    for r in rows:  # 예전 형식(필드 없음)도 읽을 수 있게
        r.setdefault("search_text", r["text"])
        r.setdefault("content_warnings", [])
        r.setdefault("calm_ok", True)
        r.setdefault("rights", "public_domain")
    return rows


class ReadingShelf:
    """읽는 서가 검색기. 에이전트마다 하나 만들어 재사용한다 (모델 로딩이 몇 초 걸림)."""

    def __init__(self, chunks_path=CHUNKS, store_path=STORE, embedder: Optional[Embedder] = None,
                 model_name: str = DEFAULT_MODEL, auto_build: bool = True):
        import chromadb
        self.chunks_path = pathlib.Path(chunks_path)
        self.work_info_path = self.chunks_path.parent / WORK_INFO.name
        self.embedder = embedder or sentence_transformer_embedder(model_name)
        self.model_name = getattr(self.embedder, "model_name", "custom")
        pathlib.Path(store_path).mkdir(parents=True, exist_ok=True)
        self.client = chromadb.PersistentClient(path=str(store_path))
        self.col = self.client.get_or_create_collection(COLLECTION, metadata={"hnsw:space": "cosine"})
        if auto_build and self.needs_rebuild():
            self.build()
        self._load_keyword_index()

    def _load_keyword_index(self):
        self.info = load_work_info(self.work_info_path)
        self.rows = index_rows(load_chunks(self.chunks_path), self.info)
        self.bm25 = _BM25([doc_text(r, self.info) for r in self.rows])
        # 의미 검색은 색인 전체와 정확히 비교한다 (청크 1~2천 개라 빠름).
        # Chroma 의 근사 검색(HNSW)은 calm_ok 같은 조건을 걸면 가장 비슷한 청크를 놓칠 때가 있다.
        got = self.col.get(include=["embeddings"])
        at = {}  # 청크 번호 → 조각들이 있는 줄
        for i, id_ in enumerate(got["ids"]):
            at.setdefault(id_.split(PIECE_MARK)[0], []).append(i)
        self._emb_ids = list(at)
        self._emb = np.zeros((0, 1))
        if at:
            starts = np.cumsum([0] + [len(v) for v in at.values()])[:-1]
            self._emb = _Pooled(np.asarray(got["embeddings"], dtype=np.float32)[[i for v in at.values() for i in v]], starts)

    # ---------- 색인 ----------
    def needs_rebuild(self) -> bool:
        meta = self.col.metadata or {}
        return (self.col.count() == 0
                or meta.get("vectors") != self.col.count()  # 다 넣은 뒤에만 적는 수. 없거나 다르면 도중에 끊긴 색인이다
                or meta.get("chunks_hash") != _file_hash(self.chunks_path, self.work_info_path)
                or meta.get("model") != self.model_name)

    def build(self, batch: int = 64) -> int:
        """chunks.jsonl 을 읽어 색인을 처음부터 다시 만든다. 적재한 청크 수를 돌려준다."""
        info = load_work_info(self.work_info_path)
        rows = index_rows(load_chunks(self.chunks_path), info)
        self.client.delete_collection(COLLECTION)
        self.col = self.client.create_collection(COLLECTION, metadata={
            "hnsw:space": "cosine", "model": self.model_name})
        done = {"chunks_hash": _file_hash(self.chunks_path, self.work_info_path), "model": self.model_name}
        count = getattr(self.embedder, "count_tokens", None)
        pieces = [(r, n, text) for r in rows for n, text in enumerate(split_text(r, info, count))]
        for i in range(0, len(pieces), batch):
            part = pieces[i:i + batch]
            self.col.add(
                ids=[f"{r['id']}{PIECE_MARK}{n}" if n else r["id"] for r, n, _ in part],
                embeddings=self.embedder([text for _, _, text in part], False),
                documents=["" if n else r["search_text"] for r, n, _ in part],  # 글과 원문은 첫 조각에만 둔다
                metadatas=[{
                    "title": r["title"], "author": r["author"], "lang": r["lang"],
                    "category": r["category"], "source": r["source"],
                    "calm_ok": bool(r["calm_ok"]),
                    # Chroma 메타데이터는 목록을 못 담아서 '|' 로 잇는다
                    "content_warnings": "|".join(r["content_warnings"]),
                    "text": "" if n else r["text"],
                    "rights": r["rights"],
                } for r, n, _ in part])
        self.col.modify(metadata={**done, "vectors": len(pieces)})
        self._load_keyword_index()
        return sum(not r.get("_summary") for r in rows)

    # ---------- 검색 ----------
    def search(self, query: str, mode: str = COMFORT, k: int = 5, title: Optional[str] = None,
               author: Optional[str] = None, one_per_work: bool = False) -> list:
        """query 와 비슷한 청크를 찾는다.

        mode="comfort": 위로 추천용. 내용 경고 작품(calm_ok=False)은 빼고 찾는다.
        mode="lookup" : 직접 찾기·인용용. 모든 작품에서 찾는다.
        title/author  : 특정 작품·작가 안에서만 찾을 때 (예: 구절 인용 에이전트)
        one_per_work  : 같은 작품은 가장 비슷한 청크 하나만 (도서 추천 목록용)
        """
        if mode not in (COMFORT, LOOKUP):
            raise ValueError(f"mode 는 '{COMFORT}' 또는 '{LOOKUP}' 이어야 합니다: {mode!r}")

        def allowed(r):
            return ((mode == LOOKUP or r["calm_ok"]) and (not title or r["title"] == title)
                    and (not author or r["author"] == author))

        pool = [r for r in self.rows if allowed(r)]
        if not pool:
            return []
        depth = min(len(pool), max(k * 8, 40))  # 두 검색에서 각각 이만큼 뽑아 섞는다
        if one_per_work:  # 작품 단위로 겨루므로 더 넓게 본다 (긴 소설은 청크가 수백 개)
            depth = min(len(pool), max(k * 40, 200))

        # 1) 의미 검색: 저장된 임베딩과 코사인 유사도 (정규화된 벡터라 내적)
        allowed_ids = {r["id"] for r in pool}
        q = np.asarray(self.embedder([query], True)[0], dtype=np.float32)
        sims = self._emb @ q if len(self._emb_ids) else []
        cand = sorted((i for i, id_ in enumerate(self._emb_ids) if id_ in allowed_ids), key=lambda i: -sims[i])
        dense_all = [self._emb_ids[i] for i in cand]
        dense_sim = {self._emb_ids[i]: round(float(sims[i]), 4) for i in cand}
        dense_rank = {id_: i for i, id_ in enumerate(dense_all[:depth])}

        # 2) 키워드 검색 (BM25)
        kw = self.bm25.scores(query)
        by_id = {r["id"]: (r, kw[i]) for i, r in enumerate(self.rows)}
        ranked = sorted((r for r in pool if by_id[r["id"]][1] > 0), key=lambda r: -by_id[r["id"]][1])[:depth]
        kw_rank = {r["id"]: i for i, r in enumerate(ranked)}

        # 3) 순위 융합 (RRF)
        fused = {}
        for ranks in (dense_rank, kw_rank):
            for id_, rk in ranks.items():
                fused[id_] = fused.get(id_, 0.0) + 1.0 / (RRF_K + rk + 1)

        order = sorted(fused, key=lambda i: -fused[i])
        if one_per_work:
            # 작품 단위로 겨룬다 (청크가 수백 개인 긴 소설이 짧은 시를 밀어내지 않게).
            #  - 의미 쪽 작품 순위: 작품마다 하나뿐인 '요약 항목'(제목·줄거리·분위기)의 유사도. 요약이 없으면 가장 비슷한 청크.
            #  - 키워드 쪽 작품 순위: 작품 청크 중 가장 높은 키워드 점수.
            #  두 순위를 RRF 로 합치고, 작품마다 가장 잘 맞는 실제 청크를 대표로 보여 준다.
            title_of = {r["id"]: r["title"] for r in pool}
            wdense = {}
            for id_ in dense_all:
                r = by_id[id_][0]
                t = r["title"]
                if r.get("_summary"):
                    wdense[t] = dense_sim[id_]
                elif t not in self.info:
                    wdense.setdefault(t, dense_sim[id_])
            wkw = {}
            for r in pool:
                sc = by_id[r["id"]][1]
                if sc > 0 and sc > wkw.get(r["title"], 0):
                    wkw[r["title"]] = sc
            wfused = {}
            for scores in (wdense, wkw):
                for wr, t in enumerate(sorted(scores, key=lambda t: -scores[t])):
                    wfused[t] = wfused.get(t, 0.0) + 1.0 / (RRF_K + wr + 1)
            # 대표 청크: 청크 단위 융합 점수가 가장 높은 실제 청크 (없으면 요약 항목 = 첫 청크 원문)
            chunk_score = {id_: 1.0 / (RRF_K + n + 1) for n, id_ in enumerate(dense_all)}
            for id_, rk in kw_rank.items():
                chunk_score[id_] = chunk_score.get(id_, 0.0) + 1.0 / (RRF_K + rk + 1)
            best = {}
            for id_ in sorted(chunk_score, key=lambda i: -chunk_score[i]):
                t = title_of.get(id_)
                if not t:
                    continue
                if t not in best or (by_id[best[t]][0].get("_summary") and not by_id[id_][0].get("_summary")):
                    best[t] = id_
            order = [best[t] for t in sorted(wfused, key=lambda t: -wfused[t]) if t in best]
            fused = {best[t]: wfused[t] for t in wfused if t in best}

        hits = []
        for id_ in order:
            r = by_id[id_][0]
            hits.append(Hit(id=id_, title=r["title"], author=r["author"], text=r["text"],
                            search_text=r["search_text"], score=round(fused[id_] * 1000, 2),
                            calm_ok=bool(r["calm_ok"]), content_warnings=list(r["content_warnings"]),
                            source=r["source"], dense_score=dense_sim.get(id_),
                            summary=self.info.get(r["title"], {}).get("summary", ""),
                            rights=r["rights"], section=r.get("section", "")))
            if len(hits) >= k:
                break
        return hits

    def works(self, mode: str = LOOKUP) -> list:
        """색인에 들어 있는 작품 목록 [(제목, 작가, calm_ok)].
        소설집처럼 일부 장만 위로 추천에서 빠지는 작품은 calm_ok=True (추천 가능한 장이 있음) 로 한 번만 나온다."""
        out = {}
        for m in self.rows:
            key = (m["title"], m["author"])
            out[key] = out.get(key, False) or bool(m["calm_ok"])
        return sorted((t, a, ok) for (t, a), ok in out.items() if mode == LOOKUP or ok)

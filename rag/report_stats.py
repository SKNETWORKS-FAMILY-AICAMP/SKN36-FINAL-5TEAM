"""벡터DB 구축 결과서(WBS 4.5)에 넣을 값을 잰다. goyo-data 폴더에서:

    .venv\\Scripts\\python.exe -m rag.report_stats

색인을 처음부터 다시 만들고(적재 시간), 저장된 내용이 원천 파일과 같은지 확인하고,
검색 시험·방법 비교·근사 검색 비교·도서 Recall@20·응답 시간을 재서 rag_report_stats.json 에 남긴다.
작품과 책의 원문은 결과 파일에 넣지 않는다 (제목과 점수만).
"""
import contextlib
import io
import json
import os
import pathlib
import platform
import statistics
import sys
import time
from importlib.metadata import version

import numpy as np

from . import sample_test
from .reading_shelf import (COMFORT, LOOKUP, PIECE_MARK, PIECE_TOKENS, ROOT, STORE, ReadingShelf, _file_hash, doc_text, split_text)

QUESTIONS = pathlib.Path(__file__).with_name("eval_questions.json")
OUT = ROOT / "rag_report_stats.json"


def ms(samples):
    s = sorted(samples)
    return {"n": len(s), "mean": round(statistics.mean(s), 1), "p50": round(s[len(s) // 2], 1),
            "p95": round(s[min(len(s) - 1, int(len(s) * 0.95))], 1), "max": round(s[-1], 1)}


def timed(fn, *a, **k):
    t = time.perf_counter()
    r = fn(*a, **k)
    return r, (time.perf_counter() - t) * 1000


def summary(ranks):
    n = len(ranks)
    return {"n": n, "top1": sum(r == 1 for r in ranks), "top3": sum(bool(r) and r <= 3 for r in ranks),
            "mrr": round(sum(1 / r for r in ranks if r) / n, 3), "ranks": ranks}


def work_order(shelf, query, mode, how):
    """작품 순서. sem: 청크 의미 점수만, sem_sum: 요약 항목 의미 점수만, kw: 키워드만, rrf: 청크 단위 융합, service: 지금 쓰는 방식."""
    if how == "service":
        return [h.title for h in shelf.search(query, mode=mode, k=200, one_per_work=True)]
    if how == "rrf":
        got = shelf.search(query, mode=mode, k=len(shelf.rows))
        return list(dict.fromkeys(h.title for h in got))
    rows = [r for r in shelf.rows if mode == LOOKUP or r["calm_ok"]]
    if how == "kw":
        s = dict(zip((r["id"] for r in shelf.rows), shelf.bm25.scores(query)))
        rows = [r for r in rows if s[r["id"]] > 0]
    else:
        q = np.asarray(shelf.embedder([query], True)[0], dtype=np.float32)
        s = dict(zip(shelf._emb_ids, (shelf._emb @ q).tolist()))
        rows = [r for r in rows if bool(r.get("_summary")) == (how == "sem_sum")]
    return list(dict.fromkeys(r["title"] for r in sorted(rows, key=lambda r: -s[r["id"]])))


def rank_of(order, want):
    want = (want,) if isinstance(want, str) else want
    return min((order.index(w) + 1 for w in want if w in order), default=None)


def check_store(shelf):
    """저장된 색인을 다시 읽어 원천 파일과 하나씩 맞춰 본다."""
    got = shelf.col.get(include=["embeddings", "metadatas", "documents"])
    by = {i: (m, d) for i, m, d in zip(got["ids"], got["metadatas"], got["documents"])}
    emb = np.asarray(got["embeddings"], dtype=np.float32)
    norm = np.linalg.norm(emb, axis=1)
    wrong = sum(r["id"] not in by or by[r["id"]][0]["text"] != r["text"] or by[r["id"]][1] != r["search_text"]
                or by[r["id"]][0]["calm_ok"] != bool(r["calm_ok"]) or by[r["id"]][0]["rights"] != r["rights"]
                or by[r["id"]][0]["content_warnings"] != "|".join(r["content_warnings"]) for r in shelf.rows)
    count = getattr(shelf.embedder, "count_tokens", None)
    lens = [count(doc_text(r, shelf.info)) for r in shelf.rows] if count else []
    pieces = [split_text(r, shelf.info, count) for r in shelf.rows]
    plens = [count(p) for ps in pieces for p in ps] if count else []
    dist = lambda v: {"median": int(np.median(v)), "p95": int(np.percentile(v, 95)), "max": max(v),
                      "over_512": sum(n > 512 for n in v), "over_piece": sum(n > PIECE_TOKENS for n in v)} if v else None
    want = {f"{r['id']}{PIECE_MARK}{n}" if n else r["id"] for r, ps in zip(shelf.rows, pieces) for n in range(len(ps))}
    return {"count": shelf.col.count(), "items": len(shelf.rows), "pieces": sum(map(len, pieces)), "pieces_match": want == set(by),
            "split_items": sum(len(p) > 1 for p in pieces), "chunks": sum(not r.get("_summary") for r in shelf.rows),
            "summaries": sum(bool(r.get("_summary")) for r in shelf.rows), "works": len({r["title"] for r in shelf.rows}),
            "unique_ids": len(by), "mismatch": wrong, "dim": int(emb.shape[1]), "nan": int(np.isnan(emb).sum()),
            "norm_min": round(float(norm.min()), 4), "norm_max": round(float(norm.max()), 4),
            "metadata": {k: v for k, v in (shelf.col.metadata or {}).items()},
            "tokens": dist(lens), "piece_tokens": dist(plens)}  # tokens: 나누기 전 항목 길이, piece_tokens: 벡터로 만든 조각 길이


def ann_overlap(shelf, queries):
    """Chroma 근사 검색(HNSW) 상위 10개가 전수 비교 상위 10개와 얼마나 같은지."""
    out = {}
    ok_ids = {r["id"] for r in shelf.rows if r["calm_ok"]}
    for name, where in (("lookup", None), ("comfort", {"calm_ok": True})):
        same, first, ann_ms, exact_ms = [], [], [], []
        for q in queries:
            v = shelf.embedder([q], True)[0]
            res, t = timed(shelf.col.query, query_embeddings=[v], n_results=100, where=where, include=[])
            ann_ms.append(t)
            t0 = time.perf_counter()
            sims = shelf._emb @ np.asarray(v, dtype=np.float32)
            exact = [shelf._emb_ids[i] for i in np.argsort(-sims) if where is None or shelf._emb_ids[i] in ok_ids][:10]
            exact_ms.append((time.perf_counter() - t0) * 1000)
            near = list(dict.fromkeys(i.split(PIECE_MARK)[0] for i in res["ids"][0]))[:10]  # 조각 100개에서 서로 다른 청크 10개
            same.append(len(set(near) & set(exact)) / 10)
            first.append(near[:1] == exact[:1])
        out[name] = {"queries": len(queries), "overlap10": round(statistics.mean(same), 4), "worst": min(same),
                     "top1_same": sum(first), "ann_ms": ms(ann_ms), "exact_ms": ms(exact_ms)}
    return out


def books_eval(cases):
    """도서 추천이 실제로 쓰는 벡터와 질의 모양으로 상위 20권 안에 정답 책이 드는지 센다."""
    sys.path.insert(0, str(ROOT / "server"))
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    import django
    django.setup()
    from danbi import rules
    from danbi.agents import books as agent
    from danbi.library import books, reading_shelf
    rows = books()
    ids = [b["id"].split(":")[-1] for b in rows]
    vec, first_ms = timed(agent.book_vectors)
    embed = reading_shelf().embedder
    out = {"books": len(rows), "vectors": list(vec.shape), "norm_ok": bool(np.allclose(np.linalg.norm(vec, axis=1), 1, atol=1e-3)),
           "cases": []}
    pick_ms = []
    for shelf, text, want in cases:
        assert all(w in ids for w in want), (text, [w for w in want if w not in ids])
        q_all = np.asarray(embed([text], True)[0], dtype=np.float32)
        q_shelf = np.asarray(embed([f"{text} ({rules.SHELVES[shelf]})"], True)[0], dtype=np.float32)
        order_all = [ids[i] for i in np.argsort(-(vec @ q_all))]
        inside = [i for i, b in enumerate(rows) if b["shelf_id"] == shelf]
        order_shelf = [ids[i] for i in sorted(inside, key=lambda i: -float(vec[i] @ q_shelf))]
        got, t = timed(agent.pick, text, shelf, None, "겨울", True, None, (), 0, 3)
        pick_ms.append(t)
        title = dict(zip(ids, (b["title"] for b in rows)))
        out["cases"].append({"shelf": shelf, "q": text, "want": [title[w] for w in want],
                             "all_ranks": [order_all.index(w) + 1 for w in want],
                             "shelf_ranks": [order_shelf.index(w) + 1 if w in order_shelf else None for w in want],
                             "picked": [b["title"] for b in got]})
    for key in ("all_ranks", "shelf_ranks"):
        for k in (5, 10, 20):
            out[f"{key}_hit{k}"] = sum(any(r and r <= k for r in c[key]) for c in out["cases"])
            out[f"{key}_recall{k}"] = round(statistics.mean(sum(bool(r) and r <= k for r in c[key]) / len(c[key]) for c in out["cases"]), 4)
    out["pick_ms"] = ms(pick_ms)
    return out


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ev = json.loads(QUESTIONS.read_text(encoding="utf-8"))
    out = {"measured_at": time.strftime("%Y-%m-%d %H:%M"), "python": platform.python_version(), "os": platform.platform(),
           "cpu": platform.processor(), "cores": os.cpu_count(),
           "packages": {p: version(p) for p in ("chromadb", "sentence-transformers", "torch", "numpy")}}

    def save():
        OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")

    print("1/7 색인 만들기")
    shelf, load = timed(ReadingShelf, auto_build=False)
    out["before"] = {"count": shelf.col.count(), "needs_rebuild": shelf.needs_rebuild(), "metadata": dict(shelf.col.metadata or {})}
    n, build = timed(shelf.build)
    out["build"] = {"chunks": n, "seconds": round(build / 1000, 1), "model_load_seconds": round(load / 1000, 1),
                    "expected_hash": _file_hash(shelf.chunks_path, shelf.work_info_path)}
    save()

    print("2/7 저장된 내용 확인")
    shelf, reopen = timed(ReadingShelf, auto_build=False)
    out["build"].update(reopen_seconds=round(reopen / 1000, 1), needs_rebuild_after=shelf.needs_rebuild())
    out["store"] = check_store(shelf)
    live = {str(s[0]) for s in __import__("sqlite3").connect(f"file:{(STORE / 'chroma.sqlite3').as_posix()}?mode=ro", uri=True)
            .execute("select id from segments")}
    size = lambda p: sum(f.stat().st_size for f in p.rglob("*") if f.is_file())
    dirs = [d for d in STORE.iterdir() if d.is_dir()]
    out["disk"] = {"total": size(STORE), "sqlite": (STORE / "chroma.sqlite3").stat().st_size,
                   "live_hnsw": sum(size(d) for d in dirs if d.name in live),
                   "old_dirs": sum(d.name not in live for d in dirs), "old_bytes": sum(size(d) for d in dirs if d.name not in live)}
    save()

    print("3/7 검색 시험 (rag.sample_test)")
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        code = sample_test.main()
    out["sample_test"] = {"exit": code, "output": buf.getvalue()}
    print(buf.getvalue().strip().splitlines()[-1])
    save()

    print("4/7 검색 방법 비교")
    base = [(q, mode, must) for q, mode, must, _ in sample_test.CASES if must]
    new = [(q, COMFORT, t) for q, t in ev["new_poems"]]
    out["methods"] = {}
    for name, cases in (("sample", base), ("new_poems", new)):
        out["methods"][name] = {how: summary([rank_of(work_order(shelf, q, m, how), w) for q, m, w in cases])
                                for how in ("kw", "sem", "sem_sum", "rrf", "service")}
        out["methods"][name]["questions"] = [q for q, _, _ in cases]
    leaks = {}
    everything = [c[0] for c in sample_test.CASES] + [q for q, _ in ev["new_poems"]] + [q for _, q, _ in ev["books"]]
    for q in everything:
        for one in (False, True):
            for h in shelf.search(q, mode=COMFORT, k=2000, one_per_work=one):
                if not h.calm_ok:
                    leaks[h.id] = q
    out["comfort_leaks"] = {"queries": len(everything), "leaks": len(leaks)}
    save()

    print("5/7 근사 검색과 전수 비교")
    out["ann"] = ann_overlap(shelf, everything)
    save()

    print("6/7 응답 시간")
    shelf.search("준비", k=3)
    out["latency"] = {
        "embed": ms([timed(shelf.embedder, [q], True)[1] for q in everything]),
        "search_comfort_works": ms([timed(shelf.search, q, COMFORT, 8, None, None, True)[1] for q in everything]),
        "search_lookup_chunks": ms([timed(shelf.search, q, LOOKUP, 5)[1] for q in everything])}
    save()

    print("7/7 도서 Recall@20")
    try:
        out["books"] = books_eval(ev["books"])
    except Exception as e:
        out["books"] = {"error": f"{type(e).__name__}: {e}"}
        print("도서 평가 실패:", out["books"]["error"])
    save()
    print("->", OUT)


if __name__ == "__main__":
    main()

"""검색 순위 진단 (임시): python -m rag.diag  →  goyo-data/rag_diag_out.json

시험 질문마다 작품별로 청크 수, 가장 비슷한 청크의 의미 점수, 요약 항목의 의미 점수, 키워드 점수를 모은다.
"""
import json
import math
import pathlib
import sys

from .reading_shelf import ReadingShelf, COMFORT, PIECE_MARK
from .sample_test import CASES


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    shelf = ReadingShelf()
    n_all = shelf.col.count()
    out = []
    for q, mode, must, must_not in CASES:
        pool = [r for r in shelf.rows if mode != COMFORT or r["calm_ok"]]
        where = {"calm_ok": True} if mode == COMFORT else None
        res = shelf.col.query(query_embeddings=shelf.embedder([q], True), n_results=n_all, where=where)
        sim = {}  # 청크마다 가장 비슷한 조각의 점수
        for i, d in zip(res["ids"][0], res["distances"][0]):
            i = i.split(PIECE_MARK)[0]
            sim[i] = max(sim.get(i, -1), 1 - d)
        kw = shelf.bm25.scores(q)
        kwmap = {r["id"]: kw[i] for i, r in enumerate(shelf.rows)}
        works = {}
        for r in pool:
            w = works.setdefault(r["title"], {"n": 0, "best": -1, "best_id": "", "summary": None, "kw": 0.0,
                                               "kw_id": "", "sims": []})
            s = sim.get(r["id"])
            if r.get("_summary"):
                w["summary"] = s
            else:
                w["n"] += 1
                if s is not None:
                    w["sims"].append(s)
                    if s > w["best"]:
                        w["best"], w["best_id"] = s, r["id"]
            if kwmap[r["id"]] > w["kw"]:
                w["kw"], w["kw_id"] = kwmap[r["id"]], r["id"]
        rows = []
        for t, w in works.items():
            sims = sorted(w.pop("sims"), reverse=True)
            w["top3_mean"] = sum(sims[:3]) / max(len(sims[:3]), 1)
            w["title"] = t
            rows.append(w)
        out.append({"q": q, "mode": mode, "must": must, "must_not": must_not, "works": rows})
        print("done", q)
    p = pathlib.Path(__file__).resolve().parent.parent / "rag_diag_out.json"
    p.write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
    print("->", p)


if __name__ == "__main__":
    main()

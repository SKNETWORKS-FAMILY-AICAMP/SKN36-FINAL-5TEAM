"""임베딩 모델 비교 (벡터DB 구축 결과서). goyo-data 폴더에서:

    .venv\\Scripts\\python.exe -m rag.compare_models probe          모델을 내려받고 걸릴 시간을 어림한다
    .venv\\Scripts\\python.exe -m rag.compare_models run e5-small   한 모델을 끝까지 잰다 (끊기면 이어서 한다)

지금 서비스가 쓰는 색인(rag_store)과 책 벡터(server/data/book_index.npz)는 건드리지 않는다.
비교용 색인은 임시 폴더에 두고, 점수는 goyo-data/rag_compare.json 에 모델별로 남긴다 (제목과 점수만).
"""
import contextlib
import ctypes
import hashlib
import io
import json
import os
import pathlib
import sys
import tempfile
import time

import numpy as np

from . import report_stats as rs, sample_test
from .reading_shelf import (CHUNKS, COMFORT, LOOKUP, ROOT, WORK_INFO, ReadingShelf, index_rows,
                            load_chunks, load_work_info, split_text)

# 이름: (모델, 질문 머리말, 글 머리말, 읽는 길이). 모델 설명서가 권하는 방식을 따른다
MODELS = {
    "e5-small": ("intfloat/multilingual-e5-small", "query: ", "passage: ", 512),
    "bge-m3": ("BAAI/bge-m3", "", "", 8192),
    "ko-sroberta": ("jhgan/ko-sroberta-multitask", "", "", 128),
}
WORK = pathlib.Path(tempfile.gettempdir()) / "goyo_rag_compare"
OUT = ROOT / "rag_compare.json"
PART = 32


def memory_mb():
    """이 프로그램이 지금 쓰는 메모리와 가장 많이 쓴 메모리 (MB)."""
    if os.name != "nt":
        import resource
        return [round(int(open("/proc/self/statm").read().split()[1]) * 4096 / 2**20), round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024)]

    class Counters(ctypes.Structure):
        _fields_ = [("cb", ctypes.c_ulong), ("faults", ctypes.c_ulong)] + [(n, ctypes.c_size_t) for n in (
            "peak_ws", "ws", "a", "b", "c", "d", "commit", "peak_commit")]
    c = Counters()
    c.cb = ctypes.sizeof(c)
    k = ctypes.WinDLL("kernel32")
    k.GetCurrentProcess.restype = ctypes.c_void_p
    k.K32GetProcessMemoryInfo.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_ulong]
    if not k.K32GetProcessMemoryInfo(k.GetCurrentProcess(), ctypes.byref(c), c.cb):
        raise ctypes.WinError()
    return [round(c.ws / 2**20), round(c.peak_ws / 2**20)]


class Embedder:
    """모델 하나. 글 벡터는 32개씩 파일로 남겨 두어, 중간에 끊겨도 이어서 한다."""

    def __init__(self, key):
        self.key = key
        self.model_name, self.q, self.p, self.limit = MODELS[key]
        import sentence_transformers  # 라이브러리 메모리는 모델 메모리에서 뺀다
        base = memory_mb()[0]
        t = time.perf_counter()
        self.model = sentence_transformers.SentenceTransformer(self.model_name, device="cpu")
        self.model.max_seq_length = self.limit
        self.model.encode(["준비"], normalize_embeddings=True)
        self.load_seconds = round(time.perf_counter() - t, 1)
        now, peak = memory_mb()
        self.memory = {"library_mb": base, "with_model_mb": now, "model_mb": now - base, "peak_loading_mb": peak}
        self.dir = WORK / key
        self.dir.mkdir(parents=True, exist_ok=True)
        self.ready = {}

    def count_tokens(self, text):
        return len(self.model.tokenizer(self.p + text, truncation=False, verbose=False)["input_ids"])

    def encode(self, texts, prefix, batch=16):
        return np.asarray(self.model.encode([prefix + t for t in texts], normalize_embeddings=True, batch_size=batch,
                                            show_progress_bar=False), dtype=np.float32)

    def prepare(self, name, docs):
        """글을 미리 벡터로 바꿔 둔다. 걸린 시간(초)을 돌려준다."""
        spent = 0.0
        for i in range(0, len(docs), PART):
            part = docs[i:i + PART]
            tag = hashlib.sha256("\n".join([self.model_name, self.p, str(self.limit), *part]).encode()).hexdigest()[:16]
            f = self.dir / f"{name}_{i:05d}_{tag}.npz"
            if f.exists():
                with np.load(f) as z:
                    vec, sec = z["v"], float(z["s"])
            else:
                t = time.perf_counter()
                vec = self.encode(part, self.p)
                sec = time.perf_counter() - t
                tmp = f.with_suffix(".tmp.npz")
                np.savez(tmp, v=vec, s=sec)
                tmp.replace(f)
            spent += sec
            self.ready.update(zip(part, vec))
            print(f"[{self.key}] {name} {min(i + PART, len(docs))}/{len(docs)}  {spent:.0f}초", flush=True)
        return round(spent, 1)

    def __call__(self, texts, is_query):
        if is_query:
            return self.encode(texts, self.q).tolist()
        missing = [t for t in texts if t not in self.ready]
        if missing:
            self.ready.update(zip(missing, self.encode(missing, self.p)))
        return [self.ready[t].tolist() for t in texts]


def shelf_docs(count=None):
    """색인에 넣는 글. count(토큰 세는 함수)를 주면 서비스처럼 조각으로 나눈다."""
    info = load_work_info(WORK_INFO)
    return [p for r in index_rows(load_chunks(CHUNKS), info) for p in split_text(r, info, count)]


def book_agent():
    sys.path.insert(0, str(ROOT / "server"))
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    import django
    django.setup()
    from danbi import library
    from danbi.agents import books as agent
    return library, agent


def files_mb(model_name):
    """내려받은 모델 파일 크기."""
    try:
        from huggingface_hub import scan_cache_dir
        return next((round(r.size_on_disk / 2**20) for r in scan_cache_dir().repos if r.repo_id == model_name), None)
    except Exception as e:
        return f"재지 못함: {type(e).__name__}"


def probe():
    """모델마다 글 24개로 속도를 재고, 전체 시간을 어림한다."""
    lib, agent = book_agent()
    for key in MODELS:
        e = Embedder(key)
        docs = shelf_docs(e.count_tokens)  # 조각 나누기는 모델마다 토큰 세는 법이 달라 따로 한다
        total = len(docs) + len(lib.books())
        pick = docs[:: len(docs) // 24][:24]
        t = time.perf_counter()
        e.encode(pick, e.p, batch=8)
        each = (time.perf_counter() - t) / len(pick)
        print(f"{key}: 내려받기+열기 {e.load_seconds}초, 글 하나 {each:.2f}초, 전체 {total}개 약 {each * total / 60:.0f}분, "
              f"메모리 {e.memory}, 파일 {files_mb(e.model_name)}MB", flush=True)
        del e


def run(key):
    e = Embedder(key)
    ev = json.loads(rs.QUESTIONS.read_text(encoding="utf-8"))
    out = {"model": e.model_name, "query_prefix": e.q, "passage_prefix": e.p, "max_tokens": e.limit, "measured_at": time.strftime("%Y-%m-%d %H:%M"),
           "load_seconds": e.load_seconds, "memory": e.memory, "download_mb": files_mb(e.model_name),
           "weights_mb": round(sum(p.numel() * p.element_size() for p in e.model.parameters()) / 2**20)}
    docs = shelf_docs(e.count_tokens)
    lens = [e.count_tokens(d) for d in docs]
    out["tokens"] = {"over_limit": sum(n > e.limit for n in lens), "items": len(lens), "median": int(np.median(lens)), "max": max(lens)}
    lib, agent = book_agent()
    out["index_seconds"] = e.prepare("shelf", docs)
    out["books_index_seconds"] = e.prepare("books", [agent._doc(b) for b in lib.books()])

    shelf = ReadingShelf(store_path=WORK / key / "store", embedder=e)
    out["dim"] = int(shelf._emb.shape[1])
    out["vectors_mb"] = round(shelf._emb.nbytes / 2**20, 1)
    base = [(q, m, w) for q, m, w, _ in sample_test.CASES if w]
    new = [(q, COMFORT, t) for q, t in ev["new_poems"]]
    for name, cases in (("sample", base), ("new_poems", new)):
        out[name] = {how: rs.summary([rs.rank_of(rs.work_order(shelf, q, m, how), w) for q, m, w in cases])
                     for how in ("sem", "sem_sum", "service")}
    sample_test.ReadingShelf = lambda: shelf
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        sample_test.main()
    text = buf.getvalue().strip().splitlines()
    out["sample_test"] = {"result": text[-1], "failed": [x for x in text if x.startswith("실패")]}

    lib._reading = shelf                      # 도서 추천도 이 모델로
    agent.INDEX = WORK / key / "book_index.npz"  # 서비스가 쓰는 파일은 그대로 둔다
    got = rs.books_eval(ev["books"])
    out["books"] = {k: v for k, v in got.items() if k != "cases"}
    out["books"]["all_ranks"] = [c["all_ranks"] for c in got["cases"]]
    out["books"]["shelf_ranks"] = [c["shelf_ranks"] for c in got["cases"]]
    out["books"]["top3_hit"] = [any(t in c["want"] for t in c["picked"]) for c in got["cases"]]

    asks = [c[0] for c in sample_test.CASES] + [q for q, _ in ev["new_poems"]] + [q for _, q, _ in ev["books"]]
    out["latency"] = {"embed": rs.ms([rs.timed(e, [q], True)[1] for q in asks]),
                      "search_comfort_works": rs.ms([rs.timed(shelf.search, q, COMFORT, 8, None, None, True)[1] for q in asks]),
                      "search_lookup_chunks": rs.ms([rs.timed(shelf.search, q, LOOKUP, 5)[1] for q in asks])}
    everything = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    everything[key] = out
    OUT.write_text(json.dumps(everything, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({key: out}, ensure_ascii=False))


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    if sys.argv[1:] == ["probe"]:
        probe()
    elif len(sys.argv) == 3 and sys.argv[1] == "run" and sys.argv[2] in MODELS:
        run(sys.argv[2])
    else:
        sys.exit(__doc__)

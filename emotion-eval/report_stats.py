r"""학습결과서(WBS 4.3)에 쓸 보충 수치 계산. 숫자만 저장하고 말뭉치 문장은 저장·출력하지 않는다.

실행 (goyo-data 폴더): .venv\Scripts\python emotion-eval\report_stats.py sweep   (sample, boot 도 각각. 서로 독립이라 동시에 실행 가능)
결과: emotion-eval\report_stats_sweep.json, report_stats_sample.json, report_stats_boot.json
 1) 규제 강도 C별 train / valid 매크로 F1 (과적합 확인, 선택은 valid만 사용)
 2) KcELECTRA와 같은 12,000 대화만 썼을 때의 TF-IDF+LR 성능 (같은 데이터 양 비교)
 3) 두 모델 test 예측의 부트스트랩 차이 (seed 42, 1,000회)
"""
import json, platform, sys, time, warnings
from pathlib import Path
import numpy as np, pandas as pd, sklearn
from scipy.sparse import hstack
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score

warnings.filterwarnings("ignore", category=FutureWarning)
HERE = Path(__file__).resolve().parent
DATA = HERE.parent / "018.감성대화" / "cleaned"
SEED = 42
mf1 = lambda y, p: round(float(f1_score(y, p, average="macro")), 4)


def load(split):
    df = pd.read_json(DATA / f"{split}.jsonl", lines=True)
    df["first"] = df["human_utterances"].map(lambda u: u[0])
    return df


def fit_vec(texts):
    cv = TfidfVectorizer(analyzer="char_wb", ngram_range=(1, 4), min_df=2, max_features=300000, sublinear_tf=True)
    wv = TfidfVectorizer(analyzer="word", ngram_range=(1, 2), min_df=2, max_features=200000, sublinear_tf=True)
    X = hstack([cv.fit_transform(texts), wv.fit_transform(texts)]).tocsr()
    return X, (lambda s: hstack([cv.transform(s), wv.transform(s)]).tocsr()), [len(cv.vocabulary_), len(wv.vocabulary_)]


def both(df):
    return pd.concat([df["text"], df["first"]]), np.concatenate([df["major_id"], df["major_id"]])


def save(part, res, t0):
    res["total_seconds"] = round(time.time() - t0, 1)
    (HERE / f"report_stats_{part}.json").write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
    print(part, "저장", res["total_seconds"], "초", flush=True)


def sweep():
    t0 = time.time()
    tr, va, te = load("train"), load("valid"), load("test")
    res = {"python": platform.python_version(), "sklearn": sklearn.__version__, "cpu": platform.processor(),
           "n": [len(tr), len(va), len(te)]}

    texts, y = both(tr)
    X, vec, res["n_features"] = fit_vec(texts)
    n = len(tr)
    Xva, Xva1 = vec(va["text"]), vec(va["first"])
    res["C_sweep"] = []
    for C in (0.1, 0.25, 0.5, 1, 4):
        t1 = time.time()
        m = LogisticRegression(C=C, max_iter=2000).fit(X, y)  # 평가 때와 같게 매번 처음부터
        row = {"C": C, "train_full": mf1(y[:n], m.predict(X[:n])), "train_first": mf1(y[n:], m.predict(X[n:])),
               "valid_full": mf1(va["major_id"], m.predict(Xva)), "valid_first": mf1(va["major_id"], m.predict(Xva1)),
               "seconds": round(time.time() - t1, 1)}
        res["C_sweep"].append(row)
        print(row, flush=True)

    save("sweep", res, t0)


def sample():
    t0, res = time.time(), {}
    tr, va, te = load("train"), load("valid"), load("test")
    # finetune_encoder.py --per_class 2000 과 같은 표본
    sub = pd.concat([g.sample(min(len(g), 2000), random_state=SEED) for _, g in tr.groupby("major_id")])
    texts, y = both(sub)
    t1 = time.time()
    X, vec, _ = fit_vec(texts)
    m = LogisticRegression(C=0.5, max_iter=2000).fit(X, y)
    sec = round(time.time() - t1, 1)
    res["lr_12000"] = {"n": len(sub), "seconds": sec, "valid_full": mf1(va["major_id"], m.predict(vec(va["text"])))}
    for k, col in (("full", "text"), ("first", "first")):
        p = m.predict(vec(te[col]))
        res["lr_12000"][k] = {"accuracy": round(float(accuracy_score(te["major_id"], p)), 4), "macro_f1": mf1(te["major_id"], p)}
    save("sample", res, t0)


def boot():
    t0, res = time.time(), {}
    use = ["id", "major", "pred_full", "pred_first"]
    a = pd.read_csv(HERE / "results_baseline" / "baseline_predictions.csv", encoding="utf-8-sig", usecols=use)
    b = pd.read_csv(HERE / "results_kcelectra_cpu" / "encoder_predictions.csv", encoding="utf-8-sig", usecols=use)
    assert (a["id"] == b["id"]).all() and (a["major"] == b["major"]).all()
    res["bootstrap"] = {}
    labels = sorted(a["major"].unique())
    code = lambda s: s.map({l: i for i, l in enumerate(labels)}).to_numpy()
    yt = code(a["major"])

    def f1_fast(y, p):  # 혼동 행렬로 매크로 F1 계산 (sklearn과 같은 값)
        c = np.bincount(y * 6 + p, minlength=36).reshape(6, 6)
        return float(np.mean(2 * np.diag(c) / (c.sum(0) + c.sum(1))))
    for k in ("full", "first"):
        pa, pb = code(a[f"pred_{k}"]), code(b[f"pred_{k}"])
        rng = np.random.default_rng(SEED)
        d = []
        for _ in range(1000):
            i = rng.integers(0, len(yt), len(yt))
            d.append(f1_fast(yt[i], pb[i]) - f1_fast(yt[i], pa[i]))
        res["bootstrap"][k] = {"diff_kcelectra_minus_lr": round(float(np.mean(d)), 4),
                               "ci95": [round(float(q), 4) for q in np.percentile(d, [2.5, 97.5])]}
    save("boot", res, t0)


if __name__ == "__main__":
    {"sweep": sweep, "sample": sample, "boot": boot}[sys.argv[1]]()

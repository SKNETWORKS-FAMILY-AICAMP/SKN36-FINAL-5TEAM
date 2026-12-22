"""고요서가숲길 감정 분류 기준 모델: TF-IDF(문자+단어 n-gram) + 로지스틱 회귀 (6개 대분류).

사용: python baseline_tfidf_lr.py --data <cleaned 폴더> --out <결과 폴더>
- train으로 학습, valid로 C 선택, test(AI Hub Validation 6,640건)로 1회 평가.
- 두 가지 입력으로 평가: full(사람 발화 전체 연결) / first(첫 발화만 = 짧은 입력 상황).
"""
import argparse, json, time
from pathlib import Path
import numpy as np, pandas as pd
from scipy.sparse import hstack
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, classification_report, confusion_matrix

LABELS = ["기쁨", "당황", "분노", "불안", "상처", "슬픔"]

def load(p):
    df = pd.read_json(p, lines=True)
    df["first"] = df["human_utterances"].map(lambda u: u[0])
    return df

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True); ap.add_argument("--out", required=True)
    a = ap.parse_args(); data, out = Path(a.data), Path(a.out); out.mkdir(parents=True, exist_ok=True)
    tr, va, te = (load(data / f"{s}.jsonl") for s in ("train", "valid", "test"))
    # 학습은 전체 대화 + 첫 발화를 함께 넣어 짧은 입력에도 버티게 함
    Xtr_txt = pd.concat([tr["text"], tr["first"]]); ytr = np.concatenate([tr["major_id"], tr["major_id"]])
    cv = TfidfVectorizer(analyzer="char_wb", ngram_range=(1, 4), min_df=2, max_features=300000, sublinear_tf=True)
    wv = TfidfVectorizer(analyzer="word", ngram_range=(1, 2), min_df=2, max_features=200000, sublinear_tf=True)
    t0 = time.time()
    Xtr = hstack([cv.fit_transform(Xtr_txt), wv.fit_transform(Xtr_txt)]).tocsr()
    vec = lambda s: hstack([cv.transform(s), wv.transform(s)]).tocsr()
    Xva = vec(va["text"])
    best = None
    for C in (0.5, 1, 2, 4, 8):
        m = LogisticRegression(C=C, max_iter=2000).fit(Xtr, ytr)
        f = f1_score(va["major_id"], m.predict(Xva), average="macro")
        print(f"C={C} valid macroF1={f:.4f}", flush=True)
        if best is None or f > best[0]: best = (f, C, m)
    _, C, m = best
    res = {"model": "TF-IDF(char1-4+word1-2)+LogReg", "C": C, "valid_macro_f1": round(best[0], 4)}
    for mode in ("full", "first"):
        X = te["text"] if mode == "full" else te["first"]
        t1 = time.time(); p = m.predict(vec(X)); ms = (time.time() - t1) / len(X) * 1000
        y = te["major_id"].values
        rep = classification_report(y, p, target_names=LABELS, output_dict=True, digits=4)
        res[mode] = {"accuracy": round(accuracy_score(y, p), 4), "macro_f1": round(f1_score(y, p, average="macro"), 4),
                     "per_class": {k: {kk: round(rep[k][kk], 4) for kk in ("precision", "recall", "f1-score")} for k in LABELS},
                     "confusion": confusion_matrix(y, p).tolist(), "ms_per_item_cpu": round(ms, 3)}
        te[f"pred_{mode}"] = [LABELS[i] for i in p]
        print(mode, res[mode]["accuracy"], res[mode]["macro_f1"])
        print(classification_report(y, p, target_names=LABELS, digits=4))
    res["train_seconds"] = round(time.time() - t0, 1)
    (out / "baseline_metrics.json").write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
    err = te[te["pred_full"] != te["major"]][["id", "major", "minor", "pred_full", "text"]]
    err.to_csv(out / "baseline_errors.csv", index=False, encoding="utf-8-sig")
    te[["id", "major", "minor", "pred_full", "pred_first", "first", "text"]].to_csv(out / "baseline_predictions.csv", index=False, encoding="utf-8-sig")

if __name__ == "__main__":
    main()

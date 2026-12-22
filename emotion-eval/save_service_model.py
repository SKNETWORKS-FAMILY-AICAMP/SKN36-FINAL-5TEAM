r"""서비스용 감정 분류 모델 저장 (2026-12-15 선정: TF-IDF + 로지스틱 회귀).

평가 때 정한 설정(C=0.5)으로 train만 다시 학습해 server/models/ 에 저장한다. 말뭉치 문장은 저장하지 않는다.
실행 (goyo-data 폴더): .venv\Scripts\python emotion-eval\save_service_model.py
"""
import json
import time
from datetime import date
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.pipeline import FeatureUnion, Pipeline

ROOT = Path(__file__).resolve().parent.parent
LABELS = ["기쁨", "당황", "분노", "불안", "상처", "슬픔"]


def load(split):
    df = pd.read_json(ROOT / "018.감성대화" / "cleaned" / f"{split}.jsonl", lines=True)
    df["first"] = df["human_utterances"].map(lambda u: u[0])
    return df


t0 = time.time()
tr, va, te = load("train"), load("valid"), load("test")
model = Pipeline([
    ("tfidf", FeatureUnion([
        ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(1, 4), min_df=2, max_features=300000, sublinear_tf=True)),
        ("word", TfidfVectorizer(analyzer="word", ngram_range=(1, 2), min_df=2, max_features=200000, sublinear_tf=True)),
    ])),
    ("lr", LogisticRegression(C=0.5, max_iter=2000)),
])
model.fit(pd.concat([tr["text"], tr["first"]]), np.concatenate([tr["major_id"], tr["major_id"]]))
assert list(model.classes_) == list(range(6))

metrics = {}
for name, col in (("full", "text"), ("first", "first")):
    p = model.predict(te[col])
    metrics[name] = {"accuracy": round(accuracy_score(te["major_id"], p), 4),
                     "macro_f1": round(f1_score(te["major_id"], p, average="macro"), 4)}
# 확신도 기준값 0.45 확인 (valid, 첫 발화만 = 짧은 입력)
prob = model.predict_proba(va["first"])
conf, hit = prob.max(1), prob.argmax(1) == va["major_id"].to_numpy()
threshold = {str(t): {"below_ratio": round(float((conf < t).mean()), 3), "accuracy_above": round(float(hit[conf >= t].mean()), 3)}
             for t in (0.35, 0.40, 0.45, 0.50)}

out = ROOT / "server" / "models"
out.mkdir(parents=True, exist_ok=True)
joblib.dump(model, out / "emotion_tfidf_lr.joblib", compress=3)
card = {"model": "TF-IDF(char1-4 + word1-2) + LogisticRegression", "C": 0.5, "labels": LABELS,
        "trained_at": str(date.today()), "scikit_learn": sklearn.__version__,
        "train": f"감성대화 정제본 train {len(tr):,} 대화 (전체 + 첫 발화)", "test": metrics, "valid_first_threshold": threshold,
        "source_notice": "이 서비스는 AI 허브(한국지능정보사회진흥원)의 「감성 대화 말뭉치」 데이터를 활용했습니다"}
(out / "emotion_model_card.json").write_text(json.dumps(card, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps(card, ensure_ascii=False, indent=2), f"\n{time.time() - t0:.0f}초")

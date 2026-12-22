r"""고요서가숲길 감정 분류: 한국어 인코더 미세조정 (6개 대분류). 노트북 CPU에서 실행 (데이터는 노트북 밖으로 나가지 않음).

실행 예 (goyo-data 폴더에서):
  .venv\Scripts\python emotion-eval\finetune_encoder.py --data 018.감성대화\cleaned --out emotion-eval\results_kcelectra_cpu --model beomi/KcELECTRA-base-v2022 --max_len 64 --epochs 2 --per_class 2000
- train에서 감정별 --per_class 건씩 층화 추출(0이면 전체), 전체 대화 + 첫 발화를 함께 학습해 짧은 입력 대비.
- valid 매크로 F1 최고 epoch 저장, test는 마지막에 1회 평가. 시작 20 step 후 예상 소요 시간을 출력.
- 결과: <out>/encoder_metrics.json (기준 모델과 같은 형식), encoder_predictions.csv, best_model/
"""
import argparse, json, time, random
from pathlib import Path
import numpy as np, pandas as pd, torch
from torch.utils.data import DataLoader
from transformers import AutoTokenizer, AutoModelForSequenceClassification, get_linear_schedule_with_warmup
from sklearn.metrics import accuracy_score, f1_score, classification_report, confusion_matrix

LABELS = ["기쁨", "당황", "분노", "불안", "상처", "슬픔"]

def load(p):
    df = pd.read_json(p, lines=True)
    df["first"] = df["human_utterances"].map(lambda u: u[0])
    return df

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("--model", default="klue/roberta-base")
    ap.add_argument("--epochs", type=int, default=3); ap.add_argument("--bs", type=int, default=32)
    ap.add_argument("--lr", type=float, default=3e-5); ap.add_argument("--max_len", type=int, default=128)
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--per_class", type=int, default=0, help="train 감정별 표본 수 (0=전체)")
    ap.add_argument("--threads", type=int, default=0, help="CPU 스레드 수 (0=자동)")
    a = ap.parse_args()
    random.seed(a.seed); np.random.seed(a.seed); torch.manual_seed(a.seed)
    data, out = Path(a.data), Path(a.out); out.mkdir(parents=True, exist_ok=True)
    dev = "cuda" if torch.cuda.is_available() else "cpu"
    if a.threads: torch.set_num_threads(a.threads)
    print(f"장치: {dev}, 스레드 {torch.get_num_threads()}", flush=True)
    tr, va, te = (load(data / f"{s}.jsonl") for s in ("train", "valid", "test"))
    if a.per_class:
        parts = [g.sample(min(len(g), a.per_class), random_state=a.seed) for _, g in tr.groupby("major_id")]
        tr = pd.concat(parts).sample(frac=1, random_state=a.seed).reset_index(drop=True)
    print(f"학습 대화 {len(tr):,}건 (첫 발화 포함 {2 * len(tr):,}개 입력), max_len {a.max_len}, epoch {a.epochs}", flush=True)
    tok = AutoTokenizer.from_pretrained(a.model)
    model = AutoModelForSequenceClassification.from_pretrained(a.model, num_labels=6).to(dev)

    def loader(texts, labels, shuffle):
        items = list(zip(texts, labels))
        def collate(b):
            enc = tok([t for t, _ in b], truncation=True, max_length=a.max_len, padding=True, return_tensors="pt")
            enc["labels"] = torch.tensor([l for _, l in b]); return enc
        return DataLoader(items, batch_size=a.bs if shuffle else a.bs * 2, shuffle=shuffle, collate_fn=collate)

    tr_texts = list(tr["text"]) + list(tr["first"]); tr_y = list(tr["major_id"]) * 2
    dl_tr = loader(tr_texts, tr_y, True)
    opt = torch.optim.AdamW(model.parameters(), lr=a.lr, weight_decay=0.01)
    steps = len(dl_tr) * a.epochs
    sch = get_linear_schedule_with_warmup(opt, int(0.06 * steps), steps)
    scaler = torch.amp.GradScaler(enabled=(dev == "cuda"))

    @torch.no_grad()
    def predict(texts):
        model.eval(); preds = []
        for b in loader(list(texts), [0] * len(texts), False):
            b = {k: v.to(dev) for k, v in b.items() if k != "labels"}
            with torch.autocast(dev, enabled=(dev == "cuda")):
                preds.append(model(**b).logits.argmax(-1).cpu())
        return torch.cat(preds).numpy()

    best, t0 = -1, time.time()
    for ep in range(a.epochs):
        model.train()
        for i, b in enumerate(dl_tr):
            b = {k: v.to(dev) for k, v in b.items()}
            with torch.autocast(dev, enabled=(dev == "cuda")):
                loss = model(**b).loss
            opt.zero_grad(); scaler.scale(loss).backward(); scaler.unscale_(opt)
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            scaler.step(opt); scaler.update(); sch.step()
            if ep == 0 and i == 20:
                per = (time.time() - t0) / 21
                eval_n = len(va) * a.epochs + len(te) * 2
                est = per * len(dl_tr) * a.epochs + per / 3 * eval_n / (a.bs * 2)
                print(f"예상 소요: 약 {est / 60:.0f}분 (step당 {per:.1f}초)", flush=True)
            if i % 100 == 0: print(f"ep{ep + 1} step{i}/{len(dl_tr)} loss={loss.item():.4f} 경과 {(time.time() - t0) / 60:.0f}분", flush=True)
        f = f1_score(va["major_id"], predict(va["text"]), average="macro")
        print(f"epoch {ep + 1} valid macroF1={f:.4f}", flush=True)
        if f > best:
            best = f; model.save_pretrained(out / "best_model"); tok.save_pretrained(out / "best_model")
    train_sec = time.time() - t0
    model = AutoModelForSequenceClassification.from_pretrained(out / "best_model").to(dev)
    res = {"model": a.model, "epochs": a.epochs, "lr": a.lr, "max_len": a.max_len, "per_class": a.per_class,
           "n_train_conversations": len(tr), "valid_macro_f1": round(best, 4),
           "train_seconds": round(train_sec, 1), "device": torch.cuda.get_device_name(0) if dev == "cuda" else "cpu"}
    y = te["major_id"].values
    for mode in ("full", "first"):
        X = te["text"] if mode == "full" else te["first"]
        if dev == "cuda": torch.cuda.synchronize()
        t1 = time.time(); p = predict(X)
        if dev == "cuda": torch.cuda.synchronize()
        ms = (time.time() - t1) / len(X) * 1000
        rep = classification_report(y, p, target_names=LABELS, output_dict=True, digits=4)
        res[mode] = {"accuracy": round(accuracy_score(y, p), 4), "macro_f1": round(f1_score(y, p, average="macro"), 4),
                     "per_class": {k: {kk: round(rep[k][kk], 4) for kk in ("precision", "recall", "f1-score")} for k in LABELS},
                     "confusion": confusion_matrix(y, p).tolist(), "ms_per_item_batched": round(ms, 3)}
        te[f"pred_{mode}"] = [LABELS[i] for i in p]
        print(mode, classification_report(y, p, target_names=LABELS, digits=4))
    (out / "encoder_metrics.json").write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
    te[["id", "major", "minor", "pred_full", "pred_first", "first", "text"]].to_csv(out / "encoder_predictions.csv", index=False, encoding="utf-8-sig")
    print("저장:", out)

if __name__ == "__main__":
    main()

"""모델별 *_metrics.json 을 모아 비교표(markdown)를 출력. 사용: python compare.py results_baseline results_kcelectra_cpu"""
import json, sys
from pathlib import Path
import numpy as np
LABELS = ["기쁨", "당황", "분노", "불안", "상처", "슬픔"]; G = [3, 4, 5]
print("| 모델 | 입력 | 정확도 | 매크로 F1 | 슬픔 R | 상처 R | 불안 R | 위로군 재현율 |")
print("|---|---|---:|---:|---:|---:|---:|---:|")
for d in sys.argv[1:]:
    f = next(Path(d).glob("*_metrics.json")); r = json.loads(f.read_text(encoding="utf-8"))
    for mode in ("full", "first"):
        m = r[mode]; c = np.array(m["confusion"])
        grp = c[np.ix_(G, G)].sum() / c[G].sum()
        pc = m["per_class"]
        print(f"| {r['model']} | {'대화 전체' if mode == 'full' else '첫 발화만'} | {m['accuracy']:.3f} | {m['macro_f1']:.3f} | "
              f"{pc['슬픔']['recall']:.3f} | {pc['상처']['recall']:.3f} | {pc['불안']['recall']:.3f} | {grp:.3f} |")

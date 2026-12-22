# 감정 분류 모델 평가 (6개 대분류)

데이터: `018.감성대화\cleaned` (train 46,462 / valid 5,162 / test 6,640)

## 1. 기준 모델 (CPU, 약 10분)
```
.venv\Scripts\python emotion-eval\baseline_tfidf_lr.py --data 018.감성대화\cleaned --out emotion-eval\results_baseline
```


## 2. 한국어 인코더 미세조정 (노트북 CPU)

AI Hub 데이터는 노트북 안에서만 쓰는 것이 원칙이에요(기획서 6.1). PowerShell에서 goyo-data 폴더로 이동한 뒤 실행하세요 (activate 없이 .venv 파이썬을 바로 써요).

```
.venv\Scripts\python emotion-eval\finetune_encoder.py --data 018.감성대화\cleaned --out emotion-eval\results_kcelectra_cpu --model beomi/KcELECTRA-base-v2022 --max_len 64 --epochs 2 --per_class 2000
```
- 처음 실행할 때 모델(약 500MB)을 인터넷에서 내려받아요.
- 시작하고 1~2분 뒤 "예상 소요: 약 N분"이 출력돼요. 예상 약 2시간(노트북 성능에 따라 1.5~3시간). 너무 길면 Ctrl+C 후 `--per_class 1000`으로 줄이면 절반 정도로 줄어요.
- 학습 중에는 노트북 전원을 연결하고 절전 모드를 꺼 두세요.
- 결과: `results_kcelectra_cpu\encoder_metrics.json`, 예측 CSV, `best_model\` (비교용. 서비스 모델은 `save_service_model.py`로 만들어요)

KLUE-RoBERTa와도 비교하고 싶으면 (선택, 같은 시간 추가):
```
.venv\Scripts\python emotion-eval\finetune_encoder.py --data 018.감성대화\cleaned --out emotion-eval\results_klue_cpu --model klue/roberta-base --max_len 64 --epochs 2 --per_class 2000
```

## 3. 비교표 만들기
```
python emotion-eval\compare.py emotion-eval\results_baseline emotion-eval\results_kcelectra_cpu
```

평가 방식: train으로 학습, valid로 설정 선택, test는 마지막에 한 번만 평가. 입력은 "대화 전체"와 "첫 발화만(짧은 입력)" 두 가지로 평가.
위로군 재현율 = 실제 슬픔·상처·불안 대화를 이 셋 중 하나로 예측한 비율 (위로 추천으로 이어지는지).

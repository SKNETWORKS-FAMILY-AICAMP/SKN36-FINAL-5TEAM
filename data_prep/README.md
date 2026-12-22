# 데이터 수집과 정제

단비가 쓰는 책 목록과 감정 분류 학습 자료를 만드는 코드입니다. 어느 위치에서 실행해도 결과는 이 폴더의 바깥(프로젝트 폴더)에 저장됩니다.

| 순서 | 파일 | 하는 일 | 결과 |
|---|---|---|---|
| 1 | `collect_books.py` | 도서관 정보나루 등에서 서가별 책을 모읍니다. API 키는 `.env`에서 읽습니다 | `books_data/` |
| 2 | `postprocess_books.py` | 지은이 표기를 정리하고 소개 요약을 붙입니다 | `books_data/processed/` |
| 3 | `clean_emotion_corpus.py` | AI Hub 감성 대화 말뭉치를 정제하고 학습용과 검증용으로 나눕니다 | `018.감성대화/cleaned/` |

모은 자료와 말뭉치는 이용 조건 때문에 저장소에 올리지 않습니다.

```powershell
python data_prep/collect_books.py
python data_prep/postprocess_books.py
python data_prep/clean_emotion_corpus.py
```

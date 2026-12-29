# 읽는 서가 검색 모듈 (rag/)

단비와 에이전트(서가·도서 추천, 구절 인용)가 읽는 서가(만료 저작물 + 이용 동의를 받은 현대 작가 작품)에서 비슷한 구절을 찾을 때 쓰는 모듈입니다. 작품 수는 `python -m rag works`로 확인하세요.

- 검색은 `search_text`(현대 한글)로 하고, 결과로는 `text`(원문)를 돌려줍니다.
- `mode="comfort"`: 위로 추천용입니다. 내용 경고 작품(`calm_ok=False`)을 빼고 찾습니다.
- `mode="lookup"`: 작품을 직접 찾거나 인용할 때 씁니다. 전체 작품에서 찾습니다.
- 검색은 두 가지를 섞습니다. 하나는 뜻이 비슷한 글을 찾는 의미 검색(임베딩)이고, 다른 하나는 '인력거꾼', '별' 같은 낱말이 겹치는 글을 찾는 키워드 검색(BM25)이에요. 두 결과의 순위를 합쳐서 보여 줍니다.
- 각 청크 앞에는 작품 제목, 작가, 줄거리, 분위기를 붙여서 색인합니다. 줄거리와 분위기는 `reading_shelf/_work_info.json`에 모든 작품이 들어 있어요. 작품을 더할 때는 이 파일에도 한 줄 추가하세요.
- 소설집처럼 장마다 결이 다른 작품은 장 단위로 내용 경고를 답니다 (`collect_reading_shelf.py`의 `SECTION_WARNINGS`). 위로 모드에서는 경고가 붙은 장만 빠지고 나머지 장은 추천될 수 있어요.
- `one_per_work=True`로 찾으면 작품 단위로 겨룹니다. 의미 쪽은 작품마다 하나뿐인 요약 항목(제목·줄거리·분위기)으로, 키워드 쪽은 작품에서 가장 잘 맞는 청크로 순위를 매겨 합칩니다. 청크가 수백 개인 긴 소설이 짧은 시를 밀어내지 않게 하려는 것이에요. 그래서 새 작품을 넣을 때 `_work_info.json`의 줄거리·분위기가 특히 중요해요.
- 의미 검색은 저장된 임베딩 전체와 정확히 비교합니다 (Chroma 근사 검색은 조건을 걸면 가장 비슷한 청크를 놓칠 때가 있어서).
- 긴 청크는 벡터만 여러 조각으로 나눠 만듭니다. 조각 하나는 머리글까지 256토큰을 넘지 않고, 이웃한 조각은 30토큰쯤 겹칩니다. 청크의 의미 점수는 조각 점수 중 가장 높은 값이에요. 모델이 읽는 길이(512토큰)를 넘는 뒷부분도 뜻으로 찾기 위해서입니다. `chunks.jsonl`과 청크 번호, 키워드 검색, 결과로 돌려주는 글은 나누지 않습니다.
- `python -m rag.diag`: 시험 질문마다 작품별 점수를 `rag_diag_out.json`으로 남기는 진단 도구입니다. 시험 질문 파일(`sample_test.py`, `eval_questions.json`)은 이 저장소에 없어서 노트북에서만 돌아갑니다. `rag.report_stats`와 `rag.compare_models`도 같습니다.
- 이용 동의를 받은 현대 작가의 소설도 들어 있습니다 (`rights="author_consent"`, `genre="소설"`). 원고는 `소설/<작가>/` 폴더의 .docx·.hwpx·.hwp이고, 표지·판권·목차·작가 노트는 빼고 본문만 싣습니다. 소설 청크에는 `section`(예: `Part 3 : 도윤이 내려오다`, `Day 12 · 달걀 프라이`)이 붙고, 청크는 장을 넘지 않습니다. 시 청크는 `genre="시"`입니다.
- 색인은 `goyo-data/rag_store/`에 저장됩니다. `chunks.jsonl`이 바뀌면 다음 실행 때 자동으로 다시 만듭니다. 만들다가 끊긴 색인도 완성으로 보지 않고 다시 만듭니다.
- 임베딩 모델은 `intfloat/multilingual-e5-small`입니다. 무료이고 한국어를 지원하며, 처음 실행할 때 약 470MB를 내려받습니다.

## 처음 한 번 (PowerShell)

옛 한글 .hwp 원고를 읽으려면 `pip install olefile`도 한 번 해 주세요.

```powershell
cd goyo-data
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-rag.txt
python -m rag build
```

`Activate.ps1`이 막히면 `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`를 먼저 한 번 실행하세요.

## 명령줄로 찾기

```powershell
python -m rag search "잠 못 드는 밤에 읽을 시"                 # 위로 추천
python -m rag search "인력거꾼" --mode lookup --one-per-work     # 전체 작품
python -m rag search "꽃" --mode lookup --title "산유화"          # 한 작품 안에서
python -m rag works                                             # 작품 목록 (○ 추천 가능 / × 제외)
```

## 에이전트 코드에서 쓰기

```python
from rag import ReadingShelf, COMFORT, LOOKUP

shelf = ReadingShelf()   # 프로그램 시작 때 한 번 만들어 재사용 (모델 로딩에 몇 초 걸림)

# 서가·도서 추천 에이전트: 감정에 맞는 작품 3편
for h in shelf.search("지쳐서 조용히 쉬고 싶어요", mode=COMFORT, k=3, one_per_work=True):
    print(h.title, h.author, h.score)

# 구절 인용 에이전트: 정해진 작품 안에서 어울리는 구절
h = shelf.search("이별을 담담하게", mode=LOOKUP, k=1, title="진달래꽃 (김소월)")[0]
print(h.text)            # 원문 그대로 인용
h.to_dict()              # JSON으로 넘길 때
```

결과 `Hit`에는 `id, title, author, text, search_text, score, dense_score, summary, rights, calm_ok, content_warnings, source, section`이 들어 있습니다. `section`은 소설의 장 이름이고, 시와 만료 저작물은 빈 값입니다. `summary`는 단비가 추천 이유를 말할 때 쓸 수 있어요.

## 바꿀 수 있는 것 (환경변수)

- `GOYO_EMBED_MODEL`: 다른 임베딩 모델을 씁니다. 예: `jhgan/ko-sroberta-multitask`. 다만 이 모델은 128토큰까지만 읽어서 긴 청크 뒷부분이 잘립니다. 모델을 바꾸면 색인을 자동으로 다시 만듭니다.
- `GOYO_RAG_STORE`: 색인을 저장할 폴더입니다. 기본은 `goyo-data\rag_store`입니다.

# 고요서가 숲길 API 서버

손님의 한마디를 받아 단비의 말, 구절이나 책 한 권, 음료를 돌려주는 Django 서버입니다.

## 실행 (goyo-data 폴더, PowerShell)

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements-rag.txt -r requirements-server.txt   # 처음 한 번
.\.venv\Scripts\python.exe emotion-eval\save_service_model.py          # 처음 한 번: 감정 모델 저장 (약 3분, 말뭉치 필요)
.\.venv\Scripts\python.exe server\manage.py migrate                    # 처음 한 번
.\.venv\Scripts\python.exe server\manage.py runserver                  # 서버 켜기 (끄기: Ctrl+C)
```

"단비 준비 완료"가 뜨면 브라우저에서 http://127.0.0.1:8000 을 엽니다. 3D 숲길이 열리고 단비 대화창이 이 서버와 이야기합니다. 처음 켤 때와 읽는 서가 작품이 바뀐 뒤 처음 켤 때는 색인과 구절 벡터(`server/data/quote_index.npz`)를 새로 만드느라 몇 분 걸립니다. 그동안에는 미리 정한 책과 구절로 답합니다.

```powershell
.\.venv\Scripts\python.exe server\manage.py test librarian                                  # 자동 시험 (무료)
.\.venv\Scripts\python.exe server\manage.py try_danbi "요즘 일이 많아서 머리가 복잡해요"    # 단비와 실제로 이야기해 보기 (1회 약 0.4원)
.\.venv\Scripts\python.exe server\manage.py usage                                           # 오늘·이번 달 AI 사용량 보기 (무료)
.\.venv\Scripts\python.exe server\manage.py check_claude                                    # Claude 연결 확인
```

## 요청과 응답

`POST /api/librarian`

```json
{"message": "요즘 일이 많아서 머리가 복잡해요", "visitor_id": "브라우저가 만든 번호", "season": "겨울", "night": false, "weather": "snow", "visit": {}}
```

- `message`(100자까지) 대신 `chip`에 `think`, `sleep`, `tired`, `owner` 중 하나를 보낼 수 있습니다. 나머지 값은 없어도 됩니다.
- 응답: `say`, `shelf`, `book`, `quote`, `drink`, `crisis_level`, `ask_again`, `remaining`(오늘 남은 횟수), `visit`
- 구절과 책은 한 번에 하나만 옵니다. 구절이 기본이라 `quote`만(`book`은 null) 옵니다. 손님이 책을 부탁했거나 맞는 구절이 없을 때만 `book`만(`quote`는 null) 옵니다. 맞는지는 Claude가 후보를 읽고 정하고, Claude를 부르지 않는 답(칩, 짧은 말)도 구절을 먼저 건넵니다. 작가나 작품을 이름으로 찾으면 그 작가의 글에서만 고릅니다. 위기 신호와 주인장의 서가에서만 둘이 함께 옵니다.
- `visit`은 이미 추천한 책과 구절 번호입니다. 브라우저 sessionStorage에 두었다가 다음 요청에 그대로 보내면 다른 책을 추천합니다.
- "다른 책도 보여 주세요"라고 보내면 `visit`에 담긴 서가에서 아직 추천하지 않은 책을 골라 줍니다 (Claude를 부르지 않음).
- "다른 구절도 보여 주세요"라고 보내면 아직 보여 주지 않은 구절을 골라 줍니다 (Claude를 부르지 않음).
- 구절 후보는 `reading_shelf/good_quotes.json`에 미리 골라 둔 것에서 찾습니다. 원고가 들어 있어 저장소에는 없고, 파일이 없으면 작품 전체에서 찾습니다. 위기 신호에는 그 가운데 따로 표시한(`care`) 구절만 씁니다.
- `quote.buy`는 그 구절이 실린 책을 파는 서점 페이지입니다. 직접 열어 확인한 책만 `reading_shelf/shops.json`에 적어 두고, 없으면 null입니다. 구절을 고르는 데에는 쓰지 않고 위기 신호에는 보내지 않습니다. 작가 이름이 들어 있어 저장소에는 없습니다.
- 비·눈 오는 날(`weather`)에는 같은 서가에서 날씨와 어울리는 책과 구절 후보를 먼저 고릅니다.
- `quote.warning`이 있으면 무거운 내용이 담긴 작품입니다. 화면은 이 안내를 먼저 보이고 손님이 누른 뒤에 구절을 펼칩니다. 손님이 작품 이름으로 찾았을 때만 나옵니다.
- 요청은 `Content-Type: application/json`이어야 합니다.
- `route`: `llm`(Claude가 답함), `rule`(칩·짧고 분명한 말), `fallback`(Claude가 늦거나 실패), `cap`(하루 전체 또는 월 한도), `limit`(한 사람 하루 10회)

## 3D 화면과 이어지는 방식

- 서버는 `demo/index.html`을 열어 줄 때 대화창이 부를 주소(`window.GOYO_API`)를 넣습니다. 파일을 바로 열거나 claude.ai에 올린 화면에는 이 주소가 없어서 화면 안의 규칙으로 답합니다.
- 서버가 꺼졌거나 19초 안에 답하지 못하면 화면 안의 규칙으로 답하고, 오류는 보이지 않습니다.
- 브라우저에는 추천한 책·구절 번호와 임의로 만든 방문 번호만 둡니다. 대화 글은 두지 않습니다.

## 구조

에이전트 여섯이 파일 하나씩을 맡고, 일하는 순서는 오케스트레이터가 LangGraph 상태 그래프로 정합니다. 에이전트끼리는 서로 부르지 않고 공통 상태(`state.py`)에서 읽고 자기 칸만 채웁니다.

```mermaid
flowchart LR
  A[손님의 한마디] --> G[① 가드레일] --> E[② 감정 읽기]
  E --> B[③ 서가·도서 추천] & D[④ 음료] & Q[⑤ 구절]
  A -- 칩 --> B & D & Q
  B & D & Q --> C{Claude가 필요한 말인가}
  C -- 예 --> L[⑥ 단비 응답: Claude] --> O[답]
  C -- 아니요 --> R[⑥ 단비 응답: 미리 쓴 대사] --> O
  L -. 한도·지연·오류 .-> R
```

| 파일 (`danbi/`) | 하는 일 | 실패하면 |
|---|---|---|
| `orchestrator.py` | 순서와 갈림길, 답의 모양 | |
| `agents/guardrail.py` | ① 위기 신호(분명한 말은 늘 109, 애매한 말은 Claude가 판단), 답하지 않을 요청 | |
| `care.py` | 위기 신호의 단어 규칙. 화면의 `demo/js/librarian/care.js`와 같아야 한다 (시험이 견준다) | |
| `agents/emotion.py` | ② 감정 분류 (TF-IDF + 로지스틱 회귀) → 서가 | 단어 규칙 |
| `agents/books.py` | ③ 책 검색과 다시 줄 세우기 | 그 서가에서 대출이 많은 책 |
| `agents/drink.py` | ④ 계절 음료 | 카페인 없는 기본 음료 |
| `agents/quote.py` | ⑤ 읽는 서가의 구절 | 서가마다 미리 골라 둔 구절. 서버를 막 켰을 때는 작품 분위기로 고른 구절 |
| `agents/danbi.py` | ⑥ Claude가 고르고 쓰는 단비의 말 | 미리 쓴 대사 |
| `state.py` | 공통 상태, 시간 제한, 기록 | |
| `llm.py` | Claude 호출 창구 하나. 모델은 `.env`의 `LLM_MODEL`로 바꿈 | |
| `library.py`, `passages.py` | 책 목록과 검색기, 원문에서 짧은 구절 고르기 | |
| `rules.py`, `lines.py`, `privacy.py` | 서가와 단어 규칙, 미리 쓴 대사, 개인정보 가리기 | |

`librarian/`은 요청을 받는 곳(`views.py`)과 횟수·비용 한도(`limits.py`)입니다. 상태는 답이 나가면 사라지고, LangSmith 같은 외부 추적은 환경변수와 상관없이 끕니다.

## 비용 한도

| `.env` 이름 | 기본값 | 닿으면 |
|---|---|---|
| `DAILY_TALKS_PER_GUEST` | 10 | 단비가 내일 또 오시라고 인사 |
| `DAILY_LLM_CALLS` | 2000 | 그날은 Claude 없이 규칙과 미리 쓴 대사로 추천 |
| `MONTHLY_LLM_BUDGET_KRW` | 30000 | 그달은 Claude 없이 규칙과 미리 쓴 대사로 추천 |

- 바꾸려면 `.env`에 `DAILY_LLM_CALLS=1000`처럼 한 줄 적고 서버를 다시 켭니다.
- 횟수와 비용은 DB에 적어서 서버를 껐다 켜도 이어집니다. 날짜와 달은 한국 시간 기준입니다.
- 비용은 1달러 1,400원으로 계산한 값입니다. 실제 청구액은 Claude Console에서 확인합니다.
- 시연 모드: `.env`에 `DEMO_KEY`(12자 이상)를 정하고 요청 머리글 `X-Demo-Key`로 보내면 하루 한도를 세지 않습니다. 월 한도는 그대로입니다.
- 배포할 때 앞단 서버(프록시)를 두면 접속 주소가 모두 같게 보입니다. `librarian/views.py`의 `REMOTE_ADDR` 부분을 함께 맞춰야 합니다.

API 키는 `goyo-data\.env`의 `ANTHROPIC_API_KEY=` 줄에만 둡니다. 손님이 쓴 글과 단비의 답은 저장하거나 로그에 남기지 않습니다.

손님 글에 전화번호, 이메일, 주민등록번호, 카드번호가 있으면 Claude로 보내기 전에 `[전화번호]`처럼 바꿉니다(`danbi/privacy.py`의 `mask_private`). 모양이 정해진 번호만 찾으므로 이름, 집 주소, 계좌번호는 가리지 못합니다. 109와 1577-0199 같은 상담 전화는 그대로 둡니다. 어떻게 바뀌는지는 아래 명령으로 볼 수 있습니다(Claude를 부르지 않습니다).

```powershell
.\.venv\Scripts\python.exe server\manage.py mask "제 번호는 010-1234-5678이에요"
```

이 서비스는 AI 허브(한국지능정보사회진흥원)의 「감성 대화 말뭉치」 데이터를 활용했습니다.

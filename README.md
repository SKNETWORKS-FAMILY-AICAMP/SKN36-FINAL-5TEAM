<p align="center">
  <img src="docs/readme/hero.webp" alt="고요서가 숲길: 봄, 여름, 가을, 겨울, 겨울밤으로 바뀌는 숲속 유리온실 북카페" width="100%">
</p>

<p align="center"><b>고요서가 숲길은 북 큐레이션을 더한 북카페입니다.</b><br>3D 숲길을 걸어 유리온실에 닿으면, 사서 단비가 마음을 듣고 책을 골라 줍니다.</p>

<img src="docs/readme/concept.png" alt="손님의 한마디에 책 한 권, 구절 한 줄, 음료 한 잔을 건네는 북 큐레이션" width="100%">

## 숲길로 들어가기

<img src="docs/readme/first.jpg" alt="봄 낮과 겨울밤의 첫 화면. 숲길 걷기와 온실에서 책 추천받기 버튼이 나란히 있다" width="100%">

<p align="center">천천히 숲길을 걷거나, 온실로 바로 가서 책을 추천받습니다.</p>

## 단비와의 대화

<table>
  <tr>
    <td width="60%"><img src="docs/readme/danbi.jpg" alt="유리온실에서 사서 단비에게 마음을 말하는 화면"></td>
    <td width="40%"><img src="docs/readme/bookcard.webp" alt="단비가 고른 책 『하늘과 바람과 별과 시』 카드"></td>
  </tr>
  <tr>
    <td align="center">마음을 한마디로 말하면</td>
    <td align="center">어울리는 책을 꺼내 줍니다</td>
  </tr>
</table>

## 사계절 숲길

<img src="docs/readme/seasons.jpg" alt="같은 다리에서 본 봄, 여름, 가을, 겨울 숲길" width="100%">

<p align="center">계절마다 풍경과 음료가 바뀌고, 비와 눈도 내립니다.</p>

## 숲길에 있는 것

| 📚 추천 도서 | 📖 읽는 서가 | ☕ 계절 음료 | 💬 감정 분류 |
|:---:|:---:|:---:|:---:|
| **300권** | **65편** | **18종** | **6가지 감정** |
| 네 가지 마음 서가 | 본문까지 읽는 작품 | 봄·여름·가을·겨울 | test macro F1 0.732 |

## 단비가 답하는 과정

<img src="docs/readme/arch.png" alt="3D 숲길의 한마디가 Django 서버에서 가드레일, 감정 읽기, 책·구절·음료 고르기, 단비의 말 순서로 처리되는 구성도" width="100%">

순서와 갈림길은 LangGraph 상태 그래프로 정하고, 맡은 일마다 `server/danbi/agents/`에 파일을 나눠 두었습니다. 서버에 연결되지 않으면 3D 화면 안의 규칙으로 답합니다. 손님이 쓴 글과 단비의 답은 서버에 저장하지 않습니다. 전화번호, 이메일, 주민등록번호, 카드번호는 Claude로 보내기 전에 가립니다.

**남은 일**: 실제 휴대폰 시험, 답변을 쓰는 대로 보여 주기(스트리밍)

## 실행

[server/README.md](server/README.md)를 따라 주세요. `.env.example`을 `.env`로 복사해 API 키를 채우고, 아래 "저장소에 없는 자료"를 따로 준비해야 모두 동작합니다.

<details>
<summary><b>폴더 구성</b></summary>

| 폴더·파일 | 내용 |
|---|---|
| `server/` | Django API 서버 |
| `rag/` | 읽는 서가 검색 (의미 검색 + 키워드 검색) |
| `emotion-eval/` | 감정 분류 모델 학습·비교 코드와 평가 결과 |
| `drink-db/` | 계절 음료 18종 데이터 |
| `demo/` | 3D 숲길 화면 (뼈대, 모양 `css/`, 동작 `js/`) |
| `data_prep/` | 책 데이터 수집·정리, 감성 대화 말뭉치 정제 |

</details>

<details>
<summary><b>저장소에 없는 자료</b></summary>

API 키, 감성 대화 말뭉치와 학습된 모델, 작가 원고와 읽는 서가 본문, 책 소개 데이터는 권리와 약관 때문에 올리지 않았습니다.

</details>

## 만든 사람

기획·설계·검수: 장성희 / 개발 도구: Claude Code

## 출처

- 이 서비스는 AI 허브(한국지능정보사회진흥원)의 「감성 대화 말뭉치」 데이터를 활용했습니다.
- 책 정보: 국립중앙도서관(서지), 도서관 정보나루(키워드·대출), 카카오 책 검색(표지·소개)
- 숲길의 사계절은 국립수목원의 풍경에서 영감을 받았습니다.

"""서가 다섯 곳과 단어 규칙. 여러 에이전트가 함께 쓴다.

3D 시안(moodboard3d)의 단어 규칙을 서버로 옮기고, 요구사항 RF-1.2에 맞춰 다듬었다.
"""
import re

CLEAR, SLEEP, TIRED, SLOW, OWNER = 1, 2, 3, 4, 5
SHELVES = {CLEAR: "맑은 생각", SLEEP: "잠 못 드는 밤", TIRED: "지친 마음", SLOW: "느린 걸음", OWNER: "주인장의 서가"}

# 감정 → 서가 (DB저장소설계서 emotion_shelf_map, 2026-12-16 확정)
EMOTION_SHELF = {"분노": CLEAR, "당황": CLEAR, "불안": CLEAR, "상처": TIRED, "슬픔": TIRED, "기쁨": SLOW}

CHIPS = {
    "think": (CLEAR, "생각이 많아요"),
    "sleep": (SLEEP, "잠이 안 와요"),
    "tired": (TIRED, "조금 지쳤어요"),
    "owner": (OWNER, "주인장의 책이 궁금해요"),
}

KEYWORDS = {
    CLEAR: ["생각", "복잡", "고민", "머리", "정리", "걱정", "불안", "막막", "집중", "떨려", "떨리", "긴장", "조급", "답답", "초조"],
    SLEEP: ["잠이", "잠을", "잠도", "잠 못", "잠못", "못 자", "못자", "새벽", "불면", "뒤척", "외로", "쓸쓸", "허전"],
    TIRED: ["지쳤", "지쳐", "지친", "피곤", "힘들", "힘드", "우울", "슬프", "슬퍼", "무기력", "번아웃", "보고 싶", "보고싶", "그리워", "그립", "헤어졌", "이별"],
    SLOW: ["설레", "설렘", "기쁘", "기뻐", "행복", "좋아", "좋은", "신나", "신난", "즐거", "사랑", "두근", "포근", "따뜻"],
}
SLEEPLESS = re.compile(r"잠이?\s?(안|오지|들지|못)|잠을?\s?(못|설쳤|설쳐|설치)|못\s?자|불면|뒤척|새벽까지|새벽에\s?(깨|깼|눈)")
LOOKALIKE = re.compile(r"잠깐만|잠깐|잠시|밤길|밤\s?산책|좋은 책|좋은 문장|좋은 글")
NEGATED = re.compile(r"안\s?좋|좋지\s?(가\s?)?않|안\s?행복|행복하지\s?않|별로|싫|나빠|나쁘|짜증|속상|화나|화가")
SWEET = re.compile(r"달콤|달달|단\s?거|단\s?것|빙수")
# 주인장을 묻는 말. "사랑이란", "작가가 되고 싶어"는 아니다. 화면의 care.js와 같다
OWNER_ASK = re.compile(
    r"주인장|주인분|(카페|가게|서가|온실|여기)\s?주인|주인(의|이|은)?\s?(쓴\s?)?(책|소설|누구)|사랑에\s?관한\s?(6|여섯)\s?가지|"
    r"(^|[^가-힣])이란\s?작가|작가\s?이란(?![가-힣])"
)
# 마음이 무거운 손님에게 건네지 않을 책·구절
DARK = re.compile(r"죽음|죽고|죽기|죽여|죽이|죽은|자살|살인|시한부|학살|장례|시체|목을\s?매")

# 재추천 요청 (RF-2.4)
MORE = re.compile(
    r"^.{0,8}(다른\s?(책|작품|(거|것|걸)(도|으로|로)?\s?(좀\s?)?(보여|추천|골라|줘|주세|없|있))|한\s?권\s?(만\s?)?더|또\s?(추천|골라|보여)|"
    r"(책|추천)\s?(좀\s?)?더\s?(보여|골라|추천|해|줘|주)).{0,12}$")


def keyword_shelves(text):
    """단어로 본 서가별 점수. 부정 표현("안 좋아")은 기쁨이 아니라 지친 마음으로 본다."""
    t = LOOKALIKE.sub(" ", text)
    hits = {s: sum(k in t for k in words) for s, words in KEYWORDS.items()}
    if SLEEPLESS.search(t):
        hits[SLEEP] += 2
    if NEGATED.search(t):
        hits[SLOW] = 0
        if not any(hits.values()):
            hits[TIRED] = 1
    return {s: n for s, n in hits.items() if n}


def keyword_shelf(text):
    hits = keyword_shelves(text)
    return max(hits, key=lambda s: (hits[s], -s)) if hits else None


def is_clear_short(text, max_chars):
    """'잠이 안 와요'처럼 짧고 한 가지 마음만 담긴 말이면 LLM을 부르지 않는다 (RF-8.1)."""
    return len(re.sub(r"\s", "", text)) <= max_chars and len(keyword_shelves(text)) == 1

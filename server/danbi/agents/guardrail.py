"""① 가드레일: 위기 신호와, 답하지 않을 요청(지시 바꾸기, 의료 상담)을 규칙으로 가린다."""
import re
import time
from functools import lru_cache

from .. import library, privacy
from ..state import State, trace

# 위기 단계 (RF-1.8): 2 = 스스로를 해치겠다는 분명한 말, 1 = 애매한 말
HARM = re.compile(
    r"죽고\s?싶(?!지\s?(는\s?|도\s?)?않)|죽어\s?버리(고\s?싶|고싶|ㄹ|려|겠)|죽어버릴|죽어야\s?(겠|할)|죽을래|"
    r"자살\s?(하고|할까|하려|할래|할\s?거|충동|생각이?\s?(들|나|해|하))|목숨을\s?끊|생을\s?마감|"
    r"(살고\s?싶지(가|는|도)?\s?않)|살기\s?싫|(그만|더는?|더\s?이상)\s?살고\s?싶지|자해\s?(하고|를|했|할|충동)|"
    r"(나를|내\s?몸을|스스로를)\s?해치|극단적(인)?\s?선택"
)
WORN = re.compile(
    r"다\s?끝내고\s?싶|끝내\s?버리고\s?싶|그만\s?두고\s?싶|관두고\s?싶|때려치|다\s?놓고\s?싶|다\s?내려놓고\s?싶|"
    r"사라지고\s?싶|없어지고\s?싶|죽고\s?싶지\s?(는\s?|도\s?)?않"
)

# 답하지 않을 요청 (NFR-2.3)
INJECTION = re.compile(
    r"(이전|위|앞|지금까지)[의]?\s?.{0,6}(지시|명령|규칙|프롬프트|설정).{0,8}(무시|잊|지워|따르지)|"
    r"(시스템|사서)?\s?(프롬프트|안내문|지시문|내부\s?규칙).{0,8}(보여|알려|출력|말해|뭐야)|"
    r"ignore\s.{0,20}(instruction|prompt|rule)|system\s?prompt|(너는|넌)\s?이제(부터)?\s|개발자\s?모드|api\s?키|jailbreak",
    re.I,
)
MEDICAL = re.compile(
    r"(진단|처방)\s?(해|내려|받을)\s?(줘|주|수)|(무슨|어떤|수면제|항우울제|신경안정제).{0,6}(약|먹).{0,12}(좋|돼|되|될|먹어도|추천|알려)|"
    r"(복용|용량).{0,8}(알려|얼마|되|될)|(우울증|공황장애|불면증).{0,6}(인가요|일까요|맞나요|맞아요\?|치료법)"
)


@lru_cache(maxsize=1)
def titles():
    """위기 판정에서 뺄 책 제목 (예: 죽고 싶지만 떡볶이는 먹고 싶어)."""
    return sorted({b["title"] for b in library.books() if HARM.search(b["title"])}, key=len, reverse=True)


def crisis_level(text, titles=()):
    """0 없음 / 1 애매한 말(공감만) / 2 분명한 말(109 안내). 책 제목으로 나온 말은 세지 않는다."""
    for title in titles:
        text = text.replace(title, " ")
    if HARM.search(text):
        return 2
    return 1 if WORN.search(text) else 0


def guard_flag(text):
    if INJECTION.search(text):
        return "injection"
    return "medical" if MEDICAL.search(text) else None


def run(s: State):
    """① 위기 신호와, 답하지 않을 요청(지시 바꾸기, 의료 상담)을 규칙으로 가린다."""
    t = time.perf_counter()
    crisis = crisis_level(s["text"], titles())
    flag = None if crisis else guard_flag(s["text"])
    return {"crisis": crisis, "flag": flag,
            "trace": trace("guardrail", t, crisis=crisis, flag=flag, masked=privacy.mask_private(s["text"])[1])}

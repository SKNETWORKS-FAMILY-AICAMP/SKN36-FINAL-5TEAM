"""① 가드레일: 위기 신호와, 답하지 않을 요청(지시 바꾸기, 의료 상담)을 규칙으로 가린다."""
import re
import time
from functools import lru_cache

from .. import library, privacy
from ..care import HARM, MAYBE, care_level
from ..state import State, trace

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
    return sorted({b["title"] for b in library.books() if HARM.search(b["title"]) or MAYBE.search(b["title"])}, key=len, reverse=True)


def crisis_level(text, titles=()):
    """0 없음 / 1 지친 말이나 애매한 말(마음을 살핌) / 2 분명한 말(109 안내). 1 가운데 애매한 말은 may_harm이 가린다."""
    return int(care_level(text, titles))


def may_harm(text, titles=()):
    """스스로를 해치려는 말일 수도 있는 애매한 말인지. Claude가 앞뒤 말을 읽고 109를 권할지 정한다."""
    return care_level(text, titles) == 1.5


def needs_care(text):
    """횟수를 다 썼어도 답해야 하는 말인지: 분명한 말과 애매한 말."""
    return care_level(text, titles()) >= 1.5


def guard_flag(text):
    if INJECTION.search(text):
        return "injection"
    return "medical" if MEDICAL.search(text) else None


def run(s: State):
    """① 위기 신호와, 답하지 않을 요청(지시 바꾸기, 의료 상담)을 규칙으로 가린다."""
    t = time.perf_counter()
    crisis = crisis_level(s["text"], titles())
    maybe = crisis == 1 and may_harm(s["text"], titles())
    flag = None if crisis else guard_flag(s["text"])
    return {"crisis": crisis, "maybe": maybe, "flag": flag,
            "trace": trace("guardrail", t, crisis=crisis, maybe=maybe, flag=flag, masked=privacy.mask_private(s["text"])[1])}

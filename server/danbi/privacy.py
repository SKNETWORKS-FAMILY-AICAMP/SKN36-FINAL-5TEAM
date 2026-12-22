"""개인정보 가리기. Claude로 보내는 글에서만 바꾼다.

모양이 정해진 번호만 찾는다. 이름, 집 주소, 계좌번호는 찾지 못한다. 109, 1577-0199 같은 상담 전화는 가리지 않는다.
"""
import re

_SEP = r"[\s.·)/‐‑‒–—−-]{0,3}"
_NUM = r"[\d공영일이삼사오육륙칠팔구]"
_YEARS = re.compile(r"(?:(?:1[5-9]|20)\d\d\D*){4}")
_WIDE = str.maketrans("０１２３４５６７８９－．＠＋（）", "0123456789-.@+()")  # 전각 숫자와 기호
PRIVATE = [
    ("[이메일]", re.compile(
        r"[A-Za-z0-9][A-Za-z0-9._%+-]*\s?(?:[@＠]\s?(?:[A-Za-z0-9-]+(?:\s?\.\s?[A-Za-z0-9-]+)*|네이버|지메일|다음|한메일|카카오)"
        r"|골뱅이\s?(?:[A-Za-z][A-Za-z0-9.-]*|네이버|지메일|다음|한메일|카카오))(?:\s?(?:닷컴|점\s?컴))?")),
    ("[주민등록번호]", re.compile(
        r"(?<!\d)\d\d(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])(?:" + _SEP + r"\d{7}(?!\d)|\s?[-–—]\s?\d[\d*●xX]{6}(?!\d))")),
    ("[카드번호]", re.compile(r"(?<!\d)(?:\d{4}(?P<gap>" + _SEP + r")\d{4}(?P=gap)\d{4}(?P=gap)\d{4}|3[47]\d\d" + _SEP + r"\d{6}" + _SEP + r"\d{5})(?!\d)")),
    ("[전화번호]", re.compile(
        r"(?<!\d)(?:(?:\+?82" + _SEP + r"\(?0?\)?)?1[016789]|\(?[0oO]1[016789oO]|\(?(?:\+?82" + _SEP + r"|0)(?:2|[3-6][1-5]|70|50\d|80))"
        + _SEP + r"\d{3,4}" + _SEP + r"\d{4}(?!\d)"
        r"|(?:[공영]일[공영]|(?<!\d)010)" + _SEP + _NUM + "{3,4}" + _SEP + _NUM + "{4}")),
]


def mask_private(text):
    """(가린 글, 가린 개수). 네 자리 연도만 넷 이어진 것은 카드번호로 보지 않는다."""
    count = 0
    text = text.translate(_WIDE)
    for label, pattern in PRIVATE:
        def swap(m, label=label):
            nonlocal count
            if label == "[카드번호]" and _YEARS.fullmatch(m.group()) and re.search(r"\D", m.group()):
                return m.group()
            count += 1
            return label
        text = pattern.sub(swap, text)
    return text, count

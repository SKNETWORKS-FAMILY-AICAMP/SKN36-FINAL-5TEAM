"""작품 원문에서 보여 줄 짧은 구절 고르기. 문장이나 연이 중간에 끊기지 않게 한다."""
import re

import numpy as np

from . import rules

SENTENCE = re.compile(r"(?<=[.!?。])\s+|\n+")
QUOTED = re.compile(r"[「『“”\"‘’]")
# 시의 한 줄이 문장의 끝인지. "섞여", "부수고"처럼 이어지는 말과 "바다", "소리" 같은 이름말은 끝으로 보지 않는다
LINE_END = re.compile(
    r"([.!?。…]|(?<!바)(?<!마)(?<!보)(?<!려)(?<!다)다|(?<!필)요|(았|었|였|왔|갔|했|겠|있|없|않|되|이)지|(았|었|였|했|겠|있|없|싶)어|(거|뿐이)야|게지|좋으련|[해하]야지|(?<!동)네|(?<!니)까|"
    r"[가-힣](하|보|내|주|가|리)자|(으|하|되|시|이)오|구나|노라|(으|하|되|이)?리라|[려여아어하]라|소서|으?랴|렴|으리)$")
HANGING = re.compile(r"(고|며|여|서|는데|면|만|니|에|의|을|를|은|는|이|가|와|과|도|로|처럼|같이|까지|부터|던|할|한|된|[,·])$")  # 뒤가 이어지는 끝
UNSUITED = re.compile(r"임종|초경|사정을 끝|[젖젓]가슴")  # 처음 만난 손님에게 앞뒤 없이 건네기 어려운 말
NOT_VERSE = re.compile(r"^[\d\s.()\[\]*―-]+$|^\(.*\)$|^\d+[.장부]")


def _verses(raw_text, modern_text, name):
    """시에서 뜻이 이어지는 데까지의 구절. 문장이 시작하는 줄부터 끝나는 줄까지만, 줄과 연은 원문 그대로."""
    raw, modern = raw_text.split("\n"), modern_text.split("\n")
    modern = modern if len(modern) == len(raw) else raw
    filled = [i for i, line in enumerate(raw) if line.strip()]
    spaced = sum(b - a > 1 for a, b in zip(filled, filled[1:])) > 0.7 * len(filled)  # 줄마다 한 줄씩 띄운 글
    bare = lambda t: re.sub(r"[^가-힣]", "", t)

    def join(unit):
        parts = []
        for a, b in zip(unit, unit[1:] + [None]):
            parts.append(raw[a].strip())
            if b and b - a > 1 and not spaced:
                parts.append("")
        return "\n".join(parts), " ".join(modern[k].strip() for k in unit), len(unit)

    out, unit = [], []
    for n, i in enumerate(filled):
        line = raw[i].strip()
        # 본문 앞에 적힌 제목
        if n == 0 and (bare(modern[i]) == bare(name) or re.fullmatch(r"[\u4e00-\u9fff\s]+", line)):
            continue
        if line == name or NOT_VERSE.search(line) or QUOTED.search(line):
            unit = []
            continue
        unit.append(i)
        if not (LINE_END.search(line) or (n == len(filled) - 1 and not HANGING.search(line))):
            continue
        out.append(join(unit))
        unit = []
    good = [(r, m) for r, m, lines in out if lines <= 7 and 12 <= len(r) <= 130]
    if good or spaced:
        return good
    # 이름말로 끝나는 시: 한 연을 통째로, 끝이 뒤로 이어지지 않을 때만
    stanza, stanzas = [], []
    for i in filled:
        if stanza and i - stanza[-1] > 1:
            stanzas.append(stanza)
            stanza = []
        stanza.append(i)
    stanzas.append(stanza)
    return [(r, m) for r, m, lines in map(join, stanzas)
            if lines <= 7 and 12 <= len(r) <= 130 and not HANGING.search(r) and not QUOTED.search(r) and not NOT_VERSE.search(r) and r != name]


def _run_on(text):
    out = []
    for para in text.split("\n"):
        words = []
        for w in para.split():
            words.append(w)
            if LINE_END.search(w):
                out.append(" ".join(words))
                words = []
    return out


def excerpts(hit):
    """원문에서 보여 줄 만한 짧은 구절 [(원문, 검색용 현대 한글)]. 문장이 중간에 끊기지 않은 것만."""
    name = hit.title.split(" (")[0]
    lines = [x.strip() for x in hit.text.split("\n") if x.strip()]
    middle = np.median([len(x) for x in lines]) if lines else 0
    stops = sum(x.endswith((".", "?", "!", "”")) for x in lines) / max(len(lines), 1)
    if (middle < 25 and stops < 0.7) or (middle < 60 and stops < 0.2):
        pairs = _verses(hit.text, hit.search_text, name)
    elif not re.search(r"[.!?。…]", hit.text):  # 마침표 없이 이어 쓴 산문시: 문장을 맺는 말에서 나눈다
        raw, modern = _run_on(hit.text), _run_on(hit.search_text)
        modern = modern if len(modern) == len(raw) else raw
        pairs = [(r, m) for r, m in zip(raw, modern) if 12 <= len(r) <= 90 and not QUOTED.search(r)]
    else:
        raw = [s.strip() for s in SENTENCE.split(hit.text) if s.strip()]
        modern = [s.strip() for s in SENTENCE.split(hit.search_text) if s.strip()]
        modern = modern if len(modern) == len(raw) else raw
        pairs = [(r, m) for r, m in zip(raw, modern)
                 if m != name and 12 <= len(r) <= 90 and re.search(r"[.!?。…]$", r) and not QUOTED.search(r)]
    return [(r, m) for r, m in pairs if not rules.DARK.search(m) and not UNSUITED.search(m)]

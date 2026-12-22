"""도서 메타데이터 후처리 (WBS 3.2): 저자 표기 정리 + 화면용 자체 소개 요약.

books_data/processed/books.jsonl 을 읽어
  - author_raw : 원래 저자 칸 그대로
  - author     : 지은이만 (예: '마이클 샌델'), 여럿이면 쉼표, '외'는 유지
  - authors / translators / illustrators / editors : 역할별 이름 목록
  - summary    : 화면용 자체 작성 요약 (book_summaries.json, ISBN 기준)
을 채워 같은 파일(books.jsonl, books.csv)로 다시 쓴다. 여러 번 실행해도 결과가 같다.
collect_books.py 를 다시 돌린 뒤에는 이 스크립트를 한 번 더 실행할 것.
"""
import csv, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent  # goyo-data 폴더
PROC = ROOT / "books_data" / "processed"
SUMMARIES = ROOT / "books_data" / "book_summaries.json"

ROLE_PREFIX = [
    (r"^(지은이|저자|글쓴이|글\s*[·・]\s*(사진|그림)|글|작가)\s*:\s*", "author"),
    (r"^(옮긴이|역자|번역|역)\s*:\s*", "translator"),
    (r"^(그림|그린이|삽화)\s*:\s*", "illustrator"),
    (r"^(엮은이|편자|편저자|엮음)\s*:\s*", "editor"),
]
ROLE_SUFFIX = [
    (r"\s*(\[?공\]?\s*)?(옮김|편역|번역)$", "translator"),
    (r"\s*글\s*[·・]\s*그림$", "author"),
    (r"\s*그림$", "illustrator"),
    (r"\s*(엮음|편집|편저)$", "editor"),
    (r"\s*(\[지음\]|지음|저)$", "author"),
]
# 국립중앙도서관 표기의 오탈자·역할 오류를 카카오 책 검색(raw/kakao) 값으로 바로잡은 것
OVERRIDES = {
    "9788972756194": {"authors": ["히가시노 게이고"], "translators": ["양윤옥"]},   # 옮긴이가 '저자'로 표기됨
    "9788972758426": {"translators": ["양윤옥"]},                                   # '앙윤옥' 오타
    "9788983921437": {"translators": ["최인자"]},                                   # '최인장' 오타
    "9788995501443": {"translators": ["오유란"]},                                   # 역할 표시 없음
    "9788962228960": {"authors": ["주부의벗사"], "editors": []},                     # '주부의벗자 편집'
    "9788931001990": {"authors": ["하퍼 리"]},
    "9788950970888": {"authors": ["B. A. 패리스"]},
}
# 같은 사람을 다르게 적은 이름 통일
NAME_FIX = {"조앤·K·롤링": "조앤 K. 롤링", "조앤. K. 롤링": "조앤 K. 롤링", "하퍼리": "하퍼 리",
            "톨스토이": "레프 톨스토이", "B.A.Paris": "B. A. 패리스"}


def _names(s):
    s = re.sub(r"\[[^\]]*\]", "", s).strip(" ,;")
    out = []
    for n in re.split(r"\s*[,，、]\s*", s):
        n = re.sub(r"\s{2,}", " ", n.strip(" ."))
        if n:
            out.append(NAME_FIX.get(n, n))
    return out


def parse_author(raw):
    raw = re.sub(r"(지음|저)\s*,\s*", r"\1;", (raw or "").replace("\u00a0", " ").strip())
    parts = [p.strip() for p in raw.split(";") if p.strip()]
    roles = {"authors": [], "translators": [], "illustrators": [], "editors": []}
    key = {"author": "authors", "translator": "translators", "illustrator": "illustrators", "editor": "editors"}
    etal = False
    for i, part in enumerate(parts):
        role = None
        for pat, r in ROLE_PREFIX:
            if re.match(pat, part):
                role, part = r, re.sub(pat, "", part)
                break
        if role is None:  # 앞에 역할이 없을 때만 뒤 표시(지음·옮김 등)를 본다 ('훈글' 같은 이름 보호)
            for pat, r in ROLE_SUFFIX:
                m = re.search(pat, part)
                if m and m.start() > 0:
                    role, part = r, part[:m.start()]
                    break
        else:  # 앞에 역할이 있어도 '지음'·'옮김' 꼬리는 지운다
            part = re.sub(r"\s*(\[지음\]|지음|\[?공\]?\s*옮김)$", "", part)
        if re.search(r"\s외$", part):
            etal, part = True, re.sub(r"\s외$", "", part)
        if role is None:
            nxt = parts[i + 1] if i + 1 < len(parts) else ""
            if i > 0 and re.search(r"공\]?\s*옮김", nxt):
                role = "translator"            # '김혜원;최인자 [공]옮김'
            elif not roles["authors"]:
                role = "author"
            else:
                role = "translator"            # 지은이 뒤 역할 표시 없는 이름은 대개 옮긴이(카카오로 확인)
        roles[key[role]] += _names(part)
    for k in roles:
        roles[k] = list(dict.fromkeys(roles[k]))
    if not roles["authors"] and roles["editors"]:
        roles["authors"] = roles.pop("editors") or []
        roles["editors"] = []
    roles["etal"] = etal
    return roles


def main():
    books = [json.loads(l) for l in open(PROC / "books.jsonl", encoding="utf-8")]
    summaries = json.loads(SUMMARIES.read_text(encoding="utf-8")) if SUMMARIES.exists() else {}
    changed = 0
    for b in books:
        raw = b.get("author_raw", b["author"])
        r = parse_author(raw)
        r.update(OVERRIDES.get(b["isbn13"], {}))
        b["author_raw"] = raw
        b["authors"], b["translators"] = r["authors"], r["translators"]
        b["illustrators"], b["editors"] = r["illustrators"], r["editors"]
        b["author"] = ", ".join(r["authors"]) + (" 외" if r["etal"] else "")
        changed += b["author"] != raw
        s = summaries.get(b["isbn13"])
        if s:
            b["summary"] = s
            b["summary_source"] = "자체 작성"
    with open(PROC / "books.jsonl", "w", encoding="utf-8") as f:
        for b in books:
            f.write(json.dumps(b, ensure_ascii=False) + "\n")
    cols = ["id", "shelf_id", "shelf", "title", "author", "translators", "illustrators", "publisher", "pub_year",
            "kdc", "kdc_name", "loan_count", "mood_tags", "season_tags", "time_tags", "summary", "keywords",
            "cover_url", "external_url"]
    with open(PROC / "books.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(cols)
        for b in books:
            w.writerow(["|".join(b[c]) if isinstance(b.get(c), list) else b.get(c, "") for c in cols])
    n_sum = sum(1 for b in books if b.get("summary"))
    print(f"도서 {len(books)}권: 저자 표기 정리 {changed}권, 소개 요약 {n_sum}/{len(books)}권")
    print(f"옮긴이 있는 책 {sum(1 for b in books if b['translators'])}권, 그림 작가 {sum(1 for b in books if b['illustrators'])}권")


if __name__ == "__main__":
    main()

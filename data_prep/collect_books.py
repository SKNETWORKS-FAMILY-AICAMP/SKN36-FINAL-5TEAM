"""기분 서가 도서 서지 수집 스크립트 (WBS 2.2).

4개 기분 서가(맑은 생각, 잠 못 드는 밤, 지친 마음, 느린 걸음)마다 약 75권, 총 300권 이상을 모은다.

- 도서관 정보나루 (data4library.kr): 서가별 키워드로 인기 대출 도서 후보 선정, 도서 키워드로 기분 태그 부여
- 국립중앙도서관 ISBN 서지정보 API: 기본 서지 (제목, 저자, 출판사, 발행연도, ISBN, KDC)
- 카카오 책 검색 API: 표지 이미지 URL, 소개글 (소개글은 검색·태깅용, 화면엔 자체 요약 + 외부 링크)

사용법:  pip install requests
         .env 파일에 키 3개 입력 (.env.example 참고)
         python data_prep/collect_books.py --check         # 키 3개 동작 확인 (책 1권)
         python data_prep/collect_books.py                 # 서가별 75권
         python data_prep/collect_books.py --per-shelf 80  # 서가별 목표 권수 변경
결과:    ./books_data/raw/       API 원본 응답 (캐시 겸용, 다시 실행하면 재호출 안 함)
         ./books_data/processed/ books.jsonl, books.csv, summary.json, collect_log.txt

정보나루는 서버 IP 미등록 시 하루 호출 수가 제한된다. 한도에 걸려 멈추면 다음 날 같은 명령을
다시 실행하면 된다 (이미 받은 응답은 raw/ 캐시에서 읽음).
"""
import argparse, csv, datetime, hashlib, json, os, pathlib, re, sys, time
import requests

ROOT = pathlib.Path(__file__).resolve().parent.parent  # goyo-data 폴더
OUT = ROOT / "books_data"
RAW, PROC = OUT / "raw", OUT / "processed"
UA = {"User-Agent": "goyo-book-collector/0.1 (student project)"}

# ---------------------------------------------------------------- 서가 정의
# seeds: 정보나루 도서 검색(srchBooks) 키워드. 인기 대출순으로 후보를 받는다.
# 결과가 부족하거나 엉뚱하면 여기 키워드만 고치면 된다.
SHELVES = [
    {"id": 1, "name": "맑은 생각", "desc": "생각이 많을 때, 머리를 맑게 정리하고 싶을 때",
     "seeds": ["생각 정리", "사색", "철학 에세이", "명상", "마음챙김", "단순한 삶", "글쓰기", "질문", "집중", "고독",
               "철학", "인문 에세이", "산문집", "사유", "마음 공부"]},
    {"id": 2, "name": "잠 못 드는 밤", "desc": "잠이 안 오는 밤, 불안하고 뒤척일 때",
     "seeds": ["불면", "밤", "새벽", "잠", "불안", "달", "별", "시집", "외로움", "밤 산책",
               "밤 에세이", "감성 에세이", "그리움", "시", "꿈"]},
    {"id": 3, "name": "지친 마음", "desc": "지치고 위로가 필요할 때",
     "seeds": ["위로", "번아웃", "괜찮아", "다정", "회복", "쉼", "자존감", "마음 치유", "힐링 에세이", "토닥",
               "위로 에세이", "마음", "심리 에세이", "따뜻한 소설", "휴식"]},
    {"id": 4, "name": "느린 걸음", "desc": "걸음을 늦추고 일상과 자연을 느끼고 싶을 때",
     "seeds": ["느림", "산책", "숲", "자연", "계절", "정원", "일상", "소소한 행복", "걷기", "식물",
               "여행 에세이", "자연 에세이", "시골", "사계절", "제주"]},
]

# 기분 태그: 정보나루 키워드·제목·소개글에 이 단어가 있으면 태그를 붙인다.
MOOD_TAGS = {
    "위로": ["위로", "다정", "괜찮", "토닥", "따뜻", "응원", "공감"],
    "불안": ["불안", "걱정", "두려", "초조"],
    "밤": ["밤", "새벽", "잠들", "잠이", "잠을", "잠 못", "불면", "꿈", "달빛", "별빛", "밤하늘"],
    "사색": ["생각", "철학", "사유", "질문", "성찰", "사색"],
    "쉼": ["쉼", "휴식", "회복", "번아웃", "지친", "피로", "힐링", "치유"],
    "자연": ["숲", "나무", "자연", "정원", "꽃", "식물", "바다", "등산", "산길", "산책"],
    "일상": ["일상", "하루", "소소", "부엌", "동네"],
    "걷기": ["산책", "걷기", "걸음", "여행", "숲길", "길을", "길 위"],
    "관계": ["관계", "사랑", "가족", "친구", "이별", "그리움"],
    "고독": ["고독", "외로", "혼자"],
    "희망": ["희망", "용기", "성장", "시작"],
    "명상": ["명상", "마음챙김", "호흡", "고요", "평온"],
}
SEASON_TAGS = {
    "봄": ["봄", "벚꽃", "새싹", "꽃샘"], "여름": ["여름", "장마", "바다", "매미"],
    "가을": ["가을", "낙엽", "단풍"], "겨울": ["겨울", "눈 ", "눈송이", "크리스마스", "성탄"],
}
TIME_TAGS = {"아침": ["아침", "새벽"], "밤": ["밤", "자정", "잠들", "잠 못", "불면", "달빛"]}

# 학습서·수험서·아동서 등 제외
NOISE_TITLE = re.compile(r"문제집|수능|자격증|토익|워크북|기출|교과서|모의고사|필기|실기|해설|색칠|스티커|컬러링|따라쓰기")
# 자기계발·경제경영·실용서 제외 (제목 기준)
SELFHELP_TITLE = re.compile(r"부자|재테크|투자|주식|부동산|경제|마케팅|리더십|경영|성공하는|성공의|연봉|협상|공부법|합격|"
                            r"영어|중국어|일본어|육아|자녀|부모 |다이어트|레시피|요리|돈 |돈의|부의|세일즈|창업|업무|직장|"
                            r"실전|가이드|매뉴얼|입문|트렌드")

# 주제(KDC) 필터: 앞자리가 ALLOWED_KDC 중 하나로 시작해야 남김. DENY_KDC 로 시작하면 제외.
#   1 철학·심리, 6 예술·취미, 8 문학, 98 지리·여행(기행)
#   빠지는 것: 0 총류, 2 종교, 3 사회과학, 4 자연과학, 5 기술과학·경영, 7 언어, 9 역사(98 제외)
ALLOWED_KDC = ("1", "6", "8", "98")
DENY_KDC = ("17", "69")  # 17 논리학, 69 오락·스포츠
KEEP_NO_KDC = False      # KDC 가 비어 있는 책을 남길지
DROP_AUDIENCE = {"5", "6", "7"}  # 부가기호 첫 자리: 5·6 학습참고서, 7 아동

KDC_NAMES = {"0": "총류", "1": "철학", "2": "종교", "3": "사회과학", "4": "자연과학",
             "5": "기술과학", "6": "예술", "7": "언어", "8": "문학", "9": "역사"}


# ---------------------------------------------------------------- 공통
def load_env():
    """python-dotenv 없이 .env 읽기 (스크립트 폴더 또는 현재 폴더)."""
    for p in (ROOT / ".env", pathlib.Path(".env")):
        if p.exists():
            for line in p.read_text(encoding="utf-8").splitlines():
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
            break


class QuotaExceeded(Exception):
    pass


class Client:
    """원본 응답을 raw/<source>/ 에 캐시하고, 소스별 호출 수를 센다."""

    def __init__(self, session=None, budget=None, sleep=0.2):
        self.s = session or requests.Session()
        self.budget = budget or {}
        self.calls = {}
        self.sleep = sleep

    def get(self, source, url, params, headers=None, cache_key=None):
        key = cache_key or hashlib.md5(json.dumps([url, sorted(params.items())], ensure_ascii=False)
                                       .encode()).hexdigest()
        f = RAW / source / f"{re.sub(r'[^0-9A-Za-z가-힣_.-]+', '_', key)}.json"
        if f.exists():
            return json.loads(f.read_text(encoding="utf-8"))
        if self.calls.get(source, 0) >= self.budget.get(source, 10**9):
            raise QuotaExceeded(source)
        self.calls[source] = self.calls.get(source, 0) + 1
        h = dict(UA, **(headers or {}))
        try:
            r = self.s.get(url, params=params, headers=h, timeout=20)
        except requests.exceptions.SSLError:
            if not url.startswith("https://data4library"):
                raise
            r = self.s.get(url.replace("https://", "http://"), params=params, headers=h, timeout=20)
        if r.status_code == 429:
            raise QuotaExceeded(source)
        r.raise_for_status()
        data = r.json()
        check_response(source, data)  # 오류 응답은 캐시하지 않음
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
        time.sleep(self.sleep)
        return data


def check_response(source, data):
    if not isinstance(data, dict):
        raise RuntimeError(f"{source}: 예상과 다른 응답")
    if source == "data4library":
        err = (data.get("response") or {}).get("error") or data.get("error")
        if err:
            if re.search(r"초과|한도|limit", str(err), re.I):
                raise QuotaExceeded(source)
            raise RuntimeError(f"정보나루 오류: {err}")
    elif source == "nl":
        if "docs" not in data and "TOTAL_COUNT" not in data:
            raise RuntimeError(f"국립중앙도서관 오류: {str(data)[:200]}")
    elif source == "kakao":
        if "documents" not in data:
            raise RuntimeError(f"카카오 오류: {str(data)[:200]}")


def isbn13_of(s):
    """'8996991341 9788996991342' 같은 문자열에서 ISBN-13 하나를 꺼낸다."""
    for tok in re.split(r"[\s,;]+", str(s or "")):
        tok = re.sub(r"[^0-9Xx]", "", tok)
        if len(tok) == 13 and tok.startswith(("978", "979")):
            return tok
    return ""


def clean(s):
    s = re.sub(r"<[^>]+>", "", str(s or ""))
    return re.sub(r"\s+", " ", s).strip()


def year_of(s):
    m = re.search(r"(1[89]\d\d|20\d\d)", str(s or ""))
    return int(m.group(1)) if m else None


def tags_from(text, table):
    return [t for t, words in table.items() if any(w in text for w in words)]


# ---------------------------------------------------------------- 도서관 정보나루
D4L = "https://data4library.kr/api"


def _d4l_docs(data):
    """{'response': {'docs': [{'doc': {...}}]}} 와 평평한 형태 모두 처리."""
    resp = data.get("response", data) if isinstance(data, dict) else {}
    if resp.get("error"):
        raise RuntimeError(f"정보나루 오류: {resp['error']}")
    out = []
    for d in resp.get("docs") or []:
        out.append(d.get("doc", d) if isinstance(d, dict) else {})
    return out


def d4l_search(cli, key, keyword, size=50, page=1):
    data = cli.get("data4library", f"{D4L}/srchBooks",
                   {"authKey": key, "keyword": keyword, "sort": "loan", "order": "desc",
                    "pageNo": page, "pageSize": size, "format": "json"},
                   cache_key=f"srchBooks_{keyword}_{size}" + (f"_p{page}" if page > 1 else ""))
    return _d4l_docs(data)


def d4l_keywords(cli, key, isbn):
    data = cli.get("data4library", f"{D4L}/keywordList",
                   {"authKey": key, "isbn13": isbn, "additionalYN": "N", "format": "json"},
                   cache_key=f"keywordList_{isbn}")
    resp = data.get("response", data)
    items = resp.get("items") or []
    words = []
    for it in items:
        it = it.get("item", it) if isinstance(it, dict) else {}
        w = clean(it.get("word"))
        if w:
            words.append((w, float(it.get("weight") or 0)))
    return [w for w, _ in sorted(words, key=lambda x: -x[1])]


def d4l_detail(cli, key, isbn):
    """소개글 보완용 (카카오 소개글이 비어 있을 때만 호출)."""
    data = cli.get("data4library", f"{D4L}/srchDtlList",
                   {"authKey": key, "isbn13": isbn, "loaninfoYN": "N", "format": "json"},
                   cache_key=f"srchDtlList_{isbn}")
    resp = data.get("response", data)
    detail = resp.get("detail") or []
    if isinstance(detail, dict):
        detail = [detail]
    for d in detail:
        book = d.get("book", d) if isinstance(d, dict) else {}
        if clean(book.get("description")):
            return clean(book.get("description"))
    return ""


# ---------------------------------------------------------------- 국립중앙도서관
NL_SEOJI = "https://www.nl.go.kr/seoji/SearchApi.do"


def nl_by_isbn(cli, key, isbn):
    data = cli.get("nl", NL_SEOJI, {"cert_key": key, "result_style": "json", "page_no": 1,
                                    "page_size": 5, "isbn": isbn}, cache_key=f"seoji_{isbn}")
    docs = data.get("docs") or data.get("DOCS") or []
    for d in docs:
        d = {k.upper(): v for k, v in d.items()}
        if isbn13_of(d.get("EA_ISBN")) == isbn or len(docs) == 1:
            return {
                "title": clean(d.get("TITLE")),
                "author": clean(d.get("AUTHOR")),
                "publisher": clean(d.get("PUBLISHER")),
                "pub_year": year_of(d.get("PUBLISH_PREDATE") or d.get("REAL_PUBLISH_DATE")),
                "kdc": clean(d.get("KDC")),
                "intro": clean(d.get("BOOK_INTRODUCTION") or d.get("BOOK_SUMMARY")),
                "add_code": clean(d.get("EA_ADD_CODE")),
            }
    return None


# ---------------------------------------------------------------- 카카오 책 검색
KAKAO = "https://dapi.kakao.com/v3/search/book"


def kakao_by_isbn(cli, key, isbn):
    data = cli.get("kakao", KAKAO, {"query": isbn, "target": "isbn", "size": 5},
                   headers={"Authorization": f"KakaoAK {key}"}, cache_key=f"isbn_{isbn}")
    for d in data.get("documents") or []:
        if isbn in str(d.get("isbn", "")):
            return {
                "title": clean(d.get("title")),
                "authors": [clean(a) for a in d.get("authors") or []],
                "publisher": clean(d.get("publisher")),
                "pub_year": year_of(d.get("datetime")),
                "description": clean(d.get("contents")),
                "cover_url": d.get("thumbnail") or "",
                "url": d.get("url") or "",
            }
    return None


# ---------------------------------------------------------------- 수집 흐름
def gather_candidates(cli, d4l_key, log, shelves=None, page=1, cand=None):
    """서가별 키워드 검색 → ISBN별 후보. 여러 서가에 걸리면 더 많이 걸린 서가로 배정."""
    cand = {} if cand is None else cand  # isbn -> info
    for sh in shelves or SHELVES:
        for kw in sh["seeds"]:
            try:
                docs = d4l_search(cli, d4l_key, kw, page=page)
            except QuotaExceeded:
                raise
            except Exception as ex:
                log.append(f"FAIL  정보나루 검색 '{kw}': {ex}"); continue
            log.append(f"검색  [{sh['name']}] '{kw}' p{page} → {len(docs)}권")
            for rank, d in enumerate(docs):
                isbn = isbn13_of(d.get("isbn13"))
                if not isbn:
                    continue
                c = cand.setdefault(isbn, {"isbn13": isbn, "hits": {}, "seeds": {}, "best_rank": {},
                                           "d4l": d, "loan_count": 0})
                c["hits"][sh["id"]] = c["hits"].get(sh["id"], 0) + 1
                c["seeds"].setdefault(sh["id"], []).append(kw)
                c["best_rank"][sh["id"]] = min(c["best_rank"].get(sh["id"], 999), rank)
                try:
                    c["loan_count"] = max(c["loan_count"], int(d.get("loan_count") or d.get("loanCnt") or 0))
                except ValueError:
                    pass
    for c in cand.values():
        if "shelf_id" in c:
            continue
        c["shelf_id"] = max(c["hits"], key=lambda s: (c["hits"][s], -c["best_rank"][s]))
    return cand


def kdc_reason(kdc):
    """주제 필터에 걸리면 제외 사유, 통과하면 None."""
    kdc = re.sub(r"[^0-9.]", "", str(kdc or ""))
    if not kdc:
        return None if KEEP_NO_KDC else "KDC 없음"
    if kdc.startswith(DENY_KDC) or not kdc.startswith(ALLOWED_KDC):
        return f"주제 제외 ({KDC_NAMES.get(kdc[:1], kdc[:1])})"
    return None


def prefilter(c):
    """API 호출 전에 정보나루 검색 결과만으로 거르기 (호출 수 절약)."""
    d = c["d4l"]
    title = clean(d.get("bookname"))
    if NOISE_TITLE.search(title):
        return "학습서·수험서"
    if SELFHELP_TITLE.search(title + " "):
        return "자기계발·실용서"
    sym = clean(d.get("addition_symbol"))
    if sym and sym[0] in DROP_AUDIENCE:
        return "아동·학습참고서"
    if clean(d.get("class_no")):
        return kdc_reason(d.get("class_no"))
    return None


def build_record(cli, keys, c, log):
    """후보 하나를 세 API로 채운다. 실패 사유 문자열 또는 레코드를 돌려준다."""
    isbn, d = c["isbn13"], c["d4l"]
    kk = nl = None
    try:
        kk = kakao_by_isbn(cli, keys["KAKAO_REST_API_KEY"], isbn)
    except QuotaExceeded:
        raise
    except Exception as ex:  # 카카오 실패해도 정보나루 소개글로 보완 시도
        log.append(f"FAIL  카카오 {isbn}: {ex}")
    try:
        nl = nl_by_isbn(cli, keys["NL_API_KEY"], isbn)
    except QuotaExceeded:
        raise
    except Exception as ex:  # 국중도 실패 시 정보나루 서지로 대체 (bib_source 로 구분)
        log.append(f"FAIL  국립중앙도서관 {isbn}: {ex}")

    add_code = (nl or {}).get("add_code") or clean(d.get("addition_symbol"))
    if add_code and add_code[0] in DROP_AUDIENCE:
        return "아동·학습참고서"

    desc, desc_src = (kk or {}).get("description", ""), "kakao"
    if not desc and nl and nl.get("intro"):
        desc, desc_src = nl["intro"], "nl"
    if not desc:
        desc, desc_src = d4l_detail(cli, keys["DATA4LIBRARY_API_KEY"], isbn), "data4library"
    if len(desc) < 20:
        return "소개글 없음"

    keywords = d4l_keywords(cli, keys["DATA4LIBRARY_API_KEY"], isbn)

    title = (nl or {}).get("title") or clean(d.get("bookname")) or (kk or {}).get("title", "")
    author = (nl or {}).get("author") or clean(d.get("authors")) or ", ".join((kk or {}).get("authors", []))
    publisher = (nl or {}).get("publisher") or clean(d.get("publisher")) or (kk or {}).get("publisher", "")
    pub_year = (nl or {}).get("pub_year") or year_of(d.get("publication_year")) or (kk or {}).get("pub_year")
    kdc = (nl or {}).get("kdc") or clean(d.get("class_no"))
    if not title:
        return "제목 없음"
    why = kdc_reason(kdc)  # 국립중앙도서관 KDC 로 한 번 더 확인
    if why:
        return why

    shelf = next(s for s in SHELVES if s["id"] == c["shelf_id"])
    tag_text = " ".join([title, desc, " ".join(keywords)] + c["seeds"][shelf["id"]])
    sources = ["data4library"] + (["nl"] if nl else []) + (["kakao"] if kk else [])
    return {
        "id": isbn,
        "isbn13": isbn,
        "shelf_id": shelf["id"],
        "shelf": shelf["name"],
        "title": title,
        "author": author,
        "publisher": publisher,
        "pub_year": pub_year,
        "kdc": kdc,
        "kdc_name": KDC_NAMES.get(kdc[:1], "") if kdc else "",
        "loan_count": c["loan_count"],
        "seed_keywords": c["seeds"][shelf["id"]],
        "keywords": keywords[:15],
        "mood_tags": tags_from(tag_text, MOOD_TAGS),
        "season_tags": tags_from(tag_text + " ", SEASON_TAGS),
        "time_tags": tags_from(tag_text, TIME_TAGS),
        "cover_url": (kk or {}).get("cover_url", "") or clean(d.get("bookImageURL")),
        "external_url": (kk or {}).get("url", "") or clean(d.get("bookDtlUrl")),
        "description_for_search": desc,   # 검색·태깅 전용, 화면 노출 금지
        "description_source": desc_src,
        "summary": "",                     # 화면용 자체 요약 (이후 단계에서 작성)
        "bib_source": "nl" if nl else "data4library",
        "sources": sources,
    }


def write_outputs(records, drops, log, cli, per_shelf):
    PROC.mkdir(parents=True, exist_ok=True)
    with open(PROC / "books.jsonl", "w", encoding="utf-8") as f:
        for r in records:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    cols = ["id", "shelf_id", "shelf", "title", "author", "publisher", "pub_year", "kdc", "kdc_name",
            "loan_count", "mood_tags", "season_tags", "time_tags", "keywords", "cover_url", "external_url",
            "description_source", "bib_source"]
    with open(PROC / "books.csv", "w", encoding="utf-8-sig", newline="") as f:  # 엑셀에서 한글 안 깨지게
        w = csv.writer(f)
        w.writerow(cols)
        for r in records:
            w.writerow(["|".join(r[c]) if isinstance(r[c], list) else r[c] for c in cols])
    by_shelf = {s["name"]: sum(r["shelf_id"] == s["id"] for r in records) for s in SHELVES}
    summary = {
        "collected_at": datetime.datetime.now().isoformat(timespec="seconds"),
        "data_version": datetime.date.today().strftime("books-%Y%m%d"),
        "total": len(records), "target_per_shelf": per_shelf, "by_shelf": by_shelf,
        "dropped": drops, "api_calls_this_run": cli.calls,
        "attribution": "서지: 국립중앙도서관 / 키워드·대출: 도서관 정보나루 / 표지·소개: 카카오 책 검색",
    }
    (PROC / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=1), encoding="utf-8")
    (PROC / "collect_log.txt").write_text("\n".join(log), encoding="utf-8")
    return summary


def main(argv=None, session=None):
    ap = argparse.ArgumentParser(description="기분 서가 도서 서지 수집")
    ap.add_argument("--per-shelf", type=int, default=75, help="서가별 목표 권수 (기본 75)")
    ap.add_argument("--d4l-budget", type=int, default=450, help="이번 실행의 정보나루 호출 상한 (기본 450)")
    ap.add_argument("--check", action="store_true", help="키 3개가 동작하는지 책 1권으로 확인만 하고 끝냄")
    args = ap.parse_args(argv)

    load_env()
    names = ["NL_API_KEY", "DATA4LIBRARY_API_KEY", "KAKAO_REST_API_KEY"]
    keys = {k: os.environ.get(k, "") for k in names}
    missing = [k for k in names if not keys[k]]
    if missing:
        sys.exit(f"키가 없습니다: {', '.join(missing)}\n.env.example 을 .env 로 복사해 키를 넣어 주세요.")

    cli = Client(session=session, budget={"data4library": args.d4l_budget})
    if args.check:
        isbn = "9788937460449"  # 민음사 세계문학전집 (확인용)
        for name, fn, k in [("국립중앙도서관", nl_by_isbn, "NL_API_KEY"),
                            ("도서관 정보나루", d4l_keywords, "DATA4LIBRARY_API_KEY"),
                            ("카카오 책 검색", kakao_by_isbn, "KAKAO_REST_API_KEY")]:
            try:
                r = fn(cli, keys[k], isbn)
                print(f"OK    {name}: {str(r)[:80]}")
            except Exception as ex:
                print(f"FAIL  {name}: {ex}")
        return None
    log, drops, records = [], {}, []
    stopped = None
    try:
        cand = gather_candidates(cli, keys["DATA4LIBRARY_API_KEY"], log)
    except QuotaExceeded as ex:
        sys.exit(f"{ex} 호출 한도에 걸렸습니다. 내일 다시 실행하면 이어서 진행합니다.")
    log.append(f"후보 {len(cand)}권 (ISBN 기준 중복 제거 후)")
    if not cand:
        fails = [l for l in log if l.startswith("FAIL")]
        sys.exit("정보나루 검색 결과가 없습니다. 키를 확인해 주세요.\n" + "\n".join(fails[:3]))

    tried, got = set(), {s["id"]: 0 for s in SHELVES}

    def fill(sh, pool):
        nonlocal stopped
        for c in pool:
            if got[sh["id"]] >= args.per_shelf:
                return
            if c["isbn13"] in tried:
                continue
            tried.add(c["isbn13"])
            c["shelf_id"] = sh["id"]
            why = prefilter(c)
            if not why:
                try:
                    rec = build_record(cli, keys, c, log)
                except QuotaExceeded as ex:
                    stopped = str(ex); tried.discard(c["isbn13"]); return
                except Exception as ex:
                    rec = f"API 오류 ({type(ex).__name__})"
                    log.append(f"FAIL  {c['isbn13']}: {ex}")
                why = rec if isinstance(rec, str) else None
            if why:
                drops[why] = drops.get(why, 0) + 1
                continue
            records.append(rec); got[sh["id"]] += 1

    order = lambda sid: (lambda c: (-c["hits"][sid], -c["loan_count"]))
    # 1차: 가장 많이 걸린 서가의 후보로 채움
    for sh in SHELVES:
        if not stopped:
            fill(sh, sorted((c for c in cand.values() if c["shelf_id"] == sh["id"]), key=order(sh["id"])))
    # 2차: 부족한 서가는 다른 서가에도 걸렸지만 아직 안 쓴 후보로 보충
    for sh in SHELVES:
        if not stopped and got[sh["id"]] < args.per_shelf:
            fill(sh, sorted((c for c in cand.values() if sh["id"] in c["hits"]), key=order(sh["id"])))
    # 3차: 그래도 부족하면 그 서가 키워드의 다음 페이지(대출순 51~100위)까지 넓혀서 보충
    for page in (2, 3):
        short = [sh for sh in SHELVES if got[sh["id"]] < args.per_shelf]
        if stopped or not short:
            break
        log.append(f"보충  {', '.join(sh['name'] for sh in short)} 서가: 키워드 {page}페이지 검색")
        try:
            gather_candidates(cli, keys["DATA4LIBRARY_API_KEY"], log, shelves=short, page=page, cand=cand)
        except QuotaExceeded as ex:
            stopped = str(ex); break
        for sh in short:
            if not stopped:
                fill(sh, sorted((c for c in cand.values() if sh["id"] in c["hits"]), key=order(sh["id"])))
    for sh in SHELVES:
        log.append(f"서가  {sh['name']}: {got[sh['id']]}/{args.per_shelf}권")

    s = write_outputs(records, drops, log, cli, args.per_shelf)
    print("\n".join(l for l in log if l.startswith(("후보", "보충", "서가"))))
    print(f"\n총 {s['total']}권 → {PROC/'books.jsonl'}, {PROC/'books.csv'}")
    print(f"제외: {dict(sorted(drops.items(), key=lambda x: -x[1]))}")
    print(f"이번 실행 API 호출: {cli.calls}")
    nfail = sum(l.startswith("FAIL") for l in log)
    if nfail:
        print(f"※ API 실패 {nfail}건: {PROC/'collect_log.txt'} 에서 FAIL 줄을 확인하세요.")
    if stopped:
        print(f"\n※ {stopped} 호출 한도에 걸려 중간에 멈췄습니다. 내일 같은 명령을 다시 실행하면 이어집니다.")
    for name, n in s["by_shelf"].items():
        if n < args.per_shelf and not stopped:
            print(f"※ '{name}' 서가가 {n}권으로 부족합니다. SHELVES 의 seeds 키워드를 늘려 다시 실행하세요.")
    return s


if __name__ == "__main__":
    main()

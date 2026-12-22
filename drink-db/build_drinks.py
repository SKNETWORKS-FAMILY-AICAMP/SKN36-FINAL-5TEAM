# -*- coding: utf-8 -*-
"""고요서가 숲길 음료 DB 빌더 (WBS 2.4, RF-3.1·RF-3.2)

원천: 이 파일의 DRINKS 목록 하나.
산출: drinks.json (파일 기반 시연용), drinks.csv (검토·엑셀용), schema.sql (PostgreSQL 테이블 + 시드)
실행: python build_drinks.py  → 같은 폴더에 세 파일을 만들고 규칙 검사를 돌린다.

메뉴 구성은 3D 시안(moodboard3d/index.html)의 SEAS[season].drinks · SWEET · DRINK · VES · tops 와 같다.
서가 번호는 DB설계서 shelves 표와 같다: 1 맑은 생각 / 2 잠 못 드는 밤 / 3 지친 마음 / 4 느린 걸음.
"""
import csv, json, os, struct, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DATA_VERSION = "drinks-20261215"

SEASONS = ["봄", "여름", "가을", "겨울"]
SHELVES = {1: "맑은 생각", 2: "잠 못 드는 밤", 3: "지친 마음", 4: "느린 걸음"}
# DB설계서 emotion_shelf_map (2026-12-16 확정): 분노·당황·불안→1 (1.0), 상처·슬픔→3, 기쁨→4.
# 2 잠 못 드는 밤은 1순위 감정이 없고 불안 0.5 보조 + 잠·새벽·불면 키워드로 간다.
SHELF_MOODS = {1: ["분노", "당황", "불안"], 2: ["불안"], 3: ["상처", "슬픔"], 4: ["기쁨"]}
EMOTIONS = ["기쁨", "당황", "분노", "불안", "상처", "슬픔"]  # label_map.json 대분류 순서

# 잔: cups.glb 노드 이름. cup_bingsu 는 시안에서 코드로 만든 유리 볼이며 cups.glb 에는 아직 없다.
CUPS = {
    "cup_mug":    {"ko": "머그잔",   "in_glb": True},
    "cup_tea":    {"ko": "유리 찻잔",           "in_glb": True},
    "cup_bowl":   {"ko": "옹기 사발",           "in_glb": True},
    "cup_ice":    {"ko": "아이스 유리잔(얼음·빨대)", "in_glb": True},
    "cup_bingsu": {"ko": "빙수 유리 볼(숟가락)", "in_glb": False},
}

# 열 순서 = CSV·SQL 열 순서
COLS = ["drink_id", "name", "season", "menu_role", "shelf_id", "is_sweet_pick", "temp",
        "cup_model", "topping", "topping_ko", "liquid_color", "caffeine", "night_alt_id",
        "sweetness", "ingredients", "mood_tags", "keywords", "description", "sort_order",
        "is_active", "data_version"]


def d(drink_id, name, season, shelf, temp, cup, topping, topping_ko, color, caffeine,
      sweetness, ingredients, description, sweet=False, role="pairing", night_alt=None,
      keywords=(), moods=None):
    if moods is None:
        moods = list(SHELF_MOODS.get(shelf, []))
        if sweet and "기쁨" not in moods:
            moods.append("기쁨")
    return dict(drink_id=drink_id, name=name, season=season, menu_role=role, shelf_id=shelf,
                is_sweet_pick=sweet, temp=temp, cup_model=cup, topping=topping,
                topping_ko=topping_ko, liquid_color=color, caffeine=caffeine,
                night_alt_id=night_alt, sweetness=sweetness, ingredients=list(ingredients),
                mood_tags=moods, keywords=list(keywords), description=description,
                is_active=True, data_version=DATA_VERSION)


DRINKS = [
    # ── 봄 ─────────────────────────────────────────────
    d("spring_cherry_milk_tea", "벚꽃 밀크티", "봄", 1, "hot", "cup_mug",
      "cherry_petals", "분홍 우유 거품 위 벚꽃잎 다섯 장", "#F3C6CF", True, 3,
      ["홍차", "우유", "벚꽃 시럽"],
      "연분홍 거품에 벚꽃잎을 띄웠어요. 엉킨 생각이 봄바람에 조금씩 풀리길 바라요.",
      sweet=True, night_alt="spring_chamomile_honey_latte", keywords=["달콤", "달달", "설렘", "벚꽃"]),
    d("spring_chamomile_honey_latte", "캐모마일 꿀 라테", "봄", 2, "hot", "cup_mug",
      "honey_swirl", "우유 거품 위 꿀 두 바퀴", "#F1D79A", False, 2,
      ["캐모마일", "우유", "꿀"],
      "캐모마일에 꿀을 한 숟갈 풀었어요. 잠들기 전 마음을 느슨하게 해 줘요.",
      keywords=["잠", "새벽", "불면"]),
    d("spring_mugwort_latte", "쑥 라테", "봄", 3, "hot", "cup_mug",
      "mugwort_dust", "연둣빛 거품 가운데 쑥 가루", "#A9C08A", False, 2,
      ["쑥 가루", "우유"],
      "봄 들판의 쑥을 곱게 갈아 넣었어요. 지친 하루 끝에 천천히 드세요.",
      keywords=["지침", "피곤"]),
    d("spring_forest_green_tea", "숲 향 녹차", "봄", 4, "hot", "cup_tea",
      "tea_leaf", "찻물에 띄운 찻잎 한 장", "#B8C97A", True, 1,
      ["햇녹차"],
      "햇잎을 우린 맑은 녹차예요. 좋은 기분을 숲 냄새와 함께 오래 머금어요.",
      night_alt="spring_mugwort_latte", keywords=["산책", "기쁨"]),
    # ── 여름 ────────────────────────────────────────────
    d("summer_green_tangerine_ade", "청귤 에이드", "여름", 1, "iced", "cup_ice",
      "tangerine_slice_bubbles", "잔 가장자리 청귤 슬라이스와 탄산 기포", "#C9DE6A", False, 2,
      ["청귤청", "탄산수", "얼음"],
      "새콤한 청귤에 탄산을 더했어요. 머릿속이 한결 맑아질 거예요.",
      keywords=["상쾌", "답답"]),
    d("summer_cold_brew_chamomile", "냉침 캐모마일", "여름", 2, "iced", "cup_ice",
      "chamomile_flower", "얼음 위 캐모마일 꽃 한 송이", "#F0D98A", False, 1,
      ["캐모마일", "얼음"],
      "밤새 찬물에 우린 캐모마일이에요. 더운 밤에도 잠이 가까워지게요.",
      keywords=["잠", "열대야"]),
    d("summer_cold_brew_barley", "보리 냉침차", "여름", 3, "iced", "cup_ice",
      "basic_ice", "토핑 없이 얼음과 빨대만", "#C99A5E", False, 1,
      ["볶은 보리", "얼음"],
      "구수한 보리를 차게 우렸어요. 지친 몸에 물 한 잔처럼 편하게 스며요.",
      keywords=["지침", "갈증"]),
    d("summer_mint_iced_tea", "민트 아이스티", "여름", 4, "iced", "cup_ice",
      "mint_leaves", "얼음 위 민트 잎 세 장", "#A8DCC0", False, 1,
      ["페퍼민트", "레몬", "얼음"],
      "페퍼민트를 차게 우려 레몬을 살짝 짰어요. 가벼운 기분 그대로 시원하게요.",
      keywords=["시원", "기쁨"]),
    d("summer_patbingsu", "팥빙수", "여름", None, "iced", "cup_bingsu",
      "patbingsu_set", "통팥, 과일 칵테일, 인절미 떡, 연유, 체리 한 알", "#FFFAF2", False, 3,
      ["얼음", "통팥", "연유", "인절미", "과일 칵테일"],
      "곱게 간 얼음에 통팥과 과일, 인절미를 올렸어요. 달콤한 게 당기는 날엔 이거예요.",
      sweet=True, role="sweet", keywords=["달콤", "달달", "단 거", "단것", "빙수"],
      moods=["기쁨"]),
    # ── 가을 ────────────────────────────────────────────
    d("autumn_baked_apple_cinnamon_tea", "구운 사과 시나몬티", "가을", 1, "hot", "cup_tea",
      "apple_slice_cinnamon", "잔에 걸친 구운 사과 조각과 시나몬 스틱", "#D98B5A", False, 2,
      ["구운 사과", "시나몬", "과일차"],
      "구운 사과와 시나몬을 함께 우렸어요. 생각이 많은 날 향부터 천천히 맡아 보세요.",
      keywords=["생각", "정리"]),
    d("autumn_chamomile_honey_latte", "캐모마일 꿀 라테", "가을", 2, "hot", "cup_mug",
      "honey_swirl", "우유 거품 위 꿀 두 바퀴", "#F1D79A", False, 2,
      ["캐모마일", "우유", "꿀"],
      "캐모마일에 꿀을 한 숟갈 풀었어요. 긴 가을밤에 마음을 느슨하게 해 줘요.",
      keywords=["잠", "새벽", "불면"]),
    d("autumn_roasted_sweet_potato_latte", "군고구마 라테", "가을", 3, "hot", "cup_mug",
      "sweet_potato_crumble", "우유 거품 위 군고구마 조각", "#D9A46A", False, 3,
      ["군고구마", "우유"],
      "군고구마를 곱게 으깨 우유에 풀었어요. 속이 든든해지면 마음도 조금 덜 지쳐요.",
      sweet=True, keywords=["달콤", "달달", "지침", "고구마"]),
    d("autumn_yuja_black_tea", "유자 홍차", "가을", 4, "hot", "cup_tea",
      "yuja_slice", "잔에 꽂은 유자 슬라이스", "#D98A3A", True, 2,
      ["홍차", "유자청"],
      "홍차에 유자를 띄웠어요. 단풍길 걷는 기분을 한 모금 더 이어 가요.",
      night_alt="autumn_baked_apple_cinnamon_tea", keywords=["산책", "기쁨"]),
    # ── 겨울 ────────────────────────────────────────────
    d("winter_yuja_tea", "따뜻한 유자차", "겨울", 1, "hot", "cup_tea",
      "yuja_peel", "찻물에 뜬 유자 껍질채", "#F2B33D", False, 2,
      ["유자청", "뜨거운 물"],
      "유자청을 뜨겁게 풀었어요. 차가운 머리를 따뜻하게 녹여 줄 거예요.",
      keywords=["생각", "감기"]),
    d("winter_chamomile_honey_latte", "캐모마일 꿀 라테", "겨울", 2, "hot", "cup_mug",
      "honey_swirl", "우유 거품 위 꿀 두 바퀴", "#F1D79A", False, 2,
      ["캐모마일", "우유", "꿀"],
      "캐모마일에 꿀을 한 숟갈 풀었어요. 눈 오는 밤, 잠이 천천히 찾아오게요.",
      keywords=["잠", "새벽", "불면"]),
    d("winter_cinnamon_hot_chocolate", "시나몬 핫초코", "겨울", 3, "hot", "cup_mug",
      "whipped_marshmallow_cinnamon", "휘핑크림, 분홍 마시멜로 세 개, 시나몬 스틱", "#7A4A32", True, 3,
      ["코코아", "우유", "휘핑크림", "마시멜로", "시나몬"],
      "진한 코코아에 휘핑크림과 마시멜로를 얹었어요. 꽁꽁 언 마음이 녹을 만큼 달아요.",
      sweet=True, night_alt="winter_chamomile_honey_latte", keywords=["달콤", "달달", "초코", "지침"]),
    d("winter_ginger_jujube_tea", "생강 대추차", "겨울", 4, "hot", "cup_bowl",
      "jujube_pine_nuts", "대추 세 알과 잣 네 알", "#A8553A", False, 2,
      ["생강", "대추", "잣", "꿀"],
      "생강과 대추를 오래 달였어요. 옹기 사발 가득 손까지 따뜻해져요.",
      keywords=["추위", "기쁨"]),
    # ── 사계절: 주인장의 서가 전용 ──────────────────────
    d("owner_earl_grey", "얼그레이", "사계절", None, "hot", "cup_mug",
      "none", "토핑 없음 (머그잔만)", "#B5733C", True, 1,
      ["얼그레이 홍차"],
      "주인장의 소설 속 한 잔이에요. \"한 잔의 얼 그레이처럼\" 천천히 음미해 보세요.",
      role="owner", moods=[], keywords=["주인장", "얼그레이"]),
]
for i, x in enumerate(DRINKS, 1):
    x["sort_order"] = i


# ---------------------------------------------------------------- 검사
def glb_nodes(path):
    b = open(path, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    return {nd.get("name") for nd in json.loads(b[20:20 + n])["nodes"]}


def check(drinks):
    errs, warns = [], []
    ids = {x["drink_id"] for x in drinks}
    by = {x["drink_id"]: x for x in drinks}
    if len(ids) != len(drinks):
        errs.append("drink_id 중복")
    glb = os.path.join(HERE, "..", "blender-models", "glb", "cups.glb")
    nodes = glb_nodes(glb) if os.path.exists(glb) else None
    for s in SEASONS:
        rows = [x for x in drinks if x["season"] == s]
        if len(rows) < 4:
            errs.append(f"{s}: {len(rows)}종 (4종 이상 필요, RF-3.1)")
        for sh in SHELVES:
            n = sum(1 for x in rows if x["menu_role"] == "pairing" and x["shelf_id"] == sh)
            if n != 1:
                errs.append(f"{s}: {SHELVES[sh]} 서가 짝 음료 {n}개 (1개여야 함)")
        n = sum(1 for x in rows if x["is_sweet_pick"])
        if n != 1:
            errs.append(f"{s}: 달콤한 음료(is_sweet_pick) {n}개 (1개여야 함)")
        for x in rows:  # 밤 대체 음료: 같은 계절의 디카페인
            if x["caffeine"]:
                a = by.get(x["night_alt_id"])
                if not a or a["caffeine"] or a["season"] != s:
                    errs.append(f"{x['drink_id']}: 밤 대체 음료가 같은 계절 디카페인이 아님")
    for x in drinks:
        if x["cup_model"] not in CUPS:
            errs.append(f"{x['drink_id']}: 알 수 없는 잔 {x['cup_model']}")
        elif nodes is not None and CUPS[x["cup_model"]]["in_glb"] and x["cup_model"] not in nodes:
            errs.append(f"{x['drink_id']}: cups.glb 에 {x['cup_model']} 노드 없음")
        if not CUPS.get(x["cup_model"], {}).get("in_glb", True):
            warns.append(f"{x['drink_id']}: 잔 {x['cup_model']} 은 cups.glb 에 아직 없음 (시안 코드 모델 사용)")
        if (x["temp"] == "iced") != (x["cup_model"] in ("cup_ice", "cup_bingsu")):
            errs.append(f"{x['drink_id']}: 온도와 잔이 맞지 않음")
        if not x["topping"] or not x["topping_ko"]:
            errs.append(f"{x['drink_id']}: 토핑 속성 비어 있음 (RF-3.2)")
        bad = [m for m in x["mood_tags"] if m not in EMOTIONS]
        if bad:
            errs.append(f"{x['drink_id']}: 감정 라벨 아님 {bad}")
    for e in EMOTIONS:  # 감정 6종 모두 계절마다 갈 곳이 있는지
        for s in SEASONS:
            if not any(e in x["mood_tags"] for x in drinks if x["season"] == s):
                errs.append(f"{s}: 감정 {e} 에 맞는 음료 없음")
    return errs, warns


# ---------------------------------------------------------------- 산출
def menu_index(drinks):
    out = {}
    for s in SEASONS:
        rows = [x for x in drinks if x["season"] == s]
        out[s] = {
            "by_shelf": {str(x["shelf_id"]): x["drink_id"] for x in rows if x["menu_role"] == "pairing"},
            "sweet": next(x["drink_id"] for x in rows if x["is_sweet_pick"]),
            "all": [x["drink_id"] for x in rows],
        }
    out["owner"] = [x["drink_id"] for x in drinks if x["menu_role"] == "owner"]
    return out


def sql_lit(v):
    if v is None:
        return "NULL"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return str(v)
    if isinstance(v, list):
        return "ARRAY[" + ", ".join(sql_lit(i) for i in v) + "]::text[]" if v else "'{}'::text[]"
    return "'" + str(v).replace("'", "''") + "'"


SCHEMA = """-- 고요서가 숲길 · 음료 DB (WBS 2.4 / RF-3.1 음료 추천 · RF-3.2 음료 서빙 연출)
-- {ver} · build_drinks.py 로 생성. 손으로 고치지 말고 build_drinks.py 를 고친 뒤 다시 만든다.
-- 앞서 만들어 둘 것: shelves (DB저장소설계서 5.3). recommendations.drink_id 가 이 표를 FK 로 가리킨다.

CREATE TABLE IF NOT EXISTS drinks (
  drink_id      text PRIMARY KEY,                       -- 예: winter_yuja_tea (계절_이름)
  name          text NOT NULL,                          -- 화면·단비 응답에 쓰는 이름. 계절이 달라도 같은 음료면 같은 이름
  season        text NOT NULL CHECK (season IN ('봄','여름','가을','겨울','사계절')),
  menu_role     text NOT NULL CHECK (menu_role IN ('pairing','sweet','owner')),
                                                        -- pairing: 서가 짝 음료 / sweet: 달콤 전용 / owner: 주인장의 서가
  shelf_id      smallint REFERENCES shelves(shelf_id),  -- pairing 일 때 짝 서가 (1 맑은 생각 2 잠 못 드는 밤 3 지친 마음 4 느린 걸음)
  is_sweet_pick boolean NOT NULL DEFAULT false,         -- "달콤한 거" 요청 때 고르는 계절 음료 (계절마다 1개)
  temp          text NOT NULL CHECK (temp IN ('hot','iced')),  -- hot 이면 김 연출
  cup_model     text NOT NULL,                          -- 3D 잔 에셋 키 (cups.glb 노드: cup_mug, cup_tea, cup_bowl, cup_ice / 시안 전용 cup_bingsu)
  topping       text NOT NULL,                          -- 3D 토핑 에셋 키 (none = 토핑 없음)
  topping_ko    text NOT NULL,                          -- 토핑 설명 (책 카드·접근성 대체 텍스트)
  liquid_color  text NOT NULL CHECK (liquid_color ~ '^#[0-9A-F]{{6}}$'),  -- 잔 속 음료 색
  caffeine      boolean NOT NULL,                       -- 밤 시간대엔 디카페인 우선
  night_alt_id  text REFERENCES drinks(drink_id) DEFERRABLE INITIALLY DEFERRED,  -- 카페인 음료일 때 밤에 대신 낼 같은 계절 디카페인 음료
  sweetness     smallint NOT NULL CHECK (sweetness BETWEEN 1 AND 3),
  ingredients   text[] NOT NULL DEFAULT '{{}}',
  mood_tags     text[] NOT NULL DEFAULT '{{}}',          -- 감정 대분류(label_map.json 6종) 매칭용
  keywords      text[] NOT NULL DEFAULT '{{}}',          -- 규칙 경로(RF-1.9, RF-8.3) 키워드
  description   text NOT NULL,                          -- 단비의 한 줄 음료 소개 (책 카드)
  sort_order    smallint NOT NULL,
  is_active     boolean NOT NULL DEFAULT true,
  data_version  text NOT NULL,                          -- 예: drinks-20261215
  CHECK ((menu_role = 'pairing') = (shelf_id IS NOT NULL)),
  CHECK (NOT caffeine OR night_alt_id IS NOT NULL OR menu_role = 'owner'),
  CHECK (mood_tags <@ ARRAY['기쁨','당황','분노','불안','상처','슬픔']::text[])
);

-- 계절마다 서가 하나에 짝 음료 하나, 달콤 음료 하나
CREATE UNIQUE INDEX IF NOT EXISTS drinks_season_shelf_uq ON drinks (season, shelf_id) WHERE menu_role = 'pairing' AND is_active;
CREATE UNIQUE INDEX IF NOT EXISTS drinks_season_sweet_uq ON drinks (season) WHERE is_sweet_pick AND is_active;
CREATE INDEX IF NOT EXISTS drinks_mood_gin ON drinks USING gin (mood_tags);

-- 시드 ({n}종: 봄 {c봄} · 여름 {c여름} · 가을 {c가을} · 겨울 {c겨울} · 사계절 {c사계절})
-- night_alt_id 가 같은 표를 가리키므로(FK DEFERRABLE) 한 트랜잭션으로 넣는다.
BEGIN;
{inserts}
COMMIT;

-- 음료 고르기 (음료 페어링 에이전트의 규칙 경로와 같은 순서)
--   1) 달콤 요청이면 그 계절 is_sweet_pick
--   2) 아니면 감정 → emotion_shelf_map 가중치 최고 서가 → 그 계절 짝 음료
--   3) 밤이고 카페인이면 night_alt_id 로 바꿈
-- 예) 겨울 밤, 감정 '슬픔':
-- SELECT COALESCE(CASE WHEN :time_of_day = 'night' AND d.caffeine THEN n.drink_id END, d.drink_id) AS drink_id
--   FROM drinks d
--   LEFT JOIN drinks n ON n.drink_id = d.night_alt_id
--  WHERE d.season = :season AND d.is_active AND d.menu_role = 'pairing'
--    AND d.shelf_id = (SELECT shelf_id FROM emotion_shelf_map WHERE label = :label ORDER BY weight DESC LIMIT 1);
"""


def write_all(drinks):
    meta = {
        "data_version": DATA_VERSION,
        "source": "build_drinks.py (3D 시안 moodboard3d/index.html 계절 메뉴 기준)",
        "requirements": ["RF-3.1 음료 추천 (계절별 4종 이상)", "RF-3.2 음료 서빙 연출 (잔·토핑 구분)", "WBS 2.4"],
        "shelves": {str(k): v for k, v in SHELVES.items()},
        "shelf_moods": {str(k): v for k, v in SHELF_MOODS.items()},
        "cups": CUPS,
        "pick_rule": [
            "달콤 요청(달콤·달달·단 거·빙수 등)이면 menu.<계절>.sweet",
            "아니면 감정 → shelf_moods 로 서가 → menu.<계절>.by_shelf[서가]",
            "밤이고 caffeine 이면 night_alt_id",
            "AI 오류·한도 초과 때도 같은 규칙으로 고른다 (RF-1.9, RF-8.3)",
        ],
        "menu": menu_index(drinks),
        "drinks": drinks,
    }
    with open(os.path.join(HERE, "drinks.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with open(os.path.join(HERE, "drinks.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(COLS)
        for x in drinks:
            w.writerow(["|".join(x[c]) if isinstance(x[c], list) else
                        ("" if x[c] is None else (str(x[c]).lower() if isinstance(x[c], bool) else x[c]))
                        for c in COLS])
    ins = []
    for x in drinks:
        ins.append("INSERT INTO drinks (" + ", ".join(COLS) + ") VALUES (" +
                   ", ".join(sql_lit(x[c]) for c in COLS) + ")\n  ON CONFLICT (drink_id) DO UPDATE SET " +
                   ", ".join(f"{c} = EXCLUDED.{c}" for c in COLS[1:]) + ";")
    cnt = {s: sum(1 for x in drinks if x["season"] == s) for s in SEASONS + ["사계절"]}
    with open(os.path.join(HERE, "schema.sql"), "w", encoding="utf-8") as f:
        f.write(SCHEMA.format(ver=DATA_VERSION, n=len(drinks), inserts="\n".join(ins),
                              **{"c" + k: v for k, v in cnt.items()}))


if __name__ == "__main__":
    errs, warns = check(DRINKS)
    for w_ in warns:
        print("주의:", w_)
    if errs:
        print("\n".join("오류: " + e for e in errs))
        sys.exit(1)
    write_all(DRINKS)
    cnt = {s: sum(1 for x in DRINKS if x["season"] == s) for s in SEASONS + ["사계절"]}
    print("ok", len(DRINKS), "종", cnt)

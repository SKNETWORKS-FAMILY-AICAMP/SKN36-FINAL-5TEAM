"""④ 음료 페어링: drink-db/README.md의 고르는 규칙 그대로."""
import json
import time
from functools import lru_cache

from django.conf import settings

from .. import rules
from ..state import State, trace

BASIC_DRINK = {"drink_id": "winter_chamomile_honey_latte", "name": "캐모마일 꿀 라테", "cup_model": "cup_mug",
               "topping_ko": "우유 거품 위 꿀 두 바퀴", "description": ""}


@lru_cache(maxsize=1)
def _db():
    with open(settings.GOYO_DATA_DIR / "drink-db" / "drinks.json", encoding="utf-8") as f:
        d = json.load(f)
    return d["menu"], {x["drink_id"]: x for x in d["drinks"]}


def pick(text, shelf, season, night, weather, crisis=0):
    menu, drinks = _db()
    if shelf == rules.OWNER:
        return drinks["owner_earl_grey"]
    sweet = not crisis and bool(rules.SWEET.search(text))
    drink = drinks[menu[season]["sweet"] if sweet else menu[season]["by_shelf"][str(shelf)]]
    if weather in ("rain", "snow") and drink["temp"] != "hot" and not sweet:
        drink = drinks["spring_chamomile_honey_latte"]  # 여름 메뉴는 모두 얼음 음료라 따뜻한 것으로 바꾼다
    if night and drink["caffeine"] and drink["night_alt_id"]:
        drink = drinks[drink["night_alt_id"]]
    return drink


def run(s: State):
    """계절과 서가에 맞는 음료를 고른다. 실패하면 카페인 없는 기본 음료를 낸다."""
    t = time.perf_counter()
    try:
        return {"drink": pick(s["text"], s["feel"]["shelf"], s["season"], s["night"], s["weather"], s["crisis"]),
                "trace": trace("drink", t)}
    except Exception as e:
        return {"drink": BASIC_DRINK, "trace": trace("drink", t, "error", error=type(e).__name__)}

"""비용 한도 (RF-1.7, RF-1.9, RF-1.10). 횟수와 비용만 DB에 적으므로 서버를 껐다 켜도 이어진다.

- 한 사람 하루 10회: take_talk
- 모두 합쳐 하루 2,000회, 한 달 3만 원: start_llm_call
접속 주소와 브라우저 번호는 그대로 저장하지 않는다. 한도 값은 .env에서 바꾼다.
"""
import hashlib
import hmac
import logging
import secrets
from datetime import timedelta

from django.conf import settings
from django.db import DatabaseError, transaction
from django.db.models import F, Sum
from django.utils import timezone

from danbi.llm import CapReached

from .models import DailySecret, LlmDaily, UsageDaily

log = logging.getLogger("danbi")


def _today_secret():
    today = timezone.localdate()
    row, created = DailySecret.objects.get_or_create(date=today, defaults={"secret": secrets.token_hex(32)})
    if created:
        DailySecret.objects.filter(date__lt=today).delete()
        UsageDaily.objects.filter(date__lt=today - timedelta(days=7)).delete()
    return row.secret


def take_talk(ip, visitor_id):
    """한 번 쓰고 오늘 남은 횟수를 돌려준다. 이미 다 썼으면 None."""
    key = hmac.new(_today_secret().encode(), f"{ip}|{visitor_id}".encode(), hashlib.sha256).hexdigest()
    today, limit = timezone.localdate(), settings.DAILY_TALKS_PER_GUEST
    with transaction.atomic():
        UsageDaily.objects.get_or_create(date=today, subject=key)
        row = UsageDaily.objects.filter(date=today, subject=key)
        if not row.filter(count__lt=limit).update(count=F("count") + 1):
            return None
        return limit - row.get().count


def is_demo(key):
    """시연 모드 열쇠가 맞는지 (RF-9.1). .env에 12자 이상으로 정해 두지 않으면 시연 모드는 없다."""
    want = settings.DEMO_KEY
    return len(want) >= 12 and hmac.compare_digest(want.encode(), key.encode())


def start_llm_call(demo=False):
    """Claude를 부르기 직전에 부른다. 한도에 닿았으면 CapReached.

    먼저 넉넉한 금액(LLM_RESERVE_KRW)을 잡아 두고, 답이 오면 돌려준 함수 settle(실제 비용)로 고쳐 적는다.
    답이 늦어 실제 비용을 모르면 잡아 둔 금액이 그대로 남아, 기록이 실제보다 적어지지 않는다.
    시연 모드는 하루 한도만 풀고 월 한도는 지킨다.
    """
    reserve = round(settings.LLM_RESERVE_KRW * 1000)
    today = timezone.localdate()
    try:
        LlmDaily.objects.get_or_create(date=today)
        before = LlmDaily.objects.filter(date__gte=today.replace(day=1), date__lt=today).aggregate(s=Sum("cost_milliwon"))["s"] or 0
        room = settings.MONTHLY_LLM_BUDGET_KRW * 1000 - before - reserve
        row = LlmDaily.objects.filter(date=today)
        # 확인과 더하기를 한 문장으로 해서, 동시에 여러 명이 와도 한도를 넘지 않는다
        ok = row.filter(cost_milliwon__lte=room)
        if not demo:
            ok = ok.filter(calls__lt=settings.DAILY_LLM_CALLS)
        if not ok.update(calls=F("calls") + 1, cost_milliwon=F("cost_milliwon") + reserve):
            raise CapReached("monthly_cap" if row.get().cost_milliwon > room else "daily_cap")
    except DatabaseError as e:
        log.error("한도를 확인하지 못해 Claude를 부르지 않음: %s", type(e).__name__)
        raise CapReached("limit_error") from None

    def settle(cost_krw):
        try:
            row.update(cost_milliwon=F("cost_milliwon") + round(cost_krw * 1000) - reserve)
        except DatabaseError as e:
            log.error("실제 비용을 적지 못함 (잡아 둔 금액이 남음): %s", type(e).__name__)

    return settle


def usage():
    """오늘과 이번 달 사용량."""
    today = timezone.localdate()
    day = LlmDaily.objects.filter(date=today).first()
    month = LlmDaily.objects.filter(date__gte=today.replace(day=1), date__lte=today).aggregate(c=Sum("calls"), s=Sum("cost_milliwon"))
    return {"today_calls": day.calls if day else 0, "today_krw": day.cost_milliwon / 1000 if day else 0,
            "month_calls": month["c"] or 0, "month_krw": (month["s"] or 0) / 1000}

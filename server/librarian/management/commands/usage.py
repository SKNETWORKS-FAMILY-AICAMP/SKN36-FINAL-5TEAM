"""오늘과 이번 달 AI 사용량을 본다 (무료): python manage.py usage"""
from django.conf import settings
from django.core.management.base import BaseCommand

from librarian import limits


class Command(BaseCommand):
    help = "오늘과 이번 달 AI 호출 수와 비용을 보여 줍니다."

    def handle(self, *args, **options):
        u = limits.usage()
        self.stdout.write(f"오늘: {u['today_calls']:,}회 / {settings.DAILY_LLM_CALLS:,}회, {u['today_krw']:,.1f}원")
        self.stdout.write(f"이번 달: {u['month_calls']:,}회, {u['month_krw']:,.1f}원 / {settings.MONTHLY_LLM_BUDGET_KRW:,}원")

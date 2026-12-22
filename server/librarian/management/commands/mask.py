"""손님 글이 Claude로 가기 전에 어떻게 바뀌는지 보여 준다. Claude를 부르지 않고 아무것도 저장하지 않는다."""
from django.core.management.base import BaseCommand

from danbi import privacy


class Command(BaseCommand):
    help = '예: python server/manage.py mask "제 번호는 010-1234-5678이에요"'

    def add_arguments(self, parser):
        parser.add_argument("text", nargs="+")

    def handle(self, *args, text, **options):
        masked, count = privacy.mask_private(" ".join(text))
        self.stdout.write(f"Claude로 가는 글: {masked}\n가린 곳: {count}곳")

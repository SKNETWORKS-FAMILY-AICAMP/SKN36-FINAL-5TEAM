"""Claude 연결을 짧은 호출 한 번으로 확인한다: python manage.py check_claude

키 값은 절대 출력하지 않는다.
"""
import anthropic
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from danbi import llm
from librarian import limits


class Command(BaseCommand):
    help = "Claude API 연결을 한 번 확인합니다."

    def handle(self, *args, **options):
        if not settings.ANTHROPIC_API_KEY:
            raise CommandError(".env의 ANTHROPIC_API_KEY가 비어 있어요.")
        client = anthropic.Anthropic(
            api_key=settings.ANTHROPIC_API_KEY, timeout=30, max_retries=0
        )
        try:
            settle = limits.start_llm_call()
        except llm.CapReached as e:
            raise CommandError(f"비용 한도에 닿아 부르지 않았어요 ({e}).") from None
        try:
            response = client.messages.create(
                model=settings.LLM_MODEL,
                max_tokens=500,
                output_config={"effort": "low"},
                messages=[{"role": "user", "content": "한국어로 짧게 인사해 주세요."}],
            )
        except anthropic.AuthenticationError:
            raise CommandError("키가 맞지 않아요. 앞뒤가 잘리지 않았는지 확인해 주세요.") from None
        except anthropic.APIStatusError as e:
            raise CommandError(f"API 오류 {e.status_code}: {e.message}") from None
        except anthropic.APIConnectionError:
            raise CommandError("인터넷 연결 문제로 닿지 못했어요.") from None

        settle(llm.cost_krw(response.usage))
        text = "".join(b.text for b in response.content if b.type == "text")
        self.stdout.write(f"연결 성공 ({response.model}, {response.stop_reason})")
        self.stdout.write(f"답: {text}")
        self.stdout.write(
            f"토큰: 입력 {response.usage.input_tokens}, 출력 {response.usage.output_tokens}"
        )

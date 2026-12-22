"""고요서가 숲길 API 서버 설정.

비밀 값(API 키 등)은 여기에 쓰지 않고 goyo-data/.env 에서 읽는다.
"""
import os
import sys
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured
from django.core.management.utils import get_random_secret_key
from dotenv import load_dotenv


def _int(name, default):
    return int(os.getenv(name, "").strip() or default)


BASE_DIR = Path(__file__).resolve().parent.parent
# utf-8-sig: 메모장이 파일 앞에 붙이는 표시(BOM)가 있어도 읽을 수 있다.
GOYO_DATA_DIR = BASE_DIR.parent
DEMO_DIR = GOYO_DATA_DIR / "demo"  # 3D 숲길 화면
load_dotenv(GOYO_DATA_DIR / ".env", encoding="utf-8-sig")
sys.path.append(str(GOYO_DATA_DIR))  # 읽는 서가 검색 모듈(rag/)을 불러 쓰기 위해

# 노트북에서는 개발 모드. 배포할 때는 DJANGO_DEBUG=0 으로 둔다.
DEBUG = os.getenv("DJANGO_DEBUG", "1") == "1"
SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", "")
if not SECRET_KEY:
    if not DEBUG:
        raise ImproperlyConfigured("배포할 때는 DJANGO_SECRET_KEY가 필요합니다.")
    SECRET_KEY = get_random_secret_key()
ALLOWED_HOSTS = [h for h in os.getenv("DJANGO_ALLOWED_HOSTS", "").split(",") if h]

# 회원제가 없어 로그인·관리자 앱을 두지 않는다. DB에는 하루 대화 횟수만 세고 대화 원문은 저장하지 않는다.
INSTALLED_APPS = ["librarian"]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.common.CommonMiddleware",
]
ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
DATABASES = {
    "default": {"ENGINE": "django.db.backends.sqlite3", "NAME": os.getenv("GOYO_DB") or BASE_DIR / "data" / "goyo.sqlite3",
                # 여러 손님이 한꺼번에 와도 횟수를 차례대로 적게 한다
                "OPTIONS": {"transaction_mode": "IMMEDIATE", "timeout": 5}}
}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

LANGUAGE_CODE = "ko-kr"
TIME_ZONE = "Asia/Seoul"
USE_TZ = True

# ---- 단비(사서) ----
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "").strip()
LLM_MODEL = os.getenv("LLM_MODEL", "claude-haiku-5-5")
LLM_EFFORT = "low"
LLM_MAX_TOKENS = 500            # 생각 과정 포함 출력 상한 (RF-1.11)
LLM_TIMEOUT_SECONDS = 10        # 넘으면 미리 쓴 대사로 답한다 (NFR-3.3)
LLM_PRICE_INPUT, LLM_PRICE_OUTPUT = 0.10, 0.50  # 100만 토큰당 달러 (Haiku 5.5, 2026-12)
KRW_PER_USD = 1400
PICK_TIMEOUT_SECONDS = 8        # 책·구절 고르기 (NFR-1.2)

MESSAGE_MAX_CHARS = 100         # 손님 입력 (RF-1.6)
SAY_MAX_CHARS = 150             # 단비 답변 (RF-1.11)
RULE_MAX_CHARS = 10             # 이보다 짧고 분명한 말은 LLM 없이 답한다 (RF-8.1)
EMOTION_MIN_CONFIDENCE = 0.45   # RF-1.2

# 비용 한도. .env에 같은 이름으로 적으면 바뀐다 (서버를 다시 켜야 적용).
DAILY_TALKS_PER_GUEST = _int("DAILY_TALKS_PER_GUEST", 10)       # 한 사람 하루 대화 수 (RF-1.7)
DAILY_LLM_CALLS = _int("DAILY_LLM_CALLS", 2000)                 # 모두 합쳐 하루 AI 호출 수 (RF-1.10)
MONTHLY_LLM_BUDGET_KRW = _int("MONTHLY_LLM_BUDGET_KRW", 30000)  # 한 달 AI 비용, 원 (RF-1.9)
LLM_RESERVE_KRW = 1.0           # 한 번 부를 때 먼저 잡아 두는 금액. 출력 상한까지 다 써도 약 0.6원
DEMO_KEY = os.getenv("DEMO_KEY", "").strip()  # 시연 모드 열쇠 (RF-9.1). 비어 있으면 시연 모드 없음

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "loggers": {"danbi": {"handlers": ["console"], "level": "INFO"}},
}

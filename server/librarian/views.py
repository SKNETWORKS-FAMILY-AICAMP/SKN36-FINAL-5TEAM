"""단비(사서) API.

GET  /api/librarian    서버가 켜져 있는지 확인
POST /api/librarian    손님 말에 답하기
     {"message": "..."} 또는 {"chip": "think|sleep|tired|owner"}
     더 보낼 수 있는 값: visitor_id, season(봄·여름·가을·겨울), night(true/false), weather(clear·rain·snow),
                       visit(지난 응답의 visit 값 그대로)

시연 모드: 머리글 X-Demo-Key에 .env의 DEMO_KEY를 보내면 하루 한도를 세지 않는다 (월 한도는 지킨다).

손님이 쓴 글은 저장하거나 로그로 남기지 않는다.
"""
import json

from django.conf import settings
from django.http import Http404, HttpResponse, JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods, require_safe
from django.views.static import serve

from danbi import lines, llm, orchestrator, rules
from danbi.agents import emotion, guardrail

from . import limits


def _json(data, status=200):
    # 한글이 유니코드 기호로 바뀌지 않고 그대로 보이게 한다.
    return JsonResponse(data, status=status, json_dumps_params={"ensure_ascii": False})


def _error(message, status=400):
    return _json({"error": message}, status)


def _ids(value):
    if not isinstance(value, list):
        return []
    return [v for v in value if isinstance(v, str) and len(v) <= 120][:100]


def _guest_cap():
    raise llm.CapReached("guest_cap")


@require_safe
def page(request):
    """3D 숲길 화면. 서버가 열어 줄 때만 대화창이 이 서버를 부르게 주소를 넣는다 (파일이나 claude.ai에서 열면 규칙 응답)."""
    file = settings.DEMO_DIR / "index.html"
    if not file.exists():
        raise Http404
    html = file.read_text(encoding="utf-8")
    return HttpResponse(html.replace("<head>", '<head><script>window.GOYO_API="/api/librarian"</script>', 1), headers={"Cache-Control": "no-cache"})


@require_safe
def page_file(request, path):
    """화면이 쓰는 모양(css), 동작(js), 그림, 3D 모델. 정해 둔 폴더 밖의 파일은 내보내지 않는다."""
    if path.split("/")[0] not in ("css", "js", "mini", "models", "sounds"):
        raise Http404
    response = serve(request, path, document_root=settings.DEMO_DIR)
    response["Cache-Control"] = "no-cache"  # 파일을 고치면 새로고침만으로 바뀌게, 쓰기 전에 바뀌었는지 묻는다
    return response


@csrf_exempt  # 로그인 쿠키를 쓰지 않는 API라 CSRF 토큰이 필요 없다.
@require_http_methods(["GET", "POST"])
def librarian(request):
    if request.method == "GET":
        return _json({"status": "ok", "message": "단비가 기다리고 있어요."})

    # 다른 사이트가 손님 브라우저를 시켜 몰래 부르지 못하게, 브라우저가 미리 허락을 묻는 형식만 받는다
    if request.content_type != "application/json":
        return _error("JSON 형식으로 보내 주세요.", 415)
    try:
        data = json.loads(request.body)
    except ValueError:
        return _error("JSON 형식으로 보내 주세요.")
    if not isinstance(data, dict):
        return _error("JSON 형식으로 보내 주세요.")

    chip, message = data.get("chip"), data.get("message")
    if chip is not None:
        if not isinstance(chip, str) or chip not in rules.CHIPS:
            return _error("없는 칩이에요.")
        message = ""
    else:
        if not isinstance(message, str) or not message.strip():
            return _error("message를 적어 주세요.")
        message = " ".join(message.split())
        if len(message) > settings.MESSAGE_MAX_CHARS:
            return _error(f"{settings.MESSAGE_MAX_CHARS}자까지 쓸 수 있어요.")

    demo = limits.is_demo(request.headers.get("X-Demo-Key", ""))
    counted = chip != "owner" and not demo
    remaining, start_llm = None, lambda: limits.start_llm_call(demo)
    if counted:  # 주인장의 책 소개는 횟수에 넣지 않는다 (3D 시안과 같음)
        visitor = data.get("visitor_id")
        remaining = limits.take_talk(request.META.get("REMOTE_ADDR", ""), visitor[:64] if isinstance(visitor, str) else "")
        if remaining is None:
            # 위기 신호가 있는 말은 횟수를 다 썼어도 미리 쓴 대사로 답한다 (AI는 부르지 않음)
            if not (message and guardrail.needs_care(message)):
                return _json({"say": lines.LIMIT_SAY, "route": "limit", "remaining": 0})
            start_llm = _guest_cap

    visit = data.get("visit") if isinstance(data.get("visit"), dict) else {}
    out = orchestrator.answer(
        text=message,
        chip=chip,
        season=data.get("season"),
        night=data["night"] if isinstance(data.get("night"), bool) else None,
        weather=data["weather"] if data.get("weather") in ("rain", "snow") else None,
        visit={
            "book_ids": _ids(visit.get("book_ids")), "quote_ids": _ids(visit.get("quote_ids")),
            "shelf": visit["shelf"] if type(visit.get("shelf")) is int else None,
            "label": visit["label"] if visit.get("label") in emotion.LABELS else None,
        },
        start_llm=start_llm,
    )
    out["remaining"] = remaining or 0 if counted else None
    return _json(out)

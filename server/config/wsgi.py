import os
import threading

from django.core.wsgi import get_wsgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
application = get_wsgi_application()


def _warm_up():
    """서버가 켜질 때 모델을 미리 올려 첫 손님이 기다리지 않게 한다."""
    import logging

    log = logging.getLogger("danbi")
    try:
        library.warm_up()
        log.info("단비 준비 완료")
    except Exception:
        log.exception("모델을 미리 올리지 못했어요. 규칙으로 답합니다.")


from danbi import library  # noqa: E402  Django 설정을 읽은 뒤에 불러온다

library.warming.set()  # 첫 요청이 준비보다 먼저 와도 알아차리게 한다
threading.Thread(target=_warm_up, daemon=True).start()

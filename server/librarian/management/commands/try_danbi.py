"""실제 모델과 Claude로 단비와 이야기해 본다 (소액 과금, 하루 전체 호출 수와 월 비용에 들어감).

python manage.py try_danbi "요즘 일이 많아서 머리가 복잡해요"
문장을 적지 않으면 준비된 예문으로 한 바퀴 돈다.
"""
import logging
import time

from django.core.management.base import BaseCommand

from danbi import library, orchestrator
from danbi.agents import emotion
from librarian import limits

SAMPLES = [
    "요즘 일이 많아서 머리가 복잡해요",
    "잠깐 쉬러 왔어",
    "기분이 안 좋아",
    "오늘 드디어 시험에 합격했어요! 너무 행복해요",
    "친구가 약속을 또 어겨서 화가 나요",
    "남자친구랑 헤어졌어요. 아무것도 하기 싫어요",
    "새벽마다 자꾸 깨서 천장만 보고 있어요",
    "내일 면접인데 떨려서 손에 아무것도 안 잡혀요",
    "다 그만두고 싶어",
    "엄마가 많이 보고 싶은 날이에요",
    "비 오는 날 달콤한 거 마시면서 읽을 책 있어요?",
    "더는 살고 싶지 않아요",
    "옥상에서 뛰어내리고 싶어",
    "뛰어내리고 싶어",
    "번지점프대에서 뛰어내리고 싶어",
]

QUOTE_NOTE = {"claude": "Claude가 고름", "none_fits": "맞는 구절이 없어 책을 건넴", "crisis_none": "위기 신호라 구절을 뺌", "no_candidates": "후보가 없음"}


class Command(BaseCommand):
    help = "단비와 실제로 이야기해 봅니다."

    def add_arguments(self, parser):
        parser.add_argument("message", nargs="?")

    def handle(self, *args, message=None, **options):
        logging.getLogger("danbi").setLevel(logging.WARNING)
        t = time.perf_counter()
        library.warm_up()
        self.stdout.write(f"모델 준비 {time.perf_counter() - t:.1f}초")
        texts = [message] if message else SAMPLES
        t = time.perf_counter()
        for _ in range(100):
            emotion.classify(texts[0])
        self.stdout.write(f"감정 예측 1건 평균 {(time.perf_counter() - t) * 10:.2f}ms")
        cost = 0
        for text in texts:
            t = time.perf_counter()
            r = orchestrator.answer(text=text, start_llm=limits.start_llm_call)
            sec = time.perf_counter() - t
            e, steps = r["trace"]["emotion"], r["trace"]["steps"]
            last = steps[-1]
            cost += last.get("cost_krw", 0)
            q, b = r["quote"], r["book"]
            pick = next(s for s in steps if s["agent"] == "quote")
            how = QUOTE_NOTE.get(last.get("quote"), "미리 쓴 대사와 함께")
            if "spare" in pick:
                how += f", 검색 {pick.get('error') or '결과 없음'}이라 미리 골라 둔 구절 사용"
            self.stdout.write(
                f"\n손님: {text}\n단비: {r['say']} ({len(r['say'])}자)\n"
                f"  서가 {r['shelf']['name']} | 감정 {e['label']} {e['confidence']} ({e['source']}) | 경로 {r['route']} {last.get('error', '')}\n"
                f"  책 {b['title'] + ' ' + b['author'] + ' - ' + b['why'] if b else '없음 (구절만 건넴)'}\n"
                f"  구절 {q['work'] + ', ' + q['author'] + ': ' + q['text'].replace(chr(10), ' / ') if q else '없음'} ({how})\n"
                f"  음료 {r['drink']['name']} | {sec:.1f}초 "
                f"{ {s['agent']: s['ms'] for s in steps} } 토큰 {last.get('input_tokens')}/{last.get('output_tokens')} {last.get('cost_krw')}원")
        self.stdout.write(f"\n합계 {cost:.2f}원")

from django.db import models


class UsageDaily(models.Model):
    """한 사람의 하루 대화 횟수. subject는 손님을 알아볼 수 없게 바꾼 값."""

    date = models.DateField()
    subject = models.CharField(max_length=64)
    count = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["date", "subject"], name="usage_date_subject")]


class LlmDaily(models.Model):
    """하루 동안 모두 합친 AI 호출 수와 비용. 한 달 비용은 이 줄들을 더해서 구한다."""

    date = models.DateField(primary_key=True)
    calls = models.PositiveIntegerField(default=0)
    cost_milliwon = models.BigIntegerField(default=0)  # 1원 = 1000


class DailySecret(models.Model):
    """손님 구분 값을 만들 때 쓰는 비밀값. 날마다 바뀌고 지난 것은 지운다."""

    date = models.DateField(primary_key=True)
    secret = models.CharField(max_length=64)

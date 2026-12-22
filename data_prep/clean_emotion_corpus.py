# -*- coding: utf-8 -*-
"""
AI Hub '감성 대화 말뭉치'(018.감성대화) 정제 스크립트 — 고요서가숲길 감정 분류 모듈용

사용법 (goyo-data 폴더에서):
    python data_prep/clean_emotion_corpus.py
    python data_prep/clean_emotion_corpus.py --raw "018.감성대화" --out "018.감성대화/cleaned" --valid-ratio 0.1 --seed 42

- 원본(018.감성대화/Training_*, Validation_*)은 읽기만 하고 절대 수정하지 않습니다.
- 표준 라이브러리만 사용합니다 (추가 설치 불필요).
- 같은 옵션으로 다시 돌리면 같은 결과가 나옵니다 (seed 고정).

출력 (--out 폴더):
    train.jsonl / valid.jsonl / test.jsonl   정제된 대화 (1줄 = 1대화)
    train.csv   / valid.csv   / test.csv     같은 내용의 CSV (엑셀/pandas 확인용, UTF-8 BOM)
    label_map.json                           감정 코드 ↔ 대분류/소분류 ↔ 정수 id
    removed.jsonl                            제거된 대화와 제거 사유 (보고서 예시용)
    cleaning_report.json / cleaning_report.md  정제 전후 건수, 제거 기준, 라벨 분포

분할 기준:
    test  = AI Hub 공식 Validation 세트 (정제 후 그대로, 평가 전용)
    train / valid = AI Hub Training 세트를 소분류 코드별 층화 추출로 (1-valid_ratio) : valid_ratio 분할
"""
import argparse
import csv
import collections
import glob
import io
import json
import os
import random
import re
import sys
import unicodedata
import zipfile
from datetime import datetime

# ---------------------------------------------------------------------------
# 1. 라벨/메타 코드표 (AI Hub 원천 xlsx 와 라벨링 json 을 대화 단위로 대조해 확인한 1:1 매핑)
# ---------------------------------------------------------------------------
MAJOR_BY_DECADE = {"1": "분노", "2": "슬픔", "3": "불안", "4": "상처", "5": "당황", "6": "기쁨"}
MAJOR_ORDER = ["기쁨", "당황", "분노", "불안", "상처", "슬픔"]  # 정수 id 고정 순서 (가나다)

EMOTION_MINOR = {
    "E10": "분노", "E11": "툴툴대는", "E12": "좌절한", "E13": "짜증내는", "E14": "방어적인",
    "E15": "악의적인", "E16": "안달하는", "E17": "구역질 나는", "E18": "노여워하는", "E19": "성가신",
    "E20": "슬픔", "E21": "실망한", "E22": "비통한", "E23": "후회되는", "E24": "우울한",
    "E25": "마비된", "E26": "염세적인", "E27": "눈물이 나는", "E28": "낙담한", "E29": "환멸을 느끼는",
    "E30": "불안", "E31": "두려운", "E32": "스트레스 받는", "E33": "취약한", "E34": "혼란스러운",
    "E35": "당혹스러운", "E36": "회의적인", "E37": "걱정스러운", "E38": "조심스러운", "E39": "초조한",
    "E40": "상처", "E41": "질투하는", "E42": "배신당한", "E43": "고립된", "E44": "충격 받은",
    "E45": "가난한, 불우한", "E46": "희생된", "E47": "억울한", "E48": "괴로워하는", "E49": "버려진",
    "E50": "당황", "E51": "고립된", "E52": "남의 시선을 의식하는", "E53": "외로운", "E54": "열등감",
    "E55": "죄책감의", "E56": "부끄러운", "E57": "혐오스러운", "E58": "한심한", "E59": "혼란스러운",
    "E60": "기쁨", "E61": "감사하는", "E62": "신뢰하는", "E63": "편안한", "E64": "만족스러운",
    "E65": "흥분", "E66": "느긋", "E67": "안도", "E68": "신이 난", "E69": "자신하는",
}
AGE = {"A01": "청소년", "A02": "청년", "A03": "중년", "A04": "노년"}
GENDER = {"G01": "남성", "G02": "여성"}
SITUATION = {
    "S01": "가족관계", "S02": "학업 및 진로", "S03": "학교폭력/따돌림", "S04": "대인관계",
    "S05": "연애,결혼,출산", "S06": "진로,취업,직장", "S07": "대인관계(부부, 자녀)",
    "S08": "재정,은퇴,노후준비", "S09": "건강", "S10": "직장, 업무 스트레스",
    "S11": "건강,죽음", "S13": "재정",
}
# D02 는 원천 xlsx 에서 '해당없음'과 '만성질환 무'가 섞여 있어 json 코드만으로는 구분 불가
DISEASE = {"D01": "만성질환 유", "D02": "만성질환 무/해당없음"}

TURN_KEYS = ["HS01", "SS01", "HS02", "SS02", "HS03", "SS03"]
HANGUL_RE = re.compile(r"[가-힣]")
CTRL_RE = re.compile(r"[\x00-\x08\x0b-\x1f\x7f​-‏﻿]")
WS_RE = re.compile(r"\s+")
# 완성형 한글 음절 사이에 끼어든 낱자모 1개 (예: '전문ㅠ직종') — 오타로 보고 제거
STRAY_JAMO_RE = re.compile(r"(?<=[가-힣])[ㄱ-ㅎㅏ-ㅣ](?=[가-힣])")
MIN_HUMAN_CHARS = 5  # 사람 발화 전체의 최소 글자 수 (공백 제외)


def minor_uid(code):
    """소분류 이름이 대분류 간에 겹치는 경우(고립된: E43 상처 / E51 당황, 혼란스러운: E34 불안 / E59 당황)가
    있어 '대분류/소분류' 형태의 고유 이름을 함께 둔다."""
    return f"{major_of(code)}/{EMOTION_MINOR[code]}"


def major_of(code):
    return MAJOR_BY_DECADE[code[1]]


def normalize_text(s):
    if s is None:
        return ""
    s = unicodedata.normalize("NFC", str(s))
    s = CTRL_RE.sub(" ", s)
    s = STRAY_JAMO_RE.sub("", s)
    s = WS_RE.sub(" ", s).strip()
    return s


# ---------------------------------------------------------------------------
# 2. 원본 읽기 (압축 해제된 json 이 있으면 그것을, 없으면 zip 안의 json 을 직접 읽음)
# ---------------------------------------------------------------------------
def load_split(raw_dir, split_prefix):
    cands = sorted(glob.glob(os.path.join(raw_dir, f"{split_prefix}*", "라벨링데이터", "**", "*.json"), recursive=True))
    if cands:
        path = cands[0]
        with open(path, encoding="utf-8-sig") as f:
            return json.load(f), path
    zips = sorted(glob.glob(os.path.join(raw_dir, f"{split_prefix}*", "라벨링데이터", "**", "*.zip"), recursive=True))
    for zp in zips:
        with zipfile.ZipFile(zp) as zf:
            for name in zf.namelist():
                if name.lower().endswith(".json"):
                    with zf.open(name) as f:
                        return json.load(io.TextIOWrapper(f, encoding="utf-8-sig")), f"{zp}::{name}"
    sys.exit(f"[오류] {raw_dir} 아래에서 {split_prefix} 라벨링데이터 json/zip 을 찾지 못했습니다.")


# ---------------------------------------------------------------------------
# 3. 대화 1건 정제
# ---------------------------------------------------------------------------
def convert(item, source):
    """원본 1건 -> (정제 레코드, None) 또는 (None, 제거사유)"""
    try:
        prof = item["profile"]
        talk = item["talk"]
        code = prof["emotion"]["type"]
        talk_id = talk["id"]["talk-id"]
        content = talk["content"]
    except (KeyError, TypeError):
        return None, "구조 손상(필수 필드 누락)"

    if code not in EMOTION_MINOR:
        return None, f"알 수 없는 감정 코드({code})"

    turns = {k: normalize_text(content.get(k)) for k in TURN_KEYS}
    # 사람-시스템 쌍 단위로 유효한 턴만 남김 (빈 HS03/SS03 는 2턴 대화로 처리)
    human, system = [], []
    for i in (1, 2, 3):
        h, s = turns[f"HS0{i}"], turns[f"SS0{i}"]
        if not h:
            break  # 사람 발화가 비면 그 뒤 턴은 사용하지 않음
        human.append(h)
        system.append(s)

    if not human:
        return None, "사람 발화 없음(빈 대화)"
    if len("".join(human).replace(" ", "")) < MIN_HUMAN_CHARS:
        return None, f"사람 발화 전체가 너무 짧음(<{MIN_HUMAN_CHARS}자)"
    if any(not HANGUL_RE.search(h) for h in human):
        return None, "한글이 없는 깨진 사람 발화"
    if any("�" in t for t in human + system):
        return None, "깨진 문자(�) 포함"

    persona = prof.get("persona", {}).get("human", [None, None])
    situ = prof["emotion"].get("situation", [None, None])
    rec = {
        "id": talk_id,
        "source": source,
        "emotion_code": code,
        "major": major_of(code),
        "major_id": MAJOR_ORDER.index(major_of(code)),
        "minor": EMOTION_MINOR[code],
        "minor_uid": minor_uid(code),
        "minor_id": sorted(EMOTION_MINOR).index(code),
        "text": " ".join(human),          # 분류 모델 입력 (사람 발화만)
        "human_utterances": human,
        "system_utterances": system,
        "n_turns": len(human),
        "age": AGE.get(persona[0], persona[0]),
        "gender": GENDER.get(persona[1], persona[1]) if len(persona) > 1 else None,
        "situation": SITUATION.get(situ[0], situ[0]),
        "situation_code": situ[0],
        "disease": DISEASE.get(situ[1], situ[1]) if len(situ) > 1 else None,
        "profile_id": talk["id"].get("profile-id"),
    }
    return rec, None


def clean_set(raw_items, source, removed):
    """변환 + 세트 내부 중복 제거"""
    recs = []
    for it in raw_items:
        rec, why = convert(it, source)
        if why:
            talk = it.get("talk", {}) if isinstance(it, dict) else {}
            content = talk.get("content") if isinstance(talk.get("content"), dict) else None
            sample = " / ".join(f"{k}:{content.get(k)!r}" for k in TURN_KEYS if k in content) if content else json.dumps(it, ensure_ascii=False)
            removed.append({"source": source, "reason": why, "id": (talk.get("id") or {}).get("talk-id"),
                            "sample": sample[:300]})
        else:
            recs.append(rec)

    # (a) talk-id 중복: 같은 id 가 여러 번 → 첫 건만 유지
    seen, out = set(), []
    for r in recs:
        if r["id"] in seen:
            removed.append({"source": source, "reason": "talk-id 중복", "id": r["id"], "sample": r["text"][:200]})
            continue
        seen.add(r["id"])
        out.append(r)
    recs = out

    # (b) 사람 발화 전체가 같은 대화: 라벨이 같으면 1건만 유지, 라벨이 다르면 모두 제거(라벨 충돌)
    groups = collections.OrderedDict()
    for r in recs:
        groups.setdefault(r["text"], []).append(r)
    out = []
    for text, rs in groups.items():
        if len(rs) == 1:
            out.append(rs[0])
            continue
        codes = {r["emotion_code"] for r in rs}
        if len(codes) == 1:
            out.append(rs[0])
            for r in rs[1:]:
                removed.append({"source": source, "reason": "사람 발화 완전 중복(같은 라벨)", "id": r["id"], "sample": text[:200]})
        else:
            for r in rs:
                removed.append({"source": source, "reason": "사람 발화 완전 중복(라벨 충돌)", "id": r["id"],
                                "sample": f"{text[:160]} | {r['emotion_code']}"})
    return out


def stratified_split(recs, ratio, seed):
    rng = random.Random(seed)
    by = collections.defaultdict(list)
    for r in recs:
        by[r["emotion_code"]].append(r)
    train, valid = [], []
    for code in sorted(by):
        rs = sorted(by[code], key=lambda r: r["id"])
        rng.shuffle(rs)
        k = max(1, round(len(rs) * ratio))
        valid += rs[:k]
        train += rs[k:]
    train.sort(key=lambda r: r["id"])
    valid.sort(key=lambda r: r["id"])
    return train, valid


CSV_COLS = ["id", "emotion_code", "major", "major_id", "minor", "minor_uid", "minor_id", "text",
            "n_turns", "age", "gender", "situation", "disease", "source"]


def write_outputs(out_dir, name, recs):
    with open(os.path.join(out_dir, f"{name}.jsonl"), "w", encoding="utf-8") as f:
        for r in recs:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    with open(os.path.join(out_dir, f"{name}.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=CSV_COLS, extrasaction="ignore")
        w.writeheader()
        w.writerows(recs)


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # goyo-data 폴더
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--raw", default=os.path.join(root, "018.감성대화"), help="AI Hub 원본 폴더 (읽기 전용)")
    ap.add_argument("--out", default=None, help="출력 폴더 (기본: <raw>/cleaned)")
    ap.add_argument("--valid-ratio", type=float, default=0.1)
    ap.add_argument("--seed", type=int, default=42)
    args = ap.parse_args()
    out_dir = args.out or os.path.join(args.raw, "cleaned")
    os.makedirs(out_dir, exist_ok=True)

    raw_train, train_path = load_split(args.raw, "Training")
    raw_test, test_path = load_split(args.raw, "Validation")
    print(f"원본 Training {len(raw_train):,}건  ({train_path})")
    print(f"원본 Validation {len(raw_test):,}건  ({test_path})")

    removed = []
    test = clean_set(raw_test, "aihub_validation", removed)
    train_all = clean_set(raw_train, "aihub_training", removed)

    # (c) 평가 세트 누수 방지: test 와 사람 발화가 같은 Training 대화는 Training 쪽에서 제거
    test_texts = {r["text"] for r in test}
    kept = []
    for r in train_all:
        if r["text"] in test_texts:
            removed.append({"source": "aihub_training", "reason": "평가(test) 세트와 사람 발화 중복(누수 방지)", "id": r["id"], "sample": r["text"][:200]})
        else:
            kept.append(r)
    train_all = kept

    train, valid = stratified_split(train_all, args.valid_ratio, args.seed)
    for name, recs in (("train", train), ("valid", valid), ("test", test)):
        write_outputs(out_dir, name, recs)

    with open(os.path.join(out_dir, "removed.jsonl"), "w", encoding="utf-8") as f:
        for r in removed:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")

    label_map = {
        "major": {m: i for i, m in enumerate(MAJOR_ORDER)},
        "minor": {c: {"id": i, "major": major_of(c), "minor": EMOTION_MINOR[c], "minor_uid": minor_uid(c)}
                  for i, c in enumerate(sorted(EMOTION_MINOR))},
    }
    with open(os.path.join(out_dir, "label_map.json"), "w", encoding="utf-8") as f:
        json.dump(label_map, f, ensure_ascii=False, indent=2)

    # ----- 리포트 -----
    reasons = collections.Counter((r["source"], r["reason"]) for r in removed)
    def dist(recs, key):
        c = collections.Counter(r[key] for r in recs)
        return {k: c[k] for k in sorted(c)}
    turn_fix = sum(1 for it in raw_train + raw_test
                   for k in TURN_KEYS
                   if isinstance(it, dict) and (it.get("talk", {}).get("content", {}).get(k) or "")
                   and normalize_text(it["talk"]["content"][k]) != it["talk"]["content"][k])
    report = {
        "generated_at": datetime.now().isoformat(timespec="seconds"),
        "options": {"valid_ratio": args.valid_ratio, "seed": args.seed, "min_human_chars": MIN_HUMAN_CHARS},
        "raw": {"aihub_training": len(raw_train), "aihub_validation": len(raw_test), "total": len(raw_train) + len(raw_test)},
        "cleaned": {"train": len(train), "valid": len(valid), "test": len(test), "total": len(train) + len(valid) + len(test)},
        "removed_total": len(removed),
        "removed_by_reason": [{"source": s, "reason": r, "count": n} for (s, r), n in sorted(reasons.items())],
        "utterances_text_normalized": turn_fix,
        "major_distribution": {n: dist(rs, "major") for n, rs in (("train", train), ("valid", valid), ("test", test))},
        "turns_distribution": {n: dist(rs, "n_turns") for n, rs in (("train", train), ("valid", valid), ("test", test))},
        "n_minor_labels": len({r["emotion_code"] for r in train}),
    }
    with open(os.path.join(out_dir, "cleaning_report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)

    md = []
    md.append("# AI Hub 감성 대화 말뭉치 정제 리포트\n")
    md.append(f"- 생성: {report['generated_at']}  /  옵션: valid 비율 {args.valid_ratio}, seed {args.seed}\n")
    md.append("## 정제 전후 건수 (대화 단위)\n")
    md.append("| 구분 | 정제 전 | 정제 후 | 제거 |\n|---|---:|---:|---:|")
    rm_tr = sum(n for (s, _), n in reasons.items() if s == "aihub_training")
    rm_te = sum(n for (s, _), n in reasons.items() if s == "aihub_validation")
    md.append(f"| AI Hub Training → train + valid | {len(raw_train):,} | {len(train)+len(valid):,} (train {len(train):,} / valid {len(valid):,}) | {rm_tr:,} |")
    md.append(f"| AI Hub Validation → test | {len(raw_test):,} | {len(test):,} | {rm_te:,} |")
    md.append(f"| **합계** | **{report['raw']['total']:,}** | **{report['cleaned']['total']:,}** | **{len(removed):,}** |\n")
    md.append(f"- 공백·제어문자·낱자모 오타 등 텍스트 정규화가 적용된 발화: {turn_fix:,}개 (대화는 유지)\n")
    md.append("## 제거 사유별 건수\n")
    md.append("| 원본 | 사유 | 건수 |\n|---|---|---:|")
    for x in report["removed_by_reason"]:
        md.append(f"| {x['source']} | {x['reason']} | {x['count']:,} |")
    md.append("\n## 정제 기준\n")
    md.append("1. **텍스트 정규화**: 유니코드 NFC, 제어문자·폭 없는 공백 제거, 연속 공백 1칸으로, 한글 음절 사이 낱자모 오타 제거(예: `전문ㅠ직종`→`전문직종`). `아 화나.`처럼 짧은 첫 발화도 뒤 발화와 이어지면 정상 대화로 보고 유지. `ㅋㅋ`, `ㅠㅠ` 같은 독립 표현과 비식별 토큰 `ㅇㅇ님`은 유지.")
    md.append("2. **빈 턴 처리**: 3번째 턴(HS03/SS03)이 빈 대화는 버리지 않고 2턴 대화로 사용. 사람 발화가 빈 턴 이후는 사용하지 않음.")
    md.append(f"3. **빈·깨진 대화 제거**: 사람 발화가 없거나, 사람 발화 전체가 공백 제외 {MIN_HUMAN_CHARS}자 미만이거나, 한글이 없거나, 깨진 문자(�)가 있으면 제거. 필수 필드 누락·알 수 없는 감정 코드도 제거.")
    md.append("4. **중복 제거**: ① 같은 talk-id 는 첫 건만 유지 ② 사람 발화 전체가 같은 대화는 라벨이 같으면 1건만, 라벨이 다르면 학습 노이즈이므로 모두 제거 ③ 평가 세트(test)와 사람 발화가 같은 Training 대화는 누수 방지를 위해 제거. 첫 문장만 같은 대화(예: `너무 힘들어.`)는 뒤 발화가 달라 유지.")
    md.append("5. **감정 라벨 통일**: json 의 감정 코드(E10~E69, 60종)를 기준으로 대분류 6종(기쁨·당황·분노·불안·상처·슬픔)과 소분류로 매핑. 소분류 이름이 겹치는 `고립된`(상처 E43/당황 E51), `혼란스러운`(불안 E34/당황 E59)은 `대분류/소분류` 형태의 `minor_uid` 로 구분. 정수 id 는 `label_map.json` 에 고정.")
    md.append(f"6. **학습/평가 분리**: AI Hub 공식 Validation 을 test(평가 전용)로 고정, Training 을 감정 코드별 층화 추출로 train {1-args.valid_ratio:.0%} / valid {args.valid_ratio:.0%} 분할(seed {args.seed}).\n")
    md.append("## 대분류 분포\n")
    md.append("| 대분류 | train | valid | test |\n|---|---:|---:|---:|")
    for m in MAJOR_ORDER:
        md.append(f"| {m} | {report['major_distribution']['train'].get(m,0):,} | {report['major_distribution']['valid'].get(m,0):,} | {report['major_distribution']['test'].get(m,0):,} |")
    md.append("\n## 턴 수 분포\n")
    md.append("| 턴 수 | train | valid | test |\n|---|---:|---:|---:|")
    for t in (1, 2, 3):
        md.append(f"| {t} | {report['turns_distribution']['train'].get(t,0):,} | {report['turns_distribution']['valid'].get(t,0):,} | {report['turns_distribution']['test'].get(t,0):,} |")
    md.append("\n## 제거 예시 (사유별 최대 3건)\n")
    shown = collections.Counter()
    for r in removed:
        if shown[r["reason"]] >= 3:
            continue
        shown[r["reason"]] += 1
        md.append(f"- [{r['reason']}] `{r['id']}` — {r['sample'][:120]}")
    md.append("\n## 정제 결과 예시\n")
    for r in train[:3]:
        md.append(f"- `{r['id']}` {r['emotion_code']} {r['minor_uid']} — {r['text'][:120]}")
    md.append("\n## 출력 파일\n")
    md.append("- `train/valid/test.jsonl`: 1줄 1대화. 분류 입력은 `text`(사람 발화 연결), 정답은 `major_id`(6분류) 또는 `minor_id`(60분류).")
    md.append("- `train/valid/test.csv`: 같은 내용 CSV (UTF-8 BOM, 엑셀에서 바로 열림).")
    md.append("- `label_map.json`, `removed.jsonl`(제거 대화 전체와 사유), `cleaning_report.json`.")
    with open(os.path.join(out_dir, "cleaning_report.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(md) + "\n")

    print(f"정제 완료 → {out_dir}")
    print(f"  train {len(train):,} / valid {len(valid):,} / test {len(test):,}  (제거 {len(removed):,})")
    for x in report["removed_by_reason"]:
        print(f"  - {x['source']}: {x['reason']} {x['count']:,}")


if __name__ == "__main__":
    main()

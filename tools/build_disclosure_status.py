"""
'머니로보 공시 현황' 데이터를 만든다 → site/public/data/disclosure_status.json (현황 화면이 읽는다)

    python tools/build_disclosure_status.py --csv 공시목록.csv      # 실제 데이터
    python tools/build_disclosure_status.py --demo                 # 화면 확인용 예시 데이터

CSV 열 (김 연구원 공시 DB에서 내보내기):
    time      접수 시각 "YYYY-MM-DD HH:MM" (KST)
    company   기업명
    market    유가증권 / 코스닥 / 미국
    type      공시 유형 키 (site/src/data/types.json 과 같은 키, 카드 105종)
    slug      (선택) 기사 주소 slug — 있으면 점을 눌러 기사로 이동

JSON 구조 (용량을 줄이려 목록은 번호로 적는다):
    start, asOf, demo, groups[{key,label,color}], types[{key,label,g}], markets[], companies[],
    items[[일차, 분, 유형번호, 시장번호, 기업번호, slug|null], ...]  (일차 = start부터 센 날 수)
"""
import argparse
import csv
import datetime as dt
import json
import pathlib
import random

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "site" / "public" / "data" / "disclosure_status.json"

GROUPS = [
    {"key": "영업", "label": "영업·계약", "color": "#3ccf9e"},
    {"key": "지분", "label": "지분·최대주주", "color": "#a98bff"},
    {"key": "자본", "label": "자본·주식", "color": "#f4b24a"},
    {"key": "경영", "label": "경영·지배구조", "color": "#5aa2ff"},
    {"key": "실적", "label": "실적", "color": "#ff8fa3"},
    {"key": "미국", "label": "미국 SEC", "color": "#c9d1dc"},
]
# 카드 105종 중 대표 유형 (실제 연결 시 types.json 전체로 바꾼다)
TYPES = [
    ("contract", "단일판매·공급계약", "영업", 14), ("facility", "신규시설투자", "영업", 3), ("transfer", "영업양수도", "영업", 1),
    ("stake", "특별관계자 지분변동", "지분", 18), ("owner", "최대주주 변경", "지분", 2), ("pledge", "최대주주 주식 담보제공", "지분", 4), ("exec", "임원·주요주주 소유보고", "지분", 9),
    ("rights", "유상증자 결정", "자본", 4), ("bonus", "무상증자 결정", "자본", 1), ("buyback", "자기주식 취득", "자본", 4), ("treasury", "자기주식 처분", "자본", 3), ("cb", "전환사채 발행", "자본", 4),
    ("ceo", "대표이사 변경", "경영", 3), ("agm", "주주총회 소집", "경영", 3), ("suit", "소송 등 제기", "경영", 2),
    ("prelim", "잠정실적", "실적", 6), ("sales30", "매출액 30% 이상 변동", "실적", 3),
    ("sec8k", "SEC 8-K 주요사항", "미국", 7), ("sec10q", "SEC 10-Q 분기보고", "미국", 2),
]
MARKETS = ["유가증권", "코스닥", "미국"]


def demo(days=91, as_of="2026-12-01 08:30"):
    rnd = random.Random(20261201)
    end = dt.datetime.strptime(as_of, "%Y-%m-%d %H:%M")
    start = (end - dt.timedelta(days=days - 1)).date()
    kr_cos = [f"가상기업{n:03d}" for n in range(1, 241)]
    us_cos = [f"가상 US {n:02d}" for n in range(1, 51)]
    companies = kr_cos + us_cos
    kr_types = [i for i, t in enumerate(TYPES) if t[2] != "미국"]
    us_types = [i for i, t in enumerate(TYPES) if t[2] == "미국"]
    w_kr = [TYPES[i][3] for i in kr_types]
    w_us = [TYPES[i][3] for i in us_types]
    items = []
    for d in range(days):
        day = start + dt.timedelta(days=d)
        weekday = day.weekday() < 5
        # 결산·주총 시즌 같은 흐름을 흉내 낸 완만한 증가
        n_kr = int((95 + 0.35 * d + rnd.gauss(0, 14)) if weekday else rnd.randint(0, 4))
        n_us = int((16 + rnd.gauss(0, 4)) if weekday else 0)
        for _ in range(max(0, n_kr)):
            m = rnd.choice([rnd.randint(8 * 60, 18 * 60 + 30)] * 4 + [rnd.randint(7 * 60, 21 * 60)])
            ci = rnd.choice(range(len(kr_cos)))
            items.append([d, m, rnd.choices(kr_types, w_kr)[0], 0 if ci < 110 else 1, ci, None])
        for _ in range(max(0, n_us)):
            items.append([d, rnd.randint(5 * 60, 9 * 60 + 30), rnd.choices(us_types, w_us)[0], 2, len(kr_cos) + rnd.randrange(len(us_cos)), None])
    cut = (end.date() - start).days * 1440 + end.hour * 60 + end.minute
    items = sorted([it for it in items if it[0] * 1440 + it[1] <= cut], key=lambda x: (x[0], x[1]))
    return start, end, companies, items


def from_csv(path):
    rows = list(csv.DictReader(open(path, encoding="utf-8-sig")))
    times = [dt.datetime.strptime(r["time"][:16], "%Y-%m-%d %H:%M") for r in rows]
    start, end = min(times).date(), max(times)
    tkeys = {t[0]: i for i, t in enumerate(TYPES)}
    companies, cidx, items = [], {}, []
    for r, t in zip(rows, times):
        if r["type"] not in tkeys:
            TYPES.append((r["type"], r["type"], "경영", 1))
            tkeys[r["type"]] = len(TYPES) - 1
        if r["company"] not in cidx:
            cidx[r["company"]] = len(companies)
            companies.append(r["company"])
        items.append([(t.date() - start).days, t.hour * 60 + t.minute, tkeys[r["type"]],
                      MARKETS.index(r["market"]) if r["market"] in MARKETS else 0, cidx[r["company"]], r.get("slug") or None])
    items.sort(key=lambda x: (x[0], x[1]))
    return start, end, companies, items


def main():
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--csv")
    g.add_argument("--demo", action="store_true")
    a = ap.parse_args()
    start, end, companies, items = demo() if a.demo else from_csv(a.csv)
    gkeys = [x["key"] for x in GROUPS]
    data = {
        "start": start.isoformat(), "asOf": end.strftime("%Y-%m-%d %H:%M"), "demo": bool(a.demo),
        "groups": GROUPS,
        "types": [{"key": k, "label": l, "g": gkeys.index(gr)} for k, l, gr, _ in TYPES],
        "markets": MARKETS, "companies": companies, "items": items,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"공시 {len(items):,}건 · 기업 {len(set(i[4] for i in items)):,}곳 · {start} ~ {data['asOf']} → {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

"""
자동 발행기가 기사를 새 사이트에 올리는 방법: WordPress REST API 대신 Markdown 파일을 쓴다.

    from tools.publish_article import write_article
    write_article(
        slug="20261201-001",
        title="SNT에너지 한국남부발전과 645억 원 계약체결",
        company="SNT에너지", market="유가증권", type="contract",
        time="2026-12-01 08:12",
        summary="SNT에너지가 한국남부발전과 645억 원 규모의 공급계약을 맺었다고 공시했다.",
        figures=[{"k": "계약금액", "v": "645억 원"}, {"k": "상대방", "v": "한국남부발전"}],
        body="본문 문단 ...",
    )

그다음 site/ 에서 `npm run build` → site/dist/ 를 호스팅에 올린다 (docs/PUBLISH.md).
type 키는 site/src/data/types.json 에 있어야 카드 이름·색이 붙는다 (카드 105종을 여기에 등록).
"""
import json
import pathlib
import re

NEWS_DIR = pathlib.Path(__file__).resolve().parent.parent / "site" / "src" / "content" / "news"
MARKETS = {"유가증권", "코스닥", "미국", "기타"}


def write_article(*, slug, title, company, market, type, time, summary, figures=(), body=""):
    if not re.fullmatch(r"[0-9A-Za-z_-]+", slug):
        raise ValueError(f"slug는 영문·숫자·-·_만: {slug}")
    if market not in MARKETS:
        raise ValueError(f"market은 {MARKETS} 중 하나: {market}")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2} \d{2}:\d{2}", time):
        raise ValueError(f"time 형식은 YYYY-MM-DD HH:mm: {time}")
    q = lambda s: json.dumps(s, ensure_ascii=False)
    lines = ["---", f"title: {q(title)}", f"company: {q(company)}", f"market: {q(market)}", f"type: {type}",
             f"time: {q(time)}", f"summary: {q(summary)}"]
    if figures:
        lines += ["figures:"] + [f"  - {{ k: {q(f['k'])}, v: {q(f['v'])} }}" for f in figures]
    else:
        lines += ["figures: []"]
    lines += ["---", "", body or summary, ""]
    NEWS_DIR.mkdir(parents=True, exist_ok=True)
    path = NEWS_DIR / f"{slug}.md"
    path.write_text("\n".join(lines), encoding="utf-8")
    return path

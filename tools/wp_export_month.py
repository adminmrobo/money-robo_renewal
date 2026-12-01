"""
기존 money-robo.com(WordPress)에서 최근 N일치 글만 골라 새 사이트용 Markdown으로 옮긴다.

사용 (인터넷이 되는 PC에서):
    python tools/wp_export_month.py --days 30
    python tools/wp_export_month.py --days 30 --user 아이디 --app-password "xxxx xxxx ..."   # 비공개 글까지

결과:
    site/src/content/news/<원래 slug>.md     옮긴 기사 (본문 HTML 그대로)
    tools/out/redirects.nginx                 옛 주소 /<slug>/ → /news/<slug>/ 이동 규칙
    tools/out/dropped.txt                     옮기지 않은 글 주소 목록 (새 사이트에서는 404 안내 페이지로)

필요 패키지: requests
"""
import argparse
import datetime as dt
import html
import json
import pathlib
import re

import requests

API = "https://money-robo.com/wp-json/wp/v2"
ROOT = pathlib.Path(__file__).resolve().parent.parent
NEWS_DIR = ROOT / "site" / "src" / "content" / "news"
OUT = ROOT / "tools" / "out"

# WordPress 카테고리 이름 → 새 사이트 market 값
MARKET_BY_CATEGORY = {"유가증권": "유가증권", "코스닥": "코스닥", "미국 증시 Brief": "미국", "디지털자산": "미국"}


def fetch_all(path, params, auth):
    items, page = [], 1
    while True:
        r = requests.get(f"{API}/{path}", params={**params, "per_page": 100, "page": page}, auth=auth, timeout=30)
        if r.status_code == 400 and page > 1:  # 마지막 쪽을 넘김
            break
        r.raise_for_status()
        batch = r.json()
        items += batch
        if page >= int(r.headers.get("X-WP-TotalPages", 1)):
            break
        page += 1
    return items


def text(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()


def yaml_str(s):
    return json.dumps(s, ensure_ascii=False)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=30)
    ap.add_argument("--user")
    ap.add_argument("--app-password")
    a = ap.parse_args()
    auth = (a.user, a.app_password) if a.user else None

    since = (dt.datetime.now() - dt.timedelta(days=a.days)).strftime("%Y-%m-%dT00:00:00")
    cats = {c["id"]: c["name"] for c in fetch_all("categories", {"_fields": "id,name"}, auth)}
    keep = fetch_all("posts", {"after": since, "_fields": "id,slug,date,title,excerpt,content,categories,link"}, auth)

    NEWS_DIR.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    rules = []
    for p in keep:
        names = [cats.get(c, "") for c in p["categories"]]
        market = next((MARKET_BY_CATEGORY[n] for n in names if n in MARKET_BY_CATEGORY), "기타")
        title = text(p["title"]["rendered"])
        summary = text(p["excerpt"]["rendered"])[:160]
        fm = [
            "---",
            f"title: {yaml_str(title)}",
            f"market: {yaml_str(market)}",
            "type: legacy",
            f"time: {yaml_str(p['date'][:16].replace('T', ' '))}",
            f"summary: {yaml_str(summary or title)}",
            f"# 옛 주소: {p['link']}",
            "---",
            "",
            p["content"]["rendered"],
        ]
        (NEWS_DIR / f"{p['slug']}.md").write_text("\n".join(fm), encoding="utf-8")
        rules.append(f"rewrite ^/{re.escape(p['slug'])}/?$ /news/{p['slug']}/ permanent;")

    (OUT / "redirects.nginx").write_text("\n".join(rules) + "\n", encoding="utf-8")

    # 옮기지 않은 글 목록 (주소만)
    older = fetch_all("posts", {"before": since, "_fields": "slug"}, auth)
    (OUT / "dropped.txt").write_text("\n".join(f"/{p['slug']}/" for p in older) + "\n", encoding="utf-8")
    print(f"옮긴 글 {len(keep)}건, 옮기지 않은 글 {len(older)}건 (since {since})")


if __name__ == "__main__":
    main()

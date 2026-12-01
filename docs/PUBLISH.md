# 새 사이트 발행 흐름 (정적 사이트)

결정 (2026-12-01): WordPress + Elementor를 정적 사이트(Astro)로 교체. 기존 기사는 최근 한 달치만 옮기고 나머지는 폐기. 회원 기능은 원래 없었으므로 새로 만들지 않음(관심종목은 브라우저 저장).

## 구조

```
site/src/content/news/<slug>.md   기사 1건 = 파일 1개 (자동 발행기가 씀)
site/src/data/types.json          공시 유형(카드 105종) 이름·묶음
site/src/data/market.json         첫 화면 지수 띠 (수집기가 갱신)
site/public/assets/*.js           거시경제 지표·브랜드 화면 데이터 (추후 public/data/*.json)
site/dist/                        빌드 결과 = 그대로 올리는 정적 파일
```

## 매일 흐름

1. 수집·검증·기사 생성 (기존 뉴스봇 그대로)
2. 마지막 단계만 변경: WordPress REST API 업로드 → `tools/publish_article.py`의 `write_article()`로 Markdown 쓰기
3. `cd site && npm run build` (기사 수천 건도 수십 초 안팎)
4. `site/dist/`를 호스팅에 올리기 — 카페24 서버면 `rsync -az --delete site/dist/ 서버:/웹루트/`

## 공시 현황 (첫 화면 블록 · /status/)

AHNBOAT LAB '지식 노드 현황'과 같은 틀: 로봇기자의 이번 주 읽기 + 공시 전체(접수 순서대로 켜지는 재생 화면) · 이번 주(요일별) · 현재 모습(보는 기준: 공시 유형 / 시장).

- 데이터: `site/public/data/disclosure_status.json`
- 만들기: 공시 DB에서 CSV(time, company, market, type, slug)를 내보내 `python tools/build_disclosure_status.py --csv 파일.csv` → 매일 발행 때 함께 실행
- 지금은 `--demo`로 만든 예시 데이터(가상기업 290곳, 3개월)

## 3D로 보는 시장 (/3d/)

주가 변화 · 공시 패턴 · 거시경제를 같은 날짜 축(가로)에 놓는 공통 3D 장면 (three.js).
- 깊이 = 업종 / 공시 유형 묶음 / 지표, 높이 = 값. '한 공간에'는 세 데이터를 앞뒤로 나란히 배치
- 공통 조작: 끌어서 돌리기·휠 확대, 보는 각도(비스듬히·정면·위·옆), 시점 막대·재생, 오른쪽 읽기 패널, 마우스를 올리면 값
- 데이터 변환: `site/src/scripts/market3d-data.ts` — 주가(업종 10개, 예시), 공시(disclosure_status.json), 거시경제(macro-data.js)
- 실제 연결 시 같은 파일에서 입력만 바꾸면 화면은 그대로
- 주소 뒤에 `?mode=stock|disc|macro|all`로 처음 보기를 고를 수 있음

## 기존 사이트에서 옮기기 (한 번)

1. `python tools/wp_export_month.py --days 30` — 최근 30일 글을 `site/src/content/news/`로
2. `tools/out/redirects.nginx` — 옛 주소 `/<slug>/` → `/news/<slug>/` 이동 규칙을 웹서버 설정에 포함
3. 옮기지 않은 글은 새 사이트의 404 안내 페이지("최근 한 달치만 보관")로 연결

## 전환 순서

1. 시험 주소(예: new.money-robo.com)에 `dist/` 올려 기존 사이트와 함께 운영
2. 자동 발행 대상을 새 사이트로 변경, 며칠 병행 확인
3. 도메인을 새 사이트로 전환, WordPress는 백업 보관 후 정리

## 미리보기

GitHub Pages(Settings → Pages → Source: GitHub Actions)를 켜면 push할 때마다
- 목업: https://adminmrobo.github.io/money-robo_renewal/
- 새 사이트: https://adminmrobo.github.io/money-robo_renewal/new/

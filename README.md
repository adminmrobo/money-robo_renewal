# money-robo_renewal

[money-robo.com](https://money-robo.com) 리뉴얼 목업 저장소. 여러 시안을 만들어 비교·테스트하고, 최종적으로 기존 사이트(카페24 WordPress + Elementor)를 대체하는 것이 목표다.

미리보기: https://adminmrobo.github.io/money-robo_renewal/ (목업) · https://adminmrobo.github.io/money-robo_renewal/new/ (새 사이트)

## 결정 (2026-12-01)

- WordPress + Elementor → 정적 사이트(Astro, `site/`)로 교체
- 기존 기사는 최근 한 달치만 옮기고 나머지는 폐기 (`tools/wp_export_month.py`)
- 회원 기능 없음 → 관심종목은 브라우저 저장
- 화면은 시안 A·B·C를 섞은 구성
- 발행 흐름: `docs/PUBLISH.md`

## 구성

```
site/                      새 사이트 (Astro) — npm install && npm run build
tools/                     한 달치 이전, 자동 발행용 write_article(), 공시 현황 집계(build_disclosure_status.py)
.github/workflows/pages.yml  목업 + 새 사이트(/new/) 미리보기 배포
index.html                 시안 목록 · 비교 기준 · 메뉴 개편안 · 테스트 체크리스트
assets/sample-data.js      세 시안이 함께 쓰는 샘플 데이터 (이 파일만 바꾸면 모든 시안에 반영)
drafts/a-portal/           시안 A 뉴스 포털형
drafts/b-dashboard/        시안 B 데이터 대시보드형
drafts/c-cards/            시안 C 공시 카드 피드형 (모바일 우선)
pages/macro/               공통 화면: 거시경제 지표 (Index Report #0~#5)
pages/ant-abacus/          공통 화면: 개미의 주판® (미국 증시 분석, 신설)
pages/coin-abacus/         공통 화면: 코인의 주판® (디지털자산 분석, 신설)
pages/4stocks/             공통 화면: 4stocks!® (미국 3~5달러 보통주 분석, 우선주·ETF 제외, 신설)
assets/pages.css, pages.js 공통 화면 스타일·메뉴·차트 도우미
assets/macro-data.js       거시경제 지표 예시 데이터
docs/IA.md                 현재 사이트 진단과 메뉴 개편안
```

개미의 주판®, 코인의 주판®, 4stocks!®는 등록상표입니다.

빌드 도구 없음. HTML 파일을 브라우저로 바로 열거나 GitHub Pages로 본다.

## 데이터

- 기사 제목·요약: money-robo.com 증권기사 목록(2026-11-30 ~ 12-01)의 실제 문장
- 지수 값, 등락률, 시각, Event Study 곡선: 화면 확인용 예시값 (실제 시세 아님)

## 새 시안 추가

1. `drafts/<이름>/index.html` 생성, `../../assets/sample-data.js` 불러오기
2. 최상위 `index.html` 시안 목록에 추가

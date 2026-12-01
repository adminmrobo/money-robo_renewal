/*
 * 목업 공통 샘플 데이터
 * - 기사 제목·요약: money-robo.com 증권기사 목록(2026-11-30 ~ 12-01)에서 옮긴 실제 문장
 * - 시각, 지수 값, 등락률, 유형별 건수: 화면 확인용 예시값 (실제 시세 아님)
 * 실제 사이트로 바꿀 때는 이 파일만 API 응답(JSON)으로 교체하면 세 시안 모두 그대로 동작하게 만든다.
 */
window.MR = {
  asOf: "2026-12-01 08:30",

  // 예시값: 실제 시세가 아님
  indices: [
    { name: "코스피", value: 2741.32, change: 0.84, spark: [2702, 2711, 2706, 2719, 2724, 2730, 2741] },
    { name: "코스닥", value: 812.07, change: -0.31, spark: [818, 816, 815, 817, 813, 814, 812] },
    { name: "다우존스", value: 44910.65, change: 0.42, spark: [44620, 44700, 44680, 44790, 44850, 44880, 44910] },
    { name: "나스닥", value: 19218.17, change: 0.83, spark: [18980, 19020, 19010, 19100, 19160, 19190, 19218] },
    { name: "원/달러", value: 1398.5, change: -0.12, spark: [1402, 1401, 1400, 1399, 1400, 1399, 1398.5] }
  ],

  // 공시 유형 (카드 105종 중 목업에 쓰는 일부)
  types: {
    contract: { label: "단일판매·공급계약", group: "영업" },
    stake: { label: "특별관계자 지분변동", group: "지분" },
    treasury: { label: "자기주식 처분", group: "자본" },
    ceo: { label: "대표이사 변경", group: "경영" },
    pledge: { label: "최대주주 주식 담보제공", group: "지분" },
    sec8k: { label: "SEC 8-K 주요사항", group: "미국" }
  },

  articles: [
    { id: 1, type: "contract", market: "유가증권", company: "SNT에너지", time: "2026-12-01 08:12",
      title: "SNT에너지 한국남부발전과 645억 원 계약체결",
      summary: "SNT에너지가 한국남부발전과 645억 원 규모의 공급계약을 맺었다고 공시했다.",
      figures: [{ k: "계약금액", v: "645억 원" }, { k: "상대방", v: "한국남부발전" }] },
    { id: 2, type: "contract", market: "유가증권", company: "대한조선", time: "2026-12-01 07:58",
      title: "대한조선 오세아니아 지역 선주와 2508억 원 계약체결",
      summary: "대한조선이 오세아니아 지역 선주와 2508억 원 규모의 계약을 체결했다고 공시했다.",
      figures: [{ k: "계약금액", v: "2508억 원" }, { k: "상대방", v: "오세아니아 지역 선주" }] },
    { id: 3, type: "stake", market: "코스닥", company: "다산네트웍스", time: "2026-11-30 18:40",
      title: "다산네트웍스, 특별관계자 지분변동",
      summary: "다산네트웍스는 특별관계자 다산솔루에타의 지분율이 30.69%에서 31.79%로 변동했다고 30일 공시했다.",
      figures: [{ k: "변동 전", v: "30.69%" }, { k: "변동 후", v: "31.79%" }] },
    { id: 4, type: "stake", market: "코스닥", company: "레이", time: "2026-11-30 18:21",
      title: "레이, 특별관계자 지분변동",
      summary: "레이는 특별관계자 메가젠임플란트의 지분율이 7.69%에서 9.09%로 변동했다고 30일 공시했다.",
      figures: [{ k: "변동 전", v: "7.69%" }, { k: "변동 후", v: "9.09%" }] },
    { id: 5, type: "treasury", market: "코스닥", company: "HPSP", time: "2026-11-30 17:55",
      title: "HPSP 자기주식 처분 결정",
      summary: "HPSP은 37만 주 규모의 자기주식 처분을 결정했다고 30일 공시했다.",
      figures: [{ k: "처분 규모", v: "37만 주" }] },
    { id: 6, type: "pledge", market: "코스닥", company: "모아데이타", time: "2026-11-30 17:30",
      title: "모아데이타, 최대주주 변경 수반 주식 담보제공 계약 체결",
      summary: "모아데이타는 최대주주인 이건웅이 최대주주 변경을 수반하는 주식 담보제공 계약을 체결했다고 30일 공시했다.",
      figures: [{ k: "제공자", v: "최대주주 이건웅" }] },
    { id: 7, type: "ceo", market: "코스닥", company: "스퀘어텍", time: "2026-11-30 17:02",
      title: "스퀘어텍 대표이사 변경",
      summary: "스퀘어텍은 김강호 대표이사에서 김강호, 조규성 각자 대표이사로 대표이사를 변경했다고 30일 공시했다.",
      figures: [{ k: "변경 전", v: "김강호" }, { k: "변경 후", v: "김강호, 조규성 (각자)" }] },
    { id: 8, type: "stake", market: "코스닥", company: "디아이", time: "2026-11-30 16:47",
      title: "디아이, 특별관계자 지분변동",
      summary: "디아이는 특별관계자 J.P.MORGANSECURITIESPLC의 지분율이 5.35%에서 5.27%로 변동했다고 30일 공시했다.",
      figures: [{ k: "변동 전", v: "5.35%" }, { k: "변동 후", v: "5.27%" }] },
    { id: 9, type: "stake", market: "유가증권", company: "이월드", time: "2026-11-30 16:20",
      title: "이월드, 특별관계자 지분변동",
      summary: "이월드는 특별관계자 이랜드월드의 지분율이 63.09%에서 63.52%로 변동했다고 30일 공시했다.",
      figures: [{ k: "변동 전", v: "63.09%" }, { k: "변동 후", v: "63.52%" }] },
    { id: 10, type: "pledge", market: "코스닥", company: "비츠로시스", time: "2026-11-30 15:58",
      title: "비츠로시스, 최대주주 변경 수반 주식 담보제공 계약 체결",
      summary: "비츠로시스는 최대주주인 우수정기(주)가 최대주주 변경을 수반하는 주식 담보제공 계약을 체결했다고 30일 공시했다.",
      figures: [{ k: "제공자", v: "최대주주 우수정기(주)" }] },
    { id: 11, type: "stake", market: "코스닥", company: "미투온", time: "2026-11-30 15:31",
      title: "미투온, 특별관계자 지분변동",
      summary: "미투온은 특별관계자 카카오게임즈의 지분율이 21.43%에서 39.56%로 변동했다고 30일 공시했다.",
      figures: [{ k: "변동 전", v: "21.43%" }, { k: "변동 후", v: "39.56%" }] },
    { id: 12, type: "stake", market: "코스닥", company: "캐스텍코리아", time: "2026-11-30 15:05",
      title: "캐스텍코리아, 특별관계자 지분변동",
      summary: "캐스텍코리아는 특별관계자 이학철의 지분율이 38.01%에서 39.02%로 변동했다고 30일 공시했다.",
      figures: [{ k: "변동 전", v: "38.01%" }, { k: "변동 후", v: "39.02%" }] },
    { id: 13, type: "sec8k", market: "미국", company: "테슬라", time: "2026-11-26 06:10",
      title: "테슬라, SEC 8-K 주요사항 보고 (샘플 기사)",
      summary: "미국 SEC 8-K 자동 기사 공개 샘플. 실제 문장은 정기 자동화 승인 후 연결한다.",
      figures: [{ k: "보고서", v: "Form 8-K" }] },
    { id: 14, type: "sec8k", market: "미국", company: "월마트", time: "2026-11-26 06:05",
      title: "월마트, SEC 8-K 주요사항 보고 (샘플 기사)",
      summary: "미국 SEC 8-K 자동 기사 공개 샘플. 실제 문장은 정기 자동화 승인 후 연결한다.",
      figures: [{ k: "보고서", v: "Form 8-K" }] }
  ],

  insights: [
    { series: "개미의 키워드", title: "#계약갱신청구권", date: "2023-02-10" },
    { series: "지표 및 통계", title: "고용지표(미국) : 비농업고용지수", date: "2023-02-03" },
    { series: "개미의 키워드", title: "#엔캐리트레이드", date: "2023-01-25",
      summary: "금리가 낮은 일본에서 돈을 빌려 금리가 높은 해외 자산에 투자하는 거래." },
    { series: "개미의 키워드", title: "#인구절벽", date: "2023-01-20",
      summary: "인구가 절벽처럼 가파르게 줄어드는 현상." },
    { series: "개미의 키워드", title: "#금리역전", date: "2023-01-04",
      summary: "장기 금리가 단기 금리보다 낮아지는 현상. 경기 침체 신호로 읽힌다." }
  ],

  indexReports: [
    "#0 기준금리", "#1 미국증시", "#2 변동성 지수", "#3 미국 금리", "#4 원자재 가격지수",
    "#5 환율 추이", "#6-1 디지털자산 가격", "#6-2 디지털자산 섹터", "#7 인구 데이터", "#8 미국 기준금리 인상 영향 분석"
  ]
};

/* 공통 도우미 */
window.MRu = {
  fmt(n) { return n.toLocaleString("ko-KR", { maximumFractionDigits: 2, minimumFractionDigits: 2 }); },
  pct(n) { return (n > 0 ? "+" : "") + n.toFixed(2) + "%"; },
  dir(n) { return n > 0 ? "up" : n < 0 ? "down" : "flat"; },
  hm(t) { return t.slice(11, 16); },
  md(t) { const [, m, d] = t.slice(0, 10).split("-"); return `${+m}월 ${+d}일`; },
  spark(arr, w = 96, h = 28) {
    const min = Math.min(...arr), max = Math.max(...arr), r = max - min || 1;
    const pts = arr.map((v, i) => `${(i / (arr.length - 1)) * w},${h - ((v - min) / r) * (h - 4) - 2}`).join(" ");
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  },
  esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
};

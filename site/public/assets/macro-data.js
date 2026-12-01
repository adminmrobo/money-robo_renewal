/*
 * 거시경제 지표(Index Report #0~#5) 목업 데이터
 * 모든 수치는 화면 확인용 예시값이다. 시드 고정 난수로 만든 흐름이며 실제 시세·통계가 아니다.
 * 실제 연결 시 이 파일을 수집 서버가 만든 JSON(예: output/YYYY-MM-DD/macro.json)으로 바꾼다.
 *   - 미국 지수·VIX·국채·원자재 ETF·환율: yfinance (뉴스봇 리부트 스택과 동일)
 *   - 한국 기준금리·가계신용·물가지수: 한국은행 ECOS API
 *   - 미국 기준금리: FRED
 */
(function () {
  let s = 20261201;
  const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return u - 3; };

  // 주 단위 시점 (2017-01 ~ 2026-11), 약 515개
  const start = new Date("2017-01-06"), end = new Date("2026-11-27");
  const dates = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 7)) dates.push(d.toISOString().slice(0, 10));
  const N = dates.length;

  function walk(from, to, vol, { floor = -Infinity } = {}) {
    const out = [from];
    for (let i = 1; i < N; i++) {
      const pull = (from + (to - from) * (i / (N - 1)) - out[i - 1]) * 0.06;
      out.push(Math.max(floor, out[i - 1] + pull + gauss() * vol));
    }
    out[N - 1] = to;
    return out.map(v => +v.toFixed(2));
  }
  function steps(points) { // 정책금리처럼 계단형: [[날짜, 값], ...]
    return dates.map(d => { let v = points[0][1]; for (const [pd, pv] of points) if (d >= pd) v = pv; return v; });
  }

  const kr = steps([["2017-01-01", 1.25], ["2017-11-30", 1.5], ["2018-11-30", 1.75], ["2019-07-18", 1.5], ["2019-10-16", 1.25], ["2020-03-16", 0.75], ["2020-05-28", 0.5], ["2021-08-26", 0.75], ["2021-11-25", 1.0], ["2022-01-14", 1.25], ["2022-04-14", 1.5], ["2022-05-26", 1.75], ["2022-07-13", 2.25], ["2022-08-25", 2.5], ["2022-10-12", 3.0], ["2022-11-24", 3.25], ["2023-01-13", 3.5], ["2024-10-11", 3.25], ["2024-11-28", 3.0], ["2025-02-25", 2.75], ["2025-05-29", 2.5]]);
  const us = steps([["2017-01-01", 0.75], ["2017-03-16", 1.0], ["2017-06-15", 1.25], ["2017-12-14", 1.5], ["2018-03-22", 1.75], ["2018-06-14", 2.0], ["2018-09-27", 2.25], ["2018-12-20", 2.5], ["2019-08-01", 2.25], ["2019-09-19", 2.0], ["2019-10-31", 1.75], ["2020-03-04", 1.25], ["2020-03-16", 0.25], ["2022-03-17", 0.5], ["2022-05-05", 1.0], ["2022-06-16", 1.75], ["2022-07-28", 2.5], ["2022-09-22", 3.25], ["2022-11-03", 4.0], ["2022-12-15", 4.5], ["2023-02-02", 4.75], ["2023-03-23", 5.0], ["2023-05-04", 5.25], ["2023-07-27", 5.5], ["2024-09-19", 5.0], ["2024-11-08", 4.75], ["2024-12-19", 4.5], ["2025-09-18", 4.25], ["2025-10-30", 4.0], ["2025-12-11", 3.75]]);

  const y10 = walk(2.4, 4.1, 0.07, { floor: 0.5 }), y2 = walk(1.2, 3.5, 0.07, { floor: 0.1 }), m3 = us.map((v, i) => +(v - 0.05 + gauss() * 0.04).toFixed(2));
  const spx = walk(2270, 6650, 38), vix = walk(12, 16, 1.6, { floor: 9 });
  // VIX 급등 구간(예시)
  [[160, 40], [290, 22]].forEach(([at, add]) => { for (let k = 0; k < 10; k++) if (vix[at + k] !== undefined) vix[at + k] = +(vix[at + k] + add * Math.exp(-k / 3)).toFixed(2); });

  window.MACRO = {
    dates,
    note: "모든 수치는 예시값 (시드 고정 난수)",
    reports: [
      { id: "r0", no: "#0", title: "기준금리", slug: "report_baserate",
        what: "한국은행이 연 8회 정하는 정책금리. 한미 금리 역전은 외국인 자금 유출·환율 상승 압력으로 읽는다.",
        cycle: "금리 결정일·월 1회", source: "한국은행 ECOS, FRED",
        now: { form: "구글 시트 차트(interactive)", updated: "2023.01.16" },
        unit: "%", series: [{ name: "한국 기준금리", data: kr, step: true }, { name: "미국 기준금리(상단)", data: us, step: true }],
        extra: [{ name: "한미 금리차", data: kr.map((v, i) => +(v - us[i]).toFixed(2)), unit: "%p", zero: true }],
        checks: ["가계부채(가계신용·주담대·비은행 대출)", "물가지수(CPI 2020=100, PPI 2015=100)"] },
      { id: "r1", no: "#1", title: "미국증시", slug: "1_usa_stockmarket_index",
        what: "미국 주요 시장지수의 최근 흐름. 국내 증시 개장 전 확인하는 첫 지표.",
        cycle: "매주 일요일", source: "Yahoo·Google Finance",
        now: { form: "이미지 3장(표·주간 차트·90/30일 대시보드)", updated: "2026.03.15" },
        unit: "", rebase: true,
        series: [{ name: "S&P 500", data: spx }, { name: "다우존스", data: walk(19900, 44900, 330) }, { name: "나스닥", data: walk(5440, 19200, 120) }, { name: "러셀 2000", data: walk(1360, 2380, 22) }] },
      { id: "r2", no: "#2", title: "변동성 지수", slug: "volatility_index",
        what: "VIX는 S&P 500 옵션 가격으로 계산한 '공포 지수'. 지수가 떨어지는 날 VIX가 오르는 음(−)의 상관이 보통이다.",
        cycle: "매주 일요일", source: "Yahoo·Google Finance",
        now: { form: "이미지(추이·상관계수·3×3 산점도)", updated: "2026.03.15 (이미지 파일 기준)" },
        unit: "", series: [{ name: "VIX", data: vix }], scatter: { x: spx, y: vix, xName: "S&P 500 일간 로그수익률", yName: "VIX 변화" } },
      { id: "r3", no: "#3", title: "미국 금리", slug: "interest_rate_index",
        what: "단기·장기 국채 금리와 그 차이. 10년물이 2년물보다 낮아지는 장단기 금리 역전은 경기 침체 신호로 쓰인다.",
        cycle: "매주 일요일", source: "Yahoo·Google Finance",
        now: { form: "구글 시트 차트 이미지", updated: "날짜 표기 없음" },
        unit: "%", series: [{ name: "3개월물", data: m3 }, { name: "2년물", data: y2 }, { name: "10년물", data: y10 }],
        extra: [{ name: "장단기 금리차 (10년−2년)", data: y10.map((v, i) => +(v - y2[i]).toFixed(2)), unit: "%p", zero: true }] },
      { id: "r4", no: "#4", title: "원자재 가격지수", slug: "commodity_index",
        what: "원자재 선물 ETF로 본 가격 흐름. 원유는 물가, 구리는 경기, 금은 위험 회피 수요를 비춘다.",
        cycle: "매주 일요일", source: "Yahoo·Google Finance",
        now: { form: "구글 시트 차트 이미지 10장 (종목명 표기 없음)", updated: "날짜 표기 없음" },
        unit: "", rebase: true,
        series: [{ name: "원유", data: walk(11, 14, 0.55, { floor: 3 }) }, { name: "금", data: walk(110, 245, 2.2) }, { name: "구리", data: walk(18, 29, 0.45) }, { name: "농산물", data: walk(17, 26, 0.35) }] },
      { id: "r5", no: "#5", title: "환율", slug: "foreign_currency_rate",
        what: "원화 대비 주요 통화 가격. 원/달러가 오르면(원화 약세) 수입 물가와 외국인 수급에 영향을 준다.",
        cycle: "매일", source: "Yahoo·Google Finance",
        now: { form: "구글 시트 차트(interactive) 3개", updated: "2022.09.14" },
        unit: "원", series: [{ name: "원/달러", data: walk(1205, 1398, 9) }, { name: "원/100엔", data: walk(1030, 905, 9) }, { name: "원/유로", data: walk(1270, 1620, 10) }, { name: "원/위안", data: walk(175, 194, 1.3) }] }
    ]
  };
})();

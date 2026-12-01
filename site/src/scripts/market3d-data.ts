/*
 * 3D 공통 데모 — 데이터 변환
 * 세 데이터(주가 변화 · 공시 패턴 · 거시경제)를 같은 형식(Layer)으로 바꾼다.
 * 가로축은 모두 '기준일부터 센 날 수(day)'라서 한 공간에 겹쳐 놓을 수 있다.
 * 모든 값은 예시값이다. 실제 연결 시 이 파일의 입력만 실제 JSON으로 바꾼다.
 */
export type Point = { d: number; v: number; raw: number };
export type Row = { label: string; color: string; points: Point[]; unit: string; digits: number };
export type Layer = {
  key: "stock" | "disc" | "macro";
  title: string;
  kind: "surface" | "bars" | "lines";
  rows: Row[];
  how: string; // 읽는 법
  barDays?: number; // bars: 막대 하나가 덮는 날 수
};

export const START = "2026-09-02";
export const END = "2026-12-01";
const ms = 86400000;
export const dayOf = (iso: string) => Math.round((Date.parse(iso + "T00:00:00Z") - Date.parse(START + "T00:00:00Z")) / ms);
export const DAYS = dayOf(END);
export const dateOf = (d: number) => {
  const x = new Date(Date.parse(START + "T00:00:00Z") + Math.round(d) * ms);
  return `${x.getUTCFullYear()}.${String(x.getUTCMonth() + 1).padStart(2, "0")}.${String(x.getUTCDate()).padStart(2, "0")}`;
};
const weekday = (d: number) => new Date(Date.parse(START + "T00:00:00Z") + d * ms).getUTCDay();

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function gauss(r: () => number) {
  const u = r() || 1e-9, v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/* 1. 주가 변화: 업종 10개 누적 수익률(%) — 예시 */
export function stockLayer(): Layer {
  const sectors: [string, number, number][] = [
    ["반도체", 0.16, 1.6], ["2차전지", -0.05, 2.2], ["자동차", 0.05, 1.1], ["조선", 0.2, 1.5], ["바이오", 0.02, 1.9],
    ["금융", 0.07, 0.8], ["인터넷", -0.03, 1.4], ["화학", -0.08, 1.2], ["건설", 0.01, 1.0], ["유통", -0.02, 0.9]
  ];
  const r = rng(91), days: number[] = [];
  for (let d = 0; d <= DAYS; d++) if (weekday(d) % 6 !== 0) days.push(d);
  const market = [0];
  for (let i = 1; i < days.length; i++) market.push(market[i - 1] + 0.05 + gauss(r) * 0.7 + (i > 40 && i < 46 ? -1.1 : 0));
  const palette = ["#ff8fa3", "#f4b24a", "#3ccf9e", "#5aa2ff", "#a98bff", "#c9d1dc", "#7fd3e8", "#ffd27a", "#9ad97a", "#e3a2ff"];
  return {
    key: "stock", title: "주가 변화", kind: "surface",
    how: "업종별 누적 수익률을 면으로 펼쳤습니다. 솟은 곳(빨강)은 오른 업종·시기, 꺼진 곳(파랑)은 내린 곳입니다.",
    rows: sectors.map(([label, drift, vol], k) => {
      let v = 0;
      return {
        label, color: palette[k], unit: "%", digits: 1,
        points: days.map((d, i) => {
          if (i) v += drift + 0.55 * (market[i] - market[i - 1]) + gauss(r) * vol * 0.6;
          return { d, v, raw: v };
        })
      };
    })
  };
}

/* 2. 공시 패턴: 공시 현황 데이터를 주 단위·유형 묶음별 건수로 */
export function disclosureLayer(json: any): Layer {
  const offset = dayOf(json.start);
  const G = json.groups as { label: string; color: string }[];
  const W = Math.ceil((DAYS + 1) / 7);
  const cnt = G.map(() => new Array(W).fill(0));
  for (const it of json.items as any[]) {
    const d = it[0] + offset;
    if (d < 0 || d > DAYS) continue;
    cnt[json.types[it[2]].g][Math.floor(d / 7)]++;
  }
  return {
    key: "disc", title: "공시 패턴", kind: "bars", barDays: 7,
    how: "한 주 동안 들어온 공시 건수를 유형 묶음별 막대로 세웠습니다. 막대가 높을수록 그 주에 그 유형 공시가 몰렸다는 뜻입니다.",
    rows: G.map((g, k) => ({
      label: g.label, color: g.color, unit: "건", digits: 0,
      points: cnt[k].map((n, w) => ({ d: w * 7 + 3, v: n, raw: n }))
    }))
  };
}

/* 3. 거시경제: Index Report 지표를 기간 안 최소~최대로 맞춘 선 */
export function macroLayer(MACRO: any): Layer {
  const pick: [string, string, string, number, string][] = [
    // [리포트 id, 시리즈 이름, 단위, 소수, 색]
    ["r0", "한국 기준금리", "%", 2, "#5aa2ff"], ["r0", "미국 기준금리(상단)", "%", 2, "#a98bff"],
    ["r3", "10년물", "%", 2, "#7fd3e8"], ["r2", "VIX", "", 1, "#ff8fa3"],
    ["r1", "S&P 500", "", 0, "#3ccf9e"], ["r5", "원/달러", "원", 1, "#f4b24a"], ["r4", "원유", "", 2, "#c9d1dc"]
  ];
  const dates: string[] = MACRO.dates;
  const idx = dates.map((x, i) => [dayOf(x), i]).filter(([d]) => d >= 0 && d <= DAYS);
  const rows: Row[] = [];
  for (const [rid, name, unit, digits, color] of pick) {
    const rep = MACRO.reports.find((r: any) => r.id === rid);
    const s = rep && rep.series.find((x: any) => x.name === name);
    if (!s) continue;
    const vals = idx.map(([, i]) => s.data[i] as number);
    const mn = Math.min(...vals), mx = Math.max(...vals), span = mx - mn || 1;
    rows.push({
      label: name === "10년물" ? "미국 10년물" : name, color, unit, digits,
      points: idx.map(([d], k) => ({ d, v: mx === mn ? 0.5 : (vals[k] - mn) / span, raw: vals[k] }))
    });
  }
  return {
    key: "macro", title: "거시경제", kind: "lines",
    how: "단위가 다른 지표를 기간 안 가장 낮은 값 = 바닥, 가장 높은 값 = 꼭대기로 맞춰 나란히 놓았습니다. 실제 값은 오른쪽 읽기 패널에 나옵니다.",
    rows
  };
}

/** day 시점에 가장 가까운 과거 값 */
export function valueAt(row: Row, d: number, barDays?: number): Point | null {
  let best: Point | null = null;
  for (const p of row.points) {
    const from = barDays ? p.d - Math.floor(barDays / 2) : p.d;
    if (from <= d) best = p; else break;
  }
  return best;
}

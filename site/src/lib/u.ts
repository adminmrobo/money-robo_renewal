import types from "../data/types.json";

const BASE = import.meta.env.BASE_URL.endsWith("/") ? import.meta.env.BASE_URL : import.meta.env.BASE_URL + "/";
/** 배포 위치(base)를 붙인 주소 */
export const u = (p = "") => BASE + p.replace(/^\//, "");
export const typeOf = (k: string) => (types as Record<string, { label: string; group: string }>)[k] ?? { label: k, group: "기타" };
export const md = (t: string) => { const [, m, d] = t.slice(0, 10).split("-"); return `${+m}월 ${+d}일`; };
export const hm = (t: string) => t.slice(11, 16);
export const fmt = (n: number) => n.toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const pct = (n: number) => (n > 0 ? "+" : "") + n.toFixed(2) + "%";
export const dir = (n: number) => (n > 0 ? "up" : n < 0 ? "down" : "flat");
export const byTimeDesc = <T extends { data: { time: string } }>(a: T, b: T) => b.data.time.localeCompare(a.data.time);
export function spark(arr: number[], w = 72, h = 22) {
  const mn = Math.min(...arr), mx = Math.max(...arr), r = mx - mn || 1;
  const pts = arr.map((v, i) => `${(i / (arr.length - 1)) * w},${h - ((v - mn) / r) * (h - 4) - 2}`).join(" ");
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
}

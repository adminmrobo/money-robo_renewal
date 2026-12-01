/*
 * 3D 공통 데모 — 장면
 * 공통 규칙: 가로(x) = 날짜, 깊이(z) = 항목(업종·공시 묶음·지표), 높이(y) = 값
 * 공통 조작: 끌어서 돌리기·휠 확대, 시점 막대(재생), 보는 각도, 읽기 패널, 마우스 올리면 값
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { DAYS, dateOf, stockLayer, disclosureLayer, macroLayer, valueAt, type Layer, type Row } from "./market3d-data";

const XS = 0.9;
const xOf = (d: number) => (d - DAYS / 2) * XS;
type Placed = { layer: Layer; z0: number; z1: number; H: number; yOf: (row: Row, v: number) => number };

export async function mountMarket3D(root: HTMLElement) {
  const $ = (s: string) => root.querySelector(s) as HTMLElement;
  const stage = $(".m3-stage"), panel = $(".m3-read"), tip = $(".m3-tip"), slider = $(".m3-time") as HTMLInputElement, out = $(".m3-date");

  // WebGL 확인
  const test = document.createElement("canvas");
  if (!(test.getContext("webgl2") || test.getContext("webgl"))) { stage.innerHTML = '<p class="m3-fallback">이 브라우저에서는 3D 화면을 열 수 없습니다. 최신 Chrome·Edge·Safari에서 열어 주세요.</p>'; return; }

  const disc = await fetch(root.dataset.disc!).then(r => r.json());
  const LAYERS: Record<string, Layer> = { stock: stockLayer(), disc: disclosureLayer(disc), macro: macroLayer((window as any).MACRO) };

  /* 렌더러 */
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  stage.appendChild(renderer.domElement);
  const labels = new CSS2DRenderer();
  labels.domElement.className = "m3-labels";
  stage.appendChild(labels.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0c1a33");
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 1000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 30; controls.maxDistance = 260;
  scene.add(new THREE.AmbientLight(0xffffff, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(30, 80, 60); scene.add(sun);

  let world = new THREE.Group(); scene.add(world);
  let placed: Placed[] = [], pickables: THREE.Object3D[] = [], timePlane: THREE.Mesh, timeEdge: THREE.Line;
  let zMin = -20, zMax = 20, yTop = 22;

  const label = (text: string, cls: string, x: number, y: number, z: number) => {
    const el = document.createElement("div"); el.className = "m3-l " + cls; el.textContent = text;
    const o = new CSS2DObject(el); o.position.set(x, y, z); world.add(o); return o;
  };

  function place(keys: string[]) {
    const overlay = keys.length > 1;
    const bands: [number, number][] = overlay ? [[-36, -16], [-11, 11], [16, 36]] : [[-22, 22]];
    return keys.map((k, i) => {
      const layer = LAYERS[k], [z0, z1] = bands[i], H = overlay ? 13 : 24;
      let yOf: Placed["yOf"];
      if (layer.kind === "surface") {
        const m = Math.max(...layer.rows.flatMap(r => r.points.map(p => Math.abs(p.v)))) || 1;
        yOf = (_r, v) => H * 0.5 + (v / m) * H * 0.48;
      } else if (layer.kind === "bars") {
        const m = Math.max(...layer.rows.flatMap(r => r.points.map(p => p.v))) || 1;
        yOf = (_r, v) => (v / m) * H;
      } else yOf = (_r, v) => 0.6 + v * (H - 0.6);
      return { layer, z0, z1, H, yOf };
    });
  }
  const zRow = (p: Placed, i: number) => p.layer.rows.length === 1 ? (p.z0 + p.z1) / 2 : p.z0 + (i / (p.layer.rows.length - 1)) * (p.z1 - p.z0);

  /* 공통 바닥: 월 눈금, 시점 면 */
  function floor() {
    const x0 = xOf(0) - 2, x1 = xOf(DAYS) + 2;
    const grid = new THREE.LineBasicMaterial({ color: 0x223453 });
    const pts: THREE.Vector3[] = [];
    for (let d = 0; d <= DAYS; d++) {
      const iso = dateOf(d);
      if (iso.endsWith(".01") || d === 0) {
        pts.push(new THREE.Vector3(xOf(d), 0, zMin - 3), new THREE.Vector3(xOf(d), 0, zMax + 3));
        label(iso.slice(5, 7).replace(/^0/, "") + "월", "m3-month", xOf(d), 0, zMax + 6);
      }
    }
    pts.push(new THREE.Vector3(x0, 0, zMin - 3), new THREE.Vector3(x1, 0, zMin - 3), new THREE.Vector3(x0, 0, zMax + 3), new THREE.Vector3(x1, 0, zMax + 3));
    world.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), grid));
    const base = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, zMax - zMin + 6), new THREE.MeshBasicMaterial({ color: 0x10233f, side: THREE.DoubleSide }));
    base.rotation.x = -Math.PI / 2; base.position.set((x0 + x1) / 2, -0.05, (zMin + zMax) / 2); world.add(base);
    label("날짜 →", "m3-axis", x1 + 4, 0, zMax + 6);
    // 시점 면
    timePlane = new THREE.Mesh(new THREE.PlaneGeometry(zMax - zMin + 6, yTop + 4), new THREE.MeshBasicMaterial({ color: 0xf4b24a, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }));
    timePlane.rotation.y = Math.PI / 2; timePlane.position.set(0, (yTop + 4) / 2, (zMin + zMax) / 2); world.add(timePlane);
    timeEdge = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, zMin - 3), new THREE.Vector3(0, 0, zMax + 3), new THREE.Vector3(0, yTop + 4, zMax + 3)]), new THREE.LineBasicMaterial({ color: 0xf4b24a }));
    world.add(timeEdge);
  }

  /* 층별 그리기 */
  function drawSurface(p: Placed) {
    const rows = p.layer.rows, cols = rows[0].points.length;
    const pos = new Float32Array(rows.length * cols * 3), col = new Float32Array(rows.length * cols * 3);
    const m = Math.max(...rows.flatMap(r => r.points.map(q => Math.abs(q.v)))) || 1;
    const up = new THREE.Color("#ff4d63"), dn = new THREE.Color("#3d8bff"), mid = new THREE.Color("#55627a"), c = new THREE.Color();
    rows.forEach((r, i) => r.points.forEach((q, j) => {
      const k = (i * cols + j) * 3;
      pos[k] = xOf(q.d); pos[k + 1] = p.yOf(r, q.v); pos[k + 2] = zRow(p, i);
      const f = Math.min(1, Math.abs(q.v) / m); c.copy(mid).lerp(q.v >= 0 ? up : dn, Math.pow(f, 0.7));
      col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
    }));
    const idx: number[] = [];
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j, b = a + 1, d = a + cols, e = d + 1; idx.push(a, d, b, b, d, e);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.93 }));
    mesh.userData = { pick: (hit: THREE.Intersection) => { const a = hit.face!.a; return { p, row: rows[Math.floor(a / cols)], pt: rows[Math.floor(a / cols)].points[a % cols] }; } };
    world.add(mesh); pickables.push(mesh);
    rows.forEach((r, i) => {
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(r.points.map(q => new THREE.Vector3(xOf(q.d), p.yOf(r, q.v) + 0.06, zRow(p, i)))), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }));
      world.add(line);
    });
    // 0% 기준선
    const zero = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(xOf(DAYS) + 1, p.yOf(rows[0], 0), p.z0), new THREE.Vector3(xOf(DAYS) + 1, p.yOf(rows[0], 0), p.z1)]), new THREE.LineBasicMaterial({ color: 0xc9d1dc }));
    world.add(zero); label("0%", "m3-axis", xOf(DAYS) + 2.5, p.yOf(rows[0], 0), p.z1 + 1);
  }
  function drawBars(p: Placed) {
    const rows = p.layer.rows, n = rows.reduce((s, r) => s + r.points.length, 0);
    const gap = rows.length > 1 ? (p.z1 - p.z0) / (rows.length - 1) : 4;
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.95 }), n);
    const mtx = new THREE.Matrix4(), map: { row: Row; pt: any }[] = [];
    let k = 0;
    rows.forEach((r, i) => r.points.forEach(q => {
      const h = Math.max(0.15, p.yOf(r, q.v));
      mtx.compose(new THREE.Vector3(xOf(q.d), h / 2, zRow(p, i)), new THREE.Quaternion(), new THREE.Vector3((p.layer.barDays || 7) * XS * 0.78, h, gap * 0.62));
      mesh.setMatrixAt(k, mtx); mesh.setColorAt(k, new THREE.Color(r.color)); map.push({ row: r, pt: q }); k++;
    }));
    mesh.userData = { pick: (hit: THREE.Intersection) => ({ p, ...map[hit.instanceId!] }) };
    world.add(mesh); pickables.push(mesh);
  }
  function drawLines(p: Placed) {
    const rows = p.layer.rows, n = rows.reduce((s, r) => s + r.points.length, 0);
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshLambertMaterial(), n);
    const mtx = new THREE.Matrix4(), map: { row: Row; pt: any }[] = [];
    let k = 0;
    rows.forEach((r, i) => {
      const z = zRow(p, i), col = new THREE.Color(r.color);
      const pts = r.points.map(q => new THREE.Vector3(xOf(q.d), p.yOf(r, q.v), z));
      world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: col })));
      // 바닥까지 내려오는 막(입체감)
      const pos: number[] = [];
      for (let j = 0; j < pts.length - 1; j++) {
        const a = pts[j], b = pts[j + 1];
        pos.push(a.x, a.y, z, a.x, 0, z, b.x, b.y, z, b.x, b.y, z, a.x, 0, z, b.x, 0, z);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      world.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })));
      r.points.forEach((q, j) => { mtx.makeTranslation(pts[j].x, pts[j].y, z); dots.setMatrixAt(k, mtx); dots.setColorAt(k, col); map.push({ row: r, pt: q }); k++; });
    });
    dots.userData = { pick: (hit: THREE.Intersection) => ({ p, ...map[hit.instanceId!] }) };
    world.add(dots); pickables.push(dots);
  }

  /* 모드 전환 */
  let keys: string[] = ["stock"];
  function build(k: string[]) {
    keys = k;
    scene.remove(world); world.traverse((o: any) => { o.geometry?.dispose?.(); o.material?.dispose?.(); if (o instanceof CSS2DObject) o.element.remove(); });
    world = new THREE.Group(); scene.add(world); pickables = [];
    placed = place(keys);
    zMin = Math.min(...placed.map(p => p.z0)); zMax = Math.max(...placed.map(p => p.z1)); yTop = Math.max(...placed.map(p => p.H));
    floor();
    placed.forEach(p => {
      if (p.layer.kind === "surface") drawSurface(p); else if (p.layer.kind === "bars") drawBars(p); else drawLines(p);
      if (keys.length === 1) p.layer.rows.forEach((r, i) => label(r.label, "m3-row", xOf(DAYS) + 4, 0.2, zRow(p, i)).element.style.setProperty("--c", r.color));
      if (keys.length > 1) label(p.layer.title, "m3-band", xOf(0) - 6, p.H * 0.6, (p.z0 + p.z1) / 2);
    });
    $(".m3-how").textContent = keys.length > 1
      ? "같은 날짜 축 위에 거시경제(뒤) · 주가 변화(가운데) · 공시 패턴(앞)을 나란히 놓았습니다. 시점 막대를 움직이면 같은 날의 세 데이터를 한 번에 읽습니다."
      : LAYERS[keys[0]].how;
    view(currentView, false); setTime(t);
  }

  /* 읽기 패널 */
  let t = DAYS;
  function fmt(v: number, digits: number) { return v.toLocaleString("ko-KR", { minimumFractionDigits: digits, maximumFractionDigits: digits }); }
  function setTime(d: number) {
    t = Math.max(0, Math.min(DAYS, d));
    timePlane.position.x = xOf(t); timeEdge.position.x = xOf(t);
    slider.value = String(Math.round(t)); out.textContent = dateOf(t);
    const blocks = placed.map(p => {
      const L = p.layer;
      const items = L.rows.map(r => {
        const q = valueAt(r, t, L.barDays); if (!q) return "";
        const val = L.key === "stock" ? `<b class="${q.raw >= 0 ? "up" : "down"}">${q.raw >= 0 ? "+" : ""}${fmt(q.raw, 1)}%</b>`
          : `<b>${fmt(q.raw, r.digits)}${r.unit}</b>`;
        return `<li><i style="background:${r.color}"></i><span>${r.label}</span>${val}</li>`;
      }).join("");
      const sub = L.key === "stock" ? "기간 시작 대비 누적 수익률" : L.key === "disc" ? "그 주 공시 건수" : "그 날짜의 최근 값";
      return `<section><h3>${L.title}</h3><p>${sub}</p><ul>${items}</ul></section>`;
    }).join("");
    panel.innerHTML = `<div class="m3-when">${dateOf(t)}</div>${summary()}${blocks}`;
  }
  const ga = (w: string) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? "이" : "가"; };
  function summary() {
    const parts: string[] = [];
    for (const p of placed) {
      const L = p.layer, vals = L.rows.map(r => ({ r, q: valueAt(r, t, L.barDays) })).filter(x => x.q) as { r: Row; q: any }[];
      if (!vals.length) continue;
      if (L.key === "stock") { const s = [...vals].sort((a, b) => b.q.raw - a.q.raw); parts.push(`업종 중 ${s[0].r.label}${ga(s[0].r.label)} 가장 많이 올랐고(${s[0].q.raw >= 0 ? "+" : ""}${s[0].q.raw.toFixed(1)}%), ${s[s.length - 1].r.label}${ga(s[s.length - 1].r.label)} 가장 약했습니다(${s[s.length - 1].q.raw.toFixed(1)}%).`); }
      if (L.key === "disc") { const s = [...vals].sort((a, b) => b.q.raw - a.q.raw); const tot = vals.reduce((a, b) => a + b.q.raw, 0); parts.push(`그 주 공시는 ${tot.toLocaleString()}건, 가장 많은 묶음은 ${s[0].r.label}(${s[0].q.raw}건)입니다.`); }
      if (L.key === "macro") { const v = vals.find(x => x.r.label === "VIX"), fx = vals.find(x => x.r.label === "원/달러"); if (v && fx) parts.push(`VIX ${v.q.raw.toFixed(1)}, 원/달러 ${fx.q.raw.toLocaleString("ko-KR", { maximumFractionDigits: 1 })}원입니다.`); }
    }
    return parts.length ? `<p class="m3-sum">${parts.join(" ")}</p>` : "";
  }

  /* 보는 각도 */
  const VIEWS: Record<string, [number, number, number]> = { tilt: [62, 58, 92], front: [0, 22, 120], top: [0, 150, 0.1], side: [140, 26, 0] };
  let currentView = "tilt";
  function view(name: string, animate = true) {
    currentView = name;
    const span = (keys.length > 1 ? 1.25 : 1) * (camera.aspect < 1 ? 1.7 : camera.aspect < 1.2 ? 1.15 : 1), [x, y, z] = VIEWS[name];
    const target = new THREE.Vector3(x * span + 8, y * span, z * span), look = new THREE.Vector3(8, yTop * 0.35, 0);
    if (!animate) { camera.position.copy(target); controls.target.copy(look); return; }
    const from = camera.position.clone(), lf = controls.target.clone(), t0 = performance.now();
    (function step(now: number) {
      const k = Math.min(1, (now - t0) / 700), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.position.lerpVectors(from, target, e); controls.target.lerpVectors(lf, look, e);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
    root.querySelectorAll<HTMLButtonElement>("[data-view]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === name)));
  }

  /* 마우스: 값 보기 */
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  renderer.domElement.addEventListener("pointermove", e => {
    const r = renderer.domElement.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    if (!hit) { tip.style.display = "none"; return; }
    const info = (hit.object.userData as any).pick(hit), L = info.p.layer as Layer, q = info.pt;
    const val = L.key === "stock" ? `${q.raw >= 0 ? "+" : ""}${q.raw.toFixed(1)}%` : `${fmt(q.raw, info.row.digits)}${info.row.unit}`;
    const when = L.barDays ? `${dateOf(q.d - 3)} 주` : dateOf(q.d);
    tip.innerHTML = `<b>${info.row.label}</b> ${val}<br><span>${L.title} · ${when}</span>`;
    tip.style.display = "block"; tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 220) + "px"; tip.style.top = (e.clientY - r.top + 14) + "px";
  });
  renderer.domElement.addEventListener("pointerleave", () => (tip.style.display = "none"));

  /* 재생 */
  let playing = false, last = 0;
  const playBtn = $(".m3-play");
  function loop(now: number) {
    if (playing) {
      if (last) setTime(t + (now - last) / 1000 * (DAYS / 14));
      if (t >= DAYS) { playing = false; playBtn.textContent = "다시 재생"; }
    }
    last = playing ? now : 0;
    controls.update(); renderer.render(scene, camera); labels.render(scene, camera);
    requestAnimationFrame(loop);
  }
  playBtn.addEventListener("click", () => {
    if (playing) { playing = false; playBtn.textContent = "재생"; return; }
    if (t >= DAYS) setTime(0);
    playing = true; playBtn.textContent = "일시정지";
  });
  slider.max = String(DAYS);
  slider.addEventListener("input", () => { playing = false; playBtn.textContent = "재생"; setTime(+slider.value); });
  root.querySelectorAll<HTMLButtonElement>("[data-view]").forEach(b => b.addEventListener("click", () => view(b.dataset.view!)));
  root.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach(b => b.addEventListener("click", () => {
    root.querySelectorAll("[data-mode]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    build(b.dataset.mode === "all" ? ["macro", "stock", "disc"] : [b.dataset.mode!]);
  }));

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h); labels.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); if (placed.length) view(currentView, false);
  }
  new ResizeObserver(resize).observe(stage); resize();
  const start = new URLSearchParams(location.search).get("mode");
  const first = root.querySelector<HTMLButtonElement>(`[data-mode="${start || "all"}"]`) || root.querySelector<HTMLButtonElement>("[data-mode]")!;
  first.click();
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setTime(0); playing = true; playBtn.textContent = "일시정지"; }
  requestAnimationFrame(loop);
}

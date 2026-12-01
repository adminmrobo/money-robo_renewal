/* 공통 화면 도우미: 메뉴·바닥글 그리기, 선 차트(마우스를 올리면 값 표시) */
window.MRP = (function () {
  const MENU = [
    { key: "news", label: "공시뉴스", href: "../../drafts/a-portal/" },
    { key: "macro", label: "시장", href: "../macro/" },
    { key: "ant", label: "개미의 주판", href: "../ant-abacus/", isNew: true },
    { key: "coin", label: "코인의 주판", href: "../coin-abacus/", isNew: true },
    { key: "four", label: "4stocks!", href: "../4stocks/", isNew: true },
    { key: "corp", label: "기업", href: "#" },
    { key: "insight", label: "인사이트", href: "#" },
    { key: "about", label: "머니로보 소개", href: "#" }
  ];
  const COLORS = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)"];

  function shell(active, mockNote) {
    document.body.insertAdjacentHTML("afterbegin", `
      <div class="mock-bar"><div class="wrap"><span>리뉴얼 목업 · 공통 화면 — ${mockNote}</span><a href="../../index.html">시안 목록으로</a></div></div>
      <header class="site"><div class="wrap"><a class="logo" href="../../drafts/a-portal/">머니로보</a>
        <nav aria-label="주 메뉴"><ul>${MENU.map(m => `<li><a href="${m.href}" class="${m.isNew ? "new" : ""}" ${m.key === active ? 'aria-current="page"' : ""}>${m.label}</a></li>`).join("")}</ul></nav></div></header>`);
    document.body.insertAdjacentHTML("beforeend", `
      <footer class="site-foot"><div class="wrap">
        <p>개미의 주판®, 코인의 주판®, 4stocks!®는 등록상표입니다.</p>
        <p>(주)엠로보 · 발행인·편집인 안상선 · 등록일 2019-05-21 · 이 페이지의 정보는 투자 권유가 아니며, 투자 판단과 책임은 투자자 본인에게 있습니다.</p>
      </div></footer>`);
  }

  const fmt = (v, d = 2) => v == null ? "–" : v.toLocaleString("ko-KR", { minimumFractionDigits: d, maximumFractionDigits: d });

  /**
   * lineChart(el, { dates, series:[{name,data,step}], unit, rebase, zero, height, digits })
   * rebase: 첫 값을 100으로 맞춰 서로 다른 단위의 지수를 한 그림에 비교
   */
  function lineChart(el, o) {
    const W = 760, H = o.height || 280, P = { l: 48, r: 14, t: 12, b: 28 };
    const dates = o.dates, n = dates.length;
    const ser = o.series.map((s, i) => {
      const base = s.data[0];
      return { ...s, color: s.color || COLORS[i % 4], plot: o.rebase ? s.data.map(v => +(v / base * 100).toFixed(2)) : s.data };
    });
    let all = ser.flatMap(s => s.plot); if (o.zero) all = all.concat([0]);
    let mn = Math.min(...all), mx = Math.max(...all); const pad = (mx - mn) * 0.08 || 1; mn -= pad; mx += pad;
    const x = i => P.l + (i / (n - 1)) * (W - P.l - P.r), y = v => P.t + (1 - (v - mn) / (mx - mn)) * (H - P.t - P.b);
    const ticks = 4, yt = Array.from({ length: ticks + 1 }, (_, k) => mn + (mx - mn) * k / ticks);
    const d = o.digits ?? (mx - mn > 50 ? 0 : 2);
    const path = s => s.plot.map((v, i) => {
      if (i === 0) return `M${x(0)},${y(v)}`;
      return s.step ? `H${x(i)}V${y(v)}` : `L${x(i)},${y(v)}`;
    }).join("");
    const xl = [0, Math.floor((n - 1) / 2), n - 1];
    el.classList.add("chart");
    el.innerHTML = `
      ${ser.length > 1 || o.legend ? `<div class="legend">${ser.map(s => `<span style="--c:${s.color}">${s.name}</span>`).join("")}${o.rebase ? `<span style="--c:transparent" class="caption">시작일 = 100</span>` : ""}</div>` : ""}
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label || ser.map(s => s.name).join(", ")} 추이">
        ${yt.map(v => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}" stroke="#eef1f5"/><text x="${P.l - 8}" y="${y(v) + 4}" font-size="11" text-anchor="end" fill="#607089">${fmt(v, d)}</text>`).join("")}
        ${o.zero && mn < 0 ? `<line x1="${P.l}" x2="${W - P.r}" y1="${y(0)}" y2="${y(0)}" stroke="#9aa6b8" stroke-dasharray="4 3"/>` : ""}
        ${xl.map(i => `<text x="${x(i)}" y="${H - 8}" font-size="11" fill="#607089" text-anchor="${i === 0 ? "start" : i === n - 1 ? "end" : "middle"}">${dates[i]}</text>`).join("")}
        ${ser.map(s => `<path d="${path(s)}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round"/>`).join("")}
        <line class="cur" y1="${P.t}" y2="${H - P.b}" stroke="#9aa6b8" visibility="hidden"/>
        ${ser.map((s, k) => `<circle class="dot" data-k="${k}" r="4" fill="#fff" stroke="${s.color}" stroke-width="2" visibility="hidden"/>`).join("")}
        <rect x="${P.l}" y="${P.t}" width="${W - P.l - P.r}" height="${H - P.t - P.b}" fill="transparent"/>
      </svg><div class="tip"></div>`;
    const svg = el.querySelector("svg"), tip = el.querySelector(".tip"), cur = svg.querySelector(".cur"), dots = svg.querySelectorAll(".dot");
    function show(i) {
      cur.setAttribute("x1", x(i)); cur.setAttribute("x2", x(i)); cur.setAttribute("visibility", "visible");
      dots.forEach((c, k) => { c.setAttribute("cx", x(i)); c.setAttribute("cy", y(ser[k].plot[i])); c.setAttribute("visibility", "visible"); });
      tip.innerHTML = `<b>${dates[i]}</b>` + ser.map(s => `<div><i style="--c:${s.color}"></i>${s.name} ${fmt(s.data[i], o.digits ?? 2)}${o.unit || ""}</div>`).join("");
      const r = svg.getBoundingClientRect(), px = x(i) / W * r.width;
      tip.style.display = "block";
      tip.style.left = Math.min(Math.max(0, px + 12), r.width - tip.offsetWidth) + "px";
      tip.style.top = (svg.offsetTop + 8) + "px";
    }
    function hide() { cur.setAttribute("visibility", "hidden"); dots.forEach(c => c.setAttribute("visibility", "hidden")); tip.style.display = "none"; }
    svg.addEventListener("pointermove", e => {
      const r = svg.getBoundingClientRect(), vx = (e.clientX - r.left) / r.width * W;
      show(Math.round(Math.min(n - 1, Math.max(0, (vx - P.l) / (W - P.l - P.r) * (n - 1)))));
    });
    svg.addEventListener("pointerleave", hide);
  }

  return { shell, lineChart, fmt, COLORS };
})();

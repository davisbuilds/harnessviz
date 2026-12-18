(function () {
  "use strict";

  const C = window.FilmCore, M = window.FilmModel;
  if (!M) return;
  const { mix, esc } = C;
  const TAU = Math.PI * 2;
  const STAGES = M.D.loopStages;

  const hn = (c) => '<span class="hn">' + esc(M.HS[c.h].name) + "</span>";

  function miniLoop(pen, c, x0, at, alpha) {
    if (alpha <= 0) return;
    const P = pen.pal, r = 17, x = x0 + r, y = c.H * (c.portrait ? 0.045 : 0.075);
    const i0 = Math.floor(at), f = at - i0;
    pen.a(alpha, () => {
      pen.dot(x, y, r, { stroke: P.rule, lw: 1.5 });
      STAGES.forEach((s, i) => {
        const a = -Math.PI / 2 + (i / STAGES.length) * TAU;
        const on = i === i0 ? 1 - f : i === i0 + 1 ? f : 0;
        pen.dot(x + r * Math.cos(a), y + r * Math.sin(a), 2.2 + on * 2.6, { fill: mix(P.ink3, P.gold, on), glow: on > 0.5 ? P.gold : null, blur: 10 });
      });
      const st = STAGES[Math.round(at)];
      pen.text("STEP " + (Math.round(at) + 1) + " · " + st.label.toUpperCase(), x + r + 14, y + 1, { size: 10.5, ls: 2, color: P.ink3, base: "middle" });
    });
  }

  function person(pen, x, y, s, color) {
    const c = pen.ctx;
    pen.dot(x, y - s * 0.42, s * 0.36, { stroke: color, lw: 2 });
    c.beginPath();
    c.arc(x, y + s * 0.78, s * 0.72, Math.PI, TAU);
    c.closePath();
    c.strokeStyle = color;
    c.lineWidth = 2;
    c.stroke();
  }
  function reviewer(pen, x, y, s, color) {
    const P = pen.pal;
    pen.dot(x, y, s, { stroke: color, lw: 2 });
    pen.dot(x, y, s * 0.28, { fill: P.gold, glow: P.gold, blur: 14 });
  }
  function handoff(pen, x, y, s, color) {
    pen.dot(x, y, s, { stroke: color, lw: 2, dash: [4, 5] });
    pen.line(x - s * 0.45, y, x + s * 0.45, y, { color, lw: 2 });
    pen.line(x + s * 0.12, y - s * 0.32, x + s * 0.45, y, { color, lw: 2 });
    pen.line(x + s * 0.12, y + s * 0.32, x + s * 0.45, y, { color, lw: 2 });
  }

  window.FilmParts = { hn, miniLoop, person, reviewer, handoff };
})();

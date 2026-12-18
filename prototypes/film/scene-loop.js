(function () {
  "use strict";

  const C = window.FilmCore, M = window.FilmModel;
  if (!M) return;
  const { hn } = window.FilmParts;
  const { lerp, clamp, E, rgba, mix, mixHex, bez, along, tour, esc, word } = C;
  const TAU = Math.PI * 2;
  const STAGES = M.D.loopStages;
  const N = STAGES.length;
  const MODEL_AT = Math.max(0, STAGES.findIndex((s) => s.id === "sample"));
  const PILLS = [34, 52, 28, 44, 60, 30, 46];

  function geo(c) {
    if (!c.portrait) {
      const cy = c.H * 0.47;
      return { model: [c.W * 0.2, cy], harness: [c.W * 0.52, cy], machine: [c.W * 0.82, cy], ux: 1, uy: 0, r: 60, ring: [c.W * 0.5, cy], R: Math.min(c.H * 0.3, 260) };
    }
    return { model: [c.W * 0.5, c.H * 0.15], harness: [c.W * 0.5, c.H * 0.46], machine: [c.W * 0.5, c.H * 0.78], ux: 0, uy: 1, r: 62, ring: [c.W * 0.5, c.H * 0.26], R: Math.min(c.W * 0.24, c.H * 0.17) };
  }

  function arrow(pen, x, y, ang, color, size) {
    const s = size || 9, c = pen.ctx;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - s * Math.cos(ang - 0.42), y - s * Math.sin(ang - 0.42));
    c.lineTo(x - s * Math.cos(ang + 0.42), y - s * Math.sin(ang + 0.42));
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }

  function tag(pen, c, g, at, text, alpha) {
    const o = { size: 12, ls: 2.4, color: pen.pal.ink2, alpha };
    if (c.portrait) pen.text(text, at[0] + 96, at[1], Object.assign(o, { base: "middle" }));
    else pen.text(text, at[0], at[1] - 100, Object.assign(o, { align: "center" }));
  }

  function chip(pen, cx, cy, text, color, alpha, scale) {
    const k = scale == null ? 1 : scale;
    if (alpha <= 0 || k <= 0.02) return;
    const o = { size: 15 * k, weight: 500, color, align: "center", base: "middle" };
    const w = pen.measure(text, o) + 30 * k * pen.fs, h = 36 * k * pen.fs;
    pen.a(alpha, () => {
      pen.box(cx - w / 2, cy - h / 2, w, h, { r: h / 2, fill: pen.pal.bg, stroke: color, lw: 1.6 });
      pen.text(text, cx, cy + 1, o);
    });
  }

  function arcBack(g, c) {
    const h = g.harness, m = g.model;
    if (!c.portrait) { const d = c.H * 0.27; return [h[0], h[1] + 78, h[0] - 40, h[1] + d, m[0] + 40, m[1] + d, m[0], m[1] + g.r + 6]; }
    const d = c.W * 0.36;
    return [h[0] - 78, h[1], h[0] - d, h[1] - 40, m[0] - d, m[1] + 40, m[0] - g.r - 6, m[1]];
  }

  const between = (a, b) => (u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  function homeward(g, c) {
    const arc = arcBack(g, c), points = [g.harness];
    for (let i = 0; i <= 32; i++) points.push(bez(arc, i / 32));
    return along(points.concat([g.model]));
  }
  function circuit(g, c) {
    const m = g.model, h = g.harness, k = g.machine;
    return tour([
      { rest: 0.7, move: 1.3, at: between(m, h) },
      { rest: 0.35, move: 1.2, at: between(h, k) },
      { rest: 0.7, move: 1.2, at: between(k, h) },
      { rest: 0.35, move: 2, at: homeward(g, c) },
    ]);
  }
  function orbit(g) {
    return tour(STAGES.map((s, i) => ({
      rest: i === MODEL_AT ? 1.1 : 0.4, move: 0.7,
      at: (u) => { const q = -Math.PI / 2 + ((i + u) / N) * TAU; return [g.ring[0] + g.R * Math.cos(q), g.ring[1] + g.R * Math.sin(q)]; },
    })));
  }
  function near(q, at, reach) {
    return q ? E.io(clamp(1 - Math.hypot(q[0] - at[0], q[1] - at[1]) / reach)) : 0;
  }

  function nodeAt(g, i) {
    const a = -Math.PI / 2 + (i / N) * TAU;
    return [g.ring[0] + g.R * Math.cos(a), g.ring[1] + g.R * Math.sin(a), a];
  }

  function stepLabel(steps) {
    return steps.length ? steps.map((s) => s.label).join(" + ") : "none";
  }

  function draw(pen, k, c) {
    const P = pen.pal, g = geo(c), fs = pen.fs;
    const m = g.model, h = g.harness, mc = g.machine;

    const title = 1 - k.e(1, 0, 0.3);
    pen.a(k.e(0, 0, 0.7) * title, () => {
      pen.text("One turn", c.W / 2, c.H * 0.43, { font: "serif", size: c.portrait ? 62 : 104, align: "center", color: P.ink });
      pen.text("HOW AN AGENT HARNESS WORKS", c.W / 2, c.H * 0.43 + 58 * fs, { size: 12, ls: 3.2, align: "center", color: P.ink2 });
      pen.text(word(M.ORDER.length).toUpperCase() + " HARNESSES, READ FROM THEIR SOURCE", c.W / 2, c.H * 0.43 + 82 * fs, { size: 12, ls: 3.2, align: "center", color: P.ink3 });
    });

    const toRing = k.e(5, 0, 0.45);
    const actors = 1 - toRing;

    if (k.p(1) > 0 && actors > 0) {
      pen.a(actors, () => {
        const run = k.after(4), path = circuit(g, c), here = run > 0 ? path(run) : null, on = E.io(clamp(run / 0.4));
        const mp = k.e(1, 0.15, 0.5);
        pen.ctx.beginPath();
        pen.ctx.arc(m[0], m[1], g.r, -Math.PI / 2, -Math.PI / 2 + TAU * mp);
        pen.ctx.strokeStyle = P.ink; pen.ctx.lineWidth = 2; pen.ctx.stroke();
        pen.dot(m[0], m[1], g.r - 9, { fill: rgba(P.gold, 0.14 * k.e(1, 0.4, 0.7) + 0.16 * on * near(here, m, 110)) });
        pen.dot(m[0], m[1], 7, { fill: rgba(P.gold, k.e(1, 0.4, 0.7)), glow: P.gold, blur: 22 });
        tag(pen, c, g, m, "MODEL", k.e(1, 0.45, 0.7));

        const fuse = k.e(2, 0, 0.45), swallow = k.e(3, 0.2, 0.42);
        const span = Math.max(c.portrait ? 96 : 200, c.portrait ? h[1] - m[1] - g.r - 34 - 120 : h[0] - m[0] - g.r - 34 - 120);
        let off = 0;
        PILLS.forEach((w, i) => {
          const a = k.e(1, 0.5 + i * 0.06, 0.62 + i * 0.06), late = i >= PILLS.length - 3;
          const fade = (late ? 1 - fuse : 1) * (1 - k.e(3, 0.2, 0.45) * 0.75);
          const along = g.r + 34 + (c.portrait ? i * (span / PILLS.length) : off);
          off += (w + 10) * (span / 364);
          const ww = c.portrait ? w * 1.7 : w * (span / 364), hh = c.portrait ? 15 : 13;
          const x = c.portrait ? m[0] - ww / 2 : m[0] + along, y = c.portrait ? m[1] + along : m[1] - hh / 2;
          pen.a(a * fade, () => pen.box(x, y + (1 - a) * 8, ww, hh, { r: hh / 2, fill: late ? P.ink2 : P.ink3 }));
        });

        const call = [lerp(m[0], h[0], 0.7) * (1 - swallow) + h[0] * swallow, lerp(m[1], h[1], 0.7) * (1 - swallow) + h[1] * swallow];
        chip(pen, call[0], call[1], 'read("app.ts")', P.gold, fuse * (1 - k.e(3, 0.36, 0.44)), 1 - swallow * 0.5);

        const hp = k.e(3, 0, 0.24);
        pen.box(h[0] - 75, h[1] - 75, 150, 150, { r: 24, stroke: P.ink, lw: 2, p: hp });
        tag(pen, c, g, h, "HARNESS", k.e(3, 0.12, 0.26));
        const pulse = Math.max(k.e(3, 0.36, 0.46) * (1 - k.e(3, 0.52, 0.64)), on * near(here, h, 130));
        pen.box(h[0] - 75, h[1] - 75, 150, 150, { r: 24, fill: rgba(P.gold, 0.14 * pulse) });

        const wire = k.e(3, 0.36, 0.5);
        const hx = c.portrait ? [h[0], h[1] + 75] : [h[0] + 75, h[1]], kx = c.portrait ? [mc[0], mc[1] - 52] : [mc[0] - 75, mc[1]];
        pen.line(hx[0], hx[1], kx[0], kx[1], { color: P.ink3, p: wire, dash: [2, 7] });
        const busy = Math.max(k.e(3, 0.7, 0.75) * (1 - k.e(3, 0.78, 0.86)), on * near(here, mc, 130));
        pen.a(k.e(3, 0.36, 0.54), () => {
          pen.box(mc[0] - 75, mc[1] - 52, 150, 104, { r: 12, stroke: P.ink2, lw: 1.6, fill: rgba(P.fam.env, 0.14 * busy) });
          pen.line(mc[0] - 75, mc[1] - 26, mc[0] + 75, mc[1] - 26, { color: P.ink3, lw: 1 });
          pen.text(">_", mc[0] - 50, mc[1] + 22, { size: 24 / fs, weight: 500, color: P.fam.env });
          tag(pen, c, g, c.portrait ? mc : [mc[0], mc[1] + 22], "YOUR MACHINE", 1);
        });
        const out = k.p(3, 0.52, 0.72), back = k.p(3, 0.78, 1);
        if (out > 0 && out < 1) pen.runner((u) => between(h, mc)(E.glide(clamp(u))), out, k.p(3, 0.52, 0.55) * (1 - k.p(3, 0.69, 0.72)));
        if (back > 0) {
          const ret = E.glide(k.p(4, 0.2, 0.82));
          const pos = ret > 0 ? homeward(g, c)(ret) : between(kx, h)(E.glide(back));
          chip(pen, pos[0], pos[1], "result", P.fam.env, (1 - k.e(4, 0.8, 0.94)) * k.e(3, 0.78, 0.84), 0.9);
        }

        const line = k.e(4, 0, 0.3);
        if (line > 0) {
          const a0 = c.portrait ? [m[0], m[1] + g.r + 6] : [m[0] + g.r + 6, m[1]], a1 = c.portrait ? [h[0], h[1] - 81] : [h[0] - 81, h[1]];
          pen.a(0.55 * k.e(4, 0.7, 0.95), () => {
            pen.line(a0[0], a0[1], a1[0], a1[1], { color: P.ink2, lw: 1.5 });
            arrow(pen, a1[0], a1[1], c.portrait ? Math.PI / 2 : 0, P.ink2);
          });
          const arc = arcBack(g, c);
          pen.ctx.save();
          pen.ctx.setLineDash([900 * line, 2000]);
          pen.curve(arc, { color: P.ink2, lw: 1.5 });
          pen.ctx.restore();
          pen.ctx.setLineDash([]);
          if (line >= 1) arrow(pen, arc[6], arc[7], c.portrait ? 0.3 : -Math.PI / 2 - 0.25, P.ink2);
        }
        if (here) pen.runner(path, run, on);
      });
    }

    if (toRing > 0) {
      const own = k.e(6, 0, 0.5);
      const cx = g.ring[0], cy = g.ring[1], R = g.R;
      const spin = k.after(5), ring = orbit(g), here = spin > 0 ? ring(spin) : null;
      const glow = STAGES.map((s, i) => near(here, nodeAt(g, i), R * 0.42) * E.io(clamp(spin / 0.4)));

      c.each((hid, ha) => {
        const lk = ha >= 1 ? 1 : Math.max(0, ha * 2 - 1) / Math.max(ha, 0.001);
        pen.a(ha, () => {
          const hc = P.h[hid];
          pen.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + TAU * k.e(5, 0.1, 0.75), { color: mix(P.ink3, hc, own), lw: 2 });
          const by = M.stepsByStage(hid);
          STAGES.forEach((st, i) => {
            const q = nodeAt(g, i), a = k.e(5, 0.3 + i * 0.045, 0.5 + i * 0.045);
            if (a <= 0) return;
            const steps = by[st.id], isModel = i === MODEL_AT, on = glow[i];
            const missing = own > 0.5 && !steps.length, handed = own > 0.5 && steps.some((s) => s.delegated);
            const r = (isModel ? 13 : 8) * (0.4 + 0.6 * E.back(a)) + on * 3;
            pen.a(a, () => {
              pen.dot(q[0], q[1], r + 5, { fill: P.bg });
              if (missing) pen.dot(q[0], q[1], r, { stroke: P.ink3, dash: [3, 4] });
              else pen.dot(q[0], q[1], r, { fill: isModel ? P.gold : handed ? P.bg : mix(mixHex(P.ink2, hc, own), P.ink, on), stroke: handed ? hc : null, lw: 2, glow: isModel ? P.gold : on > 0.02 ? rgba(P.ink, on) : null, blur: isModel ? 16 + on * 14 : 16 });
            });
            const generic = st.label, mine = stepLabel(steps);
            const title = own > 0.5 ? (steps.length ? mine : st.label + ": no step") : generic;
            pen.hit(q[0] - 26, q[1] - 26, 52, 52, {
              id: "stage-" + i, title,
              text: own > 0.5 && steps.length ? steps.map((s) => s.detail).join(" ") : st.description,
              foot: own > 0.5 && steps.length ? st.label + " · " + steps[0].confidence + (handed ? " · handed to another agent" : "") : "stage " + (i + 1) + " of " + N,
            });
            if (c.portrait) return;
            const cos = Math.cos(q[2]), sin = Math.sin(q[2]);
            const lx = cx + (R + 30) * cos, ly = cy + (R + 30) * sin;
            const align = cos > 0.25 ? "left" : cos < -0.25 ? "right" : "center";
            const o = { size: 14, weight: isModel ? 500 : 400, align, base: sin > 0.5 ? "top" : sin < -0.5 ? "alphabetic" : "middle", max: c.W * 0.25 };
            pen.text(generic, lx, ly, Object.assign({}, o, { color: isModel ? P.gold : mix(P.ink2, P.ink, on), alpha: a * (1 - own) }));
            pen.text(mine, lx, ly, Object.assign({}, o, { color: missing ? P.ink3 : isModel ? P.gold : mix(P.ink2, P.ink, on), alpha: a * own * lk, italic: missing }));
          });

          if (c.portrait) {
            const top = cy + R + 54 * fs * 0.6, lh = Math.min(34 * fs * 0.62, (c.H - top - 20) / N);
            STAGES.forEach((st, i) => {
              const a = k.e(5, 0.35 + i * 0.045, 0.55 + i * 0.045), on = glow[i], isModel = i === MODEL_AT;
              const steps = by[st.id], y = top + i * lh;
              pen.text(String(i + 1).padStart(2, "0"), c.W * 0.14, y, { size: 11, color: isModel ? P.gold : mix(P.ink3, P.gold, on), alpha: a, base: "middle" });
              const o = { size: 13.5, base: "middle", max: c.W * 0.7 };
              pen.text(st.label, c.W * 0.22, y, Object.assign({}, o, { color: isModel ? P.gold : mix(P.ink2, P.ink, on), alpha: a * (1 - own) }));
              pen.text(stepLabel(steps), c.W * 0.22, y, Object.assign({}, o, { color: !steps.length ? P.ink3 : isModel ? P.gold : mix(P.ink2, P.ink, on), alpha: a * own * lk }));
              pen.hit(c.W * 0.1, y - lh / 2, c.W * 0.8, lh, { id: "stage-" + i, title: own > 0.5 && steps.length ? stepLabel(steps) : st.label, text: own > 0.5 && steps.length ? steps.map((s) => s.detail).join(" ") : st.description, foot: st.label });
            });
          }

          pen.text(M.HS[hid].name, cx, cy + 6, { font: "serif", size: c.portrait ? 30 : 46, align: "center", base: "middle", color: hc, alpha: own * lk });
          pen.text(String(M.HS[hid].maker).toUpperCase(), cx, cy + (c.portrait ? 30 : 44) * fs, { size: 10.5, ls: 2, align: "center", color: P.ink3, alpha: own * lk, max: R * 1.5 });
        });
      });

      pen.a(k.e(5, 0.35, 0.75) * (1 - own), () => {
        pen.text(word(N), cx, cy + 4, { font: "serif", size: c.portrait ? 40 : 60, align: "center", base: "middle", color: P.ink });
        pen.text("STEPS", cx, cy + (c.portrait ? 36 : 48) * fs, { size: 11, ls: 3, align: "center", color: P.ink3 });
      });

      if (here) pen.runner(ring, spin, toRing * E.io(clamp(spin / 0.4)));
    }
  }

  const beats = [
    { ch: ["I", "The loop"], anim: 1.6, rest: 2, prov: false, cap: () => "What happens between your message and the answer? Follow one turn through the machine." },
    { anim: 4, prov: false, cap: () => "A language model does one thing. Given some text, it writes what comes next." },
    { anim: 2, prov: false, cap: () => "Sometimes what it writes is a request: <i>read this file, run that command.</i> But a model can’t run anything. It can only ask." },
    { anim: 6.4, prov: false, cap: () => "A <b>harness</b> is the program that’s listening. It runs the request on your machine and collects the result." },
    { anim: 4, rest: 7.9, prov: false, cap: () => "Then it hands everything back to the model and asks again. Ask, run, hand back: that loop is what makes a model an agent." },
    {
      anim: 3.6, rest: 11.9, prov: false,
      cap: () => "Slow the loop down and it has <b>" + word(N) + "</b> steps. One of them is the model. The other " + word(N - 1) + " are the harness.",
      note: () => "The " + word(N) + " stages are this study’s common frame for comparing loops, not any one harness’s names.",
    },
    {
      anim: 2, rest: 9,
      cap: (c) => {
        const by = M.stepsByStage(c.h);
        const none = STAGES.filter((s) => !by[s.id].length).map((s) => esc(s.label.toLowerCase()));
        const handed = M.HS[c.h].loop.steps.some((s) => s.delegated);
        return "Every harness can be laid over those " + word(N) + " steps. Here is what " + hn(c) + " calls them."
          + (none.length ? " It has none of its own for <i>" + none.join(" or ") + "</i>." : "")
          + (handed ? " It hands the hollow ones to the agent it drives." : "")
          + (!none.length && !handed ? " Pick another above and watch them change." : "");
      },
      src: (c) => M.HS[c.h].loop.steps.map((s) => ({ title: s.label, text: s.detail, confidence: s.confidence, evidence: s.evidence })),
    },
  ];

  window.FilmScenes = window.FilmScenes || [];
  window.FilmScenes.push({ id: "loop", beats, draw });
})();

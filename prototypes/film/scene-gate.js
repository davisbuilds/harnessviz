(function () {
  "use strict";

  const C = window.FilmCore, M = window.FilmModel;
  if (!M) return;
  const { hn, miniLoop, person, reviewer, handoff } = window.FilmParts;
  const { lerp, clamp, E, rgba, mix, mixHex, esc, word, cap } = C;
  const GATE = M.GATE;
  const STEP = Math.max(0, M.D.loopStages.findIndex((s) => s.id === "gate"));
  const WAIT = { person: 2, model: 1.2, delegate: 0.9, wall: 0, nobody: 0 };
  const WALL = { on: "sandbox on", off: "a sandbox exists, off by default", none: "no sandbox", delegated: "the driven agent’s own limits" };
  const label = (id) => M.deciders().filter((g) => g.id === id)[0].label;
  const REVIEWED = "claude-code";

  function geo(c) {
    const W = c.W, H = c.H;
    if (c.portrait) {
      const m = { x: W * 0.12, y: H * 0.52, w: W * 0.76, h: H * 0.4 };
      return { model: [W / 2, H * 0.12], gate: [W / 2, H * 0.34], machine: m, r: 44, keeper: [W / 2 + 150, H * 0.34], across: [1, 0] };
    }
    const h = Math.min(H * 0.56, 440), m = { x: W * 0.64, y: H * 0.47 - h / 2, w: W * 0.275, h };
    return { model: [W * 0.13, H * 0.47], gate: [W * 0.42, H * 0.47], machine: m, r: 52, keeper: [W * 0.42, H * 0.47 - 128], across: [0, 1] };
  }

  function tiles(g, c) {
    const m = g.machine, pad = 20;
    const project = c.portrait
      ? { x: m.x + m.w * 0.22, y: m.y + m.h * 0.2, w: m.w * 0.56, h: m.h * 0.36 }
      : { x: m.x + pad, y: m.y + m.h * 0.26, w: m.w * 0.58, h: m.h * 0.48 };
    const cols = 3, rows = 2, gap = 12, tw = (project.w - 2 * pad - gap * (cols - 1)) / cols, th = Math.min(46, (project.h - 2 * pad - gap * (rows - 1)) / rows);
    const y0 = project.y + (project.h - rows * th - (rows - 1) * gap) / 2;
    const own = [];
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) own.push([project.x + pad + q * (tw + gap), y0 + r * (th + gap)]);
    const rest = [];
    if (c.portrait) for (let q = 0; q < 5; q++) rest.push([m.x + pad + q * ((m.w - 2 * pad - tw) / 4), m.y + m.h - pad - th * 1.5]);
    else for (let q = 0; q < 5; q++) rest.push([m.x + m.w - pad - tw, m.y + m.h * 0.14 + q * ((m.h * 0.76) / 5)]);
    return { project, own, rest, tw, th, target: 1 };
  }

  function trip(points, wait) {
    const road = C.along(points.slice(0, 2)), home = C.along(points.slice(1)), whole = C.along(points);
    const rest = 0.7, out = 1.5, over = 1.4, stay = 2, reset = 0.8, direct = wait ? 0 : 2.7;
    const arrive = rest + (wait ? out + wait + over : direct), total = arrive + stay + reset;
    return {
      total,
      at(u) {
        if (u < rest) return points[0];
        if (!wait) return whole(E.glide(clamp((u - rest) / direct)));
        if (u < rest + out) return road(E.glide((u - rest) / out));
        if (u < rest + out + wait) return points[1];
        return home(E.glide(clamp((u - rest - out - wait) / over)));
      },
      asking: (u) => (wait ? E.io(clamp((u - rest - out + 0.2) / 0.4)) * (1 - E.io(clamp((u - rest - out - wait) / 0.4))) : 0),
      open: (u) => (wait ? E.io(clamp((u - rest - out - wait + 0.35) / 0.4)) * (1 - E.io(clamp((u - arrive - stay) / reset))) : 1),
      gone: (u) => E.io(clamp((u - arrive) / 0.7)) * (1 - E.io(clamp((u - arrive - stay) / reset))),
      alpha: (u) => E.io(clamp(u / 0.4)) * (1 - E.io(clamp((u - arrive - 0.5) / 0.7))),
    };
  }

  function cycle(t, start, total) {
    return t <= start ? 0 : (t - start) % total;
  }

  function command(pen, x, y, alpha, k) {
    if (alpha <= 0.01 || k <= 0.05) return;
    const o = { size: 15 * k, weight: 500, color: pen.pal.gold, align: "center", base: "middle" };
    const w = pen.measure(GATE.command, o) + 30 * k * pen.fs, h = 36 * k * pen.fs;
    pen.a(alpha, () => {
      pen.box(x - w / 2, y - h / 2, w, h, { r: h / 2, fill: pen.pal.bg, stroke: pen.pal.gold, lw: 1.6 });
      pen.text(GATE.command, x, y + 1, o);
    });
  }

  function posts(pen, at, across, reach, closed, alpha, color) {
    const a = [at[0] - across[0] * reach, at[1] - across[1] * reach], b = [at[0] + across[0] * reach, at[1] + across[1] * reach];
    pen.a(alpha, () => {
      pen.dot(a[0], a[1], 5, { fill: color });
      pen.dot(b[0], b[1], 5, { fill: color });
      pen.line(a[0], a[1], b[0], b[1], { color, lw: 3, p: closed });
    });
  }

  function keeper(pen, id, x, y, s, color) {
    if (id === "person") person(pen, x, y, s, color);
    else if (id === "model") reviewer(pen, x, y, s * 0.82, color);
    else if (id === "delegate") handoff(pen, x, y, s * 0.82, color);
  }

  function single(pen, k, c, alpha, grow, rigged) {
    const P = pen.pal, g = geo(c), fs = pen.fs, t = tiles(g, c), m = g.machine, p = t.project;
    const ph = (a, z) => E.io(C.sub(grow, a, z)), gModel = ph(0, 0.45), gLine = C.sub(grow, 0.15, 0.7), gBox = ph(0.25, 0.75);
    const gTile = (j) => ph(0.45 + j * 0.05, 0.75 + j * 0.05);
    const built = k.e(0, 0, 0.4), sent = k.e(0, 0.45, 0.95);
    const demoGate = k.e(1, 0.05, 0.45) * (1 - k.e(3, 0, 0.25)), lifted = k.e(2, 0, 0.3);
    const demoWall = k.e(2, 0.25, 0.75) * (1 - k.e(3, 0, 0.25)), own = k.e(3, 0.1, 0.5);
    const again = k.at >= 7;

    pen.a(alpha, () => {
      pen.a(built, () => {
        pen.line(g.model[0] + g.across[1] * (g.r + 8), g.model[1] + g.across[0] * (g.r + 8), c.portrait ? g.model[0] : m.x - 8, c.portrait ? m.y - 8 : g.model[1], { color: P.ink3, dash: [2, 8], p: built * gLine });
        pen.a(gModel, () => {
          const r = g.r * lerp(0.4, 1, gModel);
          pen.dot(g.model[0], g.model[1], r, { stroke: P.ink, lw: 2 });
          pen.dot(g.model[0], g.model[1], r - 9, { fill: rgba(P.gold, 0.14) });
          pen.dot(g.model[0], g.model[1], 7, { fill: P.gold, glow: P.gold, blur: 20 });
          if (c.portrait) pen.text("MODEL", g.model[0] - g.r - 18, g.model[1], { size: 12, ls: 2.4, color: P.ink2, align: "right", base: "middle" });
          else pen.text("MODEL", g.model[0], g.model[1] - g.r - 24, { size: 12, ls: 2.4, color: P.ink2, align: "center" });
        });
        pen.a(gBox, () => {
          pen.box(m.x, m.y, m.w, m.h, { r: 16, stroke: P.ink2, lw: 1.6, p: gBox });
          pen.text("YOUR MACHINE", m.x + 18, m.y + 16 + 12 * fs, { size: 11, ls: 2.2, color: P.ink3 });
        });
        t.rest.forEach((q, j) => pen.a(gTile(j + 1), () => pen.box(q[0], q[1], t.tw, t.th, { r: 7, fill: rgba(P.ink3, 0.22 - 0.1 * demoWall), stroke: rgba(P.ink3, 0.5) })));
        t.own.forEach((q, i) => { if (i !== t.target) pen.a(gTile(i), () => pen.box(q[0], q[1], t.tw, t.th, { r: 7, fill: rgba(P.fam.env, 0.28), stroke: rgba(P.fam.env, 0.7) })); });
      });

      const target = t.own[t.target];
      const folder = (a) => pen.a(a * built * gTile(t.target), () => {
        pen.box(target[0], target[1], t.tw, t.th, { r: 7, fill: rgba(P.gold, 0.22), stroke: P.gold });
        pen.text("build", target[0] + t.tw / 2, target[1] + t.th / 2 + 1, { size: 11 / Math.sqrt(fs), weight: 500, align: "center", base: "middle", color: P.gold, max: t.tw - 6 });
      });

      const stop = [lerp(g.model[0], g.gate[0], 0.6), lerp(g.model[1], g.gate[1], 0.6)];
      const chipAlpha = k.e(0, 0.4, 0.55) * (1 - k.e(3, 0, 0.3));
      command(pen, lerp(g.model[0], stop[0], sent), lerp(g.model[1], stop[1], sent), chipAlpha, 1);

      posts(pen, g.gate, g.across, 62, k.e(1, 0.25, 0.6) * (1 - lifted), demoGate * lerp(1, 0.35, lifted), P.ink);
      if (demoGate > 0) pen.text("may it run?", g.gate[0] + (c.portrait ? 92 : 0), g.gate[1] + (c.portrait ? 0 : -92), { font: "serif", italic: true, size: 21, align: c.portrait ? "left" : "center", base: "middle", color: P.ink, alpha: demoGate * k.e(1, 0.5, 0.8) * (1 - lifted) });
      if (demoWall > 0) {
        pen.box(p.x, p.y, p.w, p.h, { r: 12, stroke: P.ink, lw: 3, p: demoWall, fill: rgba(P.fam.env, 0.06 * demoWall) });
        pen.text("what can it touch?", p.x + (c.portrait ? p.w / 2 : 0), p.y - 14, { font: "serif", italic: true, size: c.portrait ? 18 : 21, align: c.portrait ? "center" : "left", color: P.ink, alpha: k.e(2, 0.6, 0.9) * (1 - k.e(3, 0, 0.2)) });
      }
      if (own <= 0) { folder(1); return; }

      const begun = k.after(again ? 7 : 3), center = [target[0] + t.tw / 2, target[1] + t.th / 2];
      const tripOf = (hid) => trip([g.model, g.gate, center], WAIT[M.ANSWER[hid].decidedBy]);
      let gone = 0;
      if (begun > 0) c.each((hid, ha) => { const path = tripOf(hid); gone += ha * path.gone(cycle(begun, 0, path.total)); });
      folder(1 - gone);
      c.each((hid, ha) => {
        const a = M.ANSWER[hid], hc = P.h[hid], wait = WAIT[a.decidedBy], path = tripOf(hid), u = cycle(begun, 0, path.total);
        const lk = ha >= 1 ? 1 : clamp(ha * 2 - 1) / Math.max(ha, 0.001);
        const on = begun > 0 ? 1 : 0;
        pen.a(ha * own, () => {
          if (!rigged) {
            if (wait) posts(pen, g.gate, g.across, 62, 1 - on * path.open(u), 1, hc);
            else posts(pen, g.gate, g.across, 62, 0, 0.35, P.ink3);
          }
          const ask = on * path.asking(u);
          pen.a(lk, () => {
            const kx = g.keeper[0], ky = g.keeper[1];
            if (wait && !rigged) {
              pen.dot(kx, ky, 44, { fill: rgba(hc, 0.22 * ask) });
              keeper(pen, a.decidedBy, kx, ky, 34, mix(P.ink2, P.ink, ask));
            }
            const o = { font: "serif", size: c.portrait ? 18 : 22, color: wait ? P.ink : P.ink2, alpha: gBox };
            if (c.portrait) pen.text(label(a.decidedBy), wait ? kx + 54 : g.gate[0] + 92, ky, Object.assign(o, { base: "middle", max: c.W - kx - 60 + (wait ? 0 : 60) }));
            else pen.text(label(a.decidedBy), kx, wait ? ky - 60 : g.gate[1] - 88, Object.assign(o, { align: "center" }));
          });
          pen.a(gBox, () => {
            if (a.wall === "on") pen.box(p.x, p.y, p.w, p.h, { r: 12, stroke: hc, lw: 3, fill: rgba(hc, 0.07) });
            else if (a.wall !== "none") pen.box(p.x, p.y, p.w, p.h, { r: 12, stroke: P.ink3, lw: 1.4, dash: [3, 8] });
          });
          pen.text(WALL[a.wall], m.x + m.w / 2, m.y + m.h + 14 + 14 * fs, { size: 12.5, align: "center", color: a.wall === "on" ? hc : P.ink2, alpha: lk * gBox, max: m.w * 1.15 });
          if (on) pen.runner((v) => path.at(v), u, path.alpha(u));
        });
        if (ha * alpha * gBox < 0.5 || rigged) return;
        pen.hit(g.gate[0] - 90, g.gate[1] - (c.portrait ? 60 : 190), 180 + (c.portrait ? 160 : 0), c.portrait ? 120 : 270, { id: "gate-" + hid, title: M.HS[hid].name + " " + label(a.decidedBy), text: a.how, foot: "default settings · " + a.confidence });
        pen.hit(p.x, p.y, p.w, p.h, { id: "wall-" + hid, title: cap(WALL[a.wall]), text: M.HS[hid].dimensions.sandbox.summary, foot: "sandbox · " + M.HS[hid].dimensions.sandbox.confidence });
      });
    });
  }

  function laneGeo(c) {
    const groups = M.deciders(), n = M.ORDER.length, st = c.portrait || c.tight;
    const x0 = c.W * (st ? 0.07 : 0.085), x1 = st ? c.W * 0.93 : c.W * 0.64, ax = st ? x0 + 14 : c.W * 0.22, gx = lerp(ax, x1, 0.52), mx = x1 - 42;
    const top = c.H * (st ? 0.05 : 0.08), step = (c.H * (st ? 0.97 : 0.95) - top) / n, order = [].concat.apply([], groups.map((g) => g.members));
    return { groups, st, x0, x1, ax, gx, mx, top, step, s: Math.min(st ? 11 : 15, step * 0.3), row: (hid) => order.indexOf(hid), y: (i) => top + step * i + (st ? step * 0.7 : step / 2) };
  }

  function laneGate(k, hid) {
    const wait = WAIT[M.ANSWER[hid].decidedBy], run = k.after(4), pts = [[0, 0], [1, 0], [2, 0]];
    if (!wait || run <= 0) return { closed: 1, ask: 0 };
    const path = trip(pts, wait), u = Math.min(cycle(run, 0, trip(pts, WAIT.person).total), path.total);
    return { closed: 1 - path.open(u), ask: path.asking(u) };
  }

  function lanes(pen, k, c, alpha) {
    const P = pen.pal, fs = pen.fs, G = laneGeo(c), { groups, st, x0, x1, ax, gx, mx, top, step } = G, run = k.after(4), carried = k.at >= 6 ? REVIEWED : null;
    const R = M.reversal(), fl = R ? k.e(5, 0.05, 0.35) * (1 - k.e(5, 0.62, 0.92)) : 0, moved = R ? G.row(R.hid) : -1;
    let i = 0;
    pen.a(alpha, () => {
      groups.forEach((grp) => {
        const first = i, wait = WAIT[grp.id];
        grp.members.forEach((hid) => {
          const a = M.ANSWER[hid], hc = P.h[hid], y = G.y(i), s = G.s;
          const show = k.e(4, 0.1 + i * 0.05, 0.4 + i * 0.05), w = hid === c.h ? c.hm : hid === c.hp ? 1 - c.hm : 0;
          const path = trip([[ax, y], [gx - (wait ? 16 : 0), y], [mx + 14, y]], wait);
          const longest = trip([[ax, y], [gx, y], [mx, y]], WAIT.person).total, u = run > 0 ? Math.min(cycle(run, 0, longest), path.total) : 0, on = run > 0 ? 1 : 0;
          i++;
          pen.a(show, () => {
            const o = { size: st ? 12 : 13.5, color: mix(P.ink2, hc, Math.max(w, 0.35)), weight: w > 0.5 ? 500 : 400 };
            if (st) pen.text(M.HS[hid].name, x0, y - s - 7 * fs, o);
            else pen.text(M.HS[hid].name, ax - 26, y + 1, Object.assign(o, { align: "right", base: "middle" }));
            pen.line(ax, y, mx - 4, y, { color: P.rule, lw: 1.5, dash: [2, 7] });
            if (wait && hid !== carried) {
              pen.line(gx, y - s * 1.25, gx, y + s * 1.25, { color: hc, lw: 2.5, p: 1 - on * path.open(u) });
              const ask = on * path.asking(u), swap = R && hid === R.hid ? fl : 0;
              pen.dot(gx + s * 2.1, y, s * 1.35, { fill: rgba(hc, 0.3 * ask) });
              pen.a(1 - swap, () => keeper(pen, grp.id, gx + s * 2.1, y, s, mix(P.ink2, P.ink, ask)));
              pen.a(swap, () => keeper(pen, R.to, gx + s * 2.1, y, s, mix(P.ink2, P.ink, ask)));
            }
            pen.box(mx, y - s * 0.85, 28, s * 1.7, { r: 5, fill: rgba(P.gold, 0.3 * (1 - on * path.gone(u))), stroke: rgba(P.gold, 1 - on * path.gone(u)), lw: 1.3 });
            if (a.wall === "on") pen.box(mx - 9, y - s * 1.35, 46, s * 2.7, { r: 8, stroke: hc, lw: 2.5 });
            if (on) pen.a(path.alpha(u), () => { const q = path.at(u); pen.dot(q[0], q[1], st ? 6.5 : 7.5, { fill: hc, glow: hc, blur: 14 }); });
          });
          pen.hit(st ? x0 : 0, y - step / 2, st ? x1 - x0 : x1 + 10, step, { id: "lane-" + hid, pick: hid, title: M.HS[hid].name + " " + grp.label, text: a.how, foot: WALL[a.wall] + " · " + a.confidence });
        });
        const last = first + grp.members.length - 1, gains = R && grp.id === R.to && (moved === first - 1 || moved === last + 1), loses = R && grp.id === R.from;
        const lo = lerp(first, gains ? Math.min(first, moved) : first, fl), hi = lerp(last, gains ? Math.max(last, moved) : last, fl);
        const span = (hi - lo) * step, ya = top + step * lo + step / 2, show = k.e(4, 0.3 + first * 0.05, 0.6 + first * 0.05) * (loses && grp.members.length === 1 ? 1 - E.io(clamp(fl * 1.6)) : 1);
        if (st) pen.text(grp.label, x1, top + step * lo + step * 0.7 - Math.min(11, step * 0.3) - 9 * fs, { font: "serif", size: 14.5, align: "right", color: P.gold, alpha: show });
        else pen.a(show, () => {
          pen.line(x1 + 34, ya - 14, x1 + 34, ya + span + 14, { color: P.ink3, lw: 1.5 });
          pen.text(grp.label, x1 + 52, ya + span / 2 + 1, { font: "serif", size: 23, base: "middle", color: P.ink });
        });
      });
    });
  }

  const MISS = () => (M.HS[REVIEWED].dimensions.approval.numbers || {}).overeagerFnrPct;

  function missGeo(c) {
    const pt = c.portrait, cols = 10, pitch = Math.min(pt ? 30 : 34, c.H * 0.055), r = pitch * 0.27, side = pitch * (cols - 1);
    const gate = pt ? [c.W / 2, c.H * 0.5] : [c.W * 0.5, c.H * 0.47], L = pt ? [c.W / 2 - side / 2, gate[1] - 90 - side] : [gate[0] - 120 - side, gate[1] - side / 2];
    const icon = pt ? [gate[0] + side / 2 + 62, gate[1]] : [gate[0], gate[1] - side / 2 - 58];
    return { pt, cols, pitch, r, side, gate, L, icon, across: pt ? [1, 0] : [0, 1], reach: side / 2 + 10 };
  }

  function arc(p, q, u) {
    const mid = [(p[0] + q[0]) / 2, Math.min(p[1], q[1]) - 60], v = 1 - u;
    return [v * v * p[0] + 2 * v * u * mid[0] + u * u * q[0], v * v * p[1] + 2 * v * u * mid[1] + u * u * q[1]];
  }

  function misses(pen, k, c) {
    const P = pen.pal, fs = pen.fs, missed = MISS(), { pt, cols, pitch, r, gate, L } = missGeo(c);
    const g = geo(c), t = tiles(g, c), dest = t.own[t.target], folder = [dest[0] + t.tw / 2, dest[1] + t.th / 2];
    const passes = (i) => Math.floor(((i + 1) * missed) / 100) > Math.floor((i * missed) / 100);
    const words = 1 - k.e(7, 0, 0.2), ours = c.h === REVIEWED ? c.hm : c.hp === REVIEWED ? 1 - c.hm : 0;
    let out = 0;
    for (let i = 0; i < 100; i++) {
      const a = [L[0] + (i % cols) * pitch, L[1] + Math.floor(i / cols) * pitch], show = k.e(6, 0.15 + i * 0.0015, 0.3 + i * 0.0015);
      if (!passes(i)) {
        const held = k.e(6, 0.45, 0.7), wave = (cols - 1 - (i % cols)) * 0.012 + Math.floor(i / cols) * 0.004, fade = k.e(7, 0.02 + wave, 0.22 + wave);
        if (fade < 1) pen.dot(a[0], a[1], r * (1 - fade), { fill: mix(P.coral, P.ink3, held * 0.85, show * lerp(1, 0.55, held) * (1 - fade)) });
        continue;
      }
      const n = out++, b = pt ? [gate[0] - pitch * 2 + (n % 5) * pitch, gate[1] + 70 + Math.floor(n / 5) * pitch] : [gate[0] + 110 + (n % 4) * pitch, gate[1] - pitch * 2 + Math.floor(n / 4) * pitch];
      const go = E.glide(k.p(6, 0.45 + n * 0.012, 0.75 + n * 0.012)), home = E.glide(k.p(7, 0.12 + n * 0.012, 0.5 + n * 0.012));
      const q = home > 0 ? arc(b, folder, home * ours) : C.along([a, pt ? [a[0], gate[1]] : [gate[0], a[1]], b])(go), land = k.e(7, 0.42 + n * 0.012, 0.56 + n * 0.012);
      const stay = 1 - (1 - ours) * E.io(clamp(home * 1.4));
      if (land < 1) pen.dot(q[0], q[1], r * lerp(1, 0.55, home * ours), { fill: rgba(P.coral, show * (1 - land) * stay) });
    }
    const t1 = { font: "serif", italic: true, size: pt ? 17 : 21, color: P.ink2 };
    pen.a(k.e(6, 0.15, 0.35) * words, () => {
      if (pt) pen.text("100 actions that should be stopped", c.W / 2, L[1] - 26, Object.assign({ align: "center" }, t1));
      else pen.lines(["100 actions that", "should be stopped"], L[0] - 34, gate[1] - 6, 27, Object.assign({ align: "right" }, t1));
    });
    pen.a(k.e(6, 0.78, 1) * words, () => {
      const o = { size: pt ? 30 : 54, weight: 500, color: P.coral };
      const x = pt ? gate[0] + pitch * 3.4 : gate[0] + 110 + pitch * 4.2, y = pt ? gate[1] + 70 + pitch * 1.6 : gate[1] + 10;
      pen.text(String(missed), x, y, o);
      pen.text("get through", x, y + 30 * fs, Object.assign({}, t1));
    });
  }

  function gateRig(pen, k, c, uA, uB) {
    const P = pen.pal, G = laneGeo(c), y = G.y(G.row(REVIEWED)), s = G.s, mg = missGeo(c), g = geo(c), live = laneGate(k, REVIEWED);
    const hc = P.h[REVIEWED];
    const ends = (at, across, reach) => [[at[0] - across[0] * reach, at[1] - across[1] * reach], [at[0] + across[0] * reach, at[1] + across[1] * reach]];
    const to = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
    const lane = [[G.gx, y - s * 1.25], [G.gx, y + s * 1.25]], miss = ends(mg.gate, mg.across, mg.reach), home = ends(g.gate, g.across, 62);
    const e = lane.map((p, j) => to(to(p, miss[j], uA), home[j], uB));
    const ask = live.ask * (1 - uA), icon = to(to([G.gx + s * 2.1, y], mg.icon, uA), g.keeper, uB);
    const size = lerp(lerp(s, 26 / 0.82, uA), 34, uB), ink = mixHex(mixHex(P.ink2, P.ink, Math.max(ask, uA)), P.ink2, uB);
    pen.dot(icon[0], icon[1], s * 1.35, { fill: rgba(hc, 0.3 * ask) });
    const one = (hid, ha) => {
      const a = M.ANSWER[hid], wait = WAIT[a.decidedBy], color = mixHex(mixHex(hc, P.ink2, uA), wait ? P.h[hid] : P.ink3, uB);
      pen.a(ha * lerp(1, wait ? 1 : 0.35, uB), () => {
        pen.a(uA, () => e.forEach((q) => pen.dot(q[0], q[1], 5, { fill: color })));
        pen.line(e[0][0], e[0][1], e[1][0], e[1][1], { color, lw: lerp(2.5, 3, uA), p: lerp(lerp(live.closed, 1, uA), wait ? 1 : 0, uB) });
      });
      const same = a.decidedBy === "model";
      pen.a(ha * (same ? 1 : 1 - uB), () => keeper(pen, "model", icon[0], icon[1], size, ink));
      if (!same && wait) pen.a(ha * uB, () => keeper(pen, a.decidedBy, icon[0], icon[1], size, ink));
    };
    c.each(one);
  }

  function draw(pen, k, c) {
    const toLanes = k.e(4, 0, 0.25), lanesOut = k.e(6, 0, 0.15), uA = k.e(6, 0, 0.22), uB = k.e(7, 0, 0.5), grow = k.e(7, 0.1, 0.85);
    const late = k.at >= 7;
    miniLoop(pen, c, c.W * (c.portrait ? 0.07 : 0.085), STEP, k.e(0, 0, 0.3) * (late ? grow : 1 - toLanes));
    single(pen, k, c, late ? 1 : 1 - toLanes, late ? grow : 1, late && uB < 1);
    if (toLanes > 0 && lanesOut < 1) lanes(pen, k, c, toLanes * (1 - lanesOut));
    if (k.at === 6 || (late && k.p(7) < 0.8)) misses(pen, k, c);
    if (k.at === 6 || (late && uB < 1)) gateRig(pen, k, c, uA, uB);
  }

  const name = (hid) => esc(M.HS[hid].name);
  const item = (a) => ({ hid: a.harness, title: M.HS[a.harness].name + " " + label(a.decidedBy) + " · " + WALL[a.wall], text: a.how, confidence: a.confidence, evidence: a.evidence });
  const dims = (c) => ["approval", "sandbox"].map((d) => { const v = M.HS[c.h].dimensions[d]; return { title: M.DIM[d].label + ": " + M.category(d, v.category).label, text: v.detail, confidence: v.confidence, evidence: v.evidence }; });
  const setup = () => "The case: the model asks to run <code>" + esc(GATE.command) + "</code>. " + esc(GATE.setup);
  const count = (id) => { const g = M.deciders().filter((x) => x.id === id)[0]; return g ? g.members.length : 0; };

  const beats = [
    {
      ch: ["VI", "The gate"], anim: 4,
      cap: () => "The model asks to run a command. This one would " + esc(GATE.wants) + ". Should it just happen?",
      prov: false, note: setup,
    },
    { anim: 3, prov: false, cap: () => "There are two ways to stay safe. One is a <b>checkpoint</b>: before anything runs, someone decides whether it may." },
    { anim: 3.6, prov: false, cap: () => "The other is a <b>wall</b>, or sandbox: let the command run, but limit what it can touch." },
    {
      anim: 2.4, rest: 9.2,
      cap: (c) => "Here is " + hn(c) + " with its default settings. " + esc(M.ANSWER[c.h].how),
      note: setup,
      src: (c) => [item(M.ANSWER[c.h])].concat(dims(c)),
    },
    {
      anim: 4.4, rest: 10, prov: false,
      cap: () => {
        const ask = count("person"), model = count("model"), none = count("nobody");
        return "Same command, " + word(M.ORDER.length) + " harnesses, default settings. <b>" + cap(word(none)) + "</b> just run it. <b>" + cap(word(model)) + "</b> ask a second model. Only <b>" + word(ask) + "</b> ask" + (ask === 1 ? "s" : "") + " you.";
      },
      note: (c) => setup() + " An outline around the folder marks a sandbox that is on by default. Waiting times are illustrative.",
      src: () => GATE.answers.map(item),
    },
    {
      anim: 5.2, rest: 6, prov: false,
      cap: () => {
        const R = M.reversal();
        if (!R) return "Defaults are not settled either.";
        return "Even defaults move. On " + M.longDate(R.on.date) + ", " + name(R.hid) + " let a second model decide by default. " + cap(word(R.days)) + " days later, on " + M.longDate(R.off.date) + ", it switched back: it " + label(R.from) + " again.";
      },
      note: () => "Dates are the commits that changed the default in " + name((M.reversal() || { hid: "codex" }).hid) + "’s repository.",
      src: () => { const R = M.reversal(); return R ? [R.on, R.off].map((m) => ({ hid: m.harness, title: m.title, text: m.detail || m.title, confidence: m.confidence, evidence: m.evidence })) : []; },
    },
    {
      anim: 6.4, rest: 3, prov: false,
      cap: () => "Why ask a model? People tire of approving. But it isn’t perfect: Anthropic found " + name("claude-code") + "’s reviewer misses <b>" + MISS() + "%</b> of the overeager actions it should stop.",
      note: () => "One dot per percentage point. The figure is Anthropic’s own, for real overeager actions; other teams’ reviewers are not measured in the data.",
      src: () => {
        const v = M.HS["claude-code"].dimensions.approval, t = M.D.themes.filter((x) => x.id === "model-reviews-model")[0];
        return [{ hid: "claude-code", title: "Claude Code’s reviewer", text: v.detail, confidence: v.confidence, evidence: v.evidence }]
          .concat(t.instances.map((i) => ({ hid: i.harness, title: M.HS[i.harness].name, text: i.how, confidence: i.confidence, evidence: i.evidence })));
      },
    },
    {
      anim: 3.2, rest: 8,
      cap: (c) => {
        const a = M.ANSWER[c.h];
        return a.why ? "There is no settled answer, only reasons. " + hn(c) + "’s: " + esc(a.why.text) : "There is no settled answer, only reasons. For " + hn(c) + "’s choice, the data has none.";
      },
      note: setup,
      src: (c) => { const a = M.ANSWER[c.h]; return (a.why ? [{ title: "The stated reason", text: cap(a.why.text), confidence: a.why.confidence, evidence: a.why.evidence }] : []).concat([item(a)], dims(c)); },
    },
  ];

  window.FilmScenes = window.FilmScenes || [];
  window.FilmScenes.push({ id: "gate", beats, draw });
})();

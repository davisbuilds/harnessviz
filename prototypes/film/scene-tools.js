(function () {
  "use strict";

  const C = window.FilmCore, M = window.FilmModel;
  if (!M) return;
  const { hn, miniLoop } = window.FilmParts;
  const { lerp, clamp, sub, E, rgba, mix, esc, fmt, word, cap } = C;
  const STEP = Math.max(0, M.D.loopStages.findIndex((s) => s.id === "dispatch"));
  const TILES = ["read", "search", "run"];
  const UNIT = { call: 1, result: 3, script: 2, printed: 1.5 }, UNITS = TILES.length * (UNIT.call + UNIT.result) + 0.5;
  const flat = (groups) => [].concat.apply([], groups.map((g) => g.members));
  const weight = (c, hid) => (hid === c.h ? c.hm : hid === c.hp ? 1 - c.hm : 0);
  const to = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];

  function rowGeo(c) {
    const st = c.portrait || c.tight, n = M.ORDER.length;
    const x0 = c.W * (st ? 0.07 : 0.085), x1 = st ? c.W * 0.93 : c.W * 0.64, ax = st ? x0 : c.W * 0.22;
    const top = c.H * (st ? 0.05 : 0.08), step = (c.H * (st ? 0.97 : 0.95) - top) / n;
    const max = Math.max.apply(null, M.ORDER.map((hid) => { const l = M.toolList(hid); return l.sized ? l.tokens + l.guide : 0; }));
    const len = x1 - ax - (st ? 188 : 200) * c.fs;
    return { st, x0, x1, ax, top, step, len, ppt: len / max, h: Math.min(st ? 16 : 22, step * 0.34), ghost: Math.min(140, len * 0.3), y: (i) => top + step * i + (st ? step * 0.68 : step / 2) };
  }

  function orders() {
    return { size: M.toolRanking(), ways: flat(M.toolWays()), reach: flat(M.toolReach()) };
  }
  function rowAt(k, hid, O) {
    const a = O.size.indexOf(hid), b = O.ways.indexOf(hid), m = O.reach.indexOf(hid);
    return lerp(lerp(lerp(a, b, k.e(3, 0.1, 0.55)), m, k.e(4, 0.05, 0.45)), b, k.e(5, 0.05, 0.4));
  }
  const barWidth = (G, l) => (l.sized ? Math.max(4, l.tokens * G.ppt) : G.ghost);

  function span(steps) {
    const first = steps[0].date, last = steps[steps.length - 1].date;
    const month = (d) => +d.slice(0, 4) * 12 + (+d.slice(5, 7) - 1), a = month(first) - 1, z = month(last) + 1;
    return { a, z, last: month(last), at: (d) => (month(d) + (+d.slice(8, 10) - 1) / 31 - a) / (z - a) };
  }
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const dated = (m) => M.longDate(m.date) + ", " + m.date.slice(0, 4);

  function rowLabel(l) {
    if (!l.sized) return "size not public";
    if (!l.own) return "its agents’ own + " + fmt(l.tokens);
    return (l.count != null ? l.count + (l.count === 1 ? " tool · " : " tools · ") : "") + fmt(l.tokens);
  }

  function rowHit(k, hid, l) {
    const h = M.HS[hid], at = k.at;
    if (at === 4) { const v = h.dimensions.mcp; return { title: h.name + " · " + M.category("mcp", v.category).label, text: v.detail, foot: (l.added != null ? "+" + fmt(l.added) + " tokens for one example server · " : "") + v.confidence }; }
    if (at === 5) return { title: h.name + " · instructions for its tools", text: l.guides.length ? l.guides.map((s) => s.label + " (" + fmt(s.tokens) + ")").join("; ") + "." : "No separate block of tool instructions in a default request.", foot: l.sized ? fmt(l.tokens) + " tokens of tools + " + fmt(l.guide) + " of instructions" : "sizes not public" };
    if (at === 6) { const b = M.toolBet(hid); return b ? { title: h.name + " · " + b.title, text: b.rationale + " The cost: " + b.tradeoff, foot: "bet · " + b.confidence } : { title: h.name, text: "The data records no stated bet about this choice.", foot: "" }; }
    if (at >= 7) { const mine = M.toolSteps().filter((m) => m.harness === hid); return { title: h.name + " · " + (mine.length ? word(mine.length) + " dated change" + (mine.length === 1 ? "" : "s") : "no dated change"), text: mine.map((m) => dated(m) + ": " + m.title).join(" · "), foot: "" }; }
    const v = h.dimensions.tool_interface;
    return { title: h.name + " · " + M.category("tool_interface", v.category).label, text: v.detail, foot: rowLabel(l) + (l.sized ? " tokens" : "") + " · " + v.confidence };
  }

  function brackets(pen, c, G, groups, alpha) {
    if (alpha <= 0.003) return;
    const P = pen.pal, fs = pen.fs;
    let i = 0;
    groups.forEach((grp) => {
      const first = i, last = i + grp.members.length - 1;
      i = last + 1;
      if (G.st) { pen.text(grp.cat.label, G.x1, G.y(first) - G.h / 2 - 7 * fs, { font: "serif", size: 14.5, align: "right", color: P.gold, alpha }); return; }
      const ya = G.y(first), yb = G.y(last);
      pen.a(alpha, () => {
        pen.line(G.x1 + 34, ya - 14, G.x1 + 34, yb + 14, { color: P.ink3, lw: 1.5 });
        pen.text(grp.cat.label, G.x1 + 52, (ya + yb) / 2 + 1, { font: "serif", size: 23, base: "middle", color: P.ink, max: c.W - G.x1 - 70 });
      });
    });
  }

  function key(pen, x, y, color, label, alpha) {
    if (alpha <= 0.003) return;
    pen.a(alpha, () => {
      pen.box(x, y - 5, 14, 10, { r: 2, fill: color });
      pen.text(label, x + 22, y + 1, { size: 11, ls: 0.6, base: "middle", color: pen.pal.ink2 });
    });
  }

  function rows(pen, k, c, alpha) {
    const P = pen.pal, fs = pen.fs, G = rowGeo(c), O = orders(), steps = M.toolSteps(), S = span(steps);
    const sliver = k.e(4, 0.45, 0.8) * (1 - k.e(5, 0, 0.25)), manual = k.e(5, 0.3, 0.75), why = k.e(6, 0, 0.4) * (1 - k.e(7, 0, 0.2)), year = k.e(7, 0, 0.35);
    const ways = k.e(3, 0.45, 0.75) * (1 - k.e(4, 0, 0.2)) + k.e(5, 0.35, 0.65), reach = k.e(4, 0.4, 0.7) * (1 - k.e(5, 0, 0.2));
    const bx = G.st ? G.x0 : G.ax, tx0 = bx + 8, tx1 = G.x1 - 24;
    pen.a(alpha, () => {
      if (year > 0) pen.a(year, () => {
        const ya = G.top + (G.st ? -14 : 8), yb = G.y(M.ORDER.length - 1) + G.step * 0.3;
        for (let m = S.a; m <= S.last; m++) {
          const x = lerp(tx0, tx1, (m - S.a) / (S.z - S.a)), jan = m % 12 === 0;
          if (m % 3 !== 0) continue;
          pen.line(x, ya + 10 * fs, x, yb, { color: rgba(P.rule, jan ? 1 : 0.6), lw: jan ? 1.5 : 1, dash: jan ? null : [2, 7], p: year });
          pen.text(MONTHS[m % 12] + (jan ? " " + Math.floor(m / 12) : ""), x, ya + 4 * fs, { size: 10.5, ls: 1.2, align: "center", color: jan ? P.ink2 : P.ink3 });
        }
      });
      M.ORDER.forEach((hid) => {
        const l = M.toolList(hid), hc = P.h[hid], j = O.size.indexOf(hid), y = G.y(rowAt(k, hid, O)), w = weight(c, hid);
        const show = k.e(0, 0.08 + j * 0.04, 0.34 + j * 0.04), grow = k.e(0, 0.25 + j * 0.04, 0.72 + j * 0.04) * (1 - year);
        const bw = barWidth(G, l) * grow, gw = l.sized ? l.guide * G.ppt * manual * (1 - year) : 0, sw = l.added != null ? Math.max(3, l.added * G.ppt) * sliver : 0;
        pen.a(show * lerp(1, lerp(0.38, 1, w), why), () => {
          const o = { size: G.st ? 12 : 13.5, color: mix(P.ink2, hc, Math.max(w, 0.35)), weight: w > 0.5 ? 500 : 400 };
          if (G.st) pen.text(M.HS[hid].name, G.x0, y - G.h / 2 - 7 * fs, o);
          else pen.text(M.HS[hid].name, G.ax - 26, y + 1, Object.assign(o, { align: "right", base: "middle" }));
          if (l.sized) pen.box(bx, y - G.h / 2, bw, G.h, { r: 4, fill: rgba(P.fam.tools, 0.5), stroke: P.fam.tools, lw: 1.3 });
          else pen.box(bx, y - G.h / 2, bw, G.h, { r: 4, fill: rgba(P.fam.tools, 0.08), stroke: P.ink3, lw: 1.3, dash: [4, 5] });
          if (sw > 0.3) pen.box(bx + bw + 2, y - G.h / 2, sw, G.h, { r: 2, fill: P.gold });
          if (gw > 0.5) pen.box(bx + bw + 3, y - G.h / 2, gw, G.h, { r: 4, fill: rgba(P.fam.rules, 0.5), stroke: P.fam.rules, lw: 1.3 });
          const lx = bx + bw + Math.max(sw, gw) + 12, lo = { size: 12.5, base: "middle", color: P.ink2 };
          pen.a(grow, () => {
            const base = rowLabel(l);
            pen.text(base, lx, y + 1, Object.assign({ alpha: 1 - manual }, lo));
            if (l.added != null) pen.text("+" + fmt(l.added), lx + pen.measure(base + "  ", lo), y + 1, Object.assign({}, lo, { color: P.gold, alpha: sliver }));
            if (l.sized) pen.text(fmt(l.tokens) + " + " + fmt(l.guide), lx, y + 1, Object.assign({ alpha: manual }, lo));
          });
          if (year > 0) {
            pen.line(tx0, y, tx1, y, { color: P.rule, lw: 1.5, dash: [2, 7], p: year });
            steps.forEach((m, n) => {
              if (m.harness !== hid) return;
              const pop = k.e(7, 0.3 + n * 0.045, 0.44 + n * 0.045), x = lerp(tx0, tx1, S.at(m.date));
              pen.a(pop, () => { pen.dot(x, y, lerp(11, 6.5, pop), { fill: hc, glow: hc, blur: 14 }); if (w > 0.01) pen.a(w, () => pen.dot(x, y, 12, { stroke: hc, lw: 1.5 })); });
            });
          }
        });
        if (alpha * show < 0.5) return;
        pen.hit(G.st ? G.x0 : 0, y - G.step / 2, G.st ? G.x1 - G.x0 : G.x1 + 10, G.step, Object.assign({ id: "tools-" + k.at + "-" + hid, pick: hid }, rowHit(k, hid, l)));
        if (year > 0.9) steps.forEach((m) => {
          if (m.harness !== hid) return;
          const x = lerp(tx0, tx1, S.at(m.date));
          pen.hit(x - 12, y - 12, 24, 24, { id: "step-" + m.date + "-" + hid, pick: hid, title: M.HS[hid].name + " · " + dated(m), text: m.title + (m.detail ? ". " + m.detail : ""), foot: m.kind + " · " + m.confidence });
        });
      });
      key(pen, bx, G.top + 4 * fs, P.gold, "added by one example server", sliver);
      key(pen, bx, G.top + 4 * fs, P.fam.rules, "instructions for using the tools", manual * (1 - year));
      brackets(pen, c, G, M.toolWays(), ways);
      brackets(pen, c, G, M.toolReach(), reach);
    });
  }

  function stageGeo(c) {
    const W = c.W, H = c.H;
    if (c.portrait) {
      const tiles = [0.2, 0.5, 0.8].map((u) => [W * u, H * 0.37]), tw = 168, th = 58;
      return { down: true, model: [W / 2, H * 0.13], r: 42, tiles, tw, th, sx: W * 0.07, sw: W * 0.86, sy: H * 0.64, gap: H * 0.13, sh: 30, box: { x: tiles[0][0] - tw / 2 - 22, y: tiles[0][1] - th / 2 - 58, w: tiles[2][0] - tiles[0][0] + tw + 44, h: th + 84 } };
    }
    const tiles = [0.17, 0.35, 0.53].map((u) => [W * 0.72, H * u]), tw = 200, th = 60;
    return { down: false, model: [W * 0.19, H * 0.35], r: 52, tiles, tw, th, sx: W * 0.085, sw: W * 0.83, sy: H * 0.74, gap: H * 0.115, sh: 30, box: { x: tiles[0][0] - tw / 2 - 30, y: tiles[0][1] - th / 2 - 46, w: tw + 60, h: tiles[2][1] - tiles[0][1] + th + 74 } };
  }

  function ends(S, i) {
    const m = S.model, t = S.tiles[i];
    return S.down ? [[m[0], m[1] + S.r + 10], [t[0], t[1] - S.th / 2 - 10]] : [[m[0] + S.r + 10, m[1]], [t[0] - S.tw / 2 - 10, t[1]]];
  }
  const door = (S) => (S.down ? [S.box.x + S.box.w / 2, S.box.y] : [S.box.x, S.box.y + S.box.h / 2]);

  function strip(pen, S, y, label, blocks, alpha) {
    const P = pen.pal, unit = (S.sw - 3 * blocks.length) / UNITS;
    let x = S.sx;
    pen.a(alpha, () => {
      pen.text(label, S.sx, y - 12, { size: 10.5, ls: 2.2, color: P.ink3 });
      pen.line(S.sx, y + S.sh + 7, S.sx + S.sw, y + S.sh + 7, { color: P.rule, lw: 1, dash: [2, 7] });
      blocks.forEach((b) => {
        const w = UNIT[b.kind] * unit, ink = b.kind === "call" || b.kind === "script" ? P.gold : P.fam.tools;
        pen.a(b.a, () => {
          pen.box(x, y + (1 - b.a) * -14, w, S.sh, { r: 5, fill: rgba(ink, 0.28), stroke: ink, lw: 1.3 });
          if (w > 58 * pen.fs) pen.text(b.kind === "printed" ? "what it printed" : b.kind, x + w / 2, y + S.sh / 2 + 1 + (1 - b.a) * -14, { size: 11, align: "center", base: "middle", color: P.ink2, max: w - 10 });
        });
        x += w + 3;
      });
    });
  }

  function stage(pen, k, c, alpha, u) {
    const P = pen.pal, fs = pen.fs, S = stageGeo(c), G = rowGeo(c), l = M.toolList(c.h);
    const p1 = k.p(1), p2 = k.p(2), coded = k.e(2, 0, 0.2), boxed = k.e(2, 0.05, 0.3);
    const trips = TILES.map((_, i) => sub(p1, 0.36 + i * 0.21, 0.36 + (i + 1) * 0.21));
    const hop = [sub(p2, 0.48, 0.58), sub(p2, 0.58, 0.68), sub(p2, 0.68, 0.78)], sent = sub(p2, 0.3, 0.48), home = sub(p2, 0.8, 0.94);
    const bw = barWidth(G, l), by = G.y(rowAt(k, c.h, orders())), bx = G.st ? G.x0 : G.ax;
    const tileA = k.e(1, 0, 0.12) * (1 - k.e(3, 0.16, 0.32));

    pen.a(alpha, () => {
      const m = S.model;
      pen.dot(m[0], m[1], S.r, { stroke: P.ink, lw: 2 });
      pen.dot(m[0], m[1], S.r - 9, { fill: rgba(P.gold, 0.14) });
      pen.dot(m[0], m[1], 7, { fill: P.gold, glow: P.gold, blur: 20 });
      if (S.down) pen.text("MODEL", m[0] - S.r - 18, m[1], { size: 12, ls: 2.4, color: P.ink2, align: "right", base: "middle" });
      else pen.text("MODEL", m[0], m[1] - S.r - 24, { size: 12, ls: 2.4, color: P.ink2, align: "center" });
      TILES.forEach((_, i) => { const e = ends(S, i); pen.line(e[0][0], e[0][1], e[1][0], e[1][1], { color: rgba(P.ink3, 0.8 * (1 - coded)), lw: 1.5, dash: [2, 8] }); });
      if (boxed > 0) {
        const b = S.box, d = door(S), from = S.down ? [m[0], m[1] + S.r + 10] : [m[0] + S.r + 10, m[1]];
        pen.box(b.x, b.y, b.w, b.h, { r: 16, stroke: P.ink2, lw: 1.6, p: boxed, fill: rgba(P.fam.tools, 0.05 * boxed) });
        pen.text("SANDBOX", b.x + 18, b.y + 14 + 12 * fs, { size: 11, ls: 2.2, color: P.ink3, alpha: boxed });
        pen.line(from[0], from[1], d[0], d[1], { color: P.ink3, lw: 1.5, dash: [2, 8], p: boxed });
        for (let i = 1; i < TILES.length; i++) {
          const a = S.tiles[i - 1], z = S.tiles[i];
          if (S.down) pen.line(a[0] + S.tw / 2, a[1], z[0] - S.tw / 2, z[1], { color: P.fam.tools, lw: 2, p: E.io(hop[i]) });
          else pen.line(a[0], a[1] + S.th / 2, z[0], z[1] - S.th / 2, { color: P.fam.tools, lw: 2, p: E.io(hop[i]) });
        }
      }
    });

    TILES.forEach((label, i) => {
      const from = [bx + (i + 0.5) * (bw / TILES.length), by], q = to(from, S.tiles[i], u);
      const w = lerp(bw / TILES.length - 4, S.tw, u), h = lerp(G.h, S.th, u);
      const run = E.io(sub(trips[i], 0.36, 0.44)) * (1 - E.io(sub(trips[i], 0.52, 0.62))) * (1 - coded) + E.io(hop[i]) * (1 - k.e(3, 0, 0.2));
      pen.a(tileA, () => {
        pen.box(q[0] - w / 2, q[1] - h / 2, w, h, { r: lerp(4, 10, u), fill: rgba(P.fam.tools, lerp(0.5, 0.16, u) + 0.3 * run), stroke: P.fam.tools, lw: 1.3 + run });
        pen.text(label, q[0], q[1] + 1, { size: 14, weight: 500, align: "center", base: "middle", color: mix(P.ink2, P.ink, run), alpha: u * u });
      });
    });

    pen.a(alpha, () => {
      trips.forEach((t, i) => {
        if (t <= 0 || t >= 1 || coded > 0) return;
        const e = ends(S, i), out = E.glide(sub(t, 0, 0.36)), back = E.glide(sub(t, 0.56, 0.9));
        if (t < 0.5) pen.a(E.io(sub(t, 0, 0.06)) * (1 - E.io(sub(t, 0.36, 0.44))), () => { const q = to(e[0], e[1], out); pen.dot(q[0], q[1], 7, { fill: P.gold, glow: P.gold, blur: 20 }); });
        else pen.a(E.io(sub(t, 0.52, 0.6)) * (1 - E.io(sub(t, 0.88, 0.96))), () => { const q = to(e[1], e[0], back); pen.dot(q[0], q[1], 10, { fill: P.fam.tools, glow: P.fam.tools, blur: 20 }); });
      });
      if (p2 > 0) {
        const m = S.model, d = door(S), from = S.down ? [m[0], m[1] + S.r + 10] : [m[0] + S.r + 10, m[1]];
        const chip = E.io(sub(sent, 0, 0.1)) * (1 - E.io(sub(sent, 0.86, 1)));
        if (chip > 0) pen.a(chip, () => {
          const q = to(from, d, E.glide(sent));
          pen.box(q[0] - 22, q[1] - 16, 44, 32, { r: 6, fill: P.bg, stroke: P.gold, lw: 1.6 });
          [0, 1, 2].forEach((n) => pen.line(q[0] - 13, q[1] - 8 + n * 8, q[0] - 13 + [24, 17, 21][n], q[1] - 8 + n * 8, { color: P.gold, lw: 2 }));
        });
        hop.forEach((t, i) => {
          if (t <= 0 || t >= 1) return;
          const a = i ? S.tiles[i - 1] : d, q = to(a, S.tiles[i], E.glide(t));
          pen.dot(q[0], q[1], 7, { fill: P.gold, glow: P.gold, blur: 20 });
        });
        if (home > 0 && home < 1) { const q = to(d, from, E.glide(home)); pen.dot(q[0], q[1], 6, { fill: P.fam.tools, glow: P.fam.tools, blur: 16 }); }
      }
      const direct = [];
      trips.forEach((t) => { direct.push({ kind: "call", a: E.io(sub(t, 0, 0.12)) }); direct.push({ kind: "result", a: E.io(sub(t, 0.88, 1)) }); });
      strip(pen, S, S.sy, "ONE CALL AT A TIME", direct, lerp(1, 0.5, coded));
      strip(pen, S, S.sy + S.gap, "AS CODE", [{ kind: "script", a: E.io(sub(p2, 0.3, 0.38)) }, { kind: "printed", a: E.io(sub(p2, 0.92, 1)) }], coded);
      pen.text("what lands in the context", S.sx + S.sw, S.sy - (S.down ? 44 : 12), { font: "serif", italic: true, size: 15, align: "right", color: P.ink3 });
    });
  }

  function draw(pen, k, c) {
    const away = k.e(1, 0.04, 0.3) * (1 - k.e(3, 0.05, 0.3)), on = k.e(1, 0.1, 0.4) * (1 - k.e(3, 0, 0.25));
    const u = k.e(1, 0.02, 0.36) * (1 - k.e(3, 0, 0.3));
    miniLoop(pen, c, c.W * (c.portrait ? 0.07 : 0.085), STEP, on);
    if (away < 1) rows(pen, k, c, 1 - away);
    if (k.at >= 1 && k.at <= 3 && (on > 0 || u > 0)) stage(pen, k, c, on, u);
  }

  const name = (hid) => esc(M.HS[hid].name);
  const code = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");
  const and = (list) => (list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list[list.length - 1]);
  const dimItem = (hid, dim) => { const v = M.HS[hid].dimensions[dim]; return { hid, title: M.HS[hid].name + " · " + M.category(dim, v.category).label, text: v.detail, confidence: v.confidence, evidence: v.evidence }; };
  const segItem = (hid) => (s) => ({ hid, title: s.label + (s.tokens != null ? " · " + fmt(s.tokens) + " tokens (" + s.basis + ")" : ""), text: s.block.purpose, confidence: s.block.confidence, evidence: s.block.evidence });
  const theme = () => { const t = M.D.themes.filter((x) => x.id === "tools-as-code")[0]; return t ? t.instances.concat(t.counterexamples || []).map((i) => ({ hid: i.harness, title: M.HS[i.harness].name, text: i.how, confidence: i.confidence, evidence: i.evidence })) : []; };
  const first = (s) => { const m = /^.*?[.!?](?=\s+[A-Z]|$)/.exec(s); return m ? m[0] : s; };
  const sketch = () => "A sketch, not a measurement: the data has no sizes for tool results, so the blocks are illustrative.";
  function moved() {
    const way = (hid) => M.HS[hid].dimensions.tool_interface.category;
    return M.ORDER.map(M.toolList).filter((l) => l.sized && l.own && l.tokens > 0 && way(l.hid) !== "direct").sort((a, b) => b.guide / b.tokens - a.guide / a.tokens)[0] || null;
  }

  const beats = [
    {
      ch: ["V", "The tools"], anim: 4.4, rest: 5,
      cap: (c) => {
        const l = M.toolList(c.h), open = "Every request carries a list of the tools the model may ask for. ";
        if (!l.sized) return open + hn(c) + " sends one too, but its size is not public.";
        if (!l.own) return open + hn(c) + " defines none of its own. Its agents bring theirs, and it adds about <b>" + fmt(l.tokens) + "</b> tokens for the tools it serves them.";
        return open + hn(c) + (l.count != null ? " declares <b>" + l.count + "</b> tool" + (l.count === 1 ? "" : "s") + " in" : "’s takes") + " about <b>" + fmt(l.tokens) + "</b> tokens, <b>" + Math.round(l.share * 100) + "%</b> of its opening request.";
      },
      note: () => {
        const sized = M.toolRanking().map(M.toolList).filter((l) => l.sized && l.own), a = sized[0], z = sized[sized.length - 1];
        return "Bars are to scale, from " + name(a.hid) + "’s " + fmt(a.tokens) + " tokens to " + name(z.hid) + "’s " + fmt(z.tokens) + ". A tool counts when it is declared with its own schema in a default first request.";
      },
      src: (c) => M.toolList(c.h).segs.map(segItem(c.h)).concat([dimItem(c.h, "tool_interface")]),
    },
    {
      anim: 8, rest: 3, prov: false,
      cap: () => "The plain way is one call at a time. The model asks for a tool, the harness runs it, and the result goes back into the context. " + cap(word(TILES.length)) + " tools mean " + word(TILES.length) + " round trips, and " + word(TILES.length) + " results to carry from then on.",
      note: sketch,
    },
    {
      anim: 8, rest: 4, prov: false,
      cap: () => "The other way is code. The model writes one short program that calls all " + word(TILES.length) + " tools inside a sandbox, and only what the program prints comes back.",
      note: sketch,
      src: theme,
    },
    {
      anim: 4.4, rest: 8,
      cap: (c) => {
        const parts = M.toolWays().map((g) => "<b>" + word(g.members.length) + "</b> " + (g.members.length === 1 ? g.one : g.some));
        return "Out of the box, " + and(parts) + ". " + hn(c) + ": " + code(M.HS[c.h].dimensions.tool_interface.summary) + ".";
      },
      note: () => "Grouped by what each harness does with default settings. Hover a row for the mechanism.",
      src: () => M.ORDER.map((hid) => dimItem(hid, "tool_interface")),
    },
    {
      anim: 4.6, rest: 7, prov: false,
      cap: () => {
        const gs = M.toolReach(), kept = gs.filter((g) => g.how), away = flat(gs.filter((g) => !g.how)), n = flat(kept).length;
        const rest = away.length ? " " + and(away.map(name)) + (away.length === 1 ? " leaves that to the agents it drives." : " leave that to the agents they drive.") : "";
        return "Now connect a server that offers more tools. <b>" + cap(word(n)) + "</b> of the " + word(M.ORDER.length) + " keep the full definitions out of the request until one is needed: " + and(kept.map((g, i) => word(g.members.length) + (i ? " " : " reach" + (g.members.length === 1 ? "es" : "") + " them ") + g.how)) + "." + rest;
      },
      note: (c) => {
        const l = M.toolList(c.h);
        return l.added != null ? "The gold sliver is what one example server adds to " + name(c.h) + "’s request: about " + fmt(l.added) + " tokens. It grows with the server." : "";
      },
      src: () => M.ORDER.map((hid) => dimItem(hid, "mcp")),
    },
    {
      anim: 4.4, rest: 6,
      cap: (c) => {
        const x = moved(), l = M.toolList(c.h);
        const lead = x ? "Code does not make the list free. It moves it. " + name(x.hid) + "’s " + (x.count === 1 ? "one tool is" : "tools are") + " <b>" + fmt(x.tokens) + "</b> tokens, and <b>" + fmt(x.guide) + "</b> more go to instructions describing what is inside." : "Code does not make the list free. It moves it.";
        if (!l.sized || !l.own || (x && x.hid === c.h)) return lead;
        return lead + " " + hn(c) + (l.guide ? " spends <b>" + fmt(l.guide) + "</b> on tool instructions beside a list of " + fmt(l.tokens) + "." : " has no separate tool instructions beside its list of " + fmt(l.tokens) + ".");
      },
      note: () => "The second bar is the part of each request’s instructions that explains how to use its tools.",
      src: (c) => { const x = moved(), mine = M.toolList(c.h).guides.map(segItem(c.h)); return x && x.hid !== c.h ? mine.concat(x.guides.map(segItem(x.hid))) : mine; },
    },
    {
      anim: 2.4, rest: 8, prov: false,
      cap: (c) => {
        const b = M.toolBet(c.h);
        return b ? "No one has settled this. " + hn(c) + "’s bet: <b>" + code(b.title) + "</b>. " + code(first(b.rationale)) : "No one has settled this. For " + hn(c) + "’s choice, the data records no stated bet.";
      },
      note: (c) => { const b = M.toolBet(c.h); return b ? "The cost: " + code(b.tradeoff) : ""; },
      src: (c) => { const b = M.toolBet(c.h); return (b ? [{ hid: c.h, title: b.title, text: b.rationale + " The cost: " + b.tradeoff, confidence: b.confidence, evidence: b.evidence }] : []).concat(theme()); },
    },
    {
      anim: 5, rest: 6, prov: false,
      cap: (c) => {
        const steps = M.toolSteps(), years = {};
        steps.forEach((m) => { const y = m.date.slice(0, 4); years[y] = (years[y] || 0) + 1; });
        const top = Object.keys(years).sort((a, b) => years[b] - years[a])[0], mine = steps.filter((m) => m.harness === c.h), last = mine[mine.length - 1];
        return "And none of it is old. The data dates <b>" + word(steps.length) + "</b> changes to how a model reaches its tools, <b>" + word(years[top]) + "</b> of them in " + top + "." + (last ? " " + hn(c) + "’s latest, on " + M.longDate(last.date) + ": " + code(last.title) + "." : "") + " However a call arrives, something still has to decide whether it may run.";
      },
      note: () => "One dot per dated change to a tool interface in the timeline. Hover a dot for what changed.",
      src: () => M.toolSteps().map((m) => ({ hid: m.harness, title: dated(m) + " · " + M.HS[m.harness].name + ": " + m.title, text: m.detail || m.title, confidence: m.confidence, evidence: m.evidence })),
    },
  ];

  window.FilmScenes = window.FilmScenes || [];
  window.FilmScenes.push({ id: "tools", sizes: true, beats, draw });
})();

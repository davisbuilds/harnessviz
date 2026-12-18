(function () {
  "use strict";

  const C = window.FilmCore, M = window.FilmModel;
  if (!M) return;
  const { miniLoop, hn } = window.FilmParts;
  const { lerp, clamp, sub, E, rgba, mix, mixHex, esc, fmt, word, cap } = C;
  const STAGES = M.D.loopStages;
  const stageIndex = (id) => Math.max(0, STAGES.findIndex((s) => s.id === id));
  const zoom = (a, b, t) => Math.exp(lerp(Math.log(a), Math.log(b), t));
  const pct = (n) => (Math.round(n * 10) / 10).toString();
  const PAD_FAM = 110, PAD_TIER = 420;

  function geo(c) {
    const pt = c.portrait, x0 = c.W * (pt ? 0.07 : 0.085), fw = c.W - 2 * x0;
    return { x0, fw, hMain: pt ? 84 : 82, yMain: c.H * (pt ? 0.33 : 0.43), yTop: c.H * (pt ? 0.14 : 0.15) };
  }

  function tierColor(P, tier) {
    if (tier === "global") return P.gold;
    if (tier === "session") return mixHex(P.gold, P.bg, 0.52);
    if (tier === "turn") return mixHex(P.coral, P.bg, 0.45);
    if (tier === "uncached") return P.coral;
    return P.ink3;
  }

  function place(req, x, ppt, ghostW) {
    const rects = [];
    let at = x;
    if (!req.sized) {
      const w = ghostW / Math.max(1, req.segs.length);
      req.segs.forEach((s) => { rects.push({ s, x: at, w }); at += w; });
      return { rects, w: ghostW };
    }
    req.segs.forEach((s) => { const w = s.tokens != null ? s.tokens * ppt : 6; rects.push({ s, x: at, w }); at += w; });
    return { rects, w: at - x };
  }

  function segHit(pen, hid, r, y, h, extra) {
    const s = r.s, b = s.block;
    pen.hit(r.x, y - 4, Math.max(r.w, 4), h + 8, Object.assign({
      id: "seg-" + hid + "-" + s.id,
      title: s.label,
      text: b.purpose,
      foot: (s.tokens != null ? fmt(s.tokens) + " tokens, " + s.basis : "size not public") + " · " + s.tier + " · " + b.confidence,
    }, extra || {}));
  }

  function drawBar(pen, c, req, o) {
    const P = pen.pal, lay = place(req, o.x, o.ppt, o.ghostW || 0), h = o.h;
    const r = Math.min(8, h / 4);
    if (!req.sized) {
      lay.rects.forEach((q, i) => {
        const a = o.reveal ? o.reveal(i) : 1;
        pen.a(a, () => {
          pen.box(q.x + 3, o.y, q.w - 6, h, { r, stroke: P.ink3, dash: [4, 5], fill: rgba(P.fam[q.s.fam], 0.1) });
          const lines = pen.wrap(q.s.base, q.w - 22, { size: 11 });
          if (lines.length <= 3 && q.w > 90 * pen.fs) pen.lines(lines, q.x + q.w / 2, o.y + h / 2 - ((lines.length - 1) * 7 * pen.fs) + 4, 14, { size: 11, align: "center", color: P.ink2 });
          else pen.dot(q.x + q.w / 2, o.y + h / 2, 4, { fill: P.fam[q.s.fam] });
        });
        if (o.hit) segHit(pen, req.hid, q, o.y, h, o.pick ? { pick: req.hid } : null);
      });
      return lay;
    }
    const whole = !o.reveal;
    const cx = pen.ctx;
    if (whole) { cx.save(); pen.rr(o.x, o.y, Math.max(lay.w, 2), h, r); cx.clip(); }
    lay.rects.forEach((q, i) => {
      const a = o.reveal ? o.reveal(i) : 1;
      if (a <= 0) return;
      const dy = o.reveal ? (1 - a) * -34 : 0;
      cx.globalAlpha = pen.alpha * a;
      cx.fillStyle = q.s.tokens == null ? pen.hatch(P.ink3) : o.color(q.s);
      cx.fillRect(q.x, o.y + dy, Math.max(q.w, 0.6), h);
      if (q.w > 5) { cx.fillStyle = P.bg; cx.globalAlpha = pen.alpha * a * 0.9; cx.fillRect(q.x + q.w - 1, o.y + dy, 1, h); }
    });
    cx.globalAlpha = pen.alpha;
    if (whole) cx.restore();
    if (o.hit) {
      lay.rects.forEach((q) => {
        segHit(pen, req.hid, q, o.y, h, o.pick ? { pick: req.hid } : null);
        if (c.hover === "seg-" + req.hid + "-" + q.s.id) pen.box(q.x, o.y - 3, Math.max(q.w, 3), h + 6, { r: 3, stroke: P.ink, lw: 1.5 });
      });
    }
    return lay;
  }

  function topLabels(pen, c, lay, y, G, alpha) {
    if (alpha <= 0) return;
    const P = pen.pal, n = c.portrait ? 2 : 4;
    const big = lay.rects.filter((q) => q.s.tokens != null && q.w > 5).sort((a, b) => b.s.tokens - a.s.tokens).slice(0, n).sort((a, b) => a.x - b.x);
    const ends = [-1e9, -1e9];
    big.forEach((q) => {
      const o = { size: 13.5 }, text = q.s.base, num = fmt(q.s.tokens);
      const w = pen.measure(text, o) + 10 + pen.measure(num, { size: 12 });
      const lx = clamp(q.x, G.x0, G.x0 + G.fw - w);
      const row = lx < ends[0] + 18 ? 1 : 0;
      ends[row] = lx + w;
      const ly = y - 18 - row * 26 * pen.fs;
      pen.a(alpha, () => {
        pen.line(q.x + 1, y - 4, q.x + 1, ly + 5, { color: P.ink3, lw: 1 });
        pen.text(text, lx + 7, ly, Object.assign({ color: P.ink }, o));
        pen.text(num, lx + 17 + pen.measure(text, o), ly, { size: 12, color: P.ink3 });
      });
    });
  }

  function legend(pen, c, items, x, y, maxW, alpha, o) {
    if (alpha <= 0) return y;
    o = o || {};
    const fs = pen.fs, size = o.size || 13, gap = 28, lh = 27 * fs;
    let cx = x, cy = y;
    items.forEach((it) => {
      const w = 16 + pen.measure(it.label, { size, weight: it.bold ? 500 : 400 }) + (it.value ? 8 + pen.measure(it.value, { size: size - 1 }) : 0);
      if (cx + w > x + maxW + 1 && cx > x) { cx = x; cy += lh; }
      const ix = cx;
      pen.a(alpha * (it.alpha == null ? 1 : it.alpha), () => {
        if (it.dash) pen.line(ix, cy - 4, ix + 9, cy - 4, { color: it.color, lw: 3, dash: [3, 3] });
        else if (it.ring) pen.dot(ix + 5, cy - 4, 4.5, { stroke: it.color, lw: 1.5 });
        else pen.dot(ix + 5, cy - 4, 5, { fill: it.color });
        pen.text(it.label, ix + 16, cy, { size, color: it.ink || pen.pal.ink, weight: it.bold ? 500 : 400 });
        if (it.value) pen.text(it.value, ix + 24 + pen.measure(it.label, { size, weight: it.bold ? 500 : 400 }), cy, { size: size - 1, color: pen.pal.ink3 });
      });
      if (it.hit) pen.hit(ix - 4, cy - 18 * fs, w + 8, 26 * fs, it.hit);
      cx += w + gap;
    });
    return cy + lh;
  }

  function stacked(c) {
    return c.portrait || c.tight;
  }

  function rowsLayout(c, G, n, pad) {
    const top = c.H * (stacked(c) ? 0.06 : 0.09), bottom = c.H * (stacked(c) ? 0.985 : 0.95), step = (bottom - top) / n;
    const h = stacked(c) ? Math.min(30, step * 0.34) : Math.min(28, step * 0.42);
    return { step, h, y: (i) => top + step * i + (stacked(c) ? step * 0.52 : (step - h) / 2), ppt: (G.fw - pad) / M.maxTotal() };
  }

  function strategyOrder() {
    const by = {};
    M.ORDER.forEach((hid) => { const k = M.HS[hid].dimensions.cache_strategy.category; (by[k] = by[k] || []).push(hid); });
    const groups = Object.keys(by).map((k) => ({ cat: M.category("cache_strategy", k), members: by[k] })).sort((a, b) => b.members.length - a.members.length || a.cat.label.localeCompare(b.cat.label));
    const order = [];
    groups.forEach((g) => g.members.sort((a, b) => M.request(b).total - M.request(a).total).forEach((hid, i) => order.push({ hid, cat: g.cat, first: i === 0, size: g.members.length })));
    return { groups, order };
  }

  function weight(c, hid) {
    return hid === c.h ? c.hm : hid === c.hp ? 1 - c.hm : 0;
  }

  const IDLE = { "keep-warm": "keeps warm", compact: "compacts at the edge" }, SHORT = { "keep-warm": "keeps warm", compact: "compacts" };
  const idleTag = (i) => IDLE[i.action] + (i.on ? "" : ", off by default");
  const idleOn = (hid, action) => M.idle(hid).some((i) => i.on && (!action || i.action === action));

  function idleMarks(pen, c, G, L, hid, y, end, idleA, k) {
    const P = pen.pal, acts = M.idle(hid), st = stacked(c), ty = st ? y - 9 : y + L.h / 2 + 1, gap = st ? 10 : 18;
    let x = st ? G.x0 + G.fw * 0.36 : G.x0 + G.fw - PAD_TIER + 110;
    const put = (s, o) => { pen.text(s, x, ty, Object.assign({ size: st ? 10.5 : 12.5, base: st ? "alphabetic" : "middle", alpha: idleA }, o)); x += pen.measure(s, Object.assign({ size: st ? 10.5 : 12.5 }, o)) + gap; };
    acts.forEach((i) => put((st ? SHORT : IDLE)[i.action], { color: i.on ? P.gold : P.ink3, weight: i.on ? 500 : 400 }));
    if (acts.some((i) => !i.on)) put(st ? "off" : "off by default", { color: P.ink3, italic: true });
    const run = k.after(10);
    if (!idleOn(hid, "keep-warm") || run <= 0) return;
    const period = 2.5, u = (run % period) / period, fade = Math.min(clamp(u / 0.1), clamp((1 - u) / 0.1));
    pen.a(idleA * fade, () => pen.dot(lerp(G.x0, end, u), y + L.h / 2, st ? 3.5 : 4.5, { fill: P.ink, glow: P.gold, blur: 14 }));
  }

  function drawRows(pen, c, G, mode, alpha, skip, k) {
    if (alpha <= 0) return;
    const P = pen.pal, fs = pen.fs, idleA = mode === "tier" && k ? k.e(10, 0.05, 0.4) * (1 - k.e(11, 0, 0.3)) : 0;
    const strat = mode === "tier" ? strategyOrder() : null;
    const list = strat ? strat.order : M.ranking().map((r) => ({ hid: r.hid }));
    const pad = stacked(c) ? 0 : strat ? PAD_TIER : PAD_FAM;
    const L = rowsLayout(c, G, list.length, pad);
    list.forEach((row, i) => {
      const hid = row.hid, req = M.request(hid), y = L.y(i), w = weight(c, hid), hc = P.h[hid];
      const a = alpha * (0.78 + 0.22 * Math.max(w, c.hover === "row-" + hid ? 0.7 : 0)) * lerp(1, idleOn(hid) ? 1 : 0.45, idleA);
      pen.a(a, () => {
        const name = M.HS[hid].name;
        if (stacked(c)) pen.text(name, G.x0, y - 9, { size: 12, color: w > 0.5 ? hc : P.ink, weight: w > 0.5 ? 500 : 400 });
        else pen.text(name, G.x0 - 16, y + L.h / 2 + 1, { size: 13, align: "right", base: "middle", color: w > 0.5 ? hc : P.ink, weight: w > 0.5 ? 500 : 400 });
        if (w > 0.02 && !stacked(c)) pen.dot(G.x0 - 16 - pen.measure(name, { size: 13, weight: 500 }) - 12, y + L.h / 2, 3.5, { fill: rgba(hc, w) });
        let end = G.x0;
        if (hid !== skip) {
          const lay = drawBar(pen, c, req, { x: G.x0, y, h: L.h, ppt: L.ppt, ghostW: G.fw * 0.36, color: (s) => (mode === "tier" ? tierColor(P, s.tier) : P.fam[s.fam]) });
          end = G.x0 + lay.w;
          if (mode === "tier") lay.rects.forEach((q) => { if (q.s.mark) flag(pen, q.x + q.w, y, L.h, 1, 0.8); });
        } else end = G.x0 + place(req, G.x0, L.ppt, G.fw * 0.36).w;
        const total = req.sized ? fmt(req.total) : stacked(c) && strat ? "" : "sizes not public";
        if (stacked(c)) pen.text(total, G.x0 + G.fw, y - 9, { size: 11, align: "right", color: P.ink3, alpha: 1 - idleA });
        else pen.text(total, end + 12, y + L.h / 2 + 1, { size: 12, base: "middle", color: P.ink2 });
        if (idleA > 0) idleMarks(pen, c, G, L, hid, y, end, idleA, k);
        if (strat && row.first && idleA < 1) pen.a(1 - idleA, () => {
          const span = (row.size - 1) * L.step;
          if (stacked(c)) pen.text(row.cat.label, G.x0 + G.fw * 0.4, y - 9, { size: 10.5, color: P.gold, max: G.fw * 0.42 });
          else {
            const bx = G.x0 + G.fw - pad + 96;
            pen.line(bx, y - 2, bx, y + L.h + span + 2, { color: P.ink3, lw: 1.5 });
            pen.text(row.cat.label, bx + 14, y + L.h / 2 + span / 2 + 1, { font: "serif", size: 19, base: "middle", color: P.ink, max: pad - 110 });
          }
        });
      });
      const d = M.HS[hid].dimensions[strat ? "cache_strategy" : "tool_interface"], acts = M.idle(hid);
      if (idleA > 0.5) pen.hit(stacked(c) ? G.x0 : 0, y - (stacked(c) ? L.step * 0.5 : (L.step - L.h) / 2), stacked(c) ? G.fw : c.W, L.step, {
        id: "row-" + hid, pick: hid, title: M.HS[hid].name + " while idle",
        text: acts.length ? acts.map((i) => cap(idleTag(i)) + ". " + i.trigger + ". " + (i.limit ? i.limit + ". " : "") + i.detail).join(" ") : "Nothing in the data: no requests sent to keep the cache, and no compaction timed to it.",
        foot: acts.length ? acts.map((i) => i.confidence).join(" · ") : "idle",
      });
      else pen.hit(stacked(c) ? G.x0 : 0, y - (stacked(c) ? L.step * 0.5 : (L.step - L.h) / 2), stacked(c) ? G.fw : c.W, L.step, {
        id: "row-" + hid, pick: hid, title: M.HS[hid].name,
        text: strat ? d.summary : req.sized ? fmt(req.total) + " tokens in the opening request." : "The parts are documented; sizes and order are not public.",
        foot: strat ? row.cat.label + " · " + d.confidence : "select this harness",
      });
    });
  }

  function rowY(c, G, hid, mode) {
    const list = mode === "tier" ? strategyOrder().order.map((r) => r.hid) : M.ranking().map((r) => r.hid);
    const L = rowsLayout(c, G, list.length, stacked(c) ? 0 : mode === "tier" ? PAD_TIER : PAD_FAM);
    return { y: L.y(Math.max(0, list.indexOf(hid))), h: L.h, ppt: L.ppt };
  }

  function flag(pen, x, y, h, p, k) {
    if (p <= 0) return;
    const P = pen.pal, s = (k || 1) * 7, cx = pen.ctx, top = y - 15 * (k || 1);
    pen.a(p, () => {
      pen.line(x, top, x, y + h, { color: P.ink, lw: 1.5 });
      cx.beginPath();
      cx.moveTo(x, top); cx.lineTo(x + s * 1.3, top + s * 0.55); cx.lineTo(x, top + s * 1.1); cx.closePath();
      cx.fillStyle = P.ink; cx.fill();
    });
  }

  function demoState(c, hid) {
    const a = M.BY[hid];
    if (c.user[hid]) return c.user[hid];
    const d = M.demo(hid);
    return d ? d.state : M.L.defaultState(a);
  }
  function changePhrase(hid, state) {
    const a = M.BY[hid], base = M.L.defaultState(a);
    const ch = a.toggles.filter((t) => state[t.id] !== base[t.id]);
    if (!ch.length) return null;
    if (ch.length > 1) return "Change " + word(ch.length) + " settings";
    const t = ch[0], v = state[t.id];
    return t.options ? "Switch “" + esc(t.label) + "” to " + esc(v) : (v ? "Turn on “" : "Turn off “") + esc(t.label) + "”";
  }

  function underline(pen, x, w, y, color, p, dash) {
    if (w <= 0 || p <= 0) return;
    pen.line(x, y, x + w, y, { color, lw: 5, p, dash });
  }

  function board(pen, c, G, hid, top, alpha, k) {
    if (alpha <= 0) return;
    const P = pen.pal, fs = pen.fs, groups = M.fates(hid).filter((g) => g.items.length);
    const cols = c.portrait ? 2 : 5, labelW = c.portrait ? 0 : 236, gap = 10;
    const tw = (G.fw - labelW - gap * (cols - 1)) / cols, th = c.portrait ? 30 * fs : 60;
    const rows = groups.reduce((n, g) => n + Math.ceil(g.items.length / cols), 0);
    const room = c.H * 0.97 - top, band = c.portrait ? 26 * fs : 0;
    const need = rows * (th + gap) + groups.length * (band + 18);
    const s = Math.min(1, room / need);
    let y = top, n = 0;
    groups.forEach((g) => {
      const tone = g.id === "leave" ? P.coral : g.id === "shrink" ? P.fam.talk : P.gold;
      pen.a(alpha, () => {
        if (c.portrait) pen.text(g.label.toUpperCase() + "  " + g.items.length, G.x0, y + 14 * fs * s, { size: 10.5, ls: 1.8, color: tone });
        else {
          pen.text(g.label, G.x0, y + 26, { font: "serif", size: 20, color: P.ink, max: labelW - 16 });
          pen.text(String(g.items.length), G.x0, y + 50, { size: 13, color: tone });
        }
      });
      y += band * s;
      g.items.forEach((f, i) => {
        const col = i % cols, row = Math.floor(i / cols);
        const x = G.x0 + labelW + col * (tw + gap), ty = y + row * (th + gap) * s;
        const a = k.e(14, 0.3 + n * 0.025, 0.55 + n * 0.025);
        n++;
        const gone = f.fate === "dropped" || f.fate === "cleared";
        pen.a(alpha * a, () => {
          pen.box(x, ty + (1 - a) * 14, tw, th * s, { r: 8, fill: rgba(tone, c.hover === "fate-" + f.target ? 0.2 : 0.08), stroke: rgba(tone, gone ? 0.9 : 0.55), lw: 1.3, dash: f.fate === "persisted" ? [4, 4] : null });
          if (c.portrait) pen.text(f.target, x + 10, ty + th * s / 2 + 1, { font: "serif", size: 12.5, base: "middle", color: P.ink, max: tw - 20 });
          else {
            pen.text(f.fate.toUpperCase(), x + 12, ty + 19 * s, { size: 9.5, ls: 1.6, color: tone });
            pen.text(f.target, x + 12, ty + 42 * s, { font: "serif", size: 15, color: P.ink, max: tw - 24 });
          }
        });
        pen.hit(x, ty, tw, th * s, { id: "fate-" + f.target, title: f.target, text: f.detail, foot: f.fate + " · " + f.confidence });
      });
      y += Math.ceil(g.items.length / cols) * (th + gap) * s + 18 * s;
    });
  }

  function draw(pen, k, c) {
    const P = pen.pal, G = geo(c), fs = pen.fs, x0 = G.x0, fw = G.fw;
    const sShared = fw / M.maxTotal(), sWin = fw / M.WINDOW, sTurn = sShared * 0.6;
    const hTurn = c.portrait ? 54 : 52, turnStep = hTurn + (c.portrait ? 104 : 98), yT = c.H * (c.portrait ? 0.4 : 0.44) - turnStep - hTurn / 2;
    const yA = c.H * (c.portrait ? 0.16 : 0.2), yB = yA + G.hMain + (c.portrait ? 170 : 104);

    const e3 = k.e(3, 0, 0.5), out3 = k.e(4, 0, 0.35), e9 = k.e(9, 0, 0.5), out9 = k.e(11, 0, 0.35);
    const rows3 = e3 * (1 - out3), rows9 = e9 * (1 - out9);
    const inRows3 = k.p(3, 0, 0.5) >= 1 && k.p(4) <= 0, inRows9 = k.p(9, 0, 0.5) >= 1 && k.p(11) <= 0;
    const tierMix = k.e(8, 0.1, 0.55) * (1 - k.e(11, 0.1, 0.5));
    const win4 = k.e(4, 0.2, 0.65) * (1 - k.e(5, 0, 0.3)), win10 = k.e(11, 0.1, 0.5);
    const win = Math.max(win4, win10);
    const e13 = k.e(14, 0, 0.35);
    const yWin = lerp(G.yMain, G.yTop, e13);
    const loopAt = lerp(stageIndex("assemble"), stageIndex("budget"), k.e(11, 0, 0.4));

    miniLoop(pen, c, G.x0, loopAt, k.e(0, 0, 0.4) * (1 - rows3) * (1 - rows9));

    if (win > 0) {
      pen.a(win, () => {
        pen.box(x0 - 7, yWin - 7, fw + 14, G.hMain + 14, { r: 13, stroke: P.ink3, lw: 1.5, p: Math.max(k.e(4, 0.2, 0.65), win10) });
        for (let i = 0; i <= 4; i++) {
          const x = x0 + (fw * i) / 4;
          pen.line(x, yWin + G.hMain + 12, x, yWin + G.hMain + 19, { color: P.ink3, lw: 1 });
          pen.text(i ? i * 50 + "k" : "0", x, yWin + G.hMain + 22 + 14 * fs, { size: 10.5, color: P.ink3, align: i === 0 ? "left" : i === 4 ? "right" : "center" });
        }
        pen.text("CONTEXT WINDOW · " + fmt(M.WINDOW) + " TOKENS", x0 + fw, yWin + G.hMain + 22 + 40 * fs, { size: 10.5, ls: 2, color: P.ink3, align: "right", alpha: 1 - e13 });
      });
    }

    drawRows(pen, c, G, "fam", rows3, inRows3 ? null : c.h);
    drawRows(pen, c, G, "tier", rows9, inRows9 ? null : c.h, k);

    c.each((hid, ha) => {
      const req = M.request(hid), hc = P.h[hid];
      const r3 = rowY(c, G, hid, "fam"), r9 = rowY(c, G, hid, "tier");
      const st7 = demoState(c, hid), req7 = M.request(hid, st7), reuse = req.a.ordered ? M.reuse(hid, st7) : null;
      const s7 = fw / Math.max(M.maxTotal(), req.total, req7.total);

      let ppt = sShared, y = G.yMain, h = G.hMain;
      ppt = zoom(ppt, r3.ppt, e3); y = lerp(y, r3.y, e3); h = lerp(h, r3.h, k.e(3, 0, 0.25));
      const w4 = k.e(4, 0.1, 0.7);
      ppt = zoom(ppt, sWin, w4); y = lerp(y, G.yMain, out3 > 0 ? k.e(4, 0, 0.5) : 0); h = lerp(h, G.hMain, k.e(4, 0, 0.5));
      const t5 = k.e(5, 0, 0.5);
      ppt = zoom(ppt, sTurn, t5); y = lerp(y, yT, t5); h = lerp(h, hTurn, t5);
      const t7 = k.e(7, 0, 0.35);
      ppt = zoom(ppt, s7, t7); y = lerp(y, yA, t7); h = lerp(h, G.hMain, t7);
      const t8 = k.e(8, 0, 0.4);
      ppt = zoom(ppt, sShared, t8); y = lerp(y, G.yMain, t8);
      ppt = zoom(ppt, r9.ppt, e9); y = lerp(y, r9.y, e9); h = lerp(h, r9.h, k.e(9, 0, 0.25));
      const t10 = k.e(11, 0.05, 0.6);
      ppt = zoom(ppt, sWin, t10); y = lerp(y, G.yMain, k.e(11, 0, 0.45)); h = lerp(h, G.hMain, k.e(11, 0, 0.45));
      y = lerp(y, G.yTop, e13);

      const base = pen.alpha, lk = ha >= 1 ? 1 : clamp(ha * 2 - 1) / Math.max(ha, 0.001);
      const from = M.request(c.hp), to = M.request(c.h), morph = ha < 1 && from.sized && to.sized;
      if (morph) ppt *= lerp(from.total, to.total, c.hm) / req.total;
      const n = req.segs.length;
      const built = k.p(1) >= 1;
      const mainAlpha = (inRows3 || inRows9 ? 0 : 1) * k.e(1, 0, 0.2);
      const color = (s) => mix(P.fam[s.fam], tierColor(P, s.tier), tierMix);
      const ghostW = fw * lerp(1, 0.36, Math.max(e3 * (1 - out3), e9 * (1 - out9))) * lerp(1, 0.6, k.e(5, 0, 0.5) * (1 - t7)) * lerp(1, 0.2, Math.max(w4 * (1 - t5), t10));

      pen.a(ha, () => {
        let lay = place(req, x0, ppt, ghostW);
        const userRect = lay.rects.filter((q) => q.s.kind === "user_input")[0];

        const pill = k.e(0, 0.1, 0.6), fly = k.e(1, 0, 0.3);
        const gone = k.e(1, 0.22, 0.4);
        if (pill > 0 && gone < 1) {
          const pw = 210, tx = userRect ? userRect.x : x0, tw = userRect ? Math.max(userRect.w, 3) : 3;
          const px = lerp(c.W / 2 - pw / 2, tx, fly), w = lerp(pw, tw, fly);
          pen.a(pill * (1 - gone), () => {
            pen.box(px, y, w, h, { r: lerp(h / 2, 2, fly), fill: P.fam.you });
            pen.a(1 - k.e(1, 0, 0.12), () => {
              pen.text("your message", c.W / 2, y - 22, { font: "serif", italic: true, size: 22, align: "center", color: P.ink });
              pen.text(req.sized ? "about " + fmt(req.user) + (req.user === 1 ? " token" : " tokens") : "size not public", c.W / 2, y + h + 34 * fs, { size: 12, align: "center", color: P.ink3 });
            });
          });
        }

        if (mainAlpha > 0) {
          pen.a(mainAlpha, () => {
            lay = drawBar(pen, c, req, {
              x: x0, y, h, ppt, ghostW, color, hit: rows3 <= 0 && rows9 <= 0,
              reveal: built ? null : (i) => k.e(1, 0.2 + (0.5 * i) / n, 0.36 + (0.5 * i) / n),
            });
          });
        }

        const counterA = k.e(1, 0.15, 0.3) * (1 - k.e(3, 0, 0.3));
        if (counterA > 0 && req.sized && !(morph && hid !== c.h)) {
          let shown = 0;
          req.segs.forEach((s, i) => { shown += (s.tokens || 0) * k.e(1, 0.2 + (0.5 * i) / n, 0.36 + (0.5 * i) / n); });
          if (morph) shown = lerp(from.total, to.total, c.hm) * (shown / req.total);
          const cy = y - (c.portrait ? 92 : 118) * (c.portrait ? fs * 0.75 : 1);
          pen.abs((morph ? base : base * ha) * counterA, () => {
            const num = fmt(shown), o = { size: c.portrait ? 30 : 62, weight: 500, color: P.ink };
            pen.text(num, x0, cy, o);
            pen.text("tokens in the opening request", x0 + pen.measure(num, o) + 16, cy, { font: "serif", italic: true, size: c.portrait ? 15 : 25, color: P.ink2 });
          });
        }
        topLabels(pen, c, lay, y, G, lk * k.e(1, 0.8, 1) * (1 - k.e(2, 0, 0.3)) * (req.sized ? 1 : 0));

        const youA = lk * k.e(1, 0.5, 0.8) * (1 - k.e(3, 0, 0.2)) * (userRect && req.sized ? 1 : 0);
        if (youA > 0) {
          const ux = userRect.x + userRect.w / 2;
          pen.a(youA, () => {
            pen.line(ux, y + h + 5, ux, y + h + 18, { color: P.fam.you, lw: 2 });
            pen.text("you", ux, y + h + 22 + 13 * fs, { size: 13, align: "center", color: P.fam.you, weight: 500 });
          });
        }

        const famA = k.e(2, 0, 0.2) * (1 - k.e(3, 0, 0.25));
        if (famA > 0 && req.sized) {
          const fams = M.families(req), yF = y + h + (c.portrait ? 120 : 92), hF = h * 0.72;
          let at = x0;
          const dest = {};
          fams.forEach((f) => { req.segs.forEach((s) => { if (s.fam === f.id) { dest[s.id] = at; at += (s.tokens || 0) * ppt; } }); });
          pen.a(famA, () => {
            lay.rects.forEach((q, i) => {
              const sp = k.e(2, 0.08 + (0.4 * i) / n, 0.5 + (0.4 * i) / n);
              if (sp <= 0 || q.s.tokens == null) return;
              pen.ctx.globalAlpha = pen.alpha * Math.min(1, sp * 4);
              pen.ctx.fillStyle = P.fam[q.s.fam];
              pen.ctx.fillRect(lerp(q.x, dest[q.s.id], sp), lerp(y, yF, sp), Math.max(q.w, 0.6), lerp(h, hF, sp));
            });
            pen.ctx.globalAlpha = pen.alpha;
            legend(pen, c, fams.map((f) => ({ color: P.fam[f.id], label: f.label, value: fmt(f.tokens) + " · " + Math.round(f.share * 100) + "%" })), x0, yF + hF + 40 * fs, fw, lk * k.e(2, 0.7, 1), { size: 14.5 });
          });
        }
        if (!req.sized) {
          const a = k.e(1, 0.6, 1) * (1 - k.e(3, 0, 0.2)) + k.e(7, 0.3, 0.6) * (1 - k.e(8, 0, 0.3));
          const lines = pen.wrap(M.HS[hid].dimensions[k.at >= 5 ? "cache_strategy" : "prompt_assembly"].summary, fw * 0.8, { font: "serif", size: 19, italic: true });
          pen.lines(lines, x0, y + h + 60 * fs, 28, { font: "serif", size: 19, italic: true, color: P.ink2, alpha: clamp(a) * lk });
        }

        const pctA = win4 * (req.sized ? 1 : 0);
        if (pctA > 0 && !(morph && hid !== c.h)) {
          const share = pct(((morph ? lerp(from.total, to.total, c.hm) : req.total) / M.WINDOW) * 100) + "%", o = { size: c.portrait ? 30 : 46, weight: 500, color: P.gold };
          pen.abs((morph ? base : base * ha) * pctA, () => {
            pen.text(share, x0, y - 30, o);
            pen.text("of the window, before any work", x0 + pen.measure(share, o) + 14, y - 30, { font: "serif", italic: true, size: c.portrait ? 15 : 21, color: P.ink2, max: fw * 0.6 });
          });
        }

        const turnsA = k.e(5, 0.3, 0.6) * (1 - t7);
        if (turnsA > 0) {
          const dW = fw * 0.13, cache = k.p(6, 0, 0.3);
          [1, 2].forEach((ti) => {
            const a = k.e(5, 0.3 * ti, 0.3 * ti + 0.3), ty = lerp(y, y + turnStep * ti, a);
            pen.a(turnsA * a * (ti === 2 ? 1 - 0.72 * k.e(6, 0, 0.3) : 1), () => {
              const tl = drawBar(pen, c, req, { x: x0, y: ty, h, ppt, ghostW, color });
              for (let j = 0; j < ti; j++) {
                const g = k.e(5, 0.3 * ti + 0.2 + j * 0.05, 0.3 * ti + 0.4 + j * 0.05);
                pen.box(x0 + tl.w + 3 + j * (dW + 3), ty, dW * g, h, { r: 5, fill: pen.hatch(P.ink2), stroke: P.ink3, lw: 1 });
              }
              pen.text("TURN " + (ti + 1), x0, ty - 12, { size: 10.5, ls: 2, color: P.ink3 });
              if (ti === 1) pen.text("+ reply and tool results", x0 + tl.w + 6, ty - 12, { size: 11, color: P.ink3, alpha: k.e(5, 0.7, 0.9) * (1 - cache), max: fw - tl.w - 8 });
              const cp = ti === 1 && req.sized ? M.prefix(hid) : null;
              if (cp) {
                const cw = cp.tokens * ppt, end = tl.w + dW + 3, sweep = k.e(6, 0.1, 0.5), fresh = k.e(6, 0.45, 0.7);
                const gold = fmt(cp.tokens) + " can come from cache", ly = ty + h + 16 + 16 * fs;
                pen.box(x0, ty, cw * sweep, h, { r: 0, fill: rgba(P.bg, 0.62) });
                underline(pen, x0, cw, ty + h + 10, P.gold, sweep);
                underline(pen, x0 + cw + 3, end - cw - 3, ty + h + 10, P.ink, fresh);
                pen.a(lk, () => {
                  if (cp.tokens > 0) pen.text(gold, x0, ly, { size: 12.5, color: P.gold, alpha: sweep });
                  pen.text("sent fresh", Math.max(x0 + cw + 6, cp.tokens > 0 ? x0 + pen.measure(gold, { size: 12.5 }) + 22 : x0), ly, { size: 12.5, color: P.ink, alpha: fresh });
                });
              }
            });
          });
          pen.text("TURN 1", x0, y - 12, { size: 10.5, ls: 2, color: P.ink3, alpha: turnsA });
        }

        const cmpA = t7 * (1 - k.e(8, 0, 0.3));
        if (cmpA > 0 && req.a.ordered) {
          const slide = k.e(7, 0.2, 0.5), by = lerp(y, yB, slide), zone = k.e(7, 0.55, 0.85);
          pen.a(cmpA, () => {
            pen.text("WHAT THE CACHE HOLDS · A DEFAULT SESSION", x0, y - 14 - (req.marks.size ? 12 : 0), { size: 10.5, ls: 2, color: P.ink3, alpha: lk });
            lay.rects.forEach((q) => { if (q.s.mark) flag(pen, q.x + q.w, y, h, k.e(7, 0.35, 0.55)); });
            let low = by + h + 34 + 18 * fs;
            pen.a(slide, () => {
              const bl = drawBar(pen, c, req7, { x: x0, y: by, h, ppt, color: (s) => P.fam[s.fam], hit: true });
              const ch = M.changeText(req.a, st7);
              pen.text(("THIS REQUEST" + (ch.length ? " · " + ch.join(", ") : " · NOTHING CHANGED")).toUpperCase(), x0, by - 14, { size: 10.5, ls: 2, color: P.ink2, max: fw, alpha: lk });
              const own = M.prefix(hid);
              const total = req7.total, matched = reuse ? reuse.matched : total, reusable = reuse ? reuse.reusable : own ? own.tokens : total;
              const ux = by + h + 12;
              underline(pen, x0, reusable * ppt, ux, P.gold, zone);
              underline(pen, x0 + reusable * ppt, (matched - reusable) * ppt, ux, P.coral, zone, [3, 6]);
              underline(pen, x0 + matched * ppt, bl.w - matched * ppt, ux, P.coral, zone);
              pen.box(x0 + matched * ppt, by, Math.max(0, bl.w - matched * ppt), h, { r: 0, stroke: rgba(P.coral, zone), lw: 2 });
              if (reuse && (reuse.divergesAt || matched < req.total)) {
                const dx = x0 + matched * ppt, dp = k.e(7, 0.45, 0.7);
                pen.line(dx, y - 8, dx, by + h + 22, { color: P.coral, lw: 1.5, dash: [5, 5], p: dp });
                const label = reuse.divergesAt ? "first difference: " + reuse.divergesAt.label : "the request ends here";
                const lw = pen.measure(label, { size: 12.5 });
                pen.text(label, dx + 10 + lw > x0 + fw ? Math.max(x0, dx - 10 - lw) : dx + 10, c.portrait ? y + h + 34 * fs * 0.6 : (y + h + by) / 2 + 4, { size: 12.5, color: P.coral, alpha: dp * lk });
              }
              const items = [{ color: P.gold, label: fmt(reusable), value: "served from cache", bold: true }];
              if (total - reusable > 0) items.push({ color: P.coral, label: fmt(total - reusable), value: "sent fresh", bold: true });
              if (matched - reusable > 0) items.push({ color: P.coral, dash: true, label: fmt(matched - reusable), value: "of those " + (reuse && reuse.limitedBy === "cache-domain" ? "match, but belong to another cache" : (reuse ? reuse.limitedBy === "minimum" : own && !own.explicitMarkers) ? "match, but fall under the minimum" : "match, but sit after the last marker"), bold: true });
              low = legend(pen, c, items, x0, low, fw, zone * lk, { size: 14 });
              const why = reuse && reuse.limitedBy === "cache-domain" ? "A different model or route keeps its own cache, so nothing carries over."
                : reuse && reuse.limitedBy === "minimum" ? "The matching prefix is shorter than the provider’s minimum cacheable size."
                : reuse && reuse.limitedBy === "no-marker" ? "No cache marker sits before the change, so no cache entry covers it." : "";
              if (why) pen.lines(pen.wrap(why, fw, { font: "serif", size: 17, italic: true }), x0, low + 4, 24, { font: "serif", size: 17, italic: true, color: P.ink2, alpha: zone * lk });
            });
          });
        }

        const tierA = k.e(8, 0.45, 0.8) * (1 - k.e(9, 0, 0.15)) * (req.a.ordered ? 1 : 0);
        if (tierA > 0) {
          lay.rects.forEach((q, i) => { if (q.s.mark) flag(pen, q.x + q.w, y, h, tierA * k.e(8, 0.5 + i * 0.01, 0.75 + i * 0.01)); });
          const used = {};
          req.segs.forEach((s) => { used[s.tier] = (used[s.tier] || 0) + (s.tokens || 0); });
          const items = M.TIERS.filter((t) => used[t.id] != null).map((t) => ({ color: tierColor(P, t.id), label: t.label, value: fmt(used[t.id]) }));
          const ly = legend(pen, c, items, x0, y + h + 44 * fs, fw, tierA * lk, { size: 13 });
          pen.a(tierA * lk, () => {
            flag(pen, x0 + 4, ly + 10, 0, 1, 0.8);
            pen.text(req.marks.size ? word(req.marks.size) + " cache marker" + (req.marks.size === 1 ? "" : "s") + ": everything before a marker can be reused" : "no cache markers in this request", x0 + 22, ly + 6, { size: 12, color: P.ink2, max: fw - 24 });
          });
        }

        if (win10 > 0) {
          const trig = M.HS[hid].dimensions.compaction.numbers, tp = trig && trig.triggerPctOf200k != null ? trig.triggerPctOf200k : null;
          const target = (tp == null ? 94 : tp) / 100, start = req.sized ? req.total / M.WINDOW : ghostW / fw;
          const grow = k.p(11, 0.45, 1), steps = 9;
          const stepped = (Math.floor(grow * steps) + E.out((grow * steps) % 1)) / steps;
          const fillTo = lerp(start, target, grow >= 1 ? 1 : stepped);
          const sq = k.e(13, 0.1, 0.65);
          const keep = M.keptTail(hid), region = (fillTo - start) * fw - 2;
          const tailW = keep ? Math.min((keep / M.WINDOW) * fw, Math.max(0, region - 6)) : 0;
          const sumW = fw * 0.035, fx = x0 + start * fw + 2, fwid = lerp(region - tailW, sumW, sq);
          pen.a(win10, () => {
            if (fwid > 0) {
              pen.a(1 - sq, () => pen.box(fx, y, fwid, h, { r: 4, fill: pen.hatch(P.ink2) }));
              pen.a(sq, () => pen.box(fx, y, fwid, h, { r: 4, fill: rgba(P.fam.talk, 0.85) }));
              pen.hit(fx, y, fwid, h, { id: "talk", title: sq > 0.5 ? "Summary" : "Conversation", text: sq > 0.5 ? "What replaces the older conversation after compaction. Its width is illustrative." : "Replies, tool results and later turns. The data has no sizes for these, so the fill is illustrative." });
            }
            if (tp == null && sq < 1) {
              const g = pen.ctx.createLinearGradient(x0 + 0.45 * fw, 0, x0 + 0.94 * fw, 0);
              g.addColorStop(0, rgba(P.bg, 0));
              g.addColorStop(1, rgba(P.bg, 1));
              pen.a(1 - sq, () => {
                pen.ctx.fillStyle = g;
                pen.ctx.fillRect(x0 + 0.45 * fw, y - 1, 0.5 * fw + 4, h + 2);
                pen.text("where it compacts: no single figure in the data", x0 + fw - 14, y + h / 2, { size: 11.5, color: P.ink2, align: "right", base: "middle", alpha: k.e(11, 0.7, 0.95) * lk, max: fw * 0.45 });
              });
            }
            if (!req.sized) pen.text("opening request: size not public, not to scale", x0, y + h + 22 + 40 * fs, { size: 11, color: P.ink3, alpha: lk * (1 - e13), max: fw * 0.55 });
            if (tailW > 0) {
              const tx = fx + fwid + (sq > 0 ? 2 : 0);
              pen.box(tx, y, tailW, h, { r: 4, fill: pen.hatch(P.ink2), stroke: rgba(P.ink, sq), lw: 1.5 });
              pen.text("last " + fmt(keep) + " kept", tx + 4, y - 12, { size: 11.5, color: P.ink, alpha: k.e(13, 0.6, 0.85) * lk });
              pen.hit(tx, y, tailW, h, { id: "tail", title: "Recent turns, kept as they were", text: "This harness keeps about the last " + fmt(keep) + " tokens of conversation verbatim through compaction. Drawn to scale." });
            }
            pen.text(sq > 0.5 ? "summary" : "conversation", fx + 4, y - (tailW > 0 && sq > 0.5 ? 12 + 16 * fs : 12), { size: 11.5, color: P.ink2, alpha: k.e(11, 0.6, 0.8) * (1 - k.e(12, 0.2, 0.4)) + k.e(13, 0.6, 0.8) });
            if (sq > 0 && sq < 1) pen.box(x0, y, start * fw, h, { r: 4, fill: rgba(P.ink, 0.25 * Math.sin(sq * Math.PI)) });
            const ta = k.e(12, 0, 0.35) * (1 - k.e(13, 0.3, 0.6));
            if (ta > 0 && tp != null) {
              const tx = x0 + target * fw;
              pen.line(tx, y + h + 8, tx, y - 56, { color: hc, lw: 2, p: ta });
              pen.text(pct(tp) + "%", tx - 10, y - 30, { size: c.portrait ? 22 : 34, weight: 500, color: hc, align: "right", alpha: ta * lk });
            }
          });
          board(pen, c, G, hid, y + h + (c.portrait ? 64 : 76), e13 * lk, k);
        }
      });
    });

    const trigA = k.e(12, 0.25, 0.6) * (1 - k.e(13, 0, 0.3));
    if (trigA > 0) {
      const list = M.triggers().slice().sort((a, b) => (a.pct == null ? 1e9 : a.pct) - (b.pct == null ? 1e9 : b.pct));
      list.forEach((t) => {
        if (t.pct == null) return;
        const w = weight(c, t.hid);
        const tx = x0 + (t.pct / 100) * fw;
        pen.line(tx, yWin - 8, tx, yWin - 20, { color: rgba(P.h[t.hid], trigA), lw: 1.5 });
        pen.dot(tx, yWin - 22, 5 + w * 2, { fill: rgba(P.h[t.hid], trigA) });
      });
      legend(pen, c, list.map((t) => ({
        color: P.h[t.hid], ring: t.pct == null, label: M.HS[t.hid].name, value: t.pct == null ? "no single threshold" : pct(t.pct) + "%",
        ink: weight(c, t.hid) > 0.5 ? P.h[t.hid] : P.ink, bold: weight(c, t.hid) > 0.5,
        hit: { id: "trig-" + t.hid, pick: t.hid, title: M.HS[t.hid].name, text: M.HS[t.hid].dimensions.compaction.summary, foot: M.category("compaction", M.HS[t.hid].dimensions.compaction.category).label + " · " + M.HS[t.hid].dimensions.compaction.confidence },
      })), x0, yWin + G.hMain + 86 * fs, fw, trigA, { size: 14 });
    }
  }

  const name = (hid) => esc(M.HS[hid].name);
  const blocks = (c, state) => M.request(c.h, state).segs.map((s) => ({ title: s.label + (s.tokens != null ? " · " + fmt(s.tokens) + " tokens (" + s.basis + ")" : ""), text: s.block.purpose, confidence: s.block.confidence, evidence: s.block.evidence }));
  const dimItem = (c, dim) => { const v = M.HS[c.h].dimensions[dim]; return { title: M.DIM[dim].label + ": " + M.category(dim, v.category).label, text: v.detail, confidence: v.confidence, evidence: v.evidence }; };
  const minimum = (c) => { const m = M.BY[c.h].cacheMinimum; return m ? [{ title: "Smallest cacheable prefix: " + fmt(m.tokens) + " tokens", evidence: m.evidence }] : []; };
  const cacheNote = () => esc((M.D.decisions.filter((d) => d.id === "cache")[0] || {}).summary || "");

  const persisted = (hid) => (M.BY[hid] ? M.BY[hid].compaction : []).filter((f) => f.fate === "persisted").length;

  const beats = [
    { ch: ["II", "The request"], anim: 2, cap: () => "You type a message. Keep your eye on it: it is about to become the smallest part of what gets sent.", src: (c) => blocks(c).filter((b) => /message|prompt/i.test(b.title)).slice(-1) },
    {
      anim: 5.6,
      cap: (c) => {
        const r = M.request(c.h);
        return r.sized ? "Before the model sees it, " + hn(c) + " wraps it in everything the model needs to know. <b>" + fmt(r.total) + "</b> tokens go out, and your message is <b>" + fmt(r.user) + "</b> of them."
          : hn(c) + " finishes this request on its own servers. The parts are documented; their order and sizes are not public.";
      },
      src: (c) => blocks(c),
    },
    {
      anim: 4.4,
      cap: (c) => {
        const r = M.request(c.h);
        if (!r.sized) return "Without sizes there is nothing to weigh, only the list of parts that " + hn(c) + " documents.";
        const f = M.families(r)[0];
        return "Sort it by purpose. The largest share, <b>" + Math.round(f.share * 100) + "%</b>, is <b>" + esc(f.label.toLowerCase()) + "</b>.";
      },
      note: () => "The six groups (tools, instructions, your setup, environment, your message, conversation) are this page’s grouping of the block kinds in the data.",
      src: (c) => blocks(c),
    },
    {
      anim: 4, rest: 3,
      cap: () => {
        const r = M.ranking(), sized = r.filter((x) => x.sized), lo = sized[sized.length - 1], hi = sized[0], no = r.filter((x) => !x.sized);
        return "The same job, done " + word(r.length) + " ways. " + name(lo.hid) + " sends <b>" + fmt(lo.total) + "</b> tokens; " + name(hi.hid) + " sends <b>" + fmt(hi.total) + "</b>." + (no.length ? " " + no.map((x) => name(x.hid)).join(" and ") + " publishes no sizes." : "");
      },
      src: () => M.ranking().map((r) => Object.assign({ hid: r.hid, title: M.HS[r.hid].name + (r.sized ? " · " + fmt(r.total) + " tokens" : " · sizes not public"), text: r.a.summary }, M.requestCitation(r.hid))),
    },
    {
      anim: 4,
      cap: (c) => {
        const r = M.request(c.h);
        return "All of it has to fit in the model’s context window. " + (r.sized ? "On a " + fmt(M.WINDOW) + "-token window, " + hn(c) + "’s opening request takes <b>" + pct((r.total / M.WINDOW) * 100) + "%</b> before any work begins."
          : "For " + hn(c) + " that share isn’t public.");
      },
      note: () => "One " + fmt(M.WINDOW) + "-token window is used for every harness so they share an axis; real windows vary by model.",
      src: (c) => blocks(c),
    },
    {
      ch: ["III", "The cache"], anim: 4.8,
      cap: (c) => "The model remembers nothing between calls. Every turn, it has to be shown the whole conversation again, plus whatever is new."
        + (M.HS[c.h].dimensions.prompt_assembly.category === "client-plus-provider-state" ? " " + hn(c) + " can leave part of it with the provider." : ""),
      note: () => "The hatched blocks stand for replies and tool results. The data has no sizes for them; their width is illustrative. Each row is what the model is shown that turn, which is not always what travels over the wire.",
      src: (c) => [dimItem(c, "prompt_assembly")].concat(minimum(c)),
    },
    {
      anim: 4,
      cap: (c) => {
        const p = M.request(c.h).sized ? M.prefix(c.h) : null;
        const lead = "A cache makes that affordable: the provider can reuse the start of a request it has already seen.";
        if (!p) return lead + " What " + hn(c) + " gets from it is not public.";
        if (p.tokens >= p.total) return lead + " In " + hn(c) + ", all <b>" + fmt(p.total) + "</b> tokens of the opening request qualify.";
        return lead + " In " + hn(c) + ", <b>" + fmt(p.tokens) + "</b> of the opening " + fmt(p.total) + " qualify; the rest " + (p.explicitMarkers ? "sit after its last cache marker." : "fall under the provider’s minimum.");
      },
      note: () => cacheNote() + " The figure is what the opening request’s own cache can serve to the next turn: the prefix up to its last cache marker, or all of it where the provider matches prefixes automatically. Where markers sit in later turns is not in the data.",
      src: (c) => M.request(c.h).segs.filter((s) => s.mark).map((s) => ({ title: "Cache marker after: " + s.label, text: s.block.purpose, confidence: s.block.confidence, evidence: s.block.evidence })).concat(minimum(c), [dimItem(c, "cache_strategy")]),
    },
    {
      anim: 5.4, rest: 5, ui: "toggles",
      cap: (c) => {
        const a = M.BY[c.h];
        if (!a.ordered) return "The match must be exact, from the first byte. How " + hn(c) + " arranges its request for that is not public.";
        const st = demoState(c, c.h), ph = changePhrase(c.h, st), r = M.reuse(c.h, st);
        if (!ph || !r) return "The match must be exact, from the first byte. Change a setting below and watch where " + hn(c) + "’s request first differs.";
        return "But the match must be exact, from the first byte. " + ph + " in " + hn(c) + ": " + (r.reusable > 0 ? "<b>" + fmt(r.reusable) + "</b> of " + fmt(r.total) + " tokens still come from cache." : "<b>nothing</b> comes from cache.");
      },
      note: () => "Computed by the same logic the dataset’s tests use (cacheReuse in src/data/assembly.ts): the cache a default session wrote, against the request under the changed settings.",
      src: (c) => {
        const a = M.BY[c.h];
        if (!a.ordered) return [dimItem(c, "cache_strategy")];
        const st = demoState(c, c.h), r = M.reuse(c.h, st), base = M.L.defaultState(a);
        const toggles = a.toggles.filter((t) => st[t.id] !== base[t.id]).map((t) => ({ title: "Setting: " + t.label, text: t.description, evidence: [] }));
        const diff = r && r.divergesAt ? [{ title: "First difference: " + r.divergesAt.label, text: r.divergesAt.purpose, confidence: r.divergesAt.confidence, evidence: r.divergesAt.evidence }] : [];
        const marks = M.request(c.h).segs.filter((x) => x.mark).map((x) => ({ title: "Cache marker after: " + x.label, text: x.block.purpose, confidence: x.block.confidence, evidence: x.block.evidence }));
        const whole = Object.assign({ title: "The default request the cache was written from · " + fmt(M.request(c.h).total) + " tokens", text: "Every block of the default request, whose sizes and order give the matching prefix." }, M.requestCitation(c.h));
        return toggles.concat(diff, marks, [whole], minimum(c));
      },
    },
    {
      anim: 4,
      cap: (c) => {
        const r = M.request(c.h);
        if (!r.a.ordered) return "So the order of a request is a design decision: what never changes goes first. " + hn(c) + " makes that decision on its servers.";
        return "So the order of a request is a design decision. What never changes goes first; what changes every turn goes last. " + (r.marks.size ? hn(c) + " plants <b>" + word(r.marks.size) + "</b> cache marker" + (r.marks.size === 1 ? "" : "s") + " along the way." : hn(c) + " plants no markers of its own here.");
      },
      src: (c) => [dimItem(c, "cache_strategy")].concat(M.request(c.h).segs.filter((s) => s.mark).map((s) => ({ title: "Cache marker after: " + s.label, text: s.block.purpose, confidence: s.block.confidence, evidence: s.block.evidence }))),
    },
    {
      anim: 4, rest: 3,
      cap: () => {
        const g = strategyOrder().groups[0];
        return "Every team draws that line differently. The most common answer, <b>" + esc(g.cat.label.toLowerCase()) + "</b>, is shared by " + word(g.members.length) + " of the " + word(M.ORDER.length) + ".";
      },
      src: () => M.ORDER.map((hid) => { const v = M.HS[hid].dimensions.cache_strategy; return { hid, title: M.HS[hid].name + ": " + M.category("cache_strategy", v.category).label, text: v.summary, confidence: v.confidence, evidence: v.evidence }; }),
    },
    {
      anim: 4, rest: 4,
      cap: (c) => {
        const count = (action) => M.ORDER.filter((hid) => idleOn(hid, action)).length, warm = idleOn(c.h, "keep-warm"), edge = idleOn(c.h, "compact");
        const what = warm && edge ? "does both" : warm ? "keeps its cache warm" : edge ? "compacts before it goes cold" : M.idle(c.h).length ? "can, but ships it off" : "does neither";
        return "A cache does not last: left idle, it expires, and the next turn pays to write it again. Out of the box, <b>" + word(count("keep-warm")) + "</b> harnesses keep theirs warm with small requests, and <b>" + word(count("compact")) + "</b> compact before it goes cold. " + hn(c) + " " + what + ".";
      },
      note: () => {
        const none = M.ORDER.filter((hid) => !M.idle(hid).length).map((hid) => M.HS[hid].name);
        return "Each runs only on routes and session sizes where it pays; hover a row for the conditions. " + (none.length ? none.join(", ").replace(/, ([^,]*)$/, " and $1") + " have nothing of the kind in the data." : "");
      },
      src: () => [].concat.apply([], M.ORDER.map((hid) => M.idle(hid).map((i) => ({ hid, title: M.HS[hid].name + ": " + idleTag(i), text: i.trigger + ". " + (i.limit ? i.limit + ". " : "") + i.detail, confidence: i.confidence, evidence: i.evidence })))),
    },
    {
      ch: ["IV", "The window fills"], anim: 6.4,
      cap: () => "Now the work begins. Replies, tool output and file contents pile up, turn after turn, and the window fills. <i>The turn sizes drawn here are illustrative.</i>",
      src: (c) => [dimItem(c, "compaction")],
    },
    {
      anim: 3, rest: 3,
      cap: (c) => {
        const all = M.triggers().filter((t) => t.pct != null).sort((a, b) => a.pct - b.pct), lo = all[0], hi = all[all.length - 1];
        const mine = M.triggers().filter((t) => t.hid === c.h)[0];
        const range = "On that same window the triggers run from " + pct(lo.pct) + "% (" + name(lo.hid) + ") to " + pct(hi.pct) + "% (" + name(hi.hid) + ").";
        return mine.pct != null ? "On a " + fmt(M.WINDOW) + "-token window, " + hn(c) + " steps in at <b>" + pct(mine.pct) + "%</b>. " + range
          : "For " + hn(c) + " the data has no single threshold. On a " + fmt(M.WINDOW) + "-token window the others trigger between " + pct(lo.pct) + "% (" + name(lo.hid) + ") and " + pct(hi.pct) + "% (" + name(hi.hid) + ").";
      },
      note: () => "Thresholds are normalized to a " + fmt(M.WINDOW) + "-token window so harnesses that state them differently share an axis. Each harness’s real rule is in its entry below.",
      src: () => M.ORDER.map((hid) => { const v = M.HS[hid].dimensions.compaction; return { hid, title: M.HS[hid].name + ": " + v.summary, text: v.detail, confidence: v.confidence, evidence: v.evidence }; }),
    },
    {
      anim: 4,
      cap: (c) => {
        const keep = M.keptTail(c.h);
        return "Then it compacts. Older conversation is squeezed into a summary" + (keep ? ", and " + hn(c) + " keeps about the last <b>" + fmt(keep) + "</b> tokens as they were." : ". What else survives is the next question.");
      },
      note: () => "The summary’s width is illustrative. A kept tail is drawn to scale where the data gives its size.",
      src: (c) => [dimItem(c, "compaction")].concat(M.BY[c.h].compaction.filter((f) => f.fate === "summarized").map((f) => ({ title: f.target + " → " + f.fate, text: f.detail, confidence: f.confidence, evidence: f.evidence }))),
    },
    {
      anim: 4.8, rest: 5,
      cap: (c) => {
        const g = M.fates(c.h), n = (id) => g.filter((x) => x.id === id)[0].items.length;
        if (M.HS[c.h].dimensions.compaction.category === "delegated") return "What survives is a design decision too. " + hn(c) + " leaves compaction to whichever agent it is driving, so this board lists outcomes across those agents, not one turn’s.";
        const out = n("leave"), kept = persisted(c.h);
        const which = kept === out ? (out === 2 ? "both" : "all") : word(kept);
        const reach = !kept ? "" : out === 1 ? ", to where the agent can reach it again" : ", <b>" + which + "</b> of them to where the agent can reach " + (kept === 1 ? "it" : "them") + " again";
        return "What survives is a design decision too. In " + hn(c) + ", <b>" + word(n("stay")) + "</b> thing" + (n("stay") === 1 ? " stays" : "s stay") + " in context, <b>" + word(n("shrink")) + "</b> shrink" + (n("shrink") === 1 ? "s" : "") + " into the summary, and <b>" + word(out) + "</b> leave" + (out === 1 ? "s" : "") + reach + ".";
      },
      note: (c) => (persisted(c.h) ? "A dashed outline marks something kept outside the context, on disk or in a running process, that the agent can reach again." : ""),
      src: (c) => M.BY[c.h].compaction.map((f) => ({ title: f.target + " → " + f.fate, text: f.detail, confidence: f.confidence, evidence: f.evidence })),
    },
  ];

  window.FilmScenes = window.FilmScenes || [];
  window.FilmScenes.push({ id: "window", sizes: true, beats, draw });
})();

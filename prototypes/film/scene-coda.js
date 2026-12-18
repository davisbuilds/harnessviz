(function () {
  "use strict";

  const C = window.FilmCore, M = window.FilmModel;
  if (!M) return;
  const { hn } = window.FilmParts;
  const { lerp, rgba, esc, word } = C;
  const SPLITS = M.splits();

  function draw(pen, k, c) {
    const P = pen.pal, fs = pen.fs, pt = c.portrait;
    const x0 = c.W * (pt ? 0.07 : 0.085), fw = c.W - 2 * x0;
    const top = c.H * (pt ? 0.03 : 0.06), bottom = c.H * (pt ? 0.99 : 0.96), step = (bottom - top) / SPLITS.length;
    const r = pt ? 9.5 : 10, pitch = pt ? 27 : 28, gap = pt ? 14 : 20;
    const xs = pt ? x0 + r : x0 + fw * 0.46 + r;
    const split = k.e(0, 0.5, 1), focus = k.e(1, 0, 0.6);

    SPLITS.forEach((row, i) => {
      const a = k.e(0, i * 0.035, 0.25 + i * 0.035);
      if (a <= 0) return;
      const y = top + step * i + (pt ? step * 0.66 : step / 2);
      const mineCat = M.HS[c.h].dimensions[row.dim].category;
      pen.a(a, () => {
        if (pt) pen.text(row.title, x0, y - r - 9 * fs, { font: "serif", size: 13.5, color: P.ink, max: fw });
        else pen.text(row.title, x0 + (1 - a) * -14, y + 1, { font: "serif", size: 21, base: "middle", color: P.ink, max: fw * 0.44 });

        let gx = xs, end = xs;
        row.groups.forEach((g) => {
          const mine = g.cat.id === mineCat;
          g.members.forEach((hid, j) => {
            const flat = xs + M.ORDER.indexOf(hid) * pitch, tx = gx + j * pitch, x = lerp(flat, tx, split);
            const w = hid === c.h ? c.hm : hid === c.hp ? 1 - c.hm : 0;
            const dim = lerp(1, mine ? 1 : 0.38, focus);
            pen.dot(x, y, r + w * 2.5, { fill: rgba(P.h[hid], dim) });
            if (w > 0.02) pen.dot(x, y, r + 6, { stroke: rgba(P.ink, w), lw: 1.6 });
            const v = M.HS[hid].dimensions[row.dim];
            pen.hit(x - pitch / 2, y - step / 2, pitch, step, { id: "split-" + row.id + "-" + hid, pick: hid, title: M.HS[hid].name + ": " + g.cat.label, text: v.summary, foot: row.dimLabel + " · " + v.confidence });
          });
          if (split > 0.6 && g.members.length > 1) {
            const lx = gx - r - 3, rx = gx + (g.members.length - 1) * pitch + r + 3;
            pen.line(lx, y + r + 7, rx, y + r + 7, { color: rgba(mine ? P.ink : P.ink3, (split - 0.6) / 0.4 * (mine ? 0.9 : 0.6)), lw: 1.5 });
          }
          if (mine) end = gx + (g.members.length - 1) * pitch;
          gx += g.members.length * pitch + gap;
        });
        const cat = M.category(row.dim, mineCat);
        const lx = gx - gap + 14;
        const o = { size: pt ? 10.5 : 13, base: "middle" }, dim = row.dimLabel + ": ";
        pen.text(dim, lx, y + 1, Object.assign({ color: P.ink3, alpha: split, max: x0 + fw - lx }, o));
        pen.text(cat.label, lx + pen.measure(dim, o), y + 1, Object.assign({ color: P.h[c.h], alpha: split * (0.75 + 0.25 * focus), max: Math.max(10, x0 + fw - lx - pen.measure(dim, o)) }, o));
      });
    });
  }

  const beats = [
    {
      ch: ["VII", "Eleven questions"], anim: 5, rest: 3,
      cap: () => "Caching, compaction, tools and safety are four of the <b>" + word(SPLITS.length) + "</b> decisions every harness has to make. Here is how the " + word(M.ORDER.length) + " teams split on one dimension of each.",
      note: () => "Each row is one decision from the dataset, split by its first dimension. A decision that groups several dimensions shows only the first here.",
      src: (c) => SPLITS.map((s) => { const v = M.HS[c.h].dimensions[s.dim]; return { title: s.title + " " + M.category(s.dim, v.category).label, text: v.detail, confidence: v.confidence, evidence: v.evidence }; }),
    },
    {
      anim: 2.4, rest: 6,
      cap: (c) => "The ringed dot is " + hn(c) + "; the lit ones gave the same answer on the dimension named beside each row. Pick another harness and play it again.",
      src: (c) => SPLITS.map((s) => { const v = M.HS[c.h].dimensions[s.dim]; return { title: s.title + " " + M.category(s.dim, v.category).label, text: v.detail, confidence: v.confidence, evidence: v.evidence }; }),
    },
  ];

  window.FilmScenes = window.FilmScenes || [];
  window.FilmScenes.push({ id: "coda", beats, draw });
})();

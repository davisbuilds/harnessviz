(function () {
  "use strict";

  const C = window.FilmCore, M = window.FilmModel;
  if (!C || !M) return;
  const { clamp } = C;

  const LEAD = 0.7, REST = 2, WORDS_PER_SECOND = 4;

  function words(b) {
    if (!b.cap) return 0;
    return Math.max(...M.ORDER.map((h) => b.cap({ h, hp: h, hm: 1, user: {} }).replace(/<[^>]+>/g, "").split(/\s+/).filter(Boolean).length));
  }

  function timeline(scenes) {
    const beats = [], chapters = [];
    let at = 0;
    scenes.forEach((sc, si) => {
      sc.start = at;
      sc.beats.forEach((b, bi) => {
        const anim = b.anim == null ? 2 : b.anim, read = words(b) / WORDS_PER_SECOND;
        const length = Math.max(LEAD + anim + (b.rest == null ? REST : b.rest), LEAD + read + anim * 0.45 + 1);
        if (b.ch) chapters.push({ n: b.ch[0], title: b.ch[1], start: at, first: beats.length });
        beats.push({ sc, si, bi, b, start: at, go: at + LEAD, anim, settle: at + LEAD + anim, end: at + length, read, ch: chapters.length - 1 });
        at += length;
      });
      sc.end = at;
    });
    chapters.forEach((c, i) => { c.end = i + 1 < chapters.length ? chapters[i + 1].start : at; });

    function clock(sc, t) {
      const local = beats.filter((x) => x.sc === sc);
      const p = (i, a, z) => {
        const x = local[i];
        if (!x) return 0;
        const v = clamp((t - x.go) / x.anim);
        return a == null ? v : C.sub(v, a, z);
      };
      let now = 0;
      local.forEach((x, i) => { if (t >= x.start) now = i; });
      return { p, at: now, after: (i) => (local[i] ? t - local[i].settle : 0), e: (i, a, z) => C.E.io(p(i, a, z)) };
    }

    function beatAt(t) {
      for (let i = beats.length - 1; i >= 0; i--) if (t >= beats[i].start) return i;
      return 0;
    }

    return { beats, chapters, duration: at, clock, beatAt };
  }

  window.FilmTimeline = { build: timeline, LEAD, WORDS_PER_SECOND };
})();

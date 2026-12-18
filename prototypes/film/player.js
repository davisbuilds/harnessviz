(function () {
  "use strict";

  const C = window.FilmCore, M = window.FilmModel, SCENES = window.FilmScenes;
  const $ = (id) => document.getElementById(id);
  if (!M || !SCENES) {
    document.body.innerHTML = '<p class="err">The data bundle is missing. Run <code>pnpm build:prototype-data</code> and reload.</p>';
    return;
  }
  const { clamp, esc } = C;

  const line = window.FilmTimeline.build(SCENES), { beats, chapters, beatAt } = line, DUR = line.duration;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const media = window.matchMedia("(prefers-color-scheme: light)");
  const state = {
    t: 0, playing: false, stopAt: null, started: false, rate: 1,
    h: M.ORDER[0], hp: M.ORDER[0], hm: 1,
    theme: media.matches ? "light" : "dark",
    user: {}, hover: null, dirty: true, beat: -1, capKey: "",
  };

  function readHash() {
    const m = /b=(\d+)/.exec(location.hash), h = /h=([a-z0-9-]+)/.exec(location.hash);
    if (h && M.HS[h[1]]) state.h = state.hp = h[1];
    if (m && beats[+m[1]]) { state.t = beats[+m[1]].settle; state.started = true; }
  }
  function writeHash() {
    try { history.replaceState(null, "", "#b=" + beatAt(state.t) + "&h=" + state.h); } catch (e) { return; }
  }

  const canvas = $("film"), stage = $("stage"), pen = new C.Pen(canvas), tip = $("tip");
  let view = { W: 1600, H: 900, scale: 1, fs: 1, portrait: false, cw: 0, ch: 0 };
  function resize() {
    const r = stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    if (r.width < 10 || r.height < 10) return;
    const aspect = r.width / r.height, portrait = aspect < 1.05 || r.width < 600;
    const W = portrait ? 900 : clamp(900 * aspect, 1280, 2000);
    const H = W / aspect;
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    const css = r.width / W;
    view = { W, H, scale: canvas.width / W, fs: clamp(11.5 / (13 * css), 1, 1.9), portrait, cw: r.width, ch: r.height, css };
    state.dirty = true;
  }

  function frameCtx() {
    const pal = C.PALETTES[state.theme];
    return {
      h: state.h, hp: state.hp, hm: C.E.io(state.hm), W: view.W, H: view.H, portrait: view.portrait, pal, fs: view.fs,
      hover: state.hover, user: state.user, tight: !view.portrait && view.fs > 1.4,
      each(fn) {
        if (state.hm < 1 && state.hp !== state.h) { fn(state.hp, 1 - C.E.io(state.hm)); fn(state.h, C.E.io(state.hm)); } else fn(state.h, 1);
      },
    };
  }

  function render() {
    const ctx = frameCtx();
    pen.begin(view.W, view.H, view.scale, ctx.pal, view.fs);
    const t = state.t, FADE = 0.7;
    SCENES.forEach((sc, i) => {
      if (t < sc.start - 0.01 || t > sc.end + 0.01) return;
      let a = 1;
      if (i > 0) a = Math.min(a, C.sub(t, sc.start, sc.start + FADE));
      if (i < SCENES.length - 1) a = Math.min(a, 1 - C.sub(t, sc.end - FADE, sc.end));
      pen.a(C.E.io(a), () => sc.draw(pen, line.clock(sc, t), ctx));
    });
  }

  function chapterOf(i) { return chapters[beats[i].ch]; }
  function syncText(force) {
    const i = beatAt(state.t), x = beats[i], ctx = frameCtx();
    const key = i + "|" + state.h + "|" + JSON.stringify(state.user[state.h] || 0);
    if (!force && key === state.capKey) return;
    const beatChanged = i !== state.beat;
    state.capKey = key;
    state.beat = i;
    const ch = chapterOf(i);
    $("kick").innerHTML = ch ? "<b>" + esc(ch.n) + "</b> · " + esc(ch.title) : "";
    const html = x.b.cap ? x.b.cap(ctx) : "";
    const cap = $("cap");
    cap.style.setProperty("--hc", ctx.pal.h[state.h]);
    state.capHtml = html;
    $("prov").textContent = x.b.prov === false ? "" : M.provenance(state.h, !!x.sc.sizes);
    const put = () => {
      cap.classList.remove("long");
      cap.innerHTML = state.capHtml;
      const floor = $("prov").textContent ? $("prov").getBoundingClientRect().top : cap.parentElement.getBoundingClientRect().bottom;
      if (cap.getBoundingClientRect().bottom > floor - 8) cap.classList.add("long");
    };
    if (beatChanged && !reduce && state.started) {
      cap.classList.add("out");
      later(200, () => { put(); cap.classList.remove("out"); });
    } else put();
    canvas.setAttribute("aria-label", cap.textContent || html.replace(/<[^>]+>/g, ""));
    syncControls(x);
    if (drawerOpen) fillDrawer();
    writeHash();
    document.querySelectorAll(".seg").forEach((el, k) => el.classList.toggle("on", k === x.ch));
  }

  function syncControls(x) {
    const ctl = $("ctl");
    if (x.b.ui !== "toggles" || !M.BY[state.h] || !M.BY[state.h].ordered) { ctl.innerHTML = ""; return; }
    const a = M.BY[state.h], base = M.L.defaultState(a);
    const cur = state.user[state.h] || (M.demo(state.h) ? M.demo(state.h).state : base);
    const changed = a.toggles.some((t) => cur[t.id] !== base[t.id]);
    ctl.innerHTML = a.toggles.map((t) => {
      const v = cur[t.id], on = v !== base[t.id];
      return '<button type="button" data-toggle="' + esc(t.id) + '" aria-pressed="' + on + '" title="' + esc(t.description) + '"><i aria-hidden="true">' + (t.options ? "◆" : v ? "●" : "○") + "</i>" + esc(t.label) + (t.options ? ": " + esc(v) : '<span class="sr"> ' + (v ? "on" : "off") + "</span>") + "</button>";
    }).join("") + (changed ? '<button type="button" class="reset" data-toggle="">reset</button>' : "");
  }
  $("ctl").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-toggle]");
    if (!b) return;
    const a = M.BY[state.h], base = M.L.defaultState(a), id = b.dataset.toggle;
    if (!id) state.user[state.h] = Object.assign({}, base);
    else {
      const t = a.toggles.filter((x) => x.id === id)[0];
      const cur = Object.assign({}, state.user[state.h] || (M.demo(state.h) ? M.demo(state.h).state : base));
      cur[id] = t.options ? t.options[(t.options.indexOf(cur[id]) + 1) % t.options.length] : !cur[id];
      state.user[state.h] = cur;
    }
    pause();
    state.dirty = true;
    syncText(true);
    const again = Array.from($("ctl").querySelectorAll("button")).filter((x) => x.dataset.toggle === id)[0] || $("ctl").querySelector("button");
    if (again) again.focus();
    release(e);
  });

  function release(e) {
    if (e.detail > 0 && document.activeElement) document.activeElement.blur();
  }
  function pickHarness(hid) {
    if (!M.HS[hid] || hid === state.h) return;
    state.hp = state.h;
    state.h = hid;
    state.hm = reduce ? 1 : 0;
    state.dirty = true;
    state.hover = null;
    tip.classList.remove("on");
    const held = $("who").contains(document.activeElement);
    paintWho();
    if (held) $("who").querySelector('[aria-pressed="true"]').focus();
    syncText(true);
  }
  function paintWho() {
    const pal = C.PALETTES[state.theme];
    $("who").innerHTML = M.ORDER.map((id) => '<button type="button" data-h="' + id + '" aria-pressed="' + (id === state.h) + '" style="--hc:' + pal.h[id] + '"><i></i>' + esc(M.HS[id].name) + "</button>").join("");
    const on = $("who").querySelector('[aria-pressed="true"]');
    if (on && on.scrollIntoView && $("who").scrollWidth > $("who").clientWidth) on.scrollIntoView({ block: "nearest", inline: "center" });
  }
  $("who").addEventListener("click", (e) => { const b = e.target.closest("button[data-h]"); if (b) pickHarness(b.dataset.h); release(e); });

  const ICON = {
    play: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M4 2.5l9.5 5.5L4 13.5z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/></svg>',
    again: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.5v3h-3"/></svg>',
  };
  function paintPlay() {
    const done = state.t >= DUR - 0.01;
    $("play").innerHTML = state.playing ? ICON.pause : done ? ICON.again : ICON.play;
    $("play").setAttribute("aria-label", state.playing ? "Pause" : done ? "Play again" : "Play");
    $("bigplay").hidden = state.started;
  }
  function play() {
    if (state.t >= DUR - 0.01) state.t = 0;
    state.playing = true; state.started = true; state.stopAt = null; last = 0;
    paintPlay();
  }
  function pause() { state.playing = false; state.stopAt = null; paintPlay(); }
  function toggle() { if (state.playing) pause(); else play(); }
  const RATES = [0.75, 1, 1.25, 1.5, 2];
  function setRate(r) {
    state.rate = r;
    const el = $("rate"), label = r + "×";
    el.textContent = label;
    el.classList.toggle("on", r !== 1);
    el.setAttribute("aria-label", "Playback speed " + label + ". Change speed");
    el.title = "Playback speed (< and > keys)";
  }
  function nudgeRate(dir, wrap) {
    const i = RATES.indexOf(state.rate) + dir;
    setRate(RATES[wrap ? (i + RATES.length) % RATES.length : clamp(i, 0, RATES.length - 1)]);
  }
  function seek(t) { state.t = clamp(t, 0, DUR); state.started = true; state.dirty = true; state.hover = null; tip.classList.remove("on"); syncText(); paintTrack(); paintPlay(); }
  function step(dir) {
    const i = beatAt(state.t), x = beats[i];
    state.started = true;
    if (dir > 0) {
      const settled = state.t >= x.settle - 0.02;
      const target = settled ? beats[Math.min(i + 1, beats.length - 1)] : x;
      if (settled && i === beats.length - 1) return;
      if (reduce) { pause(); seek(target.settle); return; }
      if (settled) state.t = target.start;
      state.playing = true; state.stopAt = target.settle; last = 0;
      paintPlay();
    } else {
      const j = state.t > x.settle + 0.05 ? i : Math.max(0, i - 1);
      pause();
      seek(beats[j].settle);
    }
  }

  const track = $("track");
  track.innerHTML = chapters.map((c, k) => {
    const ticks = beats.filter((x) => x.ch === k && x.start > c.start).map((x) => '<u style="left:' + ((x.start - c.start) / (c.end - c.start)) * 100 + '%"></u>').join("");
    return '<div class="seg" style="flex:' + (c.end - c.start) + '"><i></i>' + ticks + "<span>" + esc(c.n + " " + c.title) + "</span></div>";
  }).join("");
  const fills = Array.from(track.querySelectorAll(".seg i")), names = Array.from(track.querySelectorAll(".seg span"));
  function fitTrack() {
    names.forEach((el, k) => { el.textContent = chapters[k].n + " " + chapters[k].title; el.title = ""; });
    for (let k = 0; k < names.length - 1; k++) {
      const a = names[k].getBoundingClientRect(), b = names[k + 1].getBoundingClientRect();
      if (a.width && a.right + 10 > b.left) { names[k].textContent = chapters[k].n; names[k].title = chapters[k].title; }
    }
  }
  function paintTrack() {
    chapters.forEach((c, k) => { fills[k].style.width = clamp((state.t - c.start) / (c.end - c.start)) * 100 + "%"; });
    track.setAttribute("aria-valuenow", Math.round((state.t / DUR) * 100));
  }
  function trackTime(e) {
    const segs = Array.from(track.querySelectorAll(".seg"));
    for (let k = 0; k < segs.length; k++) {
      const r = segs[k].getBoundingClientRect();
      if (e.clientX <= r.right + 2 || k === segs.length - 1) return chapters[k].start + clamp((e.clientX - r.left) / r.width) * (chapters[k].end - chapters[k].start);
    }
    return 0;
  }
  let dragging = false;
  track.addEventListener("pointerdown", (e) => { dragging = true; track.setPointerCapture(e.pointerId); pause(); seek(trackTime(e)); });
  track.addEventListener("pointermove", (e) => { if (dragging) seek(trackTime(e)); });
  track.addEventListener("pointerup", () => { dragging = false; });
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { step(1); e.preventDefault(); e.stopPropagation(); }
    if (e.key === "ArrowLeft") { step(-1); e.preventDefault(); e.stopPropagation(); }
  });

  let drawerOpen = false;
  function fillDrawer() {
    const x = beats[beatAt(state.t)], ctx = frameCtx();
    const items = x.b.src ? x.b.src(ctx) : [];
    const note = x.b.note ? x.b.note(ctx) : "";
    $("srcbody").innerHTML = (note ? '<p class="note">' + note + "</p>" : "")
      + '<p class="note">' + esc(M.provenance(state.h, true)) + (M.HS[state.h].source.caveat ? " " + esc(M.HS[state.h].source.caveat) : "") + "</p>"
      + (items.length ? items.map((it) => '<div class="item"><h3>' + esc(it.title) + (it.confidence ? '<span class="conf ' + esc(it.confidence) + '">' + esc(it.confidence) + "</span>" : "") + "</h3>"
        + (it.text ? "<p>" + esc(it.text) + "</p>" : "") + (it.evidence && it.evidence.length ? M.evidence(it.hid || state.h, it.evidence) : "") + "</div>").join("")
        : '<div class="item"><p>This beat states no fact about a particular harness.</p></div>');
  }
  function setDrawer(on) {
    drawerOpen = on;
    $("drawer").classList.toggle("on", on);
    $("drawer").setAttribute("aria-hidden", String(!on));
    $("drawer").inert = !on;
    $("srcbtn").setAttribute("aria-expanded", String(on));
    if (on) { pause(); fillDrawer(); $("srcclose").focus(); } else $("srcbtn").focus();
  }
  $("srcbtn").addEventListener("click", () => setDrawer(!drawerOpen));
  $("srcclose").addEventListener("click", () => setDrawer(false));

  function showTip(hit, x, y) {
    if (!hit || !hit.data.title) { tip.classList.remove("on"); return; }
    const d = hit.data;
    tip.innerHTML = "<b>" + esc(d.title) + "</b>" + (d.text ? "<span>" + esc(d.text) + "</span>" : "") + (d.foot ? "<em>" + esc(d.foot) + "</em>" : "");
    const r = stage.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = clamp(x + 14, 8, r.width - w - 8) + "px";
    tip.style.top = (y + 18 + h > r.height ? Math.max(8, y - h - 12) : y + 18) + "px";
    tip.classList.add("on");
  }
  function hitAt(e) {
    const r = canvas.getBoundingClientRect();
    return { hit: pen.find(((e.clientX - r.left) / r.width) * view.W, ((e.clientY - r.top) / r.height) * view.H), x: e.clientX - r.left, y: e.clientY - r.top };
  }
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const f = hitAt(e), id = f.hit ? f.hit.data.id || f.hit.data.title : null;
    canvas.style.cursor = f.hit && f.hit.data.pick ? "pointer" : "default";
    if (id !== state.hover) { state.hover = id; state.dirty = true; }
    showTip(f.hit, f.x, f.y);
  });
  canvas.addEventListener("pointerleave", () => { state.hover = null; state.dirty = true; tip.classList.remove("on"); });
  canvas.addEventListener("click", (e) => {
    const f = hitAt(e);
    if (f.hit && f.hit.data.pick) { pickHarness(f.hit.data.pick); return; }
    if (f.hit && f.hit.data.title) {
      const id = f.hit.data.id || f.hit.data.title;
      if (tip.classList.contains("on") && state.hover === id && e.detail && matchMedia("(hover: none)").matches) { tip.classList.remove("on"); state.hover = null; }
      else { state.hover = id; showTip(f.hit, f.x, f.y); pause(); }
      state.dirty = true;
      return;
    }
    tip.classList.remove("on");
    toggle();
  });

  $("play").addEventListener("click", toggle);
  $("rate").addEventListener("click", () => nudgeRate(1, true));
  setRate(1);
  $("bigplay").addEventListener("click", play);
  $("theme").addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = state.theme;
    pen.hatches = {};
    paintWho();
    state.dirty = true;
    syncText(true);
  });
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape" && drawerOpen) { setDrawer(false); return; }
    if (e.key === " " && !e.target.closest("button")) { toggle(); e.preventDefault(); }
    else if (e.key === "ArrowRight") { step(1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { step(-1); e.preventDefault(); }
    else if (e.key === "Home") seek(0);
    else if (/^[1-9]$/.test(e.key) && chapters[+e.key - 1]) { const c = chapters[+e.key - 1]; pause(); seek(beats[c.first].settle); }
    else if (e.key === "s") setDrawer(!drawerOpen);
    else if (e.key === ">" || e.key === ".") nudgeRate(1, false);
    else if (e.key === "<" || e.key === ",") nudgeRate(-1, false);
  });

  let last = 0, driven = false, clock = 0, waits = [];
  function later(ms, fn) {
    const w = { at: clock + ms, fn, id: 0 };
    if (!driven) w.id = setTimeout(() => { waits = waits.filter((x) => x !== w); fn(); }, ms);
    waits.push(w);
  }
  function advance(dt) {
    if (!driven) {
      driven = true;
      waits.forEach((w) => clearTimeout(w.id));
    }
    let left = dt;
    do {
      const step = Math.min(left, 0.05);
      clock += step * 1000;
      const due = waits.filter((w) => w.at <= clock + 1e-6);
      waits = waits.filter((w) => w.at > clock + 1e-6);
      due.forEach((w) => w.fn());
      update(step);
      left -= step;
    } while (left > 1e-9);
    state.dirty = false;
    render();
  }
  function loop(now) {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    if (!driven) tick(dt);
    requestAnimationFrame(loop);
  }
  function tick(dt) {
    update(dt);
    if (state.dirty) { state.dirty = false; render(); }
  }
  function update(dt) {
    if (state.playing) {
      state.t += dt * state.rate;
      if (state.stopAt != null && state.t >= state.stopAt) { state.t = state.stopAt; pause(); }
      if (state.t >= DUR) { state.t = DUR; pause(); }
      state.dirty = true;
      paintTrack();
      syncText();
    }
    if (state.hm < 1) { state.hm = Math.min(1, state.hm + dt / 1.1); state.dirty = true; }
  }

  document.documentElement.dataset.theme = state.theme;
  readHash();
  resize();
  paintWho();
  paintPlay();
  paintTrack();
  syncText(true);
  new ResizeObserver(resize).observe(stage);
  new ResizeObserver(fitTrack).observe(track);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { state.dirty = true; fitTrack(); });
    document.fonts.addEventListener("loadingdone", () => { state.dirty = true; fitTrack(); });
  }
  requestAnimationFrame(loop);

  window.Film = { state, beats, chapters, seek, play, pause, pickHarness, advance, setRate, view: () => view, pen, DUR, renderAt(t) { state.t = clamp(t, 0, DUR); state.hm = 1; render(); } };
})();

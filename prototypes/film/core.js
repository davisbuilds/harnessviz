(function () {
  "use strict";

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sub = (p, a, z) => clamp((p - a) / (z - a));
  const E = {
    io: (t) => t * t * t * (t * (t * 6 - 15) + 10),
    glide: (t) => (t < 0.25 ? (8 / 3) * t * t : t > 0.75 ? 1 - (8 / 3) * (1 - t) * (1 - t) : (4 / 3) * t - 1 / 6),
    out: (t) => 1 - Math.pow(1 - t, 3),
    in: (t) => t * t * t,
    back: (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2),
  };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fmt = (n) => (n == null ? "?" : Math.round(n).toLocaleString("en-US"));
  const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"];
  const word = (n) => WORDS[n] || String(n);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  function rgb(hex) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(hex, a) {
    const c = rgb(hex);
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + clamp(a == null ? 1 : a) + ")";
  }
  function mix(a, b, t, alpha) {
    const x = rgb(a), y = rgb(b);
    return "rgba(" + Math.round(lerp(x[0], y[0], t)) + "," + Math.round(lerp(x[1], y[1], t)) + "," + Math.round(lerp(x[2], y[2], t)) + "," + clamp(alpha == null ? 1 : alpha) + ")";
  }
  function mixHex(a, b, t) {
    const x = rgb(a), y = rgb(b);
    return "#" + [0, 1, 2].map((i) => Math.round(lerp(x[i], y[i], t)).toString(16).padStart(2, "0")).join("");
  }

  const PALETTES = {
    dark: {
      bg: "#090c11", bg2: "#111722", ink: "#ece8df", ink2: "#a4a9b1", ink3: "#666c76", rule: "#2a303a",
      gold: "#f2c14e", coral: "#ff6b5e",
      fam: { tools: "#4fc3d0", rules: "#7aa2f7", yours: "#b594f5", env: "#7fce7a", you: "#ff86b0", talk: "#8a9099" },
      h: { "claude-code": "#F0A63A", codex: "#5E9DEB", hermes: "#A988EA", t3code: "#E78BC1", openclaw: "#F36B51", pi: "#2CC793", "prime-agent": "#8CD3F6", opencode: "#9DB7D3", "qwen-code": "#D7A16E", cursor: "#B5C93A" },
    },
    light: {
      bg: "#f6f3ec", bg2: "#ece7db", ink: "#15181d", ink2: "#4a5059", ink3: "#858a92", rule: "#d3cdc0",
      gold: "#c08a00", coral: "#d2402f",
      fam: { tools: "#0e8795", rules: "#3563c9", yours: "#7a4fd0", env: "#3a8f3c", you: "#d63a77", talk: "#7b8088" },
      h: { "claude-code": "#C47600", codex: "#0B4F9C", hermes: "#6A3FB0", t3code: "#BE4A8F", openclaw: "#CF3A24", pi: "#008A63", "prime-agent": "#2B95D1", opencode: "#3C5A78", "qwen-code": "#8B5A2B", cursor: "#5F6E00" },
    },
  };

  const FONT = {
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    serif: '"Newsreader", "Iowan Old Style", "Palatino Linotype", Georgia, serif',
  };

  class Pen {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.hits = [];
      this.hatches = {};
      this.alpha = 1;
    }
    begin(W, H, scale, pal, fs) {
      const c = this.ctx;
      this.W = W; this.H = H; this.pal = pal; this.fs = fs; this.scale = scale;
      this.hits = [];
      this.alpha = 1;
      c.setTransform(scale, 0, 0, scale, 0, 0);
      c.clearRect(0, 0, W, H);
      c.globalAlpha = 1;
      c.lineCap = "round";
      c.lineJoin = "round";
    }
    a(alpha, fn) {
      if (alpha <= 0.003) return;
      const prev = this.alpha;
      this.alpha = prev * clamp(alpha);
      this.ctx.globalAlpha = this.alpha;
      fn();
      this.alpha = prev;
      this.ctx.globalAlpha = prev;
    }
    abs(alpha, fn) {
      const prev = this.alpha;
      this.alpha = clamp(alpha);
      this.ctx.globalAlpha = this.alpha;
      fn();
      this.alpha = prev;
      this.ctx.globalAlpha = prev;
    }
    font(o) {
      return (o.italic ? "italic " : "") + (o.weight || 400) + " " + (o.size || 16) * this.fs + "px " + FONT[o.font || "mono"];
    }
    measure(str, o) {
      this.ctx.font = this.font(o || {});
      return this.ctx.measureText(str).width;
    }
    fit(str, max, o) {
      if (this.measure(str, o) <= max) return str;
      let s = String(str);
      while (s.length > 1 && this.measure(s + "…", o) > max) s = s.slice(0, -1);
      return s.replace(/\s+$/, "") + "…";
    }
    wrap(str, max, o) {
      const words = String(str).split(/\s+/), lines = [];
      let line = "";
      words.forEach((w) => {
        const next = line ? line + " " + w : w;
        if (line && this.measure(next, o) > max) { lines.push(line); line = w; } else line = next;
      });
      if (line) lines.push(line);
      return lines;
    }
    text(str, x, y, o) {
      o = o || {};
      const c = this.ctx;
      c.font = this.font(o);
      c.textAlign = o.align || "left";
      c.textBaseline = o.base || "alphabetic";
      if ("letterSpacing" in c) c.letterSpacing = (o.ls || 0) + "px";
      c.fillStyle = o.color || this.pal.ink;
      const s = o.max ? this.fit(str, o.max, o) : str;
      if (o.alpha != null) this.a(o.alpha, () => c.fillText(s, x, y)); else c.fillText(s, x, y);
      if ("letterSpacing" in c) c.letterSpacing = "0px";
    }
    lines(list, x, y, lh, o) {
      list.forEach((l, i) => this.text(l, x, y + i * lh * this.fs, o));
    }
    rr(x, y, w, h, r) {
      const c = this.ctx;
      r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    }
    box(x, y, w, h, o) {
      o = o || {};
      const c = this.ctx;
      if (w <= 0 || h <= 0) return;
      this.rr(x, y, w, h, o.r == null ? 6 : o.r);
      if (o.fill) { c.fillStyle = o.fill; c.fill(); }
      if (o.stroke) {
        c.strokeStyle = o.stroke;
        c.lineWidth = o.lw || 1.5;
        const p = o.p == null ? 1 : o.p;
        if (o.dash) c.setLineDash(o.dash);
        else if (p < 1) { const per = 2 * (w + h); c.setLineDash([per * p, per]); }
        if (p > 0) c.stroke();
        c.setLineDash([]);
      }
    }
    line(x1, y1, x2, y2, o) {
      o = o || {};
      const c = this.ctx, p = o.p == null ? 1 : o.p;
      if (p <= 0) return;
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(lerp(x1, x2, p), lerp(y1, y2, p));
      c.strokeStyle = o.color || this.pal.ink;
      c.lineWidth = o.lw || 1.5;
      if (o.dash) c.setLineDash(o.dash);
      c.stroke();
      c.setLineDash([]);
    }
    arc(cx, cy, r, a0, a1, o) {
      o = o || {};
      const c = this.ctx;
      if (a1 === a0) return;
      c.beginPath();
      c.arc(cx, cy, r, a0, a1, a1 < a0);
      c.strokeStyle = o.color || this.pal.ink;
      c.lineWidth = o.lw || 1.5;
      if (o.dash) c.setLineDash(o.dash);
      c.stroke();
      c.setLineDash([]);
    }
    dot(cx, cy, r, o) {
      o = o || {};
      const c = this.ctx;
      if (r <= 0) return;
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = (o.blur || 18) * this.scale; }
      if (o.fill) { c.fillStyle = o.fill; c.fill(); }
      c.shadowBlur = 0;
      c.shadowColor = "transparent";
      if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.lw || 1.5; if (o.dash) c.setLineDash(o.dash); c.stroke(); c.setLineDash([]); }
    }
    runner(posAt, t, alpha) {
      for (let j = 6; j >= 0; j--) {
        const q = posAt(Math.max(0, t - j * 0.035));
        this.a(alpha * (j ? 0.2 - j * 0.02 : 1), () => this.dot(q[0], q[1], 7 - j * 0.6, { fill: this.pal.gold, glow: j ? null : this.pal.gold, blur: 24 }));
      }
    }
    curve(pts, o) {
      o = o || {};
      const c = this.ctx;
      c.beginPath();
      c.moveTo(pts[0], pts[1]);
      c.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]);
      c.strokeStyle = o.color || this.pal.ink;
      c.lineWidth = o.lw || 1.5;
      if (o.dash) c.setLineDash(o.dash);
      c.stroke();
      c.setLineDash([]);
    }
    hatch(color, key) {
      const k = key || color;
      if (!this.hatches[k]) {
        const t = document.createElement("canvas");
        t.width = t.height = 8;
        const x = t.getContext("2d");
        x.strokeStyle = color;
        x.lineWidth = 1.4;
        x.beginPath();
        x.moveTo(-2, 10); x.lineTo(10, -2);
        x.moveTo(-2, 2); x.lineTo(2, -2);
        x.moveTo(6, 10); x.lineTo(10, 6);
        x.stroke();
        this.hatches[k] = this.ctx.createPattern(t, "repeat");
      }
      return this.hatches[k];
    }
    hit(x, y, w, h, data) {
      this.hits.push({ x, y, w, h, data });
    }
    find(px, py) {
      for (let i = this.hits.length - 1; i >= 0; i--) {
        const r = this.hits[i];
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return r;
      }
      return null;
    }
  }

  function bez(pts, t) {
    const u = 1 - t;
    return [
      u * u * u * pts[0] + 3 * u * u * t * pts[2] + 3 * u * t * t * pts[4] + t * t * t * pts[6],
      u * u * u * pts[1] + 3 * u * u * t * pts[3] + 3 * u * t * t * pts[5] + t * t * t * pts[7],
    ];
  }

  function along(points) {
    const sum = [0];
    for (let i = 1; i < points.length; i++) sum.push(sum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const total = sum[sum.length - 1];
    return (u) => {
      const d = clamp(u) * total;
      let i = 1;
      while (i < points.length - 1 && sum[i] < d) i++;
      const f = (d - sum[i - 1]) / (sum[i] - sum[i - 1] || 1);
      return [lerp(points[i - 1][0], points[i][0], f), lerp(points[i - 1][1], points[i][1], f)];
    };
  }
  function tour(legs) {
    const total = legs.reduce((n, l) => n + l.rest + l.move, 0);
    return (t) => {
      let u = ((t % total) + total) % total;
      for (const l of legs) {
        if (u < l.rest) return l.at(0);
        u -= l.rest;
        if (u < l.move) return l.at(E.glide(u / l.move));
        u -= l.move;
      }
      return legs[0].at(0);
    };
  }

  window.FilmCore = { clamp, lerp, sub, E, esc, fmt, word, cap, rgba, mix, mixHex, PALETTES, FONT, Pen, bez, along, tour };
})();

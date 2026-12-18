(function () {
  "use strict";

  const D = window.HARNESS_DATA, L = window.HARNESS_LOGIC, C = window.FilmCore;
  if (!D || !L) return;
  const esc = C.esc;

  const HS = {}, BY = {}, DIM = {};
  D.harnesses.forEach((h) => { HS[h.id] = h; });
  D.assemblies.forEach((a) => { BY[a.harness] = a; });
  D.dimensions.forEach((d) => { DIM[d.id] = d; });
  const ORDER = D.harnesses.map((h) => h.id);
  const WINDOW = 200000;

  const FAMILY_OF = {
    tool_schemas: "tools", mcp: "tools",
    identity: "rules", behavior: "rules", tool_guidance: "rules", safety: "rules", mode: "rules", output_style: "rules",
    project_instructions: "yours", memory: "yours", skills: "yours", subagents: "yours",
    environment: "env", user_input: "you", reminder: "talk", history: "talk", summary: "talk",
  };
  const FAMILIES = [
    { id: "tools", label: "Tools" },
    { id: "rules", label: "Instructions" },
    { id: "yours", label: "Your setup" },
    { id: "env", label: "Environment" },
    { id: "you", label: "Your message" },
    { id: "talk", label: "Conversation" },
  ];
  const TIERS = [
    { id: "global", label: "same in every session" },
    { id: "session", label: "fixed for one session" },
    { id: "turn", label: "changes each turn" },
    { id: "uncached", label: "never cached" },
  ];
  const FATE_GROUPS = [
    { id: "stay", label: "Stays in context", fates: ["kept", "rebuilt", "reattached"] },
    { id: "shrink", label: "Shrinks to a summary", fates: ["summarized"] },
    { id: "leave", label: "Leaves the context", fates: ["persisted", "cleared", "dropped"] },
  ];
  const GENERIC_ORDER = ["mcp_servers", "plan_mode", "skills", "memory", "project_instructions", "git_repo", "non_interactive", "subagent", "custom_system_prompt", "sandboxed"];

  const cache = {};
  function request(hid, state) {
    const a = BY[hid];
    if (!a) return null;
    const key = hid + "|" + (state ? JSON.stringify(state) : "");
    if (cache[key]) return cache[key];
    const s = state || L.defaultState(a);
    const resolved = L.resolveRequest(a, s).filter((r) => r.present);
    const marks = L.breakpointsAfter(resolved);
    const segs = resolved.map((r) => {
      const b = r.block, v = r.variant >= 0 ? b.variants[r.variant] : null;
      const tok = (v && v.tokens) || b.tokens || null;
      return {
        id: b.id, label: (v && v.label) || b.label, base: b.label, kind: b.kind, fam: FAMILY_OF[b.kind] || "talk", tier: b.cache, channel: b.channel,
        tokens: r.tokens, basis: tok ? tok.basis : null, scales: tok ? tok.scalesWith : null, mark: marks.has(b.id), variant: r.variant, block: b,
      };
    });
    const total = segs.reduce((n, x) => n + (x.tokens || 0), 0);
    const out = {
      hid, a, state: s, segs, total, marks,
      sized: a.ordered && total > 0,
      user: segs.filter((x) => x.kind === "user_input").reduce((n, x) => n + (x.tokens || 0), 0),
    };
    cache[key] = out;
    return out;
  }

  function families(req) {
    const sum = {};
    req.segs.forEach((s) => { sum[s.fam] = (sum[s.fam] || 0) + (s.tokens || 0); });
    return FAMILIES.map((f) => ({ id: f.id, label: f.label, tokens: sum[f.id] || 0, share: req.total ? (sum[f.id] || 0) / req.total : 0 }))
      .filter((f) => f.tokens > 0)
      .sort((x, y) => y.tokens - x.tokens);
  }

  let ranked = null;
  function ranking() {
    if (!ranked) {
      ranked = ORDER.map((hid) => request(hid)).filter(Boolean)
        .sort((x, y) => (y.sized ? y.total : -1) - (x.sized ? x.total : -1));
    }
    return ranked;
  }
  function maxTotal() {
    return ranking().reduce((m, r) => Math.max(m, r.sized ? r.total : 0), 0);
  }

  function flipped(t) {
    if (!t.options) return !t.default;
    if (t.genericValue && t.genericValue !== t.default) return t.genericValue;
    return t.options.filter((o) => o !== t.default)[0];
  }
  const demos = {};
  function demo(hid) {
    if (hid in demos) return demos[hid];
    const a = BY[hid];
    demos[hid] = null;
    if (!a || !a.ordered) return null;
    const rank = (t) => (t.cacheDomain ? 200 : 0) + (t.generic && GENERIC_ORDER.indexOf(t.generic) >= 0 ? GENERIC_ORDER.indexOf(t.generic) : 100);
    const list = a.toggles.slice().sort((x, y) => rank(x) - rank(y));
    for (const t of list) {
      const state = Object.assign({}, L.defaultState(a), { [t.id]: flipped(t) });
      const reuse = L.cacheReuse(a, state);
      if (reuse && reuse.total > 0) { demos[hid] = { toggle: t, value: state[t.id], state }; break; }
    }
    return demos[hid];
  }
  function reuse(hid, state) {
    const a = BY[hid];
    return a ? L.cacheReuse(a, state) : null;
  }
  function prefix(hid) {
    const a = BY[hid];
    return a ? L.cachedPrefix(a, L.defaultState(a)) : null;
  }
  function changeText(a, state) {
    const base = L.defaultState(a);
    return a.toggles.filter((t) => state[t.id] !== base[t.id]).map((t) => {
      const v = state[t.id];
      return t.options ? t.label + " → " + v : (v ? "+ " : "− ") + t.label;
    });
  }

  function stepsByStage(hid) {
    const out = {};
    D.loopStages.forEach((s) => { out[s.id] = []; });
    HS[hid].loop.steps.forEach((s) => { (out[s.stage] = out[s.stage] || []).push(s); });
    return out;
  }

  function triggers() {
    return ORDER.map((hid) => {
      const n = HS[hid].dimensions.compaction.numbers;
      return { hid, pct: n && n.triggerPctOf200k != null ? n.triggerPctOf200k : null };
    });
  }

  function keptTail(hid) {
    const n = HS[hid].dimensions.compaction.numbers;
    return n && n.keepRecentTokens != null ? n.keepRecentTokens : null;
  }

  const RANK = { verified: 0, reported: 1, inferred: 2 };
  function requestCitation(hid) {
    const seen = {}, evidence = [];
    let confidence = null;
    request(hid).segs.forEach((s) => {
      const b = s.block;
      if (confidence === null || RANK[b.confidence] > RANK[confidence]) confidence = b.confidence;
      b.evidence.forEach((e) => { const k = JSON.stringify(e); if (!seen[k]) { seen[k] = 1; evidence.push(e); } });
    });
    return { confidence, evidence };
  }

  function idle(hid) {
    return BY[hid] ? BY[hid].idle || [] : [];
  }

  function fates(hid) {
    const a = BY[hid];
    const list = a ? a.compaction : [];
    return FATE_GROUPS.map((g) => ({ id: g.id, label: g.label, items: list.filter((f) => g.fates.indexOf(f.fate) >= 0) }));
  }

  function category(dim, id) {
    return DIM[dim].categories.filter((c) => c.id === id)[0] || { id, label: id, description: "" };
  }
  function splits() {
    return D.decisions.map((d) => {
      const dim = d.dimensions[0], by = {};
      ORDER.forEach((hid) => { const c = HS[hid].dimensions[dim].category; (by[c] = by[c] || []).push(hid); });
      const groups = Object.keys(by).map((c) => ({ cat: category(dim, c), members: by[c] })).sort((x, y) => y.members.length - x.members.length || x.cat.label.localeCompare(y.cat.label));
      return { id: d.id, title: d.title, summary: d.summary, dim, dimLabel: DIM[dim].label, more: d.dimensions.length - 1, groups };
    });
  }

  const DECIDERS = [
    { id: "person", label: "asks you" },
    { id: "model", label: "asks a second model" },
    { id: "wall", label: "trusts the sandbox" },
    { id: "nobody", label: "just runs it" },
    { id: "delegate", label: "passes it on" },
  ];
  const GATE = D.gates[0];
  const ANSWER = {};
  GATE.answers.forEach((a) => { ANSWER[a.harness] = a; });
  function deciders() {
    return DECIDERS.map((d) => ({ id: d.id, label: d.label, members: ORDER.filter((hid) => ANSWER[hid].decidedBy === d.id) })).filter((g) => g.members.length);
  }

  function reversal() {
    const approval = (m) => (m.dimensions || []).indexOf("approval") >= 0;
    const offs = D.timeline.filter((m) => m.kind === "reversal" && approval(m) && ANSWER[m.harness] && ANSWER[m.harness].decidedBy !== "model");
    const off = offs[offs.length - 1];
    if (!off) return null;
    const ons = D.timeline.filter((m) => m.harness === off.harness && approval(m) && m.date < off.date);
    const on = ons[ons.length - 1];
    return on ? { hid: off.harness, from: ANSWER[off.harness].decidedBy, to: "model", on, off, days: Math.round((Date.parse(off.date) - Date.parse(on.date)) / 864e5) } : null;
  }

  function longDate(d) {
    return new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
  }

  const WAYS = [
    { id: "direct", some: "hand the model a list", one: "hands the model a list" },
    { id: "code-mode", some: "have it write code", one: "has it write code" },
    { id: "repl-only", some: "give it a single Python session", one: "gives it a single Python session" },
    { id: "delegated", some: "leave tools to their agents", one: "leaves tools to its agents" },
  ];
  const REACH = [
    { id: "code-mediated", how: "from code" },
    { id: "tool-search", how: "through a search tool" },
    { id: "files", how: "from files" },
    { id: "delegated", how: "" },
  ];
  const sum = (segs) => segs.reduce((n, x) => n + (x.tokens || 0), 0);
  const lists = {};
  function toolList(hid) {
    if (lists[hid]) return lists[hid];
    const r = request(hid), v = HS[hid].dimensions.tool_interface, n = v.numbers || {};
    const segs = r.segs.filter((x) => FAMILY_OF[x.kind] === "tools"), guides = r.segs.filter((x) => x.kind === "tool_guidance");
    const a = BY[hid], t = a && a.ordered ? a.toggles.filter((x) => x.generic === "mcp_servers")[0] : null;
    let added = null;
    if (t && r.sized && !r.state[t.id]) added = request(hid, Object.assign({}, r.state, { [t.id]: true })).total - r.total;
    lists[hid] = {
      hid, sized: r.sized, segs, guides, tokens: sum(segs), guide: sum(guides), share: r.sized && r.total ? sum(segs) / r.total : null,
      count: n.declaredTools != null ? n.declaredTools : null, added, own: v.category !== "delegated",
    };
    return lists[hid];
  }
  function grouped(dim, vocab) {
    const by = {};
    ORDER.forEach((hid) => { const id = HS[hid].dimensions[dim].category; (by[id] = by[id] || []).push(hid); });
    const size = (hid) => { const l = toolList(hid); return l.sized ? l.tokens + l.guide : -1; };
    return Object.keys(by).map((id) => {
      const at = vocab.findIndex((w) => w.id === id);
      return Object.assign({ id, at: at < 0 ? vocab.length : at, cat: category(dim, id), members: by[id].slice().sort((x, y) => size(y) - size(x)) }, vocab[at] || {});
    }).sort((x, y) => y.members.length - x.members.length || x.at - y.at);
  }
  const toolWays = () => grouped("tool_interface", WAYS);
  const toolReach = () => grouped("mcp", REACH);
  function toolRanking() {
    return ORDER.slice().sort((x, y) => { const a = toolList(x), b = toolList(y); return (b.sized ? b.tokens : -1) - (a.sized ? a.tokens : -1); });
  }
  function toolBet(hid) {
    const about = (b) => b.dimensions.indexOf("tool_interface") >= 0 || b.dimensions.indexOf("mcp") >= 0;
    const score = (b) => (b.dimensions[0] === "tool_interface" || b.dimensions[0] === "mcp" ? 2 : 0) + (b.dimensions.indexOf("tool_interface") >= 0 && b.dimensions.indexOf("mcp") >= 0 ? 1 : 0);
    return (HS[hid].bets || []).filter(about).reduce((best, b) => (!best || score(b) > score(best) ? b : best), null);
  }
  function toolSteps() {
    return D.timeline.filter((m) => (m.dimensions || []).indexOf("tool_interface") >= 0).slice().sort((x, y) => x.date.localeCompare(y.date));
  }

  function provenance(hid, sizes) {
    const h = HS[hid], a = BY[hid];
    if (h.source.kind === "closed-source") {
      const cap = a && a.capture;
      return h.name + " is closed source: public documents" + (cap ? " and captures of v" + cap.version + " (" + cap.date + ")" : " as of " + h.source.asOf) + "." + (sizes ? (cap ? " Sizes are measured from the captures." : " No sizes are public.") : "");
    }
    return h.name + ", read from source at " + String(h.source.ref).slice(0, 10) + " (" + h.source.asOf + ")." + (sizes ? " Sizes are characters ÷ 4." : "");
  }

  function evidence(h, evs) {
    return '<div class="ev">' + evs.map(function (e) {
      var o = e.harness || h, L = HS[o] && HS[o].links, cap = BY[o] && BY[o].capture;
      var parts = o === h ? [] : [esc(HS[o] ? HS[o].name : o) + ":"];
      if (e.path) parts.push(L ? '<a href="' + esc(L.blob + e.path) + '" target="_blank" rel="noopener"><code>' + esc(e.path) + "</code></a>" : "<code>" + esc(e.path) + "</code>");
      if (e.symbol) parts.push("<code>" + esc(e.symbol) + "</code>");
      if (e.commit) parts.push(L ? '<a href="' + esc(L.commit + e.commit) + '" target="_blank" rel="noopener"><code>' + esc(e.commit) + "</code></a>" : "<code>" + esc(e.commit) + "</code>");
      if (e.capture) parts.push('capture <code title="' + esc(cap ? cap.method : "") + '">' + esc(e.capture) + "</code>" + (cap ? " · v" + esc(cap.version) : ""));
      if (e.url) parts.push('<a href="' + esc(e.url) + '" target="_blank" rel="noopener">' + esc(e.url.replace(/^https?:\/\//, "")) + "</a>");
      return "<span>" + parts.join(" · ") + (e.note ? ' <span class="muted">— ' + esc(e.note) + "</span>" : "") + "</span>";
    }).join("") + "</div>";
  }

  window.FilmModel = {
    D, L, HS, BY, DIM, ORDER, WINDOW, FAMILIES, TIERS, FATE_GROUPS,
    request, families, ranking, maxTotal, demo, reuse, prefix, changeText, flipped, stepsByStage, triggers, keptTail, requestCitation, fates, idle, category, splits, GATE, ANSWER, deciders, reversal, longDate, provenance, evidence, toolList, toolWays, toolReach, toolRanking, toolBet, toolSteps,
  };
})();

import { describe, expect, it } from "vitest";
import { cachedPrefix, cacheReuse, defaultState, resolveRequest } from "../src/data/assembly.ts";
import { loadDataset } from "../src/data/load.ts";
import { frame, headlessPen, loadFilm } from "./film-harness.ts";

const data = loadDataset();
const { scenes, model, core, timeline } = loadFilm();
const number = (n: number) => Math.round(n).toLocaleString("en-US");

describe("the film", () => {
  it("has scenes, and every chapter opens on a beat", () => {
    expect(scenes.map((s) => s.id)).toEqual(["loop", "window", "tools", "gate", "coda"]);
    const chapters = scenes.flatMap((s) => s.beats).filter((b) => b.ch);
    expect(chapters.length).toBeGreaterThanOrEqual(4);
    expect(scenes[0]!.beats[0]!.ch).toBeDefined();
  });

  it("can caption and cite every beat for every harness", () => {
    for (const h of data.harnesses) {
      for (const scene of scenes) {
        scene.beats.forEach((b, i) => {
          const where = `${scene.id}[${i}] for ${h.id}`;
          const cap = b.cap?.(frame(h.id));
          expect(typeof cap, where).toBe("string");
          expect(cap, where).not.toMatch(/undefined|NaN|null/);
          for (const item of b.src?.(frame(h.id)) ?? []) {
            expect(item.title, where).toBeTruthy();
            expect(item.title, where).not.toMatch(/undefined|NaN/);
          }
          if (b.note) expect(b.note(frame(h.id)), where).not.toMatch(/undefined|NaN/);
        });
      }
    }
  });

  it("states each opening request's size as the shared logic computes it", () => {
    const beat = scenes[1]!.beats[1]!;
    let sized = 0;
    for (const a of data.assemblies) {
      const total = resolveRequest(a, defaultState(a)).filter((r) => r.present).reduce((n, r) => n + (r.tokens ?? 0), 0);
      const cap = beat.cap!(frame(a.harness));
      expect(model.request(a.harness).total).toBe(total);
      if (a.ordered && total > 0) {
        expect(cap, a.harness).toContain(`<b>${number(total)}</b>`);
        sized++;
      } else expect(cap, a.harness).toContain("not public");
    }
    expect(sized).toBeGreaterThan(5);
  });

  it("says how much of each opening request its own cache can serve, by that harness's markers", () => {
    const beat = scenes[1]!.beats[6]!;
    let partial = 0;
    for (const a of data.assemblies) {
      const p = cachedPrefix(a, defaultState(a));
      const cap = beat.cap!(frame(a.harness));
      if (!p || p.total === 0) expect(cap, a.harness).toContain("not public");
      else if (p.tokens >= p.total) expect(cap, a.harness).toContain(`all <b>${number(p.total)}</b>`);
      else {
        expect(cap, a.harness).toContain(`<b>${number(p.tokens)}</b> of the opening ${number(p.total)}`);
        partial++;
      }
    }
    expect(partial).toBeGreaterThan(0);
  });

  it("cites every request it sizes in the comparison", () => {
    const items = scenes[1]!.beats[3]!.src!(frame("pi")) as Array<{ hid: string; title: string; evidence: unknown[]; confidence: string | null }>;
    expect(items).toHaveLength(data.assemblies.length);
    for (const item of items) {
      expect(item.evidence.length, item.hid).toBeGreaterThan(0);
      expect(item.confidence, item.hid).toMatch(/verified|reported|inferred/);
    }
  });

  it("says what a harness keeps verbatim through compaction when the data gives the size", () => {
    const beat = scenes[1]!.beats[13]!;
    let kept = 0;
    for (const h of data.harnesses) {
      const keep = h.dimensions.compaction.numbers?.keepRecentTokens;
      const cap = beat.cap!(frame(h.id));
      if (keep == null) expect(cap, h.id).not.toContain("keeps about");
      else {
        expect(cap, h.id).toContain(`<b>${number(keep)}</b>`);
        kept++;
      }
    }
    expect(kept).toBeGreaterThan(0);
  });

  it("says which harnesses spend requests to keep an idle cache, from each anatomy's idle list", () => {
    const win = scenes.find((s) => s.id === "window")!, beat = win.beats[10]!;
    const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
    const on = (action: string) => data.assemblies.filter((a) => a.idle.some((i) => i.action === action && i.on));
    const cap = beat.cap!(frame("pi")).toLowerCase();
    expect(cap).toContain(`<b>${words[on("keep-warm").length]}</b> harnesses keep`);
    expect(cap).toContain(`<b>${words[on("compact").length]}</b> compact`);
    for (const a of data.assemblies) {
      const name = data.harnesses.find((h) => h.id === a.harness)!.name.toLowerCase(), mine = beat.cap!(frame(a.harness)).replace(/<[^>]+>/g, "").toLowerCase();
      const warm = a.idle.some((i) => i.action === "keep-warm" && i.on), edge = a.idle.some((i) => i.action === "compact" && i.on);
      const phrase = warm && edge ? "does both" : warm ? "keeps its cache warm" : edge ? "compacts before it goes cold" : a.idle.length ? "can, but ships it off" : "does neither";
      expect(mine, a.harness).toContain(`${name} ${phrase}`);
    }
    const titles = beat.src!(frame("pi")).map((s) => s.title);
    expect(titles.length).toBe(data.assemblies.reduce((n, a) => n + a.idle.length, 0));
  });

  it("marks every harness's idle behaviour on its row, and pings the rows that keep warm", () => {
    const win = scenes.find((s) => s.id === "window")!, beat = timeline.beats.filter((x) => x.sc === win)[10]!;
    const gold = (core.PALETTES.dark as { gold: string }).gold;
    for (const layout of [{ W: 1600, H: 900, portrait: false }, { W: 900, H: 1146, portrait: true }]) {
      const pen = headlessPen(core), text = pen.text.bind(pen), dot = pen.dot.bind(pen);
      let tags: string[] = [], pings: Array<[number, number]> = [];
      pen.text = (s: string, x: number, y: number, o?: { alpha?: number }) => {
        if ((s === "keeps warm" || s.startsWith("compacts")) && pen.alpha * (o?.alpha ?? 1) > 0.2) tags.push(s);
        text(s, x, y, o);
      };
      pen.dot = (x: number, y: number, r: number, o: { fill?: string; glow?: string }) => {
        if (o?.glow === gold && pen.alpha > 0.3) pings.push([x, y]);
        dot(x, y, r, o);
      };
      const c = { ...frame("pi"), ...layout, pal: core.PALETTES.dark, each: (fn: (h: string, a: number) => void) => fn("pi", 1) };
      const at = (t: number) => {
        tags = [];
        pings = [];
        pen.begin(layout.W, layout.H, 1, core.PALETTES.dark, 1);
        win.draw(pen, timeline.clock(win, t), c);
        return { tags: [...tags], pings: [...pings] };
      };
      const where = `${layout.W}x${layout.H}`, before = at(beat.go - 0.1), a = at(beat.settle + 1), b = at(beat.settle + 1.5);
      const warm = data.assemblies.filter((x) => x.idle.some((i) => i.action === "keep-warm" && i.on)).length;
      expect(before.tags.length, where).toBe(0);
      expect(a.tags.length, where).toBe(data.assemblies.reduce((n, x) => n + x.idle.length, 0));
      expect(a.pings.length, where).toBe(warm);
      expect(new Set(a.pings.map((p) => Math.round(p[1]))).size, `one ping per row ${where}`).toBe(warm);
      for (const p of a.pings) {
        const q = b.pings.find((r) => Math.abs(r[1] - p[1]) < 1e-6);
        expect(q && q[0] !== p[0], `the ping moves along its row ${where}`).toBe(true);
      }
    }
  });

  it("names each idle action's trigger and limit when a row is hovered", () => {
    const win = scenes.find((s) => s.id === "window")!, beat = timeline.beats.filter((x) => x.sc === win)[10]!;
    const pen = headlessPen(core), hit = pen.hit.bind(pen);
    const tips = new Map<string, string>();
    pen.hit = (x: number, y: number, w: number, h: number, d: { id: string; text: string }) => {
      tips.set(d.id, d.text);
      return hit(x, y, w, h, d);
    };
    const c = { ...frame("pi"), pal: core.PALETTES.dark, each: (fn: (h: string, a: number) => void) => fn("pi", 1) };
    pen.begin(1600, 900, 1, core.PALETTES.dark, 1);
    win.draw(pen, timeline.clock(win, beat.settle + 1), c);
    let checked = 0;
    for (const a of data.assemblies) {
      const tip = tips.get("row-" + a.harness)!;
      for (const i of a.idle) {
        expect(tip, a.harness).toContain(i.trigger);
        if (i.limit) expect(tip, a.harness).toContain(i.limit);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(5);
  });

  it("says which things that leave the context the agent can still reach", () => {
    const win = scenes.find((s) => s.id === "window")!, beat = win.beats[14]!;
    const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
    let told = 0;
    for (const a of data.assemblies) {
      if (data.harnesses.find((h) => h.id === a.harness)!.dimensions.compaction!.category === "delegated") continue;
      const kept = (a.compaction ?? []).filter((f) => f.fate === "persisted").length, out = (a.compaction ?? []).filter((f) => ["persisted", "cleared", "dropped"].includes(f.fate)).length;
      const which = kept === out ? (out === 2 ? "both" : "all") : words[kept];
      const cap = beat.cap!(frame(a.harness)).toLowerCase();
      if (kept) {
        expect(cap, a.harness).toMatch(new RegExp(`(<b>${which}</b> of them|leaves,) to where the agent can reach ${kept === 1 ? "it" : "them"} again`));
        expect(beat.note!(frame(a.harness)).toLowerCase(), a.harness).toContain("dashed");
        told++;
      } else expect(cap, a.harness).not.toContain("reach");
    }
    expect(told).toBeGreaterThan(3);
  });

  it("tells the gate's story from data/gates.json", () => {
    const gate = scenes.find((s) => s.id === "gate")!, answers = data.gates[0]!.answers;
    const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
    const count = (by: string) => words[answers.filter((a) => a.decidedBy === by).length]!;
    const all = gate.beats[4]!.cap!(frame("pi")).toLowerCase();
    expect(all).toContain(`<b>${count("nobody")}</b> just run it`);
    expect(all).toContain(`<b>${count("model")}</b> ask a second model`);
    expect(all).toContain(`only <b>${count("person")}</b> ask`);
    const missed = data.harnesses.find((h) => h.id === "claude-code")!.dimensions.approval!.numbers!.overeagerFnrPct;
    expect(gate.beats[6]!.cap!(frame("pi"))).toContain(`<b>${missed}%</b>`);
    const plain = (s: string) => s.replace(/&#39;/g, "'");
    let reasons = 0;
    for (const a of answers) {
      expect(plain(gate.beats[3]!.cap!(frame(a.harness))), a.harness).toContain(a.how);
      const why = plain(gate.beats[7]!.cap!(frame(a.harness)));
      if (a.why) {
        expect(why, a.harness).toContain(a.why.text);
        reasons++;
      } else expect(why, a.harness).toContain("the data has none");
    }
    expect(reasons).toBeGreaterThan(5);
  });

  it("tells how a gate default was reversed, from the timeline", () => {
    const gate = scenes.find((s) => s.id === "gate")!, answers = data.gates[0]!.answers;
    const approval = (m: { dimensions?: string[] }) => (m.dimensions ?? []).includes("approval");
    const off = data.timeline.filter((m) => m.kind === "reversal" && approval(m) && answers.some((a) => a.harness === m.harness && a.decidedBy !== "model")).at(-1)!;
    const on = data.timeline.filter((m) => m.harness === off.harness && approval(m) && m.date < off.date).at(-1)!;
    expect(model.reversal()).toMatchObject({ hid: off.harness, to: "model", on: { date: on.date }, off: { date: off.date } });
    const name = data.harnesses.find((h) => h.id === off.harness)!.name;
    const days = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][(Date.parse(off.date) - Date.parse(on.date)) / 864e5]!;
    const long = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
    const beat = gate.beats[5]!, cap = beat.cap!(frame("pi"));
    for (const part of [name, long(on.date), long(off.date), days]) expect(cap.toLowerCase()).toContain(part.toLowerCase());
    expect(beat.src!(frame("pi")).map((s) => s.title)).toEqual(expect.arrayContaining([on.title, off.title]));
  });

  it("sizes each tool list from the request and counts the tools the data says are declared", () => {
    const tools = scenes.find((s) => s.id === "tools")!, beat = tools.beats[0]!;
    let counted = 0;
    for (const a of data.assemblies) {
      const h = data.harnesses.find((x) => x.id === a.harness)!, v = h.dimensions.tool_interface!;
      const present = resolveRequest(a, defaultState(a)).filter((r) => r.present);
      const total = present.reduce((n, r) => n + (r.tokens ?? 0), 0);
      const list = present.filter((r) => r.block.kind === "tool_schemas" || r.block.kind === "mcp").reduce((n, r) => n + (r.tokens ?? 0), 0);
      const cap = beat.cap!(frame(a.harness));
      if (!a.ordered || total === 0) expect(cap, a.harness).toContain("not public");
      else if (v.category === "delegated") expect(cap, a.harness).toContain(`none of its own`);
      else {
        expect(cap, a.harness).toContain(`declares <b>${v.numbers!.declaredTools}</b> tool`);
        expect(cap, a.harness).toContain(`<b>${number(list)}</b> tokens, <b>${Math.round((list / total) * 100)}%</b>`);
        counted++;
      }
    }
    expect(counted).toBeGreaterThan(5);
  });

  it("splits the harnesses by how the model reaches tools, from each one's category", () => {
    const tools = scenes.find((s) => s.id === "tools")!, words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
    const by = (dim: "tool_interface" | "mcp") => {
      const m = new Map<string, string[]>();
      for (const h of data.harnesses) m.set(h.dimensions[dim]!.category, [...(m.get(h.dimensions[dim]!.category) ?? []), h.name]);
      return m;
    };
    const ways = by("tool_interface"), split = tools.beats[3]!.cap!(frame("pi"));
    expect(split).toContain(`<b>${words[ways.get("direct")!.length]}</b> hand the model a list`);
    expect(split).toContain(`<b>${words[ways.get("code-mode")!.length]}</b> have it write code`);
    expect((split.match(/<b>/g) ?? []).length).toBe(ways.size);
    expect(model.toolWays().flatMap((g) => g.members).sort()).toEqual([...model.ORDER].sort());

    const reach = by("mcp"), away = reach.get("delegated") ?? [], cap = tools.beats[4]!.cap!(frame("pi"));
    const kept = data.harnesses.length - away.length;
    expect(cap).toContain(`<b>${words[kept]![0]!.toUpperCase() + words[kept]!.slice(1)}</b> of the ${words[data.harnesses.length]}`);
    expect(cap).toContain(`${words[reach.get("code-mediated")!.length]} reach them from code`);
    expect(cap).toContain(`${words[reach.get("tool-search")!.length]} through a search tool`);
    for (const name of away) expect(cap).toContain(name);
  });

  it("shows where code moves the cost, with the harness whose instructions outweigh its list the most", () => {
    const tools = scenes.find((s) => s.id === "tools")!;
    const sized = data.assemblies.filter((a) => a.ordered).map((a) => {
      const present = resolveRequest(a, defaultState(a)).filter((r) => r.present), sum = (kinds: string[]) => present.filter((r) => kinds.includes(r.block.kind)).reduce((n, r) => n + (r.tokens ?? 0), 0);
      const h = data.harnesses.find((x) => x.id === a.harness)!;
      return { h, list: sum(["tool_schemas", "mcp"]), guide: sum(["tool_guidance"]), way: h.dimensions.tool_interface!.category };
    });
    const top = sized.filter((x) => x.way !== "direct" && x.way !== "delegated" && x.list > 0).sort((a, b) => b.guide / b.list - a.guide / a.list)[0]!;
    expect(top.guide).toBeGreaterThan(top.list);
    for (const x of sized) {
      const cap = tools.beats[5]!.cap!(frame(x.h.id));
      expect(cap, x.h.id).toContain(`${top.h.name}’s`);
      expect(cap, x.h.id).toContain(`<b>${number(top.list)}</b> tokens, and <b>${number(top.guide)}</b> more`);
      if (x.h.id !== top.h.id && x.way !== "delegated" && x.guide > 0) expect(cap, x.h.id).toContain(`spends <b>${number(x.guide)}</b> on tool instructions beside a list of ${number(x.list)}`);
    }
  });

  it("gives each harness's own bet about tools, or says the data has none", () => {
    const tools = scenes.find((s) => s.id === "tools")!;
    let none = 0;
    for (const h of data.harnesses) {
      const about = h.bets.filter((b) => (b.dimensions ?? []).some((d) => d === "tool_interface" || d === "mcp"));
      const cap = tools.beats[6]!.cap!(frame(h.id)), bet = model.toolBet(h.id);
      if (!about.length) {
        expect(bet, h.id).toBeNull();
        expect(cap, h.id).toContain("no stated bet");
        none++;
      } else {
        expect(about.map((b) => b.title), h.id).toContain(bet!.title);
        expect(cap, h.id).toContain(`<b>${bet!.title}</b>`);
      }
    }
    expect(none).toBeGreaterThan(0);
    expect(model.toolBet("cursor")!.dimensions).toEqual(expect.arrayContaining(["tool_interface", "mcp"]));
  });

  it("dates the changes to tool interfaces from the timeline", () => {
    const tools = scenes.find((s) => s.id === "tools")!, words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"];
    const steps = data.timeline.filter((m) => m.dimensions?.includes("tool_interface"));
    expect(steps.length).toBeGreaterThan(5);
    expect(model.toolSteps().map((m) => m.title).sort()).toEqual(steps.map((m) => m.title).sort());
    for (const h of data.harnesses) {
      const cap = tools.beats[7]!.cap!(frame(h.id)), mine = steps.filter((m) => m.harness === h.id).sort((a, b) => a.date.localeCompare(b.date));
      expect(cap, h.id).toContain(`<b>${words[steps.length] ?? steps.length}</b> changes`);
      if (mine.length) expect(cap.replace(/<[^>]+>/g, ""), h.id).toContain(mine[mine.length - 1]!.title.replace(/`/g, ""));
      else expect(cap, h.id).not.toContain("latest");
    }
  });

  it("demonstrates the cache with a setting that really changes the request", () => {
    const beat = scenes[1]!.beats[7]!;
    let shown = 0;
    for (const a of data.assemblies) {
      const demo = model.demo(a.harness);
      if (!a.ordered) {
        expect(demo, a.harness).toBeNull();
        continue;
      }
      expect(demo, a.harness).not.toBeNull();
      const reuse = cacheReuse(a, demo!.state);
      expect(reuse, a.harness).not.toBeNull();
      const cap = beat.cap!(frame(a.harness));
      expect(cap, a.harness).toContain(reuse!.reusable > 0 ? `<b>${number(reuse!.reusable)}</b> of ${number(reuse!.total)}` : "<b>nothing</b>");
      shown++;
    }
    expect(shown).toBeGreaterThan(5);
  });

  it("follows the viewer's own settings once they change one", () => {
    const beat = scenes[1]!.beats[7]!;
    const a = data.assemblies.find((x) => x.ordered && x.toggles.some((t) => t.cacheDomain))!;
    const t = a.toggles.find((x) => x.cacheDomain)!;
    const state = { ...defaultState(a), [t.id]: t.options ? t.options.find((o) => o !== t.default)! : !t.default };
    expect(cacheReuse(a, state)!.reusable).toBe(0);
    expect(beat.cap!(frame(a.harness, { [a.harness]: state }))).toContain("<b>nothing</b>");
  });
});

describe("the film's motion", { timeout: 30_000 }, () => {
  const STEP = 1 / 60;
  const layouts = [{ W: 1600, H: 900, portrait: false }, { W: 900, H: 1146, portrait: true }];

  function travel(layout: (typeof layouts)[number], scene: string, h: string) {
    const pen = headlessPen(core);
    const path: Array<{ t: number; x: number; y: number; alpha: number }> = [];
    let t = 0;
    pen.runner = (posAt: (t: number) => [number, number], at: number, alpha: number) => {
      const [x, y] = posAt(at);
      path.push({ t, x, y, alpha: alpha * pen.alpha });
    };
    const loop = scenes.find((s) => s.id === scene)!;
    const c = { ...frame(h), ...layout, pal: core.PALETTES.dark, each: (fn: (h: string, a: number) => void) => fn(h, 1) };
    for (t = loop.start; t < loop.end; t += STEP) {
      pen.begin(layout.W, layout.H, 1, core.PALETTES.dark, 1);
      loop.draw(pen, timeline.clock(loop, t), c);
    }
    const speeds: number[] = [];
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]!, b = path[i]!;
      if (b.t - a.t < STEP * 1.5 && Math.min(a.alpha, b.alpha) > 0.02) speeds.push(Math.hypot(b.x - a.x, b.y - a.y) / (b.t - a.t));
    }
    return speeds;
  }

  it("moves its travelling dot steadily, with rests and no jumps", () => {
    for (const layout of layouts) {
      for (const [scene, h] of [["loop", "claude-code"], ["gate", "codex"], ["gate", "hermes"], ["gate", "pi"]] as const) {
        const speeds = travel(layout, scene, h), where = `${scene} ${h} ${layout.W}x${layout.H}`;
        const moving = speeds.filter((v) => v > 1);
        expect(moving.length, where).toBeGreaterThan(150);
        expect(Math.max(...moving), where).toBeLessThan(700);
        expect(speeds.length - moving.length, where).toBeGreaterThan(50);
      }
    }
  });

  it("shows a caption before anything moves, and leaves time to read it and look", () => {
    for (const x of timeline.beats) {
      const where = x.b.cap!(frame(model.ORDER[0]!)).slice(0, 40);
      expect(x.go - x.start, where).toBeGreaterThanOrEqual(0.5);
      expect(x.end - x.settle, where).toBeGreaterThanOrEqual(2);
      for (const h of model.ORDER) {
        const words = x.b.cap!(frame(h)).replace(/<[^>]+>/g, "").split(/\s+/).length;
        expect(x.end - x.start, `${h}: ${where}`).toBeGreaterThan(words / 4 + 1);
      }
    }
  });

  it("carries the reviewer through the gate's handoffs instead of cutting between diagrams", () => {
    const gate = scenes.find((s) => s.id === "gate")!;
    const beats = timeline.beats.filter((x) => x.sc === gate);
    const marks = { lanes: data.harnesses.find((h) => h.id === "codex")!.name, misses: "100 actions that", machine: "YOUR MACHINE" };
    const gold = (core.PALETTES.dark as { gold: string }).gold;
    for (const layout of layouts) {
      for (const h of ["claude-code", "codex", "pi"]) {
        const pen = headlessPen(core), text = pen.text.bind(pen), dot = pen.dot.bind(pen);
        let seen: Record<keyof typeof marks, number> = { lanes: 0, misses: 0, machine: 0 };
        let dots: Array<{ x: number; y: number; r: number; o: { fill?: string; glow?: string; stroke?: string }; alpha: number }> = [];
        let runs = 0;
        pen.text = (s: string, x: number, y: number, o?: { alpha?: number }) => {
          for (const key of Object.keys(marks) as Array<keyof typeof marks>) {
            if (s.startsWith(marks[key])) seen[key] = Math.max(seen[key], pen.alpha * (o?.alpha ?? 1));
          }
          text(s, x, y, o);
        };
        pen.dot = (x: number, y: number, r: number, o: { fill?: string; glow?: string; stroke?: string }) => {
          dots.push({ x, y, r, o: o || {}, alpha: pen.alpha });
          dot(x, y, r, o);
        };
        pen.runner = () => { runs++; };
        const c = { ...frame(h), ...layout, pal: core.PALETTES.dark, each: (fn: (h: string, a: number) => void) => fn(h, 1) };
        const at = (t: number) => {
          seen = { lanes: 0, misses: 0, machine: 0 };
          dots = [];
          runs = 0;
          pen.begin(layout.W, layout.H, 1, core.PALETTES.dark, 1);
          gate.draw(pen, timeline.clock(gate, t), c);
          const reviewers = dots.filter((d) => d.o.fill === gold && d.o.glow === gold && d.alpha > 0.3
            && dots.some((e) => e.o.stroke && Math.abs(e.x - d.x) < 1e-6 && Math.abs(e.y - d.y) < 1e-6 && Math.abs(e.r * 0.28 - d.r) < 1e-6));
          return { ...seen, reviewers, runs };
        };
        const where = `${h} ${layout.W}x${layout.H}`;
        const carried = (from: number, to: number, what: string) => {
          let p = at(to).reviewers;
          expect(p.length, `${what}: a reviewer at the end ${where}`).toBe(1);
          let pos = p[0]!;
          for (let t = to; t >= from; t -= 1 / 60) {
            const near = at(t).reviewers.map((r) => Math.hypot(r.x - pos.x, r.y - pos.y)).sort((a, b) => a - b)[0] ?? Infinity;
            expect(near, `${what}: the reviewer stays on screen and moves without a jump ${where} @${t.toFixed(2)}`).toBeLessThan(20);
            p = at(t).reviewers;
            pos = p.reduce((best, r) => (Math.hypot(r.x - pos.x, r.y - pos.y) < Math.hypot(best.x - pos.x, best.y - pos.y) ? r : best));
          }
        };
        carried(beats[6]!.start - 0.5, beats[6]!.go + 2.5, "lanes to misses");
        if (h === "claude-code") carried(beats[7]!.start - 0.5, beats[7]!.settle - 0.05, "misses to machine");
        for (const [from, to, swap] of [["lanes", "misses", beats[6]!], ["misses", "machine", beats[7]!]] as const) {
          for (let t = swap.start - 1; t < swap.settle; t += 1 / 30) {
            const s = at(t);
            expect(Math.min(s[from], s[to]), `${from} and ${to} labels overlap ${where} @${t.toFixed(2)}`).toBeLessThan(0.02);
          }
        }
        for (let t = beats[7]!.start; t < beats[7]!.settle; t += 1 / 30) {
          expect(at(t).runs, `no stale trip replays before the beat's own ${where} @${t.toFixed(2)}`).toBe(0);
        }
      }
    }
  });

  it("hands one lane to the second model and back while every lane keeps its row", () => {
    const gate = scenes.find((s) => s.id === "gate")!, beat = timeline.beats.filter((x) => x.sc === gate)[5]!;
    const flip = model.reversal()!, names = new Set(data.harnesses.map((h) => h.name));
    const gold = (core.PALETTES.dark as { gold: string }).gold, models = data.gates[0]!.answers.filter((a) => a.decidedBy === "model").length;
    for (const layout of layouts) {
      const pen = headlessPen(core), text = pen.text.bind(pen), dot = pen.dot.bind(pen);
      let rows = new Map<string, number>(), asks = 0;
      let dots: Array<{ x: number; y: number; r: number; o: { fill?: string; glow?: string; stroke?: string }; alpha: number }> = [];
      pen.text = (s: string, x: number, y: number, o?: { alpha?: number }) => {
        if (names.has(s)) rows.set(s, y);
        if (s === "asks you") asks = Math.max(asks, pen.alpha * (o?.alpha ?? 1));
        text(s, x, y, o);
      };
      pen.dot = (x: number, y: number, r: number, o: { fill?: string; glow?: string; stroke?: string }) => {
        dots.push({ x, y, r, o: o || {}, alpha: pen.alpha });
        dot(x, y, r, o);
      };
      const c = { ...frame(flip.hid), ...layout, pal: core.PALETTES.dark, each: (fn: (h: string, a: number) => void) => fn(flip.hid, 1) };
      const at = (t: number) => {
        rows = new Map();
        asks = 0;
        dots = [];
        pen.begin(layout.W, layout.H, 1, core.PALETTES.dark, 1);
        gate.draw(pen, timeline.clock(gate, t), c);
        const reviewers = dots.filter((d) => d.o.fill === gold && d.o.glow === gold && d.alpha > 0.3
          && dots.some((e) => e.o.stroke && Math.abs(e.x - d.x) < 1e-6 && Math.abs(e.y - d.y) < 1e-6 && Math.abs(e.r * 0.28 - d.r) < 1e-6));
        return { rows: new Map(rows), asks, reviewers };
      };
      const where = `${layout.W}x${layout.H}`, before = at(beat.go - 0.1), mid = at((beat.go + beat.settle) / 2), after = at(beat.end - 0.1);
      expect(before.reviewers.length, `before ${where}`).toBe(models);
      expect(mid.reviewers.length, `while the default is the model ${where}`).toBe(models + 1);
      expect(after.reviewers.length, `after the reversal ${where}`).toBe(models);
      expect(before.asks, where).toBeGreaterThan(0.9);
      expect(mid.asks, where).toBeLessThan(0.02);
      expect(after.asks, where).toBeGreaterThan(0.9);
      expect(mid.rows.size, where).toBe(names.size);
      for (const [n, y] of before.rows) expect(mid.rows.get(n), `${n} keeps its row ${where}`).toBe(y);
      let prev = before.reviewers;
      for (let t = beat.go - 0.1; t < beat.end; t += 1 / 60) {
        const now = at(t).reviewers;
        for (const r of now) {
          const near = Math.min(...prev.map((p) => Math.hypot(p.x - r.x, p.y - r.y)), Infinity);
          if (prev.length >= now.length) expect(near, `a reviewer jumps ${where} @${t.toFixed(2)}`).toBeLessThan(20);
        }
        prev = now;
      }
    }
  });

  it("sends Claude Code's misses into a machine only when that machine is Claude Code's", () => {
    const gate = scenes.find((s) => s.id === "gate")!, beat = timeline.beats.filter((x) => x.sc === gate)[7]!;
    const P = core.PALETTES.dark as { coral: string }, n = parseInt(P.coral.slice(1), 16), coral = `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},`;
    for (const layout of layouts) {
      for (const h of ["claude-code", "codex", "pi"]) {
        const pen = headlessPen(core), dot = pen.dot.bind(pen);
        let dots: Array<[number, number]> = [];
        pen.dot = (x: number, y: number, r: number, o: { fill?: string }) => {
          if (o?.fill?.startsWith(coral) && pen.alpha * Number(o.fill.slice(coral.length, -1)) > 0.05) dots.push([x, y]);
          dot(x, y, r, o);
        };
        const c = { ...frame(h), ...layout, pal: core.PALETTES.dark, each: (fn: (h: string, a: number) => void) => fn(h, 1) };
        const at = (t: number) => {
          dots = [];
          pen.begin(layout.W, layout.H, 1, core.PALETTES.dark, 1);
          gate.draw(pen, timeline.clock(gate, t), c);
          return dots;
        };
        const start = at(beat.start);
        let moved = 0;
        for (let t = beat.start; t < beat.end; t += 1 / 30) {
          for (const [x, y] of at(t)) moved = Math.max(moved, Math.min(...start.map(([a, b]) => Math.hypot(a - x, b - y))));
        }
        const where = `${h} ${layout.W}x${layout.H}`;
        expect(start.length, where).toBeGreaterThan(5);
        if (h === "claude-code") expect(moved, where).toBeGreaterThan(20);
        else expect(moved, where).toBeLessThan(1);
      }
    }
  });

  it("offers a diagram's tooltips only while it is on screen", () => {
    const gate = scenes.find((s) => s.id === "gate")!, beats = timeline.beats.filter((x) => x.sc === gate);
    for (const layout of layouts) {
      const pen = headlessPen(core), hit = pen.hit.bind(pen);
      let ids: string[] = [];
      pen.hit = (x: number, y: number, w: number, h: number, d: { id: string }) => {
        ids.push(d.id);
        return hit(x, y, w, h, d);
      };
      const c = { ...frame("codex"), ...layout, pal: core.PALETTES.dark, each: (fn: (h: string, a: number) => void) => fn("codex", 1) };
      const at = (t: number) => {
        ids = [];
        pen.begin(layout.W, layout.H, 1, core.PALETTES.dark, 1);
        gate.draw(pen, timeline.clock(gate, t), c);
        return ids;
      };
      const machine = (s: string[]) => s.filter((id) => id.startsWith("gate-") || id.startsWith("wall-")).length;
      const where = `${layout.W}x${layout.H}`;
      expect(machine(at(beats[3]!.settle)), where).toBeGreaterThan(0);
      expect(machine(at(beats[6]!.settle)), `the misses fill the screen ${where}`).toBe(0);
      expect(machine(at(beats[7]!.start + 0.05)), `the machine has not come back yet ${where}`).toBe(0);
      expect(machine(at(beats[5]!.settle)), `the lanes fill the screen ${where}`).toBe(0);
      expect(machine(at(beats[7]!.end - 0.1)), where).toBeGreaterThan(0);
    }
  });

  it("blends harnesses the same way on both sides of the gate's handoff", () => {
    const gate = scenes.find((s) => s.id === "gate")!, beat = timeline.beats.filter((x) => x.sc === gate)[7]!;
    for (const layout of layouts) {
      const pen = headlessPen(core), line = pen.line.bind(pen);
      let shut = 0;
      pen.line = (x1: number, y1: number, x2: number, y2: number, o: { lw?: number; p?: number }) => {
        if ((o?.lw ?? 0) >= 2.5 && (o?.lw ?? 0) <= 3 && Math.hypot(x2 - x1, y2 - y1) > 40) shut += pen.alpha * (o.p ?? 1);
        line(x1, y1, x2, y2, o);
      };
      const c = { ...frame("codex"), hp: "pi", hm: 0.5, ...layout, pal: core.PALETTES.dark, each: (fn: (h: string, a: number) => void) => { fn("codex", 0.5); fn("pi", 0.5); } };
      const at = (t: number) => {
        shut = 0;
        pen.begin(layout.W, layout.H, 1, core.PALETTES.dark, 1);
        gate.draw(pen, timeline.clock(gate, t), c);
        return shut;
      };
      let prev = at(beat.start + 0.5);
      for (let t = beat.start + 0.5; t < beat.settle + 1; t += 1 / 60) {
        const now = at(t);
        expect(Math.abs(now - prev), `the gate jumps ${layout.W}x${layout.H} @${t.toFixed(2)}`).toBeLessThan(0.12);
        prev = now;
      }
    }
  });

  function toolFrames(layout: (typeof layouts)[number], h: string) {
    const tools = scenes.find((s) => s.id === "tools")!, beats = timeline.beats.filter((x) => x.sc === tools);
    const pal = core.PALETTES.dark as { fam: { tools: string; rules: string }; h: Record<string, string> };
    const pen = headlessPen(core), text = pen.text.bind(pen), box = pen.box.bind(pen), dot = pen.dot.bind(pen);
    const names = new Map(data.harnesses.map((x) => [x.name, x.id]));
    let rows = new Map<string, number>(), tiles = new Map<string, [number, number]>();
    let boxes: Array<{ x: number; y: number; w: number; h: number; stroke?: string; alpha: number }> = [];
    let dots: Array<{ x: number; y: number; glow?: string; alpha: number }> = [];
    pen.text = (s: string, x: number, y: number, o?: { alpha?: number; base?: string }) => {
      if (names.has(s) && pen.alpha > 0.05) rows.set(names.get(s)!, y);
      if (["read", "search", "run"].includes(s)) tiles.set(s, [x, y]);
      text(s, x, y, o);
    };
    pen.box = (x: number, y: number, w: number, h: number, o?: { stroke?: string }) => {
      boxes.push({ x, y, w, h, stroke: o?.stroke, alpha: pen.alpha });
      box(x, y, w, h, o);
    };
    pen.dot = (x: number, y: number, r: number, o?: { glow?: string }) => {
      dots.push({ x, y, glow: o?.glow, alpha: pen.alpha });
      dot(x, y, r, o);
    };
    const c = { ...frame(h), ...layout, pal: core.PALETTES.dark, each: (fn: (h: string, a: number) => void) => fn(h, 1) };
    const at = (t: number) => {
      rows = new Map();
      tiles = new Map();
      boxes = [];
      dots = [];
      pen.begin(layout.W, layout.H, 1, core.PALETTES.dark, 1);
      tools.draw(pen, timeline.clock(tools, t), c);
      return { rows: new Map(rows), tiles: new Map(tiles), boxes: [...boxes], dots: [...dots], hits: [...pen.hits] as Array<{ y: number; h: number; data: { id?: string; pick?: string; title?: string; text?: string } }> };
    };
    return { tools, beats, pal, at };
  }
  const ordered = (rows: Map<string, number>) => [...rows].sort((a, b) => a[1] - b[1]).map((r) => r[0]);

  it("keeps every harness on a row while the tool rows regroup, without a jump", () => {
    for (const layout of layouts) {
      const { beats, at } = toolFrames(layout, "pi"), where = `${layout.W}x${layout.H}`;
      expect(ordered(at(beats[0]!.settle + 1).rows), `by size ${where}`).toEqual(model.toolRanking());
      expect(ordered(at(beats[3]!.settle + 1).rows), `by interface ${where}`).toEqual(model.toolWays().flatMap((g) => g.members));
      expect(ordered(at(beats[4]!.settle + 1).rows), `by MCP ${where}`).toEqual(model.toolReach().flatMap((g) => g.members));
      expect(ordered(at(beats[5]!.settle + 1).rows), `back ${where}`).toEqual(model.toolWays().flatMap((g) => g.members));
      let prev = at(beats[3]!.settle).rows, moved = 0;
      for (let t = beats[3]!.settle; t <= beats[7]!.settle; t += STEP) {
        const now = at(t).rows;
        expect(now.size, `${where} @${t.toFixed(2)}`).toBe(model.ORDER.length);
        for (const [hid, y] of now) {
          const d = Math.abs(y - prev.get(hid)!);
          moved = Math.max(moved, d);
          expect(d, `${hid} jumps ${where} @${t.toFixed(2)}`).toBeLessThan(layout.H * 0.02);
        }
        prev = now;
      }
      expect(moved, `rows glide ${where}`).toBeGreaterThan(1);
    }
  });

  it("draws every tool list, and the instructions beside it, to one scale", () => {
    for (const layout of layouts) {
      const { beats, pal, at } = toolFrames(layout, "pi"), where = `${layout.W}x${layout.H}`;
      const sized = model.ORDER.map((hid) => ({ hid, l: model.toolList(hid) })).filter((x) => x.l.sized);
      const near = (rows: Map<string, number>, hid: string, b: { y: number; h: number }) => Math.abs(b.y + b.h / 2 - rows.get(hid)!) < 20;
      const first = at(beats[0]!.settle + 1);
      const scale = sized.map(({ hid, l }) => {
        const bar = first.boxes.find((b) => b.stroke === pal.fam.tools && near(first.rows, hid, b));
        expect(bar, `${hid} bar ${where}`).toBeDefined();
        return { hid, ppt: bar!.w / l.tokens, tokens: l.tokens };
      });
      const big = scale.filter((x) => x.tokens > 2000), ppt = big[0]!.ppt;
      for (const x of big) expect(x.ppt, `${x.hid} ${where}`).toBeCloseTo(ppt, 6);
      expect(first.boxes.some((b) => b.stroke === pal.fam.rules && b.alpha > 0.05), `no instructions yet ${where}`).toBe(false);

      const cost = at(beats[5]!.settle + 1);
      for (const { hid, l } of sized) {
        const bar = cost.boxes.find((b) => b.stroke === pal.fam.rules && near(cost.rows, hid, b));
        if (l.guide * ppt > 0.5) expect(bar!.w / l.guide, `${hid} instructions ${where}`).toBeCloseTo(ppt, 6);
        else expect(bar, `${hid} has none ${where}`).toBeUndefined();
      }
    }
  });

  it("puts one dot per dated change on its harness's row, in date order", () => {
    for (const layout of layouts) {
      const { beats, pal, at } = toolFrames(layout, "pi"), where = `${layout.W}x${layout.H}`, steps = model.toolSteps();
      expect(at(beats[6]!.settle).dots.filter((d) => Object.values(pal.h).includes(d.glow ?? "")).length, `none before ${where}`).toBe(0);
      const f = at(beats[7]!.settle + 1);
      const marks = f.dots.filter((d) => d.glow && Object.values(pal.h).includes(d.glow) && d.alpha > 0.5);
      expect(marks.length, where).toBe(steps.length);
      let last = -Infinity;
      for (const m of steps) {
        const mine = marks.filter((d) => d.glow === pal.h[m.harness] && Math.abs(d.y - f.rows.get(m.harness)!) < 20).sort((a, b) => a.x - b.x);
        const same = steps.filter((x) => x.harness === m.harness), d = mine[same.indexOf(m)]!;
        expect(mine.length, `${m.harness} ${where}`).toBe(same.length);
        expect(d.x, `${m.date} is not left of an earlier change ${where}`).toBeGreaterThanOrEqual(last - 1e-6);
        last = d.x;
      }
    }
  });

  it("carries the three tools from the chosen harness's row to the sketch and back", () => {
    for (const layout of layouts) {
      const { beats, at } = toolFrames(layout, "claude-code"), where = `${layout.W}x${layout.H}`;
      const row = at(beats[0]!.settle + 1).rows.get("claude-code")!;
      const from = beats[1]!.go + 0.2, start = at(from).tiles, mid = at(beats[2]!.settle).tiles;
      for (const name of ["read", "search", "run"]) expect(Math.abs(start.get(name)![1] - row), `${name} starts on the row ${where}`).toBeLessThan(20);
      const spread = layout.portrait ? Math.abs(mid.get("run")![0] - mid.get("read")![0]) : Math.abs(mid.get("run")![1] - mid.get("read")![1]);
      expect(spread, `tiles spread out ${where}`).toBeGreaterThan(layout.portrait ? layout.W * 0.4 : layout.H * 0.25);
      let prev = start, limit = Math.hypot(layout.W, layout.H) * 0.03;
      for (let t = from; t < beats[3]!.settle; t += STEP) {
        const now = at(t).tiles;
        if (now.size === 0) break;
        for (const [name, p] of now) {
          const q = prev.get(name)!;
          expect(Math.hypot(p[0] - q[0], p[1] - q[1]), `${name} jumps ${where} @${t.toFixed(2)}`).toBeLessThan(limit);
        }
        prev = now;
      }
      const back = at(beats[3]!.go + (beats[3]!.settle - beats[3]!.go) * 0.29).tiles, rowNow = at(beats[3]!.go + (beats[3]!.settle - beats[3]!.go) * 0.29).rows.get("claude-code");
      if (back.size && rowNow != null) expect(Math.abs(back.get("search")![1] - rowNow), `tiles return to the row ${where}`).toBeLessThan(layout.H * 0.05);
    }
  });

  it("offers the tool rows' tooltips only while the rows are on screen, and says what each beat shows", () => {
    for (const layout of layouts) {
      const { beats, at } = toolFrames(layout, "pi"), where = `${layout.W}x${layout.H}`;
      const picks = (t: number) => at(t).hits.filter((x) => x.data.pick && x.data.id?.startsWith("tools-"));
      expect(picks(beats[0]!.settle + 1).length, where).toBe(model.ORDER.length);
      expect(picks(beats[1]!.go + (beats[1]!.settle - beats[1]!.go) * 0.2).length, `rows mostly faded ${where}`).toBe(0);
      expect(picks(beats[1]!.settle).length, `sketch ${where}`).toBe(0);
      expect(picks(beats[2]!.settle).length, `sketch ${where}`).toBe(0);
      const mcp = picks(beats[4]!.settle + 1).find((x) => x.data.pick === "hermes")!;
      expect(mcp.data.text, where).toBe(data.harnesses.find((h) => h.id === "hermes")!.dimensions.mcp!.detail);
      const steps = at(beats[7]!.settle + 1).hits.filter((x) => x.data.id?.startsWith("step-"));
      expect(steps.length, where).toBe(model.toolSteps().length);
    }
  });

  it("draws every frame of every scene for every harness", () => {
    const pen = headlessPen(core);
    let frames = 0;
    for (const h of model.ORDER) {
      for (const layout of layouts) {
        for (const sc of scenes) {
          for (let t = sc.start; t <= sc.end; t += 0.5) {
            const c = { ...frame(h), ...layout, pal: core.PALETTES.dark, each: (fn: (h: string, a: number) => void) => fn(h, 1) };
            pen.begin(layout.W, layout.H, 1, core.PALETTES.dark, 1);
            expect(() => sc.draw(pen, timeline.clock(sc, t), c), `${h} ${sc.id}@${t}`).not.toThrow();
            frames++;
          }
        }
      }
    }
    expect(frames).toBeGreaterThan(5000);
  });
});

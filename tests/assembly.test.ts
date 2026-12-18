import { describe, expect, it } from "vitest";
import { assemblyProblems, breakpointsAfter, cachedPrefix, cacheReuse, defaultState, holds, leaves, quoteProblems, resolveRequest } from "../src/data/assembly.ts";
import { loadAssemblies, loadDataset } from "../src/data/load.ts";
import { Assembly, HARNESS_IDS } from "../src/data/schema.ts";

const ev = [{ capture: "default" }];
const fixtureInput = {
  harness: "pi",
  basis: "capture",
  summary: "fixture",
  toggles: [
    { id: "plan", label: "Plan", description: "d", default: false, generic: "plan_mode" },
    { id: "surface", label: "Surface", description: "d", options: ["tui", "cli"], default: "tui" },
  ],
  request: [
    { id: "core", label: "Core", kind: "identity", channel: "system", purpose: "p", tokens: { value: 100, basis: "measured" }, cache: "global", confidence: "verified", evidence: ev },
    {
      id: "plan-text", label: "Plan", kind: "mode", channel: "system", purpose: "p", when: [{ toggle: "plan", is: true }],
      tokens: { value: 50, basis: "measured" }, cache: "session", confidence: "verified", evidence: ev,
    },
    {
      id: "guide", label: "Guide", kind: "tool_guidance", channel: "system", purpose: "p", tokens: { value: 40, basis: "measured" },
      variants: [{ when: [{ toggle: "surface", is: ["cli"] }], label: "CLI", tokens: { value: 10, basis: "measured" } }],
      cache: "global", confidence: "verified", evidence: ev,
    },
  ],
};
const fixture = Assembly.parse(fixtureInput);

describe("any-of clauses", () => {
  const either = { anyOf: [{ toggle: "plan", is: true }, { toggle: "surface", is: ["cli"] }] };
  const withWhen = (when: unknown[]) =>
    Assembly.safeParse({ ...fixtureInput, request: fixtureInput.request.map((b) => (b.id === "plan-text" ? { ...b, when } : b)) });
  const present = (when: unknown[], state: Record<string, boolean | string>) => {
    const parsed = withWhen(when);
    if (!parsed.success) throw parsed.error;
    return resolveRequest(parsed.data, { ...defaultState(parsed.data), ...state }).find((r) => r.block.id === "plan-text")!.present;
  };

  it("are accepted inside the all-of list", () => {
    expect(withWhen([either]).success).toBe(true);
    expect(withWhen([either, { toggle: "plan", is: true }]).success).toBe(true);
  });

  it("reject an empty or single-clause any-of, a nested any-of, and a clause that mixes both forms", () => {
    expect(withWhen([{ anyOf: [] }]).success).toBe(false);
    expect(withWhen([{ anyOf: [{ toggle: "plan", is: true }] }]).success).toBe(false);
    expect(withWhen([{ anyOf: [either, { toggle: "plan", is: true }] }]).success).toBe(false);
    expect(withWhen([{ toggle: "plan", is: true, anyOf: either.anyOf }]).success).toBe(false);
  });

  it("hold when any listed clause holds and not when none does", () => {
    expect(holds(either, { plan: false, surface: "tui" })).toBe(false);
    expect(holds(either, { plan: true, surface: "tui" })).toBe(true);
    expect(holds(either, { plan: false, surface: "cli" })).toBe(true);
    expect(leaves(either)).toEqual(either.anyOf);
  });

  it("make a block present when any listed clause holds and absent when none does", () => {
    expect(present([either], {})).toBe(false);
    expect(present([either], { plan: true })).toBe(true);
    expect(present([either], { surface: "cli" })).toBe(true);
    expect(present([either], { plan: true, surface: "cli" })).toBe(true);
  });

  it("still need every other clause in the list to hold", () => {
    const when = [either, { toggle: "surface", is: "tui" }];
    expect(present(when, { plan: true })).toBe(true);
    expect(present(when, { plan: true, surface: "cli" })).toBe(false);
    expect(present(when, { surface: "cli" })).toBe(false);
  });

  it("pick variants and gate cache markers the same way", () => {
    const parsed = Assembly.parse({
      ...fixtureInput,
      request: fixtureInput.request.map((b) =>
        b.id === "guide" ? { ...b, cacheBreakpoint: true, breakpointWhen: [either], variants: [{ when: [either], label: "Either", tokens: { value: 5, basis: "measured" } }] } : b,
      ),
    });
    const guide = (state: Record<string, boolean | string>) => resolveRequest(parsed, { ...defaultState(parsed), ...state }).find((r) => r.block.id === "guide")!;
    expect([guide({}).variant, guide({}).breakpoint]).toEqual([-1, false]);
    expect([guide({ plan: true }).variant, guide({ plan: true }).breakpoint]).toEqual([0, true]);
  });

  it("have their toggles and values checked like any other clause", () => {
    const parsed = withWhen([{ anyOf: [{ toggle: "nope", is: true }, { toggle: "surface", is: ["web"] }] }]);
    if (!parsed.success) throw parsed.error;
    expect(assemblyProblems(parsed.data)).toEqual([
      'request.plan-text: unknown toggle "nope"',
      'request.plan-text: toggle "surface" cannot be "web"',
    ]);
  });
});

describe("resolveRequest", () => {
  it("drops blocks whose conditions fail and keeps request order", () => {
    const r = resolveRequest(fixture, defaultState(fixture));
    expect(r.map((b) => [b.block.id, b.present])).toEqual([["core", true], ["plan-text", false], ["guide", true]]);
  });

  it("adds a conditional block when its toggle flips", () => {
    const r = resolveRequest(fixture, { ...defaultState(fixture), plan: true });
    expect(r.find((b) => b.block.id === "plan-text")?.present).toBe(true);
  });

  it("uses the first matching variant's size instead of the base size", () => {
    const base = resolveRequest(fixture, defaultState(fixture)).find((b) => b.block.id === "guide")!;
    const cli = resolveRequest(fixture, { ...defaultState(fixture), surface: "cli" }).find((b) => b.block.id === "guide")!;
    expect([base.variant, base.tokens]).toEqual([-1, 40]);
    expect([cli.variant, cli.tokens]).toEqual([0, 10]);
  });
});

describe("breakpointsAfter", () => {
  const block = (id: string, cacheBreakpoint: boolean | string, when: Array<{ toggle: string; is: boolean }> = []) => ({
    id, label: id, kind: "behavior", channel: "system", purpose: "p", when, cacheBreakpoint,
    cache: "global", confidence: "verified", evidence: ev,
  });
  const layered = Assembly.parse({
    harness: "opencode",
    basis: "capture",
    summary: "fixture",
    toggles: [{ id: "extra", label: "Extra", description: "d", default: false }],
    request: [
      block("tool-a", "tools"),
      block("tool-b", "tools", [{ toggle: "extra", is: true }]),
      block("base", true),
      block("baseline", "tail"),
      block("hint", "tail", [{ toggle: "extra", is: true }]),
      block("user", true),
    ],
  });
  const markers = (state: Record<string, boolean>) => [...breakpointsAfter(resolveRequest(layered, state))];

  it("keeps independent markers on adjacent blocks apart", () => {
    expect(markers({ extra: false })).toEqual(["tool-a", "base", "baseline", "user"]);
  });

  it("moves a grouped marker to the group's last present block", () => {
    expect(markers({ extra: true })).toEqual(["tool-b", "base", "hint", "user"]);
  });

  it("applies a marker only while its breakpointWhen conditions hold", () => {
    const gated = structuredClone(layered);
    gated.request[2]!.breakpointWhen = [{ toggle: "extra", is: true }];
    expect([...breakpointsAfter(resolveRequest(gated, { extra: false }))]).toEqual(["tool-a", "baseline", "user"]);
    expect([...breakpointsAfter(resolveRequest(gated, { extra: true }))]).toEqual(["tool-b", "base", "hint", "user"]);
  });
});

describe("cacheReuse", () => {
  const tok = (value: number) => ({ value, basis: "measured" });
  const req = (markers: boolean) => Assembly.parse({
    harness: "prime-agent",
    basis: "source",
    summary: "fixture",
    toggles: [{ id: "agents_md", label: "AGENTS.md", description: "d", default: true }],
    request: [
      { id: "tools", label: "Tools", kind: "tool_schemas", channel: "tools", purpose: "p", tokens: tok(100), cache: "global", cacheBreakpoint: markers, confidence: "verified", evidence: ev },
      { id: "core", label: "Core", kind: "identity", channel: "system", purpose: "p", tokens: tok(500), cache: "global", confidence: "verified", evidence: ev },
      { id: "agents", label: "AGENTS.md", kind: "project_instructions", channel: "system", purpose: "p", when: [{ toggle: "agents_md", is: true }], tokens: tok(200), cache: "session", cacheBreakpoint: markers ? "system-end" : false, confidence: "verified", evidence: ev },
      { id: "env", label: "Env", kind: "environment", channel: "system", purpose: "p", tokens: tok(50), cache: "session", cacheBreakpoint: markers ? "system-end" : false, confidence: "verified", evidence: ev },
    ],
  });

  it("is null when the request matches the default session", () => {
    expect(cacheReuse(req(true), { agents_md: true })).toBeNull();
  });

  it("with explicit markers, reuses only up to the default session's last marker before the change", () => {
    const r = cacheReuse(req(true), { agents_md: false })!;
    expect([r.divergesAt?.id, r.matched, r.reusable, r.explicitMarkers]).toEqual(["env", 600, 100, true]);
  });

  it("with implicit prefix caching, reuses the whole matching prefix", () => {
    const r = cacheReuse(req(false), { agents_md: false })!;
    expect([r.matched, r.reusable, r.explicitMarkers]).toEqual([600, 600, false]);
  });

  it("reuses nothing when a cache-domain toggle such as the model changes", () => {
    const a = req(true);
    a.toggles.push({ id: "model", label: "Model", description: "d", options: ["big", "small"], default: "big", cacheDomain: true });
    const r = cacheReuse(a, { agents_md: true, model: "small" })!;
    expect([r.reusable, r.limitedBy, r.domainChanges]).toEqual([0, "cache-domain", ["model"]]);
  });

  it("ignores a marker whose prefix is shorter than the cache minimum", () => {
    const a = { ...req(true), cacheMinimum: { tokens: 512, evidence: ev } };
    const r = cacheReuse(a, { agents_md: false })!;
    expect([r.matched, r.reusable, r.limitedBy]).toEqual([600, 0, "minimum"]);
  });

  it("blames a missing marker, not the minimum, when no marker precedes the change", () => {
    for (const cacheMinimum of [undefined, { tokens: 512, evidence: ev }]) {
      const a = { ...req(true), cacheMinimum };
      a.request[0] = { ...a.request[0]!, cacheBreakpoint: false };
      const r = cacheReuse(a, { agents_md: false })!;
      expect([r.matched, r.reusable, r.limitedBy], String(cacheMinimum?.tokens)).toEqual([600, 0, "no-marker"]);
    }
  });
});

describe("cachedPrefix", () => {
  const tok = (value: number) => ({ value, basis: "measured" });
  const req = (markers: boolean, tail = false) => Assembly.parse({
    harness: "prime-agent",
    basis: "source",
    summary: "fixture",
    toggles: [{ id: "agents_md", label: "AGENTS.md", description: "d", default: true }],
    request: [
      { id: "tools", label: "Tools", kind: "tool_schemas", channel: "tools", purpose: "p", tokens: tok(100), cache: "global", cacheBreakpoint: markers, confidence: "verified", evidence: ev },
      { id: "core", label: "Core", kind: "identity", channel: "system", purpose: "p", tokens: tok(500), cache: "global", cacheBreakpoint: markers && !tail, confidence: "verified", evidence: ev },
      { id: "agents", label: "AGENTS.md", kind: "project_instructions", channel: "system", purpose: "p", when: [{ toggle: "agents_md", is: true }], tokens: tok(200), cache: "session", confidence: "verified", evidence: ev },
    ],
  });

  it("with explicit markers, stops at the last marker", () => {
    expect(cachedPrefix(req(true), { agents_md: true })).toEqual({ tokens: 600, total: 800, explicitMarkers: true });
  });

  it("with implicit prefix caching, covers the whole request", () => {
    expect(cachedPrefix(req(false), { agents_md: true })).toEqual({ tokens: 800, total: 800, explicitMarkers: false });
  });

  it("follows the request as conditions change it", () => {
    expect(cachedPrefix(req(false), { agents_md: false })).toEqual({ tokens: 600, total: 600, explicitMarkers: false });
  });

  it("ignores a marker, or a whole request, below the cache minimum", () => {
    const min = { tokens: 512, evidence: ev };
    expect(cachedPrefix({ ...req(true, true), cacheMinimum: min }, { agents_md: true })!.tokens).toBe(0);
    expect(cachedPrefix({ ...req(true), cacheMinimum: min }, { agents_md: true })!.tokens).toBe(600);
    expect(cachedPrefix({ ...req(false), cacheMinimum: { tokens: 1024, evidence: ev } }, { agents_md: true })!.tokens).toBe(0);
  });

  it("is null for an unordered anatomy", () => {
    expect(cachedPrefix({ ...req(false), ordered: false }, { agents_md: true })).toBeNull();
  });

  it("never exceeds the request, for every anatomy in the data", () => {
    let partial = 0;
    for (const { assembly: a } of loadAssemblies()) {
      const p = cachedPrefix(a, defaultState(a));
      if (!p) continue;
      expect(p.tokens, a.harness).toBeLessThanOrEqual(p.total);
      if (p.tokens < p.total) partial++;
    }
    expect(partial).toBeGreaterThan(0);
  });
});

describe("assemblyProblems", () => {
  it("is clean for a well-formed assembly", () => {
    expect(assemblyProblems(fixture)).toEqual([]);
  });

  it("catches clauses on undeclared toggles and impossible values", () => {
    const broken = structuredClone(fixture);
    broken.request[1]!.when = [{ toggle: "nope", is: true }];
    broken.request[2]!.variants[0]!.when = [{ toggle: "surface", is: ["web"] }];
    expect(assemblyProblems(broken)).toEqual([
      'request.plan-text: unknown toggle "nope"',
      'request.guide.variants[0]: toggle "surface" cannot be "web"',
    ]);
  });
});

describe("assembly files", () => {
  const files = loadAssemblies();

  it("are named after a known harness, one per harness", () => {
    for (const { file, assembly } of files) {
      expect(file).toBe(`${assembly.harness}.json`);
      expect(HARNESS_IDS).toContain(assembly.harness);
    }
  });

  it("have no structural problems", () => {
    for (const { assembly } of files) expect(assemblyProblems(assembly), assembly.harness).toEqual([]);
  });

  it("record capture details when the anatomy comes from captures", () => {
    for (const { assembly } of files) {
      if (assembly.basis.includes("capture")) expect(assembly.capture, assembly.harness).toBeDefined();
    }
  });

  it("quote closed-source harnesses only in short, cited excerpts", () => {
    const closed = new Set(loadDataset().harnesses.filter((h) => h.source.kind === "closed-source").map((h) => h.id));
    expect(closed.size).toBeGreaterThan(0);
    for (const { assembly } of files) if (closed.has(assembly.harness)) expect(quoteProblems(assembly), assembly.harness).toEqual([]);
  });
});

describe("quoteProblems", () => {
  const block = fixture.request[0]!;
  const withQuotes = (quotes: Array<[string, typeof block.evidence]>) =>
    ({ ...fixture, request: quotes.map(([excerpt, evidence], i) => ({ ...block, id: `b${i}`, excerpt, evidence })) });

  it("accepts a short quote cited to a capture or a public document", () => {
    expect(quoteProblems(withQuotes([["short", [{ capture: "default" }]], ["also", [{ url: "https://example.com/" }]]]))).toEqual([]);
  });

  it("rejects a quote longer than the per-quote limit", () => {
    expect(quoteProblems(withQuotes([["x".repeat(201), ev]]))).toEqual(["b0: quote is 201 characters; the limit is 200"]);
  });

  it("rejects quotes that together exceed the per-harness total", () => {
    const quotes = Array.from({ length: 8 }, () => ["y".repeat(200), ev] as [string, typeof ev]);
    expect(quoteProblems(withQuotes(quotes))).toEqual(["quotes total 1600 characters; the limit is 1500"]);
  });

  it("rejects a quote whose block cites neither a capture nor a url", () => {
    expect(quoteProblems(withQuotes([["short", [{ path: "src/a.ts" }]]]))).toEqual(["b0: quote must cite a capture or a public url"]);
  });

  it("counts variant and turn quotes too", () => {
    const a = { ...fixture, request: [{ ...block, variants: [{ when: [{ toggle: "plan", is: true }], label: "v", excerpt: "z".repeat(201) }] }] };
    expect(quoteProblems(a as typeof fixture)).toEqual(["core/v: quote is 201 characters; the limit is 200"]);
  });
});

describe("documented anatomies", () => {
  const url = [{ url: "https://example.com/docs" }];
  const doc = (over: Record<string, unknown> = {}, block: Record<string, unknown> = {}) =>
    Assembly.parse({
      harness: "cursor",
      basis: "documented",
      ordered: false,
      summary: "fixture",
      toggles: [{ id: "mcp", label: "MCP", description: "d", default: false, generic: "mcp_servers" }],
      request: [
        { id: "system", label: "System", kind: "identity", channel: "unknown", cache: "unknown", purpose: "p", confidence: "reported", evidence: url, ...block },
        { id: "mcp", label: "MCP", kind: "mcp", channel: "unknown", cache: "unknown", purpose: "p", when: [{ toggle: "mcp", is: true }], confidence: "reported", evidence: url },
      ],
      turn: [{ id: "steer", label: "Steer", kind: "reminder", channel: "unknown", trigger: "t", purpose: "p", confidence: "reported", evidence: url }],
      compaction: [{ target: "Older turns", fate: "summarized", detail: "d", confidence: "reported", evidence: url }],
      ...over,
    });

  it("accepts unknown channels and tiers, cited to public urls, in no particular order", () => {
    expect(assemblyProblems(doc())).toEqual([]);
  });

  it("keeps unknown channels and tiers out of anatomies read from source or captured", () => {
    const a = doc({ basis: "source", ordered: true }, { evidence: [{ path: "src/a.ts" }] });
    expect(assemblyProblems(a)).toEqual(expect.arrayContaining([
      'request.system: channel "unknown" is only for a documented anatomy',
      'request.system: cache "unknown" is only for a documented anatomy',
    ]));
  });

  it("cites only public urls and claims nothing verified", () => {
    const a = doc({}, { evidence: [{ capture: "default" }], confidence: "verified" });
    expect(assemblyProblems(a)).toEqual(["request.system: a documented anatomy cites public urls only", "request.system: a documented anatomy cannot be verified"]);
  });

  it("holds idle actions to the same citation rules, one entry per action", () => {
    const idle = { action: "keep-warm", on: true, trigger: "t", detail: "d", confidence: "verified", evidence: [{ path: "src/a.ts" }] };
    expect(assemblyProblems(doc({ idle: [idle] }))).toEqual(["idle keep-warm: a documented anatomy cites public urls only", "idle keep-warm: a documented anatomy cannot be verified"]);
    const ok = { ...idle, confidence: "reported", evidence: [{ url: "https://example.com/docs" }] };
    expect(assemblyProblems(doc({ idle: [ok, { ...ok, on: false }] }))).toEqual(["idle: two entries for keep-warm"]);
  });

  it("places no cache markers when the order is not known", () => {
    expect(assemblyProblems(doc({}, { cacheBreakpoint: true }))).toEqual(["request.system: no cache markers in an unordered anatomy"]);
  });

  it("allows an unordered anatomy only when it is documented", () => {
    const a = doc({ basis: "source" }, { channel: "system", cache: "global", evidence: [{ path: "src/a.ts" }] });
    expect(assemblyProblems(a)).toEqual(expect.arrayContaining(["only a documented anatomy may be unordered"]));
  });

  it("estimates no cache reuse for an unordered anatomy", () => {
    expect(cacheReuse(doc(), { mcp: true })).toBeNull();
  });
});

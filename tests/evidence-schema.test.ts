import { describe, expect, it } from "vitest";
import { Ancestor, AssemblyBlock, DimensionValue, LineageEdge, Milestone, Theme } from "../src/data/schema.ts";

const across = { harness: "codex", path: "src/a.ts" };

const theme = (evidence: unknown[], counter: unknown[] = []) => ({
  id: "t",
  title: "T",
  claim: "c",
  why: "w",
  instances: [
    { harness: "pi", how: "h", evidence },
    { harness: "codex", how: "h", evidence: [{ path: "src/b.ts" }] },
  ],
  counterexamples: counter.length ? [{ harness: "hermes", how: "h", evidence: counter }] : [],
});

describe("evidence from another harness's repository", () => {
  it("is accepted on a theme instance and keeps the harness it names", () => {
    const parsed = Theme.safeParse(theme([{ harness: "prime-agent", commit: "8b5abc6a5", note: "fork" }]));
    expect(parsed.success).toBe(true);
    expect(parsed.data?.instances[0]?.evidence[0]).toEqual({ harness: "prime-agent", commit: "8b5abc6a5", note: "fork" });
  });

  it("must name a known harness and still point at something", () => {
    expect(Theme.safeParse(theme([{ harness: "nope", path: "src/a.ts" }])).success).toBe(false);
    expect(Theme.safeParse(theme([{ harness: "codex" }])).success).toBe(false);
  });

  it("is rejected everywhere else", () => {
    const cases: Array<[string, { safeParse: (v: unknown) => { success: boolean } }, (e: object) => unknown]> = [
      ["theme counterexample", Theme, (e) => theme([{ path: "src/a.ts" }], [e])],
      ["dimension value", DimensionValue, (e) => ({ category: "c", summary: "s", detail: "d", confidence: "verified", evidence: [e] })],
      ["milestone", Milestone, (e) => ({ date: "2026-01-01", harness: "pi", kind: "feature", title: "t", evidence: [e], confidence: "verified" })],
      ["lineage edge", LineageEdge, (e) => ({ from: "pi", to: "codex", kind: "borrowed-idea", date: null, summary: "s", evidence: [e], confidence: "verified" })],
      ["ancestor", Ancestor, (e) => ({ harness: "qwen-code", project: { name: "p", maker: "m", repository: "https://example.com/p" }, relation: "forked-from", date: "2026-01-01", summary: "s", evidence: [e], confidence: "verified" })],
      ["assembly block", AssemblyBlock, (e) => ({ id: "b", label: "B", kind: "identity", channel: "system", purpose: "p", cache: "global", confidence: "verified", evidence: [e] })],
    ];
    for (const [where, schema, make] of cases) {
      expect(schema.safeParse(make({ path: across.path })).success, `${where} without harness`).toBe(true);
      expect(schema.safeParse(make(across)).success, `${where} with harness`).toBe(false);
    }
  });
});

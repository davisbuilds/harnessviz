import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { DATA_DIR, loadDataset, loadHarnesses, parseJson } from "../src/data/load.ts";
import { DIMENSION_IDS, HARNESS_IDS, Harness } from "../src/data/schema.ts";

const dataset = loadDataset();
const REPO_ROOT = join(DATA_DIR, "..");

describe("reading a data file", () => {
  it("rejects a key repeated in one object, which JSON.parse would silently drop", () => {
    expect(() => parseJson('{ "request": [1], "summary": "s", "request": [2] }', "a.json")).toThrow(/a\.json.*request/);
    expect(() => parseJson('{ "a": { "id": 1, "b": { "id": 2 } }, "c": [{ "id": 3 }, { "id": 4 }] }', "b.json")).not.toThrow();
  });
});

describe("harness files", () => {
  it("cover every harness id, one file each, named after the id", () => {
    const files = loadHarnesses();
    expect(files.map((f) => f.file).sort()).toEqual(HARNESS_IDS.map((id) => `${id}.json`).sort());
    for (const { file, harness } of files) expect(file).toBe(`${harness.id}.json`);
  });

  it("answer every comparison dimension with one of that dimension's categories", () => {
    const categories = new Map(dataset.dimensions.map((d) => [d.id, new Set(d.categories.map((c) => c.id))]));
    expect([...categories.keys()]).toEqual([...DIMENSION_IDS]);
    for (const h of dataset.harnesses) {
      for (const dim of DIMENSION_IDS) {
        const value = h.dimensions[dim];
        expect(value, `${h.id} is missing ${dim}`).toBeDefined();
        expect(categories.get(dim)?.has(value!.category), `${h.id}.${dim} uses unknown category "${value!.category}"`).toBe(true);
      }
    }
  });

  it("map every loop step onto a known generic stage", () => {
    const stages = new Set(dataset.loopStages.map((s) => s.id));
    for (const h of dataset.harnesses) {
      for (const step of h.loop.steps) {
        expect(stages.has(step.stage), `${h.id} step ${step.id} uses unknown stage "${step.stage}"`).toBe(true);
      }
    }
  });

  it("draw component edges only between components that exist", () => {
    for (const h of dataset.harnesses) {
      const ids = new Set(h.processModel.components.map((c) => c.id));
      expect(ids.size, `${h.id} has duplicate component ids`).toBe(h.processModel.components.length);
      for (const c of h.processModel.components) {
        for (const edge of c.talksTo) {
          expect(ids.has(edge.to), `${h.id}: ${c.id} → unknown component "${edge.to}"`).toBe(true);
        }
      }
    }
  });

  it("come from a public repository, or from public documents and captures, and nothing else", () => {
    const raw = JSON.parse(readFileSync(new URL("../data/harnesses/codex.json", import.meta.url), "utf8"));
    expect(Harness.safeParse(raw).success).toBe(true);
    for (const kind of ["snapshot", "archive", "binary"]) {
      expect(Harness.safeParse({ ...raw, source: { ...raw.source, kind } }).success, kind).toBe(false);
    }
    expect(new Set(dataset.harnesses.map((h) => h.source.kind))).toEqual(new Set(["git", "closed-source"]));
  });
});

describe("cross-harness files", () => {
  it("keep the timeline in date order", () => {
    const dates = dataset.timeline.map((m) => m.date);
    expect(dates).toEqual([...dates].sort());
  });

  it("never draw a lineage edge from a harness to itself", () => {
    for (const e of dataset.lineage) expect(e.from, `${e.kind} edge`).not.toBe(e.to);
  });

  it("keep outside ancestors outside: never one of the studied harnesses", () => {
    const studied = new Set(dataset.harnesses.map((h) => h.name.toLowerCase()));
    for (const a of dataset.ancestors) expect(studied.has(a.project.name.toLowerCase()), a.project.name).toBe(false);
  });

  it("give every harness at least one origin milestone", () => {
    for (const id of HARNESS_IDS) {
      expect(dataset.timeline.some((m) => m.harness === id && m.kind === "origin"), id).toBe(true);
    }
  });
});

describe("decisions", () => {
  it("cover every comparison dimension exactly once", () => {
    const dims = dataset.decisions.flatMap((d) => d.dimensions);
    expect([...dims].sort()).toEqual([...DIMENSION_IDS].sort());
  });

  it("name only themes that exist", () => {
    const themes = new Set(dataset.themes.map((t) => t.id));
    for (const d of dataset.decisions) for (const t of d.themes) expect(themes.has(t), `${d.id} names unknown theme ${t}`).toBe(true);
  });
});

describe("gates", () => {
  const of = (id: string) => dataset.harnesses.find((h) => h.id === id)!.dimensions;

  it("have one answer per harness", () => {
    for (const g of dataset.gates) expect(g.answers.map((a) => a.harness).sort(), g.id).toEqual([...HARNESS_IDS].sort());
  });

  it("agree with how each harness is classified on approval and sandbox", () => {
    const approval: Record<string, string[]> = {
      person: ["policy-and-prompt"],
      model: ["llm-reviewer-default"],
      wall: ["policy-and-prompt", "llm-reviewer-default"],
      nobody: ["none", "trust-perimeter", "policy-and-prompt", "relayed"],
      delegate: ["relayed"],
    };
    const sandbox: Record<string, string[]> = { on: ["os-native"], off: ["os-native", "container-backends", "delegated"], none: ["none"], delegated: ["delegated"] };
    for (const g of dataset.gates) {
      for (const a of g.answers) {
        expect(approval[a.decidedBy], `${a.harness} ${g.id} approval`).toContain(of(a.harness).approval!.category);
        expect(sandbox[a.wall], `${a.harness} ${g.id} sandbox`).toContain(of(a.harness).sandbox!.category);
        if (a.decidedBy === "wall") expect(a.wall, a.harness).toBe("on");
      }
    }
  });
});

describe("links between mechanism and decisions", () => {
  const comps = (h: (typeof dataset.harnesses)[number]) => new Set(h.processModel.components.map((c) => c.id));

  it("point only at components that exist in the same harness", () => {
    for (const h of dataset.harnesses) {
      const ids = comps(h);
      for (const [dim, v] of Object.entries(h.dimensions)) for (const c of v.livesIn?.components ?? []) expect(ids.has(c), `${h.id}.${dim}.livesIn names unknown component ${c}`).toBe(true);
      for (const s of h.loop.steps) for (const c of s.runsIn ?? []) expect(ids.has(c), `${h.id} loop ${s.id} runsIn unknown component ${c}`).toBe(true);
    }
  });

  it("are verified in source only when a cited path sits inside a named component", () => {
    const inside = (p: string, dir: string) => {
      const d = dir.replace(/\/$/, "");
      return p === d || p.startsWith(`${d}/`);
    };
    const stray = dataset.harnesses
      .filter((h) => h.source.kind === "git")
      .flatMap((h) => {
        const pathOf = new Map(h.processModel.components.map((c) => [c.id, c.path]));
        return Object.entries(h.dimensions)
          .filter(([, v]) => v.livesIn?.confidence === "verified")
          .filter(([, v]) => !v.livesIn!.evidence.some((e) => e.path && v.livesIn!.components.some((c) => pathOf.get(c) && inside(e.path!, pathOf.get(c)!))))
          .map(([dim]) => `${h.id}.${dim}`);
      });
    expect(stray).toEqual([]);
  });

  it("say where every decision lives in every harness", () => {
    const missing = dataset.harnesses.flatMap((h) => DIMENSION_IDS.filter((d) => !h.dimensions[d]?.livesIn).map((d) => `${h.id}.${d}`));
    expect(missing).toEqual([]);
  });

  it("count the tools declared by every open-source harness that defines its own", () => {
    const own = dataset.harnesses.filter((h) => h.source.kind === "git" && h.dimensions.tool_interface!.category !== "delegated");
    expect(own.length).toBeGreaterThan(0);
    const bad = own.filter((h) => {
      const n = h.dimensions.tool_interface!.numbers?.declaredTools;
      return !(Number.isInteger(n) && n! >= 1);
    });
    expect(bad.map((h) => h.id)).toEqual([]);
  });

  it("say which components run every loop step, with a confidence", () => {
    const missing = dataset.harnesses.flatMap((h) => h.loop.steps.filter((s) => !s.runsIn || !s.confidence).map((s) => `${h.id}.${s.id}`));
    expect(missing).toEqual([]);
  });

  it("tie every design bet to the dimensions it argues for, with a confidence", () => {
    const missing = dataset.harnesses.flatMap((h) => h.bets.filter((b) => !b.dimensions || !b.confidence).map((b) => `${h.id}: ${b.title}`));
    expect(missing).toEqual([]);
  });

  it("grade every theme instance and cite every counterexample", () => {
    const missing = dataset.themes.flatMap((t) => [
      ...t.instances.filter((i) => !i.confidence).map((i) => `${t.id} instance ${i.harness}`),
      ...t.counterexamples.filter((c) => !c.confidence || !c.evidence.length).map((c) => `${t.id} counterexample ${c.harness}`),
    ]);
    expect(missing).toEqual([]);
  });
});

describe("publication hygiene", () => {
  // Structural checks only: published material must not depend on, or leak,
  // the machine it was researched on.
  const PATTERNS: Array<[string, RegExp]> = [
    ["absolute home path", /\/(Users|home)\/[A-Za-z0-9._-]+/],
    ["home-relative workspace path", /~\/Dev\b/],
    ["email address", /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/],
  ];
  const ALLOWED_EMAILS = new Set(["noreply@anthropic.com"]);
  const ALLOWED_EMAIL_DOMAINS = /@example\.(invalid|com)$/;

  function walk(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : [path];
    });
  }

  const published = ["data", "research", "docs", "prototypes", "scripts", "src", "README.md", "AGENTS.md"]
    .map((p) => join(REPO_ROOT, p))
    .flatMap((p) => (statSync(p, { throwIfNoEntry: false })?.isDirectory() ? walk(p) : statSync(p, { throwIfNoEntry: false }) ? [p] : []))
    .filter((p) => /\.(md|json|html|ts|css|js|sh)$/.test(p));

  it("finds files to scan", () => {
    expect(published.length).toBeGreaterThan(5);
  });

  for (const [label, pattern] of PATTERNS) {
    it(`contains no ${label}`, () => {
      const hits: string[] = [];
      for (const file of published) {
        readFileSync(file, "utf8")
          .split("\n")
          .forEach((line, i) => {
            for (const [match] of line.matchAll(new RegExp(pattern, "g"))) {
              if (!ALLOWED_EMAILS.has(match) && !ALLOWED_EMAIL_DOMAINS.test(match)) hits.push(`${relative(REPO_ROOT, file)}:${i + 1}: ${match}`);
            }
          });
      }
      expect(hits).toEqual([]);
    });
  }
});

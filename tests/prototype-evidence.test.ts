import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DATA_DIR, loadDataset } from "../src/data/load.ts";
import type { HarnessId, ThemeEvidence } from "../src/data/schema.ts";

const PROTOTYPES = join(DATA_DIR, "..", "prototypes");
const data = loadDataset();

type Linked = (typeof data.harnesses)[number] & { links: { blob: string; tree: string; commit: string } | null };
const H: Record<string, Linked> = Object.fromEntries(
  data.harnesses.map((h) => {
    const repo = h.source.repository;
    const links = repo ? { blob: `${repo}/blob/${h.source.ref}/`, tree: `${repo}/tree/${h.source.ref}/`, commit: `${repo}/commit/` } : null;
    return [h.id, { ...h, links }];
  }),
);
const byHarness = Object.fromEntries(data.assemblies.map((a) => [a.harness, a]));
const esc = (s: unknown) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const sandbox: Record<string, unknown> = { HS: H, BY: byHarness, esc };

function extract(html: string, name: string): string {
  const start = html.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`function ${name} not found`);
  let i = html.indexOf("{", html.indexOf(")", start));
  let depth = 0;
  for (; i < html.length; i++) {
    if (html[i] === "{") depth++;
    else if (html[i] === "}" && --depth === 0) return html.slice(start, i + 1);
  }
  throw new Error(`function ${name} is not closed`);
}

type Render = (fns: Record<string, (...args: any[]) => string>, hid: HarnessId, list: ThemeEvidence[]) => string;
const RENDERERS: Array<{ file: string; fns: string[]; render: Render }> = [
  { file: "film/model.js", fns: ["evidence"], render: (f, hid, list) => f.evidence!(hid, list) },
];

function load(file: string, fns: string[]) {
  const html = readFileSync(join(PROTOTYPES, file), "utf8");
  const body = `${fns.map((n) => extract(html, n)).join("\n")}\nreturn { ${fns.join(", ")} };`;
  return new Function(...Object.keys(sandbox), body)(...Object.values(sandbox)) as Record<string, (...args: any[]) => string>;
}

const crossed = data.themes.flatMap((t) => t.instances).filter((i) => i.evidence.some((e) => e.harness && e.harness !== i.harness));

describe("prototype evidence renderers", () => {
  it("have theme evidence that names another harness to render", () => {
    expect(crossed.length).toBeGreaterThan(0);
  });

  it("cover every page that links evidence into a repository", () => {
    const covered = new Set(RENDERERS.map((r) => r.file));
    const scripts = readdirSync(PROTOTYPES, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .flatMap((d) => readdirSync(join(PROTOTYPES, d.name)).filter((f) => f.endsWith(".js")).map((f) => `${d.name}/${f}`));
    for (const file of [...readdirSync(PROTOTYPES).filter((f) => f.endsWith(".html")), ...scripts]) {
      const html = readFileSync(join(PROTOTYPES, file), "utf8");
      if (/\.links\b/.test(html) && /\bevidence\b/.test(html)) expect(covered, file).toContain(file);
    }
  });

  for (const r of RENDERERS) {
    it(`${r.file} ${r.fns[0]} resolves each pointer in the repository it names`, () => {
      const fns = load(r.file, r.fns);
      for (const inst of crossed) {
        const html = r.render(fns, inst.harness, inst.evidence);
        for (const e of inst.evidence) {
          const owner = e.harness ?? inst.harness;
          const L = H[owner]!.links;
          const own = H[inst.harness]!.links;
          if (L && e.commit) expect(html, `${inst.harness} ${e.commit}`).toContain(`href="${L.commit + e.commit}"`);
          if (L && e.path) expect(html, `${inst.harness} ${e.path}`).toContain(`href="${L.blob + e.path}"`);
          if (owner !== inst.harness) {
            expect(html, `${inst.harness} names ${owner}`).toContain(esc(H[owner]!.name));
            if (own && e.commit) expect(html).not.toContain(`href="${own.commit + e.commit}"`);
            if (own && e.path) expect(html).not.toContain(`href="${own.blob + e.path}"`);
          }
        }
      }
    });
  }
});

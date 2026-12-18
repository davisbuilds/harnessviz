import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { DATA_DIR } from "../src/data/load.ts";

const PAGE = join(DATA_DIR, "..", "prototypes");
const html = readFileSync(join(PAGE, "film.html"), "utf8");
const loaded = [...html.matchAll(/<(?:link|script|img|source|iframe)\b[^>]*?\b(?:href|src)="([^"]+)"/g)].map((m) => m[1]!);
const cssUrls = [...html.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((m) => m[1]!);
const faces = [...html.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => ({
  family: /font-family:\s*["']([^"']+)["']/.exec(m[1]!)?.[1] ?? "",
  style: /font-style:\s*(\w+)/.exec(m[1]!)?.[1] ?? "normal",
  file: /url\(\s*["']?([^"')]+)/.exec(m[1]!)?.[1] ?? "",
}));

describe("the film page", () => {
  it("loads nothing from another site", () => {
    expect(loaded.filter((u) => u.endsWith(".js")).length).toBeGreaterThan(5);
    expect([...loaded, ...cssUrls].filter((u) => /^(?:[a-z]+:)?\/\//i.test(u))).toEqual([]);
    expect(html).not.toMatch(/@import/);
  });

  it("ships every typeface its font stacks ask for first", () => {
    const core = readFileSync(join(PAGE, "film", "core.js"), "utf8");
    const stacks = [...html.matchAll(/--(?:mono|serif):\s*"([^"]+)"/g), ...core.matchAll(/(?:mono|serif):\s*'"([^"]+)"/g)].map((m) => m[1]!);
    expect(new Set(stacks).size).toBe(2);
    for (const family of stacks) expect(faces.map((f) => f.family), family).toContain(family);
    const italics = /italic:\s*true/.test(readFileSync(join(PAGE, "film", "scene-gate.js"), "utf8"));
    expect(italics).toBe(true);
    expect(faces.filter((f) => f.style === "italic").map((f) => f.family)).toContain("Newsreader");
  });

  it("keeps each font file beside its license", () => {
    expect(faces.length).toBeGreaterThan(2);
    for (const f of faces) {
      const file = join(PAGE, f.file);
      expect(existsSync(file), f.file).toBe(true);
      expect(readFileSync(file).subarray(0, 4).toString("latin1"), f.file).toBe("wOF2");
      const license = join(dirname(file), `OFL-${f.family.replace(/\s+/g, "")}.txt`);
      expect(existsSync(license), license).toBe(true);
      const text = readFileSync(license, "utf8");
      expect(text, f.family).toContain("SIL Open Font License");
      expect(text, f.family).toContain(`The ${f.family} Project Authors`);
    }
  });

  it("describes itself to a link preview", () => {
    const meta = (key: string) => new RegExp(`<meta (?:property|name)="${key}" content="([^"]+)"`).exec(html)?.[1];
    const title = /<title>([^<]+)<\/title>/.exec(html)![1];
    expect(meta("og:title")).toBe(title);
    expect(meta("og:description")).toBe(meta("description"));
    expect(meta("twitter:card")).toBe("summary_large_image");
    const image = join(PAGE, "film", "share.png");
    expect(existsSync(image)).toBe(true);
    const png = readFileSync(image);
    expect(png.subarray(1, 4).toString("latin1")).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });
});

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { DATA_DIR } from "../src/data/load.ts";

const PAGE = join(DATA_DIR, "..", "prototypes");
const html = readFileSync(join(PAGE, "film.html"), "utf8");
const ADDRESS = "https://davisbuilds.net/harnessviz/";
const tags = [...html.matchAll(/<(?:link|script|img|source|iframe)\b[^>]*>/g)].map((m) => m[0]);
const loaded = tags.filter((t) => !/\brel="canonical"/.test(t)).flatMap((t) => /\b(?:href|src)="([^"]+)"/.exec(t)?.[1] ?? []);
const meta = (key: string) => new RegExp(`<meta (?:property|name)="${key}" content="([^"]+)"`).exec(html)?.[1];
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

  it("names its public address, and a share picture a preview can fetch from there", () => {
    expect(/<link rel="canonical" href="([^"]+)">/.exec(html)?.[1]).toBe(ADDRESS);
    expect(meta("og:url")).toBe(ADDRESS);
    const image = meta("og:image")!;
    expect(meta("twitter:image")).toBe(image);
    expect(image.startsWith(ADDRESS)).toBe(true);
    const file = join(PAGE, image.slice(ADDRESS.length));
    expect(existsSync(file), file).toBe(true);
    const png = readFileSync(file);
    expect(meta("og:image:type")).toBe("image/png");
    expect([Number(meta("og:image:width")), Number(meta("og:image:height"))]).toEqual([png.readUInt32BE(16), png.readUInt32BE(20)]);
    expect(meta("og:image:alt")?.length).toBeGreaterThan(20);
    expect(meta("twitter:image:alt")).toBe(meta("og:image:alt"));
  });

  it("links home to the site that serves it", () => {
    const home = /<a\b[^>]*\bid="home"[^>]*>/.exec(html)?.[0];
    expect(home).toBeDefined();
    expect(/\bhref="([^"]+)"/.exec(home!)?.[1]).toBe(new URL("/", ADDRESS).href);
    expect(home).not.toMatch(/target=|tabindex="-1"/);
    const header = /<header class="top">[\s\S]*?<\/header>/.exec(html)?.[0] ?? "";
    expect(header).toContain('id="home"');
  });
});

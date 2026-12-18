import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { filmServer } from "../scripts/serve-film.ts";

const server = filmServer();
let base = "";

beforeAll(async () => {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => {
  server.close();
});

describe("the film server", () => {
  it("serves the page and every script it loads, never cached", async () => {
    const page = await fetch(`${base}/`);
    const html = await page.text();
    const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]!);
    expect(scripts).toContain("data.js");
    for (const path of ["film.html", ...scripts]) {
      const res = await fetch(`${base}/${path}`);
      expect(res.status, path).toBe(200);
      expect(res.headers.get("cache-control"), path).toBe("no-store");
    }
  });

  it("serves the page's fonts and share image as what they are", async () => {
    const html = await (await fetch(`${base}/`)).text();
    const fonts = [...html.matchAll(/url\(\s*["']?([^"')]+\.woff2)/g)].map((m) => m[1]!);
    expect(fonts.length).toBeGreaterThan(2);
    for (const path of fonts) {
      const res = await fetch(`${base}/${path}`);
      expect(res.status, path).toBe(200);
      expect(res.headers.get("content-type"), path).toBe("font/woff2");
    }
    const image = await fetch(`${base}/film/share.png`);
    expect(image.headers.get("content-type")).toBe("image/png");
  });

  it("builds the data bundle from the current data", async () => {
    const script = await (await fetch(`${base}/data.js`)).text();
    const window: Record<string, unknown> = {};
    new Function("window", script)(window);
    expect(Object.keys(window).sort()).toEqual(["HARNESS_DATA", "HARNESS_LOGIC"]);
  });

  it("serves nothing outside the prototypes folder", async () => {
    for (const path of ["/..%2fpackage.json", "/%2e%2e%2fsrc/data/load.ts", "/..%2fprototypes-other/film.html", "/nope.js"]) {
      expect((await fetch(`${base}${path}`)).status, path).toBe(404);
    }
  });
});

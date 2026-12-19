import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { frames, openFilm, record, still, type Shot } from "../../scripts/film-clip.ts";

const SHOT: Shot = { harness: "claude-code", theme: "dark", ui: "mark", width: 960, height: 540, scale: 1 };
const hash = (png: Buffer) => createHash("sha256").update(png).digest("hex");

describe("the film in a browser", () => {
  it("asks for nothing outside its own address while it loads and plays", async () => {
    const film = await openFilm({ ...SHOT, ui: "full" });
    try {
      let drawn = 0;
      for await (const _ of frames(film.page, { from: 0, to: film.film.duration, fps: 0.05, speed: 1, picks: [{ at: 40, harness: "codex" }] })) drawn++;
      expect(drawn).toBeGreaterThan(15);
      expect(film.errors).toEqual([]);
      expect(film.requests.filter((u) => u.endsWith(".js")).length).toBeGreaterThan(5);
      expect(film.requests.filter((u) => u.endsWith(".woff2")).length).toBe(3);
      expect(film.requests.filter((u) => !u.startsWith(`${film.origin}/`) && !u.startsWith("data:"))).toEqual([]);
    } finally {
      await film.close();
    }
  });

  it("draws the same pictures for the same stretch, every time", async () => {
    const take = async () => {
      const film = await openFilm(SHOT);
      try {
        const from = film.film.beats[22]!.end - 0.3, out: string[] = [];
        for await (const png of frames(film.page, { from, to: from + 1, fps: 30, speed: 1, picks: [{ at: 0.4, harness: "codex" }] })) out.push(hash(png));
        return out;
      } finally {
        await film.close();
      }
    };
    const [a, b] = [await take(), await take()];
    expect(a.length).toBe(30);
    expect(new Set(a).size).toBeGreaterThan(20);
    expect(b).toEqual(a);
  });

  it("changes the caption on the film's own clock, a fifth of a second after the beat", async () => {
    const film = await openFilm(SHOT);
    try {
      const fps = 60, from = film.film.beats[23]!.start - 6 / fps, seen: Array<{ beat: number; text: string; opacity: number }> = [];
      for await (const _ of frames(film.page, { from, to: from + 1, fps, speed: 1, picks: [] })) {
        seen.push(await film.page.evaluate(`({ beat: window.Film.state.beat, text: document.getElementById("cap").textContent, opacity: +getComputedStyle(document.getElementById("cap")).opacity })`) as (typeof seen)[number]);
      }
      const turned = seen.findIndex((s) => s.beat === 23), swapped = seen.findIndex((s) => s.text !== seen[0]!.text);
      expect(seen[0]!.beat).toBe(22);
      expect(seen[0]!.opacity).toBe(1);
      expect(turned).toBeGreaterThan(3);
      expect(swapped - turned).toBeGreaterThanOrEqual(11);
      expect(swapped - turned).toBeLessThanOrEqual(13);
      expect(Math.min(...seen.slice(turned, swapped).map((s) => s.opacity))).toBeLessThan(0.4);
      const fades = seen.slice(turned, turned + 6).map((s) => s.opacity);
      expect([...fades].sort((x, y) => y - x)).toEqual(fades);
      expect(new Set(fades).size).toBeGreaterThan(3);
      expect(seen.at(-1)!.opacity).toBe(1);
    } finally {
      await film.close();
    }
  });

  it("takes a still of the moment asked for, the film's last one included", async () => {
    const film = await openFilm(SHOT);
    try {
      const where = () => film.page.evaluate(`({ t: window.Film.state.t, playing: window.Film.state.playing, kick: document.getElementById("kick").textContent, cap: document.getElementById("cap").textContent })`) as Promise<{ t: number; playing: boolean; kick: string; cap: string }>;
      const last = film.film.chapters.at(-1)!, end = await still(film.page, film.film.duration + 5), atEnd = await where();
      expect(atEnd.t).toBe(film.film.duration);
      expect(atEnd.kick).toContain(last.title);
      expect(atEnd.playing).toBe(false);
      const mid = await still(film.page, 100), atMid = await where();
      expect(atMid.t).toBe(100);
      expect(atMid.cap).not.toBe(atEnd.cap);
      expect(hash(mid)).not.toBe(hash(end));
      expect(hash(await still(film.page, 100))).toBe(hash(mid));
    } finally {
      await film.close();
    }
  });

  it("says so plainly when the encoder is not installed", async () => {
    const film = await openFilm(SHOT);
    try {
      const run = { from: 0, to: 1, fps: 5, speed: 1, picks: [] };
      await expect(record(film.page, run, join(tmpdir(), "harnessviz-no-encoder.mp4"), () => {}, "harnessviz-no-such-encoder")).rejects.toThrow(/could not start.*install/);
    } finally {
      await film.close();
    }
  });

  it("keeps the stage on screen whichever parts of the page a clip hides", async () => {
    for (const ui of ["full", "mark", "none"] as const) {
      const film = await openFilm({ ...SHOT, ui });
      try {
        const seen = await film.page.evaluate(`(() => {
          const box = (sel) => { const el = document.querySelector(sel), r = el.getBoundingClientRect(); return getComputedStyle(el).display === "none" || getComputedStyle(el).visibility === "hidden" ? 0 : r.height; };
          return { stage: box("#film"), view: innerHeight, mark: box(".mark"), who: box("#who"), home: box("#home"), bar: box(".bar") };
        })()`) as { stage: number; view: number; mark: number; who: number; home: number; bar: number };
        expect(seen.stage, ui).toBeGreaterThan(seen.view * 0.4);
        expect(seen.mark > 0, ui).toBe(ui !== "none");
        expect(seen.who > 0, ui).toBe(ui === "full");
        expect(seen.home > 0, ui).toBe(ui === "full");
        expect(seen.bar > 0, ui).toBe(ui === "full");
      } finally {
        await film.close();
      }
    }
  });

  it("takes a caption change that was already waiting along when it takes the clock", async () => {
    const film = await openFilm(SHOT);
    try {
      await film.page.reload();
      await film.page.waitForFunction("window.Film && window.Film.advance");
      const cap = () => film.page.evaluate(`({ out: document.getElementById("cap").classList.contains("out"), text: document.getElementById("cap").textContent })`) as Promise<{ out: boolean; text: string }>;
      await film.page.evaluate("window.Film.seek(window.Film.beats[3].settle); window.Film.advance(0)");
      const before = await cap();
      expect(before.out).toBe(true);
      await film.page.waitForTimeout(450);
      expect(await cap()).toEqual(before);
      await film.page.evaluate("window.Film.advance(0.1)");
      expect(await cap()).toEqual(before);
      await film.page.evaluate("window.Film.advance(0.15)");
      const after = await cap();
      expect(after.out).toBe(false);
      expect(after.text).not.toBe(before.text);
    } finally {
      await film.close();
    }
  });

  it("lands a long step on the caption of the beat it reaches", async () => {
    const film = await openFilm(SHOT);
    try {
      const cap = () => film.page.evaluate(`({ out: document.getElementById("cap").classList.contains("out"), text: document.getElementById("cap").textContent, beat: window.Film.state.beat })`) as Promise<{ out: boolean; text: string; beat: number }>;
      await film.page.evaluate(`(() => { const F = window.Film; F.pause(); F.seek(F.beats[23].start - 0.5); F.advance(1); F.play(); })()`);
      const before = await cap();
      expect(before).toMatchObject({ out: false, beat: 22 });
      await film.page.evaluate("window.Film.advance(1)");
      const after = await cap();
      expect(after).toMatchObject({ out: false, beat: 23 });
      expect(after.text).not.toBe(before.text);
    } finally {
      await film.close();
    }
  });

  it("applies every harness switch that has come due, and shows a recording's speed", async () => {
    const film = await openFilm({ ...SHOT, ui: "full" });
    try {
      const seen: Array<{ h: string; rate: string | null }> = [];
      const picks = [{ at: 0.2, harness: "hermes" }, { at: 0.1, harness: "codex" }, { at: 2, harness: "pi" }];
      for await (const _ of frames(film.page, { from: 100, to: 106, fps: 1, speed: 2, picks })) {
        seen.push(await film.page.evaluate(`({ h: window.Film.state.h, rate: document.getElementById("rate").textContent })`) as (typeof seen)[number]);
      }
      expect(seen.map((s) => s.h)).toEqual(["claude-code", "hermes", "pi"]);
      expect(seen.map((s) => s.rate)).toEqual(["2×", "2×", "2×"]);
    } finally {
      await film.close();
    }
  });

  it("stops the encoder when a frame cannot be drawn", async () => {
    const film = await openFilm(SHOT), out = join(tmpdir(), `harnessviz-lost-page-${process.pid}.mp4`);
    try {
      await film.page.close();
      await expect(record(film.page, { from: 0, to: 2, fps: 5, speed: 1, picks: [] }, out)).rejects.toThrow();
      expect(() => execFileSync("pgrep", ["-f", out], { stdio: "pipe" })).toThrow();
    } finally {
      await film.close();
    }
  });

  it("plays at the speed its button shows, and steps speeds from the keyboard", async () => {
    const film = await openFilm({ ...SHOT, ui: "full" });
    try {
      const at = () => film.page.evaluate("window.Film.state.t") as Promise<number>;
      const label = () => film.page.locator("#rate").textContent();
      await film.page.evaluate("window.Film.seek(100); window.Film.play()");
      await film.page.evaluate("window.Film.advance(2)");
      expect(await at()).toBeCloseTo(102, 6);
      await film.page.locator("#rate").click();
      expect(await label()).toBe("1.25×");
      await film.page.evaluate("window.Film.advance(2)");
      expect(await at()).toBeCloseTo(104.5, 6);
      await film.page.keyboard.press(">");
      await film.page.keyboard.press(">");
      await film.page.keyboard.press(">");
      expect(await label()).toBe("2×");
      await film.page.evaluate("window.Film.advance(1)");
      expect(await at()).toBeCloseTo(106.5, 6);
      for (let i = 0; i < 6; i++) await film.page.keyboard.press("<");
      expect(await label()).toBe("0.75×");
      await film.page.keyboard.press("Meta+.");
      expect(await label()).toBe("0.75×");
    } finally {
      await film.close();
    }
  });
});

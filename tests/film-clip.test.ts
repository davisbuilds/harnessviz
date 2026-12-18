import { describe, expect, it } from "vitest";
import { clipWindow, encoderArgs, FORMATS, frameCount, parsePick } from "../scripts/film-clip.ts";
import { loadFilm } from "./film-harness.ts";

const { timeline } = loadFilm();
const film = { duration: timeline.duration, beats: timeline.beats, chapters: timeline.chapters };

describe("choosing what a clip records", () => {
  it("takes a chapter from its first beat's start to its last beat's end", () => {
    expect(film.chapters.length).toBeGreaterThan(5);
    for (const [k, ch] of film.chapters.entries()) {
      const mine = film.beats.filter((b) => b.ch === k), win = clipWindow(film, { chapter: ch.n.toLowerCase() });
      expect(win.from, ch.n).toBe(mine[0]!.start);
      expect(win.to, ch.n).toBe(mine[mine.length - 1]!.end);
      expect(win.label).toBe(`chapter-${ch.n.toLowerCase()}`);
    }
  });

  it("takes beats by the index the page's address uses", () => {
    const win = clipWindow(film, { beats: [3, 5] });
    expect([win.from, win.to]).toEqual([film.beats[3]!.start, film.beats[5]!.end]);
    expect(clipWindow(film, { beats: [4, 4] }).label).toBe("beat-4");
  });

  it("clamps a stretch of time to the film and refuses an empty one", () => {
    expect(clipWindow(film, { from: 10 }).to).toBe(film.duration);
    expect(clipWindow(film, { from: 10, to: film.duration + 50 }).to).toBe(film.duration);
    expect(() => clipWindow(film, { from: 20, to: 20 })).toThrow(/nothing to record/);
    expect(() => clipWindow(film, { from: film.duration + 1 })).toThrow(/nothing to record/);
  });

  it("names the chapters when asked for one the film lacks, and wants exactly one selection", () => {
    expect(() => clipWindow(film, { chapter: "XL" })).toThrow(new RegExp(film.chapters.map((c) => c.n).join(".*")));
    expect(() => clipWindow(film, { beats: [5, 3] })).toThrow(/not in the film/);
    expect(() => clipWindow(film, { beats: [0, film.beats.length] })).toThrow(/not in the film/);
    expect(() => clipWindow(film, {})).toThrow(/choose one/);
    expect(() => clipWindow(film, { chapter: "I", from: 3 })).toThrow(/choose one/);
  });

  it("reads a harness switch as seconds and a harness, and refuses anything else", () => {
    expect(parsePick("6:codex")).toEqual({ at: 6, harness: "codex" });
    expect(parsePick("0.5:prime-agent")).toEqual({ at: 0.5, harness: "prime-agent" });
    for (const bad of ["1..2:codex", "codex", "3:", ":codex", "-1:codex", "1e3:codex"]) expect(() => parsePick(bad), bad).toThrow(/SECONDS:HARNESS/);
  });

  it("counts frames from the clip's length on screen, not the film's", () => {
    expect(frameCount({ from: 10, to: 20, fps: 60, speed: 1 })).toBe(600);
    expect(frameCount({ from: 10, to: 20, fps: 30, speed: 2 })).toBe(150);
    expect(frameCount({ from: 10, to: 10.001, fps: 30, speed: 1 })).toBe(1);
  });

  it("offers formats that come out at the sizes platforms expect", () => {
    const pixels = (f: { width: number; height: number; scale: number }) => [Math.round(f.width * f.scale), Math.round(f.height * f.scale)];
    expect(pixels(FORMATS.landscape!)).toEqual([1920, 1080]);
    expect(pixels(FORMATS.vertical!)).toEqual([1080, 1920]);
    expect(pixels(FORMATS.square!)).toEqual([1080, 1080]);
    expect(pixels(FORMATS.share!)).toEqual([1200, 630]);
  });

  it("encodes to a file any player and platform will take", () => {
    const args = encoderArgs(60, "out.mp4");
    expect(args[args.indexOf("-framerate") + 1]).toBe("60");
    expect(args.join(" ")).toContain("format=yuv420p");
    expect(args[args.indexOf("-colorspace") + 1]).toBe("bt709");
    expect(args[args.indexOf("-movflags") + 1]).toBe("+faststart");
    expect(args.at(-1)).toBe("out.mp4");
  });
});

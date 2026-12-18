import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dataScript, logicScript } from "../scripts/build-prototype-data.ts";
import { DATA_DIR } from "../src/data/load.ts";

const PAGE = join(DATA_DIR, "..", "prototypes");

export type Frame = { h: string; hp: string; hm: number; W: number; H: number; portrait: boolean; fs: number; hover: null; user: Record<string, unknown>; [key: string]: unknown };
export type Beat = {
  ch?: [string, string];
  cap?: (c: unknown) => string;
  src?: (c: unknown) => Array<{ title: string; evidence?: unknown[] }>;
  note?: (c: unknown) => string;
};
export type Scene = { id: string; start: number; end: number; beats: Beat[]; draw: (pen: unknown, clock: unknown, frame: unknown) => void };
export type Model = {
  request: (hid: string, state?: unknown) => { total: number; sized: boolean; segs: unknown[] };
  demo: (hid: string) => { state: Record<string, boolean | string> } | null;
  ORDER: string[];
  reversal: () => { hid: string; to: string; on: { date: string; title: string }; off: { date: string; title: string } } | null;
  toolList: (hid: string) => { sized: boolean; own: boolean; tokens: number; guide: number; count: number | null; added: number | null };
  toolWays: () => Array<{ id: string; members: string[] }>;
  toolReach: () => Array<{ id: string; members: string[] }>;
  toolRanking: () => string[];
  toolBet: (hid: string) => { title: string; dimensions: string[] } | null;
  toolSteps: () => Array<{ harness: string; date: string; title: string }>;
};
export type TimedBeat = { sc: Scene; b: Beat; start: number; go: number; settle: number; end: number; read: number; ch: number };
export type Chapter = { n: string; title: string; start: number; end: number; first: number };
export type Timeline = { beats: TimedBeat[]; chapters: Chapter[]; duration: number; clock: (sc: Scene, t: number) => unknown };
type Core = { Pen: new (canvas: unknown) => Record<string, any>; PALETTES: { dark: unknown } };

export function loadFilm() {
  const window: Record<string, unknown> = {};
  const run = (code: string) => new Function("window", code)(window);
  run(dataScript().script);
  run(logicScript());
  const html = readFileSync(join(PAGE, "film.html"), "utf8");
  const scripts = [...html.matchAll(/<script src="(film\/[^"]+)"/g)].map((m) => m[1]!).filter((f) => f !== "film/player.js");
  for (const f of scripts) run(readFileSync(join(PAGE, f), "utf8"));
  const scenes = window.FilmScenes as Scene[];
  return {
    scenes,
    model: window.FilmModel as Model,
    core: window.FilmCore as Core,
    timeline: (window.FilmTimeline as { build: (s: Scene[]) => Timeline }).build(scenes),
  };
}

export function frame(h: string, user: Record<string, unknown> = {}): Frame {
  return { h, hp: h, hm: 1, W: 1600, H: 900, portrait: false, fs: 1, hover: null, user };
}

export function headlessPen(core: Core) {
  const target: Record<string, unknown> = {};
  const ctx = new Proxy(target, {
    get: (t, key) => {
      if (key in t) return t[key as string];
      if (key === "measureText") return (s: string) => ({ width: s.length * 8 });
      if (key === "createLinearGradient") return () => ({ addColorStop: () => {} });
      return () => {};
    },
    set: (t, key, value) => {
      t[key as string] = value;
      return true;
    },
  });
  const pen = new core.Pen({ getContext: () => ctx });
  pen.hatch = () => "#000";
  return pen;
}

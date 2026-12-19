import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, writeFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { chromium, type Browser, type Page } from "playwright-core";
import { filmServer } from "./serve-film.ts";

export type FilmTimes = {
  duration: number;
  beats: Array<{ start: number; settle: number; end: number; ch: number }>;
  chapters: Array<{ n: string; title: string; start: number; end: number }>;
};
export type Selection = { chapter?: string; beats?: [number, number]; from?: number; to?: number };
export type Shot = { harness: string; theme: "dark" | "light"; width: number; height: number; scale: number; ui: "none" | "mark" | "full" };
export type Run = { from: number; to: number; fps: number; speed: number; picks: Array<{ at: number; harness: string }> };

export const FORMATS: Record<string, { width: number; height: number; scale: number }> = {
  landscape: { width: 1280, height: 720, scale: 1.5 },
  vertical: { width: 450, height: 800, scale: 2.4 },
  square: { width: 720, height: 720, scale: 1.5 },
  share: { width: 1400, height: 735, scale: 1200 / 1400 },
};

const HIDE: Record<Shot["ui"], string> = {
  full: "",
  mark: ".bar, #bigplay, #home { display: none !important; } #who, #theme { visibility: hidden !important; }",
  none: ".bar, #bigplay, .top { display: none !important; } body { grid-template-rows: minmax(300px, 1fr) auto !important; }",
};

export function clipWindow(film: FilmTimes, sel: Selection): { from: number; to: number; label: string } {
  const picked = [sel.chapter != null, sel.beats != null, sel.from != null || sel.to != null].filter(Boolean).length;
  if (picked !== 1) throw new Error("choose one of --chapter, --beats or --from/--to");
  let from: number, to: number, label: string;
  if (sel.chapter != null) {
    const want = sel.chapter.toLowerCase();
    const ch = film.chapters.find((c) => c.n.toLowerCase() === want);
    if (!ch) throw new Error(`no chapter ${sel.chapter}; the film has ${film.chapters.map((c) => `${c.n} (${c.title})`).join(", ")}`);
    [from, to, label] = [ch.start, ch.end, `chapter-${ch.n.toLowerCase()}`];
  } else if (sel.beats) {
    const [a, b] = sel.beats, first = film.beats[a], last = film.beats[b];
    if (!first || !last || b < a) throw new Error(`beats ${a}-${b} are not in the film, which has beats 0-${film.beats.length - 1}`);
    [from, to, label] = [first.start, last.end, a === b ? `beat-${a}` : `beats-${a}-${b}`];
  } else {
    [from, to] = [sel.from ?? 0, Math.min(sel.to ?? film.duration, film.duration)];
    label = `${Math.round(from)}s-${Math.round(to)}s`;
  }
  if (!(from >= 0) || !(to > from)) throw new Error(`nothing to record between ${from} s and ${to} s`);
  return { from, to, label };
}

export function parsePick(text: string): { at: number; harness: string } {
  const m = /^(\d+(?:\.\d+)?):([a-z0-9-]+)$/.exec(text);
  if (!m) throw new Error(`--pick needs SECONDS:HARNESS, not "${text}"`);
  return { at: +m[1]!, harness: m[2]! };
}

export function frameCount(run: Pick<Run, "from" | "to" | "fps" | "speed">) {
  return Math.max(1, Math.round(((run.to - run.from) / run.speed) * run.fps));
}

export function encoderArgs(fps: number, out: string) {
  return [
    "-hide_banner", "-loglevel", "error", "-y",
    "-f", "image2pipe", "-framerate", String(fps), "-c:v", "png", "-i", "-",
    "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv,format=yuv420p",
    "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "17",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
    "-movflags", "+faststart", "-an", out,
  ];
}

export async function openFilm(shot: Shot) {
  const server = filmServer();
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  let browser: Browser | undefined;
  const close = async () => {
    await browser?.close();
    server.close();
  };
  try {
    browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
    const context = await browser.newContext({ viewport: { width: shot.width, height: shot.height }, deviceScaleFactor: shot.scale, colorScheme: shot.theme });
    const page = await context.newPage();
    const errors: string[] = [], requests: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => requests.push(r.url()));
    await page.goto(`${origin}/film.html#b=0&h=${shot.harness}`);
    await page.waitForFunction("window.Film && window.Film.advance");
    if (HIDE[shot.ui]) await page.addStyleTag({ content: HIDE[shot.ui] });
    const { harness, harnesses, ...film } = await page.evaluate(`(async () => {
      await Promise.all([...document.fonts].map((f) => f.load()));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const F = window.Film;
      F.advance(0);
      return {
        harness: F.state.h,
        harnesses: [...document.querySelectorAll("#who [data-h]")].map((el) => el.dataset.h),
        duration: F.DUR,
        beats: F.beats.map((b) => ({ start: b.start, settle: b.settle, end: b.end, ch: b.ch })),
        chapters: F.chapters.map((c) => ({ n: c.n, title: c.title, start: c.start, end: c.end })),
      };
    })()`) as FilmTimes & { harness: string; harnesses: string[] };
    if (harness !== shot.harness) throw new Error(`the film has no harness ${shot.harness}; it has ${harnesses.join(", ")}`);
    return { page, film: film as FilmTimes, harnesses, origin, errors, requests, close };
  } catch (e) {
    await close();
    throw e;
  }
}

const STEP = `(([dt, picks, seekTo, hold]) => {
  const F = window.Film, seen = (window.__filmClip ??= new WeakSet());
  if (seekTo != null) {
    F.pause();
    F.seek(seekTo);
    F.advance(1);
    if (!hold && seekTo < F.DUR - 0.01) F.play();
  }
  for (const h of picks) F.pickHarness(h);
  F.advance(dt);
  for (const a of document.getAnimations()) {
    if (seekTo != null) { a.finish(); continue; }
    if (!seen.has(a)) { seen.add(a); a.pause(); a.currentTime = 0; continue; }
    const end = a.effect.getComputedTiming().endTime, t = Number(a.currentTime) + dt * 1000;
    if (t >= end) a.finish(); else a.currentTime = t;
  }
})`;

export async function* frames(page: Page, run: Run): AsyncGenerator<Buffer> {
  const n = frameCount(run), dt = 1 / run.fps, picks = [...run.picks].sort((a, b) => a.at - b.at);
  await page.evaluate(`window.Film.setRate(${run.speed})`);
  for (let i = 0; i < n; i++) {
    const due: string[] = [];
    while (picks.length && picks[0]!.at <= i * dt + 1e-9) due.push(picks.shift()!.harness);
    await page.evaluate(`${STEP}(${JSON.stringify(i === 0 ? [0, due, run.from, false] : [dt, due, null, false])})`);
    yield await page.screenshot({ type: "png" });
  }
}

export async function still(page: Page, at: number) {
  await page.evaluate(`${STEP}(${JSON.stringify([0, [], at, true])})`);
  return page.screenshot({ type: "png" });
}

export async function record(page: Page, run: Run, out: string, progress: (done: number, total: number) => void = () => {}, encoder = "ffmpeg") {
  const total = frameCount(run), ff = spawn(encoder, encoderArgs(run.fps, out), { stdio: ["pipe", "inherit", "inherit"] });
  let over = false;
  const exited = new Promise<number | null>((done, fail) => {
    ff.on("error", (e) => fail(new Error(`${encoder} could not start (${e.message}); install it to encode clips`)));
    ff.on("close", done);
  });
  const settled = exited.then(() => { over = true; }, () => { over = true; });
  ff.stdin.on("error", () => {});
  let done = 0;
  try {
    for await (const png of frames(page, run)) {
      if (over) break;
      if (!ff.stdin.write(png)) await Promise.race([once(ff.stdin, "drain").catch(() => {}), settled]);
      progress(++done, total);
    }
  } catch (e) {
    ff.kill();
    await settled;
    throw e;
  }
  ff.stdin.end();
  const code = await exited;
  if (code !== 0) throw new Error(`${encoder} exited with ${code} after ${done} of ${total} frames`);
  return { frames: done, seconds: done / run.fps };
}

const USAGE = `Record a clip or a still of the film, drawn frame by frame.

  pnpm film:clip --chapter V
  pnpm film:clip --beats 22-24 --harness codex --format vertical
  pnpm film:clip --from 225 --to 240 --pick 6:codex --ui full
  pnpm film:clip --still 233 --format share --out prototypes/film/share.png

  --chapter <numeral>     a whole chapter
  --beats <a-b>           beats by index, as in the page's #b= address
  --from, --to <seconds>  a stretch of film time
  --still <seconds>       one PNG instead of a clip
  --harness <id>          default claude-code
  --pick <seconds:id>     switch harness that far into the clip; repeatable
  --format <name>         ${Object.keys(FORMATS).join(", ")}; default landscape
  --size <WxH>, --scale   page size in CSS pixels and device pixels per CSS pixel
  --theme dark|light      default dark
  --ui none|mark|full     page chrome to keep; default mark (the title only)
  --fps <n>, --speed <n>  defaults 60 and 1
  --out <file>            default clips/<what>-<harness>-<WxH>.mp4`;

async function main() {
  const { values: v } = parseArgs({
    options: {
      chapter: { type: "string" }, beats: { type: "string" }, from: { type: "string" }, to: { type: "string" }, still: { type: "string" },
      harness: { type: "string", default: "claude-code" }, pick: { type: "string", multiple: true, default: [] },
      format: { type: "string", default: "landscape" }, size: { type: "string" }, scale: { type: "string" },
      theme: { type: "string", default: "dark" }, ui: { type: "string", default: "mark" },
      fps: { type: "string", default: "60" }, speed: { type: "string", default: "1" }, out: { type: "string" }, help: { type: "boolean", default: false },
    },
  });
  if (v.help) return console.log(USAGE);
  const num = (name: string, s: string) => {
    const n = Number(s);
    if (!Number.isFinite(n)) throw new Error(`--${name} needs a number, not "${s}"`);
    return n;
  };
  const format = FORMATS[v.format];
  if (!format) throw new Error(`no format ${v.format}; choose ${Object.keys(FORMATS).join(", ")}`);
  const size = v.size ? /^(\d+)x(\d+)$/.exec(v.size) : null;
  if (v.size && !size) throw new Error(`--size needs WIDTHxHEIGHT, not "${v.size}"`);
  if (v.theme !== "dark" && v.theme !== "light") throw new Error("--theme is dark or light");
  if (v.ui !== "none" && v.ui !== "mark" && v.ui !== "full") throw new Error("--ui is none, mark or full");
  const shot: Shot = {
    harness: v.harness, theme: v.theme, ui: v.ui,
    width: size ? +size[1]! : format.width, height: size ? +size[2]! : format.height, scale: v.scale ? num("scale", v.scale) : size ? 1 : format.scale,
  };
  const pixels = `${Math.round(shot.width * shot.scale)}x${Math.round(shot.height * shot.scale)}`;
  const picks = v.pick.map(parsePick);
  const beats = v.beats ? /^(\d+)(?:-(\d+))?$/.exec(v.beats) : null;
  if (v.beats && !beats) throw new Error(`--beats needs A or A-B, not "${v.beats}"`);

  const { page, film, harnesses, errors, close } = await openFilm(shot);
  try {
    const unknown = picks.find((p) => !harnesses.includes(p.harness));
    if (unknown) throw new Error(`--pick names no harness ${unknown.harness}; the film has ${harnesses.join(", ")}`);
    if (v.still != null) {
      const at = num("still", v.still), out = resolve(v.out ?? `clips/still-${Math.round(at)}s-${shot.harness}-${pixels}.png`);
      await mkdir(dirname(out), { recursive: true });
      await writeFile(out, await still(page, at));
      console.log(`still: ${out}, ${pixels}, at ${at} s`);
    } else {
      const win = clipWindow(film, {
        chapter: v.chapter, beats: beats ? [+beats[1]!, +(beats[2] ?? beats[1]!)] : undefined,
        from: v.from != null ? num("from", v.from) : undefined, to: v.to != null ? num("to", v.to) : undefined,
      });
      const run: Run = { from: win.from, to: win.to, fps: num("fps", v.fps), speed: num("speed", v.speed), picks };
      if (!(run.fps > 0) || !(run.speed > 0)) throw new Error("--fps and --speed must be above zero");
      const out = resolve(v.out ?? `clips/${win.label}-${shot.harness}-${pixels}.mp4`);
      await mkdir(dirname(out), { recursive: true });
      const tty = process.stderr.isTTY;
      const made = await record(page, run, out, (done, total) => {
        if (tty) process.stderr.write(`\r${done}/${total} frames`);
      });
      if (tty) process.stderr.write("\n");
      console.log(`clip: ${out}, ${pixels} at ${run.fps} fps, ${made.seconds.toFixed(1)} s (film ${win.from.toFixed(1)}-${win.to.toFixed(1)} s)`);
    }
    if (errors.length) throw new Error(`the page raised errors while recording: ${errors.join("; ")}`);
  } finally {
    await close();
  }
}

if (import.meta.main) {
  main().catch((e: Error) => {
    console.error(e.message);
    process.exit(1);
  });
}

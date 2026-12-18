/**
 * Check every evidence pointer in data/ against local checkouts of the
 * upstream repositories: paths must exist, a cited symbol must appear in its
 * file, and commits must exist.
 *
 *   HARNESS_CLONES_DIR=/path/to/clones node scripts/verify-evidence.ts
 *
 * The clones directory holds one checkout per harness, named as in CLONE_DIRS.
 * Exit 0 for complete, nonempty verification, 1 for broken citations, and
 * 2 when missing checkouts or a lack of evidence prevent verification.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadDataset } from "../src/data/load.ts";
import type { Evidence, HarnessId } from "../src/data/schema.ts";

const CLONE_DIRS: Record<HarnessId, string> = {
  "claude-code": "claude-code",
  codex: "codex",
  hermes: "hermes-agent",
  openclaw: "openclaw",
  pi: "pi",
  "prime-agent": "prime-agent",
  t3code: "t3code",
  opencode: "opencode",
  "qwen-code": "qwen-code",
  cursor: "cursor",
};

const root = process.env.HARNESS_CLONES_DIR;
if (!root) {
  console.error("Set HARNESS_CLONES_DIR to the directory that holds the harness checkouts.");
  process.exit(2);
}

const data = loadDataset();
const refs = new Map(data.harnesses.map((h) => [h.id, h.source]));
const failures: string[] = [];
const skipped = new Set<HarnessId>();
let checked = 0;

function cloneOf(id: HarnessId): string | null {
  const dir = join(root!, CLONE_DIRS[id]);
  if (!existsSync(dir)) {
    skipped.add(id);
    return null;
  }
  return dir;
}

function hasCommit(dir: string, sha: string): boolean {
  try {
    execFileSync("git", ["-C", dir, "cat-file", "-e", `${sha}^{commit}`], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function objectType(dir: string, spec: string): string | null {
  try {
    return execFileSync("git", ["-C", dir, "cat-file", "-t", spec], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

const blobs = new Map<string, string>();
function blobAt(dir: string, ref: string, path: string): string {
  const key = `${dir}\0${ref}\0${path}`;
  if (!blobs.has(key)) {
    blobs.set(key, execFileSync("git", ["-C", dir, "show", `${ref}:${path}`], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }));
  }
  return blobs.get(key)!;
}

const captureVariants = new Map<string, Set<string> | null>();
function variantsOf(id: HarnessId): Set<string> | null {
  if (!captureVariants.has(id)) {
    const script = join(import.meta.dirname, "capture", `${id}.sh`);
    captureVariants.set(
      id,
      existsSync(script) ? new Set([...readFileSync(script, "utf8").matchAll(/^\s{4}([a-z0-9-]+)\)/gm)].map((m) => m[1]!)) : null,
    );
  }
  return captureVariants.get(id)!;
}

let urls = 0;
function check(id: HarnessId, where: string, ev: Evidence) {
  if (ev.capture) {
    checked++;
    const variants = variantsOf(id);
    if (!variants) failures.push(`${id} ${where}: capture "${ev.capture}" cited but scripts/capture/${id}.sh does not exist`);
    else if (!variants.has(ev.capture)) failures.push(`${id} ${where}: capture variant "${ev.capture}" is not defined in scripts/capture/${id}.sh`);
  }
  if (ev.url) urls++;
  if (!ev.path && !ev.commit) return;
  const source = refs.get(id);
  if (!source) {
    checked++;
    failures.push(`${id} ${where}: no data file for this harness, so its evidence cannot be checked`);
    return;
  }
  if (source.kind === "closed-source") {
    checked++;
    failures.push(`${id} ${where}: a closed-source harness can only cite a url or a capture, not ${ev.path ? `path ${ev.path}` : `commit ${ev.commit}`}`);
    return;
  }
  const dir = cloneOf(id);
  if (!dir) return;
  checked++;
  if (ev.path) {
    const path = ev.path.replace(/\/$/, "");
    const ref = source.ref;
    // WHY: resolve at the recorded ref, not the working tree, so a refreshed
    // clone cannot produce false passes or failures.
    const kind = objectType(dir, `${ref}:${path}`);
    if (!kind) failures.push(`${id} ${where}: path not found at ${ref.slice(0, 10)}: ${ev.path}`);
    else if (ev.symbol && kind === "blob" && !blobAt(dir, ref, path).includes(ev.symbol)) {
      failures.push(`${id} ${where}: symbol "${ev.symbol}" not found in ${ev.path} at ${ref.slice(0, 10)}`);
    }
  }
  if (ev.commit && !hasCommit(dir, ev.commit)) failures.push(`${id} ${where}: commit not found: ${ev.commit}`);
}

for (const h of data.harnesses) {
  // A closed-source harness has no checkout to look for.
  const dir = h.source.kind === "closed-source" ? null : cloneOf(h.id);
  if (dir) {
    const head = execFileSync("git", ["-C", dir, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    if (head !== h.source.ref) console.log(`note: ${h.id} checkout is at ${head.slice(0, 10)}; checking at the recorded ref ${h.source.ref.slice(0, 10)}`);
    if (!objectType(dir, `${h.source.ref}^{commit}`)) failures.push(`${h.id}: recorded ref ${h.source.ref} is not in the checkout`);
  }
  for (const c of h.processModel.components) if (c.path) check(h.id, `component ${c.id}`, { path: c.path });
  for (const s of h.loop.steps) s.evidence.forEach((e) => check(h.id, `loop ${s.id}`, e));
  for (const [dim, v] of Object.entries(h.dimensions)) {
    v.evidence.forEach((e) => check(h.id, `dimension ${dim}`, e));
    v.livesIn?.evidence.forEach((e) => check(h.id, `dimension ${dim} livesIn`, e));
  }
  h.bets.forEach((b, i) => b.evidence.forEach((e) => check(h.id, `bet ${i}`, e)));
  for (const x of h.excerpts) check(h.id, `excerpt "${x.title}"`, { path: x.path });
}
for (const m of data.timeline) m.evidence.forEach((e) => check(m.harness, `timeline ${m.date} "${m.title}"`, e));
// Lineage evidence lives in the repository of the harness the edge starts from.
for (const l of data.lineage) l.evidence.forEach((e) => check(l.from, `lineage ${l.from}→${l.to} ${l.kind}`, e));
for (const a of data.ancestors) a.evidence.forEach((e) => check(a.harness, `ancestor ${a.project.name}`, e));
for (const t of data.themes) {
  for (const i of t.instances) i.evidence.forEach((e) => check(e.harness ?? i.harness, `theme ${t.id}`, e));
  for (const c of t.counterexamples) c.evidence.forEach((e) => check(c.harness, `theme ${t.id} counterexample`, e));
}
for (const g of data.gates) {
  for (const a of g.answers) {
    a.evidence.forEach((e) => check(a.harness, `gate ${g.id}`, e));
    a.why?.evidence.forEach((e) => check(a.harness, `gate ${g.id} why`, e));
  }
}
for (const a of data.assemblies) {
  for (const b of a.request) b.evidence.forEach((e) => check(a.harness, `assembly block ${b.id}`, e));
  for (const t of a.turn) t.evidence.forEach((e) => check(a.harness, `assembly turn ${t.id}`, e));
  for (const f of a.compaction) f.evidence.forEach((e) => check(a.harness, `assembly compaction "${f.target}"`, e));
  for (const i of a.idle) i.evidence.forEach((e) => check(a.harness, `assembly idle ${i.action}`, e));
}

console.log(`Checked ${checked} evidence pointers.`);
if (urls) console.log(`${urls} public URL(s) cited; links are not fetched by this check.`);
if (skipped.size) console.log(`Skipped (no checkout): ${[...skipped].join(", ")}`);
if (failures.length) {
  console.error(`\n${failures.length} problem(s):\n${failures.map((f) => `  ${f}`).join("\n")}`);
  process.exit(1);
}
if (skipped.size) {
  console.error("Verification incomplete. Add the skipped checkouts to HARNESS_CLONES_DIR and rerun.");
  process.exit(2);
}
if (checked === 0) {
  console.error("Verification incomplete. The dataset contains no evidence pointers to check.");
  process.exit(2);
}
console.log("All evidence resolves.");

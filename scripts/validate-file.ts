/**
 * Validate one data file against its schema without needing the rest of the
 * dataset to be complete. Used while drafting a new harness or assembly.
 *
 *   node scripts/validate-file.ts harness data/harnesses/opencode.json
 *   node scripts/validate-file.ts assembly data/assembly/opencode.json
 */
import { readFileSync } from "node:fs";
import { z } from "zod";
import { assemblyProblems } from "../src/data/assembly.ts";
import { parseJson } from "../src/data/load.ts";
import { Assembly, Harness } from "../src/data/schema.ts";

const [kind, path] = process.argv.slice(2);
if (!path || (kind !== "harness" && kind !== "assembly")) {
  console.error("usage: node scripts/validate-file.ts harness|assembly <path>");
  process.exit(2);
}
const raw: unknown = parseJson(readFileSync(path, "utf8"), path);
const result = (kind === "harness" ? Harness : Assembly).safeParse(raw);
if (!result.success) {
  console.error(z.prettifyError(result.error));
  process.exit(1);
}
const problems = kind === "assembly" ? assemblyProblems(result.data as z.infer<typeof Assembly>) : [];
for (const p of problems) console.error(p);
if (problems.length) process.exit(1);
console.log(`${path}: ok`);

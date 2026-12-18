import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { Ancestor, Assembly, Decision, Dimension, GateCase, Harness, LineageEdge, LoopStage, Milestone, Theme } from "./schema.ts";

export const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "data");

function repeatedKeys(text: string): string[] {
  const repeated: string[] = [];
  const objects: (Set<string> | null)[] = [];
  let atKey = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      let end = i + 1;
      while (text[end] !== '"') end += text[end] === "\\" ? 2 : 1;
      const keys = objects.at(-1);
      if (keys && atKey) {
        const key = JSON.parse(text.slice(i, end + 1)) as string;
        if (keys.has(key)) repeated.push(key);
        keys.add(key);
        atKey = false;
      }
      i = end;
    } else if (c === "{") {
      objects.push(new Set());
      atKey = true;
    } else if (c === "[") {
      objects.push(null);
    } else if (c === "}" || c === "]") {
      objects.pop();
    } else if (c === ",") {
      atKey = objects.at(-1) != null;
    }
  }
  return repeated;
}

export function parseJson(text: string, path: string): unknown {
  const value: unknown = JSON.parse(text);
  const repeated = repeatedKeys(text);
  if (repeated.length > 0) throw new Error(`${path} repeats keys in one object: ${repeated.join(", ")}`);
  return value;
}

function readJson(path: string): unknown {
  return parseJson(readFileSync(path, "utf8"), path);
}

function parseFile<T extends z.ZodType>(schema: T, path: string): z.infer<T> {
  const result = schema.safeParse(readJson(path));
  if (!result.success) {
    throw new Error(`${path} does not match its schema:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export function loadHarnesses(dir = DATA_DIR) {
  const harnessDir = join(dir, "harnesses");
  return readdirSync(harnessDir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((file) => ({ file, harness: parseFile(Harness, join(harnessDir, file)) }));
}

export function loadAssemblies(dir = DATA_DIR) {
  const assemblyDir = join(dir, "assembly");
  return readdirSync(assemblyDir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((file) => ({ file, assembly: parseFile(Assembly, join(assemblyDir, file)) }));
}

export function loadDataset(dir = DATA_DIR) {
  return {
    harnesses: loadHarnesses(dir).map((h) => h.harness),
    dimensions: parseFile(z.array(Dimension), join(dir, "dimensions.json")),
    decisions: parseFile(z.array(Decision), join(dir, "decisions.json")),
    gates: parseFile(z.array(GateCase), join(dir, "gates.json")),
    loopStages: parseFile(z.array(LoopStage), join(dir, "loop-stages.json")),
    timeline: parseFile(z.array(Milestone), join(dir, "timeline.json")),
    lineage: parseFile(z.array(LineageEdge), join(dir, "lineage.json")),
    ancestors: parseFile(z.array(Ancestor), join(dir, "ancestors.json")),
    themes: parseFile(z.array(Theme), join(dir, "themes.json")),
    assemblies: loadAssemblies(dir).map((a) => a.assembly),
  };
}
export type Dataset = ReturnType<typeof loadDataset>;

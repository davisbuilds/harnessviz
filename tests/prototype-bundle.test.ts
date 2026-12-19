import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BUNDLE_PATH, bundleFile } from "../scripts/build-prototype-data.ts";

function firstDifference(a: string, b: string): string | null {
  if (a === b) return null;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const around = (s: string) => JSON.stringify(s.slice(Math.max(0, i - 60), i + 60));
  return `first difference at character ${i} of ${b.length}:\n  committed ${around(a)}\n  built     ${around(b)}`;
}

describe("the committed data bundle", () => {
  it("is what the builder makes from the current data and logic", () => {
    expect(existsSync(BUNDLE_PATH), "prototypes/data.js is missing; run pnpm build:prototype-data and commit it").toBe(true);
    const stale = firstDifference(readFileSync(BUNDLE_PATH, "utf8"), bundleFile());
    expect(stale, "prototypes/data.js is stale; run pnpm build:prototype-data and commit it").toBeNull();
  });
});

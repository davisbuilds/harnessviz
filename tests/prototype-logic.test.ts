import { describe, expect, it } from "vitest";
import { logicScript } from "../scripts/build-prototype-data.ts";
import * as logic from "../src/data/assembly.ts";
import { loadAssemblies } from "../src/data/load.ts";

const assemblies = loadAssemblies().map((f) => f.assembly);

function pageLogic(): typeof logic {
  const window: { HARNESS_LOGIC?: typeof logic } = {};
  new Function("window", logicScript())(window);
  return window.HARNESS_LOGIC!;
}

const plain = (v: unknown) => JSON.parse(JSON.stringify(v, (_, x) => (x instanceof Set ? [...x] : x)));

describe("the logic bundled for pages", () => {
  const page = pageLogic();

  it("resolves every request and its cache reuse as src/data/assembly.ts does", () => {
    let changed = 0;
    for (const a of assemblies) {
      const base = logic.defaultState(a);
      expect(page.defaultState(a)).toEqual(base);
      for (const t of a.toggles) {
        for (const v of t.options ?? [true, false]) {
          const state = { ...base, [t.id]: v };
          const resolved = logic.resolveRequest(a, state);
          expect(plain(page.resolveRequest(a, state))).toEqual(plain(resolved));
          expect(plain(page.breakpointsAfter(page.resolveRequest(a, state)))).toEqual(plain(logic.breakpointsAfter(resolved)));
          expect(page.cachedPrefix(a, state)).toEqual(logic.cachedPrefix(a, state));
          const reuse = logic.cacheReuse(a, state);
          expect(plain(page.cacheReuse(a, state))).toEqual(plain(reuse));
          if (reuse) changed++;
        }
      }
    }
    expect(changed).toBeGreaterThan(20);
  });
});

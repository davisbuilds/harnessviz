import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, onTestFinished } from "vitest";
import { DIMENSION_IDS, type Harness, type HarnessId } from "../src/data/schema.ts";

const REPO_ROOT = fileURLToPath(new URL("../", import.meta.url));
const EVIDENCE_PATH = "entry.ts";

function gitHarness(id: HarnessId): Harness {
  const evidence = [{ path: EVIDENCE_PATH }];
  const dimensions = Object.fromEntries(DIMENSION_IDS.map((id) => [id, {
    category: "fixture",
    summary: "Fixture",
    detail: "Fixture",
    confidence: "verified",
    evidence,
  }])) as Harness["dimensions"];
  return {
    id,
    name: id,
    maker: "Test",
    kind: "coding-agent",
    tagline: "Fixture",
    positioning: "Fixture",
    languages: ["TypeScript"],
    license: "MIT",
    source: {
      repository: null,
      kind: "git",
      ref: "HEAD",
      asOf: "2000-01-01",
      firstCommit: null,
      commitCount: null,
    },
    processModel: {
      shape: "single-process",
      summary: "Fixture",
      components: ["entry", "worker"].map((id) => ({ id, label: id, role: id, talksTo: [] })),
    },
    loop: {
      summary: "Fixture",
      steps: ["start", "work", "stop"].map((id) => ({ id, label: id, stage: id, detail: id, evidence })),
    },
    dimensions,
    bets: ["small", "local", "repeatable"].map((title) => ({ title, rationale: title, tradeoff: title, evidence })),
    excerpts: [],
  };
}

/** A closed-source harness: no checkout, evidence given by the caller. */
function closedSource(id: HarnessId, evidence: Harness["bets"][number]["evidence"]): Harness {
  const h = gitHarness(id);
  const swap = (o: { evidence: unknown }) => (o.evidence = evidence);
  Object.values(h.dimensions).forEach(swap);
  h.loop.steps.forEach(swap);
  h.bets.forEach(swap);
  h.source = { ...h.source, kind: "closed-source", ref: "1.0.0" };
  return h;
}

function fixture(harnesses: HarnessId[] = ["claude-code", "codex"]) {
  const root = mkdtempSync(join(tmpdir(), "harnessviz-verify-"));
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));

  for (const path of ["package.json", "scripts/verify-evidence.ts", "src/data"]) {
    cpSync(join(REPO_ROOT, path), join(root, path), { recursive: true });
  }
  symlinkSync(join(REPO_ROOT, "node_modules"), join(root, "node_modules"), "junction");

  const clones = join(root, "clones");
  const data = join(root, "data");
  mkdirSync(clones);
  mkdirSync(data);
  for (const entry of readdirSync(join(REPO_ROOT, "data"), { withFileTypes: true })) {
    const path = join(data, entry.name);
    if (entry.isDirectory()) mkdirSync(path);
    else if (entry.name.endsWith(".json")) writeFileSync(path, "[]");
  }
  for (const id of harnesses) {
    writeFileSync(join(data, "harnesses", `${id}.json`), JSON.stringify(gitHarness(id)));
  }
  return { root, clones };
}

function addCheckout(clones: string, name: string, files: string[] = [EVIDENCE_PATH]) {
  const checkout = join(clones, name);
  mkdirSync(checkout);
  for (const file of files) writeFileSync(join(checkout, file), "export {};");
  const git = (...args: string[]) => {
    const run = spawnSync("git", ["-C", checkout, "-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], {
      env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" },
      encoding: "utf8",
    });
    expect(run.status, run.stderr).toBe(0);
  };
  git("init", "-q");
  git("add", "-A");
  git("commit", "-q", "-m", "fixture");
}

function verify(workspace: ReturnType<typeof fixture>, expectedCode: number) {
  const result = spawnSync(process.execPath, ["scripts/verify-evidence.ts"], {
    cwd: workspace.root,
    env: { ...process.env, HARNESS_CLONES_DIR: workspace.clones },
    encoding: "utf8",
  });
  const report = result.stdout + result.stderr;
  expect(result.status, report).toBe(expectedCode);
  return report;
}

describe("verify:evidence verdict", () => {
  it("reports success when it checks nonempty evidence with all checkouts available", () => {
    const workspace = fixture();
    addCheckout(workspace.clones, "claude-code");
    addCheckout(workspace.clones, "codex");

    const report = verify(workspace, 0);
    expect(report).toMatch(/Checked [1-9]\d* evidence pointers\./);
    expect(report).toContain("All evidence resolves.");
  });

  it("reports incomplete verification when one checkout is missing", () => {
    const workspace = fixture();
    addCheckout(workspace.clones, "claude-code");

    const report = verify(workspace, 2);
    expect(report).toMatch(/Checked [1-9]\d* evidence pointers\./);
    expect(report).toMatch(/Skipped[^\n]*codex/);
    expect(report).toMatch(/incomplete/i);
    expect(report).not.toContain("All evidence resolves.");
  });

  it("reports incomplete verification when no checkout is available", () => {
    const report = verify(fixture(), 2);
    expect(report).toContain("Checked 0 evidence pointers.");
    expect(report).toMatch(/Skipped[^\n]*claude-code/);
    expect(report).toMatch(/Skipped[^\n]*codex/);
    expect(report).toMatch(/incomplete/i);
    expect(report).not.toContain("All evidence resolves.");
  });

  it("reports incomplete verification when there is no evidence to check", () => {
    const report = verify(fixture([]), 2);
    expect(report).toContain("Checked 0 evidence pointers.");
    expect(report).toMatch(/incomplete/i);
    expect(report).not.toContain("All evidence resolves.");
  });

  it("reports checked failures even when another checkout is missing", () => {
    const workspace = fixture();
    addCheckout(workspace.clones, "claude-code", ["other.ts"]);

    const report = verify(workspace, 1);
    expect(report).toMatch(/Skipped[^\n]*codex/);
    expect(report).toContain(`path not found at HEAD: ${EVIDENCE_PATH}`);
    expect(report).not.toContain("All evidence resolves.");
  });

  it("checks the evidence of what a harness does while idle", () => {
    const workspace = fixture();
    addCheckout(workspace.clones, "claude-code");
    addCheckout(workspace.clones, "codex");
    const block = { id: "system", label: "System", kind: "identity", channel: "system", cache: "global", purpose: "p", confidence: "verified", evidence: [{ path: EVIDENCE_PATH }] };
    const idle = { action: "keep-warm", on: true, trigger: "t", detail: "d", confidence: "verified", evidence: [{ path: "missing.ts" }] };
    const assembly = { harness: "codex", basis: "source", summary: "s", toggles: [], request: [block], idle: [idle] };
    writeFileSync(join(workspace.root, "data", "assembly", "codex.json"), JSON.stringify(assembly));

    const report = verify(workspace, 1);
    expect(report).toContain("assembly idle keep-warm");
    expect(report).toContain("missing.ts");
  });

  it("needs no checkout for a closed-source harness that cites public documents", () => {
    const workspace = fixture();
    writeFileSync(join(workspace.root, "data", "harnesses", "claude-code.json"), JSON.stringify(closedSource("claude-code", [{ url: "https://example.com/docs" }])));
    addCheckout(workspace.clones, "codex");

    const report = verify(workspace, 0);
    expect(report).not.toMatch(/Skipped/);
    expect(report).toContain("All evidence resolves.");
  });

  describe("theme evidence that names another harness", () => {
    const ONLY_IN_CODEX = "only-in-codex.ts";
    const withTheme = (evidence: unknown[], instanceHarness: HarnessId = "claude-code") => {
      const workspace = fixture();
      addCheckout(workspace.clones, "claude-code");
      addCheckout(workspace.clones, "codex", [EVIDENCE_PATH, ONLY_IN_CODEX]);
      const other: HarnessId = instanceHarness === "codex" ? "claude-code" : "codex";
      writeFileSync(join(workspace.root, "data", "themes.json"), JSON.stringify([{
        id: "cross", title: "Cross", claim: "c", why: "w",
        instances: [
          { harness: instanceHarness, how: "h", evidence },
          { harness: other, how: "h", evidence: [{ url: "https://example.com/docs" }] },
        ],
      }]));
      return workspace;
    };

    it("resolves against the named harness's checkout", () => {
      const report = verify(withTheme([{ harness: "codex", path: ONLY_IN_CODEX }]), 0);
      expect(report).toContain("All evidence resolves.");
    });

    it("fails when the pointer does not resolve in the named harness's checkout", () => {
      const report = verify(withTheme([{ harness: "codex", path: "missing.ts" }]), 1);
      expect(report).toContain("codex theme cross: path not found at HEAD: missing.ts");
    });

    it("applies the named harness's source rules", () => {
      const workspace = withTheme([{ harness: "claude-code", path: EVIDENCE_PATH }], "codex");
      writeFileSync(join(workspace.root, "data", "harnesses", "claude-code.json"), JSON.stringify(closedSource("claude-code", [{ url: "https://example.com/docs" }])));
      const report = verify(workspace, 1);
      expect(report).toContain(`claude-code theme cross: a closed-source harness can only cite a url or a capture, not path ${EVIDENCE_PATH}`);
    });
  });

  it("resolves at the recorded ref, not the working tree", () => {
    const workspace = fixture();
    addCheckout(workspace.clones, "claude-code");
    addCheckout(workspace.clones, "codex");
    rmSync(join(workspace.clones, "codex", EVIDENCE_PATH));
    writeFileSync(join(workspace.clones, "claude-code", "uncommitted.ts"), "export {};");
    const harness = gitHarness("claude-code");
    harness.bets[0]!.evidence = [{ path: "uncommitted.ts" }];
    writeFileSync(join(workspace.root, "data", "harnesses", "claude-code.json"), JSON.stringify(harness));

    const report = verify(workspace, 1);
    expect(report).toContain("1 problem(s)");
    expect(report).toContain("claude-code bet 0: path not found at HEAD: uncommitted.ts");
  });

  it("reports evidence cited for a harness that has no data file", () => {
    const workspace = fixture(["codex"]);
    addCheckout(workspace.clones, "codex");
    addCheckout(workspace.clones, "pi");
    writeFileSync(join(workspace.root, "data", "themes.json"), JSON.stringify([{
      id: "cross", title: "Cross", claim: "c", why: "w",
      instances: [
        { harness: "pi", how: "h", evidence: [{ path: EVIDENCE_PATH }] },
        { harness: "codex", how: "h", evidence: [{ path: EVIDENCE_PATH }] },
      ],
    }]));

    const report = verify(workspace, 1);
    expect(report).toContain("pi theme cross: no data file for this harness, so its evidence cannot be checked");
  });

  it("rejects repository paths cited for a closed-source harness", () => {
    const workspace = fixture();
    writeFileSync(join(workspace.root, "data", "harnesses", "claude-code.json"), JSON.stringify(closedSource("claude-code", [{ path: EVIDENCE_PATH }])));
    addCheckout(workspace.clones, "claude-code");
    addCheckout(workspace.clones, "codex");

    const report = verify(workspace, 1);
    expect(report).toContain(`a closed-source harness can only cite a url or a capture, not path ${EVIDENCE_PATH}`);
  });
});

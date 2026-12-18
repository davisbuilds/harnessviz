# harnessviz

harnessviz turns a source-level study of AI agent harnesses (Claude Code, Codex, Hermes, OpenClaw, Pi, Prime Agent, T3 Code, opencode, Qwen Code, Cursor) into interactive diagrams for learning how they work, where they differ, why, and how they evolved. Every claim on a page comes from `data/`, and every claim in `data/` cites a path, symbol, or commit in the upstream repository, or a public URL (or, for Claude Code, a capture) for the closed-source Claude Code and Cursor.

## Documentation Map

- [`README.md`](README.md) — what this is and how to run it.
- [`docs/system/ARCHITECTURE.md`](docs/system/ARCHITECTURE.md) — the data contract, its authorities, and how pages consume it.
- [`docs/system/OPERATIONS.md`](docs/system/OPERATIONS.md) — verifying evidence, refreshing the research, adding a harness.
- [`research/README.md`](research/README.md) — method, sources, and provenance of the deep-dive reports.
- [`docs/project/ROADMAP.md`](docs/project/ROADMAP.md) — current direction.
- [`docs/project/DECISIONS.md`](docs/project/DECISIONS.md) — settled and open decisions.
- [`docs/project/BACKLOG.md`](docs/project/BACKLOG.md) — scoped future work.
- [`docs/project/GIT_HISTORY_POLICY.md`](docs/project/GIT_HISTORY_POLICY.md) — branch and merge policy.

## Command Quickstart

```bash
pnpm install --frozen-lockfile
pnpm check                                             # typecheck + tests: the gate CI runs
pnpm test:browser                                      # the film in Chrome: run after changing the page, the player or the recorder
HARNESS_CLONES_DIR=<dir> pnpm verify:evidence          # resolve every citation against local checkouts
pnpm build:prototype-data                              # regenerate prototypes/data.js after data changes
```

## Implementation Guardrails

- `src/data/schema.ts` is the contract. Change data through it, not around it; a page never hard-codes a fact that belongs in `data/`.
- Every claim needs evidence (`path` and/or `commit`, optionally `symbol`) and an honest `confidence`: `verified` only after re-checking against source, `reported` for cited deep-dive findings, `inferred` for indirect evidence. Do not upgrade confidence without re-checking.
- Evidence paths are relative to the cited harness's repository root. Timeline evidence belongs to `harness`, lineage evidence to `from`, theme evidence to each instance's `harness`, unless a pointer names its own `harness` (theme instances only, for the other side of the relation).
- Published material must stand alone: no machine paths, home directories, personal emails, or references to private repositories. `tests/data.test.ts` enforces the structural part.
- Claude Code is closed source: cite only public URLs (docs, changelog, posts, the Apache-2.0 sandbox runtime) and captures from `scripts/capture/claude-code.sh`. Never use an extracted source snapshot or leak-derived writeups as a source, nor prompt text coaxed out of a model. Quote captured prompt text only in short quotes with commentary (`quoteProblems` enforces the limits), never a full prompt, and quote no code. Raw captures stay outside the repository. One exception: comments in Qwen Code's public repository that describe Claude Code are citable, attributed to Qwen Code, but passages it labels as taken verbatim from a Claude Code binary are cited by path and never copied. See `docs/project/DECISIONS.md`.
- Cursor is closed source too: cite only cursor.com docs, changelog, release notes, blog and help center, posts by verified Cursor staff (at `reported` confidence), talks by Cursor staff, and Cursor's public repositories. Never use leaked or "extracted" Cursor prompts, prompt text coaxed out of a model, reverse engineering, intercepted traffic, or non-public endpoints (Cursor's Terms of Service §1.5), and do not install or run Cursor for research. Cited cursor.com docs and help pages now redirect to renamed Grok Build docs; keep the cursor.com URL and check the claim against the page as served. Grok Build product documentation that has no cursor.com URL (`docs.grok.com`, and the Grok Build release notes on `grok.com`) may be cited too, limited to that product's documentation. Quote published text only in short quotes under 200 characters, with attribution. See `docs/project/DECISIONS.md`.
- Quote upstream code only in short excerpts with a path and a lesson; keep attribution and the upstream license in mind.
- The site will be Astro (`docs/project/DECISIONS.md`), but no site exists yet. Prototypes in `prototypes/` are standalone pages that read the same data; do not add a framework to them.

## Testing

Prefer behavior-level checks over snapshots of data. `pnpm check` runs the TypeScript typecheck and Vitest: schema validity, cross-file integrity (every harness answers every dimension with a known category, loop steps map to known stages, component edges resolve, timeline order), and publication hygiene. `pnpm verify:evidence` is the source-truth check; it needs local checkouts, so CI cannot run it. Run it whenever data changes, and treat a clean run as meaningful only because its detector is known to fire (see `docs/system/OPERATIONS.md`).

For UI work, validate the real page in a browser at desktop and phone widths, in light and dark themes, before handoff. `pnpm test:browser` covers what only a browser can show (off-site requests, repeatable frames, caption timing, playback speed) and is not part of `pnpm check`; `pnpm film:clip --still <seconds>` gives a picture of any moment at any size.

## Git

GitHub-hosted, merge-commit by default with rebase allowed; squash disabled. See `docs/project/GIT_HISTORY_POLICY.md`. No deployment is wired up yet.

## Working Agreement

- **Clarify before building** when a request is vague, contradictory, or skips a
  key decision; clear, well-scoped requests need no interview.
- **Fix small issues now; backlog the rest.** Fix simple, quick, or blocking
  issues in this repo as part of the current change and call them out. Record in
  `docs/project/BACKLOG.md` only what can't be finished now or needs the
  maintainer's decision; don't open a branch or PR just for a backlog entry.
- **Keep docs current** when a change makes a documented contract, boundary,
  procedure, or direction stale.
- **Planning and continuity.** Reuse clear task context; save planning docs when
  decisions, acceptance, or coordination need persistence. Leave a brief handoff
  only when needed to resume unfinished work. Commit shared docs and keep status
  current. Before archiving, preserve lasting decisions and open work in
  maintained docs and repair links.
- **TDD:** red/green for features, major refactors and large changes; the red
  test must fail on the behavior, not on a missing symbol. For smaller edits, run
  the relevant existing checks.
- **Commit and push.** Commit coherent chunks, staging by explicit path. Push
  your task branch and open a PR once the work is complete and the local gate
  passes; don't push directly to `main`.
- **Merge** only under the standing merge authority in the maintainer's
  workspace instructions, or when the maintainer asks. Without those
  instructions in context, leave the PR for the maintainer.
- **Writing from the research** (essays, posts) waits for the maintainer to
  review the material and discuss it first.
- **Re-ground after compaction** in source, this file, the owning docs, and
  recent commits. A summary and your own earlier proposals are not user approval.

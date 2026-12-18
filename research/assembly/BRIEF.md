# Request anatomy: research brief

harnessviz is adding a **request anatomy** view. For each harness, a reader flips conditions such as plan mode, MCP servers connected, inside a git repo, or running as a subagent. The page then shows the model's first request assembled block by block, in order:

- each block sized by tokens and colored by how long its bytes stay stable (its cache tier);
- blocks that drop out under the current conditions shown ghosted, with the reason;
- the cache breakpoints marked.

Two more tabs show what gets **injected during a session** and **what survives compaction**. The page spans every harness, covers more than the system prompt, and cites every block.

## The contract

`src/data/schema.ts`, the `Assembly` section (read it). One file per harness, at `data/assembly/<id>.json`. Validate it with:

```bash
node scripts/validate-file.ts assembly data/assembly/<id>.json
```

This checks the schema and the structure: clauses must name declared toggles and legal values, ids must be unique, and compaction refs must resolve. The file must pass before you finish.

## How to fill it

- **`basis`**: `source`, `capture` or `source+capture`. Use `documented` only when the request is finished where it cannot be read or captured, such as a vendor's server (`prompt_assembly: vendor-server`); then cite public URLs only, never claim `verified`, set `ordered: false` unless the vendor publishes the order, use `unknown` for channels and cache tiers the vendor does not state, omit `tokens`, and place no cache markers.
- **`request`** is the *first* request of an ordinary interactive session, in the order the provider receives it. Include:
  - system and developer blocks;
  - tool schemas, as one block per group: built-in tools, MCP tools, deferred tools;
  - injected context messages such as the AGENTS.md wrapper or environment info;
  - the user's message.

  Aim for 8–25 blocks. Split a section into its own block only when it can appear or disappear, has variants, or sits on a different cache tier than its neighbors. Otherwise merge.
- **`when`**: the clauses that must all hold for the block to be present. An empty list means always present. A clause is `{ "toggle": id, "is": value }` (`is` may list several values of an enum toggle), or `{ "anyOf": [clause, clause, ...] }` when the block appears under any of several toggles, for example `coding_posture` off or `platform` in `messaging`/`cron`. An `anyOf` takes two or more plain clauses and does not nest. Use **`variants`** when the block is always present but its content changes, for example a different prompt per sandbox mode.
- **`toggles`**: choose 5–10 conditions that actually change the request. Map a toggle to a `generic` condition whenever it means the same thing as one of `GENERIC_CONDITIONS`, so the page can flip "plan mode" across every harness at once. Harness-specific toggles are welcome when they matter, for example a sandbox mode enum, a model family, or a channel such as Telegram vs CLI. Defaults describe a typical interactive session in a git repo with an AGENTS.md and no MCP servers.
- **`tokens`**: estimate as characters ÷ 4 of the static text you can see in source, rendered with defaults, and mark the basis `estimated`. Use `measured` only for numbers taken from a captured real request. For content the user supplies, give a representative number and set `scalesWith`, for example "size of AGENTS.md files" or "number and size of MCP tool schemas". A rough number is fine; a missing one is worse. Omit tokens only if you truly can't bound the block.
- **`cache`**: how long the bytes stay stable.
  - `global`: identical across users and sessions.
  - `session`: fixed for this session.
  - `turn`: rebuilt or changed every turn.
  - `uncached`: deliberately excluded from caching, or placed after the last breakpoint.

  Set `cacheBreakpoint: true` on a block that a provider cache marker always immediately follows, such as Anthropic `cache_control`. When the marker's position depends on the toggles ("after the last tool", "after whichever system section is last"), give every candidate block the same group name instead, such as `"tools"`; the marker then sits after the group's last present block.
- **`turn`**: things added mid-session, such as reminders, attachments, mode-change notices, budget warnings, file-change notices, and world-state diffs. Give each one's trigger.
- **`compaction`**: the fate of each part of the context when the harness compacts.
  - `kept`: untouched.
  - `rebuilt`: regenerated fresh.
  - `summarized`: folded into the summary.
  - `reattached`: re-added after the summary, as with recent files.
  - `persisted`: leaves the model's context but survives outside it, on disk or in a running process, and can be recovered (a raw transcript file, a live REPL, background jobs).
  - `cleared`: content replaced by a stub.
  - `dropped`: removed.

  Use `ref` when the target is a block or injection id.
- **`excerpt`**: at most 600 characters, quoted verbatim from the upstream source. Prefer the sentence that shows the block's character. These repositories are MIT or Apache-2.0, so keep excerpts short and cite them. For a closed-source harness, an excerpt is a quote of captured or published text: at most 200 characters, at most 1,500 in total for the harness, on a block that cites a capture or a public URL.
- **`evidence`**:
  - `path` is relative to that harness's repository root, plus a `symbol` that literally appears in the file. Prefer the function that renders the block.
  - `commit` only when a commit is the evidence.
  - `confidence: "reported"` on everything you write. The parent agent re-checks before upgrading to `verified`. Use `inferred` when you are reasoning from indirect evidence.
- **`summary`**: 2–3 sentences on this harness's assembly strategy and what is distinctive about it.

Also write `research/assembly/<id>.md`. It holds your notes:

- how you traced the assembly (entry function and call chain);
- anything that didn't fit the schema;
- surprises worth a callout on the page;
- open questions.

Keep it under 150 lines.

## Rules

- **The clones are read-only reference material.** Never edit, checkout, or run git commands that change state in them. `git log`, `git show`, `git blame`, and `rg` are fine.
- **Write only the files assigned to you.** Don't edit shared files (`data/timeline.json`, `data/lineage.json`, `data/themes.json`, `src/`, `tests/`, `docs/`). Put proposals for those in your notes file instead.
- **No machine paths, home directories, or emails in anything you write.** Cite upstream paths relative to the repo root, or GitHub URLs.
- **Don't run git commands in the harnessviz repo** (no add, commit, branch, or stash). The parent agent owns git.

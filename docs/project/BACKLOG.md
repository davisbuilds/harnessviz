# Backlog

Future work only. Each entry names its evidence and the smallest next step.

## The film: what comes after the first cut

`prototypes/film.html` covers the loop, the request, the cache (with what harnesses do while a session sits idle), compaction (with what the agent can still reach), the tools (the list each request carries, direct calls versus code, and where MCP tools wait) and the gate (with Codex's six-day reviewer default), and closes on how the harnesses split on all eleven decisions. In rough priority order:

1. **More chapters.** The closing screen shows eleven decisions and the film explains four. Candidates, each with data already in place: delegation (what a subagent's context starts with) and memory. Each needs the same treatment: one persistent object, five or six beats, and at least one beat on why the teams chose differently, from `bets`. The tools chapter's two call sketches are schematic because the data has no sizes for tool results, and its MCP beat shows one example server because there is no per-tool size; measuring either would let those beats be drawn to scale.
2. **History.** A chapter that replays one harness's request across versions needs dated anatomies (see "Capture mid-session switches and compaction" below and the roadmap).
3. **Publish it.** The page has its address (`https://davisbuilds.net/harnessviz/`) in its canonical link, `og:url` and absolute share-picture tags, links home to davisbuilds.net, and ships with a committed data bundle, so davisbuilds.net can copy it from a pinned commit (`docs/project/DECISIONS.md`). Still to do: check the page as served there, under that site's security headers (the page has an inline `<style>`, a `data:` favicon, and scripts that set inline styles), and confirm a link preview picks up the share picture. Until Chrome is on the CI runner, `pnpm test:browser` is a local gate only.
4. **Move it into Astro.** The scenes are plain functions of time over the dataset, so the port is a shell around them plus importing `src/data/assembly.ts` directly instead of through the bundle.
5. **Smaller gaps.** The six block groups (tools, instructions, your setup, environment, your message, conversation) are a grouping the page owns; move it into the data if a second page needs it. The film draws no turn sizes because the data has none (item 4 of the data plan below). Narration is text only.

## Data plan from the second round of prototypes

The four round-two prototypes (2026-11-26, since retired) each listed facts they needed and could not find. They converged on one theme: the data described mechanisms and decisions separately, so pages hand-wrote the links between them. In priority order:

1. **Link mechanism to decisions in data.** Done for dimension values (`livesIn`), loop steps (`runsIn`), bets, milestones and themes, with `data/decisions.json` (2026-11-27). Still open: components on turn injections and compaction fates.
2. **Grade everything shown.** Done for bets, loop steps, theme instances and counterexamples. Still open: `evidence` and `confidence` on anatomy toggles (claims built on `cacheDomain` cannot be cited today).
3. **Say what a harness lacks.** Add `Assembly.unsupported` (generic condition, reason, evidence) so "not supported" differs from "not modeled", then fill the missing generic toggles: `non_interactive` (Codex, OpenClaw, opencode, Pi, T3 Code), `subagent` (Claude Code, Pi), `plan_mode` (Hermes, OpenClaw, Pi, Prime Agent), `mcp_servers` (T3 Code), sandbox levels (Codex, Qwen Code), and a shared provider-route condition.
4. **Fill sizes.** Missing `tokens` (T3 Code `delegate-plan-mode`, Hermes `ephemeral-tail`, `model-gated-guidance`, `platform-hint-stable`), `cacheMinimum` for Qwen Code and T3 Code, a per-unit rate on `Tokens` (for "40 MCP tools"), typical turn sizes (model output, tool results, summaries), and `Injection.frequency`.
5. **Facts for scenarios.** Claude Code's compaction trigger on a 200k window; prompt-cache lifetime on `cache_strategy`; new `session_resume` and `file_freshness` dimensions; more commands in `data/gates.json` (it follows one; a network call or a write outside the project would split the harnesses differently); one name for shell timing values.

6. **Components that one path can't hold.** A component has a single `path`, so some components miss code their role covers, and links to them are `inferred` instead of `verified`: OpenClaw `tools` (tools live across `src/agents/agent-tools.*`, `bash-tools.*`, `sandbox/`, `apply-patch.ts`), Prime Agent `worker` (the turn loop is in `crates/pa-agent`, the queue in `crates/pa-daemon/src/worker/`), T3 Code `adapters` (only the interface file) versus `agents` (T3's own adapter implementations), and uncovered folders in Pi (`core/tools/`, `core/compaction/`) and Qwen Code (`services/`, `permissions/`, `hooks/`). Smallest step: allow `paths: string[]` on components, or split components, then re-grade those links.
7. **Where a decision acts.** Nothing in the data says which loop stages and anatomy block kinds each decision touches; the retired `casebook` kept that map in its own page. Add it to `data/decisions.json`, or derive stages from `runsIn` and `livesIn`, when a chapter needs it.

**Next step:** take items 3 to 7 as the next film chapters need them.

## Add lint with the Astro scaffold

The repository has a typecheck and tests but no ESLint config yet, because the site scaffold (Astro, settled 2026-11-26) will bring its own. **Next step:** add `eslint.config.mjs` and a `lint` script with the framework scaffold, and add it to `pnpm check`.

## Raise more claims from `reported` to `verified`

950 of 1059 graded claims are `verified`, 46 are `reported` and 63 are `inferred` (2026-12-15, after the December re-snapshot moved every harness to its current upstream state; see `research/refresh-2026-12.md`). The remaining `reported` claims rest on Claude Code captures, posts by Cursor staff, a rationale the source does not state, or a Cursor page that no longer covers them. **Next step:** before one of those is featured prominently (hero copy, a chart, a post), re-check it and upgrade or reword it.

Follow-ups from that pass, each small:

- **Retrieval dates on URL evidence.** Evidence has no field for when a page was read or where it redirected, so Cursor's read dates sit in `source.caveat`. Optional `retrieved` and `servedAt` fields on evidence would carry it per citation.
- **Cursor wording that predates the rename.** The tagline is at its length limit and cannot take a rename clause. The `harness-as-component` Cursor theme instance stays `reported`: today's SDK page describes the Grok Build agent and the ACP page documents `grok agent stdio` without naming JetBrains or custom clients. Reword both against the pages as served. The `reported` bet "The prompt is finished on Cursor's servers" still mentions semantic search undated.
- **Qwen Code comments as evidence for Claude Code's own claims.** The verifier rejects repository paths for a closed-source harness, so `data/harnesses/claude-code.json` cannot cite them yet. Candidates: the classifier transcript (`permissions/classifier-transcript.ts`) for the `approval` claim, and the git status snapshot (`utils/gitUtils.ts`) for the `assemble` step. One conflict to resolve first: Claude Code's `compaction` detail says skill descriptions are re-read after compaction, while Qwen Code's `core/client.ts` (`suppressNextSkillListing`) says Claude Code does not re-list skills after compaction; the two may describe different versions.
- **Assembly conditions that are still simplified** (plain clauses, not any-of). Hermes `coding-brief` and `workspace-snapshot` stay present for a subagent, which never gets the coding posture. Hermes `subdirectory-hints` is gated on `project_instructions`, though nested hints load without a root context file. Pi `section-patch` shows for every provider, though on `other` the patch is collapsed into the head. Pi `tool-change` is limited to the Anthropic providers, though its text also describes OpenAI Responses.
- **Non-numeric corrections are not in the report notes.** The dated notes at the top of `research/reports/*.md` list superseded figures only. Wording corrections (Hermes' local shell, opencode's edit fields and truncation, a Codex lock, Cursor's apply-model line) are in the data but not noted there. `research/proposals/opencode.md` still carries the old Code Mode date as a dated proposal.
- **About 80 plain upgrades were never sampled by the audit.** At the sampled rate, about four would need a wording fix.

## Correct T3 Code's stale handoff doc upstream

T3 Code's `docs/internals/context-handoffs.md` still describes a 240-character summary, while provider switches now use a budgeted verbatim history selection (`packages/provider-core/src/server/handoffBudget.ts`). **Next step:** optional; mention it in the T3 Code page and consider an upstream docs PR.

## Follow-ups from the December 2026 re-snapshot

Every harness was moved from its late-November snapshot to 2026-12-15 and re-read at the new ref. Left open, each small:

- **Open after the second read (2026-12-17).** Three readers re-checked the claims the film shows, against source at the snapshot refs and against public pages; the confirmed errors are fixed. Left open:
  - **Default-state convention for the user's own files.** Hermes's `memory` toggle defaults on and shows a full memory budget (about 900 tokens), and OpenClaw's `agents_md` and `memory_md` default on, while Qwen Code's `saved_memories` and Prime Agent's `saved_entries` default off. The film compares default requests, so decide whether the default is a fresh install or a typical project and align the toggles. The same question covers Hermes's tool list: its 22 tools and 10,343 tokens come from upstream's render of a fully configured install, and an install with no CDP URL declares 20.
  - **Estimates no render confirms.** OpenClaw's Code Mode catalog index (assumed to fill its 8,000-character cap) and its `message` tool (sized from the Codex-runtime fixture); Codex `tool-declarations`, `skills-catalog` and `environment-context`; opencode `tools-direct` (summed from source, about ±15%); Qwen Code `tools-builtin` (6,000 tokens, estimated before its list was corrected to 14 tools on 2026-12-18). A capture or upstream render would settle them.
  - **Prime Agent's cache figures assume implicit prefix caching on Prime Inference.** Its default GLM route sends no markers, and Prime Agent's docs rely on "the provider prefix cache", but no source confirms what Prime Inference caches.
  - **Cursor's gate answer assumes File-Deletion Protection is off.** No public page gives its default; the answer is `inferred` until one does.
  - **Smaller gaps.** opencode has no variant for a subagent's base prompt, which lacks the question bullet. Qwen Code's DashScope cache markers are unconditional, though another route sends neither. OpenClaw's group and subagent channel-guidance sizes were not re-derived. Claude Code's capture-cited claims could not be re-checked by the second reader.
- **opencode `model_family` has no GPT-6 option.** GPT-6.2 and GPT-6.3 Astra get their own long prompts, but the `gpt5` option still shows the older text.
- **The capture script leaves its work directory behind.** `scripts/capture/claude-code.sh` never removes the temporary directory it creates, which holds the vendor's prompt text. Remove it on exit.
- **Claude Code's direct-connection claims describe 2.1.328.** The billed `direct` capture was not re-run at 2.1.348, so those claims are dated in the data. Re-run it when authorized.
- **Cursor claims still `reported`:** the loop's budget step, `compaction`, `prompt_assembly`, the server-side-prompt bet, and all 19 anatomy entries. OpenClaw: three bets and `codex-thread-policy`. Prime Agent: one bet.
- **Figures not re-measured.** T3 Code's anatomy token sizes are scaled from upstream's measured byte budget, not measured per block. Qwen Code's report count of prompt lines that still blame to Gemini CLI was not re-run.
- **Cursor facts that waited on the source rule.** Grok Build product documentation is now citable (`docs/project/DECISIONS.md`, 2026-12-15), so terminal-only facts left out of this refresh (workflows, agent messaging, subagent nesting) can be cited from those pages and some `reported` claims re-checked.

## Capture mid-session switches and compaction

Anatomy captures cover first requests and a plain second turn. Whether a mid-session mode switch rewrites tool descriptions (the audit notes the caching doc says it should not), and what survives compaction, need scripted long sessions. **Next step:** add a capture-server reply script that emits tool calls, then extend `scripts/capture/claude-code.sh` with `switch-to-plan` and `compact` variants.

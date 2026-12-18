# What changed in a month: the December 2026 re-snapshot

The dataset moved from its late-November snapshot to the upstream state of 2026-12-15. Each harness was re-read at its new ref. Every claim was re-checked there, or left at `reported` with a reason. This file records what moved. It is research material, not an essay.

Evidence pointers are relative to each harness's repository root. Commit hashes are abbreviated. For Claude Code and Cursor, the pointers are public documentation pages and changelog versions.

## Snapshots

| Harness | Old ref | Old date | New ref | New date | Between |
| --- | --- | --- | --- | --- | --- |
| Claude Code | CLI 2.1.328 | 2026-11-23 | CLI 2.1.348 | 2026-12-15 | releases 2.1.329 to 2.1.348 |
| Codex | `090be4df0724` | 2026-11-16 | `709e721fb1c7` | 2026-12-15 | 1,636 commits |
| Cursor | Cursor 3.31, CLI 2026.11.19 | 2026-11-26 | desktop 3.34, Terminal UI 2.0.13 (as Grok Build) | 2026-12-15 | desktop 3.32 to 3.34; Grok Build 2.0 to 2.0.13 |
| Hermes Agent | `477d72105be3` | 2026-11-16 | `2c82b20007a0` | 2026-12-15 | 16,456 commits (13,173 first-parent); v0.23.2 to v1.0.4 |
| OpenClaw | `4a0e45492b89` | 2026-11-16 | `75dfd8f596be` | 2026-12-15 | 13,946 commits; 2026.11.5 to 2026.12.12 |
| opencode | `d1f98703ab25` | 2026-11-23 | `487a556ca550` | 2026-12-15 | 6,971 commits (2,028 first-parent); v2.4.1 to v2.5.1 |
| Pi | `a9878e136f55` | 2026-11-16 | `ad7432138cc7` | 2026-12-15 | 5,855 commits (4,470 first-parent); v1.6.0 to v1.10.0 |
| Prime Agent | `ad1613303dff` | 2026-11-13 | `d46a3d41a3d4` | 2026-12-15 | 272 commits; 0.10.4 to 0.10.8 |
| Qwen Code | `f4186a34349d` | 2026-11-23 | `5091f3fd2d7c` | 2026-12-16 | 1,573 commits; 0.28.3 to 0.30.2 |
| T3 Code | `f6d941fa4fa4` | 2026-11-19 | `203ae39eed6a` | 2026-12-15 | 7,366 commits |

For each git source, the old ref is an ancestor of the new one, so no history was rewritten. Qwen Code's new ref is dated 2026-12-16 in its committer's time zone (UTC+8), and 2026-12-15 in UTC.

## Across harnesses

Each pattern below is supported independently by at least two harnesses' changes in the month.

### Listings shrink to names; details load on demand

Five harnesses cut what the model sees up front about tools and skills. The model now fetches descriptions when it needs them.

- **Codex:** the skill catalog lists each skill's name and path only. Before, it also listed a description (`omit_skill_descriptions` became stable and on, `30a9e69edd`, 2026-12-05). `request_user_input` moved behind tool search (`ae5fc446f8`).
- **OpenClaw:** skills and deferred tools are listed by name only. A fresh install's first system prompt fell from 29,157 to 15,015 bytes (`219b6b0f802`, 2026-11-27).
- **Qwen Code:** deferred tools are listed by name only, with hints for six of them. The estimate fell from about 600 tokens to about 300 (`a5120fd882`, 2026-12-05).
- **opencode:** the Code Mode catalog keeps signatures only for pinned tools. Each namespace, including every MCP server, appears by description. Other tools get one line each within a 2,000-token budget (`aecfaca4e6`, `packages/core/src/codemode/catalog.ts`).
- **Pi:** the codemode tool description shrank to a fixed text of about 330 tokens. Before, it inlined up to 3,000 tokens of tools. Scripts look tools up with `api()` (`4d1a0f0fa`, `packages/codemode/src/discovery.ts`).

Bears on: `skills`, `tool_interface`, `mcp`, `cache_strategy`, and the tools-as-code theme.

### Keeping the prompt cache warm, and compacting at its edge

Three harnesses now spend small requests to keep an idle session's cache alive. Three schedule compaction around cache expiry or while the cache is still warm.

- **Hermes:** a per-chat controller re-sends the last request with a tiny output cap at 5/6 of the cache TTL. It does so only while that read costs less than the rewrite it prevents (`d838613c5fb`, `agent/prompt_cache_lifecycle/__init__.py`). The docstring credits it as a port of Pi's cache warming (Pi `c596d09d9`, 2026-09-19). The default TTL went from 5 minutes to `auto`, which means 1 hour for chats a person types into (`8ef538374a8`). Both landed 2026-11-18.
- **OpenClaw:** idle sessions get read-only prewarm requests, on by default, budgeted below half the cost of one cache rewrite (`b36ba3fed24`, 2026-11-24).
- **Pi:** cache warming and in-conversation effort and tool changes now reach GitHub Copilot's Claude 5.x models (`d5b453814`, 2026-11-25).
- **Compaction at the cache edge:**
  - Hermes compacts an idle chat before its cache expires once the keep-alive budget is spent (`agent/prompt_cache_lifecycle/edge.py`).
  - OpenClaw writes a checkpoint for idle sessions of 150k+ tokens, on by default since 2026-12-10 (`2fd27eae7d0`). It sends compaction as the next request so it reads the warm cache (`e5dcfa00966`).
  - T3 Code can run an agent's compaction on a copy of the session at 65% of the agent's own compaction point, then swap the result in between turns. This is a Labs switch, off by default (`62de746ee0`, `apps/server/src/orchestration-v2/BackgroundCompaction.ts`).

Bears on: `cache_strategy`, `compaction`, and the cache-first theme.

### Code Mode moves toward the default in some harnesses and stays opt-in in others

- **OpenClaw:** Code Mode and Tool Search left Labs on 2026-11-21. Tool Search is the default for embedded runs. Code Mode engages automatically for models their provider catalog marks preferred (`a81218e17a0`, `docs/tools/code-mode/configuration.md`).
- **opencode:** moved `generate_image` and `generate_video` behind `execute` (`08918300c2`).
- **Pi:** made scripts discover tools through `api()` (`4d1a0f0fa`).
- **Qwen Code:** added a persistent REPL beside its exec Code Mode under a `tools.mode` setting, but direct tools stay the default (`dc0f330856`, `packages/settings/src/config/tool-mode-settings.ts`).
- **Claude Code:** extended its Code Mode to more providers and surfaces (2.1.331, 2.1.339). The docs still call it "experimental and off by default".

Bears on: `tool_interface` and the tools-as-code theme.

### The approval reviewer is being reshaped from both sides

- **Codex** made automatic review the default for eligible sessions on 2026-12-02 and reverted to manual on 2026-12-08 (`258cae0778`, `6fff051959`).
- **Claude Code** is moving its reviewer onto Anthropic's servers. 2.1.339 warns that the client's built-in check is ending. Since 2.1.345, auto mode reviews sandboxed commands too, instead of letting sandbox auto-allow skip the classifier.
- **Deterministic screens before or beside a model reviewer:**
  - Qwen Code added a tree-sitter risk screen that passes read-only shell commands without a model call (`d9321ebd24`).
  - Hermes added a hard rule that refuses merges, release edits and default-branch pushes in turns nobody is attending (`817088ebc3c`).
- **Prime Agent** went the other way: daemon sessions dropped the separate review call before an automatic self-refinement. The refine child's own judgment is now the gate (`c83ae783a`, `crates/pa-daemon/src/compact_autorefine.rs`).

Bears on: `approval` and the model-reviews-model theme.

### Deletion continued

Seven harnesses removed a surface, subsystem or path in the month:

- **Codex:** deleted `codex cloud` and `codex apply` (`21e643d32e`, 9,037 lines removed) and Landlock enforcement (`880cc56309`).
- **opencode:** deleted the Electron desktop and SolidJS web app for a Rust rewrite (`29e0256eb0`).
- **OpenClaw:** replaced its competing compaction paths with one checkpoint, removing 55,188 lines across 688 files (`c8f846db87b`).
- **Qwen Code:** removed loop detection (`5b9c780f16`) and the git section inherited from Gemini CLI (`35915da438`).
- **Pi:** removed `apps/p3` (`14a5a08fe`) and install telemetry (`484da3a86`).
- **T3 Code:** retired its Grok ACP driver (`2576936451`) and deleted 14 internal design docs (`780db269df`).
- **Hermes:** moved five messaging platforms and two model providers out of core into catalog plugins that install themselves (`cad3ea20c73`, `5829608b491`).

Bears on the subtraction theme. Hermes's case is a move rather than a deletion.

### Subagents gain depth, coordination and recovery

- **opencode:** subagents can nest two levels by default, and `general` may start one (`a1fe8545aa`).
- **Cursor:** the grok Terminal UI nests subagents up to five levels and lets agents in a session message each other (Grok Build 2.0.5 release notes).
- **Prime Agent:** added a shared board with leased claims and votes, `spawn_many` and `collect(wait_any=True)` (`dec12c62d`, `b855ead4d`).
- **Codex:** added a V3 tool version with `stop_agent`, which no bundled model selects yet (`9f02599a9a`).
- **Hermes:** removed the 250-step cap on children by default and added continuation of a finished or interrupted child (`hermes_cli/config_defaults.py`, `agent/subagents/continuation.py`).
- **T3 Code:** added durable workflows that chain agents and survive restarts (`e414cfd4be`).

Bears on `subagents`.

### Compaction leaves a pointer back to the full record

- **Hermes:** every tool result a compaction drops is archived byte for byte, and the stub names the file (`ae77ded2f97`).
- **Qwen Code:** the compacted summary ends with a pointer to the local transcript (`3fb59fd988`).
- **OpenClaw:** the new checkpoint's footer points the model at session search and history tools (`c8f846db87b`). Its replay evaluation reports recall rising from 54.5% to 62.1%.

Bears on `compaction` and the durable-sessions theme.

### 1M-window Claude models compact near 367K

- **Claude Code** 2.1.334 (2026-12-01) set the auto-compaction window of most current 1M models to about 400K, so compaction runs at about 367K tokens instead of about 967K. `/autocompact 1M` restores the full window.
- **opencode** followed on 2026-12-13. It caps Claude models with windows above 432K at 432K, so its usual 15% reserve triggers compaction near 367K instead of about 850K. The commit says this matches Anthropic's own default (`ba07d23b2c`, `packages/core/src/plugin/provider/claude-context-caps.ts`).

Bears on `compaction`.

### GPT-6.2 moved where the cache-stable prompt goes

GPT-6.2 places `instructions` after the conversation. Two harnesses independently moved their system prompt into the first developer input item so the prefix stays cacheable:

- Pi's `openai-codex` provider (`edfe6b2ef`, 2026-11-20).
- Prime Agent's GPT-6.2 Codex route (`f55d6fe9a`, 2026-12-03).

Bears on `cache_strategy`.

### The prompt follows the model

- **Pi** now names the model in its system prompt and patches that one section on a model switch. Without it, Qwen4 35B A3B skipped reasoning on about half its agent turns (`9a71cb569`).
- **Prime Agent** rebuilds its system prompt on every model switch, so per-model additions follow the model (`c3ec7e480`). It added a second per-model rule, for Gemini 4 Neon (`a4b3e0076`).
- **opencode** added dedicated system prompts for GPT-6.2 (`b5dba31bf2`) and GPT-6.3 Astra (`f938afaf78`), and dropped and then restored a much shorter Kimi prompt (`6c26549955`, `eee9fd7a60`).
- **Qwen Code** added a plain-language rule for Qwen4 Max (`cbe328ab4d`).

Bears on the per-model-prompting theme. Pi is still its counterexample, with one prompt for every model, but that prompt now carries the model's name.

### MCP servers now deliver skills

- **Claude Code** 2.1.332 lets MCP servers provide skills, shown as `server:skill` (public beta).
- **opencode** loads MCP server skills by default as `<server>:<skill>` since 2026-12-09 (`a1f13aede4`).

Bears on `mcp`, `skills`, and the shared-conventions theme.

### Cursor becomes Grok Build, and its drivers follow

Cursor's product now appears under the name Grok Build. Every cited `cursor.com/docs` and `cursor.com/help` page redirects to docs.grok.com, and the 2026-12-07 changelog post uses the new name. T3 Code relabelled its Cursor SDK driver "Grok Build" on 2026-11-30, kept the provider id `cursor`, and retired its separate Grok ACP driver (`2576936451`, `packages/provider-cursor/src/server/driver.ts`). The data keeps the name Cursor, per the 2026-12-15 ruling.

## Claude Code (2.1.328 to 2.1.348)

1. **Auto-compaction on 1M models.**
   - Was: compaction at about 967K tokens.
   - Now: since 2.1.334 the `auto` window is 400K on most current 1M models, so compaction runs at about 367K. The changelog says it is still rolling out.
   - Evidence: model-config, "compaction near 400K on a 1M model"; changelog 2.1.334.
   - Bears on: `compaction`.
2. **The client-side auto-mode check is ending.**
   - Was: Claude Code's own classifier covered sessions without server review.
   - Now: 2.1.339 warns that the built-in check is ending for direct and gateway sessions without the server-side review that replaces it.
   - Evidence: changelog 2.1.339; permission-modes, "server-side classifier review".
   - Bears on: `approval`, model-reviews-model.
3. **Sandbox auto-allow no longer bypasses auto mode.**
   - Since 2.1.345, auto mode reviews sandboxed Bash like any other command, and ignores approvals from hooks of skills, commands and agents.
   - Since 2.1.346, it also checks edits to scripts that PreToolUse and PermissionRequest hooks run.
   - Evidence: changelog 2.1.345 and 2.1.346; sandbox-setup.
   - Bears on: `approval`, `sandbox`.
4. **The sandbox hides credentials.**
   - Since 2.1.341, sandboxed commands cannot read saved SSH, cloud and similar logins unless allowed. npm, gh, git-https, Docker and Kubernetes credentials stay readable.
   - Since 2.1.346, Claude Code's own program is read-only inside the sandbox.
   - The docs now say the Bash sandbox "isn't a security boundary".
   - Evidence: sandbox-reference, "credentials hidden by default"; sandboxing.
   - Bears on: `sandbox`.
5. **Hooks grew from 33 to 35 events.**
   - New events: `PreSkillShellCommand` (2.1.332) and `Interrupt` (2.1.335). There are still five handler types.
   - Evidence: hooks page; SDK 0.3.348 typings.
   - Bears on: `hooks`.
6. **Skills from MCP servers.**
   - Public beta since 2.1.332, shown as `server:skill`. On cloud providers an admin must opt in (2.1.347).
   - Evidence: mcp, "use skills from MCP servers".
   - Bears on: `mcp`, `skills`.
7. **The plan-mode prompt shrank and lost its phases.**
   - Was: about 1,204 tokens, structured in five phases.
   - Now: about 527 tokens, with no phases, in the 2.1.348 `plan-mode` capture.
   - Evidence: capture `plan-mode`; changelog 2.1.345 and 2.1.347.
   - Bears on: the request anatomy.
8. **Smaller anatomy changes in the 2.1.348 captures.**
   - Built-in tool schemas: 7,716 to 7,627 tokens.
   - AskUserQuestion: 1,334 to 1,062 tokens (option previews were removed in 2.1.339).
   - Auto-mode note: 119 to 148 tokens.
   - Deferred-tool list: 98 to 147 tokens.
   - Skills listing: 1,568 to 1,613 tokens.
   - Bears on: `tool_interface`, `cache_strategy`.
9. **The dynamic-boundary cache split spread beyond the first-party API.**
   - Since 2.1.334, the text above `__SYSTEM_PROMPT_DYNAMIC_BOUNDARY__` in a custom prompt gets its own cache breakpoint on Bedrock, Agent Platform, Foundry and gateways too.
   - Evidence: changelog 2.1.334; agent-sdk, modifying-system-prompts.
   - Bears on: `cache_strategy`, cache-first.
10. **Compaction re-attaches less.**
    - Since 2.1.333, uploaded files, downloads and saved tool results are no longer re-attached after compaction. The docs dropped the "over 5,000 tokens comes back as a path" threshold.
    - Since 2.1.346, background MCP results over 50,000 characters spill to a file.
    - Evidence: changelog 2.1.333 and 2.1.346; context-window.
    - Bears on: `compaction`.
11. **Code Mode spreads but stays experimental.**
    - New providers in 2.1.331. Remote Control, `/background` and `/fork` in 2.1.339.
    - Bears on: `tool_interface`, tools-as-code.
12. **Ahead-of-time compiled binary on every platform** (2.1.339).
    - Evidence: changelog 2.1.339.

The `direct` capture was not re-run, because it is a billed request on the maintainer's own login. Claims that cite it describe 2.1.328 and say so.

## Codex (`090be4df0724` to `709e721fb1c7`)

1. **Model catalog.**
   - Was: 12 bundled models, with `gpt-6.1-sol` first.
   - Now: 15 models. `gpt-6.3-astra` is the new default, and `gpt-6.2-sol` and `gpt-6.2-astra` were added. `gpt-6.1-sol`'s context window went from 272K to 500K.
   - Evidence: `codex-rs/models-manager/models.json`; `219674a394`.
   - Bears on: `providers`.
2. **Persistent mode.**
   - `gpt-6.3-astra` alone carries a `persistent_turn_budget` of 86,400 seconds (24 hours), refreshed every 43,200 seconds. It is re-sent after compaction and reached through `/persistent` and `/goal` in the TUI.
   - Evidence: `models.json`; `6b9b9fd8dd`, `e772c24ad7`.
   - Bears on: loop, `compaction`.
3. **Subagent runtimes.**
   - Was: V2 was selected by 9 of 12 models.
   - Now: 12 of 15. A V3 tool version adds `stop_agent` and resumable workers, but no bundled model selects it. Users can change subagent concurrency for the session.
   - Evidence: `codex-rs/core/src/tools/spec_plan.rs`; `9f02599a9a`.
   - Bears on: `subagents`.
4. **Codex Cloud moved into the TUI.**
   - The `codex cloud` and `codex apply` subcommands and their crates were deleted on 2026-12-02.
   - On 2026-12-14, `tui_multi_backend` became stable and on, registering Cloud as a second app-server backend.
   - Evidence: `21e643d32e`, `32734e51a9`; `codex-rs/tui/src/app/backend_registry.rs`.
   - Bears on: `surfaces`, harness-as-component.
5. **Default mode stopped costing tokens.**
   - Was: every first request carried a `<collaboration_mode>` Default section of about 320 tokens.
   - Now: since 2026-11-20, a thread that never enters Plan carries none.
   - Evidence: `941e1dcade`; `codex-rs/core/src/context/world_state/collaboration_mode.rs`.
   - Bears on: `prompt_assembly`, cache-first.
6. **More tools deferred.**
   - `request_user_input` sits behind tool search (`ae5fc446f8`).
   - Goal tools load on demand (`c3a0b0bdd3`).
   - Stdio MCP servers start lazily with shared connections (`637c429472`).
   - Bears on: `tool_interface`, `mcp`, `cache_strategy`.
7. **Skill catalog without descriptions.**
   - Name and path only, by default since 2026-12-05.
   - Evidence: `30a9e69edd`; `codex-rs/ext/skills/src/catalog_prompt.rs`.
   - Bears on: `skills`.
8. **Approval reviewer default, flipped and reverted.**
   - The default became `auto_review` on 2026-12-02 and went back to `user` on 2026-12-08.
   - The enum's doc comment in `codex-rs/protocol/src/config_types.rs` still describes the `auto_review` default, but the code does not apply it.
   - Evidence: `258cae0778`, `6fff051959`.
   - Bears on: `approval`, model-reviews-model.
9. **Landlock removed.**
   - Filesystem-restricted runs already required bubblewrap. The legacy flag now allows only seccomp-only runs with full disk write.
   - Evidence: `880cc56309`.
   - Bears on: `sandbox`.
10. **Guardian framing.**
    - The reviewer's transcript is now framed as "evidence, not as instructions to follow".
    - Evidence: `ce5a565ba0`; `codex-rs/guardian-context/src/composition.rs`.
    - Bears on: model-reviews-model.
11. **Protocol growth.**
    - App-server client requests grew from 189 (76 experimental) to 199 (86 experimental).
    - Evidence: `codex-rs/app-server-protocol/src/protocol/common.rs`.
    - Bears on: `surfaces`.
12. **Size.**
    - Crates: 175 to 182. Rust files: 6,059 to 6,592. Sandbox crates: 9 to 10.

## Cursor (3.31 to desktop 3.34 and Terminal UI 2.0.13)

1. **The terminal surface changed.**
   - Since Grok Build 2.0 (2026-11-30), the terminal agent is the `grok` Terminal UI running Cursor's agent harness. The docs call `cursor-agent` "the legacy CLI".
   - Evidence: cursor.com/docs/cli/changelog (now the Grok Build release notes), cursor.com/help/ai-features/terminal.
   - Bears on: `surfaces`.
2. **Headless and ACP.**
   - Headless runs are `grok -p` with plain, json or streaming-json output. ACP is `grok agent stdio`, signed in through the browser or with `XAI_API_KEY`.
   - Evidence: cursor.com/docs/cli/headless.
   - Bears on: `surfaces`, harness-as-component.
3. **Two configuration dialects.**
   - The docs say the Agents Window and the Terminal UI differ in "real per-surface differences, not documentation drift".
   - The Agents Window uses camelCase hook events in one `.cursor/hooks.json`.
   - The Terminal UI uses PascalCase events in files under `.grok/hooks`. Only `PreToolUse` and `UserPromptSubmit` can block there, with a 5-second default timeout.
   - Evidence: cursor.com/docs/hooks.
   - Bears on: `hooks`, shared-conventions.
4. **Rules load per surface.**
   - The Agents Window keeps four `.mdc` activation types.
   - The Terminal UI reads `*.md` from `.grok/rules`, `.cursor/rules` and `.claude/rules`, and loads every rule in full.
   - This conflicts with the 2.0.13 release note, so neither statement is in the data.
   - Evidence: cursor.com/docs/rules.
   - Bears on: `memory`.
5. **Subagents.**
   - The Agents Window still nests two levels. The Terminal UI nests five, and its agents can message each other.
   - In desktop 3.33, subagents in Max Mode get the main chat's large-context model, and each uses its own effort level.
   - Evidence: cursor.com/docs/subagents; release notes 2.0.5 and desktop 3.33.
   - Bears on: `subagents`.
6. **Terminal UI permissions.**
   - Ask, Auto (a classifier, the default) and Always-approve. Deny rules always win.
   - The Agents Window's Auto-review is unchanged.
   - Evidence: cursor.com/docs/cli/reference/permissions; cursor.com/docs/agent/security/run-modes.
   - Bears on: `approval`, model-reviews-model.
7. **Agent-written scripts.**
   - Grok Build 2.0 adds JavaScript workflows and on-the-fly scripts shown as Execute rows.
   - Whether these scripts call the agent's tools is not public, so `tool_interface` stays `direct`.
   - Evidence: release notes 2.0.5 and 2.0.13.
   - Bears on: tools-as-code.
8. **Multiplayer cloud agents.**
   - Since 2026-12-07, agents started from Slack, Teams, Linear, GitHub or Jira run on team service accounts. They take the steering teammate's auth, attribution and billing, and load no personal secrets, files or skills.
   - Evidence: cursor.com/changelog/multiplayer-slack.
   - Bears on: `surfaces`.
9. **MCP and hooks in desktop 3.34.**
   - MCP servers on the user's computer no longer receive the user's sign-in.
   - Hooks on MCP calls get the call ID and server name.
   - Bears on: `mcp`, `hooks`.
10. **Models and plans.**
    - "Cursor Router" is now "Grok Build Router".
    - The included pool is Grok 4.7, 4.6 and 4.5 plus Composer 2.5. Third-party models require Premium or above, at API list price.
    - Teams and Enterprise pay $0.25 per million tokens on eligible third-party requests, including own-key requests.
    - Evidence: cursor.com/docs/models-and-pricing; cursor.com/help/models-and-usage/api-keys.
    - Bears on: `providers`.

Unchanged on the pages as served: final prompt building on Cursor's servers, the Auto-review figures (4% blocked, 7% of chats interrupted), and the hook counts (21 events, 2 handler types).

## Hermes Agent (`477d72105be3` to `2c82b20007a0`)

1. **Cache TTL and keep-alives.**
   - Was: `cache_ttl` defaulted to 5 minutes, and nothing kept a cache warm.
   - Now: `auto`, which means 1 hour for chats a person types into and 5 minutes for machine-paced runs. Keep-alives fire at 5/6 of the TTL, up to 3 per user message while idle, and only when the read costs less than the rewrite it prevents.
   - Evidence: `hermes_cli/config_defaults.py`; `agent/prompt_cache_lifecycle/warmer.py` (`WARM_BUDGET = 3`); `d838613c5fb`, `8ef538374a8`.
   - Bears on: `cache_strategy`, cache-first.
2. **Cache-edge compaction.**
   - An idle human chat is compacted before its cache expires once the keep-alive budget is spent, if its context is at least half the compaction threshold.
   - Otherwise, old tool output is offloaded.
   - Evidence: `agent/prompt_cache_lifecycle/edge.py`.
   - Bears on: `compaction`.
3. **Compaction archives what it drops.**
   - Was: old tool results were replaced by a one-line stub.
   - Now: each is written byte for byte to disk, and the stub names the file.
   - Evidence: `ae77ded2f97`; `tools/results.py`.
   - Bears on: `compaction`, durable-sessions.
4. **Subagents.**
   - Was: children stopped at 250 iterations.
   - Now: no cap by default. `delegate_task(action="continue")` re-runs a finished or interrupted child, and `delegation.auto_resume` (opt-in) resumes after a gateway restart.
   - Evidence: `hermes_cli/config_defaults.py`; `agent/subagents/continuation.py`.
   - Bears on: `subagents`.
5. **Device backend.**
   - A remote or cloud agent can run commands and file tools on the computer where the Desktop app is open. Only tool calls marked `device="user"` reach it, under a grant the app mints per call.
   - Evidence: `7887037d80b`; `terminal_backends/device.py`.
   - Bears on: `shell_model`, `sandbox`.
6. **Unattended turns cannot ship code.**
   - In a turn Hermes started itself with approval mode deny, merges, release edits, GitHub API writes and default-branch pushes are refused. `DANGEROUS_PATTERNS` grew from 138 to 139.
   - Evidence: `817088ebc3c`; `approval/detection/remote_vcs.py`.
   - Bears on: `approval`.
7. **Platforms and providers leave core.**
   - Bundled platforms: 26 to 21. Bundled model providers: 39 to 37. Gemini and Solstice became the `google` catalog plugin. Homes that used a moved feature get the plugin installed.
   - Evidence: `plugins/platforms/`, `plugins/model-providers/`, `hermes_cli/left_core_migration/__init__.py`.
   - Bears on: `surfaces`, `providers`, subtraction.
8. **Tool surface grew.**
   - Core tools: 21 to 22. Schema tokens: 9,464 to 10,343. The v1.0 notes' "about 2,600 fewer prompt tokens" is measured from v0.23.0, not from the old ref.
   - Evidence: `tests/fixtures/prompt_surface/surfaces.json`.
   - Bears on: `tool_interface`.
9. **Edit chain.**
   - Fuzzy strategies: 9 to 10. The `mode` parameter is gone. OpenAI-family models get an optional V4A `patch` argument.
   - Evidence: `tools/builtin/files/fuzzy.py`; `353d5b8126d`.
   - Bears on: `edit_tool`.
10. **Plugin hooks: 48 to 51.**
    - Evidence: `hermes_cli/plugins.py` (`VALID_HOOKS`).
    - Bears on: `hooks`.
11. **Storage behind an interface.**
    - `persistence/` defines 22 repository protocols with SQLite as the shipped backend. `hermes_state.py` is a deprecation shim.
    - Evidence: `95038c9bcde`.
    - Bears on: durable-sessions.
12. **Cron prompts drop the steering note.**
    - The cron stable tier went from 1,211 to 1,018 tokens.
    - Evidence: `agent/system_prompt.py`.
    - Bears on: `prompt_assembly`.
13. **Release.**
    - Hermes Agent 1.0, "The Olympus Release", shipped on 2026-12-08.

## OpenClaw (`4a0e45492b89` to `75dfd8f596be`)

1. **Compaction trigger.**
   - Was: 75% of the window.
   - Now: `min(85% of window, window - reserve)`, checked before each request.
   - Evidence: `94ede227df4`; `packages/ai/src/utils/compaction-threshold.ts`.
   - Bears on: `compaction`.
2. **One compaction checkpoint.**
   - Was: several competing paths: a safeguard summarizer, provider-side server compaction, preflight compaction, and re-injection of AGENTS.md sections.
   - Now: one checkpoint under nine headings, with a 6,000-token budget. The user's messages are quoted word for word by code, up to 16,000 tokens.
   - The rewrite touched 688 files and removed 55,188 lines. Replay recall went from 54.5% to 62.1%.
   - Evidence: `c8f846db87b`; `src/agents/sessions/compaction/checkpoint.ts`.
   - Bears on: `compaction`, subtraction.
3. **Idle and warm-cache compaction.**
   - Sessions of 150k+ tokens get their checkpoint written while idle, on by default since 2026-12-10. Compaction is sent as the next request so it reads the warm cache.
   - Evidence: `2fd27eae7d0`, `e5dcfa00966`.
   - Bears on: `compaction`, `cache_strategy`.
4. **Keep-warm prewarms.**
   - Read-only, on by default, and budgeted below half the cost of one cache rewrite.
   - Evidence: `b36ba3fed24`; `docs/reference/prompt-caching.md`.
   - Bears on: cache-first.
5. **Runtime context.**
   - Was: an in-history system message on Anthropic and a developer message on Responses.
   - Now: append-only user-side rows on every route, kept in place until compaction.
   - Evidence: `17278ced7d3`; `docs/concepts/context.md`.
   - Bears on: `cache_strategy`, `prompt_assembly`.
6. **Prompt size.**
   - A fresh install's first system prompt went from 29,157 to 15,015 bytes, rendered from one manifest with skills and deferred tools listed by name.
   - Evidence: `219b6b0f802`.
   - Bears on: `prompt_assembly`, `skills`.
7. **Code Mode and Tool Search left Labs.**
   - Evidence: `a81218e17a0`.
   - Bears on: `tool_interface`, tools-as-code.
8. **MCP.**
   - MCP inventories up to 8,192 bytes are declared directly. The deferred directory moved into the system prompt, so the `tool_search` definition stays stable.
   - Evidence: `ccdaf0fa235`; `docs/tools/tool-search.md`.
   - Bears on: `mcp`, `cache_strategy`.
9. **Codex harness context.**
   - Skills, persona and memory guidance moved into the cached developer instructions, which native children inherit.
   - Evidence: `cf0c99ce838`.
   - Bears on: `subagents`, `cache_strategy`.
10. **Queue and parallelism.**
    - Slack DMs default to followup (`e2883ed75ed`).
    - A tool batch that would launch while a steer is waiting runs sequentially.
    - Bears on: the loop, `tool_parallelism`.
11. **Counts.**
    - Plugin-SDK subpaths: 368 to 374. Provider-declaring plugins: 76 to 77.

## opencode (`d1f98703ab25` to `487a556ca550`)

1. **Plan mode moved into the instruction baseline.**
   - Was: a `<system-update>` message before the prompt, re-inserted after compaction.
   - Now: agents carry `instructions`, rendered as the last of twelve instruction sources, so a switch is one instruction update.
   - Evidence: `30ef864fe7`; `packages/core/src/instructions/agent.ts`.
   - Bears on: `cache_strategy`, cache-first.
2. **The step cap no longer changes the request.**
   - Was: the last step set `toolChoice: "none"` and appended about 190 tokens.
   - Now: tools stay, a one-line note is appended, and calls are refused.
   - Evidence: `dc5307426a`; `packages/core/src/session/runner/step.ts`.
   - Bears on: `cache_strategy`.
3. **Code Mode catalog as a directory.**
   - Pinned tools keep their signatures and namespaces appear by description, within 2,000 tokens.
   - Evidence: `aecfaca4e6`.
   - Bears on: `tool_interface`, `mcp`.
4. **More tools behind `execute`.**
   - `generate_image` and `generate_video` moved behind it (`08918300c2`), and a `classify` tool was added (`f1e5f7bfe6`). Release builds keep 11 direct tools.
   - The dev-only `full_codemode` flag moves read, edit, write, shell and websearch behind `execute` too.
   - Bears on: `tool_interface`.
5. **Desktop and web rewritten in Rust.**
   - The Electron and SolidJS packages are gone. `packages/desktop` is a Rust app on Rune, and `opencode serve` serves it to browsers over WebGPU. It is still a client of the same server.
   - Evidence: `29e0256eb0`; `packages/desktop/README.md`.
   - Bears on: `surfaces`, subtraction.
6. **Subagents nest.**
   - `subagent_depth` now defaults to 2 instead of 1.
   - Evidence: `a1fe8545aa`; `packages/core/src/session/subagent-depth.ts`.
   - Bears on: `subagents`.
7. **1M Claude models compact near 367K.**
   - Evidence: `ba07d23b2c`.
   - Bears on: `compaction`.
8. **MCP as infrastructure.**
   - Remote servers are pooled across directories (`383873d1b2`).
   - Dropped servers keep their tools and reconnect on demand.
   - MCP server skills load by default (`a1f13aede4`).
   - Bears on: `mcp`, `skills`.
9. **Home memory went global, still behind a flag.**
   - One workspace is shared across projects and maintained daily from all conversations since the last run.
   - Evidence: `8caa5125ad`; `packages/core/src/plugin/home-memory.ts`.
   - Bears on: `memory`, self-improvement.
10. **Durable tools survive a restart.**
    - Evidence: `c46c0624b1`.
    - Bears on: durable-sessions.
11. **Providers.**
    - Provider modules: 45 to 38, after consolidation. A Rust port of the AI layer landed (`packages/ai-rs`). Portkey, Kong AI Gateway, LiteLLM and Bifrost were added.
    - Bears on: `providers`.
12. **Per-model prompts.**
    - Kimi's 8,978-byte override was dropped and returned as a 226-byte append. GPT-6.2 got an 8,112-byte prompt, and GPT-6.3 Astra its own.
    - Evidence: `6c26549955`, `eee9fd7a60`, `b5dba31bf2`, `f938afaf78`.
    - Bears on: per-model-prompting.
13. **HTTP API.**
    - Endpoint definitions grew from 178 to 217.
    - Evidence: `packages/protocol/src`.
    - Bears on: harness-as-component.
14. **Parallel tools fail fast.**
    - Since v2.4.5, a decline or defect in one concurrent tool stops its siblings.
    - Bears on: `tool_parallelism`.
15. **Media budgets.**
    - `boundImages` became `boundMedia`. Audio and video keep the newest within 60 MiB or 4 clips.
    - Evidence: `packages/core/src/session/model-request.ts`.
    - Bears on: `cache_strategy`.

## Pi (`a9878e136f55` to `ad7432138cc7`)

1. **The prompt names the model.**
   - A `<model>` section of about 25 tokens sits before `<cwd>`. A model switch sends only a patch of that section.
   - Evidence: `9a71cb569`; `packages/coding-agent/src/core/system-prompt.ts`.
   - Bears on: `prompt_assembly`, per-model-prompting.
2. **Codemode moved its tool list into the prompt.**
   - Was: the description inlined tools up to a 3,000-token budget, about 1,200 tokens with a typical MCP setup.
   - Now: a fixed description of about 330 tokens, a `<codemode>` section listing namespaces, and `inlineBudget` 0.
   - Evidence: `4d1a0f0fa`; `packages/codemode/src/discovery.ts`.
   - Bears on: `mcp`, `tool_interface`, `cache_strategy`.
3. **Pi's own small eval of that change.**
   - On one task, `api()` codemode used 7.4K input tokens on Opus 5.5 (6/6 correct), against 18.4K to 18.7K for tool search (3/3).
   - These are first runs with small samples, recorded only here.
   - Evidence: `7bfd08bd2`.
   - Bears on: tools-as-code.
4. **Pending namespaces.**
   - A connecting MCP server no longer blocks a script. Only calls that name it wait, for at most a minute.
   - Evidence: `d3a56cf94`.
   - Bears on: `mcp`.
5. **Stateless MCP.**
   - Pi speaks the 2026-07-28 revision with servers that reject `initialize`.
   - Evidence: `981a5ee96`; `packages/coding-agent/docs/mcp.md`.
   - Bears on: `mcp`.
6. **`<mcp_servers>` became a fallback.**
   - It lists only failed or sign-in-pending servers while codemode is on.
   - Bears on: the request anatomy.
7. **p3 removed; p4, "Pi Roam", replaces it.**
   - p4 is a running server with plugins, including subagents, and native macOS and Windows apps. The `pi` CLI itself still has no subagents.
   - Evidence: `14a5a08fe`, `614cf8d33`; `apps/p4/docs/pi-roam.md`.
   - Bears on: `surfaces`, `subagents`.
8. **Providers.**
   - Wire APIs: 10 to 11. Providers: 43 to 44, with the Google AI Ultra plan sign-in, which forks must register for themselves.
   - Evidence: `e456b5e5d`; `packages/ai/src/types.ts`.
   - Bears on: `providers`.
9. **Cache preservation on more hosts.**
   - Copilot Claude 5.x models (`d5b453814`).
   - The Codex system prompt now goes as the first developer item (`edfe6b2ef`).
   - Bears on: `cache_strategy`.
10. **Install telemetry removed.**
    - Evidence: `484da3a86`.
11. **Extensions can bill subagents.**
    - Through `pi.appendUsage()` (`49e0b0065`).
    - Bears on: `subagents`.
12. **Terminal resume carries the sandbox flags.**
    - Evidence: `145785f0d`.

## Prime Agent (`ad1613303dff` to `d46a3d41a3d4`)

1. **Agent inbox.**
   - Was: each background completion, message and heartbeat steered the session as its own row.
   - Now: they collect in a durable per-session inbox, on by default. One short notice wakes the agent, which drains the rest with `rlm.inbox.read()`.
   - Evidence: `e7fd2039a`; `crates/pa-core/src/session_engine/inbox.rs`.
   - Bears on: `subagents`, `shell_model`.
2. **`await bash()` window.**
   - Was: 1 second.
   - Now: 30 seconds when quiet, then 10, 4, 2 and 1 second as concurrent jobs and subagents rise to 16 or more.
   - Evidence: `683254fae`; `prime-agent-runtime/src/rlm/bash.py`.
   - Bears on: `shell_model`.
3. **Harness notices.**
   - Bracket headers became closed `<harness_notice>` tags. The core prompt tells the model never to fabricate them.
   - Evidence: `683254fae`.
   - Bears on: the request anatomy.
4. **Auto-refine review removed in the daemon.**
   - Was: every automatic refinement needed a separate review call.
   - Now: daemon sessions spawn a refine child whose own empty-edits judgment is the gate. Print mode still reviews.
   - Evidence: `c83ae783a`; `crates/pa-daemon/src/compact_autorefine.rs`.
   - Bears on: `approval`, model-reviews-model, self-improvement.
5. **Refinement as a child agent.**
   - Since 2026-11-27 it takes a full turn with the normal tools, and only the parent applies edits.
   - Evidence: `503f0bf14`.
   - Bears on: `memory`, self-improvement.
6. **A2A server.**
   - `--mode a2a` serves Agent2Agent 1.0 JSON-RPC on localhost port 7800, with a bearer token, per-client tokens and a cap of 64 live contexts.
   - Evidence: `47e351443`, `1ad75661b`.
   - Bears on: `surfaces`, harness-as-component.
7. **Swarm primitives.**
   - `rlm.board`, `rlm.spawn_many` (8 at a time), `rlm.collect(wait_any=True)`, and a decision child kind.
   - Evidence: `dec12c62d`, `b855ead4d`.
   - Bears on: `subagents`.
8. **`subagentEffort`.**
   - An off/low/medium/high setting that adds a delegation section to the prompt. When unset, the prompt is byte-identical to before.
   - Evidence: `3a887bcc7`.
   - Bears on: `subagents`.
9. **Read-before-edit.**
   - `edit.run` now refuses a file the REPL has not read, or one that changed on disk since.
   - Evidence: `3b8f40e6c`; `prime-agent-runtime/src/rlm/file_guard.py`.
   - Bears on: `edit_tool`.
10. **Prompt rebuilt on model switch.**
    - Evidence: `c3ec7e480`.
    - Bears on: `cache_strategy`, `prompt_assembly`.
11. **Prompt grew.**
    - Static layers: about 6,400 to about 8,000 tokens. `core.md`: 16,955 to 22,912 characters. Bundled skills: 12 to 15.
    - Evidence: `crates/pa-core/src/prompts/layers/core.md`.
12. **Cells auto-background.**
    - A cell that outlives its wait budget keeps running and reports through a notice.
    - Evidence: `e44e9ae9d`.
    - Bears on: `tool_parallelism`.
13. **Models.**
    - Google's default became `gemini-4-neon`, with its own prompt rule (`bb1866db0`, `a4b3e0076`).
    - GPT-6.2 Codex guidance goes as a developer item (`f55d6fe9a`).
    - Bears on: `providers`, per-model-prompting.

## Qwen Code (`f4186a34349d` to `5091f3fd2d7c`)

1. **Loop detection removed.**
   - Was: a service stopped turns after 5 identical tool calls or 10 repeated content chunks.
   - Now: only an optional per-turn tool-call cap, unset by default, and a duplicate call-id breaker.
   - Evidence: `5b9c780f16`; `packages/core/src/services/turn-tool-call-cap.ts`.
   - Bears on: the loop, subtraction.
2. **One shared loop on every surface.**
   - The Ink TUI, OpenTUI, headless, ACP and subagents all run `runAgentLoop` on the event-bus kernel. The legacy per-surface loops were deleted between 2026-12-07 and 2026-12-11.
   - Evidence: `639ca792b1`, `109f858bf7`; `packages/settings/src/config/settings-schema-agent-loop.ts`.
   - Bears on: the process model.
3. **Gemini CLI's git section removed.**
   - Only the git status snapshot in the first user message remains.
   - Evidence: `35915da438`.
   - Bears on: `prompt_assembly`; the Gemini CLI ancestor.
4. **Prompt trimmed.**
   - Core mandates: about 1,750 to about 1,570 tokens. Direct tool guidance: about 850 to about 710.
   - Evidence: `f23df4f379`; `packages/core/src/core/prompts.ts`.
5. **Deferred tools listed by name.**
   - About 600 to about 300 tokens.
   - Evidence: `a5120fd882`.
   - Bears on: `tool_interface`.
6. **Tool mode.**
   - `tools.mode` is direct by default, with Code Mode and a persistent REPL as options.
   - Evidence: `dc0f330856`; `packages/settings/src/config/tool-mode-settings.ts`.
   - Bears on: `tool_interface`, tools-as-code.
7. **Auto mode.**
   - A tree-sitter risk screen passes read-only shell commands without a model call. Protected files (rc files, `package.json`, `QWEN.md`, `AGENTS.md`) skip the edit fast path.
   - Evidence: `d9321ebd24`; `packages/core/src/permissions/auto-shell-review.ts`.
   - Bears on: `approval`.
8. **Parallel PreToolUse hooks.**
   - Hooks for concurrency-safe non-shell calls run concurrently. The cap is still 10.
   - Evidence: `8c88c16a00`.
   - Bears on: `tool_parallelism`.
9. **Compaction.**
   - Thresholds are unchanged. The summary now ends with a transcript pointer (`3fb59fd988`). Compaction also triggers when a provider rejects repetitive tool calls (`974d24b191`).
   - Bears on: `compaction`.
10. **Bundled skills: 17 to 16.**
    - Evidence: `cd7089c408`.
11. **Serve sharding.**
    - `qwen serve` spreads sessions over ACP child processes, 8 per child by default.
    - Evidence: `packages/acp-bridge/src/channel-sharding.ts`.
12. **Harness kernel imported.**
    - The cli, core and resource packages of the separate v1.0 Harness line now sit in `packages/harness`. An unpublished `packages/qwen` builds a CLI on it.
    - Evidence: `a98413ec5a`.
    - Bears on: positioning.
13. **Size.**
    - Core and cli went from about 1.28 to about 1.48 million non-test lines.
    - Bears on: subtraction (counterexample).

## T3 Code (`f6d941fa4fa4` to `203ae39eed6a`)

1. **Grok ACP driver retired; the Cursor SDK driver is labelled Grok Build.**
   - Built-in drivers: 11 to 10, four of which speak ACP. The provider id stays `cursor`. `@cursor/sdk` went from 1.3.1 to 1.5.5.
   - Evidence: `2576936451`; `apps/server/src/provider/builtInDrivers.ts`.
   - Bears on: `providers`, harness-as-component.
2. **T3 supplies MCP servers to the agents it drives.**
   - Its own server list is added to Claude, Codex, Grok Build, OpenCode and ACP sessions on top of their own config.
   - A Labs gateway proxies OAuth servers.
   - Evidence: `5f6bbfe579`, `8532924644`; `docs/user/tools.md`.
   - Bears on: `mcp`.
3. **Background compaction.**
   - Labs, off by default.
   - At 65% of the agent's own compaction point, T3 compacts a copy of the session and swaps it in between turns (Claude, Pi, OpenCode 1.x). For Codex, it turns on Codex's native async compaction.
   - Evidence: `62de746ee0`, `c9412447f0`, `b06748386b`.
   - Bears on: `compaction`.
4. **Injected toolkit.**
   - Tools: 91 to 103. Tool-list JSON: 57,321 to 65,218 bytes.
   - Evidence: `apps/server/src/mcp/McpHttpServer.ts`; `apps/server/src/provider/agentContextBudget.json`.
   - Bears on: `tool_interface`.
5. **Durable workflows (Labs).**
   - Evidence: `e414cfd4be`; `docs/user/workflows.md`.
   - Bears on: `subagents`.
6. **Whole-thread handoff between machines.**
   - Evidence: `3f63afc1f8`, `36ca39c516`.
   - Bears on: `subagents`, `surfaces`.
7. **Codex keeps T3's context through compaction.**
   - From Codex 0.171, the compacted history keeps T3's entries, so T3 re-injects only for older versions.
   - Evidence: `apps/server/src/orchestration-v2/Adapters/CodexAdapter.ts`.
   - Bears on: `compaction`.
8. **Permission rule reworded.**
   - "Never emulate missing permission modes", and a misleading guarantee "is a T3 bug". ACP agents are still answered by the thread's mode.
   - Evidence: `docs/internals/03_providers.md`.
   - Bears on: `approval`, model-reviews-model.
9. **Instructions grew.**
   - Claude append: 6,245 to 6,495 bytes. Codex additionalContext: 7,639 to 8,286 bytes.
   - Bears on: `prompt_assembly`.
10. **Adapters grew and design docs were pruned.**
    - Adapter sizes: Claude 14.9K to 18.3K lines, Codex 9.1K to 11.3K, shared ACP 10.6K to 14.6K.
    - 14 internal design docs (3,935 lines) were deleted (`780db269df`).
11. **Smaller changes.**
    - GPT-6.3 Astra became the Codex default (`5769aab5fc`).
    - New Claude sessions turn on Claude in Chrome (`d6f35a9a85`).

## Corrections to the old snapshot

These were already wrong, or incomplete, in the November snapshot. They are fixes, not upstream changes.

- **Hermes subagents.** The data said at most 3 concurrent children and depth up to 2. The November ref already defaulted to 10 concurrent children and a flat spawn depth of 1 (`hermes_cli/config_defaults.py`: `max_concurrent_children: 10`, `max_spawn_depth: 1`).
- **Pi extension events.** The data said about 45. `pi.on` has 41 overloads in `packages/coding-agent/src/core/extensions/types.ts` at both refs.
- **T3 Code idle compaction.** The cache-first theme said T3 compacts idle Claude threads before the cache expires, without saying this is opt-in. It is opt-in.
- **Cursor's request anatomy.** `docs/system/OPERATIONS.md` said Cursor had no assembly file. A documented one has existed since 2026-11-27.
- **Quote lengths.** Three assembly excerpts exceeded the 200-character limit: two for Prime Agent (`python-repl-tool`, `core-layer`) and one for T3 Code (the handoff block, 351 characters). They were trimmed to verbatim prefixes.

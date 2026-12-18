# Pi (pi-mono, earendil-works/pi): harness analysis

## Refresh 2026-12-15

The data was re-checked at `ad7432138cc7` (2026-12-15): 13,883 commits, 5,855 of them since the ref below, and seven releases from `v1.6.0` (2026-11-20) to `v1.10.0` (2026-12-11). The report body below is left as written at `a9878e136`. These figures and statements in it are superseded:

- **Version and size.** The workspaces release at 1.10.0, not 1.5.2. `packages/ai/src` is about 31.5k lines (was 29.1k), `agent-session.ts` 4,640 lines (was 4,580), `system-prompt.ts` 249 (was 228), `docs/extensions.md` 3,410 (was 3,367). `agent-loop.ts` is unchanged at 952.
- **System prompt (§5, §13, §15).** A `<model>` section now sits between `<skills>` and `<cwd>`: "You are powered by the model …", with id and provider, updated by a section patch on a model switch (`9a71cb569`, v1.9.1). Pi added it because Qwen4 35B A3B skipped reasoning on about half its agent turns without it. Reconstructed with the four default tools, the prompt is about 304 words and 590 tokens (chars / 4), not ~290 words and ~550 tokens.
- **Codemode and MCP (§4, §7).** Scripts now look tools up with `api()` (`4d1a0f0fa`, v1.9.0). The codemode tool's description is fixed and about a third as long; the callable tools and every connected MCP server are listed as namespaces in a `<codemode>` prompt section, and `codemode.inlineBudget` defaults to 0 (was 3,000). The `<mcp_servers>` section keeps only servers that failed or need a sign-in. A server still connecting is a pending namespace, and only the calls that name it wait (v1.10.0). Pi also speaks the stateless MCP `2026-07-28` revision (`981a5ee96`, v1.8.0).
- **Providers (§11, §13, §15).** `KnownApi` has 11 wire APIs (adds `google-interactions`, for the Google AI Ultra plan sign-in) and `KnownProvider` 44 members (adds `google-ai-ultra`). GPT-6.2 Sol is the default model of the `openai`, `azure` and `openai-codex` providers.
- **Hooks (§7, §15).** `pi.on` has 41 event overloads in `extensions/types.ts`, at both refs; "~45" overstated it. New APIs: `pi.appendUsage()` (subagent usage in session cost) and `pi.registerPendingNamespace()`.
- **Platform apps (§2, §8, §10, §12).** `apps/p3` was removed on 2026-12-04 (`14a5a08fe`). Its successor `apps/p4`, "Pi Roam", started from a copy of p3 on 2026-11-29 (`614cf8d33`) and has native shells in `apps/p4-mac` and `apps/p4-windows`, plus a built-in `plugins/subagents`. p3's slice briefs and its `agents` plugin plan cited in §8 no longer exist. p2 remains, still marked experimental.
- **Telemetry (§11).** Install telemetry (`/api/report-install`, `enableInstallTelemetry`, `PI_TELEMETRY`) was removed in v1.7.0 (`484da3a86`).

**Correction (2026-12-15).** The figure below was superseded when the data was re-checked against source at the recorded ref. The report body is left as written.

- Report says about 37 named providers; source at the recorded ref shows 43 members of `KnownProvider` in `packages/ai/src/types.ts`.

Source: [earendil-works/pi](https://github.com/earendil-works/pi) at `a9878e136` (2026-11-16). All paths below are relative to that root. 8,028 commits, 334 tags, latest release `v1.5.2` (2026-11-10).

## 1. Identity

- **Maker:** Mario Zechner (badlogic/libGDX author; 4,565 commits), with Armin Ronacher (1,181 commits, who built Chord, codemode and MCP), plus David Brailovsky, Christian Klotz, Cristina Poncela Cubeiro and others. Ownership moved to **Earendil Works** in April–May 2026: an in-app "Earendil startup announcement" on 2026-04-08 (`6d2d03dcc`), then the npm scope moved from `@mariozechner/*` to `@earendil-works/*` on 2026-05-07 (`3e5ad67e0`, `551385e40`).
- **Language/runtime:** TypeScript, ESM, Node ≥ 22.19, written in **erasable-only TS** so Node can run it in strip-types mode (AGENTS.md bans `enum`, `namespace` and parameter properties). Bun is used to build standalone binaries. There is a Nix flake. The one non-TS component is a small Rust daemon in `packages/env` for remote execution.
- **Size (TS LOC under `src/`):** coding-agent 78.8k, chord 67.0k, durable 35.8k, ai 29.1k, tui 20.1k, schema 4.9k, mcp 4.8k, codemode 3.1k, env 2.6k, **agent-core only 2.5k**, telemetry 1.6k, evals 1.4k. The experimental `apps/p2` app is 166k.
- **Lineage:** it started on 2025-08-09 (`a74c5da11`) as a "collection of tools for managing LLM deployments and building AI agents": `pi-tui`, `pi-agent`, and `@mariozechner/pi`, which was then a **CLI for vLLM on GPU pods**. That pods CLI is where the name comes from. The coding agent came later (2025-10-17). **Prime Agent** (Prime Intellect, "a self-improving RLM harness") is a fork that was later ported to Rust. Pi's README calls **OpenClaw** "a real-world integration".
- **Positioning (README):** "Pi is a minimal, extensible agent harness that you can make your own… Pi ships with powerful defaults but skips features like sub-agents and plan mode. Ask Pi to build what you want, or install a package that does it your way."

## 2. Architecture map

The npm workspaces all release in lockstep at the same version (1.5.2). The build order in the root `package.json` gives the layering: telemetry → schema → chord → tui → codemode → mcp → ai → durable → env → agent → coding-agent.

**Component → depends on** (from each `package.json`; usable as a box diagram):

| Component | Path | Depends on | Role |
|---|---|---|---|
| pi-telemetry | `packages/telemetry` | none | vendor-neutral telemetry contracts |
| pi-schema | `packages/schema` | none | JSON Schema builders and validation without `eval` (2026-10-31) |
| pi-ai | `packages/ai` | schema, telemetry | unified multi-provider streaming LLM API, model catalog, OAuth, cost |
| pi-agent-core | `packages/agent` | ai, schema | the provider-agnostic agent loop (`agent-loop.ts`), the `Agent` class with queues |
| pi-tui | `packages/tui` | none | terminal UI with differential rendering and CSI 2026 synchronized output |
| pi-codemode | `packages/codemode` | none | QuickJS-in-WASM sandbox where model-written JS calls injected tools |
| pi-mcp | `packages/mcp` | none | MCP client (stdio and streamable HTTP) |
| **pi-coding-agent** | `packages/coding-agent` | agent-core, ai, codemode, mcp, tui | the `pi` CLI: tools, sessions, compaction, extensions, modes |
| chord | `packages/chord` | schema, telemetry | object runtime across processes with plugin hot reload (Armin, 2026-08-28) |
| pi-durable | `packages/durable` | chord, ai, codemode, schema, telemetry | crash-durable conversation/task harness (formerly "Pico") |
| pi-env | `packages/env` | chord, durable | remote execution environments over SSH (Rust daemon) |
| pi-evals | `packages/evals` | none | vitest eval harness |
| apps/p2, apps/p3 | `apps/` | chord, durable, … | p2 ("Pi Mobile") is a self-hosted web/TUI prototype; p3 is its successor, built in slices |

Two stacks now live in the repo:

1. **The classic CLI stack:** `ai → agent-core → coding-agent (+tui, mcp, codemode)`. This is what `pi` ships.
2. **The new platform stack:** `chord → durable → env → apps/p2|p3`. It is a durable, multi-process, multi-device "one Pi per person" server, and it is what most commits since September 2026 have been about.

Removed packages (pods, mom, web-ui, proxy) are covered in §10 and §12.

**Process model (the CLI):** one Node process. The TUI, the agent loop and every extension run in that process, and extensions get full process privileges. Child processes come from four places:

- each `bash` call (spawned `detached` as its own process group, so a timeout can kill the whole tree);
- MCP stdio servers;
- codemode scripts, which run in a worker thread holding a QuickJS VM;
- subagents built by extensions, which spawn separate `pi --mode json -p --no-session` processes.

**Modes** (`packages/coding-agent/src/modes/`): `interactive/` (TUI), `print-mode.ts` (`-p`), `json-event.ts` (`--mode json`, an event stream as JSONL), and `rpc/` (`--mode rpc`, JSONL commands on stdin with responses and events on stdout, plus a typed `RpcClient`). The **SDK** is `createAgentSession()` in `src/core/sdk.ts`. All four surfaces share `AgentSession` (`src/core/agent-session.ts`, 4,580 lines).

## 3. The agent loop

Core file: `packages/agent/src/agent-loop.ts` (952 lines). Wiring: `packages/agent/src/agent.ts` (`Agent`) and `packages/coding-agent/src/core/agent-session.ts` (`AgentSession`). The loop works on an extensible `AgentMessage` union and converts to provider `Message[]` only at the LLM boundary.

1. **Input.** `AgentSession.prompt()` expands prompt templates and skill commands, emits the extension `input` event (which can transform or handle the input), and checks whether compaction is needed before submission. It then calls `Agent.prompt()`. If a run is already active, the call throws: "Agent is already processing a prompt. Use steer() or followUp()…" (`agent.ts`).
2. **Start.** `agentLoop()` → `runAgentLoop()` calls `declareToolChanges()`. This diffs the tools that can actually execute against the tools the transcript has declared so far. Any difference becomes a `role: "system"` message carrying `toolsAdded`/`toolsRemoved`, so tool loadout changes live **in the transcript**. It then emits `agent_start` and `turn_start`.
3. **Outer/inner loop** (`runLoop`). The outer `while(true)` handles follow-ups. The inner loop runs `while (hasMoreToolCalls || pendingMessages.length > 0)`. Before every turn after the first, it calls `config.prepareNextTurn()`. `AgentSession` uses this hook for **between-turn compaction** and model or thinking switches. After it, the loop polls steering again.
4. **Inject queued messages.** Prepared and steering messages go into the context. Then `config.prepareRequest()` can swap the context, model or thinking level per request.
5. **Prompt assembly and model call** (`streamAssistantResponse`): `transformContext()` (extension `context` event) → `convertToLlm()` (`coding-agent/src/core/messages.ts`) → `normalizeContext()` → per-request API-key resolution (OAuth expiry) → `streamFn(...)`, defaulting to pi-ai's `streamSimple`.
6. **Streaming.** pi-ai yields `start`, `text_*`, `thinking_*`, `toolcall_start/delta/end`, and `done/error`. The partial assistant message is updated in place and re-emitted as `message_update`. Tool-call arguments stream as partial JSON, which a best-effort salvage parser finalizes.
7. **Stop checks.** `stopReason` `error` or `aborted` ends the run immediately. On `stopReason === "length"` (output truncated), `failToolCallsFromTruncatedMessage()` **refuses to execute every tool call in that message**: "its arguments may be truncated. Re-issue the tool call…".
8. **Tool execution** (`executeToolCalls`): **parallel by default**; the whole batch goes serial if `config.toolExecution === "sequential"` or any called tool has `executionMode: "sequential"`. Preflight is sequential (`prepareToolCall`: lookup → `prepareArguments` → schema validation → `beforeToolCall`, i.e. the extension `tool_call` event that can block or mutate), then execution runs under `Promise.all` and results are appended **in call order**. Same-file writes are serialized by `withFileMutationQueue` (keyed by realpath).
9. **Result injection.** `afterToolCall` (the extension `tool_result` event, which can rewrite results) runs, then a `ToolResultMessage` per call is pushed. A batch **terminates** the run only if *every* result has `terminate: true`, for example a blocked call that returned `terminate`.
10. **Turn end.** `config.finishTurn()` can return `{action: "end" | "continue"}`. Then `turn_end` fires, and steering is polled again.
11. **Stop condition.** There are no more tool calls and no steering. The loop then checks **follow-up** messages, which re-enter the inner loop, or an explicit continuation decision. Otherwise it emits `agent_end`.
12. **Queues.** `Agent.steer()` delivers its message *after the current assistant turn*, mid-run. `Agent.followUp()` delivers its message *after the agent would otherwise stop*. Each queue has a `QueueMode` of `"one-at-a-time"` (the default, in `settings-defaults.ts`) or `"all"`. The split dates to `d0a4c3702` (2026-01-02).
13. **Interruption.** `Agent.abort()` aborts the run's `AbortController`. Tool calls that have not started get "Operation aborted" results, so every call still gets a result (fix for #9986), and queued messages return to the editor. Two recovery paths follow a run: a provider context-overflow error, or an early `length` stop, gets **one compact-and-retry** attempt. The abandoned attempt is hidden from model context through `context_edit` omission entries, not deleted. Generic retries default to `maxRetries: 3`, `baseDelayMs: 2000`.

## 4. Tools

**Built-in tools** (`packages/coding-agent/src/core/tools/`, 4,090 lines):

- On by default: `read`, `bash`, `edit`, `write` (`normalizeBuildSystemPromptOptions` defaults to these four).
- Opt-in: `grep`, `find`, `ls`, `powershell`, plus `codemode` and `tool_search`. The last two are activated automatically when MCP servers use the `codemode` or `deferred` exposure.
- Selection is via `--tools`, `+name/-name` deltas, `--exclude-tools`, `--no-builtin-tools`, or the `defaultTools` setting.

**Definition format:**
- Tools use **TypeBox** schemas (`import { Type } from "typebox"`) wrapped as `ToolDefinition`. Each definition has `name`, `label`, `description`, `parameters`, `execute(toolCallId, params, signal, onUpdate, ctx)`, and optionally `promptSnippet` (one line in the system prompt's `<tools>`), `promptGuidelines` (bullets merged into `<rules>`), `prepareArguments` (a legacy-shape shim), `executionMode`, `replay: "never"|"safe"` (for durable recovery), `outputSchema`, `renderShell`, and TUI renderers.
- Core type: `AgentTool` in `packages/agent/src/types.ts:478`.
- **Each tool has a pluggable `*Operations` interface** (`EditOperations`, `BashOperations`, …) "to delegate … to remote systems (for example SSH)". This is how the Gondolin micro-VM extension and pi-env redirect tools without forking them.

**Edit strategy** (`edit.ts`, `edit-diff.ts`):
- Exact-text replacement with **multiple disjoint edits per call**: `{path, edits: [{oldText, newText}]}`. Every `oldText` must be unique in the *original* file (not applied incrementally) and must not overlap the others.
- If the exact match fails, `fuzzyFindText()` retries on a normalized view (NFKC, trailing whitespace stripped, Unicode quotes and dashes mapped to ASCII). Replacements are mapped back so CRLF and BOM survive.
- The edit tool requests `constrainedSampling: { type: "json_schema", strict: "prefer" }`.
- It returns both a display diff and a unified patch. There is no patch/diff-apply tool. `write` is for new files or full rewrites ("Use write only for new files or complete rewrites").

**Shell model:** a fresh process per call (`bash -c`, or the command via stdin), so **no persistent shell state**. The cwd is the session cwd and there is **no default timeout** (the model may pass `timeout` in seconds). On timeout, the whole process group is killed, including background children holding the pipes. Session details are exposed through `PI_*` env vars. User `!cmd` shell commands go through the same executor and emit the `user_bash` event. Historically there was "No background bash. Use tmux."

**Output truncation** (`truncate.ts`):
- `DEFAULT_MAX_LINES = 2000`, `DEFAULT_MAX_BYTES = 50KB`, whichever is hit first.
- bash keeps the **tail** and saves the full output to a temp file whose path goes into the result (`full_output_path`). read keeps the head and supports offset/limit.
- grep: 100 matches by default, lines capped at 500 chars. find: 1000 results. ls: 500 entries.
- Codemode output defaults to 10,000 tokens, keeping head and tail, with the full text saved to a temp file.

## 5. Context engineering

**System prompt** (`packages/coding-agent/src/core/system-prompt.ts`, 228 lines): deliberately tiny. Rendered with the four default tools and no AGENTS.md/skills, it is **~290 words, ~2.2 KB, roughly 550 tokens**; I reconstructed it from the source. It is built as **named, XML-tagged sections**:

- `preamble`: "You are a coding assistant running inside pi, a coding agent harness. Help users inspect files, run commands, and modify code."
- `<tools>`: one line per tool from `promptSnippet`, then "Additional tools may be available."
- `<rules>`: tool-contributed guidelines plus "Be concise in your responses" and "Show file paths clearly when working with files".
- `<docs>`: absolute paths to Pi's *own* README, docs and examples, so **the agent can read its own documentation to extend itself**.
- `<addendum>` (APPEND_SYSTEM.md), `<project_context>`, `<skills>`, `<cwd>`, then any extension-defined sections.

`.pi/SYSTEM.md` replaces the preamble, and a `before_agent_start` handler can force a whole prompt. Sections are stored as `SystemMessage.sections` in the transcript. Later changes are written as **patches** (`diffSystemPromptSections`, where `null` removes a section) instead of rewriting the leading prompt.

**AGENTS.md discovery** (`resource-loader.ts: loadProjectContextFiles`):
- Pi first loads the global `~/.pi/agent/` context file, then walks **from cwd up to `/`**.
- In each directory it takes the first match among `AGENTS.override.md`, `AGENTS.md`, `AGENTS.MD`, `CLAUDE.md`, `CLAUDE.MD`. Files are ordered root-first, wrapped in `<project_instructions path=…>`.
- A linked git worktree nested inside the main repo does not load the main repo's copy as well (`findShadowedContextFile`).
- Context files load **regardless of project trust** (security.md).

**Compaction** (`src/core/compaction/compaction.ts`; doc `docs/compaction.md`):
- **Trigger:** `contextTokens > contextWindow − reserveTokens`, with `reserveTokens = 16384`. It is checked before a prompt, **between turns** (in `prepareNextTurn`, after tool results are appended), and after a run (overflow or `length` recovery, one retry). Manual `/compact [instructions]` is also available.
- **Algorithm:**
  1. Walk backward accumulating token estimates until `keepRecentTokens = 20000`; cut on a user/assistant/bashExecution/custom message, never a tool result.
  2. Serialize the older span to `[User]: … [Assistant tool calls]: …` text (thinking dropped, tool results cut to 2,000 chars) and summarize it into a structured checkpoint: Goal / Constraints & Preferences / Progress (Done / In Progress / Blocked) / Key Decisions / Next Steps / Critical Context, plus cumulative `<read-files>`/`<modified-files>`.
  3. A single over-budget user span ("split turn") gets a second prefix summary that is merged in; repeated compactions update the `<previous-summary>` iteratively. Summary requests skip prompt-cache writes.
- **Non-destructive:** a `CompactionEntry {summary, firstKeptEntryId, tokensBefore, usage, details}` is *appended*. Raw history stays in the file, and the context is rebuilt as summary + entries from `firstKeptEntryId` on.
- Extensions can cancel or replace compaction via `session_before_compact` (examples: `custom-compaction.ts`, `trigger-compact.ts`).

**Branching session tree:** entries carry `id`/`parentId`. `/tree` moves the leaf to any earlier entry, and the abandoned branch stays in the same file. On navigation Pi offers a **branch summary** (`branch-summarization.ts`). It finds the common ancestor, summarizes the abandoned path newest-first within a budget, and appends a `BranchSummaryEntry` at the new position.

**Prompt caching:**
- pi-ai sets Anthropic `cache_control` with `cacheRetention` and session-keyed caching for OpenAI.
- The key innovation is **mid-conversation system messages** (`9e05370b2`, 2026-09-16, #9548). Prompt-section changes and tool additions/removals are appended where they happen instead of rewriting the prefix. For Anthropic models that support it, tool changes are sent as native `tool_addition`/`tool_removal` blocks (`inline-tools-2026-09-15` beta), "so tool changes do not invalidate the prompt cache". OpenAI Responses uses `additional_tools`. Other models get `collapseSystemMessages()`.
- **Cache warming** (`c596d09d9`, 2026-09-19; `ai/src/cache-warming.ts`): while idle, Pi sends keep-alive refresh requests at about 90% of the cache TTL, *only* if the expected savings are at least **$0.05**. Horizons are 60 min while active and 30 min idle.

**Cross-provider handoff** (`ai/src/api/transform-messages.ts`): you can switch models mid-session (`/model`, Ctrl+P cycling). Assistant messages from a *different* model lose their thinking blocks ("Signatures and encrypted reasoning only work with the model that produced them"). Text, tool calls and tool results pass through unchanged, as do aborted partial messages.

## 6. Safety & permissions

**YOLO by default, confirmed.**
- README: "Pi does not include a built-in permission system for restricting filesystem, process, network, or credential access."
- The original rationale, added 2025-11-12 (`b172beb92`, section "Security (YOLO by default)"):

  > "Permission systems add massive friction while being easily circumvented. Pre-checking tools for 'dangerous' patterns introduces latency and false positives. Fast iteration requires trust, not sandboxing."

- The December 2025 Philosophy section put it as "**No permission popups.** Security theater. Run in a container or build your own with Hooks."
- The current `docs/security.md` is more sober: "Safety comes from limiting the files, credentials, processes, and network services Pi can access… Watching the transcript, using project trust, and reviewing changes do not create a security boundary."

What exists instead:
1. **Project trust** (`89a92207f`, 2026-06-05; `src/core/project-trust.ts`, `trust-manager.ts`). Pi asks before loading *executable/config* project resources: `.pi/settings.json`, `.pi/mcp.json`, `.pi/extensions|skills|prompts|themes`, `.pi/SYSTEM.md`, and `.agents/skills`.
   Decisions live in `~/.pi/agent/trust.json`; `defaultProjectTrust: "ask"`; headless modes skip untrusted resources unless `--approve`; extensions can decide via `project_trust`. Explicitly *not* a tool-call boundary.
2. **Gating via extensions.** The `tool_call` event can block, mutate input, or `terminate`. Examples: `permission-gate.ts` (regex for `rm -rf`/`sudo` + `ctx.ui.select`), `protected-paths.ts`, `confirm-destructive.ts`, `dirty-repo-guard.ts`, `git-checkpoint.ts`. `runToolCall()` re-applies these hooks to nested tool calls made from codemode, so a permission extension also covers tools called from scripts.
3. **Containerization** (`docs/containerization.md`) in three patterns:
   - a Gondolin extension routes the built-in tools and `!` commands into a local Linux micro-VM while Pi and its credentials stay on the host;
   - plain Docker runs the whole process in a container;
   - OpenShell runs it in a policy-controlled sandbox.
4. **Supply chain:** exact-pinned deps, npm `min-release-age=2`, `--ignore-scripts` everywhere, and a lifecycle-script allowlist.

## 7. Extensibility

**Extensions** (`src/core/extensions/`, doc `docs/extensions.md`, 3,367 lines). These are TypeScript modules loaded in-process (via jiti, no build step), discovered from `~/.pi/agent/extensions/` and `.pi/extensions/`, and hot-reloadable with `/reload`. The doc opens with: "Pi can create extensions. Ask it to build one for your use case."

`pi.on(event)` covers these groups of events:
- **startup/resources:** `project_trust`, `resources_discover`, `mcp_servers_change`
- **session:** `session_start`, `session_info_changed`, `session_before_switch`, `session_before_fork`, `session_before_compact` / `session_compact` / `session_compact_failed`, `session_before_tree` / `session_tree`, `session_shutdown`
- **agent:** `before_agent_start`, `agent_start/end`, `agent_before_settle/settled`, `turn_start/end`, `message_start/update/end`, `tool_execution_start/update/end`, `ui_prompt_start/end`
- **context/provider:** `context`, `context_with_system`, `before_provider_headers`, `before_provider_request`, `after_provider_response`, `provider_stream_event`, `cache_warming_decision`
- **model:** `model_select`, `thinking_level_select`
- **tools:** `tool_call` (can block or mutate), `tool_result`
- **input:** `user_bash`, `input`

The API also has `registerTool`, `registerCommand`, shortcuts, `registerProvider` (custom providers or virtual models), MCP server registration, `sendMessage`/`sendUserMessage`, `appendEntry` (persisted custom state), message and tool renderers, and full TUI components via `ctx.ui.custom()`. `examples/extensions/` holds about 75 examples, from `plan-mode/`, `subagent/`, `todo.ts`, `ssh.ts` and `handoff.ts` to games (`snake.ts`, `doom-overlay`).

History: hooks (`04d59f31e`, 2025-12-09) and custom tools (`e7097d911`, 2025-12-17) were merged into a unified extensions system in `c6fc08453` (2026-01-05, #454). Session format v3 renamed `hookMessage` to `custom`.

Other resource types:
- **Skills:** implements the Agent Skills spec (agentskills.io); added 2025-12-12 (`09bca9672`) "with Claude Code compatibility". Only names and descriptions go in the prompt, and the model reads `SKILL.md` on demand with `read` (or `bash`). Skills are also exposed as `/skill:name` commands.
- **Prompt templates:** Markdown with `$1`/`$@` args, including bash-style slicing (2026-01-16), invoked as `/name`.
- **Themes:** JSON, hot-reloaded.
- **Pi packages** (`b846a4bfc`, 2026-01-20): `pi install npm:…|git:…|./path` bundles extensions, skills, prompts and themes, declared under a `pi` key in `package.json`.

**MCP stance: a reversal.**
- 2025-11-12 README (`60e4fcf01`): "**pi does not support MCP.** Instead, it relies on the four built-in tools above and assumes the agent can invoke pre-existing CLI tools or write them on the fly", backed by Zechner's post "What if you don't need MCP?". The argument was context bloat.
- 2026-09-29 (`8562bcf66`, Armin Ronacher, "codemode and MCP"): first-class MCP (`packages/mcp`, `~/.pi/agent/mcp.json`, `.pi/mcp.json`, OAuth, `pi mcp add`). It was added **in a way that keeps the context-economy argument**. The default exposure is `codemode`: MCP tools are *not declared to the model at all*, and model-written JS discovers them with `searchTools()` (BM25), `describeTool()` and `ALL_TOOLS`. Only the script's output enters context.
- The other exposures: `deferred` (loaded by `tool_search`), `direct` (declared normally) and `hidden`. Server summaries go into an `mcp_servers` prompt section, which is appended rather than rewritten so the cache survives.

## 8. Multi-agent

**Stance:** no built-in subagents in the CLI. Historical Philosophy section: "**No sub-agents.** Spawn pi instances via tmux, or build a task tool with custom tools. Full observability and steerability." Similarly "**No plan mode.** Gather context in one session, write plans to file, start fresh for implementation." and "**No built-in to-dos.** They confuse models."

**How users build them:**
- `examples/extensions/subagent/` registers a tool that spawns `pi --mode json -p --no-session [--model …]` child processes. Each child has an isolated context and streams its JSON events back for live rendering. The extension supports parallel tasks, Ctrl+C propagation, and per-child usage and cost.
- Agent definitions are Markdown (`agents/scout.md`, `planner.md`, `reviewer.md`, `worker.md`, loaded from `~/.pi/agent/agents/` or `.pi/agents/`). Workflow prompts chain them, e.g. `implement.md` is scout → planner → worker.
- The README warns that project-local agent files are repo-controlled prompts.
- Codemode is a second pattern: a script fans out tool calls in parallel without a model per branch.

**Where it is going:** the Durable runtime has first-class **owned child conversations**. A subagent tool creates a child with `ownership: {kind: "task"}`; aborting the parent aborts the child, and the parent is idle only when the child is (`packages/durable/README.md`, "Abort and Subagents"). p2 code-mode scripts orchestrate one-shot agents (`tools.agent`, `apps/p2/docs/workflows.md`). The p3 plan has an `agents` plugin for "subagents, one-shot agents, code mode, reaching other sessions", and a `questions` plugin for "asks and approvals". So the minimalist CLI stance holds at the CLI layer, while the platform layer is adding both features.

## 9. Memory & persistence

- **Format:** append-only **JSONL tree**, session version 3, migrated automatically from v1 (linear) and v2 (tree).
  - The first line is a header: `{"type":"session","version":3,"id","timestamp","cwd"}`.
  - Entry types: `message`, `model_change`, `thinking_level_change`, `usage`, `compaction`, `context_edit`, `branch_summary`, `custom` (extension state), `custom_message` (extension messages that enter context), `label`, `session_info`.
  - IDs are usually 8 hex chars, with `parentId` links.
- **Location:** `~/.pi/agent/sessions/--<cwd-with-separators-replaced>--/<timestamp>_<uuid>.jsonl`. It can be overridden with `sessionDir` or `--session-dir`. `--no-session` and `SessionManager.inMemory()` keep it ephemeral.
- **Resume/branch/fork:** `-c`/`--continue`, `-r`/`/resume` (a picker where Ctrl+D deletes, using `trash` when available), and `/tree` for in-file branching with optional branch summaries. `/fork` and clone copy the selected history into a **new** file. Extensions get `ctx.fork(entryId)`, `ctx.navigateTree()`, `ctx.newSession()` and `ctx.switchSession()`. `/export` writes HTML or JSONL, and `/share` uploads to a private gist or a Radius artifact.
- **No cross-session "memory" feature.** Persistent memory is AGENTS.md files, skills, or an extension using `appendEntry`. Separately, Zechner publishes his own pi-mono sessions as a Hugging Face dataset (`badlogicgames/pi-mono`) and encourages sharing OSS sessions via `pi-share-hf`.
- **Durable (new):** every entry, task checkpoint and document is committed atomically before anything is shown. After a crash, the run resumes and an in-flight model request counts as a failed attempt. This is the persistence model behind p2 and p3.

## 10. Surfaces

| Surface | Where | Notes |
|---|---|---|
| Interactive TUI | `coding-agent/src/modes/interactive/`, `packages/tui` | Differential rendering with synchronized output (CSI 2026). Main-screen and alternate-screen renderers. Kitty/iTerm2 inline images. Configurable keybindings (hardcoded key checks are banned). |
| Print | `pi -p "…"` | One-shot; writes the final response |
| JSON | `--mode json` | Every agent and session event as JSONL; the subagent extension consumes this |
| RPC | `--mode rpc` (`docs/rpc.md`, `rpc-commands.md`, `rpc-extension-ui.md`) | JSONL commands, responses and events over stdin/stdout, with extension UI requests forwarded to the client. Exported `RpcClient`. Suited to IDEs and other languages. |
| SDK | `createAgentSession()` (`docs/sdk.md`, `examples/sdk/`) | In-process; full `AgentSession` and `SessionManager` |
| Web UI | `packages/web-ui` | **Removed** 2026-05-20 |
| Slack bot "mom" | `packages/mom` | 2025-11-26 → **removed** 2026-04-30; moved to `earendil-works/pi-chat` |
| Pods | `packages/pods` | The original vLLM GPU-pod CLI; **removed** 2026-04-30 |
| p2 / p3 | `apps/p2`, `apps/p3` | p2 is a self-hosted web plus terminal client on Chord with owner sign-in and device pairing, marked "EXPERIMENTAL… will be gone soon". p3 is its successor and is not yet running. |

## 11. Models & providers

**pi-ai** (`packages/ai`) is Pi's own provider layer. It does not wrap vendor agent SDKs. There are **10 wire APIs** (`KnownApi` in `ai/src/types.ts`): `openai-completions`, `openai-responses`, `azure-openai-responses`, `openai-codex-responses`, `anthropic-messages`, `bedrock-converse-stream`, `google-generative-ai`, `google-vertex`, `mistral-conversations`, `pi-messages`. Each has a `.lazy.ts` twin for tree-shaking and lazy loading.

About **37 named providers** sit on those APIs:
- OpenAI, Azure, OpenAI Codex (ChatGPT subscription via OAuth), Anthropic, Google, Vertex, Bedrock, Mistral, Groq, Cerebras, xAI, DeepSeek, OpenRouter, Vercel AI Gateway, Cloudflare (AI Gateway and Workers AI), GitHub Copilot (OAuth), Hugging Face, Together, Baseten, Fireworks, NVIDIA NIM, Meta, ZAI, MiniMax, Moonshot/Kimi, Qwen and Xiaomi token plans (several regions), OpenCode Zen/Go, Radius (Earendil's gateway), Ant Ling, TypeSafe;
- plus any OpenAI-compatible endpoint (Ollama, vLLM, LM Studio, llama.cpp).

There is also a **faux provider** (`providers/faux.ts`) for deterministic tests. Subscription logins work through `/login`.

Other capabilities:
- **Model registry:** `packages/ai/catalog/` definitions are generated into `models.generated.ts`. At runtime Pi overlays a newer **pi.dev model catalog**; the Nix build pins a catalog revision. User models come from `models.json`, custom providers via `registerProvider`, and **virtual models** route to other models (`docs/virtual-models.md`). Credential storage lives in `~/.pi/agent/auth.json`.
- **Thinking levels:** `off | minimal | low | medium | high | xhigh | max`. `xhigh` and `max` are opt-in per model (`getSupportedThinkingLevels`). Levels map to each provider's native reasoning parameters, and changes are recorded as `thinking_level_change` entries.
- **Cost tracking:** `Usage.cost` holds input, output, cacheRead, cacheWrite and total, with a flag for whether `total` is provider-billed or a catalog estimate. Session `usage` entries and summary usage feed session totals. The footer shows tokens, cost and context %, and `cache-stats.ts` reports cache hits.
- **Beyond chat:** image generation, classifiers (OpenAI Decisions, System One, llama.cpp classify), and a **telemetry** hook.

## 12. Evolution

| Date | Commit | Milestone |
|---|---|---|
| 2025-08-09 | `a74c5da11` | Monorepo created: `pi-tui`, `pi-agent`, `@mariozechner/pi` (**GPU-pod vLLM CLI**), v0.5.0 |
| 2025-08-10/11 | `afa807b20`, `386f90fc3` | TUI differential rendering, the foundation of pi-tui |
| 2025-08-17 | `f064ea0e1` | **pi-ai** created: one API for OpenAI, Anthropic and Gemini |
| 2025-10-04/05 | `0af33ce79`, `66f092c0c` | web-ui and proxy packages |
| 2025-10-17 | `ffc9be886` | **pi-agent-core + coding-agent** begin ("Agent package + coding agent WIP") |
| 2025-11-10 | `97c730c87` | "Minimal TUI rewrite with differential rendering" |
| 2025-11-12 | `68092ccf0`, `b172beb92`, `60e4fcf01` | `--mode text/json/rpc`; "Security (YOLO by default)"; "pi does not support MCP" |
| 2025-11-26 | `aa9e05824` | **mom** Slack bot; v0.10.0 tagged 2025-11-27 |
| 2025-12-03 | `e82fb0fc8` | "configurable app name and config dir **for forks**" (#95): `piConfig` |
| 2025-12-09 → 12-22 | `04d59f31e`, `09bca9672`, `e7097d911`, `5482bf3e1` | hooks, skills (Claude Code compatible), custom tools, **SDK** (`createAgentSession`) |
| 2025-12-25 | `351faef60` | Session **tree** format design (session v2), `/tree` |
| 2025-12-29 | `fd13b53b1` | compaction moved to `core/compaction/` |
| 2026-01-02 | `d0a4c3702` | queue split into `steer()` and `followUp()` |
| 2026-01-05 | `c6fc08453` | **hooks + custom tools → unified extensions** (#454) |
| 2026-01-20 | `b846a4bfc` | ResourceLoader, **pi packages**, `/reload` |
| 2026-04-08 | `6d2d03dcc` | Earendil announcement in-app |
| 2026-04-30 | `0ed0d4343` | mom and pods removed (−12,964 lines) |
| 2026-05-07 | `3e5ad67e0` | **scope rename `@mariozechner/*` → `@earendil-works/*`**; web-ui removed 05-20 |
| 2026-06-05 | `89a92207f` | **project trust** gating |
| 2026-07-25 → 08-28 | `eafe11fb9`, `6b461b75b`, `28b49a6b3` | evals harness, telemetry package, **Chord** runtime (Ronacher) |
| 2026-09-15 → 09-19 | `b02eef418`, `9e05370b2`, `080160162`, `c596d09d9` | "Pico5" durable harness design; **mid-conversation system messages**; **pi-durable**; prompt-cache warming |
| 2026-09-29 | `8562bcf66` | **codemode and MCP** (Ronacher), reversing the MCP stance |
| 2026-10-01 | `a13d35a74` | **v1.0.0** |
| 2026-10-05 | `ba03e03f2` | pi-env: remote execution over SSH with a Rust daemon |
| 2026-10-28 → 10-31 | `93029a0f1`, `14b4c56e5`, `fab2c5353` | **Chord v2** built in "slices"; pi-schema (validation without eval) |
| 2026-11-03 | `05dc8d239` | `apps/p2` imported from the private repo `pi-private` |
| 2026-11-06 → 11-16 | `6c069557d` … `a9878e136` | **p3**: successor to p2 on Chord v2, specified as numbered slice briefs |

**What "p3" and "slices" are.** Chord v2 (`packages/chord/docs/slices.md`) and p3 (`apps/p3/docs/slices/`, 28 briefs) are built as **vertical slices**, each "small enough for the owner to review in one sitting". Each slice has a brief, a spec, a build, reviews, and a "Carry-over" ledger for deferred work. The AGENTS.md "Chord v2 Code Style" section binds implementers to these slices.

p3's goal is "one Pi per person… Almost everything is a plugin… Reload without restarts". Its plugins include sessions, harness (Durable), transcript, models, environments, coding-tools, prompt, **agents**, people, **locks**, **questions (asks and approvals)**, mcp, views, and discord/voice.

The workflow is explicitly multi-model. Commit `7f8229d6e`, "Fable plans and reviews, Opus builds", sets the roles: Fable 5.2 provides a second opinion on simplicity in reviews, and the owner reviews with Fable before approving a commit. Since October 2026 the top commit scopes are `docs(chord)` (182), `fix(coding-agent)` (156), `docs(p3)` (115), `fix(ai)` (105) and `feat(p2)` (101). Most new design work is in the platform, while the CLI gets fixes.

## 13. Distinctive design bets & WHY

- **Minimal core; the agent extends itself.**
  - Evidence: a ~550-token system prompt, four default tools, and a `<docs>` section pointing at Pi's own docs. The extensions doc opens "Pi can create extensions. Ask it to build one."
  - Rationale (README): "Adapt Pi to your workflows, not the other way around… Ask Pi to build what you want, or install a package." Historical: "Pi is opinionated about what it won't do… to minimize context bloat and avoid anti-patterns."
  - Trade-off: users assemble their own plan mode, todos and subagents, and quality depends on the extension ecosystem.
- **No permission system; isolate at the OS level.**
  - Evidence: no approval prompts; containerization docs; project trust only gates resource loading.
  - Rationale: "Permission systems add massive friction while being easily circumvented… Fast iteration requires trust, not sandboxing." Today: "Watching the transcript… [does] not create a security boundary."
  - Trade-off: safe use depends on the user running containers. Gating is opt-in through the `tool_call` hooks.
- **Own the LLM layer (pi-ai) and make the transcript provider-neutral.**
  - Evidence: 10 wire APIs, about 37 providers, a faux provider, cross-provider handoff that drops thinking on model change, and cost in every `Usage`.
  - Rationale: switching models mid-session ("start with a fast model, switch to a more capable one… or maintain continuity across provider outages") and no vendor lock-in.
  - Trade-off: a 29k-LOC adapter layer to maintain against every provider's quirks (most `fix(ai)` commits).
- **The transcript is the source of truth, including the system prompt and tools.**
  - Evidence: `SystemMessage {sections, toolsAdded, toolsRemoved}` and `declareToolChanges()`; Anthropic native tool add/remove blocks; cache warming with a $0.05 threshold.
  - Rationale: "so tool changes do not invalidate the prompt cache"; replaying system messages gives exactly the current prompt and tools.
  - Trade-off: provider-specific encoding of prompt and tool deltas.
- **An append-only session tree with non-destructive compaction.**
  - Evidence: JSONL `id`/`parentId`, `/tree` with branch summaries, `CompactionEntry.firstKeptEntryId`, and `context_edit` omissions instead of deletes.
  - Rationale: explore alternatives without losing work; keep raw history for export, billing and search.
  - Trade-off: context reconstruction becomes a projection over a tree, as the compaction edge-case docs show.
- **CLI + README instead of MCP, then MCP behind codemode.**
  - Evidence: `60e4fcf01` ("pi does not support MCP"), then `8562bcf66` with MCP tools defaulting to `codemode` exposure (not declared; reached via BM25 `searchTools()` in a QuickJS sandbox).
  - Rationale: keep tool schemas out of context, and let scripts filter large results before the model sees them.
  - Trade-off: the model must write JS to use MCP tools, which is an extra indirection for small servers (hence the `direct` exposure).
- **Library-first layering makes Pi forkable and embeddable.**
  - Evidence: a 2.5k-LOC `agent-core` that knows nothing about coding; `AgentLoopConfig` hooks (`transformContext`, `convertToLlm`, `beforeToolCall`, `afterToolCall`, `prepareNextTurn`, `finishTurn`, `getSteeringMessages`) plus an injectable `StreamFn`; pluggable `*Operations` on every tool; SDK and RPC modes; `piConfig {name, configDir}` for rebranding forks (#95, e.g. `TAU_CODING_AGENT_DIR`); MIT license.
  - Why it matters: this is what made OpenClaw's integration and Prime Agent's fork cheap. You can swap the UI, provider, tool backend or branding without patching the loop.
- **Steering vs follow-up as separate queues.**
  - Evidence: `Agent.steer()` / `followUp()`, `QueueMode`, and the catch-up poll after long `prepareNextTurn` work such as compaction.
  - Rationale: the user can redirect a running agent mid-turn or queue the next task without aborting. Abort returns queued text to the editor.

## 14. Teaching excerpts

**(a) The whole loop skeleton:** `packages/agent/src/agent-loop.ts`, `runLoop`
```ts
while (true) {
  let hasMoreToolCalls = true;
  while (hasMoreToolCalls || pendingMessages.length > 0) {
    // prepareNextTurn (compaction), inject steering, prepareRequest ...
    const message = await streamAssistantResponse(currentContext, config, signal, emit, streamFunction);
    if (message.stopReason === "error" || message.stopReason === "aborted") { /* agent_end */ return; }
    const toolCalls = message.content.filter((c) => c.type === "toolCall");
    if (toolCalls.length > 0) {
      const batch = message.stopReason === "length"
        ? await failToolCallsFromTruncatedMessage(toolCalls, emit)
        : await executeToolCalls(currentContext, message, config, signal, emit);
      hasMoreToolCalls = !batch.terminate; /* push results */
    }
    pendingMessages = (await config.getSteeringMessages?.()) || [];
  }
  const followUpMessages = (await config.getFollowUpMessages?.()) || [];
  if (followUpMessages.length > 0) { pendingMessages = followUpMessages; continue; }
  break;
}
```

**(b) Parallel vs. sequential tool batches:** `packages/agent/src/agent-loop.ts`, `executeToolCalls`
```ts
const hasSequentialToolCall = toolCalls.some(
  (tc) => currentContext.tools?.find((t) => t.name === tc.name)?.executionMode === "sequential",
);
if (config.toolExecution === "sequential" || hasSequentialToolCall) {
  return executeToolCallsSequential(currentContext, assistantMessage, toolCalls, config, signal, emit);
}
return executeToolCallsParallel(currentContext, assistantMessage, toolCalls, config, signal, emit);
```

**(c) The multi-edit tool schema (TypeBox):** `packages/coding-agent/src/core/tools/edit.ts`
```ts
const editSchema = Type.Object({
  path: Type.String({ description: "Path to the file to edit (relative or absolute)" }),
  edits: Type.Array(replaceEditSchema, {
    description:
      "One or more targeted replacements. Each edit is matched against the original file, not incrementally. Do not include overlapping or nested edits. ...",
  }),
});
```

**(d) A permission system in roughly 20 lines, as a user extension:** `packages/coding-agent/examples/extensions/permission-gate.ts`
```ts
export default function (pi: ExtensionAPI) {
  const dangerousPatterns = [/\brm\s+(-rf?|--recursive)/i, /\bsudo\b/i, /\b(chmod|chown)\b.*777/i];
  pi.on("tool_call", async (event, ctx) => {
    if (event.toolName !== "bash") return undefined;
    const command = event.input.command as string;
    if (dangerousPatterns.some((p) => p.test(command))) {
      if (!ctx.hasUI) return { block: true, reason: "Dangerous command blocked (no UI for confirmation)" };
      const choice = await ctx.ui.select(`⚠️ Dangerous command:\n\n  ${command}\n\nAllow?`, ["Yes", "No"]);
      if (choice !== "Yes") return { block: true, reason: "Blocked by user" };
    }
    return undefined;
  });
}
```

**(e) The entire default preamble:** `packages/coding-agent/src/core/system-prompt.ts`, `buildSystemPromptSections`
```ts
promptSections.preamble =
  "You are a coding assistant running inside pi, a coding agent harness. Help users inspect files, run commands, and modify code.";
const tools = visibleTools.length > 0
  ? visibleTools.map((name) => `- ${name}: ${toolSnippets[name]}`).join("\n") : "(none)";
promptSections.tools = `${tools}\n\nAdditional tools may be available.`;
promptSections.rules = buildRules(declaredTools, toolGuidelines, promptGuidelines);
```

## 15. Comparison hooks

| key | value |
|---|---|
| loop_style | Single-threaded async ReAct loop in `agent-core` (`runLoop`). An inner tool/steering loop sits inside an outer follow-up loop, with hook points (`prepareNextTurn`, `prepareRequest`, `finishTurn`) and an injectable `StreamFn` |
| edit_tool | `edit {path, edits:[{oldText,newText}]}`: multi-edit, exact-unique match against the original with NFKC/quote/whitespace fuzzy fallback; `write` for whole files; edits to one file are serialized by a per-file mutation queue |
| shell_model | Fresh `bash` per call (no persistent shell), detached process group, no default timeout, tail-truncated to 2000 lines / 50 KB with full output in a temp file |
| sandbox | None built in. Recommended: Gondolin micro-VM extension (tools only), Docker, or OpenShell. Codemode scripts run in QuickJS/WASM with tool-only capabilities. pi-env runs tools remotely over SSH |
| approval_model | YOLO: no prompts. Project trust gates loading `.pi/*` resources. Optional `tool_call` extension hooks can block, mutate or terminate |
| compaction_trigger | `contextTokens > contextWindow − 16384` (reserve), keeping the most recent 20,000 tokens; checked pre-prompt, between turns, and on overflow/length (one compact-and-retry); `/compact [instr]` |
| subagents | Not built in (by philosophy). Example extension spawns `pi --mode json -p` processes. Durable and p3 add owned child conversations |
| mcp | Rejected in 2025 ("CLI + README instead"); first-class since 2026-09-29, with codemode exposure by default (tools undeclared, found via BM25 search in scripts); also deferred, direct and hidden exposures |
| skills | Agent Skills spec; names and descriptions in the prompt, `SKILL.md` read on demand; Claude Code compatible; `/skill:name` |
| hooks | Extension events (~45): `tool_call`/`tool_result`, `context`, `before_provider_request`, `session_before_compact`, `input`, `project_trust`, … in-process TS with hot `/reload` |
| memory | AGENTS.md/CLAUDE.md hierarchy (global + cwd→root); no auto-memory; extension `appendEntry` for custom state |
| surfaces | TUI, print, JSON event stream, JSONL RPC + `RpcClient`, TS SDK; (removed: web-ui, Slack "mom", pods); experimental p2/p3 web/terminal server |
| providers | 10 wire APIs, ~37 named providers + any OpenAI-compatible; OAuth subscriptions (Claude, ChatGPT Codex, Copilot); pi.dev catalog overlay; faux provider for tests |
| language | TypeScript (erasable-only, Node ≥ 22.19; Bun binaries); a small Rust daemon in pi-env |
| notable_unique_feature | Prompt sections and tool add/remove live *in the transcript* as mid-conversation system messages, so loadout changes do not break the prompt cache. Combined with an append-only JSONL session tree (`/tree` + branch summaries), cost-thresholded cache warming, and a ~550-token system prompt that points the agent at its own docs so it can write its own extensions |

# OpenClaw — harness analysis

## Refresh 2026-12-15

The data was re-checked against `75dfd8f596be` (2026-12-15, package version `2026.12.12`, 143,273 commits; 13,946 commits after the ref below). The body below is left as written at `4a0e45492b8`; these figures and statements in it are superseded:

- §1 and §7: 368 `openclaw/plugin-sdk/*` export subpaths is now 374. "~129k commits" is now 143,273.
- §4: Code Mode is no longer labelled experimental on its own page; it and Tool Search moved out of Labs on 2026-11-21 (`a81218e17a0`). With `tools.codeMode` unset, Code Mode engages only for models their provider catalog marks preferred.
- §4 and §5: the deferred Tool Search directory lists tool names only, and the skills catalog lists names only when `skills_read` is available. The system prompt is rendered from one manifest with per-section byte budgets (`src/agents/system-prompt-manifest.ts`); that change cut a fresh install's first system prompt from 29,157 to 15,015 bytes (`219b6b0f802`, 2026-11-27).
- §4/§7 (MCP): an MCP inventory of at most 8,192 bytes is declared directly. Larger inventories are listed in the system prompt's deferred-tool section, and the `tool_search` definition no longer changes with the MCP inventory (`ccdaf0fa235`, 2026-11-27).
- §5, "Prompt-cache boundary": the root `AGENTS.md` now says "Only compaction rewrites history". Runtime context is saved as its own row and sent as user-side content before its user message, the same way on every route. The per-provider roles (in-history system on direct Anthropic, developer on OpenAI Responses) were removed on 2026-12-06 (`17278ced7d3`).
- §5, "Compaction": proactive compaction triggers at `min(85% × window, window − reserve)`, not 75% (`94ede227df4`, 2026-11-24). The 160,000-char summarizer input, safeguard mode, the separate `compaction.model`, provider-side server compaction, and the post-compaction `AGENTS.md` re-injection (1,800 chars) were all removed on 2026-12-06 (`c8f846db87b`). They were replaced by one checkpoint under nine fixed headings, written to a 6,000-token budget and updated in place. The user's messages are quoted word for word, capped at 16,000 tokens in total. Idle compaction (sessions of 150,000+ tokens, prepared while the cache is warm) is on by default since 2026-12-10 (`2fd27eae7d0`). The memory flush now runs after the reply is delivered rather than before it.
- §5 and §11: idle sessions get read-only prewarm requests that keep the provider cache alive, on by default since 2026-11-24 (`b36ba3fed24`). Compaction requests are sent as the session's next request so that they read the warm cache.
- Codex harness: skills, the shared persona files and memory guidance moved from the top-level request instructions into the cached thread developer instructions on 2026-11-27 (`cf0c99ce838`). Only a selected personal `USER.md` overlay stays parent-only. `MEMORY.md` is reached through memory tools when they are available.
- §3: Slack DMs default to the `followup` queue mode instead of `steer` (`e2883ed75ed`, 2026-12-06).
- §15: the `compaction_trigger` row is superseded by the compaction notes above.

**Correction (2026-12-15).** The figures below were superseded when the data was re-checked against source at the recorded ref. The report body is left as written.

- Report says about 40 chat channels; source at the recorded ref shows 33 in the channel catalog (`docs/channels/index.md`).
- Report says 53 bundled skills; source at the recorded ref shows 52 skill directories under `skills/` (plus a `pyproject.toml`).
- Report says a pre-request guard fires at `min(reserve-based budget, 90% × window)`; source at the recorded ref shows the request boundary checks projected occupancy against the full window (`docs/concepts/compaction.md`), and the only 90% threshold is native ChatGPT V2 compaction.
- Report says Code Mode shows the model only `exec` + `wait`; source at the recorded ref shows ten declared tools on a stock gateway install: `exec`, `wait`, `message`, `ask_user`, the direct-only `openclaw`, `sessions_yield`, `session_project` and `view_image`, and the GitHub plugin's always-loaded `github_read` and `github_search` (`src/agents/tool-surface-plan.ts`; checked 2026-12-18).

Source: [openclaw/openclaw](https://github.com/openclaw/openclaw) at `4a0e45492b8` (2026-11-16), package version `2026.11.4`. All paths below are relative to that root unless noted.

## 1. Identity

- **Maker:** Peter Steinberger (69,392 of ~129k commits), with Vincent Koc (16,704) and Shakker (5,186) next; about 3,600 distinct authors. The project is now published as "OpenClaw Foundation" (`packages/ai/package.json`). MIT license.
- **Language/runtime:** TypeScript ESM on Node (Bun is also supported, but only the latest stable release and a pinned fork, per `AGENTS.md`). The pnpm workspace includes `.`, `ui`, `packages/*`, `extensions/*` and `examples/*`. Native apps are in Swift (macOS/iOS) and Kotlin (Android), and there are Rust crates under `crates/`. The Control UI uses Lit and is migrating to Solid 2 (`solid-js 2.0.0-rc.18`, added `a9c69209f96`, 2026-10-10).
- **Size:** about 29.4k non-test TS files and about 4.0M lines of non-test TS across `src/`, `extensions/` and `packages/`. There are 2,516 Swift/Kotlin/Rust files, ~150 bundled extensions, 53 bundled skills, 368 public `openclaw/plugin-sdk/*` export subpaths, 2,971 entries in `src/gateway/` and 2,285 in `src/agents/`. Commit velocity peaked at 20,256 commits in 2026-10.
- **Lineage and earlier names:** `warelay` (2025-11-24, `16dfc1a5b92`, "WhatsApp Relay CLI (Twilio)") → `clawdis` (`5949ef0e2cc`, 2025-12-05) → `clawdbot` (`246adaa1191`, 2026-01-04) → `moltbot` (`6d16a658e5e`, 2026-01-27) → `openclaw` (`9a7160786a7`, 2026-01-30). The agent persona is "Clawd" (`0adc0ed7a6d`, "claude: prefix prompt with Clawd identity", 2025-11-25).
- **Relationship to Pi:** OpenClaw *was* built on Pi and has since *forked it in*. The Pi dependency went through three phases:
  1. **Subprocess:** Pi ran as a subprocess in RPC mode (`b3e50cbb33a` "Switch to clawdis RPC mode", 2025-12-05).
  2. **In-process SDK:** `2d7c5f8c535` "migrate embedded pi to sdk" (2025-12-22). At its peak the code had 216 imports of `@earendil-works/pi-agent-core`, 195 of `pi-ai` and 98 of `pi-coding-agent` (counted at `bb46b79d3c1^`). Those packages were scoped `@mariozechner/pi-*` until `15cf49222f9` (2026-05-11).
  3. **Internalized:** `bb46b79d3c1` "refactor: internalize OpenClaw agent runtime (#85341)" (2026-05-27) removed `pi-agent-core`, `pi-ai` and `pi-coding-agent` 0.75.5. In their place came `packages/agent-core` (`@openclaw/agent-core`), `packages/ai` (`@openclaw/ai`) and `packages/llm-core`. `src/agents/pi-embedded-runner/` was renamed to `src/agents/embedded-agent-runner/`. `THIRD_PARTY_NOTICES.md` now reads "Portions of OpenClaw were adapted from Pi / pi-mono".

  Only `@earendil-works/pi-tui@1.4.0` remains as a dependency, used for terminal rendering. The fork still shows its origin. `packages/agent-core/src/agent-loop.ts` (932 lines) keeps Pi's `runLoop` structure, and Pi's `packages/agent/src/agent-loop.ts` (952 lines) has the same `getSteeringMessages`/`getFollowUpMessages` double loop. `src/agents/sessions/sdk.ts` still exports Pi's `createAgentSession` and `SessionManager` names.
- **Positioning:** OpenClaw is a self-hosted, always-on personal assistant. One Gateway daemon owns your channels (WhatsApp, Telegram, Slack and 30+ others), your devices (phone and Mac "nodes") and one or more persona agents. In harness terms it is Pi's loop wrapped in a multi-channel, multi-device, multi-agent control plane.

## 2. Architecture map

**Process model.** A single long-lived **Gateway** daemon (`openclaw gateway --port 18789`, `src/gateway/server-start.ts:startGatewayServerCore`) is the control plane. It hosts:

- the agent runtime (in-process)
- channel plugins (in-process monitors per channel account)
- cron/automations
- state (SQLite: `~/.openclaw/state/openclaw.sqlite`, plus per-agent `agents/<id>/agent/openclaw-agent.sqlite`)
- the Control UI web server

Every other client talks to it over **one WebSocket protocol** (`packages/gateway-protocol/src/schema.ts`, TypeBox schemas). Clients declare a **role** (operator or node) and **scopes** at handshake. Clients include the CLI/TUI, the web Control UI, the macOS menubar app, iOS/Android apps and headless node hosts. Agent tools inside the Gateway dispatch through the in-process router without opening a socket (`docs/gateway/protocol.md`). CPU-heavy work (compaction planning, file-edit diffing, Code Mode, SQLite writers) runs in a `WorkerTaskPool` (`packages/worker-runtime`), capped at `max(1, availableParallelism()-1)` CPUs.

**Components (for a box diagram):**

| Component | Path | Talks to / depends on |
|---|---|---|
| Gateway server (WS + HTTP RPC, ~1,334 server-method files) | `src/gateway/` | everything below; clients via WS |
| Gateway protocol + client libs | `packages/gateway-protocol`, `packages/gateway-client`, `crates/openclaw-gateway-client` (Rust) | Gateway ⇄ apps/nodes/CLI |
| Channel plugins (inbound monitors + outbound send) | `extensions/{telegram,whatsapp,discord,slack,signal,imessage,...}` via `src/channels/` | → `src/auto-reply/dispatch.ts` (inbound); ← reply dispatcher (outbound) |
| Routing / session keys | `src/routing/resolve-route.ts:resolveAgentRoute`, `src/sessions/` | channel ctx → `agent:<agentId>:<channel>:group:<id>` etc. |
| Auto-reply pipeline (directives, commands, queue, admission) | `src/auto-reply/` | → agent command/runner |
| Agent command + embedded runner (attempt loop, fallback, compaction) | `src/agents/agent-command.ts`, `src/agents/embedded-agent-runner/` | → agent-core, llm, tools, context-engine |
| Agent core (forked Pi loop) | `packages/agent-core` | → `@openclaw/ai` stream fns |
| LLM/provider transport | `src/llm/`, `packages/ai`, `packages/llm-core`, provider plugins `extensions/{anthropic,openai,google,...}` | → vendor APIs |
| Harness registry (alternative loops) | `src/agents/harness/`, `extensions/codex` (Codex app-server), CLI backends (`claude-cli`) | replaces agent-core loop per model route |
| Tools | `src/agents/agent-tools*.ts`, `src/agents/tools/`, `src/agents/sessions/tools/`, `src/agents/bash-tools.*` | → sandbox backends, nodes, gateway RPC |
| Sandbox backends | `src/agents/sandbox*`, docs `docs/gateway/sandboxing/` (docker/podman/ssh/openshell/crabbox) | exec/file tools |
| Context engine (slot) | `src/context-engine/` | runner (assembly + compaction) |
| Memory | `extensions/memory-core`, `extensions/memory-lancedb`, `extensions/memory-wiki`, `packages/memory-host-sdk` | workspace `MEMORY.md`, `memory/*.md`, SQLite FTS + vectors |
| Automations (cron; heartbeat folded in) | `src/cron/` | → agent runs |
| Plugin loader + SDK | `src/plugins/`, `src/plugin-sdk/`, `packages/plugin-sdk` | all extensions |
| Control UI (web) | `ui/` | Gateway WS |
| Nodes / apps | `apps/{macos,ios,android,linux}`, `crates/openclaw-node-host`, `crates/openclaw-iroh-*` (p2p transport) | Gateway WS (role=node): camera, screen, canvas, location, `system.run` |
| ACP bridge | `src/acp`, `extensions/acpx` | external coding agents as sessions |

## 3. The agent loop

The path from an inbound channel message to a reply:

1. **Ingress.** The channel plugin (e.g. `extensions/telegram/index.ts` → `defineBundledChannelEntry`) receives the platform event. It applies the DM policy (pairing/allowlist) and group mention gating, then builds an `MsgContext`.
2. **Dispatch.** `src/auto-reply/dispatch.ts:dispatchInboundMessage` finalizes the context (`finalizeInboundContext`), installs outbound hooks and calls `reply/dispatch-from-config.ts:dispatchReplyFromConfig`.
3. **Route and session resolution.** `src/routing/resolve-route.ts:resolveAgentRoute` maps (channel, accountId, peer) to an agent via **bindings**, then to a session key. By default DMs from *every* channel collapse to `agent:<id>:main` (`session.dmScope: "main"`). Groups get `agent:<id>:<channel>:group:<id>`, and threads/topics append `:thread:` or `:topic:` (`docs/channels/channel-routing.md`).
4. **Directives, commands and queueing.** `reply/get-reply.ts:getReplyFromConfig` handles inline directives (`/think`, `/model`, `/exec`, `/queue`) and slash commands. If a run is already active for the session, the **queue mode** decides what happens. The default is `steer`, with a 500 ms debounce, `cap: 20` and `drop: "summarize"`. The modes are:
   - `steer`: inject into the live run, even mid-tool
   - `followup`: run after the current one
   - `collect`: coalesce into one follow-up
   - `interrupt`: abort and run the newest message

   A per-session **session controller mailbox** serializes turns before they reach global lane capacity. The `main` lane allows `max(8, CPU×4)` concurrent runs, and sub-agents get 8 per spawner (`docs/concepts/queue.md`).
5. **Run admission.** `reply/agent-runner-run.ts:runReplyAgent` (or `agent-command.ts:agentCommand` for RPC/CLI) resolves model, thinking level and auth profile, then calls `embedded-agent-runner/run-orchestrator.ts:runEmbeddedAgent`. That function pins a *prepared model runtime generation* (an atomic snapshot of auth + model registry + catalog). It then calls `prepareEmbeddedRunSession` and claims a durable `activeWriterRunId` writer fence on the transcript.
6. **Harness selection.** `agentRuntime.id` (resolved as model > provider > `auto`) picks the built-in `openclaw` loop or a plugin harness. Examples are `codex` (OpenAI Codex app-server, chosen implicitly for exact official OpenAI Responses routes) and CLI backends such as `claude-cli` (`docs/agent-runtime-architecture.md`).
7. **Prompt assembly.** `embedded-agent-runner/run/attempt.ts:runEmbeddedAttempt` → `attempt-prompt-build.ts`. This combines the OpenClaw base prompt, provider contributions, workspace bootstrap files, the skills index, the tool list and a separate typed *runtime-context message* (date, timezone, active exec sessions, subagents). Plugin hook `before_prompt_build` can prepend or append context or narrow `toolsAllow`. Then `attempt-session-prepare.ts` → `createAgentSession(...)` → `activeSession.prompt()` (`attempt-execution-phase.ts:140`).
8. **Model call.** This happens in `packages/agent-core/src/agent-loop.ts:runLoop` → `streamAgentResponse`, using provider stream functions from `@openclaw/ai`. **OpenClaw-added:** tools can start executing *while the response is still streaming* (`executeToolCalls` is passed into `streamAgentResponse`). Async tools and OpenAI Responses `end_turn:false` continuation are also additions.
9. **Tool execution.** In `agent-loop.ts:executeToolCalls` → `executeToolCallGroups`, the steps are:
   - schema validation, with `anyOf`/`oneOf`-aware argument recovery and the `prepareArguments` shim
   - a `before_tool_call` hook chain (`src/agents/agent-tools.before-tool-call*.ts`) covering policy, exec approvals and plugin vetoes
   - per-turn authority via `gateAgentToolExecution`
   - parallel or sequential execution per tool `executionMode`

   Steering is checked **between tool calls**. If a steer arrives, the unstarted sequential tail is skipped with reason `"steering"`.
10. **Result injection.** Tool results are appended as `toolResult` messages. The `tool_result_persist` hook can transform them before they are written to the SQLite transcript. Live results are capped at 16k/32k/64k chars for <100K, 100K+ and 200K+ token windows.
11. **Loop and stop conditions.** The loop continues if there were tool calls, if `continuationRequired` is set, or if `stopReason=="stop" && endTurn===false`. It stops when:
    - the provider returns an error or abort
    - a **tool-repeat guard** trips (`TOOL_REPEAT_LIMIT_CODE`)
    - `prepareNextTurn().stop` is set (owner handoff)
    - `shouldStopAfterTurn` returns true
    - **a confirmed final `message` send to the source conversation ends the run** (`docs/concepts/agent-loop.md`)

    When the inner loop drains, the outer loop pulls `getFollowUpMessages()` and rechecks steering before `agent_end`. This double loop is Pi's; the checkpoints, repeat guard and taint tracking are OpenClaw's.
12. **Recovery and retries** (runner level, OpenClaw-owned), in order:
    - bounded same-model retry for rate limits and 5xx
    - **auth-profile rotation** within the provider
    - model fallback through `agents.defaults.model.fallbacks`
    - overflow → compact and retry
    - one native correction when the model prints a tool call as text
    - a tool-free "finalization pass" when a required-reply turn ends with settled tools but no answer

    Empty or reasoning-only finals become a recorded failure plus one system notice, never a fabricated reply.
13. **Reply shaping and delivery.** Text that trims to `NO_REPLY` means intentional silence. Messaging-tool duplicates are removed, and block streaming can emit partials on `text_end`. The reply goes back through the channel dispatcher to the originating channel. The model never chooses the channel.

**What Pi still provides, in forked form:** the `Agent`/`AgentSession` shape, the TypeBox `AgentTool` contract, the steering/follow-up double loop, `SessionManager`, the truncate utilities (2000 lines / 50 KB) and the provider stream abstraction. **OpenClaw adds everything above and below that:** routing, queue modes, admission, writer fences, model-runtime generations, harness selection, fallback/rotation, streaming-time tool execution, the finalization pass, delivery evidence, and SQLite persistence in place of Pi's JSONL.

## 4. Tools

**Definition format:** `packages/agent-core/src/types.ts:AgentTool<TParameters extends TSchema>`, with a TypeBox `parameters` schema, `label`, optional `outputSchema`, `prepareArguments`, `execute(toolCallId, params, signal, onUpdate)`, `executionMode: "sequential" | "parallel"` and `resultContentSource`. Tools are wrapped by `createOpenClawCodingTools` (`src/agents/agent-tools.ts`). Every tool then passes through a policy pipeline: profile → allow/deny → provider restrictions → sandbox state → channel permissions → plugin availability.

**Built-in tools** (`docs/tools/index.md`), grouped:
- runtime: `exec`, `process`, `terminal`, `code_execution`
- files: `read`, `write`, `edit`, `apply_patch`, plus `grep`/`find`/`ls` schemas
- human input: `ask_user`, `secrets` (masked credential collection)
- web: `web_search`, `x_search`, `web_fetch`
- `browser` (Playwright/CDP; `chrome-devtools-mcp` bundled)
- operator UI: `screen`, `theme`, `show_widget`, dashboards, portals
- `progress_card`
- `message` (channel send/react/poll)
- sessions: `sessions_spawn`, `sessions_list`, `sessions_history`, `sessions_send`, `sessions_yield`, `subagents`, `agents_list`, `agents_wait`, `session_status`, goal tools
- `automations` (alias `cron`)
- `gateway` (config/update/restart)
- `nodes` (camera, screen, location, canvas on paired devices)
- `plugins` (install/enable at runtime)
- media: `view_image`, `image_generate`, `music_generate`, `video_generate`, `tts`
- large catalogs: `tool_search`, `tool_describe`, `dispatch_action`, `wait`

**File edit strategy:** `edit` takes `{path, edits:[{oldText,newText}]}`. That is multiple exact, unique, non-overlapping replacements against the *original* file (`src/agents/sessions/tools/tool-schemas.ts:editSchema`), the same as Pi's multi-edit. It returns `{changed, diff, patch, firstChangedLine}`. Fuzzy Unicode normalization (quotes, dashes, spaces) and diffing run in a **worker** (`file-tool-planning.worker.ts`). Mutations go through a per-file queue (`file-mutation-queue.ts`) with persisted-byte verification (`file-write-verification.ts`), and authority is re-checked after planning. There is also a Codex-style `apply_patch` (`src/agents/apply-patch*.ts`).

**Shell model:** `exec` takes the parameters below, with `process` for polling, logs and stdin on yielded commands.

| Parameter | Behavior |
|---|---|
| `command`, `workdir`, `env` | basic invocation |
| `yieldMs` | default 10,000, max 120,000; after this the call returns a background handle |
| `background` | start in the background immediately |
| `durable` | Linux systemd / macOS launchd units that survive Gateway restarts |
| `pty` | allocate a pseudo-terminal |
| `host` | `auto` \| `sandbox` \| `gateway` \| `node` |
| `ask` | per-call approval hardening |
| `elevated` | escape the sandbox to the host |

`host=auto` resolves to the sandbox when one is live, otherwise to the gateway host. `host=node` runs `system.run` on a paired device. On Linux, host commands share a cgroup memory and I/O budget, get `RLIMIT_CORE=0`, and see an offline-safe `git` wrapper on PATH (`docs/tools/exec.md`).

**Browser / canvas / nodes:** `browser` is a plugin (`extensions/browser`, 2026-03-26) with a sandboxed-browser option in Docker. Canvas moved to plugin surfaces (`extensions/canvas`, `330ba1fa319`, 2026-05-07); it renders A2UI/HTML on the macOS/iOS/Android canvas. `computer-tool*.ts` provides computer use through the gateway or a node (`@trycua/cua-driver`).

**Large tool catalogs:**
- **Tool Search** (`93acb381595`, 2026-05-10) hides schemas behind `tool_search`/`dispatch_action`.
- **Code Mode** (experimental) shows the model only `exec` + `wait`. The model writes JS that calls tools, run on Node or isolated QuickJS (`extensions/code-mode-quickjs`, `09e06495a39`, 2026-09-21).

**Output truncation:** the harness default is `DEFAULT_MAX_LINES=2000` and `DEFAULT_MAX_BYTES=50KB` (`packages/agent-core/src/harness/utils/truncate.ts`, inherited from Pi). On top of that sits a model-context auto cap on live tool results of 16k/32k/64k chars. `memory_get` defaults to a 12,000-char, 120-line window. MCP server instructions are capped at 2,000 chars per server. Image payloads are sanitized before logging.

## 5. Context engineering

**System prompt** (`docs/concepts/system-prompt.md`). OpenClaw owns the whole prompt; there is no runtime default. It is built in three layers:
1. `buildAgentSystemPrompt`: a pure renderer
2. `buildConfiguredAgentSystemPrompt`: applies config knobs
3. runtime adapters: gather live facts

**Section order:** Tooling → Execution Bias → Promised Work → Care → Runtime Context (common) → Skills → OpenClaw Control → Messaging → Workspace → Documentation → Workspace Files (injected) → Sandbox → Assistant Output Directives → UI Presentation → Collapsible Details → Runtime (host/OS/model/session, one line) → Reasoning. Optional sections are Delegation (when `delegationMode: "prefer"`, the default in the main session) and Proactive Sub-Agent Orchestration (at `ultra` thinking).

**Prompt-cache boundary.** There is an explicit internal boundary. Stable content goes *above* it: project context, workspace files, execution policy and the provider `stablePrefix`. Volatile content goes *below* it: tool catalog, skills, memory recall, sandbox, messaging and runtime. Date/time, exec sessions and subagent facts never enter the system prompt; they travel in a per-turn runtime-context message. Provider plugins can replace three named sections (`interaction_style`, `tool_call_style`, `execution_bias`) or inject a stable prefix or dynamic suffix. The GPT-5 contract is `resolveGpt5SystemPromptContribution`. The root `AGENTS.md` turns this into a rule: within a session, tools, system prompt and history "depend only on session and config facts; history only appends". On direct Anthropic and OpenAI Responses routes, refreshed sections are *appended as instruction messages* rather than rewriting the prefix. Committed prompt snapshots are drift-checked in CI (`pnpm prompt:snapshots:check`).

**Workspace bootstrap files.** These are read from the agent workspace (default `~/.openclaw/workspace`) in prompt order (`src/agents/workspace-bootstrap-policy.ts:WORKSPACE_BOOTSTRAP_FILENAMES`): `AGENTS.md`, `SOUL.md` (persona), `IDENTITY.md`, `USER.md` (per-person on multi-user Gateways), `BOOTSTRAP.md` (brand-new workspaces only), `MEMORY.md`. A `TOOLS.md` constant still exists but is no longer injected, and `HEARTBEAT.md` was retired in 2026-10.
- Caps: 20,000 chars per file (`bootstrapMaxChars`) and 60,000 total (`bootstrapTotalMaxChars`), with a fixed truncation notice.
- Sub-agents get only `AGENTS.md`, in `promptMode=minimal`.
- A foreign execution folder or worktree contributes only its own `AGENTS.md`.
- The internal hook `agent:bootstrap` can swap files, e.g. an alternate SOUL.
- A memory-provenance system quarantines `MEMORY.md`/`USER.md` files written by untrusted sources.

**Compaction** (`docs/concepts/compaction.md`, `src/agents/embedded-agent-runner/compact*.ts`):
- **Triggers:**
  - proactive maintenance at `min(75% × window, window − reserve)`; with a 1M window and the 20,000-token reserve, that is 750,000 tokens
  - a pre-request guard when occupancy reaches `min(reserve-based budget, 90% × window)`; for 500K/20K that is 450,000 tokens
  - a provider context-overflow error, which compacts and retries
  - manual `/compact`
- **How it summarizes:** one model request over at most 160,000 chars (~40k tokens) of input. Tool-call/result pairs are never split. `keepRecentTokens` defaults to 20,000 retained tail.
- **Safeguard mode:** default for new configs. It audits summary quality (structure, pending asks) with corrective re-requests and has a fallback chain.
- **Before compacting:** the agent is reminded to flush important notes to memory files. After compaction, `AGENTS.md` is re-injected, capped at 1,800 chars (`postCompactionMaxChars`).
- **Config:** a separate compaction model via `agents.defaults.compaction.model`.
- **Plugins:** a **context-engine plugin slot** (`plugins.slots.contextEngine`, default `legacy`; `fee91fefceb`, 2026-03-06) can replace assembly and compaction entirely.

**Pruning** (`docs/concepts/session-pruning.md`). With `contextPruning.mode: "cache-ttl"`, old tool results are trimmed from the *projected* context, never the stored transcript.
- **Direct Anthropic API-key route:** pruning is delegated to server-side `clear_tool_uses_20250919`, with `trigger = max(50000, 0.3×window)`, `keep = 3` tool uses and `clear_at_least = max(12500, 0.05×window)`.
- **Other routes:** pruning runs locally only after the cache TTL expires (default 5m; the Anthropic plugin seeds 1h) and only above ~30% window usage. The last 3 assistant turns and everything before the first user message are never pruned.
- **Persistence:** the projection is recorded in an `openclaw.cache-ttl` transcript marker so it survives restarts.

## 6. Safety & permissions

**Trust model.** The rule is "One trust boundary per gateway" (`docs/gateway/security/index.md`). Multi-user mode (session ownership, presence) is explicitly "usability features, not security boundaries". Mutually adversarial users need separate gateways or agents. Risk is enforced at runtime, never in prompt prose.

**Inbound access (DM pairing).** Unknown DM senders get an 8-character code (no `0O1I`) that expires in 1 hour. At most 3 pending requests per channel account are kept. Their message is **not processed** until the operator approves it in Control UI or the CLI. Approval covers DMs only, not groups. `dmPolicy: "open"` needs an explicit `"*"` allowlist. Groups are allowlisted and mention-gated by default. Locked down in `967cef80bc2` (2026-01-06). Node/device pairing uses the same pairing primitive.

**Exec modes.** `tools.exec.mode`:

| Mode | security | ask | Behavior |
|---|---|---|---|
| `deny` | deny | off | exec denied |
| `allowlist` | allowlist | off | only allowlisted/safe-bin commands run |
| `ask` | allowlist | on-miss | misses go to a human |
| `auto` | allowlist | on-miss | misses get allow/deny/ask from an LLM **native reviewer**; an `allow` is single-use |
| `full` | full | off | no prompts |

**The default for gateway/node host exec is `full`.** The posture is a personal assistant that you already trust. Host approval files can only *tighten* config. Approvals were introduced in `efdb33c9758` (2026-01-18) and are surfaced through the macOS app, Control UI and chat. `strictInlineEval` is an optional extra gate for `python -c`-style forms.

**Sandbox.** Off by default. `agents.defaults.sandbox.mode` is `off` \| `non-main` \| `all`. `non-main` sandboxes every group/channel session but leaves your private main session on the host, which is the clever default for "my DM is me, groups are strangers". Scope is `agent` \| `session` \| `shared`. Backends are Docker (default), Podman, SSH, OpenShell and Crabbox. Named operator roles can declare `sandbox: "required"`, which is immutable and cannot be bypassed by `elevated`. First added in `3b075dff8a4` (2026-01-03). The docs say plainly: "not a perfect security boundary".

**Other layers:**
- tool allow/deny profiles per agent and sub-agent
- plugin `before_tool_call` with terminal `{block:true}`
- `security.installPolicy` for skill/plugin installs
- prompt-injection "provenance projection": inbound text is quoted and escaped, and is not treated as an authorization boundary
- log redaction only at egress

## 7. Extensibility

**Plugins.**
- **Format:** an npm-style package with `openclaw.plugin.json` (id, categories, channels, configSchema, activation, doctor contract) plus an entry built with SDK helpers, e.g. `defineBundledChannelEntry`.
- **SDK surface:** `openclaw/plugin-sdk/*`, with 368 exported subpaths and an API diff check (`pnpm plugin-sdk:api:diff`).
- **Isolation rule:** plugins may not import `src/**` or other plugins' internals.
- **What plugins register:** channels, model providers, tools, hooks, speech/realtime voice, media generation, web search/fetch, memory slots, context engines and agent harnesses.
- **History:** plugin architecture `cf0c72a557a` (2026-01-11); SDK scaffolding `5b4651d9ed1` and messaging channels migrated to the SDK `c5e19f5c679` (both 2026-01-18); Anthropic/OpenAI moved to plugins `ee7ecb2dd42` (2026-03-15).
- **Governance:** a "capability ladder" (`src/plugin-sdk/AGENTS.md#choose-the-capability-surface`) decides where new capability goes:
  1. extend an existing owner
  2. use an existing plugin contract
  3. add a narrow new SDK contract
  4. add a core surface, as a last resort

**Channels are plugins.** All ~40 of them live in `extensions/`.

**Skills.**
- **Format:** `SKILL.md` with frontmatter (`name`, `description`, `metadata.openclaw.install` brew/npm requirements).
- **Precedence:** workspace `skills/` > `<workspace>/.agents/skills` > managed `~/.openclaw/skills` > bundled (53 skills, e.g. `weather`, `github`, `obsidian`, `tmux`, `coding-agent`).
- **Prompt loading:** only an index goes in the prompt (capped by `maxSkillsPromptChars`), and the model loads skills on demand.
- **Distribution:** **ClawHub** (registry docs `4682c2e3e20`, 2026-02-02) installs skills and plugins.
- **Self-authoring:** "Skill Workshop"/"self-learning" lets the agent write skills itself.
- **Gating:** managed skills gating dates from `d1850aaada6` (2025-12-20).

**Hooks.**
- **Internal hooks:** `HOOK.md` scripts on `command:new/reset/stop` and `agent:bootstrap`.
- **Typed plugin hooks via `api.on(...)`:** `before_model_resolve`, `before_prompt_build`, `before_agent_reply` (claim or silence a turn), `before_tool_call`/`after_tool_call`, `tool_result_persist`, `before/after_compaction`, `message_received/sending/sent`, `session_start/end`, `gateway_start/stop` and `before_install`.
- **Webhooks:** HTTP webhooks trigger automations.

**MCP.** Full client: `@modelcontextprotocol/*` 2.x, configured via `openclaw mcp` or Control UI, with OAuth. Server instructions are injected (2,000-char cap per server) or deferred behind Tool Search. `extensions/mcp-relay` and `mcp-events` also expose OpenClaw itself.

**ACP.** OpenClaw can host external coding agents as thread-bound sessions (`extensions/acpx`, `a7d56e3554d`, 2026-02-26) and speaks ACP (`src/acp`, 2026-01-18).

## 8. Multi-agent

**Two distinct concepts:**
1. **Multi-agent routing.** Many isolated *persona/job agents* run in one Gateway. Each has its own workspace (SOUL/AGENTS/USER), `agentDir`, auth profiles, model registry and SQLite session store. **Bindings** map channel accounts or peers to agents, e.g. two WhatsApp numbers going to two agents (`docs/concepts/multi-agent.md`). The workspace is the default cwd, not a jail, unless sandboxed.
2. **Sub-agents.**
   - **Spawning:** `sessions_spawn` creates a background run in session `agent:<id>:subagent:<uuid>`, which by default **announces** its result back to the requester as a completion event. The model is told not to poll.
   - **Nesting:** `maxSpawnDepth` defaults to 5 (range 1–5); `maxChildrenPerAgent` defaults to 5 (range 1–20). Orchestrators below max depth get `sessions_spawn`, `subagents`, `sessions_list` and `sessions_history`. Leaves get none, and sub-agents get no `message`/session tools by default.
   - **Context:** `context: "fork"` branches the parent transcript; otherwise the child starts fresh with a minimal prompt and only `AGENTS.md`.
   - **Other features:** sub-agents can use a cheaper model; children are tracked in the Subagents panel; "Swarm" collectors (`docs/tools/swarm.md`) and Code Mode support programmatic fan-out; `sessions_yield` hands work off.
   - **History:** the subagent registry dates from `75c66acfd82` (2026-01-07).
3. **Cross-harness delegation.** ACP agents (Claude Code, Codex and others via `acpx`), `agent_send` to other agents, and the A2A extension (`extensions/a2a`).

## 9. Memory & persistence

- **State store:** SQLite for state and caches ("not new JSON/JSONL/sidecar stores", root `AGENTS.md`). The shared runtime DB is `state/openclaw.sqlite`. Per-agent session rows, transcripts and auth profiles live in `agents/<id>/agent/openclaw-agent.sqlite`. The first SQLite move (`f91de52f0d2`, 2026-05-13) was reverted the same day and re-landed piecemeal. Postgres is optionally supported.
- **Transcript integrity:** writes are fenced by `expectedWriterRunId` in a synchronous transaction, so a superseded run cannot commit. A Gateway state-directory lock blocks a second process.
- **Memory is plain Markdown in the workspace.** `USER.md` holds directives about the user, `MEMORY.md` curated long-term facts (injected), `memory/YYYY-MM-DD.md` daily notes (on demand; today and yesterday are preloaded on `/new`), and `DREAMS.md`. "The model only remembers what gets saved to disk; there is no hidden state."
- **Search:** `memory_search`/`memory_get` (the `memory-core` slot plugin, `9fd9f4c8962`, 2026-01-18) do **hybrid search**: SQLite FTS with a trigram tokenizer (BM25) plus vectors (OpenAI embeddings by default), reranked by exact cosine. Without embeddings it runs FTS only. Vector search first landed in `bf11a42c372` (2026-01-12). Alternatives are `memory-lancedb`, `memory-wiki` (compiled per-agent vault) and Honcho.
- **Dreaming:** background memory consolidation that promotes short-term signals into durable memory; enabled by default in `memory-core`.
- **Heartbeat to cron:** the periodic heartbeat (`src/infra/heartbeat-runner.ts`, 2025-12-26, with `HEARTBEAT.md` and `HEARTBEAT_OK` silent ack) was unified under cron (`6d1c1c9f573`, 2026-08-26) and its executor retired (`5b4f83ce861`, 2026-10-22). Proactivity is now ordinary **automation jobs** (`src/cron`, first added 2025-12-13) with schedule, prompt, scratch, model, session and delivery. The `automations` tool lets the agent schedule its own follow-ups, and the prompt tells it to use cron rather than sleep loops.

## 10. Surfaces

- **Channels (bundled plugins):** WhatsApp (the original, first via Twilio, now direct), Telegram, Discord, Slack, Signal, iMessage (native and BlueBubbles), Google Chat, MS Teams, Matrix, Mattermost, IRC, LINE, Feishu, Zalo/ZaloUser, Nextcloud Talk, Nostr, Twitch, Tlon, Synology Chat, SMS, X, WeChat/WeCom, QQ, IMAP email, FaceTime, Zoom/Google Meet/Teams meeting bots, Slack Huddles, voice-call, A2A, ClickClack and more. WebChat is internal.
- **Native apps:** macOS menubar app (`apps/macos`, 2025-12-05; it bundles the Gateway compiled with Bun), iOS (2025-12-12), Android (2025-12-14), Linux, and `apps/swabble` (voice wake). Apps act as **nodes** that expose camera, screen recording, location, canvas, notifications and `system.run`.
- **Rust:** a headless node host and an iroh p2p transport (`crates/`, `f9a7f104c22`, 2026-09-16).
- **Web:** the Control UI (`ui/`, 2025-12-18) covers chat, sessions sidebar, subagents panel, settings, DM access queue, terminal, dashboards, portals and public session links.
- **CLI/TUI:** the `openclaw` CLI (onboarding wizard, `doctor --fix` migrations) and a TUI built on `pi-tui` (`08ce608ae74`, 2026-01-03).
- **HTTP APIs:** OpenAI-compatible and OpenResponses-compatible endpoints (`docs/gateway/openai-http-api.md`).
- **Voice:** Talk mode (realtime voice, WebRTC control over the gateway), voice wake, TTS (ElevenLabs, Azure, local) and STT (Deepgram, Whisper).

## 11. Models & providers

- **Layering:** Provider (auth + discovery + model refs) ≠ Model ≠ **Agent runtime** (`openclaw`, `codex`, `claude-cli`, `copilot`, `muse`) ≠ Channel (`docs/concepts/agent-runtimes.md`).
- **Provider coverage:** providers are plugins, over 60 of them: Anthropic, OpenAI, Google, Bedrock, Vertex, Azure Foundry, OpenRouter, Ollama, LM Studio, vLLM, SGLang, llama.cpp, Groq, Cerebras, DeepSeek, Mistral, xAI, Moonshot/Kimi, Qwen, MiniMax, GitHub Copilot, Vercel/Cloudflare AI gateways, LiteLLM and others. Transport lives in `@openclaw/ai` (forked `pi-ai`) plus `src/llm/providers/`.
- **Model catalogs:** manifest-owned, published as an atomic "prepared model runtime generation" per agent.
- **Auth profiles:** API keys and OAuth (including Claude/ChatGPT subscription OAuth and Claude CLI credential reuse) are stored per agent in SQLite. Secondary agents can inherit credentials. `SecretRef` placeholders and a 1Password plugin are available.
- **Failover** (`docs/concepts/model-failover.md`), in order:
  1. bounded same-model retry, continuing the transcript without replaying tools
  2. **auth-profile rotation** within the provider
  3. **model fallback** via `agents.defaults.model.fallbacks`
  - Unknown or retired models skip straight to fallback.
  - TPM exhaustion is tracked per model with a process-local admission gate.
  - Completed-but-discarded candidates still count in usage and cost.
- **Thinking levels:** `/think` (off through `ultra`) maps to per-provider reasoning params.

## 12. Evolution

| Date | Commit | Milestone |
|---|---|---|
| 2025-11-24 | `f6dd362d39b`, `16dfc1a5b92` | Initial commit: **warelay**, a WhatsApp relay CLI via Twilio + Tailscale Funnel |
| 2025-11-24/25 | `42f64279d56`, `0adc0ed7a6d` | Auto-reply by shelling out to **Claude CLI**; "Clawd" identity prompt and `~/clawd` scratchpad |
| 2025-12-05 | `5949ef0e2cc`, `b3e50cbb33a`, `690113dd73a` | Renamed **clawdis**; switched agent backend to **Pi in RPC mode** (bundled pi); macOS app begins (`a5164df293b`) |
| 2025-12-09 | `b2e7fb01a92` | "Gateway: finalize WS control plane", the daemon + WS architecture |
| 2025-12-07 → 12-15 | `4d3d9cca2ab`, `6d6c3ad2c45`, `b2378c01ea7`, `ac659ff5a74` | Telegram, iOS app, Android app, Discord |
| 2025-12-13/18 | `f9409cbe43d`, `208ba02a4a6`, `df0c51a63bf`, `cd729e83b6e` | Cron, browser control, web Control UI, Canvas host |
| 2025-12-20/22 | `d1850aaada6`, `2d7c5f8c535` | Managed skills; **Pi embedded in-process via SDK** |
| 2025-12-24/26 | `523d9ec3c2e`, `0d8e0ddc4ff` | Hooks; heartbeat runner (proactive agent) |
| 2026-01-01/03 | `596770942ad`, `cbac34347b6`, `0085b2e0a92`, `3b075dff8a4` | Signal, iMessage, Slack; **per-session Docker sandbox** |
| 2026-01-04 | `246adaa1191` | Renamed **clawdbot** |
| 2026-01-06/07 | `967cef80bc2`, `75c66acfd82` | Inbound DMs locked down by default (pairing); sub-agent announce/registry |
| 2026-01-11/12 | `cf0c72a557a`, `bf11a42c372` | Plugin architecture; memory vector search |
| 2026-01-18 | `5b4651d9ed1`, `c5e19f5c679`, `efdb33c9758`, `de3b68740aa`, `9fd9f4c8962` | Plugin SDK; **channels migrated to plugins**; exec host approvals; ACP; memory slot plugin |
| 2026-01-27/30 | `6d16a658e5e`, `9a7160786a7` | Renamed **moltbot**, then **openclaw** (3 days later) |
| 2026-02-02 | `4682c2e3e20` | ClawHub registry |
| 2026-02-26 | `a7d56e3554d` | ACP thread-bound external agents |
| 2026-03-06/15 | `fee91fefceb`, `ee7ecb2dd42` | Context-engine plugin slot; Anthropic/OpenAI vendors moved to plugins |
| 2026-04-10 | `dd26e8c44d4` | Codex app-server harness (pluggable agent runtimes) |
| 2026-05-10/13 | `93acb381595`, `f91de52f0d2` | Tool Search; first move of runtime state to SQLite |
| **2026-05-27** | **`bb46b79d3c1`** | **Pi internalized**: `@openclaw/agent-core` + `@openclaw/ai`; `pi` runtime id becomes an alias of `openclaw` |
| 2026-08-26 | `6d1c1c9f573` | Heartbeat unified under cron |
| 2026-09-16/21 | `f9a7f104c22`, `09e06495a39` | Rust gateway client/node host; Code Mode on QuickJS |
| 2026-10-10/22 | `a9c69209f96`, `5b4f83ce861` | Solid 2 UI alongside Lit; heartbeat executor retired |

## 13. Distinctive design bets & WHY

- **Gateway-as-control-plane, agent-as-tenant.**
  - Evidence: one WS protocol for operators *and* device nodes (`docs/gateway/protocol.md`); one daemon owns channels, cron and state.
  - Rationale: a personal assistant must be always-on and reachable from any messenger, and act on any device. A CLI-session harness cannot do that.
  - Trade-off: a huge stateful daemon. 2,971 entries in `src/gateway/`, generation and lease machinery, restart recovery, and Doctor migrations for every config change.
- **Fork the agent core rather than depend on it.**
  - Evidence: `bb46b79d3c1` removed `pi-agent-core`, `pi-ai` and `pi-coding-agent`. Before that, OpenClaw carried pnpm patches on pi-ai and pinned bumps (`0dbb5691870` "bump Pi to 0.40.0 and revert PR #454 pi-ai patch").
  - Rationale: OpenClaw needed streaming-time tool execution, writer fences, steering checkpoints, async tools and Responses continuation. Patching an upstream at ~16k commits/month was untenable.
  - Trade-off: it lost Pi's upstream fixes; the attribution notice keeps the license chain.
- **Main-session collapse + `non-main` sandbox.**
  - Evidence: DMs from every channel collapse to `agent:<id>:main`, while groups get isolated keys. Sandbox mode `non-main` (`docs/gateway/sandboxing/modes-scope-and-backend.md`).
  - Rationale: "you" are one continuous conversation across WhatsApp, Telegram and the Mac. Strangers in groups are the threat, so they get containers while you get full host access.
  - Trade-off: the default host exec mode is `full`, a deliberately permissive personal-trust posture. The DM pairing gate is the real perimeter.
- **Persona as files (SOUL.md / IDENTITY.md / USER.md / MEMORY.md).**
  - Evidence: `WORKSPACE_BOOTSTRAP_FILENAMES`; "no hidden state" memory.
  - Rationale: files are inspectable, git-able and user-editable, and the agent can edit them itself ("Remember that I prefer TypeScript").
  - Trade-off: prompt budget pressure (20k per file / 60k total caps), plus a provenance/quarantine system to stop injected content from poisoning memory.
- **Prompt-prefix stability as an architectural invariant.**
  - Evidence: explicit cache boundary; per-turn facts in a separate runtime-context message; refreshed sections appended as messages; prompt snapshots in CI; Anthropic server-side tool-result clearing; TTL-gated local pruning.
  - Rationale: an always-on assistant with long-lived sessions lives or dies on cache-hit cost.
  - Trade-off: changes to stable-prompt content wait until the next session.
- **Queue modes as a first-class UX concept.**
  - Evidence: `steer`/`followup`/`collect`/`interrupt`, steering checked between every tool call in `agent-loop.ts:executeToolCallGroups`, and the session controller mailbox.
  - Rationale: chat users fire several messages in a row, which a terminal user does not.
  - Trade-off: substantial concurrency machinery (writer claims, lane admission, durable ingress).
- **Runtime pluralism.**
  - Evidence: the `agentRuntime.id` harness registry. Codex app-server is selected implicitly for official OpenAI Responses routes, and Claude CLI is a backend.
  - Rationale: subscription auth and vendor-native loops (Codex's tools and compaction) can beat a generic loop. OpenClaw keeps channels, memory and hooks as the stable contract around whichever loop runs.
- **Small core, capable plugins**, codified as a capability ladder.
  - Evidence: ~150 extensions; even Anthropic/OpenAI and browser/canvas are plugins.
  - Rationale: "Model-facing core additions cost ongoing context" (root `AGENTS.md`).

## 14. Teaching excerpts

**(a) The Pi-derived double loop with OpenClaw steering checkpoints** (`packages/agent-core/src/agent-loop.ts`, trimmed):
```ts
while (true) {
  let hasMoreToolCalls = firstTurn || !prepareContinuation;
  while (hasMoreToolCalls || pendingMessages.length > 0) {
    if (pendingMessages.length > 0) injectedMessage = await commitPendingMessages();
    const streamed = await streamAgentResponse(state.context, config, signal, emit, newMessages,
      (msg, toolCalls, sig, toolEmit, sched) => executeToolCalls(/* runs DURING streaming */));
    hasMoreToolCalls = streamed.continuationRequired ||
      (message.stopReason === "stop" && message.endTurn === false && !executedToolBatch?.terminate) ||
      (executedToolBatch !== undefined && !executedToolBatch.terminate);
    pendingMessages = executedToolBatch?.steeringMessages ?? [];
    if (executedToolBatch?.repeatStop) { /* emit TOOL_REPEAT_LIMIT failure, agent_end */ }
    if (pendingMessages.length === 0) pendingMessages = await getSteeringAtCheckpoint(config);
  }
  pendingMessages = (await config.getFollowUpMessages?.()) || [];
  if (pendingMessages.length === 0) break;
}
```

**(b) Workspace bootstrap files, in prompt order** (`src/agents/workspace-bootstrap-policy.ts`):
```ts
export const WORKSPACE_BOOTSTRAP_FILENAMES = [
  DEFAULT_AGENTS_FILENAME,   // AGENTS.md
  DEFAULT_SOUL_FILENAME,     // SOUL.md
  DEFAULT_IDENTITY_FILENAME, // IDENTITY.md
  DEFAULT_USER_FILENAME,     // USER.md
  DEFAULT_BOOTSTRAP_FILENAME,// BOOTSTRAP.md (new workspaces only)
  DEFAULT_MEMORY_FILENAME,   // MEMORY.md
] as const;
```

**(c) Multi-replace edit tool schema** (`src/agents/sessions/tools/tool-schemas.ts`):
```ts
const replaceEditSchema = Type.Object({
  oldText: Type.String({ description: "Exact original text; unique and non-overlapping in this call." }),
  newText: Type.String({ description: "Replacement text." }),
});
export const editSchema = Type.Object({
  path: Type.String({ description: "File path; relative/absolute." }),
  edits: Type.Array(replaceEditSchema, {
    description: "Targeted replacements against original file; no overlap/nesting. Merge nearby changes.",
  }),
});
```

**(d) Per-turn authority gates the call, not the schema**: the tool stays visible so the prompt prefix stays cached (`src/agents/agent-tool-availability.ts`):
```ts
export function gateAgentToolExecution<T extends AnyAgentTool>(tool: T, message: string): T {
  return markAgentToolExecutionUnavailable(copyAgentToolAvailability(tool, {
    ...tool,
    // Preparation can perform work too; a denied call must not enter the source path.
    prepareArguments: undefined,
    // A denial is guidance for the model, not a tool failure that fails the run;
    execute: async () => markToolExecutionRefused(textResult(message, { gated: true }), { kind: "gated", ... }),
  }));
}
```

**(e) A channel is just a plugin entry** (`extensions/telegram/index.ts`):
```ts
export default defineBundledChannelEntry({
  id: "telegram", name: "Telegram", description: "Telegram channel plugin",
  importMetaUrl: import.meta.url,
  plugin:  { specifier: "./channel-plugin-api.js", exportName: "telegramPlugin" },
  secrets: { specifier: "./secret-contract-api.js", exportName: "channelSecrets" },
  runtime: { specifier: "./runtime-setter-api.js", exportName: "setTelegramRuntime" },
  registerFull: (api) => { registerTelegramMiniApp(api); registerTelegramWidgetPresenter(api); },
});
```

## 15. Comparison hooks

| key | value |
|---|---|
| loop_style | Forked Pi double loop (inner: model↔tools + steering checkpoints; outer: follow-up queue), inside a Gateway runner with attempts, fallback and finalization passes; tools execute during streaming; pluggable harness (`openclaw`/`codex`/`claude-cli`) |
| edit_tool | `edit` with `edits[{oldText,newText}]` multi exact-replace (worker-planned, fuzzy Unicode normalization, write verification) + `apply_patch` |
| shell_model | `exec` with `host=auto\|sandbox\|gateway\|node`, `yieldMs` 10s → background `process` handle, PTY, durable systemd/launchd units, Linux cgroup memory/IO budgets |
| sandbox | Off by default; `mode off\|non-main\|all`, `scope agent\|session\|shared`; Docker (default) / Podman / SSH / OpenShell / Crabbox; role-required sandbox |
| approval_model | `tools.exec.mode deny\|allowlist\|ask\|auto(LLM reviewer)\|full`; host default `full`; approval files can only tighten; approvals via app/UI/chat; plugin `before_tool_call` block |
| compaction_trigger | min(75% window, window−reserve) proactive; pre-request at min(budget, 90%); overflow error → compact+retry; manual `/compact`; safeguard quality audit; context-engine slot can replace it |
| subagents | `sessions_spawn` (announce back), depth ≤5 default, ≤5 children/session, `context: fork` optional, minimal prompt, Swarm collectors, plus ACP external agents |
| mcp | Yes, client (stdio/HTTP, OAuth), 2,000-char instruction cap, Tool Search deferral; also exposes itself via `mcp-relay` |
| skills | `SKILL.md` + frontmatter install metadata; workspace > .agents > managed > bundled (53); ClawHub registry; agent can author skills |
| hooks | Typed plugin hooks (`before_prompt_build`, `before_tool_call`, `tool_result_persist`, `before_agent_reply`, message_*, compaction, session/gateway lifecycle) + `HOOK.md` internal hooks + HTTP webhooks |
| memory | Markdown in workspace (`MEMORY.md` injected, `memory/*.md` on demand) + hybrid FTS/vector `memory_search`; "dreaming" consolidation; SQLite transcripts |
| surfaces | ~40 chat channels (WhatsApp/Telegram/Slack/Discord/iMessage/Signal/Matrix/Teams…), macOS/iOS/Android/Linux apps as nodes, web Control UI, CLI/TUI, OpenAI-compatible HTTP, realtime voice |
| providers | 60+ provider plugins over `@openclaw/ai` (forked pi-ai); per-agent auth profiles (API key + OAuth); same-model retry → profile rotation → model fallback |
| language | TypeScript (Node/Bun) + Swift/Kotlin apps + Rust node host/client |
| notable_unique_feature | Always-on multi-channel Gateway daemon where DMs from every messenger converge on one "main" session, devices join as capability nodes, and the agent loop itself is swappable (forked Pi, Codex, Claude CLI) |

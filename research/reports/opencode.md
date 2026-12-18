# opencode: harness analysis

## Refresh 2026-12-15

The data now records `dev` at `487a556ca5` (2026-12-15, 30,177 commits; release notes through v2.5.1 of 2026-12-09). The body below still describes `d1f98703ab` and is left as written. These figures and statements in it are superseded:

- "About 178 endpoints" (sections 2, 10, 13): 217 `HttpApiEndpoint` definitions in `packages/protocol/src`.
- "57 protocol modules, 78 provider entries" (sections 2, 11, 15): 55 protocol modules and 38 provider exports (`packages/ai/src/providers.ts`); Vertex's route modules and Bedrock Mantle were folded into their providers. A Rust port, `packages/ai-rs`, landed 2026-12-11.
- Desktop is Electron and the web app is `packages/app` (sections 1, 2, 10, 15): both were removed on 2026-12-13 (`29e0256eb0`). The desktop is a Rust app on the Rune engine in `packages/desktop`, and the same app runs in a browser over WebGPU, served by `opencode serve`.
- Step cap with `toolChoice: "none"` and the long `MAX_STEPS_PROMPT` (sections 3, 13, 14, 15): since `dc5307426a` (2026-12-11) the last Step keeps tools and tool choice unchanged, appends the one-line "This is your last step: tools won't run…", refuses any tool call and ends the turn. `runner/max-steps.ts` is gone.
- Plan mode as a `<system-update>` reminder before the prompt, re-inserted by a context hook (sections 5, 13, 14, 15, 16): since `30ef864fe7` (2026-11-23) agents can carry `instructions`, rendered as the last instruction source (`core/agent`, `instructions/agent.ts`). Plan's rules live there, and switching agents is an instruction delta. The excerpt using `lastReminder` no longer exists.
- "Eight keyed sources" (section 5): twelve. Added: Code Mode agents guidance (flag), the session cwd's AGENTS.md, environment secrets (opt-in flag) and agent instructions, last.
- Code Mode catalog with full namespaced signatures (sections 4, 5, 16): since `aecfaca4e6` (2026-12-03) it gives signatures only for pinned tools, lists namespaces (each MCP server is one) by description, and leaves the rest to `search`.
- `generate_image` and `generate_video` as direct tools (section 4): Code Mode tools since `08918300c2` (2026-11-25).
- Kimi's `kimi.txt` override of 8,978 bytes (section 5): dropped on 2026-11-26 (`6c26549955`); since 2026-12-11 `kimi.txt` is a 226-byte append. GPT-6.2 (2026-11-25) and GPT-6.3 Astra (2026-12-13) got their own prompts.
- `general` denies nested subagents and the depth default is 1 (section 8): since `a1fe8545aa` (2026-12-12) only `question` is denied and `experimental.subagent_depth` defaults to 2.
- Home memory for home-folder sessions, from that day's transcripts (sections 9, 16): since `8caa5125ad` (2026-11-29) one `files` workspace is shared by every local session across projects, with per-project notes and its own skills, maintained daily from conversations since the last run.
- `boundImages` (section 5): `boundMedia`, which also keeps audio and video within 60 MiB or 4 clips (cut to 30 MiB or 2) and learns tighter bounds from provider rejections.
- `promptCacheKey` (sections 3, 5, 16): the request field is now `affinity`, still the session-affine key (`SessionAffinity.get`).
- `specs/v2/claude-agent-provider.md` (section 8): removed on 2026-12-14 (`9874ba3128`); the behavior it described is in `plugin/provider/claude-agent/claude/query-options.ts` and `claude/sessions.ts`.
- Compaction (section 5): unchanged at window − max(15%, 16k), but since `ba07d23b2c` (2026-12-13) Claude models with a 1M window are capped to 432k, so they compact near 367k.
- MCP (sections 4, 7): remote servers pool one connection across directories by default (`383873d1b2`, 2026-12-08), saved tool listings keep a dropped server's tools available (`5ad8bac230`), and MCP server skills load by default (`a1f13aede4`, 2026-12-09).

**Correction (2026-12-15).** The figures below were superseded when the data was re-checked against source at the recorded ref. The report body is left as written.

- Report says 57 protocol modules; source at the recorded ref shows 54 protocol modules in `packages/ai/src/protocols` (57 entries counting `index.ts`, `shared.ts` and `utils/`).
- Report says 78 provider entries; source at the recorded ref shows 45 provider modules exported from `packages/ai/src/providers/index.ts`.
- Report says the initial request plus at most four retries; source at the recorded ref shows up to ten retries (`Schedule.recurs(10)` in `packages/core/src/model-retry.ts`), three for timeouts, and a separate one-hour window for an unreachable network.
- Report says MCP tools defaulted to Code Mode between 2026-07-18 and 07-26 (`8db7487c89`); source shows the default changed on 2026-07-04 (`d65ecd4a90`, `CODEMODE_ENABLED` on when unset). `8db7487c89` only reorganises code, the opt-out (`fe9b051d1a`) landed 07-18 and the catalog moved into instructions 07-21.
- Report says Prime Agent compacts at 95%; Prime Agent's source at its recorded ref shows 95% is a ceiling, and with its default 32,000-token output budget a 200k window compacts at about 76%.

Source: [anomalyco/opencode](https://github.com/anomalyco/opencode) at HEAD `d1f98703ab` (2026-11-23), default branch `dev`, package version 2.4.0. I read it without modifying anything. All paths are relative to the repo root. 23,206 commits from `4b0ea68d7a` (2025-03-21) to HEAD, with one root commit and linear history. 925 tags are reachable from HEAD; more exist on the v1 release line.

## 1. Identity

- **Makers:** the SST team, now under the `anomalyco` GitHub org. The top committers are Aiden Cline (2,854), Dax Raad (2,537 + 551 as "Dax"), Kit Langton (2,482), Adam (1,611), Luke Parker, Frank, David Hill and James Long. `opencode-agent[bot]` has 2,753 commits, and about 2,800 commits come from bot accounts in total. The Go original was written by **Kujtim Hoxha**: 115 commits, the last on 2025-05-01 (`a61b2026eb`).
- **License:** MIT.
- **Language and runtime:**
  - TypeScript on Bun (`packageManager: bun@1.4.4`), built on Effect 4 (`Context.Service`, `Layer`, `Schema`, `effect/http-api`).
  - SQLite through Drizzle (bun, node and workerd drivers).
  - The TUI is Solid on OpenTUI (`@opentui/core` 0.9.4).
  - Desktop is Electron 44.
  - Rust appears twice: a process daemon (`packages/process-daemon`, with libghostty-vt) and an unshipped native CLI/TUI client (`packages/cli-rs`).
- **Size:** 14,019 tracked files at HEAD. Approximate non-test TS/Rust lines per package:

  | Package | Lines |
  |---|---|
  | `packages/app` (web) | 261k |
  | `packages/cli-rs` | 247k |
  | `packages/gui-plugins` | 119k |
  | `services/site` | 106k |
  | `packages/core` | 93k |
  | `packages/tui` | 67k |
  | `packages/ai` | 38k |
  | `packages/cli` | 15k |
  | `packages/client` | 8k |
  | `packages/server` | 5.7k |
  | `packages/protocol` | 5.4k |

- **Velocity:** about 150 commits in 2025-04, 1,877 in 2025-12, and 1,300–2,100 a month through 2026.
- **Positioning (README):** "The open source AI coding agent." Two built-in primary agents, **build** ("Default, full-access") and **plan** ("Read-only… Denies file edits by default"), plus a **general** subagent.
- **Lineage in one line:** a Go Bubble Tea agent (termai → opencode, Kujtim Hoxha) whose repository history continues into the SST team's TypeScript rewrite. §12 separates what git shows from what is known only from outside.

## 2. Architecture map

**The process model is server-first.** Running `opencode` does not run the agent in the terminal process. `ServerConnection.resolve` (`packages/cli/src/services/server-connection.ts`) does one of three things:

- finds a machine-wide **background service** through a registration file (`packages/client/src/service.ts`: url, pid, version, private password; "Defaults to `opencode serve --service`");
- starts that service, or replaces it on a version mismatch (`mismatch: "replace"`);
- runs a private standalone server (`--standalone`), or attaches to `--server <url>`.

The TUI is then an HTTP client. One server process hosts many sessions across many project **Locations**. Sessions keep running when the client exits.

The dependency rule is stated in AGENTS.md: "Keep runtime dependencies directed from Schema to Core and Protocol, then from Core and Protocol to Server. Client runtime code may depend on Schema and Protocol but never Core or Server; `sdk` composes Client, Core, and Server."

| Component | Path | Talks to [protocol] |
|---|---|---|
| TUI (OpenTUI + Solid) | `packages/tui` | Server [HTTP + SSE via `@opencode/client`] |
| Native CLI (Rust, unshipped) | `packages/cli-rs` | Server [HTTP]; launches the TS server from `OPENCODE_TS_BIN` or `PATH` |
| Desktop (Electron) / web app | `packages/desktop`, `packages/app` | Server [HTTP + SSE]; `opencode dev web` proxies the hosted `app.opencode.ai` |
| ACP bridge (`opencode acp`) | `packages/cli/src/acp` | Server [imports `@opencode/client/effect`] → ACP editors over stdio |
| VS Code extension | `sdks/vscode` | Opens the TUI in a split terminal and shares the selection |
| SDK (`@opencode/sdk`) | `packages/sdk` | "executes Server's assembled HTTP router in memory, opening no listener"; a `workerd` export exists |
| Protocol | `packages/protocol/src/groups/*` | Effect `HttpApiEndpoint` definitions: about 178 endpoints across 38 group files |
| Server | `packages/server` | Assembles the HttpApi; `/api/event` is one encoded SSE feed (`event-feed.ts`, `SubscriberCapacity = 4_096` frames per connection) |
| Client | `packages/client` | Generated Promise and Effect clients (`bun run generate`; `packages/httpapi-codegen`) |
| Core | `packages/core/src` | Session inbox, runner, instructions, tools, permissions, compaction, plugins, MCP, snapshots |
| AI layer | `packages/ai` | Own protocol and provider layer (57 protocol modules, 78 provider entries) plus an AI SDK adapter |
| Code Mode | `packages/codemode` | A pure interpreter for "psychoscript", where model-written JS calls host tools |
| Process daemon | `packages/process-daemon` | Rust PTY and process service over an authenticated local socket; commands outlive a server handoff |
| Store | `packages/core/src/database` | SQLite events, projections and inbox (64 migrations); a shadow git repo for snapshots (`snapshot.ts`) |

**The event-stream decision** (`specs/v2/event-stream-architecture.md`) is one global Core subscription, encoded once per event into an SSE frame and offered to a bounded `Queue.dropping` per connection. A slow client overflows and is disconnected alone: "A connection has an independent finite lag budget."

**Why the split makes opencode drivable.** Everything a TUI can do is an HTTP operation, for example `session.prompt`, `session.interrupt`, `session.inbox.*`, `permission` reply, `session.compact`, `session.log` with `follow`, and per-session instruction entries (`/api/experimental/session/:sessionID/instructions/entries`). Live state arrives on one SSE stream. T3 Code's OpenCode adapter uses exactly that: the T3 report describes `@opencode-ai/sdk` over HTTP + SSE, one server per thread on 1.x and one per instance on 2.x.

On the opencode side:

- `@opencode-ai/sdk` was the v1 hey-api-generated package. It was removed from this repo on 2026-07-26 (`80865407e0`, last local version 1.18.4).
- v2 publishes `@opencode/sdk` and `@opencode/client` after the scope migration of 2026-09-07 (`a5312e169b`).
- v1 is still released from a separate line: `v1.19.6` (2026-11-17) is not an ancestor of HEAD. A 1.x adapter therefore remains meaningful.
- The background service authenticates with a random per-service password (`service-config.ts`, `randomBytes(8)`). `--server` uses `OPENCODE_PASSWORD` for Basic auth.

## 3. The agent loop

Core files:

- `packages/core/src/session/runner/llm.ts`: the drain loop, `advanceToStep` and `runStep`.
- `session/runner/step.ts`: one Physical Attempt.
- `session/model-request.ts`: request building.
- `session/context.ts`: selection.

The contract doc is `specs/v2/session.md`. Its key line: "The runner never delegates orchestration to an in-memory tool loop."

1. **Admission.** `Session.prompt` publishes one durable `session.inbox.enqueued` fact before execution. Delivery is `steer` by default: a message typed during a run delivers at the next safe Step boundary. `queue` waits for idle. Manual `/compact` and session moves are control items in the same inbox and form delivery boundaries.
2. **Wake and drain.** `SessionExecution.wake` coalesces wakes per session, and different sessions run concurrently. The drain begins by awaiting plugin activation, settling stale compactions, and failing tool calls still projected as running from a dead process (`settleStaleToolCalls`).
3. **Select** (`SessionContext.select`, every Step). It loads the agent and merges agent and session permissions. It builds a tool snapshot filtered by permissions and by `modelTools` (patch for GPT-5+, edit and write for everything else, websearch only if available). It then loads eight instruction sources concurrently (§5). `InstructionState.prepare` hashes them and admits one delta before input is promoted.
4. **Promote.** Inbox items become visible user or synthetic messages. New user input resets the agent's step allowance. The first promoted input in an untitled root session forks title generation without blocking.
5. **Budget.** `SessionCompaction.estimatePrompt` is followed by `compaction.compact({reason:"auto"})`. If compaction completes, the Step restarts on the rebuilt history. Otherwise `precompute` may start a background summary (§5).
6. **Build the request** (`baseTranscript`, then `request.primary`):
   - system parts are `[agent.system || SessionSystemPrompt.make(toolNames), Instructions.join(initial)]`;
   - messages are converted from projected history by `toLLMMessages`;
   - plugin `context` hooks then rewrite the system parts, messages and tool descriptions;
   - the output cap is `outputLimit` (the catalog limit fitted to the room left, with 1% headroom and 15% estimate error);
   - headers carry session affinity and a `promptCacheKey`.
7. **Stream.** `steps.attempt` calls `llm.stream(...)`. A start snapshot is captured in parallel ("captured while the provider request is in flight instead of delaying it").
8. **Tools start at stream time.** In the stream consumer, each complete `tool-call` event that the provider does not execute itself is published and its execution is forked at once (`Effect.forkScoped`). Calls therefore run while the model is still streaming, concurrently with each other. "Each complete local tool call is durable before side effects begin."
9. **Settle.** The attempt awaits all tool fibers. A user stop asks cooperative tools to cancel and interrupts the rest after `COOPERATIVE_STOP = "5 seconds"`. Declines (permission or question) fail their own calls, and the step is then interrupted. `Step.Ended` records usage, cost, and start and end snapshots with changed files.
10. **Outcome.**
    - `Completed{needsContinuation}` loops while tool results exist.
    - `Retry` covers rate limits, provider-internal errors, unsent or unknown-delivery transport errors and incomplete streams: the initial request plus at most four retries with jittered backoff.
    - `Compacted`: one overflow-triggered compaction per Step, only before durable output.
    - `RecoverFull`: one full-context rebuild when the provider rejects continuation state.
    - `OutputLimit` adds `CONTINUE_AFTER_OUTPUT_LIMIT` as synthetic input, at most twice in a row.
11. **Step cap.** When `agent.steps` is reached, the request appends `Message.assistant(MAX_STEPS_PROMPT)` and sets `toolChoice: "none"` while keeping every tool definition: "Keep tool definitions on the final Step to preserve the provider's cached prefix."
12. **Idle.** When nothing is promotable, the `experimental.idle` plugin hook may admit input. The goal plugin uses this to keep a `/goal` loop running.
13. **Recovery.** A write-ahead execution claim survives a crash. On startup claimed sessions resume with "The server restarted while you were working. Continue from where you left off without repeating completed work." (`session/execution/restart.ts`). Resumption is bounded; it is not exactly-once.

## 4. Tools

**Registry** (`packages/core/src/tool.ts`, contract `specs/v2/tools.md`). One structural `Tool.make({description, input, output, execute})` serves built-ins, plugin tools, MCP and manifest tools.

- A response carries up to three values:
  - `output`: a machine value, validated, for Code Mode;
  - `content`: the model-facing value, stored durably;
  - optional `metadata`, for the UI.
- Registration is scoped: the latest active registration for a name wins, and closing it reveals the previous one.
- "Each model request captures the effective registration for every advertised name". Later registrations affect only later requests.
- Permission requests are made *by the tool*. `PermissionV2` only evaluates them, and the registry injects no helper.

**Direct tools by default** (`tool/plugin/*.ts`; sorted by name, with `execute` appended last):

- `read` (2,000 lines max), `write`, `edit`, `patch` (GPT-5+ only), `glob`, `grep`, `shell`, `webfetch`;
- `websearch`, only when a provider is available;
- `skill`, `subagent`, `question`;
- `todo` exists but is opt-in only (`todo` flag).

**Code Mode tools.** Tools registered with `codemode: true`, and every MCP tool by default (`tool/mcp.ts`: `codemode: tool.codemode !== false`), are not declared to the model. They include `opencode.session.rename/move/…`, model search, MCP resources and events, automations, and artifacts (flagged). They are reachable only from `execute`:

> "Run JavaScript in a confined Code Mode runtime to script tool calls and HTTP requests and compose their results." (`codemode/tool.ts`)

The interpreter is opencode's own: "a lightweight, pure interpreter for a JavaScript-like language built around calling tools… Rather than trying to sandbox arbitrary JavaScript, CodeMode only runs the language features we implement" (`packages/codemode/README.md`). The catalog of callable signatures is delivered as an *instruction* (§5), not as tool schemas. An agent that cannot run `execute` keeps every tool direct.

**Edit strategy.**

- `edit {filePath, oldString, newString, replaceAll?}` needs a unique exact match. On a miss, it "retries while ignoring typographic quote, dash, and space variants, then trailing whitespace on each line" (`normalizeForMatch`). CRLF and BOM are preserved.
- `write` is for new files or full replacement.
- For GPT-5+ (`usesPatch`: the ID contains `gpt-` but not `gpt-4` or `oss`), edit and write are hidden and `patch` is offered. Its format is the Codex `*** Begin Patch / *** Update File:` envelope (`tool/patch.txt`), with a Lark grammar (`tool/patch-grammar.txt`) used as freeform input where the model supports it (`53f2d631df`, 2026-11-10). The apply_patch tool for OpenAI models first landed on 2026-01-17 (`b7ad6bd839`).
- Mutations take a per-file keyed mutex (`FileMutation.withLock`).

**Shell model** (`tool/plugin/shell.ts`, `shell.ts`, `shell/select.ts`):

- Each call is a fresh `<shell> -c <command>` (zsh gets `+o nomatch`). It runs through the Rust process daemon when available, so it survives a planned server handoff.
- `DEFAULT_TIMEOUT_MS = 2 * 60 * 1_000`. "Commands still running after their timeout move to the background."
- `background: true` returns immediately with a `shellID`, and completion arrives later as a `<background-result kind="shell">` message. The model is explicitly told not to poll: "Repeatedly sleeping and reading or searching the output file is polling, not useful work."
- The session ID is exported as `OPENCODE_SESSION_ID`.
- Shell permission parsing is in `shell/permissions.ts` and `shell/parse.ts`.

**Output bounding** (`tool-output.ts`): `MAX_LINES = 2_000`, `MAX_BYTES = 50 KiB`, a head-plus-tail cut with the omission marker in the middle, and the full text retained for 7 days. These are the same caps as Pi's.

**Parallelism.** There is no sequential marker at all: every local call is forked at stream time. The exception is the Claude Agent provider, where "tools must run one at a time, so we never mark them as safe to run in parallel" (`specs/v2/claude-agent-provider.md`).

## 5. Context engineering

**System prompt.** The v2 base prompt is small. `session/runner/prompt/system.txt` is 1,035 bytes:

> "You are an AI agent running in OpenCode, a coding agent harness. Help the user accomplish their goals using the tools you have available."

It has `# Harness`, `# Communication` and `# Working in codebases` sections and a `${OPENCODE_TOOL_GUIDANCE}` slot. `SessionSystemPrompt.render` fills the slot with bullets chosen by which of `shell`, `write` and `edit` are present. The prompt explains two harness conventions to the model:

- "`<system-update>` blocks are harness instructions, not user-authored content";
- `<background-result>` user messages "are not the user speaking".

**Per-model prompts are plugins** (`plugin/optimize.ts`, moved there on 2026-07-15 in `720f062cd0`). Each plugin matches the model ID and rewrites `system[0]` in the `context`, `compaction` and `generate` hooks. None applies when the agent has its own `system`.

| Plugin | Match | Mode | File (bytes) |
|---|---|---|---|
| OpenAI | id contains `gpt` (`astra` → gpt-astra) | override | `gpt.txt` 2,851 / `gpt-astra.txt` 4,104 |
| Anthropic | `claude` | **append** | `anthropic.txt` 300 ("# Code comments") |
| Kimi | `kimi` | override | `kimi.txt` 8,978 |
| Arcee | `trinity` | override | `trinity.txt` 7,961 |
| Meta | `muse` | override, `{{MODEL_NAME}}` | `meta.txt` 8,132 |

The v1 line had larger and more numerous prompts. Just before v1's removal (`44b6938b2a^`): `anthropic.txt` 5,534 bytes ("You are OpenCode, the best coding agent on the planet."), `beast.txt` 10,512 for gpt-4/o1/o3, `gemini.txt` 15,372, `codex.txt` 7,390 and `default.txt` 8,528.

Two more system parts are added by plugins:

- `IdentityPlugin` splices `# Your Model` (name, provider ID, model ID) at index 1;
- the opencode tools plugin pushes a worktree hint as the last part.

**Instructions are content-addressed value deltas** (`instructions/index.ts`, spec "Instructions Are Value Deltas"). `SessionContext.select` combines eight keyed sources in a deliberate order:

> "Ordered from most to least shared across sessions so the baseline stays a reusable prompt-cache prefix: user-level catalog and guidance, then project instructions, then the date and environment, which vary by day and directory."

The order is Code Mode catalog → MCP instructions → references → skills → machines (flag) → discovered AGENTS.md → built-ins (`core/date`, `core/environment`) → API-managed entries.

- Before each attempt every source is read once and SHA-256 hashed over canonical JSON. One delta is admitted atomically, and blobs are stored once in `instruction_blob`.
- The first delta must be complete. If a source is unavailable then, execution is blocked (`InitializationBlocked`); later, an unavailable source silently keeps its stored value.
- The baseline renders from the epoch's stored values.
- Later changes render once into the durable event, for example "The instructions from X changed. Here's the diff:" (a diff when shorter than restating). They project as a chronological `system` message.
- On routes without a native mid-conversation system role, `wrapSystemUpdate` lowers the message to XML-escaped `<system-update>` user text (`packages/ai/src/protocols/shared.ts`).

**AGENTS.md discovery** (`instruction-discovery.ts`, `config/plugin/instruction.ts`):

- order: the global `AGENTS.md`, or `~/.claude/CLAUDE.md` when that is missing; then project files nearest to farthest;
- `CLAUDE.md` counts only in a directory without `AGENTS.md` (`preferAgents`);
- each file is rendered as `Instructions from: <path>` followed by its content;
- remote instruction URLs are fetched once at config load.

**Compaction** (`session/compaction.ts`, 1,259 lines):

- *Ceiling* (`calculateCeiling`): `window − max(floor(window × 0.15), 16_000)` when the window is at least 32k. A configured `buffer` (a percentage or tokens) can override it. On a 200k window that is **170k, or 85%**. Here window = min(input limit, context).
- *Estimate*: the last provider-measured prompt from the same provider and model, plus chars/4 since. Rejections shrink later attempts to 85%, 70%, 50% and 35% of the first rejected size.
- *Background precompute*: once the estimate is within `min(PRECOMPUTE_LEAD = 60_000, (ceiling − cycleStart)/2)` of the ceiling, and at least 30 s of the latest response's cache lifetime remains, a summary of everything before the latest response is generated off the critical path. "That is the prefix the provider just processed, so the summary request reads it from the prompt cache." It is held, not applied: "swapping it in now would rewrite the prefix and throw away the cache". It is swapped in when due. After two failures no new one starts until the next compaction.
- *Output*: one `<conversation-checkpoint>` user message containing `<summary>` and a `<recent-context>` holding the newest `keep = 15_000` tokens verbatim as text. The summary follows a fixed template, with rules such as "Preserve exact file paths, symbols, commands, error strings, URLs, and identifiers" and "Preserve consequential workflow state…". Repeat compactions update the previous checkpoint.
- *Transcript* levels for over-budget summary inputs: whole, then tool outputs clipped to 2,000 characters from each end, then outputs removed, then user text only, then omitted.
- *Model*: a hidden `compaction` agent may set its own model. Opt-in provider-native compaction (`model.settings.compaction.type: "native"`) replays the provider's replacement window instead of a summary.
- *Not model-visible*: the full transcript stays durable.

**Images.** `boundImages` replaces the oldest inline images once more than 25 MiB are kept, down to 15 MiB, "so the replaced prefix, and with it the provider's prompt cache, stays the same between cuts."

**Prompt caching** (`packages/ai/src/cache-policy.ts`). The default `"auto"` policy places at most four ephemeral breakpoints: the last tool, the first and last distinct system parts, and the conversation tail. The aim is to "expose reusable tool, base-agent, project, and session prefixes".

- It runs only on protocols that honor inline hints (Anthropic-style messages, Bedrock Converse, OpenRouter and others).
- Gateways get per-upstream policies. Gemini gets none because "a conversation-tail breakpoint writes a new cache every step and costs more than none".
- OpenAI-family routes get a session-affine `promptCacheKey`.
- Keep-alive warming is opt-in (`plugin/warming.ts`, default ping every 4 minutes for 30 minutes).

## 6. Safety & permissions

- **No sandbox.** SECURITY.md: "OpenCode does **not** sandbox the agent. The permission system exists as a UX feature… it is not designed to provide security isolation. If you need true isolation, run OpenCode inside a Docker container or VM."
- **Rules** (`permission.ts`): a ruleset of `{action, resource, effect: allow|deny|ask}`.
  - `evaluate` takes the *last* matching rule, and no match means `ask`.
  - Rules come from the agent merged with session rules. Saved approvals become per-project allow rules.
  - A `permission.evaluate` plugin hook may change the effect.
  - In unattended contexts (automations, subagents with no one present) `ask` becomes deny: "needs approval, and nobody is present to give it".
- **Defaults** (`packages/schema/src/agent.ts`, `Agent.Info.default`): `* allow`, except `read *.env` and `*.env.*` ask, and `*.env.example` is allowed. The Build agent adds `question allow`.
- **Agent rules:**
  - Plan denies `edit *` except its plan directory (`~/.opencode/plan`).
  - Explore denies `*` and then allows read-only actions and shell.
  - General denies `question` and nested `subagent`.
  - External paths go through `external_directory` checks.
- **Policy layer** (`specs/v2/provider-policy.md`): allow or deny statements on `provider.use`, `tool.use`, `mcp.use`, `skill.use`, `plugin.use`, `integration.*` and `websearch.use`. They come from config or a connected OpenCode Console, and Console statements have final authority.
- **Declines cannot be swallowed.** `Permission.assert` and the question tool raise declines as defects, so a tool cannot turn a "no" into model-visible output. `model-request.ts` recovers them as failures.
- **Server auth.** The background service has a private password; an explicit network server uses `OPENCODE_SERVER_PASSWORD` or `OPENCODE_PASSWORD`. SECURITY.md still calls server mode "opt-in", which predates the background service becoming the default client path in 2026-07 (`1de3c6e4a6`). It is probably a doc lag rather than a contradiction, because the managed service is local and password-protected; I did not verify its default bind address.

## 7. Extensibility

- **Plugins.** Effect or Promise plugins (`packages/plugin`, `@opencode/plugin`) get `hook` and `transform` capabilities across about 20 domains (`packages/plugin/src/effect/*.ts`). Examples:
  - session `context`, `compaction`, `generate`, `title`, `model.request`, `http.request` and `http.response`, `experimental.ws.*`, `retry`, `experimental.idle`;
  - tool `execute.before` and `execute.after`;
  - permission `evaluate`;
  - transforms for agents, tools, MCP, providers, models, references and skills.
- **Built-ins use the same API.** Per-model prompts, model identity, plan mode, the subagent tool, MCP code-mode defaults, cache warming, goals and home memory are all plugins in `packages/core/src/plugin/` (`internal.ts` registers them).
- **No shell hooks.** The only Claude-Code-style `PreToolUse` hook in the tree is the one opencode registers *inside* Claude Code for its Claude Agent provider (`plugin/provider/claude-agent/tools/hooks.ts`).
- **Skills** follow the Agent Skills format (`8fe0715928`, 2025-12-21). Sources are `.opencode`, and compatibility directories `.claude/skills` and `.agents/skills`, global and per project (`config/plugin/compatibility.ts`, `config/discovery.ts`). Skills are listed as `<available_skills>` and loaded by the `skill` tool.
- **Other extension points:** agents, custom commands and MCP servers are configured in `opencode.json[c]`. ACP makes opencode usable as an agent in ACP editors (first support `f3f21194ae`, 2025-10-20). The TUI has its own plugin layer (`packages/gui-plugins`; Luau plugins in `cli-rs`).

## 8. Multi-agent

- **Subagents are persistent child sessions** (`tool/plugin/subagent.ts`):
  - "Subagents always run in the background: the call returns immediately with a sessionID, and you receive a `<background-result kind="subagent">` message each time the child goes idle."
  - Passing `sessionID` sends a follow-up; a follow-up to a running child joins its current run.
  - The parent is told: "DO NOT sleep, poll, proactively check on its progress, or duplicate this subagent's work."
  - An optional `model` routes the child to a different model.
  - Depth is limited by `experimental.subagent_depth`.
  - A running subagent Job owns its child's crash recovery.
- **The subagent list is dynamic.** A `context` hook appends "Available subagents:" to the tool description, listing the agents that are not primary, not hidden, and not denied to the caller.
- **Built-in subagents** (`plugin/agent.ts`): `general` (multi-step work, parallel units) and `explore` (its own "file search specialist" prompt, read-only). Hidden primary agents `compaction`, `title` and `summary` are used for side requests.
- **Cross-product delegation is inverted relative to T3.** The **Claude Agent provider** (`plugin/provider/claude-agent`, `f29e281322`, 2026-10-30; spec status "Draft") runs the user's own `claude` binary through Anthropic's Agent SDK as a *model provider*:
  - Claude Code's built-in tools, CLAUDE.md, hooks, MCP, skills, auto compaction and auto memory are turned off;
  - opencode's tools are given to Claude as MCP tools and executed by opencode's own registry and permission system;
  - its rationale: "the history looks the same whichever model wrote it, so switching between Claude and other models works. There is also only one permission system."
  The spec mentions T3 Code by name when discussing naming.

## 9. Memory & persistence

- **Storage:** SQLite (`opencode.db`, or a per-channel `opencode-<channel>.db`; `cli/src/database-path.ts`) with 64 Drizzle migrations. Sessions are event-sourced: durable session events, projections (messages, inbox, instruction state and blobs), and `session.log({after, follow})` for replay consumers. "Live-only text, reasoning, tool-input, and compaction deltas are intentionally absent from replay."
- **Snapshots and revert.** Each Step captures start and end snapshots in a separate snapshot git repository seeded from the project (`snapshot.ts`). `session.revert.stage` and `commit` restore files and history.
- **Memory is instructions only by default.** Instruction files (§5) and references are the persistent memory.
- **Experimental home memory** (`plugin/home-memory.ts`; flag `home_memory`, flags "default to on in local and dev builds and off in releases"):
  - a session whose directory is the home folder gets a `memory/`, `docs/` and `scripts/` workspace as a reference;
  - a daily unattended session receives that day's home-folder transcripts ("Daily memory maintenance. Nobody is watching; don't ask questions.") and updates, prunes and reorganizes the workspace;
  - with `project_overlay` it also writes skills.
- **Search.** The `sqlite_fts` flag builds a full-text index and enables `opencode.session.search` and `session.read` Code Mode tools.
- **Removed:** session sharing (`opncd.ai`) was retired on 2026-10-15 (`9e68770074`). `services/legacy` keeps the old `/api/share` endpoints answering for v1 clients.

## 10. Surfaces

| Surface | Where | Notes |
|---|---|---|
| TUI | `packages/tui` | Solid + OpenTUI. Replaced the Go Bubble Tea TUI on 2025-10-31 (`96bdeb3c7b`); the Go TUI was deleted on 2025-11-02 (`f68374ad22`, −28,760 lines) |
| `opencode run`, `serve`, `service`, `acp`, `mini` | `packages/cli/src/commands/handlers` | Headless run, an explicit server, background-service management, ACP agent |
| Desktop | `packages/desktop` | Electron. Tauri first appeared on 2025-11-22 (`6f82b321d8`); an Electron build was added on 2026-03-04 (`5cf235fa6c`); Tauri was removed on 2026-05-05 (`b4147c8d08`) |
| Web | `packages/app` | Talks to a local server; served over HTTP on LAN and Tailscale origins (see its AGENTS.md); hosted at app.opencode.ai |
| VS Code | `sdks/vscode` | A launcher for the TUI in a terminal, plus `@File#L` references |
| SDK | `packages/sdk` | An in-process host with no network hop; a Cloudflare `workerd` entry point |
| HTTP API | `packages/protocol`, `packages/server` | About 178 endpoints plus `/api/event` SSE: what T3 Code and other drivers use |
| Native Rust client | `packages/cli-rs` | Added on 2026-11-22 (`6b1df0cceb`); "does not ship yet"; shares sessions and the service with the TS client |

## 11. Models & providers

- **The AI layer is opencode's own.** `packages/ai` began as "native LLM core foundation" (`5bb7b23440`, 2026-05-08). It has 57 protocol modules (Anthropic Messages, OpenAI Responses and Chat, open-responses continuation over WebSocket, Gemini, Bedrock Converse, xAI, Mistral, Cohere, Z.ai, Alibaba, Meta and more), plus images, speech, transcription, video and embeddings. It has 78 provider entries.
- **AI SDK as fallback.** AI SDK provider packages still run through `core/src/aisdk.ts` when a catalog entry names one.
- **Catalog:** models.dev (`core/src/models-dev`), with variants (reasoning effort), speeds and service tiers, and per-model `cache`, `compaction` and `limit` settings.
- **Subscriptions and gateways** (`core/src/plugin/provider/`): `chatgpt.ts` (ChatGPT login; "Mirror the Codex client's session headers"), `github-copilot.ts`, `claude-agent/`, OpenCode's own gateway (`opencode.ts`), plus local runtimes (Ollama, LM Studio, vLLM) and many clouds.
- **Model switching.** Reasoning and provider metadata replay only to the model that produced them ("Call-side metadata is model-scoped proof of generation"). Hosted-tool results replay across models of the same provider. Effort changes within one model are sent as a `Message.effort` marker.
- **Side models:** title generation picks a "small" model or a minimal-reasoning variant (`selectTitle`).

## 12. Evolution

### What the repository itself shows

| Date | Commit | Milestone |
|---|---|---|
| 2025-03-21 | `4b0ea68d7a` | "initial" by Kujtim Hoxha: Go module `github.com/kujtimiihoxha/termai` |
| 2025-03-24 | `005b8ac167` | "initial working agent" |
| 2025-04-03 | `230917bbbf` | "add termai config" (LSP support `cfdd687216` the same day) |
| 2025-04-16 | `cc07f7a186` | **"rename to opencode"**: module → `github.com/kujtimiihoxha/opencode` |
| 2025-04-21 | `54edc4ec31` | First tag `v0.0.1`, by Dax Raad ("ci test"). The SST team was committing during the Go era |
| 2025-04-24 | `b106787a50` | "change package name": module → `github.com/opencode-ai/opencode` (**org move 1**) |
| 2025-05-01 | `a61b2026eb` | Kujtim's last commit, "add xai support (#135)" |
| 2025-05-02 | `49423da081` | "compact command with auto-compact" (Go, adamdottv) |
| 2025-05-13 | `2391e338b4` | "chore: rename": module → `github.com/sst/opencode` (**org move 2**) |
| 2025-05-15/16 | `ab150be7c3` → `623d132772` | PR numbers drop from #158 to #18 and #23, consistent with commits now landing in a different GitHub repository |
| 2025-05-17 | `a34d020bc6` | Dax Raad "sync": **`js/` TypeScript rewrite begins, with `js/src/server/server.ts` in its first commit** |
| 2025-05-18 | `99af6146d5` | "openapi": the Go TUI gains a generated client (`pkg/client/generated-client.go`) of the TS server |
| 2025-05-29 | `37c0c1f358`, `005d6e0bde`, `6759674c0f` | "wip: refactoring tui": the Go agent (`internal/llm` …) is deleted, about −26k lines |
| 2025-05-30 | `f3da73553c` | "sync": `js/` → `packages/opencode`, the Go code → `packages/tui` (75 Go files). **Language change: TS server plus Go TUI client** |
| 2025-06-03 | `37c34fd39c` | MCP support (TS) |
| 2025-06-12 | `b7b490f67c`, `a454ba8895` | `v0.1.0`; subagents |
| 2025-07-07 | `f884766445` | `v0.2.0`: v2 message format, AI SDK v5 |
| 2025-08-02 | `ca031278ca` | Plugins begin |
| 2025-10-20 | `f3f21194ae` | ACP support |
| 2025-10-31 | `96bdeb3c7b`, `b9a39b816c` | **"OpenTUI is here"**, the TS TUI; `v1.0.0` |
| 2025-11-02 | `f68374ad22` | **"DELETE GO BUBBLETEA CRAP HOORAY"**: the last Go code is removed |
| 2025-12-21 | `8fe0715928` | Agent Skills |
| 2026-01-02 | `3c41e4e8f1` | "rename repo references from sst/opencode to anomalyco/opencode" (**org move 3**) |
| 2026-01-17 | `b7ad6bd839` | apply_patch tool for OpenAI models |
| 2026-04-25 | `62ef2a2207` | Shared package renamed to `core` |
| 2026-05-08 | `5bb7b23440` | Own LLM layer (`packages/ai`) |
| 2026-06-03 | `76ee87ead8` | **V2 session runtime** embedded in core (Kit Langton) |
| 2026-07-03 | `1de3c6e4a6` | Self-contained local service discovery and lifecycle (the background service) |
| 2026-07-02 | `cb93114424`, `379adee35c` | Experimental codemode added, then reverted the same day |
| 2026-07-15 | `720f062cd0` | System prompts selected through plugins |
| 2026-07-18 → 07-26 | `fe9b051d1a`, `7ec1b6e580`, `8db7487c89` | MCP Code Mode opt-out; catalog delivered through instructions; MCP defaults to Code Mode |
| 2026-07-20 | `44b6938b2a` | **"removed packages/opencode"**: the v1 implementation leaves `dev` |
| 2026-07-26 | `80865407e0` | Local legacy `@opencode-ai/sdk` package removed |
| 2026-09-07 | `a5312e169b` | **npm scope `@opencode-ai/*` → `@opencode/*`** |
| 2026-09-11 | `63f7ceecbe` | `v2.0.0` |
| 2026-10-15 | `9e68770074` | Session sharing retired |
| 2026-10-27 | `76e1f5b0cc` | Rust `opencode-pty` moved in as `packages/process-daemon` |
| 2026-10-30 | `f29e281322` | Claude Agent provider |
| 2026-11-10 | `53f2d631df` | Freeform (grammar) tool input where supported |
| 2026-11-22 | `6b1df0cceb` | Rust native CLI and TUI (`packages/cli-rs`) |
| 2026-11-23 | `d1f98703ab` | HEAD; `package.json` says 2.4.0. The `v2.4.0` tag (same day) sits on a release commit that is not reachable from HEAD |

Summary of the in-repo story:

- **Three org or owner moves in module paths and references:** kujtimiihoxha, then opencode-ai, then sst, then anomalyco.
- **One rename:** termai → opencode.
- **Two language transitions:**
  1. Go agent → TypeScript server with a Go TUI client (2025-05-17 to 05-30).
  2. The Go TUI → a TypeScript (OpenTUI) TUI (2025-10-31 to 11-02).
- **One internal rewrite:** v1 `packages/opencode` → v2 `core`, `server`, `protocol` and `client`, built from 2026-04 to 07, released as 2.0.0 on 2026-09-11.
- Rust returns as a process daemon and an experimental client, not as the agent.

The repository contains **no mention of Charm's fork or of "Crush"**: `rg -i crush` finds nothing. Its only Charm references are the Bubble Tea dependency and one commit message about Bubble Tea performance (`4699739814`, 2025-07-19).

### Known only from outside the repository (not verified here)

- Kujtim Hoxha joined Charm, and the `opencode-ai/opencode` Go codebase continued under Charm as **Crush** (`github.com/charmbracelet/crush`). The SST team (Dax Raad, Adam) continued `sst/opencode` and rewrote it in TypeScript. This followed a public dispute over the name and repository in mid-2025.
- `anomalyco` corresponds to Anomaly, the company behind SST. The security contact domain in `SECURITY.md` is consistent with that, but the repo does not say so explicitly.
- OpenTUI's native core is written in Zig (separate repository).

## 13. Distinctive design bets & WHY

- **Server first, from the first day of the rewrite.**
  - Evidence: `js/src/server/server.ts` in `a34d020bc6`, the Go TUI as an OpenAPI client a day later, and today's background service plus in-memory SDK.
  - Why: every UI (TUI, desktop, web, ACP, the Rust client) and every outside driver (T3 Code) share one engine and one event stream. A session outlives its client.
  - Trade-off: a service lifecycle to manage (version replacement, PTY handoff, passwords), and a public contract of about 178 endpoints that must stay compatible. The v1 line is still maintained separately for older clients.
- **Durable, event-sourced sessions with an explicit inbox.**
  - Evidence: `session.inbox.enqueued` before execution, durable tool calls before side effects, write-ahead claims, orphan reconciliation, `session.log` replay.
  - Why: steering mid-run, multiple clients, and crash recovery are all safe.
  - Trade-off: no exactly-once guarantees ("does not guarantee exactly-once provider or tool behavior"), and the runner must reload projected history every Step.
- **The prefix is sacred; changes are messages.**
  - Evidence: hashed instruction epochs, plan mode as a tail reminder, `toolChoice: none` on the last capped Step, quantized image cuts, a background summary built from the cached prefix but held until due, a Code Mode catalog in instructions with budgeted deltas.
  - Trade-off: on many providers privileged updates are user-role `<system-update>` text, and the model must learn from the base prompt to trust it.
- **Built-ins are plugins.**
  - Evidence: per-model prompts, plan, identity, subagent, goal and memory are all in `core/src/plugin/`.
  - Why: replaceable behavior, and third-party plugins get the same power.
  - Trade-off: the request is assembled across hook order, for example identity spliced at index 1 and the worktree hint pushed last. The order decides where the cache breakpoint falls.
- **A small core tool set, with the long tail behind Code Mode.**
  - Evidence: about 11 direct tools, MCP and secondary tools reachable only from `execute`, and an in-house interpreter instead of an isolate.
  - Why: tool schemas stay small and stable regardless of how many MCP servers are connected.
  - Trade-off: the model must write JS for MCP, and some servers that are code mode themselves are special-cased (`mcp-codemode-defaults.ts`).
- **The edit tool follows the model's training.** GPT-5+ gets the Codex patch envelope as grammar-constrained freeform input; everyone else gets string replacement with a fuzzy fallback.
- **One permission system across models.** Even Claude Code becomes a model provider driven with opencode's tools, so history, permissions and model switching stay uniform. The cost is a single-file tool lane for Claude and process restarts when tools change.

## 14. Teaching excerpts

**1. Instruction sources ordered for the cache** (`packages/core/src/session/context.ts`, `select`)
```ts
        // Ordered from most to least shared across sessions so the baseline stays a reusable
        // prompt-cache prefix: user-level catalog and guidance, then project instructions, then
        // the date and environment, which vary by day and directory.
        instructions: Instructions.combine([
          CodeModeInstructions.make(tools.codeModeCatalog),
          loaded.mcp,
          loaded.references,
          loaded.skills,
          loaded.machines,
          loaded.discovery,
          loaded.builtins,
          loaded.entries,
        ]),
```

**2. Tools start while the model is still streaming** (`packages/core/src/session/runner/step.ts`, `attempt`, trimmed)
```ts
          if (event.type !== "tool-call" || event.providerExecuted) return
          const cancel = makeCancel()
          toolRuns.push({
            call: event,
            cancel,
            fiber: yield* Effect.uninterruptibleMask((restore) =>
              restore(executeTool(event, cancel)).pipe(
                Effect.flatMap(toolOutput.truncate),
                Effect.flatMap((outcome) => publisher.toolExecution(event.id, event.name, outcome)),
                // ...
              ),
            ).pipe(Effect.forkScoped),
          })
```

**3. The final capped Step keeps its tools for the cache** (`packages/core/src/session/runner/llm.ts`, `runStep`, trimmed)
```ts
        const stepLimitReached = loaded.agent.info.steps !== undefined && step >= loaded.agent.info.steps
        // ...
            messages: stepLimitReached
              ? [...transcript.messages, Message.assistant(MAX_STEPS_PROMPT)]
              : transcript.messages,
            // Keep tool definitions on the final Step to preserve the provider's cached prefix.
            toolChoice: stepLimitReached ? "none" : undefined,
```

**4. Plan mode is a message, re-asserted per request** (`packages/core/src/plugin/plan.ts`)
```ts
    // Compaction and committed reverts can strip reminders while the session's agent stays
    // put. Reconcile per request, appending near the tail so the cached prefix stays warm.
    yield* ctx.session.hook("context", (event) => {
      const reminder = lastReminder(event.messages, enterReminder)
      const missing = event.agent === plan && reminder !== enterReminder
      const stale = event.agent !== plan && reminder === enterReminder
      const text = missing ? enterReminder : stale ? leave : undefined
      if (!text) return Effect.void
      // Before the user's prompt, matching where agent-switch reminders land.
      const at = event.messages.at(-1)?.role === "user" ? event.messages.length - 1 : event.messages.length
      event.messages.splice(at, 0, Message.user(text))
```

**5. Per-model prompts as plugins, appended for Claude and overriding for others** (`packages/core/src/plugin/optimize.ts`, trimmed)
```ts
export const AnthropicPlugin = make(
  "opencode.prompt.anthropic",
  (model) => {
    const id = model.id.toLowerCase()
    if (!id.includes("claude")) return undefined
    return PROMPT_ANTHROPIC
  },
  "append",
)
// ...
          if ((yield* ctx.agent.get({ agentID: event.agent })).data.system) return
          const system = event.system[0]
          if (!system) return
          const rendered = SessionSystemPrompt.render(template, Object.keys(event.tools))
          const text = mode === "append" ? `${system.text}\n\n${rendered}` : rendered
          event.system[0] = { ...system, text }
```

## 15. Comparison hooks

| key | opencode | against the other harnesses |
|---|---|---|
| loop_style | Durable drain loop: inbox → per-Step reload of projected history → one streamed attempt → durable tool events; no in-memory tool loop | Closest in spirit to T3 Code's event-sourced control loop, but opencode owns the model loop itself. Pi and Claude Code run in-memory loops over a transcript; Codex has a submission loop behind its app-server |
| process_model | Machine-wide background HTTP+SSE service; TUI, desktop, web, ACP and the Rust client are clients; SDK runs the router in memory | Like Codex's app-server (every surface is a client), but over HTTP+SSE rather than JSON-RPC, and shared across projects. Pi exposes RPC and SDK modes from a single process; Hermes and OpenClaw run gateway daemons for chat |
| edit_tool | `edit` exact plus a quote, dash and whitespace fallback; GPT-5+ swaps to a Codex-format `patch` with a grammar | Same split as Hermes (fuzzy replace plus V4A for OpenAI). Codex is patch-only, Claude Code exact replace, Pi multi-replace |
| shell_model | Fresh `sh -c` per call in a Rust daemon; 2-minute timeout then auto-background with a completion notice; no polling | Between Pi's fresh process with no timeout and Codex's yielding sessions; Qwen Code also uses 120 s plus background. Unique: commands survive a server restart |
| tool_parallelism | Every call forked at stream time; per-file lock | More eager than Pi's parallel-by-default (which waits for the full response); like Claude Code, Codex and OpenClaw in dispatching during streaming, but with no read-only or sequential classification |
| sandbox | None ("UX feature, not isolation") | Same stance as Pi and Prime Agent; unlike Codex and Claude Code (OS-native) or Hermes and OpenClaw (container backends) |
| approval_model | allow/deny/ask rules, last match wins, unmatched asks; default agent allows almost all; plugin `permission.evaluate`; Console policy | Policy-then-human like Claude Code and Codex, without their LLM reviewers; permissive defaults closer to Pi's YOLO |
| compaction_trigger | window − max(15%, 16k) = 85% of 200k; background summary about 60k early, read from cache; keep 15k verbatim; opt-in native | Earlier than Pi (91.8%) and Prime Agent (95%), later than Hermes and OpenClaw (75%); close to Qwen Code (83.5%). The precompute parallels Codex's speculative compaction from 65%, but is client-side and keyed to the cache TTL |
| cache_strategy | Hashed instruction epochs plus chronological deltas; plan as tail message; four auto breakpoints; toolChoice none on final Step | Same family as Claude Code, OpenClaw, Qwen Code and Prime Agent (stable prefix plus deltas); less radical than Pi's native tool add/remove; Codex goes further with strict append and world-state diffs |
| subagents | `subagent` → persistent background child session, follow-ups by sessionID, idle results wake parent; Claude Code drivable as a provider | Like OpenClaw's sessions_spawn and Prime Agent's handles; unlike Claude Code, Codex and Hermes (in-process children) or Pi (none) |
| mcp | Code Mode by default: catalog in instructions, called from `execute` (own interpreter); per-server opt-out | Same bet as Pi (codemode exposure) and Codex (code_mode_only); unlike Claude Code, Hermes and Qwen Code (direct behind tool_search) |
| skills | SKILL.md from .opencode, .claude and .agents; `<available_skills>` in instructions; `skill` tool | Authored, like Claude Code, Codex and Pi; not agent-authored (except via flagged home memory) |
| hooks | Typed in-process plugins (~20 domains); built-ins use the same API; no shell hooks | Like Pi and OpenClaw; unlike Claude Code, Codex, Hermes and Qwen Code, which share Claude Code's shell-hook contract |
| memory | AGENTS.md (CLAUDE.md fallback); flagged home memory with daily maintenance, off in releases | Instructions-only by default like Pi; the flag points toward Claude Code and Codex style auto-memory |
| surfaces | TUI, Electron, web, VS Code launcher, ACP, SDK (incl. workerd), HTTP API; experimental Rust client | As broad as Codex and Qwen Code on developer surfaces, with no cloud agent; the HTTP API is what makes it a T3 Code provider |
| providers | Own `@opencode/ai` (57 protocols, 78 providers) on models.dev, AI SDK fallback, ChatGPT, Copilot and Claude Agent logins | Provider-agnostic like Pi, Hermes and OpenClaw. Unusually it also drives another vendor's harness (Claude Code) as a provider, the reverse of T3 Code driving opencode |
| language | TypeScript on Bun + Effect 4; Rust daemon and client; Go until 2025-11 | Codex went TS → Rust and Prime Agent TS → Rust; opencode went Go → TS and keeps the agent in TS |
| notable_unique_feature | A server-first, event-sourced harness whose instruction context is a set of content-hashed sources frozen per epoch, with every change delivered as a chronological message, and which turns even Claude Code into a model provider behind its own tools and permissions |

## 16. Request anatomy

This section follows the first request of an ordinary interactive Build session on a Claude model in a git repo with an AGENTS.md. The structured version is `data/assembly/opencode.json`.

**Call chain:**

- `SessionRunner.drain` → `advanceToStep` → `prepareContext` (`SessionContext.select` + `InstructionState.prepare`) → `SessionInbox.promote` → `SessionContext.load` (`SessionHistory.entriesForRunner` returns the epoch's `initial` rendered instructions and active messages).
- Then `runStep` → `SessionModelRequest.baseTranscript` → `request.primary` → `prepare`:
  - plugin `context` hooks;
  - `ai.request({system, messages, tools, promptCacheKey, cache})`;
  - `model.request` and `http.request` hooks.
- Finally `llm.stream`. `applyCachePolicy` places the breakpoints at compile time.

**Order as the provider caches it** (Anthropic messages: tools, then system, then messages):

1. **Direct tool schemas**, about 4k tokens. Names sorted: edit, glob, grep, question, read, shell, skill, subagent, webfetch, write. The subagent description has the permitted subagents appended by a `context` hook.
2. **`execute`** (Code Mode), declared last. It carries **breakpoint 1** (the last tool). It is present even with no MCP servers, because opencode's own session and model tools are Code Mode tools.
3. **system[0]: base prompt**, about 460 tokens, plus Anthropic's appended "# Code comments" section. GPT-5 gets `gpt.txt` instead, Kimi gets `kimi.txt`, and an agent with `system` gets its own prompt. **Breakpoint 2** (first system part).
4. **system[1]: `# Your Model`**, spliced in by `IdentityPlugin`.
5. **system[2]: the instruction baseline**, one part joined with blank lines, in source order:
   - Code Mode catalog;
   - `<mcp_instructions>` if MCP servers are connected;
   - `<available_references>` (with home memory);
   - `<available_skills>`;
   - `Instructions from: …/AGENTS.md`;
   - `Today's date: …` and the `<env>` block;
   - driver-set instruction entries.
6. **system[3]: worktree hint** ("consider using `execute` to call `tools.opencode.session.move`…"), pushed last by the opencode tools plugin. **Breakpoint 3** (last system part).
7. **Messages:**
   - in plan mode, a `<system-update>` "You are in Plan mode…" user message just before the prompt;
   - then the user's prompt, with skill contents, text and attachments. **Breakpoint 4** (conversation tail).

**What changes with conditions:**

- Plan mode changes only a message near the tail (and permissions), never the system prompt.
- Model family changes `system[0]`, the identity part, and edit/write ↔ patch.
- MCP servers add text to the instruction baseline and Code Mode catalog, not tool schemas.
- An explore subagent drops `execute`, the catalog and the worktree hint, and replaces the base prompt.
- A driver such as T3 Code can add keyed instruction entries over HTTP. They become their own hashed sources at the end of the baseline.

**During the session:** instruction deltas arrive as chronological system messages (`<system-update>` user text where the route has no native role). Other injections are `<background-result>` notices, user-shell and location-change messages, output-limit continuations, the assistant-role max-steps prompt with `toolChoice: none`, old-image stubs, and the server-restart continuation.

**At compaction:**

- tools and system[0] are kept;
- the instruction baseline is rebuilt as a new epoch from stored values;
- old deltas fall behind the boundary;
- history is summarized into a `<conversation-checkpoint>` with about 15k tokens of `<recent-context>`;
- the plan reminder is re-inserted by its hook;
- provider continuation state is dropped.

Open questions are in `research/assembly/opencode.md`.

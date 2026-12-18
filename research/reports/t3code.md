# T3 Code: harness analysis

**Refresh 2026-12-15.** The data in `data/harnesses/t3code.json` and `data/assembly/t3code.json` was re-checked against [pingdotgg/t3code](https://github.com/pingdotgg/t3code) at `203ae39eed6a` (2026-12-15, 19,971 commits; 7,366 since the ref below). The body below is left as written; these figures and statements in it are superseded:

- §1, §12: 12,605 commits at `f6d941fa4f` is now 19,971 at `203ae39eed6a`. File and line counts were not re-measured.
- §2, §11, §14: adapters dropped the `V2` suffix on 2026-12-14 (`68e94006ff`): `CodexAdapterV2.ts` is `CodexAdapter.ts` (now 11.3k lines, was 9.1k), `ClaudeAdapterV2.ts` is `ClaudeAdapter.ts` (18.3k, was 14.9k), `AntigravityAdapterV2.ts` is `AntigravityAdapter.ts`, and `ProviderAdapterV2*` types are `ProviderAdapter*`. The shared ACP adapter grew from 10.6k to 14.6k lines. Cited line numbers are stale.
- §2, §7, §11, §15: 11 built-in drivers are now 10. On 2026-11-30 (`2576936451`) the Grok ACP driver (`packages/provider-grok`, xAI login) was retired and the Cursor SDK driver took the name Grok Build; its provider id stays `cursor`, and `@cursor/sdk` moved from 1.3.1 to 1.5.5. Dedicated ACP flavors are fx, Kiro and Antigravity, plus the ACP Registry.
- §4, §13, §15: the injected toolkit has 103 tools (100 without the Home Screen widget flag), not about 88. New since the ref: `t3_workflow`, `t3_thread_handoff`, `t3_thread_force_stop`, `t3_thread_import`, `t3_thread_group`, `t3_submit_output`, `t3_mcp_servers_read`, `t3_mcp_server_update`, `t3_feedback` and three `t3_widget_*` tools. The measured tool-list JSON grew from 57,321 to 65,218 bytes (`apps/server/src/provider/agentContextBudget.json`).
- §4, §15: T3 now keeps its own MCP server list (Settings → Tools, per-project overrides) and adds it to Claude, Codex, Grok Build, OpenCode and ACP sessions on top of their own config; a Labs MCP gateway proxies OAuth sign-ins (`docs/user/tools.md`). "Provider MCP config is left native" still holds for each agent's own files.
- §5, §15: besides idle compaction, a Labs "Background compaction" switch (off by default) prepares the agent's own compaction on a copy of the session at 65% of its compaction point and swaps it in between turns for Claude, Pi and OpenCode 1.x, or enables native background compaction in Codex and OpenCode 2.3.1+ (`BackgroundCompaction.ts`).
- §5: from Codex 0.171 the compacted history keeps `additionalContext`, so T3 re-injects it after compaction only for older Codex.
- §5, §6, §8, §9: the cited design docs were pruned on 2026-11-23 (`780db269df`): `docs/internals/overview.md`, `providers.md`, `context-handoffs.md`, `remote.md`, `terminal-runtime.md` and all of `docs/orchestration-v2/` are gone. Internals are now numbered `docs/internals/00_glossary.md` to `17_scripts.md`; the provider rules live in `03_providers.md`.
- §6, §13: the design rule now reads "Never emulate missing permission modes" and "A misleading permission guarantee in T3 is a T3 bug" (`docs/internals/03_providers.md`); the "T3's check is weaker" wording is gone. ACP Registry agents are still the exception: T3 answers their approval requests by the thread's mode.
- §8: durable workflows (Labs, `e414cfd4be`, 2026-11-22) chain agent steps, code, triggers and human approvals in TypeScript scripts that survive restarts, and a thread can be handed off to a linked machine (`3f63afc1f8`).
- §14: excerpt 3 is stale: `permissionModeForClaudeRuntimePolicy` now checks the approval and sandbox policies before the runtime mode. Excerpt 4 is stale: the Claude append calls `t3CodeOrchestrationInstructions(...)` and adds browser and device rules.

**Correction (2026-12-15).** The figures below were superseded when the data was re-checked against source at the recorded ref. The report body is left as written.

- Report says the injected MCP toolkit has about 88 tools; source at the recorded ref shows 91 (`layerTools` in `apps/server/src/mcp/McpHttpServer.ts`), with `tool_search` a 92nd for deferring sessions.
- Report says idle compaction runs above 100k context tokens; source at the recorded ref shows it starts at 200k (`COMPACTION_SUGGESTION_MIN_TOKENS = 200_000`) and is an opt-in beta setting.

Source: [pingdotgg/t3code](https://github.com/pingdotgg/t3code) at HEAD `f6d941fa4f` (2026-11-19). I read it without modifying anything. All paths are relative to the repo root.

## 1. Identity

- **Makers:** T3 Tools / Ping (`github.com/pingdotgg/t3code`), led by Theo Browne. Julius Marminge is the top committer with 5,307 commits; Theo has 1,177. 1,219 distinct authors. AGENTS.md says "Most T3 Code contributions will come from T3 Code itself, often controlled remotely", so many commits are agent-authored.
- **License:** MIT. AGENTS.md claims more than 500k users.
- **Language and runtime:** TypeScript everywhere, built on Effect (Effect 4-style `Context.Service`, `Layer`, `Schema`, `effect/ai` Toolkit for MCP). Typechecking runs on `effect-tsgo` (the Rust TS7 checker). The toolchain is `vp` (Vite+) and pnpm.
  - Server: Node, with `node:sqlite`.
  - Desktop: Electron 44.10.1 wrapping the React/Vite web app.
  - Mobile: React Native 0.88.1 on Expo 58.
  - Relay: Cloudflare Worker with Durable Objects, Clerk identity, managed cloudflared tunnels.
- **Size:** 12,605 commits, from `f194c9661c` "Monorepo electron init" (2026-02-07) to `f6d941fa4f` (2026-11-19). 32.7k tracked files. About 1.21M lines of non-test, non-generated TS/TSX:

  | Part | Lines |
  |---|---|
  | `apps/server` | 305k |
  | `apps/web` | 341k |
  | `apps/mobile` | 172k |
  | `packages` | 276k |
  | `apps/desktop` | 48k |
  | `infra` | 22k |

  Tests add about 1.8M more lines. Commit velocity rose sharply: 593 commits in Feb, 94 in May, 4,236 in Oct, 3,827 in Nov.
- **Lineage:** It started as a Codex-app-server GUI ("codex working ish", `f733cb7e5f`, day 1). It now positions itself as an open, bring-your-own-subscription alternative to Claude Desktop, the Codex App, Cursor Glass and Conductor.
- **One-line positioning:** "The open-source control plane for coding agents." It is a remote-first, event-sourced meta-harness. It drives other vendors' agent runtimes as subprocesses or SDKs and normalizes them into one durable thread model.

## 2. Architecture map

**Process model.** One **environment** is one T3 server process (`apps/server`, Node) running as an OS user on the machine that owns the files, credentials and provider CLIs. Web, desktop and mobile clients connect to it over authenticated HTTP and WebSocket, using a typed Effect RPC (`packages/contracts/src/rpc.ts`, handler `apps/server/src/ws.ts` at 3,771 lines). The desktop app bundles and launches the server, but its renderer is just another client (`docs/internals/overview.md`). Provider agents run as child processes of the server, or in-process SDK clients that spawn the vendor CLI. Remote access only changes the route to the server, never the execution model.

**Box-diagram component list (component → talks to [protocol]):**

| Component | Path | Talks to / protocol |
|---|---|---|
| Web client (also hosted at app.t3.codes) | `apps/web` | Server [WebSocket Effect-RPC + HTTP; cookie, bearer or DPoP session] |
| Desktop shell | `apps/desktop` (Electron) | Embedded web renderer [Electron IPC]; launches the local server [child process]; same WS-RPC as web |
| Mobile app | `apps/mobile` (Expo/RN) | Server [WS-RPC over LAN, Tailscale or Connect tunnel]; APNs/FCM push via relay |
| Shared client runtime | `packages/client-runtime` | Connection driver/supervisor with ordered route fallback (`connection/driver.ts`, `supervisor.ts`) |
| Contracts | `packages/contracts` | Effect Schema for RPC, commands, events and capabilities (e.g. `orchestrationV2.ts`) |
| WS/RPC transport | `apps/server/src/ws.ts` | → `ThreadMessageIntake.dispatchCommand` → Orchestrator |
| Orchestrator (pure decider) | `apps/server/src/orchestration-v2/Orchestrator.ts` (17k lines) | → EventSink [in-process; commands → events, no I/O] |
| EventSink / EventStore / ProjectionStore | `orchestration-v2/EventSink.ts`, `persistence/` | SQLite `statev2.sqlite` [one transaction: events, projections, receipt, outbox] |
| EffectWorker (outbox executor) | `orchestration-v2/EffectWorker.ts` | → ProviderTurnStartService, ProviderTurnControlService, RuntimeRequestService, CheckpointService; results come back as commands |
| ProviderSessionManager / AdapterRegistry | `ProviderSessionManager.ts`, `ProviderAdapterRegistry.ts` | → `ProviderAdapterV2` instances |
| ProviderEventIngestor | `ProviderEventIngestor.ts` | Adapter event stream → domain events → EventSink |
| Codex adapter | `orchestration-v2/Adapters/CodexAdapterV2.ts` (9.1k lines) + `packages/effect-codex-app-server` | `codex app-server` [JSON-RPC over stdio, generated schema] |
| Claude adapter | `orchestration-v2/Adapters/ClaudeAdapterV2.ts` (14.9k lines) | `@anthropic-ai/claude-agent-sdk` `query()` → `claude` CLI [SDK stream-json over stdio] |
| Cursor adapter | `packages/provider-cursor/src/server/adapter.ts` | `@cursor/sdk` 1.3.1 (patched) [in-process SDK, local agent] |
| OpenCode adapter | `packages/provider-opencode/src/server/adapter.ts`, `v2/adapter.ts` | `opencode` server [HTTP + SSE via `@opencode-ai/sdk`] |
| Pi adapter | `packages/provider-pi/src/server/adapter.ts`, `rpc.ts` | `pi --mode rpc` [LF-delimited JSON over stdio] |
| Muse adapter | `packages/provider-muse/src/server/adapter.ts` | `@muse-code/sdk` host |
| ACP family | `packages/provider-acp` (shared, 10.6k lines) + `packages/effect-acp` | Grok, Kiro, fx, Antigravity (`AntigravityAdapterV2.ts`), and any ACP Registry agent (`packages/provider-acp-registry`) [ACP v1/v2-preview JSON-RPC over stdio] |
| T3 MCP server | `apps/server/src/mcp/McpHttpServer.ts`, `mcp/toolkits/*` | Served at `/mcp` [streamable HTTP MCP]. Agents get a per-thread bearer; outside agents use OAuth |
| Checkpointing | `apps/server/src/checkpointing/CheckpointStore.ts` | git [hidden refs under `refs/t3/...`] |
| Git, worktree and forge layer | `apps/server/src/git/`, `packages/source-control-*` | git CLI; GitHub, GitLab, Bitbucket, Azure DevOps, Forgejo APIs/CLIs |
| Relay (T3 Connect) | `infra/relay` | Clerk identity; mints bootstrap credentials; manages Cloudflare tunnels; webhook forwarder; APNs. Does **not** proxy app traffic |
| Peer links | `apps/server/src/peer/` | Another environment's `/mcp` [OAuth client `t3code-peer-link`] |
| Tailscale / SSH launcher | `packages/tailscale`, `packages/ssh` | Tailscale HTTPS / serve; SSH-launched remote servers |

## 3. The agent loop

**T3 Code owns no model-sampling or tool-execution loop for agent turns.** Every "think → tool call → observe" cycle runs inside the provider's runtime: Codex app-server, Claude Code under the Agent SDK, Pi, OpenCode, the Cursor SDK, or an ACP agent.

The loop T3 Code does own sits outside the agent. It is a durable control loop:

> command → decide events → commit (with outbox) → execute effect → ingest the provider's event stream → events

The only places T3 calls a model itself are one-shot text generation: thread titles and commit or PR text. These go through the provider CLIs (`apps/server/src/textGeneration/*TextGeneration.ts`) or an optional OpenAI-compatible `/chat/completions` endpoint (`textGeneratorDrivers.ts`), plus speech-to-text (`speech/CloudSpeech.ts`). A free "Replay (dev)" provider replays recorded transcripts for UI testing.

**Turn walkthrough, from a phone message to a rendered result:**

1. **Intake.** The client sends `orchestration.dispatchCommand` (`ORCHESTRATION_V2_WS_METHODS`, `packages/contracts/src/orchestrationV2.ts:3890`) with a `message.dispatch` command. `ws.ts` decodes it and checks scopes (`CLIENT_GUARDED_RPC_SCOPES`). `ThreadMessageIntake.dispatchCommand` (`orchestration-v2/ThreadMessageIntake.ts:130`) claims attachments and forwards the command.
2. **Decide.** `OrchestratorV2` serializes commands per thread and decides events with no I/O. For example, it creates a Run with an ordinal and attempt, queues it behind active work, or converts it to a steer. It also enforces runtime-mode ceilings (`OrchestratorRuntimeModeAboveCeilingError`) and provider-selection busy states.
3. **Commit.** `EventSink` writes events, projections, the command receipt (for idempotent retries) and outbox rows in one SQLite transaction. The outbox row has type `provider-turn.start` (`EffectOutbox.ts:58`). The command ACK means intent committed, not that the provider started.
4. **Execute.** `EffectWorker` (`EffectWorker.ts:238`) runs `startRun`, which calls `ProviderTurnStartService.start` (`ProviderTurnStartService.ts:2150`). That service:
   - resolves the provider instance through `ProviderAdapterRegistry`;
   - opens or reuses a session (`ProviderSessionManager`), which spawns `codex app-server -c thread_unload_delay_secs=0` (`provider/codexLaunchArgs.ts`), `query()` for Claude, `pi --mode rpc`, and so on;
   - calls `ensureThread` or `resumeThread` with the stored native thread ref;
   - prepares any context handoffs (§5);
   - calls `session.startTurn(...)`.
5. **Native loop (delegated).** The adapter translates into the native call: Codex `turn/start`, Claude an `SDKUserMessage` pushed into the streaming `query()`, Pi a `prompt` frame, ACP `session/prompt`. The provider's own loop then samples, edits files and runs shell commands.
6. **Normalize.** Each adapter emits a single typed `ProviderAdapterV2Event` union (`packages/provider-core/src/server/ProviderAdapter.ts`): `provider_session/thread/turn.updated`, `node.updated` (an execution-graph node), `turn_item.updated` (messages, commands, file changes), `runtime_request.updated` (approvals and questions), `plan.updated`, `subagent.updated`, `steer.updated`, `turn.terminal` (completed, interrupted, cancelled or failed, with `threadDisposition`), plus unpersisted `command_output.delta` and `prompt_suggestion.updated`. App IDs are allocated deterministically and provider IDs are kept only as refs. V2 invariant #2: "Provider events are never rewritten to look like another provider event."
7. **Ingest.** `ProviderEventIngestor.normalize` (`ProviderEventIngestor.ts:467`) maps each adapter event to domain events and commits them through EventSink, optionally batched by `ProviderCommitBatch`. Text deltas are coalesced (`Adapters/ProviderTextDeltaCoalescer.ts`) and live-only deltas bypass persistence.
8. **Render.** Clients hold `orchestration.subscribeThread` streams of the projection (`ThreadStream.ts`, `ThreadLiveEventCoalescer.ts`). Only the subscribed thread's data is sent, which is a deliberate performance constraint.
9. **Approval round-trip (phone approves a Codex command):**
   - Codex sends the server request `item/commandExecution/requestApproval`.
   - The handler (`CodexAdapterV2.ts:5919`) creates a `Deferred<ProviderApprovalDecision>`, stores it in `pendingRuntimeRequests`, and emits `node.updated`, `turn_item.updated` and `runtime_request.updated`. The JSON-RPC response stays open.
   - The request is persisted. The phone gets a push via the relay's APN service and renders its approval panel.
   - The user taps approve, which dispatches `runtime-request.respond`. The Orchestrator persists the resolution and enqueues an outbox `runtime-request.respond` effect.
   - `RuntimeRequestService.respond` (`RuntimeRequestService.ts:78`) checks that the request is `resolved` and that `responseCapability.type === "live"` for the same provider session, then calls `session.respondToRuntimeRequest`.
   - The adapter resolves the Deferred and Codex receives `{decision: "accept" | "acceptForSession" | ...}`. T3 also keeps a per-session "allowance" set so `acceptForSession` short-circuits later prompts.
   - Claude works the same way through the SDK's `canUseTool` callback (`ClaudeAdapterV2.ts:12387`, bridged with `runPromise`).
   - Codex async questions are a special case. They arrive as notifications with `responseCapability: {type: "message"}`, are answered with a new user message, and survive restarts (`docs/internals/providers.md`, "Protocol traps").
10. **Interrupt.** `run.interrupt` produces an outbox `provider-turn.interrupt`, which calls `ProviderTurnControlService.interrupt` (`:278`) and then `adapter.interruptTurn`: Codex `turn/interrupt`, Claude `queryRuntime.interrupt()`, Pi `abort`. If the provider does not confirm in time, `ProviderAdapterInterruptTimeoutError` leads to `thread.interrupt.unresponsive`, and the user chooses Force stop. T3 deliberately does not mark the run ended while the agent may still be running (`EffectWorker.ts`, around line 275).
11. **Finalize.** `turn.terminal` leads to `RunFinalizationService`. An outbox `checkpoint.capture` snapshots the worktree into a hidden git ref. Diffs are computed from checkpoints, and Codex is told to opt out of `turn/diff/updated`. Run duration is recorded independently of the checkpoint work, so slow follow-up does not show provider work as still active.

## 4. Tools

**Edit, shell, read and search tools are delegated to each provider.** T3 does not implement its own file-edit tool.

What T3 adds on top:

- **It injects its own MCP server into every agent.** `McpHttpServer.ts` serves `/mcp`, and each thread gets a scoped bearer (`McpSessionRegistry.ts:159`). The registration differs per provider:
  - Claude: `mcpServers: {"t3-code": {type:"http", url, headers:{Authorization}}}` (`ClaudeAdapterV2.ts`, around line 2586).
  - Codex: `mcp_servers.t3-code` plus a `t3-code-direct` server, set via `-c` config.
  - OpenCode 2.x: a per-thread `t3-code-<thread>` entry, with permission rules denying other threads' entries.
  - Pi: a namespaced extension bridge (`provider-pi/src/server/mcpInjection.ts`).
  - ACP agents: MCP-over-ACP (`provider-acp/src/server/mcpOverAcpBridge.ts`), with a terminal fallback CLI (`acp-mcp-call`) for agents that accept the server but hide its tools.
- **The toolkit has about 88 tools** in `apps/server/src/mcp/toolkits/*`:
  - Orchestration: `orchestrator_capabilities`, `delegate_task`, `task_status`, `task_cancel`, `t3_thread_launch/read/send/wait/search/transfer/interrupt/organize`, `create_threads`.
  - Scheduling: `schedule_task`, `run_scheduled_task_now`.
  - Secrets: `request_secret`, which asks the user for a credential.
  - Worktrees: `t3_worktree_handoff/status/list`.
  - Forge work: `pull_request_create/read/review/merge/respond`, `ci_logs`, `ci_rerun`, `watch_pull_request`, `link_pull_request`, plus issue tools (Linear via `packages/issue-tracker-linear`).
  - Browser preview automation: `preview_open/act/snapshot/evaluate/recording_*`.
  - Devices: `device_list/open/screenshot`, for iOS simulators and Android emulators, including on SSH device hosts.
  - Visuals: `html_preview` and `html_render` (MCP-Apps visual replies).
  - Peer environments: `t3_environment_link(s)`.

  Tools carry annotations such as `Tool.Destructive` and an `EnabledWhen` visibility predicate. For example, `delegate_task` is hidden from outside MCP clients.
- **ACP client capabilities.** For ACP agents, T3 acts as the ACP *client* and can serve `fs/read_text_file`, `fs/write_text_file` and `terminal/*`. Terminal limits are in `provider-acp/src/server/clientTerminals.ts`: at most 16 live terminals and 8 MiB output caps.
- **Git as product features.** Optional per-thread worktrees (`workspaceStrategy`), a branch picker, and one-button commit, push and PR. PR review guides use hidden refs (`refs/t3/review-guide/<run>/base`). PR stacks, CI logs, and thread settlement on merge are handled server-side (`ThreadSettlementService.ts`, `PullRequestSyncReactor.ts`). The sync reactor re-reads PR links when a run executed a forge merge or close command, because `gh pr merge` sends no notification.
- **Checkpoints and rollback.** Every turn leaves `refs/t3/orchestration-v2/checkpoints/...`. Revert coordinates the workspace restore with provider conversation rollback (`rollbackThread`: Codex `thread/rollback`-style, Claude `resumeSessionAt`, Pi session files). A provider whose `canRollbackThread` capability is false, such as Antigravity, has revert rejected before any files change.

## 5. Context engineering

**Delegated:** the base system prompt, project instruction files (CLAUDE.md, AGENTS.md), skills, compaction, tool schemas and memory all stay native. Claude runs with `systemPrompt: {type:"preset", preset:"claude_code", append: ...}`. Pi keeps its own extensions and trust discovery. Codex keeps its own config, minus a few overridden keys.

**Owned by T3, appended rather than replaced:**

- **Runtime info.** `buildRuntimeInstructions` (`provider-core/src/server/runtimeInstructions.ts`) adds a `<runtime_info>` block ("you are running in T3 Code through the X harness...") and `<pull_request_linking>` rules.
- **Orchestration rules.** `T3_CODE_ORCHESTRATION_SECTIONS` (`orchestrationInstructions.ts`) says when to use a native subagent versus `delegate_task`, never to poll, and to use `request_secret`. It is chunked below 4,000 bytes per section because Codex truncates larger entries. Delivery differs by provider:
  - Claude: appended to the preset system prompt.
  - Codex: `developer_instructions` and `additionalContext`, capped at 4,000 bytes per value (`provider/CodexDeveloperInstructions.ts`).
  - ACP: ACP has no system field, so the instructions are prepended to the first prompt and re-sent on tool or mode changes (`t3AcpPromptWithInstructions`).
- **Plan and Default interaction modes** for ACP, as injected prompt text.
- **Hooks.** Claude gets SDK hooks (`Stop` and `SubagentStart`) that push device instructions into subagents.
- **Proactive compaction.** `IdleCompaction.ts` compacts an idle Claude thread about 2 minutes before the prompt cache expires (1 hour on subscriptions, 5 minutes on API keys), and only above 100k context tokens. Claude's `CLAUDE_CODE_AUTO_COMPACT_WINDOW` env var is set per thread.

**Mid-thread provider or model switch (the key mechanism).** One app thread can hold many **provider threads**, each with native coverage plus a list of handoff IDs (`docs/orchestration-v2/provider-switching-and-context.md`).

- **Strategies.** Returning to a provider resumes its old native thread with a `delta_since_target_last_seen` handoff. Otherwise T3 creates a fresh provider thread with `full_thread_summary`. Native fork is used when the same provider supports it.
- **How handoffs are built.** In code (`ContextHandoffService.prepareProviderHandoff` and `provider-core/src/server/handoffBudget.ts`), handoffs are **not** an LLM-written summary. `selectHistory` is a budgeted selection of **intact verbatim** user and assistant messages and command outcomes. It favors recent items and the original request. The default cap is 16,000 tokens (`T3CODE_CONTEXT_HANDOFF_TOKEN_CAP`, clamped to 1,024–64,000, charged at one token per UTF-8 byte). A coverage header lists omitted item IDs and tells the agent to fetch them with the `t3_thread_read` MCP tool.
- **Delivery** (`ContextHandoffDelivery.deliverContextHandoffs`):
  - If the adapter implements `injectHistory`, the history goes in natively. Only Codex does today, via `thread/inject_items` (`CodexAdapterV2.ts:8157`).
  - Otherwise it is prepended inline: `${context}\n\nUser message:\n${userText}`. `inlineContextLength` tells the adapter which prefix is not the user's words.
  - Delivery status (`pending`, `injected`, `inline`) is persisted per native thread ID, so ambiguous delivery forces a fresh native thread.
- **What is never transferred:** reasoning, tool-call state and attachments.

There is a doc/code drift. `docs/internals/context-handoffs.md` still describes a 240-character `compactText` summary. In code that path now applies only to fork merge-back deltas (`makeForkDeltaSummary`) and legacy imports. Provider switches use `selectHistory`.

## 6. Safety & permissions

- **One abstraction, four modes.** `RuntimeMode` is `approval-required` (Supervised), `auto-accept-edits`, `auto` or `full-access`. It combines with `interactionMode` (default or plan) and optional sandbox/approval policies in `ProviderAdapterV2RuntimePolicy`. The default for new threads is **Full access** (`docs/user/permission-modes.md`).
- **Mapping to native modes.** Adapters map the mode to the provider's native enforcement. Claude's `permissionModeForClaudeRuntimePolicy` (`ClaudeAdapterV2.ts:3423`) yields `default`, `acceptEdits`, `auto`, `bypassPermissions` (+ `allowDangerouslySkipPermissions`), `plan` or `dontAsk`. It downgrades bypass to `auto` or `default` when managed settings disable bypass. Codex maps to its approval policy and sandbox.
- **Design rule** (`docs/internals/adding-a-provider.md`): "Do not imitate a missing mode by answering approvals in T3: T3's check is weaker than the agent's own enforcement." Unsupported modes fall back to Supervised (`RuntimePolicy.ts`). Native option IDs pass through unchanged. OpenCode "always" grants are converted to `once` on shared servers so one thread cannot widen another's permissions.
- **Managed policy.** An administrator ceiling (`maxRuntimeMode`) is enforced in the orchestrator and adapters.
- **The trust model** (`SECURITY.md`) is explicit. An environment is not a sandbox. A full-scope session is equivalent to a shell as the server's user (`terminal:operate`, and `orchestration:operate` can start a full-access agent). Security work is about who can get a session. Auth details (`docs/internals/environment-auth.md`):
  - Pairing issues scoped sessions. A bootstrap exchange can narrow a grant but never widen it.
  - Clients use cookies, bearer tokens or DPoP-bound tokens. DPoP device sessions issue a 1-hour token on a 30-day renewing session.
  - Pairing secrets are never re-readable.
  - Guest links are HMAC tokens that never enter `SessionStore`.
  - Outside MCP agents sign in with OAuth plus PKCE and are confined to `/mcp` with a read-only grant or a mode ceiling.
- **T3 Connect.** The relay is a "trusted broker". It mints a one-time bootstrap credential bound to the client's DPoP key, and the client redeems it directly with the environment, so the relay never sees the session token. Optional `requireConnectDeviceApproval` moves trust from the relay to device-key approval. The relay never proxies app traffic, only optional webhook holds in a Durable Object.
- **Instance isolation.** Antigravity forces file credential storage and strips ambient Google credentials. Each provider instance gets its own environment.

## 7. Extensibility

- **Provider plugin interface.** Each provider is a **driver** (`provider-core/src/server/driver.ts`: instances, snapshots, auth, usage, maintenance, text generation) that produces a **`ProviderAdapterV2`** Effect service. The service exposes:
  - `getCapabilities` and `planSelectionTransition`;
  - `openSession`, which returns a runtime with `ensureThread`, `resumeThread`, `startTurn`, `steerTurn`, `interruptTurn`, `respondToRuntimeRequest`, `readThreadSnapshot`, `rollbackThread` and `forkThread`;
  - optional `injectHistory`, `compactThread`, `applyModelSelection`, `stopSubagent`, `mcpApps` and others.

  Built-in drivers are registered in `apps/server/src/provider/builtInDrivers.ts` (11 drivers). Features are gated on `OrchestrationV2ProviderCapabilities` (sessions, threads, turns, streaming, tools, approvals, planning, subagents, context, checkpointing, identity, runtimePolicy), never on the driver name. Multiple **instances** per driver allow separate accounts.
- **ACP as the extension point.** Any agent on the official ACP Registry can be added from Settings (`packages/provider-acp-registry`, with flavors such as `claudeAcp.ts`, `copilotAcp.ts`, `devinAcp.ts`, `droidAcp.ts`, `kimiAcp.ts`, `opencodeAcp.ts`). Dedicated ACP agents (Grok, Kiro, fx, Antigravity) are thin flavors over `provider-acp/src/server/adapter.ts`. ACP v2-preview is preferred and v1 is negotiated as a fallback. `packages/effect-acp` is T3's own Effect implementation of ACP.
- **No third-party in-app plugin system.** Extensibility comes through providers' own extension systems (Pi extensions, Claude skills and plugins, Codex config), the outbound MCP server, scheduled tasks with webhook triggers (`apps/server/src/scheduledTasks`), and source-control and secret-provider packages (1Password).

## 8. Multi-agent

- **Native subagents are observed, not run.** Claude `Agent`/Task and Workflow runs and Codex `spawn_agent` become `subagent.updated` events and child execution nodes (`a2ca89aa10` "native subagent & workflow observability", 2026-08-06). Subagent approvals surface in the parent thread.
- **Cross-provider delegation ("let Claude hand a task to Codex").** The agent calls the injected `delegate_task` MCP tool (`mcp/toolkits/orchestrator/tools.ts:89`: "Start one child agent with only `task`. No parent history."). It works like this:
  - `OrchestratorMcpService.delegateTask` (`OrchestratorMcpService.ts:2795`) dispatches `delegated_task.request`, which creates a child **app thread** on any provider instance and model.
  - With `isolation:"worktree"`, the child gets a new git worktree based at the parent's commit SHA.
  - Completion is delivered back to the parent as a synthetic user message carrying `delegatedCompletion`, which wakes the parent run (`delegatedTaskMessage.ts`, `DelegatedTaskQuestionReactor.ts`). Child questions route to the parent.
  - The orchestration instructions tell agents to prefer native subagents for same-provider work and `delegate_task` for another provider, model or checkout.
- **Cross-machine delegation.** Peer links (`apps/server/src/peer/`, 2026-10-27) let an agent delegate to another environment ("delegate this to my vps"), with an immutable `linkOrigin` and a permission ceiling.
- **Parallel threads, forks, side chats and merge-back** share one lineage model (`ThreadForkService.ts`, `docs/orchestration-v2/thread-lineage-and-context-transfer.md`). Relationship kinds are `fork`, `provider_handoff`, `merge_back`, `subagent_spawn` and `subagent_result`, resolved lazily as `native_fork` or `portable_context`.

## 9. Memory & persistence

- **Storage.** The server owns an **event-sourced SQLite** database at `~/.t3/userdata/statev2.sqlite`, via `node:sqlite` (`persistence/Sqlite.ts`, `initializeV2Database.ts`). There are 130 migration files.
- **Tables:**
  - `orchestration_v2_events`, `_command_receipts` and `_effect_outbox`;
  - projections: `_projection_threads/runs/run_attempts/nodes/turn_items/messages/provider_sessions/provider_threads/provider_turns/runtime_requests/plans/subagents/checkpoints/context_handoffs/context_transfers`;
  - plus `auth_sessions`, `scheduled_tasks` and `peer_environment_links`.
- **Projections are authoritative.** `ProjectionMaintenance.ts` prunes events older than about a day once projections cover them, so the log is a reconnect and replay buffer, not a rebuildable source of truth. Clients whose cursor is below the pruned point resume from a snapshot.
- **V1 → V2 migration** copies `state.sqlite` once and imports transcripts lazily (`orchestration-v2/legacy/`).
- **Sync across clients.** There is no client-side sync: every client subscribes to the one server. "Memory" in the agent sense (CLAUDE.md, Pi memory, Codex memories) is delegated. T3 adds only the thread history the agent can read through the `t3_thread_read` and `t3_thread_search` MCP tools.
- **Raw diagnostics.** Native protocol NDJSON logs are kept with a 64 KiB per-payload budget (`provider/EventNdjsonLogger.ts`).

## 10. Surfaces

- **Desktop:** Electron (`apps/desktop`). Bundles the server, Linux/WSL support, an in-app preview browser with picture-in-picture, "SnapShot" screen capture (native helpers in `native/`), and auto-update.
- **Web:** locally served by the `t3` CLI (`npx t3@latest`, `t3 up`, `t3 serve`), and hosted at `app.t3.codes`, which connects to remote environments.
- **Mobile:** iOS and Android (Expo/RN, `apps/mobile`, first added `b3e8c0334b` on 2026-05-29). Remote control, approvals, and push notifications through the relay's APNs/FCM.
- **CLI:** `t3` handles server lifecycle, background service, and `t3 auth pairing create` / `t3 auth session issue`. It is not a chat TUI.
- **Remote routes:** direct LAN, Tailscale (`packages/tailscale`), SSH-launched servers (`packages/ssh`), and T3 Connect (Clerk + Cloudflare tunnel, `infra/relay`). A client walks an ordered route list and upgrades to better routes as they become available.
- **MCP surface:** outside agents (Claude Code in a terminal, ChatGPT, bots) drive T3 through `/mcp` with OAuth.

## 11. Models & providers

All of these reuse the user's own install and login. T3 "does not resell tokens".

| Provider | Adapter | Transport | Auth reuse |
|---|---|---|---|
| Codex | `Adapters/CodexAdapterV2.ts` + `packages/effect-codex-app-server` (generated from Codex protocol bindings) | `codex app-server` JSON-RPC over stdio | `codex login`, or "Connect with ChatGPT" where T3 installs Codex and runs a managed ChatGPT-plan OAuth (`CodexChatGptAuth.ts`, `CodexManagedRuntime.ts`, remote-primary handoff) |
| Claude Code | `Adapters/ClaudeAdapterV2.ts` | `@anthropic-ai/claude-agent-sdk` ^0.3.321 `query()`; spawns the user's `claude` binary (`pathToClaudeCodeExecutable`) | `claude auth login`; per-instance config dirs; OpenRouter and other routers |
| Cursor | `packages/provider-cursor` | `@cursor/sdk` 1.3.1 (patched for shell streaming); originally ACP (2026-04-17) | Cursor account / API key |
| OpenCode | `packages/provider-opencode` (1.x and 2.x) | `@opencode-ai/sdk` HTTP + SSE; 1.x runs one server per thread, 2.x one per instance | OpenCode config |
| Pi | `packages/provider-pi` | `pi --mode rpc` stdio JSON | Pi `/login`; Pi session files enable native resume, rollback and fork |
| Grok Build | `packages/provider-grok` | ACP | xAI login |
| Antigravity | `Adapters/AntigravityAdapterV2.ts` | Official Antigravity ACP agent | Google sign-in through an isolated profile |
| Kiro | `packages/provider-kiro` | ACP | Kiro login |
| fx (Vercel) | `packages/provider-fx` | ACP | fx login |
| Muse Code | `packages/provider-muse` | `@muse-code/sdk` | Muse login |
| ACP Registry | `packages/provider-acp-registry` | ACP v1/v2 | The agent's own sign-in |

Model catalogs are probed per instance (`ModelCatalog.ts`, `model-manifest.json`). Usage and limit readers exist for most providers (`apps/server/src/usage`), and a usage-limit recovery worker auto-resumes threads after a reset (`UsageLimitRecoveryWorker.ts`). Provider self-updates run only through the installer that provably owns the binary (`providerMaintenanceRunner.ts`).

## 12. Evolution

| Date | Commit | Milestone |
|---|---|---|
| 2026-02-07 | `f194c9661c` / `f733cb7e5f` | "Monorepo electron init"; "codex working ish" on the same day. Codex is the first provider. |
| 2026-02-08/09 | `d64f78a949`, `99a906753e`, `57f5b8362a` | Git branch picker and worktrees; approvals; durable Codex thread continuity |
| 2026-02-09 | `8ebd2479cf` | Electron restored; `codexAppServerManager.ts` (Codex app-server over WebSocket backend) |
| 2026-02-17 | `d2e6cfe109` | Git-backed filesystem checkpoints for rollback |
| 2026-02-21 | `483a1ae371` | Server-side orchestration engine with event sourcing (V1); Effect service/layer migration (`bbf4e6bd3c`, `32942a5f20`) |
| 2026-02-27 → 03-19 | `9b3dbada17`, `77716b4ccb` | Claude Agent SDK integrated; Claude Code adapter (#179) |
| 2026-04-09 | `b7559c4678` | Server auth bootstrap and pairing (#1768) |
| 2026-04-17/18/19 | `9c64f12ea0`, `ce94feeea1`, `3b98fe3548` | ACP support with Cursor (#1355); OpenCode (#1758); `effect-codex-app-server` typed client (#1942) |
| 2026-04-29 | `08e6d4cfbf` | Multi-provider instances (#2277) |
| 2026-05-03 | `3772fa127c` | Hosted frontend, Tailscale integration, SSH launcher (#2361) |
| 2026-05-29 | `b3e8c0334b` | T3 Code Mobile (#2013) |
| 2026-06-04/09 | `5ae77c0d63`, `22f9f3058b` | Managed relay tunnels and APNs (#2837); "T3 Cloud" rebranded to T3 Connect (#3011) |
| 2026-06-09/12 | `38ea6d483e`, `f7c422d581` | Grok via ACP (#2809); MCP services become top-level, with preview automation |
| 2026-08-06 | `a2ca89aa10` | Native subagent and workflow observability (#5219) |
| 2026-09-03 | `06336460c9` | Google Antigravity via official ACP (#9348) |
| **2026-10-02** | **`de34391427`** | **Orchestration V2 (#2829): 1,907 files, +380k/−203k lines.** Pure decider + outbox, execution graph, `ContextHandoffService`, `delegate_task`, the Pi provider, scheduled tasks |
| 2026-10-08 | `b5e4f1e0b0`, `9b0df1358f`, `d6f47ff972` | Providers extracted into `packages/provider-*`; Muse Code native provider |
| 2026-10-26/27 | `6df241d23a`, `4005759adf` | Vercel fx provider; linking to another environment (peer links) |
| 2026-11-02 | `55e2538561` | Kiro as an ACP provider |
| 2026-11-19 | `f6d941fa4f` | HEAD: environment links renew while in use (#39399) |

Commit counts show a quiet April and May (229 and 94 commits), possibly V2 work happening on a branch, then an explosion of agent-driven commits after V2 (4.2k in October).

## 13. Distinctive design bets & WHY

- **A meta-harness, not a harness.**
  - Evidence: no model loop anywhere; 11 drivers; `ProviderAdapterV2`.
  - Why: users keep their subscriptions and each vendor's best-in-class loop, tools and compaction, and T3 competes on UX, remote access and orchestration.
  - Trade-off: very large adapters (Claude 14.9k lines, Codex 9.1k, ACP 10.6k) chasing each vendor's protocol churn, and features limited to the lowest-common capability unless gated.
- **Event sourcing with a pure decider plus a transactional outbox.**
  - Evidence: the Orchestrator does no I/O; `EventSink` uses one transaction; side effects run only after commit.
  - Why: idempotent retries from flaky mobile links, restart-safe approvals, and a phone and a desktop seeing identical state.
  - Trade-off: complexity, and pruned logs mean projections cannot be rebuilt.
- **Capabilities, not provider names.**
  - Evidence: `OrchestrationV2ProviderCapabilities` and `docs/internals/adding-a-provider.md`.
  - Why: orchestration and clients stay provider-agnostic, and missing features degrade explicitly (for example, no rollback means revert is rejected before touching files).
- **Never fake enforcement.** Permission modes map to native enforcement only; T3 refuses to emulate a mode by auto-answering approvals. This keeps the security boundary inside the agent runtime, at the cost of an inconsistent mode matrix across providers.
- **Cross-provider context as an auditable artifact, not an LLM summary.**
  - Evidence: `ContextHandoff` records, `selectHistory` of verbatim messages, `t3_thread_read` for omitted items, native `thread/inject_items` where available.
  - Why: predictable, and no hidden summarization loss or cost.
  - Trade-off: reasoning and tool state are lost on every switch.
- **Talk back to agents through MCP.**
  - Evidence: about 88 tools served per thread; outside agents use OAuth `/mcp`.
  - Why: every user capability (PRs, delegation, previews, devices, secrets) becomes reachable by agents and by outside assistants through one transport that every provider already speaks.
- **Remote-first, with execution pinned to the environment.**
  - Evidence: the relay never proxies traffic; DPoP-bound bootstrap; ordered route fallback in `client-runtime`.
  - Why: approve from a phone without moving credentials or files.
  - Trade-off: a full session is equivalent to a shell, so security reduces to who can get a session.
- **Git checkpoints as hidden refs.** `refs/t3/...` gives per-turn diff and restore for every provider uniformly, without touching the user's branch.

## 14. Teaching excerpts

**1. The adapter contract: the whole meta-harness in one interface** (`packages/provider-core/src/server/ProviderAdapter.ts`, trimmed)
```ts
readonly ensureThread: (input: ProviderAdapterV2EnsureThreadInput) => Effect.Effect<OrchestrationV2ProviderThread, ProviderAdapterV2Error>;
/** False means the native protocol explicitly does not support history injection. */
readonly injectHistory?: (input: ProviderAdapterV2HistoricalContext & { readonly providerThread: OrchestrationV2ProviderThread }) => Effect.Effect<boolean, ProviderAdapterV2Error>;
readonly startTurn: (input: ProviderAdapterV2TurnInput) => Effect.Effect<void, ProviderAdapterV2Error>;
readonly steerTurn: (input: ProviderAdapterV2SteerInput) => Effect.Effect<void, ProviderAdapterV2Error>;
readonly interruptTurn: (input: ProviderAdapterV2InterruptInput) => Effect.Effect<void, ProviderAdapterV2Error>;
readonly respondToRuntimeRequest: (input: ProviderAdapterV2RuntimeRequestResponseInput) => Effect.Effect<void, ProviderAdapterV2Error>;
readonly rollbackThread: (input: ProviderAdapterV2RollbackThreadInput) => Effect.Effect<ProviderAdapterV2ThreadSnapshot, ProviderAdapterV2Error>;
readonly forkThread: (input: ProviderAdapterV2ForkThreadInput) => Effect.Effect<OrchestrationV2ProviderThread, ProviderAdapterV2Error>;
```

**2. Approval as a parked Deferred inside a live JSON-RPC request** (`apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts:5919`, trimmed)
```ts
yield* client.handleServerRequest("item/commandExecution/requestApproval", (payload) =>
  Effect.gen(function* () {
    const allowance = sessionAllowance(payload.threadId, context);
    if (allowance.has("command")) return { decision: "acceptForSession" };
    const decision = yield* Deferred.make<ProviderApprovalDecision, never>();
    yield* Ref.update(pendingRuntimeRequests, (m) => new Map(m).set(String(artifacts.request.id), { type: "approval", requestKind: "command", decision }));
    yield* emitProviderEvent({ type: "runtime_request.updated", driver: CODEX_PROVIDER, threadId: artifacts.node.threadId, runtimeRequest: artifacts.request });
    const resolved = yield* Deferred.await(decision);   // resolved later by respondToRuntimeRequest (phone tap)
    if (resolved === "acceptForSession" || resolved === "acceptAlways") allowance.add("command");
    return { decision: resolved === "acceptAlways" ? "acceptForSession" : resolved };
  }).pipe(Effect.orDie));
```

**3. Mapping T3's mode to Claude's native permission mode** (`ClaudeAdapterV2.ts:3423`, trimmed)
```ts
function permissionModeForClaudeRuntimePolicy(runtimePolicy): PermissionMode {
  if (runtimePolicy.interactionMode === "plan") return "plan";
  ...
  switch (runtimePolicy.runtimeMode) {
    case "approval-required": return "default";
    case "auto-accept-edits": return "acceptEdits";
    case "auto": return "auto";
    case "full-access": return "bypassPermissions";
  }
}
```

**4. Appending, not replacing, Claude Code's system prompt** (`ClaudeAdapterV2.ts`, around line 2418)
```ts
systemPrompt: {
  type: "preset" as const,
  preset: "claude_code" as const,
  append: [
    buildRuntimeInstructions({ harness: "Claude Code" }) +
      (input.mcpServers === undefined ? "" :
        T3_CODE_ORCHESTRATION_INSTRUCTIONS + CLAUDE_BACKGROUND_WAIT_INSTRUCTIONS + CLAUDE_SEND_TO_USER_INSTRUCTIONS),
    ...launchAppendSystemPrompt,
  ].join("\n\n"),
},
```

**5. Cross-provider context: native injection, or inline fallback** (`ContextHandoffDelivery.ts` and `CodexAdapterV2.ts:8157`)
```ts
export const withInlineContext = (context: string, userText: string): string =>
  context === "" ? userText : `${context}\n\nUser message:\n${userText}`;
// Codex only: real history items instead of a prompt prefix
injectHistory: Effect.fn("CodexAdapterV2.injectHistory")(function* (input) {
  const threadId = yield* getNativeThreadId(input.providerThread);
  return yield* client.request("thread/inject_items", { threadId, items: historyResponseItems(input.messages, input.context) })
    .pipe(Effect.as(true), Effect.catchTags({ CodexAppServerRequestError: (e) => e.code === -32601 ? Effect.succeed(false) : Effect.fail(e) }));
}),
```

## 15. Comparison hooks

| key | value |
|---|---|
| loop_style | None of its own. A durable event-sourced control loop (decider → outbox → effect worker) wraps provider-native agent loops, which are delegated to each provider |
| edit_tool | Delegated to the provider (Codex apply_patch, Claude Edit/Write, etc.). ACP agents may use T3-served `fs/write_text_file` |
| shell_model | Delegated to the provider. T3 serves ACP `terminal/*` for ACP agents and offers user PTY terminals (node-pty) |
| sandbox | Delegated to the provider (Codex sandbox policy, Claude permission modes). The T3 environment itself is explicitly not a sandbox |
| approval_model | Unified 4-mode `RuntimeMode` (Supervised / Auto-accept edits / Auto / Full access, default Full) plus plan mode, mapped to native enforcement. Approvals are persisted `runtime_request`s answered from any client, including a phone |
| compaction_trigger | Delegated to the provider (`/compact` passthrough, per-thread Claude auto-compact window). T3 adds idle pre-cache-expiry compaction for Claude (above 100k tokens, about 2 minutes before TTL) |
| subagents | Native subagents observed as execution-graph nodes. Cross-provider `delegate_task` MCP tool creates child app threads, optionally in a worktree, with completion wake-up. Cross-machine via peer links |
| mcp | Injects its own per-thread MCP server (about 88 tools: orchestration, PRs, CI, previews, devices, secrets, scheduling). Also an OAuth MCP server for outside agents. Provider MCP config is left native |
| skills | Delegated to the provider (discovered and exposed as slash commands, e.g. `ClaudeSkills.ts`, `provider-cursor/skills.ts`) |
| hooks | Delegated to the provider. T3 registers Claude SDK `Stop` and `SubagentStart` hooks internally; no user hook system |
| memory | Delegated to the provider. T3 keeps server-side event-sourced SQLite thread history, readable by agents through `t3_thread_read` / `t3_thread_search` |
| surfaces | Electron desktop, local and hosted web (app.t3.codes), iOS/Android (Expo RN), `t3` CLI (server only), MCP endpoint |
| providers | Codex (app-server), Claude Code (Agent SDK), Cursor (SDK), OpenCode (SDK/SSE), Pi (RPC), Muse (SDK), Grok / Kiro / fx / Antigravity / any ACP Registry agent (ACP) |
| language | TypeScript + Effect; Node server with node:sqlite; React web; Electron; React Native; Cloudflare Worker relay |
| notable_unique_feature | Mid-thread provider switching with auditable budgeted-verbatim context handoffs (native `thread/inject_items` for Codex), plus phone approvals over a DPoP-bound, non-proxying relay tunnel |

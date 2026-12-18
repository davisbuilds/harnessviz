# Codex CLI (OpenAI) — Harness Report

**Refresh 2026-12-15.** The data was re-checked against `709e721fb1` (2026-12-15), 1,636 commits after the ref below. The repository is still an export mirror: every commit in that range is pushed by the export bot with a `GitOrigin-RevId` trailer. These statements in the body are superseded; the body is left as written.

- Repo size: 15,293 commits (was 13,657); 182 `Cargo.toml` crates under `codex-rs/` (was 175) and 6,592 `.rs` files (was about 6,060).
- App-server protocol: 199 client request methods in `client_request_definitions!`, 86 of them experimental (was 189 and 76; the body's "about 146" was already corrected below).
- Model catalog: 15 bundled entries (was 12), adding `gpt-6.3-astra`, `gpt-6.2-sol` and `gpt-6.2-astra`; `gpt-6.1-sol`'s `context_window` is now 500k. `gpt-6.3-astra` alone offers a `persistent` reasoning effort with a 24-hour turn budget (`persistent_turn_budget.budget_seconds: 86400`, renewed every 12 hours).
- Subagents: 12 of the 15 models select the V2 backend (was 9 of 12). A V3 tool version (`stop_agent`, results sent with `send_message`) runs on the V2 runtime; no bundled model selects it.
- Sandbox: 10 sandbox-related crates (was 9; `execpolicy-rules` split out of `execpolicy`). Landlock filesystem enforcement was removed on 2026-12-15 (`880cc56309`); the legacy flag remains only for seccomp-only runs, so "Landlock is retained as the legacy filesystem backend" no longer holds.
- Surfaces: `codex cloud` and `codex apply` and the `cloud-tasks` crates were removed on 2026-12-02 (`21e643d32e`). Codex Cloud is now a second backend inside the TUI (`tui_multi_backend`, on by default since 2026-12-14). The `cli/` row, the `cloud-tasks*/` row and the "Cloud" bullet in section 10 are out of date.
- Plugins: the alternate manifest list now lives in `exec-server-protocol/src/protocol.rs` (`DISCOVERABLE_PLUGIN_MANIFEST_PATHS`: `.codex-plugin`, `.claude-plugin`, `.cursor-plugin`); `core-plugins/src/manifest.rs` is gone.
- Skills: the catalog lists name and path only by default since 2026-12-05 (`omit_skill_descriptions`), not "name, description, short path".
- Request anatomy: a thread that never enters Plan mode carries no `<collaboration_mode>` text since 2026-11-20 (`941e1dcade`), and `request_user_input` moved into a deferred `message_user` namespace on 2026-12-05 (`ae5fc446f8`). The "collaboration mode (Plan/Default)" item in section 5's developer-message list is out of date.
- Approvals: the default reviewer was switched to `auto_review` for eligible OpenAI sessions on 2026-12-02 (`258cae0778`) and back to `user` on 2026-12-08 (`6fff051959`), so the body's defaults still hold at the new ref.

**Correction (2026-12-15).** The figures below were superseded when the data was re-checked against source at the recorded ref. The report body is left as written.

- Report says about 146 app-server methods; source at the recorded ref shows 189 client request methods in `client_request_definitions!` (`app-server-protocol/src/protocol/common.rs`).
- Report says subagents are limited to 6 threads and depth 1 (`DEFAULT_AGENT_MAX_THREADS`, `DEFAULT_AGENT_MAX_DEPTH`); source at the recorded ref shows those defaults apply only to the V1 backend. 9 of the 12 bundled models in `models-manager/models.json` select V2, which allows 4 concurrent threads per session including the root (`DEFAULT_MULTI_AGENT_V2_MAX_CONCURRENT_THREADS_PER_SESSION`), so 3 children at once, and ignores the depth limit.

Repo: [openai/codex](https://github.com/openai/codex) @ `090be4df07` (2026-11-16). 13,657 commits, 735 authors. Paths below are relative to the repo root unless they start with `core/` or another crate name, in which case they are relative to `codex-rs/`.

---

## 1. Identity

- **Maker:** OpenAI. Top committers are Eric Traut (1,076), Michael Bolin (1,057) and jif-oai (1,014). Since `dc5ae37896` (2026-07-10, "Initialize Copyberry export baseline"), the public repo has been a mirror of an internal monorepo: 5,574 commits carry a `GitOrigin-RevId` trailer.
- **Language/runtime:** Rust (edition 2024, tokio) in `codex-rs/`: 175 crates, about 6,060 `.rs` files and about 2.38M lines including tests. The project also builds with Bazel (`MODULE.bazel`). `codex-cli/` is now only an npm shim. Since `27ace641fe` (2026-10-27) it `execve`s the native binary. The SDKs are TypeScript (`sdk/typescript`) and Python (`sdk/python`).
- **Lineage:** It started as a TypeScript/Ink CLI on 2025-04-16 (`59a180ddec`). The Rust import landed on 2025-04-24 (`31d0d7a305`, #629). Rust became the default `@native` build on 2025-05-22 (`63deb7c369`). The TS code was deleted on 2025-08-08 (`408c7ca142`).
- **Positioning:** OpenAI's first-party, open-source coding agent. It is a sandbox-first, Responses-API-native Rust runtime ("thread/turn/item" engine), exposed through an app-server JSON-RPC protocol that the TUI, `codex exec`, the IDE/desktop apps and the SDKs all consume.

## 2. Architecture map

**Process model.** Every surface talks to the engine (`codex-core`) through the **app-server protocol** (JSON-RPC 2.0, v2 methods like `thread/start`, `turn/start`, `item/*` notifications, `thread/fork`, `thread/compact/start`; about 146 method names in `app-server-protocol/src/protocol/`). The TUI and `codex exec` run the app server **in-process** via `app-server-client` (the in-process facade was added in `da3689f0ef`, 2026-03-08). IDE and desktop clients connect over stdio, a Unix socket or WebSocket (`app-server-transport/src/transport/{stdio,unix_socket,websocket}.rs`, plus `remote_control`). Tool execution can be local or delegated to a remote `exec-server` (JSON-RPC process/filesystem host). Inference always goes to a Responses API endpoint over HTTP SSE or WebSocket.

Component → depends on / talks to (for the box diagram):

| Component (path) | Role | Talks to |
|---|---|---|
| `cli/` (`codex` multitool) | subcommands: tui (default), `exec`, `app-server`, `mcp`, `plugin`, `cloud`, `resume`, `fork`, `sandbox`, `execpolicy`, `exec-server`, `apply`, `review` | tui, exec, app-server, cloud-tasks |
| `tui/` (ratatui) | interactive terminal UI | app-server-client (in-process); since #17399 (2026-04-10) it cannot depend on core directly |
| `exec/` | headless `codex exec` (JSONL output) | app-server-client |
| `app-server/`, `app-server-protocol/`, `app-server-transport/`, `app-server-daemon/` | JSON-RPC thread/turn API, approvals relay, thread store | core (ThreadManager) |
| `core/` | Session, `submission_loop`, `run_turn`, tool router/registry, context manager, compaction, guardian, AGENTS.md | codex-api, tools, sandboxing, exec-server, codex-mcp, hooks, rollout, state, ext/* |
| `codex-api/`, `codex-client/`, `model-provider*/`, `models-manager/` | Responses API client (SSE + WebSocket), provider auth, model catalog (`models.json`) | OpenAI / Bedrock / GCP / Ollama / LM Studio |
| `tools/`, `code-mode*/` | tool spec types, `ToolExecutor` trait; V8 "code mode" JS runtime | core |
| `apply-patch/` | patch grammar parser and applier (also a standalone binary) | core tools |
| `sandboxing/`, `linux-sandbox/`, `bwrap/`, `windows-sandbox-rs/`, `mxc-sandbox/`, `network-proxy/`, `execpolicy/`, `process-hardening/` | OS sandboxes, egress proxy, Starlark command rules | exec-server, core |
| `exec-server/` | process/fs host (local or remote), PTY via `utils/pty` | sandboxing |
| `codex-mcp/`, `rmcp-client/` | MCP client (official `rmcp` SDK) | external MCP servers |
| `hooks/` | lifecycle hook engine | core |
| `ext/*` | in-tree extensions: skills, memories, goal, web-search, image-generation, guardian-v2/v3, agent-message-board, connectors | core via `extension-api` |
| `rollout/`, `state/`, `history/`, `thread-store/` | JSONL rollouts plus SQLite state DB | filesystem `~/.codex` |
| `cloud-tasks*/` | Codex Cloud task list/apply | ChatGPT backend |
| `sdk/typescript`, `sdk/python` | embed Codex | spawn `codex` CLI / app-server |

Inside core, the **SQ/EQ pattern** applies: clients push `Submission{Op}` into `session/handlers.rs:submission_loop` (Ops include `TurnInput`, `Interrupt`, `ExecApproval`, `PatchApproval`, `Compact`, `ThreadSettings`, `InterAgentCommunication`, `RealtimeConversation*`). Events and items stream back as `EventMsg`.

## 3. The agent loop

Entry: `core/src/tasks/regular.rs:RegularTask::run_turns` → `core/src/session/turn.rs:run_turn` (line 214) → `run_sampling_request` (1950) → `try_run_sampling_request` (2940) → `stream_events_utils.rs:handle_output_item_done` (351) → `tools/parallel.rs:ToolCallRuntime::handle_tool_call_with_source`.

1. **Submit.** The UI sends `Op::TurnInput` (app-server `turn/start`). `submission_loop` spawns a `RegularTask` with a `CancellationToken`.
2. **Pre-turn compaction.** `run_pre_sampling_compact` runs if the history is already over the limit. The incoming input is preserved through failure via `preserve_initial_input_during`.
3. **Resolve requirements.** MCP servers and plugins mentioned in the input (`required_mcp_servers_for_input`) are resolved, then a **StepContext** is captured: a single snapshot of settings, environments, permissions and the `tool_router`. One snapshot keeps the advertised tools and the dispatched tools consistent.
4. **Record context.** `record_context_updates_and_set_reference_context_item` appends *diffs* of the initial context and world state (environments, permissions, AGENTS.md) into history. Skills and plugin injections come from `build_skills_and_plugins`. SessionStart/UserPromptSubmit hooks run (`run_hooks_and_record_inputs`), and a hook can block the turn.
5. **Loop** (`loop {}` in `run_turn`). Drain **pending (steered) input** that the user typed mid-turn and record it. Then `clone_history()` and call `run_sampling_request`.
6. **Prompt build.** `build_prompt` (turn.rs:1901) produces `Prompt{input, tools: tool_router.model_visible_specs(), parallel_tool_calls: true, base_instructions, output_schema, prompt_cache_ttl}`. The request goes out as a Responses API `ResponsesApiRequest` with `store: false`, `stream: true`, `tool_choice: "auto"`, `prompt_cache_key` and reasoning `{effort, summary}` (`core/src/client.rs` ~L1320). `parallel_tool_calls` is forced off for `use_responses_lite` models, which get parallelism inside JS code mode instead. The transport is a turn-scoped `ModelClientSession` that caches a **WebSocket** and reuses `previous_response_id` incrementally when the request is a strict append (`responses_request_properties_mismatch`). Otherwise it sends the full input over HTTP SSE.
7. **Stream.** Events (deltas, reasoning summaries, `OutputItemDone`) are consumed in `try_run_sampling_request`. For each completed item, `handle_output_item_done` calls `tool_router.build_tool_call(item)`:
   - **Tool call:** persist the item, then push a future onto `in_flight: FuturesOrdered` and set `needs_follow_up = true`. Tools start *while the stream continues*.
   - **Message/reasoning:** finalize it as a TurnItem and remember `last_agent_message`.
   - **RespondToModel error:** inject an error output for the model to read.
8. **Parallel vs serial.** Each tool declares `ToolExecutor::supports_parallel_tool_calls()`, which defaults to `false`. `ToolCallRuntime` holds a `RwLock<()>`. Parallel-safe tools take a **read** lock and exclusive tools take a **write** lock (`tools/parallel.rs` ~L330). `exec_command`, `view_image`, MCP read-only tools, `list_agents` and the skills/memories readers are parallel. `apply_patch` and most mutators are exclusive.
9. **Approval and sandbox.** `tools/orchestrator.rs` runs per call. Exec policy and the approval policy (user or Guardian reviewer) decide whether to ask. The command runs in the sandbox, and on a sandbox denial the orchestrator may **escalate and retry** unsandboxed after fresh approval.
10. **Inject results.** `drain_in_flight` records each `function_call_output` / `custom_tool_call_output` into history in call order. Output is truncated to the model's `truncation_policy`, 10,000 tokens in the catalog.
11. **Stop condition.** If no tool was called and no input is pending (`needs_follow_up == false`), the Stop hooks run. A Stop hook can **block** and inject a continuation prompt (`stop_hook_active`); otherwise the turn ends. If `needs_follow_up`, the loop repeats. Mid-turn auto-compaction happens here when the token limit is reached (`should_roll_over` → `run_auto_compact(..., MidTurn)` → `continue`). Turn-end compaction can also run (`model_post_turn_compact_threshold_percent`).
12. **Retries.** `responses_retry.rs:handle_response_stream_error` handles retries: `stream_max_retries` defaults to 5 and `request_max_retries` to 4 (`model-provider-info/src/lib.rs:73-75`), with a stream idle timeout of 300,000 ms. Server `retry-after` is honored, and the client falls back from WebSocket to HTTP. `ContextWindowExceeded`, `UsageLimitReached` and `Fatal` are terminal.
13. **Interruption.** `Op::Interrupt` cancels the turn token. `or_cancel(&cancellation_token)` aborts the stream and gives `TurnAborted`. With `InterruptOnCancel` and Responses-Lite, the client sends `ResponseInterrupt::Drain` so billing settles. A **steer** (new user input) uses a separate `preempt` token: the stream drains and the input is folded in as a follow-up within the *same* turn. Interrupt hooks run (`hook_runtime.rs:run_turn_interrupt_hooks`).

## 4. Tools

**Definition format.** `codex_tools::ToolSpec` has the variants `Function` (JSON-schema `ResponsesApiTool`), `Freeform` (a Responses "custom tool" constrained by a **Lark grammar**), `Namespace` (grouped tools, e.g. `multi_agent_v1`, `mcp__server__`), and hosted `WebSearch`. Runtime contract: `tools/src/tool_executor.rs:ToolExecutor { tool_name, spec, exposure, search_info, supports_parallel_tool_calls, handle }`. Exposure can be `Direct`, `DirectModelOnly` or deferred (found via `tool_search`, a BM25 search over deferred tools, which also keeps the prompt cache stable).

**Built-in tools** (registered in `core/src/tools/spec_plan.rs`, gated by features and model catalog):
- Shell: `exec_command` (`cmd, workdir, tty, yield_time_ms, max_output_tokens, shell, login[, environment_id]`) and `write_stdin`, i.e. unified exec. The old `shell`/`shell_command` tools were removed in `bce5f2fcfc`/`8a40095ea3` (2026-08-20, "Standardize shell execution on unified exec").
- Edit: `apply_patch` (freeform/grammar).
- Planning/UX: `update_plan`, `request_user_input`(`_async`), `send_message_to_user_async`, `request_permissions`, `view_image`, `clock.curr_time`, `clock.sleep`, `wait_for_environment`.
- Context: `get_context_remaining`, `new_context` (the model asks for a fresh context window).
- MCP: `list_mcp_resources`, `list_mcp_resource_templates`, `read_mcp_resource`, and `mcp__<server>__<tool>` passthroughs. `tool_search` is also here.
- Plugins: `list_available_plugins_to_install`, `request_plugin_install`.
- Multi-agent v1: `spawn_agent`, `send_input`, `resume_agent`, `wait_agent`, `close_agent`. v2: `spawn_agent`, `send_message`, `followup_task`, `wait_agent`, `interrupt_agent`, `list_agents`.
- Extensions (`ext/`): `skills.{list,read,installations}`, `memories.{list,read,search,add_ad_hoc_note}`, `get_goal/create_goal/update_goal`, `image_gen.imagegen`, web search, `multi_env_copy_file`.
- **Code mode:** `exec` (freeform JavaScript, run in a fresh **V8 isolate**) and `wait`. In `code_mode_only` (the `tool_mode` of every current catalog model except `gpt-5.5`), the model sees essentially just `exec`/`wait`. All other tools appear as `await tools.exec_command(...)`, `tools.mcp__x__y(...)` etc. inside JS, with TypeScript declarations rendered from their JSON schemas (`code-mode-protocol/src/description.rs`). Helpers include `text()`, `image()`, `store()/load()` (cross-cell state), `notify()`, `yield_control()` and `ALL_TOOLS`.

**apply_patch grammar** (`core/assets/tools/apply_patch.lark`):
```
start: begin_patch hunk+ end_patch
hunk: add_hunk | delete_hunk | update_hunk
update_hunk: "*** Update File: " filename LF change_move? change?
change: (change_context | change_line)+ eof_line?
change_context: ("@@" | "@@ " /(.+)/) LF
change_line: ("+" | "-" | " ") /(.*)/ LF
```
This is a *file-oriented, line-number-free* diff. Hunks are located by **context lines plus optional `@@ <anchor>`** (for example a function signature), not by `@@ -12,7 +12,8 @@` offsets. `apply-patch/src/seek_sequence.rs` matches with decreasing strictness: exact, then ignoring trailing whitespace, then ignoring both leading and trailing whitespace, with special handling for EOF. Why: LLMs are bad at counting line numbers but good at quoting nearby code. One envelope can add, delete, move and update many files atomically. Shipping the format as a Lark grammar (freeform tool, `236c4f76a6` 2025-08-22) lets the API *constrain decoding* to valid patches. The format predates Rust: the TS CLI's first commit already taught `{"cmd":["apply_patch","*** Begin Patch..."]}` via the shell tool. That legacy path survives as heredoc interception (`apply-patch/src/invocation.rs:maybe_parse_apply_patch` recognises `apply_patch <<'EOF'` and `cd x && apply_patch <<'EOF'` inside `bash -lc`).

**Shell model.** Unified exec (`core/src/unified_exec/`, first added `c09ed74a16` 2025-09-10) runs each command as a process managed by `process_manager.rs`. A command either finishes within `yield_time_ms` (default 10,000; clamp 250–30,000 ms) or returns a **session id** and keeps running, and the model later polls or feeds it with `write_stdin`. `tty: true` allocates a PTY. Limits: 64 concurrent processes (`MAX_UNIFIED_EXEC_PROCESSES`), a 1 MiB output buffer and a 300 s background timeout. Commands are not run in one persistent shell. Instead, **shell snapshots** (`shell_snapshot.rs`, added 2025-12-09) capture the user's login-shell environment once and source it into each fresh process. **Truncation:** `utils/output-truncation` keeps the head and tail and inserts `…N tokens truncated…`, with the header `Warning: truncated output (original token count: N)\nTotal output lines: L`. The default budget is 10,000 tokens, plus a 1.2× serialization allowance.

## 5. Context engineering

**Base instructions** come from the **model catalog** (`models-manager/models.json` `model_messages.instructions_template`, about 21 KB for gpt-6-astra), not a static file. They can be refreshed from the server's `/models` endpoint and are sent as the Responses `instructions` field. Sections: *When to ask the user for permission / Autonomy and persistence / Personality / Writing style / Working with the user (intermediate commentary, final answer, formatting) / Rules for getting work done / Using skills / Apps (Connectors) / Plugins*. Legacy per-model prompt files still exist (`core/gpt_5_codex_prompt.md`, `gpt_5_1_prompt.md`, `gpt-5.2-codex_prompt.md`, `models-manager/prompt.md`).

**Initial context order** (`core/src/session/mod.rs:build_initial_context_with_world_state`, ~L5119):
1. A ModelSwitchInstructions fragment, if present, is inserted at the front of the developer bundle.
2. **One aggregated developer message**: config `developer_instructions`, permission instructions (templates `prompts/templates/permissions/sandbox_mode/{read_only,workspace_write,danger_full_access}.md` plus `approval_policy/{never,on_request,unless_trusted,...}.md`, and approved command prefixes), collaboration mode (Plan/Default), extension fragments (skills catalog, memories read path, apps, plugins), and recommended plugins.
3. Standalone developer items: multi-agent role instructions and the token-budget context.
4. A **contextual user message**: AGENTS.md (`UserInstructions`) and `<environment_context>`, now rendered from the typed **WorldState** (introduced `3b32d861c5`, 2026-06-22).
5. A separate developer item for the Guardian policy, in reviewer sessions only.

Later turns record only **diffs** of world state and settings (`record_step_world_state_if_changed`), so the prefix stays byte-stable for caching.

**AGENTS.md discovery** (`core/src/agents_md.rs`): walk up from the cwd to the project root. The root is the first `project_root_markers` hit, default `.git`; with no marker only the cwd is used, and the walk never goes past the root. At each directory from root down to cwd, the first existing name in this order is used: `AGENTS.override.md`, `AGENTS.md`, then `project_doc_fallback_filenames`. Files are concatenated root→cwd. User- or home-scoped instructions (`~/.codex/AGENTS.md`) and thread instructions come first, followed by the marker `\n\n--- project-doc ---\n\n` before the project files. The budget is `project_doc_max_bytes` = **32 KiB** total, shared across environments. Untrusted projects skip project docs entirely. Reads go through the *sandboxed executor filesystem*, which can be remote. The base prompt tells the model to look for nested AGENTS.md files itself when it touches deeper directories.

**Compaction.**
- *Trigger numbers* (`protocol/src/openai_models.rs:auto_compact_token_limit`, `core/src/session/context_window.rs`): the auto-compact limit is **90% of the context window** (`context_window*9/10`), or the config/catalog limit if lower. There is a hard cap at `effective_context_window_percent` = **95%**. Optional turn-end compaction triggers at `model_post_turn_compact_threshold_percent` (0 = off). **Speculative background ("async") compaction** starts at **65%** (`DEFAULT_ASYNC_COMPACTION_THRESHOLD_PERCENT`, `session/async_compaction.rs`, added 2026-10-13). The scope can be `Total` or `BodyAfterPrefix`.
- *Phases:* PreTurn, MidTurn (between tool rounds), PostTurn, Standalone (`/compact`, `thread/compact/start`).
- *Local:* `core/src/compact.rs` uses the summarization prompt from `prompts/templates/compact/prompt.md` ("CONTEXT CHECKPOINT COMPACTION… handoff summary for another LLM"). The history is replaced with the initial context, recent user messages (capped at 20,000 tokens, `COMPACT_USER_MESSAGE_MAX_TOKENS`) and the summary prefixed with `summary_prefix.md`.
- *Remote (server-side):* `compact_remote.rs` (`838531d3e4`, 2025-11-18), then **v2** `compact_remote_v2.rs` (2026-05-04). These send a Responses request whose output is a `ResponseItem::Compaction { encrypted_content }`, an **opaque, server-encrypted summary** that is spliced into history. Some tool outputs and pending mail are retained.
- *Token-budget mode:* `compact_token_budget.rs` does a summary-free reset into a fresh window.
- Pre/PostCompact hooks wrap all of these.

**Prompt caching.** The client sends `prompt_cache_key` (session-derived by default; `PromptCacheKey::{SessionDerived,Custom,Omit}`) and an optional `prompt_cache_ttl`. Append-only history, world-state diffs, deferred tools via `tool_search`, and "incremental tools" (tools sent once per window) all protect the cached prefix. **Token budgeting:** `get_context_remaining`, `new_context`, and the `TokenBudget` feature, which injects remaining-budget context and rollout budgets.

## 6. Safety & permissions

- **Approval policy** (`protocol/src/protocol.rs:AskForApproval`): `untrusted` (UnlessTrusted), `on-request` (default; `on-failure` is an alias), `never`, and `granular{sandbox_approval, rules, skill_approval, request_permissions, mcp_elicitations}`. **Reviewer** (`ApprovalsReviewer`) is either `user` or `auto_review` (Guardian). Guardian is a separate reviewer model/session (`core/src/guardian/`, MVP `e84ee33cc0` 2026-03-07) that applies a risk taxonomy (`prompts/templates/guardian/policy.md`: data exfiltration, credential handling, destructive actions) and can allow or deny instead of the human.
- **Sandbox modes** (`config_types.rs:SandboxMode`): `read-only` (default), `workspace-write`, `danger-full-access`. These now generalize to **permission profiles** (`[permissions.<name>]` with filesystem read/write/deny paths and network). `request_permissions` lets the model ask for extra grants.
- **macOS:** Seatbelt via `/usr/bin/sandbox-exec` with a generated SBPL policy. `sandboxing/src/seatbelt_base_policy.sbpl` starts with `(deny default)` and is "inspired by Chrome's sandbox policy". Writable roots and network rules are appended (`seatbelt_network_policy.sbpl`).
- **Linux:** `linux-sandbox` helper (arg0-dispatched `codex-linux-sandbox`). It uses **bubblewrap** (vendored via FFI `f956cc2a02` 2026-02-02; bwrap mode `ae4de43ccc` 2026-02-04) for mount, user, network and PID namespaces, plus **seccomp** with `PR_SET_NO_NEW_PRIVS`. **Landlock** is retained as the legacy filesystem backend. An optional "transparent TCP" mode runs a userspace TCP stack and DNS stub inside the netns.
- **Windows:** `windows-sandbox-rs` (alpha `87cce88f48` 2025-10-30) has two modes. *Unelevated* uses restricted tokens plus ACL deny-write carve-outs. *Elevated* uses a dedicated sandbox user, ACLs and a private desktop. There is also a newer **MXC** backend (`mxc-sandbox/`) using Microsoft's `BaseContainerRunner`/PSEC with no ACL edits.
- **Network:** `network-proxy` (`77222492f9` 2026-01-23) is a local HTTP (`:3128`) and SOCKS5 (`:8081`) proxy that enforces allow/deny domain policy. `limited` mode is read-only (GET only) with HTTPS MITM. Sandboxed processes are forced through it, and network approvals can be prompted per host (`tools/network_approval.rs`).
- **Exec policy** (`execpolicy/`): Starlark `.rules` files with `prefix_rule(pattern=[...], decision="allow|prompt|forbidden", justification, match=[…], not_match=[…])`, where the `match`/`not_match` examples are validated at load as inline unit tests. `host_executable(name, paths)` constrains basename fallback. Managed `requirements.toml` can force `prompt-user` human checkpoints that auto-review cannot satisfy. The legacy policy engine was removed in `656a2d0905` (2026-07-10).
- **Escalation flow** (`tools/orchestrator.rs`): run sandboxed, and on denial (`sandboxing/src/denial.rs`) ask to retry with escalated permissions. Escalation requires a fresh review.

## 7. Extensibility

- **config.toml:** `~/.codex/config.toml` (CODEX_HOME). Layers (`ConfigLayerSource`): PackagedDefaults → MDM → System → EnterpriseManaged/cloud requirements → User → Project (`.codex/` folder, trusted projects only) → SessionFlags (`-c key=val`). `requirements.toml` constrains which values are allowed. There is also a `profile`/`ProfileV2Name` system (`$CODEX_HOME/<name>.config.toml`) and feature flags under `[features]` (`codex features`).
- **MCP client:** `[mcp_servers.<name>]` supports stdio and streamable HTTP, with OAuth (`codex mcp login`). It started as a custom `mcp-client` (2025-05-05) and moved to the official Rust SDK `rmcp-client` (2025-09-26). Tools are namespaced `mcp__server__tool`, can be deferred behind `tool_search`, and support elicitations and resources.
- **MCP server:** `codex mcp-server` existed from 2025-05-02 (#792) and was **removed** on 2026-09-05 (`531f3836a1`). The app-server protocol superseded it.
- **Skills:** `SKILL.md` folders (experimental `a8d5ad37b8` 2025-12-01, now `ext/skills`). Scopes are Repo (`.agents/skills` walking up from the cwd), User (`$CODEX_HOME/skills`), System (bundled under `skills/.system`, e.g. skill-creator, skill-installer, imagegen, openai-docs) and Admin. Precedence is Repo 0 < User 1 < System 2 < Admin 3. The catalog (name, description, short path) is injected into the developer message, and bodies load lazily via `skills.read`. Explicit invocation uses `$skill-name` mentions.
- **Hooks** (`hooks/`, engine `244b2d53f4` 2026-03-09): events `PreToolUse, PermissionRequest, PostToolUse, PreCompact, PostCompact, SessionStart, UserPromptSubmit, SubagentStart, SubagentStop, Stop, Interrupt`. The names are deliberately Claude-Code-compatible. Hooks are command hooks with JSON on stdin, configured in `hooks.json` / config / plugins. Stop hooks can block and continue the turn. The legacy `notify` program is still supported.
- **Plugins:** `.codex-plugin/plugin.json` bundles skills, MCP servers, apps (connectors), hooks and an onboarding skill. It also accepts `.claude-plugin/plugin.json` as an alternate manifest path (`core-plugins/src/manifest.rs`). Plugins have marketplaces (`codex plugin`), install requests from the model, and cloud plugins.
- **Apps/connectors:** ChatGPT connectors exposed as MCP (`[$app](app://id)` mentions).
- **Custom prompts** (`~/.codex/prompts/*.md` as `/prompts`, `b8e8454b3f` 2025-08-28) were **removed** on 2026-03-28 (`48144a7fa4`) in favor of skills.
- **Dynamic tools:** app-server clients can register client-side tools (`ReplaceDynamicTools`, `DynamicToolResponse`).

## 8. Multi-agent

- History: an agent controller landed on 2026-01-06 (`1dd1355df3`), followed by the "clb"/collab tool on 2026-01-09 (`568b938c80`), renamed to multi_agents on 2026-02-16 (`beb5cb4f48`), with v2 split out on 2026-03-23 (`450dc289c3`). The catalog sets `multi_agent_version: v2` for most current models.
- **Spawn:** `spawn_agent{message, agent_type?, fork_turns: "all"|"none", model?, reasoning_effort?}`. Children inherit the parent model and effort by default. `fork_turns: all` copies the parent history (a full-history fork), and `none` starts fresh. Roles come from `agent-roles/` and `core/assets/agent/builtins/*.toml` (e.g. `awaiter`, `explorer`).
- **Isolation:** each child is a **separate thread (Session) in the same process**, created by `ThreadManager`. It has its own history, rollout and context window, but shares the executor environment and filesystem (no worktree by default). It inherits AGENTS.md snapshots. Limits: `DEFAULT_AGENT_MAX_THREADS = 6` and `DEFAULT_AGENT_MAX_DEPTH = 1` (children cannot spawn grandchildren by default).
- **Communication/results:** `send_message` / `followup_task` / `interrupt_agent` / `list_agents`, and `wait_agent` (with timeouts) blocks for completion. Completions arrive as `InterAgentCommunication` items and `subagent_notification` context fragments, delivered via a **mailbox** that can preempt the parent's in-flight sampling. An agent message board (`agent-message-board-*`, `ext/agent-message-board`) provides shared posts. SubagentStart/Stop hooks fire. Internal uses: `/review` delegates to a sub-Codex (2025-10-29), Guardian reviewers, and the memory consolidation agent.

## 9. Memory & persistence

- **Rollouts:** append-only **JSONL** at `~/.codex/sessions/YYYY/MM/DD/rollout-<timestamp>-<thread-uuid>.jsonl` (archived copies in `archived_sessions/`). Old files are optionally zstd-compressed to `.jsonl.zst` (`rollout/src/compression.rs`). Line types (`history/src/lib.rs:RolloutItem`): `SessionMeta`, `ResponseItem`, `Compacted`, `TurnContext`, `WorldState`, `TokenUsageRecord`, `DynamicToolsUpdated`, `InterAgentCommunication`, `SecurityRiskScore`, …
- **State DB:** SQLite (`state/`, `3878c3dc7c` 2026-01-28) indexes threads, metadata, memories jobs and logs. `codex migrate-rollouts` exists.
- **Resume/fork/rollback:** `codex resume` (`a30e5e40ee` 2025-09-14), `codex fork`, app-server `thread/fork`, thread rollback/revert, and `rollout_reconstruction.rs` replays a JSONL into live history, including compaction checkpoints.
- **Memories** (`memories/` README; phase-1 client `e9335374b9` 2026-02-04) is a two-phase background pipeline started at root-session startup. **Phase 1** claims idle recent rollouts from the state DB and, in parallel, extracts `raw_memory` and `rollout_summary` with a model, with secrets redacted. **Phase 2** takes a global lock, syncs `raw_memories.md` and `rollout_summaries/` under `~/.codex/memories` (a git-baselined directory), writes `phase2_workspace_diff.md`, and spawns a **consolidation sub-agent** (no approvals, no network, local write only, collab disabled) to maintain `MEMORY.md`, `memory_summary.md` and `skills/`. On the read side, a memory summary is injected into the developer instructions, and the `memories.{search,read,list,add_ad_hoc_note}` tools are available. Selection is ranked by `usage_count` and recency with a `max_unused_days` window.

## 10. Surfaces

- **TUI** (`tui/`, ratatui): has run on the embedded app server since March 2026 (`9dba7337f2` 03-13 → the `tui_app_server` fork → renamed to `tui` `61429a6c10` 03-28). Slash commands include `/compact`, `/review`, `/init`, `/plan` and others. Plan mode is a collaboration mode.
- **Headless:** `codex exec` (alias `e`) streams JSONL and accepts `--output-schema`. It moved fully onto the app server on 2026-03-24 (`45f68843b8`).
- **App server:** `codex app-server` (split from `codex mcp` 2025-09-30, `d9dbf48828`) is the backend for the VS Code/JetBrains extensions, the desktop app and remote control. It also has a daemon mode.
- **SDKs:** TypeScript (`@openai/codex-sdk`, 2025-09-29) spawns the CLI and exchanges JSONL. Python (`openai-codex`) drives threads and turns.
- **Cloud:** `codex cloud` (`5b038135de` 2025-09-30) lists and creates Codex Cloud tasks, and `codex apply` pulls their diffs locally.
- **Other:** `exec-server` (remote executor, 2025-11-18), `responses-api-proxy`, realtime voice (`realtime-webrtc`), and a GitHub Action.

## 11. Models & providers

- **Wire API:** Responses only. Chat Completions support was deleted on 2026-02-03 (`d2394a2494`, "nuke chat/completions API"), and `WireApi` now has a single variant, `Responses`.
- **Providers:** built-ins are `openai` (ChatGPT login or API key), `amazon-bedrock` and `amazon-bedrock-runtime` (2026-04-20), `gcp`, plus OSS `ollama` and `lmstudio` (`--oss`, `9285350842` 2025-08-05). Custom `[model_providers.<id>]` entries can set `base_url`, auth, retries, headers and gateway OAuth. A provider declares **capabilities** such as `remote_compaction: V2|Unsupported` and WebSocket support.
- **Model catalog** (`models-manager/models.json`, refreshable from the server). Per-model fields include `context_window` (272k; 372k–500k for some), `max_context_window` 872k, `default_reasoning_level`, supported efforts **low/medium/high/xhigh/max/ultra**, `tool_mode` (`direct|code_mode|code_mode_only`), `multi_agent_version`, `use_responses_lite`, `prefer_websockets`, `truncation_policy`, `apply_patch_tool_type: freeform`, `supports_parallel_tool_calls`, `service_tiers`, `comp_hash` and the instructions template. Listed slugs at HEAD: `gpt-6-astra`, `gpt-6.1-sol`, `gpt-6.1-terra`, `gpt-6-sol`, `gpt-6-luna`, `gpt-5.6-{sol,terra,luna}`, `gpt-daybreak-{blue,red}-latest`, `gpt-5.5` and `codex-auto-review` (the Guardian model).
- Reasoning summaries and verbosity are passed through. Reasoning effort can be changed mid-session (`supports_reasoning_effort_updates`).

## 12. Evolution

| Date | Milestone | Evidence |
|---|---|---|
| 2025-04-16 | TS/Ink CLI launch: single `shell` tool, apply_patch via shell argv, `previous_response_id`, `parallel_tool_calls: false`, macOS Seatbelt | `59a180ddec` (`codex-cli/src/utils/agent/agent-loop.ts`) |
| 2025-04-24 | Rust implementation imported (`codex-rs/`), incl. apply-patch, execpolicy | `31d0d7a305` #629, `58f0e5ab74` #634 |
| 2025-05-02/05 | MCP server crate, then Rust MCP client | `21cd953dbd` #792, `2cf7aeeeb6` #822 |
| 2025-05-10 | AGENTS.md support in Rust | `2b122da087` #885 |
| 2025-05-22 | Rust becomes the default npm (`@native`) binary; Linux landlock+seccomp spawn overhaul | `63deb7c369`, `89ef4efdcf` |
| 2025-08-05 | `--oss` / Ollama gpt-oss | `9285350842` |
| 2025-08-08 | TypeScript code removed | `408c7ca142` #2048 |
| 2025-08-22 | apply_patch as Lark-grammar freeform tool | `236c4f76a6` #2576 |
| 2025-09-10 | Unified exec (PTY sessions) | `c09ed74a16` #3288 |
| 2025-09-12 | Context compaction (local summarization) | `ea225df22e` #3446 |
| 2025-09-30 | `codex app-server` split out; cloud tasks; TS SDK (09-29) | `d9dbf48828`, `5b038135de`, `adbc38a978` |
| 2025-10-05 | Parallel tool calls (RwLock gate) | `dc3c6bf62a` #4663 |
| 2025-10-30 | Windows sandbox alpha | `87cce88f48` |
| 2025-11-18 | Remote (server-side) compaction; exec-server | `838531d3e4`, `c1391b9f94` |
| 2025-12-01 | Skills (SKILL.md) | `a8d5ad37b8` |
| 2026-01-06/09 | Agent controller → collab tool (subagents) | `1dd1355df3`, `568b938c80` |
| 2026-01-12 | Responses over WebSocket, incremental append | `d75626ad99`, `e726a82c8a` |
| 2026-01-23 | Network sandbox proxy | `77222492f9` |
| 2026-02-02/04 | Vendored bubblewrap; bwrap Linux sandbox | `f956cc2a02`, `ae4de43ccc` |
| 2026-02-03 | Chat Completions API removed | `d2394a2494` |
| 2026-02-04/10 | Memories pipeline | `e9335374b9`, `6049ff02a0` |
| 2026-03-07 | Guardian approval reviewer MVP | `e84ee33cc0` |
| 2026-03-09/20 | Hooks engine; code mode → V8 isolate; `code_mode_only` (03-13) | `244b2d53f4`, `da616136cc`, `e4eedd6170`, `477a2dd345` |
| 2026-03-13→28 | TUI and exec rebuilt on in-process app-server; custom prompts removed | `9dba7337f2`, `45f68843b8`, `61429a6c10`, `48144a7fa4` |
| 2026-05-04 | Remote compaction v2 | `d927f61208` |
| 2026-06-03/22 | Extensions architecture (`ext/skills`); typed WorldState context | `2d385e166c`, `3b32d861c5` |
| 2026-07-10 | Internal-monorepo export ("Copyberry"); legacy exec-policy engine removed | `dc5ae37896`, `656a2d0905` |
| 2026-08-20 | Shell standardized on unified exec (`exec_command`/`write_stdin` only) | `bce5f2fcfc` |
| 2026-09-05 | `codex mcp-server` removed | `531f3836a1` |
| 2026-10-13 | Speculative background (async) remote compaction at 65% | `1a69ad3237` |
| 2026-10-27 | npm wrapper `execve`s native binary | `27ace641fe` |

Commit velocity rose from about 150–400 per month in 2025 to a peak of **1,617 in 2026-09**.

## 13. Distinctive design bets & WHY

- **The sandbox, not the prompt, is the primary safety boundary.** Codex ships its own per-OS sandbox stack (Seatbelt SBPL, vendored bwrap+seccomp, two Windows backends plus MXC, and an egress proxy with MITM) and defaults to `read-only` / `on-request`. *Why:* it allows autonomous runs (`never` plus workspace-write) without trusting the model's judgment. *Trade-off:* a large maintenance surface. Its share of the code shows in the 9 sandbox-related crates and constant platform fixes.
- **The model writes code to call tools ("code mode only").** Current catalog models see `exec`/`wait`, run JS in a V8 isolate, and call `tools.*` with TS-typed signatures. *Why:* fewer model round-trips, native composition and parallelism (`Promise.all`), result filtering before it hits context, and a tiny, stable tool list for caching. *Trade-off:* an embedded V8, harder approval attribution (nested call IDs), and `parallel_tool_calls` is disabled at the API level for these models.
- **Grammar-constrained, anchor-based patch format.** apply_patch uses context lines and `@@` anchors instead of line numbers, with fuzzy whitespace seeking, and is shipped as a Lark grammar for constrained decoding. *Why:* models quote code well and count lines badly, and the grammar makes malformed patches impossible. *Trade-off:* a custom format the model must be trained on, which OpenAI can do.
- **The model catalog is server-owned harness config.** Instructions, tool mode, truncation, context window, multi-agent version and compaction hash all come from `models.json` / `/models`. *Why:* model and harness are co-designed, and new model behavior ships without a client release. *Trade-off:* behavior depends on remote data, and third-party models fit less naturally.
- **Server-side encrypted compaction plus speculative background compaction.** A `ResponseItem::Compaction{encrypted_content}` replaces client-written summaries, and it is precomputed at 65% so the 90% rollover costs no latency. *Why:* a better summary from the provider, KV and cache friendliness, and no visible pause. *Trade-off:* opaque state that is only portable within OpenAI's backend. Local summarization remains a fallback.
- **One protocol for every surface.** The TUI, exec, IDE, desktop and SDK all speak the app-server JSON-RPC (thread/turn/item), and the TUI is architecturally barred from importing core (#17399). *Why:* a single behavior contract and remote/daemon operation. *Trade-off:* in-process indirection for the TUI and a large protocol surface (about 146 methods).
- **Byte-stable, append-only prompt for caching.** `store:false` with full history, WorldState *diffs*, deferred tools behind `tool_search`, incremental tools, WebSocket `previous_response_id` append, and `prompt_cache_key`. *Why:* at 272k+ token windows, cache hits dominate latency and cost.
- **Model-graded approvals (Guardian / `auto_review`).** A separate reviewer model with a written risk taxonomy replaces most human approval prompts, while managed `prompt-user` rules still force a human. *Why:* approval fatigue is the real UX bottleneck of sandboxed agents.

## 14. Teaching excerpts

**(a) Parallel vs. exclusive tool admission** — `codex-rs/core/src/tools/parallel.rs` (~L330)
```rust
let guard = if supports_parallel {
    Either::Left(lock.read()
        .instrument(trace_span!("tool_dispatch.parallel_lock")).await)
} else {
    Either::Right(lock.write()
        .instrument(trace_span!("tool_dispatch.exclusive_lock")).await)
};
```
A single `RwLock<()>` per turn: read-only and idempotent tools overlap, and mutators serialize.

**(b) Auto-compaction threshold** — `codex-rs/protocol/src/openai_models.rs:579`
```rust
pub fn auto_compact_token_limit(&self) -> Option<i64> {
    let context_limit = self.resolved_context_window()
        .map(|context_window| (context_window * 9) / 10);
    let config_limit = self.auto_compact_token_limit;
    if let Some(context_limit) = context_limit {
        return Some(config_limit.map_or(context_limit, |limit| std::cmp::min(limit, context_limit)));
    }
    config_limit
}
```

**(c) Tool call → in-flight future while streaming continues** — `codex-rs/core/src/stream_events_utils.rs:handle_output_item_done`
```rust
match ctx.step_context.tool_router.build_tool_call(item.clone()) {
    Ok(Some(call)) => {
        record_completed_response_item(ctx.sess.as_ref(), ctx.step_context.as_ref(), &item).await;
        let runtime = ctx.tool_runtime.clone();
        output.tool_future = Some(Box::pin(runtime.handle_tool_call(call, cancellation_token)));
        output.needs_follow_up = true;   // another sampling round is required
    }
    Ok(None) => { /* message/reasoning → TurnItem, maybe last_agent_message */ }
```
(Simplified; the real code also gates dispatch on steer admission.)

**(d) Seatbelt starts closed** — `codex-rs/sandboxing/src/seatbelt_base_policy.sbpl`
```scheme
; inspired by Chrome's sandbox policy
(deny default)
; child processes inherit the policy of their parent
(allow process-exec)
(allow process-fork)
(allow signal (target same-sandbox))
```

**(e) Code-mode tool contract** — `codex-rs/code-mode-protocol/src/description.rs`
```text
Run JavaScript code to orchestrate/compose tool calls
- Evaluates the provided JavaScript code in a fresh V8 isolate as an async module.
- All nested tools are available on the global `tools` object, for example `await tools.exec_command(...)`.
- Runs raw JavaScript -- no Node, no file system, no network access, no console.
- You may optionally start the tool input with a first-line pragma like
  `// @exec: {"yield_time_ms": 10000, "max_output_tokens": 1000}`.
```

## 15. Comparison hooks

| key | value |
|---|---|
| loop_style | streaming Responses API; tool calls dispatched as futures *during* the stream (`FuturesOrdered`); loop until no tool call and no pending input; mid-turn steering and mailbox preemption |
| edit_tool | `apply_patch`: custom anchor-based multi-file diff envelope, freeform tool with Lark grammar, fuzzy whitespace seek; also intercepted from shell heredocs |
| shell_model | unified exec: `exec_command` with yield/session-id plus `write_stdin`, optional PTY, fresh process per command with a sourced shell snapshot, 64 process cap, 10k-token output cap |
| sandbox | OS-native: macOS Seatbelt (deny-default SBPL); Linux bwrap+seccomp (Landlock legacy); Windows restricted-token/elevated-user/MXC; plus localhost HTTP/SOCKS egress proxy |
| approval_model | `untrusted / on-request / never / granular{…}` × reviewer `user / auto_review` (Guardian model); Starlark execpolicy `prefix_rule` allow/prompt/forbidden; escalate-on-denial retry |
| compaction_trigger | 90% of context window (min with config), hard cap 95%; speculative background at 65%; optional turn-end %; remote encrypted (`ResponseItem::Compaction`) or local summary; `/compact` manual |
| subagents | `spawn_agent` (v1/v2) as in-process threads; fork_turns all/none; max 6 threads, depth 1; `wait_agent`, `send_message`, `followup_task`, `interrupt_agent`, `list_agents`; mailbox and message board |
| mcp | client yes (rmcp, stdio and HTTP, OAuth, `tool_search` deferral, elicitations); server **removed** 2026-09 (replaced by app-server) |
| skills | yes: `SKILL.md` in `.agents/skills` (repo), `~/.codex/skills` (user), system and admin; catalog in context, lazy `skills.read` |
| hooks | yes: 11 Claude-Code-style events (PreToolUse … Stop, Interrupt); command hooks; Stop can block and continue |
| memory | rollout JSONL plus SQLite; 2-phase background memory extraction and consolidation sub-agent → `~/.codex/memories/MEMORY.md`; memories tools |
| surfaces | TUI (ratatui), `codex exec`, app-server JSON-RPC (IDE/desktop/remote), TS and Python SDKs, Codex Cloud, exec-server, realtime voice |
| providers | Responses-API-only; OpenAI (ChatGPT/API key), Bedrock, GCP, Ollama, LM Studio, custom `model_providers`; server-owned model catalog |
| language | Rust (about 2.4M LOC, 175 crates); originally TypeScript/Ink |
| notable_unique_feature | "code_mode_only": the model gets only a JS `exec` tool in a V8 isolate and calls every other tool as `await tools.x()`; also grammar-constrained apply_patch and server-encrypted speculative compaction |

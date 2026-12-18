# Hermes Agent (Nous Research): harness analysis

## Refresh 2026-12-15

The data was re-checked against `2c82b20007a0` (origin/main, 2026-12-15; 89,800 commits, 16,456 since the ref below; v1.0.0 "The Olympus Release" shipped 2026-12-08). Between 2026-12-01 and 2026-12-11 much of `tools/` moved into packages and the old modules became forwarding shims: `approval/` (detection, smart approval, gate), `terminal_backends/` (environments, Docker egress), `agent/subagents/` (delegation runtime, worktrees), `tools/mcp/`, `tools/deferral.py` (Tool Search), `tools/results.py` (result budgets and spill), `tools/builtin/files/` (`patch`, `read_file`, fuzzy matching), `agent/checkpoints/`. `hermes_state.py` is now a deprecation shim over a backend-neutral storage interface in `persistence/`. The body below is left as written; these statements in it are superseded:

- §1 and §2: 73,344 commits and 26,168 tracked files; now 89,800 commits and 31,850 tracked files. "SessionDB (`hermes_state.py`)" is now the storage interface in `persistence/` with a SQLite backend (WAL, FTS5).
- §3: "persist to SessionDB" now persists through the storage interface. The stop gates are five, not four: a finite turn's still-owed background completions were added. Truncation constants moved from `tools/budget_config.py` to `tools/results.py` (values unchanged: 100,000 chars per result, 200,000 per turn, 1,500-char preview).
- §4: `patch` lives in `tools/builtin/files/tool.py`, and the fuzzy chain in `tools/builtin/files/fuzzy.py` has 10 strategies (`whitespace_collapsed` added 2026-11-29), though the tool description still says 9. The `mode` parameter is gone: OpenAI-family models get an optional `patch` argument carrying a V4A diff. The stock CLI tool list has 22 tools (`manage_connections` joined) at 10,343 schema tokens (10,423 with the GPT patch dialect), up from 21 and 9,464.
- §4: a `device` terminal backend runs commands on the computer where the Desktop app is open, for tool calls marked `device="user"`.
- §6: the rule list is in `approval/detection/patterns.py` with 139 `DANGEROUS_PATTERNS` entries (the correction below says 138). Smart approval is `approval/smart.py`. New: turns Hermes starts by itself refuse merges, release edits, GitHub API writes and pushes to the default branch (`approval/detection/remote_vcs.py`).
- §7: `/reload-mcp` is now `/reload mcp`, and `/mcp` toggles servers and single tools. MCP code is in `tools/mcp/`. Skills: 43 bundled and 142 optional, not 44 and 141. `VALID_HOOKS` has 51 events, not 48 (`on_session_prompt`, `on_session_prompt_settled`, `on_tool_start`). Plugins: 37 bundled model providers (Gemini and Solstice became the official `google` catalog plugin) and 21 bundled messaging platforms (Feishu/Lark, Weixin, QQ Bot, DingTalk and WeCom became catalog plugins).
- §8: "3 concurrent children" and "max depth 2" were already wrong at the recorded ref; the defaults are 10 concurrent children and `max_spawn_depth` 1 (flat). Subagents now have no step cap by default (was 250), and a stopped child can be continued with `delegate_task(action="continue")`.
- §5 and §9: `prompt_caching.cache_ttl` now defaults to `auto` (1 h for chats a person types into, 5 min for machine-paced runs), not `5m`. A per-chat controller (`agent/prompt_cache_lifecycle/`, a port of Pi's keep-alive) re-sends the last request with a tiny output cap at 5/6 of the TTL while that is cheaper than a rewrite. An idle chat a person types into is compacted before its cache expires once its keep-alives are spent, if its context has reached half the compaction threshold. Compaction now saves every tool result it shortens or replaces byte for byte to disk, with a pointer the agent can read back.
- §10: "26 chat platforms" is now 21 bundled.

**Correction (2026-12-15).** The figures below were superseded when the data was re-checked against source at the recorded ref. The report body is left as written.

- Report says ~124 regex rules in `tools/approval_detection.py`; source at the recorded ref shows 138 entries in `DANGEROUS_PATTERNS`.
- Report says `VALID_HOOKS` defines ~40 plugin events; source at the recorded ref shows 48.
- Report says 40 provider plugin profiles in `plugins/model-providers/`; source at the recorded ref shows 39 provider directories (the 40th entry is a README).
- Report says `protect_first_n=3`; source at the recorded ref shows the three head messages are protected only until the first compaction, after which the protection decays to 0 (`_effective_protect_first_n`).
- Report says the tail is chosen with `protect_last_n=20` (floor 8); source at the recorded ref shows the lean tail is sized in tokens (10K floor, 25K cap, never above 20% of the window), and `protect_last_n` is honoured only up to an 8-message floor.

Source: [NousResearch/hermes-agent](https://github.com/NousResearch/hermes-agent) at `477d72105b` (2026-11-16). Paths are repo-relative. Read-only analysis.

---

## 1. Identity

- **Maker:** Nous Research. Teknium is the primary author (~34.9k of 73,344 commits as `Teknium` + `teknium1`). Others: kshitijk4poor 5.2k, Brooklyn Nicholson 5.6k, ethernet8023 3.3k. MIT license.
- **Language/runtime:** Python ≥3.11 core (uv-locked, own `pm/` env manager). TypeScript for the Ink TUI (`ui-tui/`), the Electron desktop app (`apps/desktop/`) and the web dashboard (`web/`).
- **Size:** 26,168 tracked files. **~1.13M lines of non-test Python** across 11,995 `.py` files, ~1.74M lines of Python tests, and ~1.2M lines of TS/TSX. Files are deliberately small: a ratcheted cap of 2,000 lines per file and CC ≤ 20 per function. As a result `agent/` has ~400 modules, `tools/` 329, and `hermes_state_*.py` ~80 siblings.
- **Lineage:** first commit 2025-07-22 (`21d80ca683`: `run_agent.py` + `model_tools.py` + `web_tools.py`, 865 LOC). It started as a tool-calling runner for producing **agentic trajectories for RL/SFT data**: batch runner, toolset "distributions", ShareGPT export. The 2026-01-31 commit "Add a claude code-like CLI" (`bc76a032ba`) marks the pivot. By Feb 2026 it was a personal assistant with a gateway, cron, memory and skills, partly "inspired by OpenClaw/ClawdBot integration analysis" (`69aa35a51c`) and by Codex (smart approvals).
- **Positioning:** a **general-purpose, always-on personal agent** with a "coding posture". It is not mainly a coding agent. README: "The self-improving AI agent … the only agent with a built-in learning loop." `AGENTS.md`: "one agent core across a CLI, a TUI, an Electron desktop app, a web dashboard, ACP editors and a messaging gateway (25+ platform plugins)." It releases on CalVer tags mapped to semver: v0.3.0 on 2026-03-17 through v0.23.2 RCs on 2026-11-16, 291 tags in all.

## 2. Architecture map

One Python core (`AIAgent`) runs behind many hosts:

| Host | Entry | Process shape |
|---|---|---|
| Classic CLI | `cli.py::HermesCLI` + `hermes_cli/cli_*_mixin.py` | prompt_toolkit REPL; agent runs in-process |
| TUI / Desktop / Dashboard | `ui-tui/` (Ink), `apps/desktop/` (Electron), `web/` → WebSocket "hermes-gateway-v1" → `tui_gateway/` | TS front ends; Python backend is the profile's gateway owner |
| Messaging gateway | `gateway/run.py` (5,144 lines) + `run_*.py` phases | Long-lived asyncio daemon (systemd/launchd). Caches one `AIAgent` per session and runs turns in worker threads/processes |
| Cron | `cron/scheduler.py`, `cron/jobs.py` | Tick loop in the gateway. Each job runs in a fresh session with `skip_memory=True` |
| ACP | `acp_adapter/server.py` | stdio JSON-RPC server for editors |
| API server / webhook | `gateway/platforms/api_server*.py`, `webhook*.py` | OpenAI-compatible HTTP; untrusted webhooks |
| Batch / RL | `batch_runner.py`, `trajectory_compressor.py`, `evals/` | multiprocessing over JSONL |

One process serves **many profiles** (isolated `HERMES_HOME`s) via contextvar scoping (`agent/secret_scope.py`).

**Box diagram edges:**
- Surfaces (CLI, TUI, Desktop, Web, ACP, API, gateway adapters) → `AIAgent` (`run_agent.py`)
- Gateway runner → platform adapter plugins (`plugins/platforms/*`), SessionStore, agent cache, cron scheduler, kanban dispatcher, approval routing
- `AIAgent` → `agent/agent_init.py` (construction), `agent/conversation_loop.py` + `agent/turn_*.py` (turn loop)
- Turn loop → system prompt builder (`agent/system_prompt.py`, `prompt_builder.py`), provider transports (`agent/transports/*`), tool executor (`agent/tool_executor.py`), context compressor, SessionDB, plugin hooks
- Prompt builder → SOUL.md, project context files, MemoryStore, skills index, memory-provider plugin
- Transports → provider profiles (`plugins/model-providers/*`, 40), credential pool, fallback chain
- Tool executor → inline agent tools (todo, memory) → `model_tools.handle_function_call` → `tools/registry.py` → tools
- Tools → terminal backends (`tools/environments/*`), browser (CDP), MCP client, `delegate_task` (child `AIAgent`), `execute_code` (kernel calling back into the registry), approval system
- Auxiliary client (`agent/auxiliary_client.py`) → side LLM for compression, titles, vision, smart approval, curator, background review
- SessionDB (`hermes_state.py`, SQLite + FTS5) ← all surfaces and `session_search`
- Plugin system (`hermes_cli/plugins*.py`, `plugin-catalog/`) → hooks, tools, providers, platforms, memory, context engines

## 3. The agent loop

Entry point: `agent/conversation_loop.py::run_conversation` → `_run_conversation_turn`. The loop is synchronous. Each phase is its own `agent/turn_*.py` module, called via `_run_phase(fn, agent, state)`. That helper reads `fn`'s signature to decide which `_LoopState` fields to pass in, then copies the verdict's fields back.

1. **Setup:** `build_turn_context` (`turn_context.py`) refreshes `.env` credentials and restores the **byte-stable system prompt** from the session row, building it only once (`_restore_or_build_system_prompt`). It appends the user message, ticks the memory-nudge counter, and may run preflight compression.
2. **Short-circuits:** a `pre_llm_call` plugin veto ends the turn. `api_mode == "codex_app_server"` hands the whole turn to a Codex subprocess. A scripted `prelude` can replay tool calls before the first model call.
3. **Loop condition:** `(api_call_count < max_iterations and iteration_budget.remaining > 0) or _budget_grace_call`. `agent.max_turns` defaults to **unlimited** ("caps caused silent mid-task truncation"). `IterationBudget` defaults to 500 for the parent and 50 for a subagent. `execute_code` iterations are refunded. There is one grace call after the budget is spent.
4. **Per iteration:** `begin_iteration` → `prepare_iteration` → `assemble_api_request` (cache markers, tool-search deferral, canonicalized tool args) → `run_preflight_gate` (token-pressure check, may compress first).
5. **Model call** (`_run_api_retry_loop`): `build_api_request` → `perform_api_call` → `check_api_response`, with `api_max_retries` defaulting to **3**. `agent/error_classifier.py` maps each failure to retry, compress-and-retry (overflow/413), rotate credential, or fall back to the next provider. A plugin can override the classification. After that comes an auto-recover wait ladder (`turn_recovery_autorecover.py`). Messages are kept in **OpenAI chat format** internally, and transports translate to Anthropic, Bedrock, Codex Responses or Gemini. **Streaming is preferred "for liveness even without display consumers"** (`turn_api_call.py::_should_stream`).
6. **Intake:** `normalize_model_response` handles `length` truncation (continuation plus overlap de-dup), empty responses, and invalid tool names (an error naming the valid tools goes back to the model).
7. **Tool-call parsing:** the main loop uses **native** API `tool_calls`. Hermes-format XML (`<tool_call>{json}</tool_call>`) is used only for (a) **trajectory export** for training (`agent/agent_runtime_helpers.py::_TRAJECTORY_SYSTEM_PROMPT`, ShareGPT with `<think>`), and (b) the **ACP client bridge** (`agent/acp_openai_bridge.py`), which parses tool calls out of text when Hermes uses another ACP agent as its "model".
8. **Tool round:** `turn_tool_round.py::run_tool_round` → `AIAgent._execute_tool_calls` (`run_agent.py:1322`). `agent/tool_dispatch_helpers.py::_plan_tool_batch_segments` splits the batch into ordered parallel and sequential segments:
   - Read-only tools (`read_file, search_files, web_search, web_extract, session_search, skill_view, vision_analyze`…) and MCP tools that opt in may run in parallel.
   - `read_file`/`search_files` reserve paths as readers and `write_file`/`patch` as writers. **A writer that overlaps any reserved path closes the run.**
   - `clarify`, unparseable args and unknown tools act as barriers.
   - The thread pool has `_MAX_TOOL_WORKERS = 8`, and results keep emission order.
   - `todo` and `memory` are intercepted by the `INLINE_TOOL_EXECUTORS` table.
   - Results go through size budgets and spill to disk when large. Subdirectory `AGENTS.md` hints are appended to tool results.
9. **Text answer → stop gates** (`turn_stop_gates.py`): four gates can hold back the answer, add a nudge and continue. They are: late LSP diagnostics on edits; **verify-on-stop** (`agent/verification_stop.py`), which nudges when the model "tries to finish right after editing code without fresh evidence"; the `pre_verify` hook, which accepts a Claude-Code-style `{"decision":"block"}`; and a kanban worker guard.
10. **Finalize** (`turn_finalizer.py`): persist to SessionDB and maybe fork the background review agent (§9). It returns `{final_response, messages, …}`. A failed turn gets a synthetic closing assistant row so roles keep alternating.
11. **Interruption:** `interrupt_control.py::interrupt()` sets a flag checked between phases, and an in-flight stream raises `InterruptedError`. **`/steer`** inserts a standalone user row after a tool result, the only mid-turn user message allowed. A gateway message that arrives while busy is queued; `/stop` interrupts.

## 4. Tools

**Registration** (`tools/registry.py`): each `tools/*.py` calls `registry.register(name, toolset, schema=<OpenAI function schema>, handler, check_fn, requires_env, max_result_size_chars, dynamic_schema_overrides)` at import, and modules are auto-discovered. Handlers return JSON strings, or a `_multimodal` envelope for images. `check_fn` (availability, TTL-cached per profile) gates each tool, and a tool is exposed only if a toolset in `toolsets.py` names it.

**Core tools** (`_HERMES_CORE_TOOLS`): `web_search, web_extract, terminal, process_manage, read_file, write_file, patch, search_files, vision_analyze, image_generate, skills_list, skill_view, skill_manage, browser_exec/cdp/dialog/vault, text_to_speech, todo_list, memory, session_search, clarify, execute_code, delegate_task, cronjob_manage, kanban_* (12), computer_use, manage_connections`. Bundles vary by platform: webhooks get only `web_search, web_extract, vision_analyze, clarify`, and the coding bundle drops TTS, image generation, cron and computer use. **Progressive disclosure** (`tools/tool_search.py`, 2026-05-23) replaces MCP/plugin tools with `tool_search / tool_describe / tool_call`. The stock CLI surface snapshot (`tests/fixtures/prompt_surface/surfaces.json`) shows **21 tools ≈ 9.5k schema tokens** and a ~2.5k-token system prompt.

**File editing:** `patch` (`tools/file_tools.py::patch_tool`):
- `mode="replace"` (`old_string`/`new_string`/`replace_all`) runs through `tools/fuzzy_match.py`, a **9-strategy chain** from `exact` to `context_aware`. The similarity strategies are disallowed under `replace_all`. It returns a unified diff.
- `mode="patch"` applies **V4A** multi-file patches. It is **added to the schema only for OpenAI-family models** (`_patch_schema_overrides`).
- Post-edit syntax checks plus **LSP diagnostics** (`agent/lsp/`, since 2026-05-12). A shadow-git checkpoint before mutations enables `/rollback` (`tools/checkpoint_manager.py`).

**Shell:** `terminal` dispatches through a backend table (`tools/terminal_tool_backends.py`): **local** (persistent shell), **docker**, **ssh**, **modal**, **daytona**, **vercel_sandbox**. Singularity became a catalog plugin. Background processes support notify-on-complete and heartbeats (`tools/process_registry*.py`, parent-first SIGTERM teardown). All child processes get their env from one builder (`environments/local.py::build_subprocess_env`). **`execute_code`** ("Programmatic Tool Calling") runs model-written Python in a persistent kernel that calls Hermes tools over RPC; "only the script's stdout returns to the LLM."

**Truncation:** terminal output 50,000 bytes; reads 2,000 lines × 2,000 chars; per-result 100,000 chars (MCP 50,000); **per-turn 200,000 chars**. Overflow spills to a file with a 1,500-char preview (`tools/budget_config.py`, `tool_result_storage.py`).

## 5. Context engineering

**System prompt** (`agent/system_prompt.py::build_system_prompt_parts`). There are three cache tiers, rendered once per session and persisted:
1. **Stable:** SOUL.md (or `DEFAULT_AGENT_IDENTITY`: "You are Hermes Agent, built by Nous Research. Be direct…"); help guidance; task-completion and parallel-tool-call guidance; tool guidance; steer note; **model-gated** blocks (tool-use enforcement for listed model families, Gemini ops guidance, execution guidance for DeepSeek/Kimi/Qwen); provider identity fixes; pinned skills; the coding-posture brief.
2. **Context:** caller `system_message`, project context files, a git workspace snapshot (pinned per session and cwd), environment probe, bot-mode protocol, platform hint.
3. **Volatile:** skills index, MEMORY.md, USER.md, external memory block, plugin sections, profile line, timestamp, runtime-environment block.

The ordering maximizes longest-prefix cache reuse even across profiles and worktrees.

**Context files:** the first non-empty type wins, in this order: `.hermes.md`/`HERMES.md` (walks up to the git root), then `AGENTS.md` (directory chain), then `CLAUDE.md` (cwd), then `.cursorrules` + `.cursor/rules/*.mdc` (`prompt_builder.py::_CONTEXT_FILE_CANDIDATES`). The cap is 20,000 chars, or 6% of the window clamped to [20K, 500K], truncated 70% head / 20% tail. Files are **injection-scanned** and blocked on a hit. Subdirectory `AGENTS.md` files arrive later inside tool results (cap 32,000).

**Compaction** (`agent/context_compressor.py`, 5,548 lines plus siblings):
- Gateway hygiene runs at **85%**. The agent compressor runs at **`threshold: 0.50`**, floored to **0.75 for windows <512K**, with per-model overrides and an optional absolute token cap.
- Steps: (1) prune old tool results with no LLM call; (2) choose boundaries with `protect_first_n=3`, `protect_last_n=20` (floor 8) and the newest 3 images kept; (3) write a structured summary with the **auxiliary** model.
- The default `tail_mode: lean` keeps a tail of 2.5% of the window (10K floor, 25K cap). The summary has sections: verbatim user messages, session log, mechanically extracted anchor index, context recovery (session_search pointers), historical task snapshot, unverified hypotheses, pruned skills.
- On failure: `max_attempts` 3, a 600s cooldown, a fallback model chain, and finally a deterministic ≤8,000-char summary. Manual `/compress [here N|focus|--preview|--aggressive]`.
- Compression is "the ONE sanctioned cache break". It is the only time the prompt and memory are rebuilt.

**Prompt caching** (`agent/prompt_caching.py`): Anthropic gets **4 breakpoints**: the static system prefix, the end of the system prompt, and the last 2 messages. The TTL is 5m or 1h. `AGENTS.md`: "**Per-conversation prompt caching is sacred**." Prompt-changing slash commands wait for the next session unless given `--now`. `tests/ci/test_prompt_surface.py` fails on any unsnapshotted change to the prompt or `tools[]`, and the snapshot needs core-team approval.

## 6. Safety & permissions

- **Modes:** `approvals.mode` is `manual | smart | off`, and **`smart` is the default** (`hermes_cli/config_defaults.py`). `cron_mode`, `single_query_mode` and `unattended_mode` all default to `deny`. The prompt timeout is 300s.
- **Detection** (`tools/approval_detection.py`, ~124 regex rules, plus 30 `approval_*.py` parsers for quoting, heredocs, wrappers and fetch-and-exec):
  - `HARDLINE_PATTERNS` (`rm -rf /`, `~`, system dirs, `mkfs`, `dd of=/dev/sd*`, fork bomb) **block even under `--yolo`/`off`**.
  - `DANGEROUS_PATTERNS` prompt, e.g. `rm build/ -rf` (a "Port of openai/codex#33464"). `hermes config set` on approval keys also counts as dangerous.
- **Smart approval** (`tools/approval_smart.py`, `57be18c026` 2026-03-16, "inspired by OpenAI Codex"): an aux-LLM guardian returns APPROVE/DENY/ESCALATE. Shell comments are stripped first (to defeat `rm -rf / # APPROVE`) and the command is wrapped in `<command>` delimiters as untrusted input. Three consecutive denials escalate to a hard stop.
- **YOLO hardening:** `HERMES_YOLO_MODE` is **frozen at import** so a skill can't flip it, and user `approvals.deny` globs still apply.
- **Surfaces:** CLI prompt, chat buttons, `/approve`/`/deny`, MCP elicitation, `approvers` lists for group chats.
- **Other layers:** context-file and skill injection scanning (`threat_patterns.py`, `skills_guard.py`), per-profile MCP trust, ~20 `agent/redact_*.py` secret redactors, browser URL policy.
- **Sandboxing** comes from the terminal backend choice (docker with egress control, modal, daytona, vercel, ssh). There is no OS sandbox for local runs. Subagents can opt into a git worktree (`tools/subagent_worktree.py`, "Inspired by Muse Code").

## 7. Extensibility

- **MCP client** (`tools/mcp_tool*.py`, since 2026-03-02 `3c252ae44b`): stdio and HTTP, OAuth and device flow, sampling, elicitation, per-profile trust, deferred behind tool_search. `/reload-mcp` asks first because it breaks the cache. Hermes also ships an **MCP server** (`hermes mcp-serve`).
- **Skills:** `SKILL.md` with YAML frontmatter (`name`, `description` ≤60 chars, `platforms`, `metadata.hermes.*`) plus `scripts/`, `references/` and `templates/`. They are agentskills.io-compatible. 44 bundled, 141 optional, and a **Skills Hub** (GitHub, ClawHub, skills.sh). Loading is progressive: the index is in the prompt, `skill_view` loads the body, and skill slash commands inject as user messages.
  - **Self-authored skills:** `skill_manage` (since 2026-02-19 `4d5f29c74c`) lets the agent create and patch skills.
  - **Curator** (`agent/curator.py`, 2026-04-26) archives stale skills and never deletes them.
- **Plugins:** `~/.hermes/plugins/<name>/plugin.yaml` + `ctx.register_*`. Kinds: tools, model providers (40), messaging platforms (26), memory providers, context engines, image/video gen, delegation backends, cron providers. Third-party plugins live in `plugin-catalog/`. The rule is "Plugins never touch core", enforced by `scripts/boundary_lint.py`.
- **Hooks:** `VALID_HOOKS` in `hermes_cli/plugins.py` defines ~40 events, including `pre_tool_call` (veto, fail-closed on timeout), `post_tool_call`, `transform_tool_result`, `pre/post_llm_call`, `pre/post_api_request`, `transform_api_error_classification`, `pre_verify`, `subagent_start/stop`, `pre_gateway_dispatch` and approval observers. **Shell hooks** (`agent/shell_hooks.py`) use a **Claude-Code-compatible wire**: stdin JSON `{hook_event_name, tool_name, tool_input, …}`, exit code 2 blocks, and consent is asked on first use.
- **Slash commands:** one registry shared across CLI, gateway, TUI and ACP (`/compress, /steer, /stop, /model, /yolo, /rollback, /cron, /review, /goal…`). Every skill is also a command, and CI enforces docs for new commands.

## 8. Multi-agent

- **`delegate_task`** (`tools/delegate_tool.py` + 15 siblings, since 2026-02-20 `90e5211128`) spawns **in-process child `AIAgent`s on daemon threads**. Each child has a fresh conversation, its own `task_id` (terminal session and file cache) and the parent's toolsets minus blocked tools. "The parent only ever sees the delegation call and the summary result."
  - Shapes and limits: single or batch, 3 concurrent children, roles `leaf` (no delegate/clarify/memory/cron) or `orchestrator` (max depth 2).
  - `background=true` returns an id and delivers the result through a completion queue; `heartbeat=N` streams progress. `output_schema` validation gets one retry.
  - Children can hand processes off to the parent and can route to another model, provider or profile via a pluggable delegation backend.
  - Background subagents **survive turn interrupts** on purpose; only `/stop` ends them.
- **Background review fork:** shares the parent's cached prompt prefix and decides on memory and skill writes (§9).
- **Kanban** (`tools/kanban_tools.py`, 2026-04-30): a durable multi-profile board with a dispatcher that spawns worker agents. This is the restart-safe multi-agent path.
- **Mixture-of-Agents:** a tool since 2025-08-09, and presets exposed as virtual models since 2026-06-25.
- **Foreign agents as backends:** the Codex app-server runtime, ACP clients (Copilot and others), and A2A/hosted rooms in the gateway.

## 9. Memory & persistence

- **Sessions:** SQLite `~/.hermes/state.db` in WAL mode (`hermes_state.py` + ~80 siblings), with session lineage across compression and branches. **FTS5** uses both unicode61 and trigram indexes. `session_search` has discover, scroll, read and browse modes and **no LLM calls** today; earlier versions summarized with an LLM. Cron sessions rank lower to avoid "recall blindness".
- **Built-in memory** (`tools/memory_tool.py`, 2026-02-19 `440c244cac`): **`MEMORY.md`** (2,200 chars) and **`USER.md`** (1,375 chars), `§`-delimited under `~/.hermes/memories/`. They are injected as a **frozen snapshot at session start**, so writes during a session go to disk only and the cache stays valid.
- **External providers:** one at a time via the `MemoryProvider` ABC. Honcho ("dialectic user modeling") arrived 2026-02-25 and moved to the catalog on 2026-10-01. Mem0, supermemory, hindsight and others are also in the catalog.
- **Self-improvement loop:**
  1. Every `memory.nudge_interval = 10` user turns (`_tick_memory_nudge`), or after `skills.creation_nudge_interval = 10` tool iterations with no `skill_manage` call (`review_signals.py::skill_review_due`), a nudge fires.
  2. The nudge makes `finalize_turn` fork a **background review agent** on a daemon thread. It replays the conversation and asks "should any skill/memory be saved or updated?", then writes directly to the memory and skill stores.
  3. The curator maintains skills over the following days.
- **Trajectories:** ShareGPT JSONL with `<think>`/`<tool_call>`, redacted (`agent/trajectory.py`).

## 10. Surfaces

- **CLI** (since 2026-01-31) and **Ink TUI** (`hermes --tui`, 2026-04-02 `2ea5345a7b`). The TUI "fully replaces the classic prompt_toolkit CLI".
- **Electron desktop** (2026-05-31 `51c68d4ab1`) with Bot Mode, panes and projects.
- **Web dashboard** (2026-04-12).
- **Messaging gateway:** 26 platform plugins: `a2a, bluebubbles (iMessage), buzz, dingtalk, discord, email, feishu, google_chat, irc, line, matrix, mattermost, ntfy, photon, qqbot, raft, signal, simplex, slack, sms, teams, telegram, wecom, weixin, whatsapp, whatsapp_cloud`. Core adds the OpenAI-compatible `api_server` and `webhook`. Features include DM pairing, voice STT/TTS, streaming edits, approval buttons, and `/stop`/`/queue` while busy.
- **ACP** for editors (`acp_adapter/`, 2026-03-14).
- **Cron** (2026-02-02, "similar to OpenAI's Pulse but the AI can also schedule jobs"): durations, "every monday 9am" phrases, cron expressions and ISO one-shots. Options include pre-run scripts, `context_from` chaining, `workdir`, timezone, multi-platform delivery, and a 600s idle watchdog.
- **Batch/eval:** `batch_runner.py` and ~80 `evals/` harnesses. Atropos RL environments were added 2026-02-07 and removed 2026-05-15.

## 11. Models & providers

- **Providers:** the `ProviderProfile` ABC (`providers/`, 2026-05-05 "33 providers") with **40 plugin profiles** in `plugins/model-providers/`: nous, openrouter, anthropic, openai-codex, gemini, vertex, bedrock, azure-foundry, xai, deepseek, kimi-coding, qwen-oauth, zai, minimax, ollama-cloud, lmstudio, custom, and others.
- **`api_mode`s:** `chat_completions` (the default), `anthropic_messages` (native since 2026-03-12, with Claude Code credential auto-discovery), `codex_responses`, `codex_app_server`, `bedrock_converse`, and Gemini native.
- **Resilience:** `fallback_providers` chains and **credential pools** with rotation and cooldowns.
- **Routing:** per-task **auxiliary routing** (`auxiliary.<task>` pins provider/model/effort for compression, vision, approval, curator, review and titles), a separate delegation model, and MoA virtual models. `/model` changes are deferred because they would break the cache.

## 12. Evolution

| Date | Milestone | Evidence |
|---|---|---|
| 2025-07-22 | Initial `AIAgent` loop + web tools (865 LOC) | `21d80ca683` |
| 2025-07-26 | Terminal tool (Hecate/Morph VMs), PR #1 | `1dacd941f6` |
| 2025-08-09 | Vision, image gen, Mixture-of-Agents | `3078053795` |
| 2025-08-31 | Trajectory saving (RL data) | `587d1cf720` |
| 2025-09-10 | Toolsets | `17608c1142` |
| 2025-10-06 | `batch_runner.py` with toolset distributions | `0e2e69a71d` |
| 2026-01-30 | Skills tools | `f172f7d4aa` |
| 2026-01-31 | "claude code-like CLI" (pivot to product) | `bc76a032ba` |
| 2026-02-01 | Context compression | `9b4d9452ba` |
| 2026-02-02 | Messaging gateway + cron + `hermes_cli` | `619c72e566`, `a3ba41fce2` |
| 2026-02-15 | OpenClaw-inspired platform features (pairing, STT, hooks) | `69aa35a51c` |
| 2026-02-19 | Memory + SQLite sessions + session_search; `skill_manage`; `execute_code` | `440c244cac`, `4d5f29c74c`, `783acd712d` |
| 2026-02-20/21 | Subagents; terminal backends; prompt caching | `90e5211128`, `9123cfb5dd` |
| 2026-03-02 | MCP client | `3c252ae44b` |
| 2026-03-16/17 | Smart approvals; first release v0.3.0 | `57be18c026`, `37862f74fa` |
| 2026-04-02 | Memory-provider ABC; Ink TUI | `924bc67eee`, `2ea5345a7b` |
| 2026-04-20 → 05-16 | Shell hooks, curator, kanban, provider plugins, `run_agent.py` split | `3988c3c245`, `bc79e227e6`, `c868425467`, `9022804d78`, `0530252384` |
| 2026-05-23/31 | tool_search deferral; Electron desktop | `369075dc95`, `51c68d4ab1` |
| 2026-06-19 | Platforms moved to plugins | `5600105478` |
| 2026-07-22 → 10-01 | Plugin catalog; Honcho/Singularity/Home Assistant leave core | `a22d2918d6`, `7e53b3ef82` |
| 2026-09-02 | Loop split into `turn_*.py` phases | `0dc36e0934` |

**Velocity:** under 35 commits/month through Jan 2026, then 480 in Feb, ~4k/month in Apr–Jun, 7.3k in Aug, a **peak of 20.7k in Sep 2026**, and 11–13k/month since. Development is heavily AI-assisted: co-author trailers include Claude Fable 5 (594), Opus 5.5 (542), Opus 4.7 (452) and Cursor (599).

## 13. Distinctive design bets & WHY

- **Prompt-cache byte-stability is the governing invariant.** Evidence: a frozen, persisted prompt; memory as a frozen snapshot; skills and steer delivered as user/tool messages; deferred `/model` and toolset changes; a CI prompt-surface snapshot. *Why:* an always-on chat agent pays per token every turn, so cache hits *are* the cost model. *Trade-off:* memories saved mid-session stay invisible until the next session, and UX changes have to be deferred.
- **A closed learning loop inside the harness.** Evidence: nudges → forked background reviewer → `memory`/`skill_manage` writes → curator, plus session_search. *Why:* the product bet is an agent that "grows with you". *Trade-off:* aux-LLM spend and skill sprawl, which the curator mitigates by archiving.
- **A narrow core with capability at the edges.** Evidence: the "footprint ladder"; providers, platforms and memory as plugins; catalog evictions; `tool_search`. *Why:* "Every model tool is sent on every API call." *Trade-off:* heavy boundary and migration machinery.
- **Model-agnostic, with per-model patches.** Evidence: OpenAI-format messages internally, 6 transports, model-gated guidance blocks, V4A only for GPT-family models, a 9-strategy fuzzy matcher. *Why:* Nous serves open models (Hermes, Kimi, DeepSeek, Qwen) that are sloppier at strict tool use. *Trade-off:* a sprawling set of special cases.
- **Parallel tools gated by path overlap.** Evidence: reader/writer reservations in `_plan_tool_batch_segments`. *Why:* safe parallel reads without depending on model discipline. *Trade-off:* unknown tools serialize.
- **An LLM approval guardian by default, backed by hard floors.** Evidence: `mode: smart` as the default, hardline patterns that apply under YOLO, an import-frozen YOLO flag. *Why:* users approve from a phone, and injection from chat and web content is in scope. *Trade-off:* a guardian call per risky command.
- **The harness doubles as an RL data engine.** Evidence: Hermes-XML trajectory export, `batch_runner.py`, `evals/`. *Why:* Nous trains Hermes models on agent traces.

## 14. Teaching excerpts

**(a) Turn loop driver**: `agent/conversation_loop.py::_run_conversation_turn`
```python
while _prelude_action != "break" and (
    (s.api_call_count < agent.max_iterations and agent.iteration_budget.remaining > 0) or agent._budget_grace_call
):
    if _run_phase(begin_iteration, agent, s).action == "break":
        break
    _run_phase(prepare_iteration, agent, s)
    _run_phase(assemble_api_request, agent, s)
    _pg = _run_phase(run_preflight_gate, agent, s)
    ...
    early_result = _run_api_retry_loop(agent, s)
    ...
    _ri = _run_phase(normalize_model_response, agent, s)
    _v = _run_phase(
        run_tool_round if s.assistant_message.tool_calls else finish_text_response, agent, s
    )
```

**(b) Path-aware parallel planning**: `agent/tool_dispatch_helpers.py::_plan_tool_batch_segments`
```python
for tool_call in tool_calls:
    admission = _batch_admission(tool_call, execution_cwd)
    if admission is None:            # barrier: clarify, unparseable args, unknown tool
        _close_parallel()
        _extend_sequential([tool_call])
        continue
    _name, scoped_paths, is_writer = admission
    if any(
        (is_writer or existing_is_writer) and _paths_overlap(scoped_path, existing)
        for scoped_path in scoped_paths
        for existing, existing_is_writer in reserved_paths
    ):
        _close_parallel()
    reserved_paths.extend((p, is_writer) for p in scoped_paths)
    current.append(tool_call)
```

**(c) Cache-tiered prompt**: `agent/system_prompt.py::build_system_prompt`
```python
def build_system_prompt(agent, system_message=None) -> str:
    """Assemble the full prompt; cached on ``agent._cached_system_prompt`` and
    only rebuilt after compression.  Tiers are ordered stable -> context ->
    volatile so implicit longest-prefix caches keep the unchanged scaffold."""
    parts = build_system_prompt_parts(agent, system_message=system_message)
    agent._cached_system_prompt_static = parts["stable"]
    ...
    return "\n\n".join(p for p in (parts["stable"], parts["context"], parts["volatile"]) if p)
```

**(d) Fuzzy edit chain**: `tools/fuzzy_match.py`
```python
STRATEGIES = [
    ("exact", _strategy_exact),
    ("line_trimmed", _strategy_line_trimmed),
    ("whitespace_normalized", _strategy_whitespace_normalized),
    ("indentation_flexible", _strategy_indentation_flexible),
    ("escape_normalized", _strategy_escape_normalized),
    ("trimmed_boundary", _strategy_trimmed_boundary),
    ("unicode_normalized", _strategy_unicode_normalized),
    ("block_anchor", _strategy_block_anchor),
    ("context_aware", _strategy_context_aware)]
SIMILARITY_STRATEGIES = frozenset({"block_anchor", "context_aware"})  # never under replace_all
```

**(e) Self-improvement trigger**: `agent/turn_context.py::_tick_memory_nudge`
```python
def _tick_memory_nudge(agent) -> bool:
    if (agent._memory_nudge_interval > 0
            and "memory" in agent.valid_tool_names
            and agent._memory_store):
        agent._turns_since_memory += 1
        if agent._turns_since_memory >= agent._memory_nudge_interval:
            agent._turns_since_memory = 0
            return True
    return False
```

## 15. Comparison hooks

| key | value |
|---|---|
| loop_style | Sync Python while-loop over native tool_calls; phases in `agent/turn_*.py`; unlimited turns by default (budget 500 parent / 50 child); retry ×3 → fallback chain → auto-recover |
| edit_tool | `patch`: 9-strategy fuzzy replace → diff, plus V4A multi-file mode for OpenAI-family only; `write_file`; LSP diagnostics; shadow-git `/rollback` |
| shell_model | `terminal` over backend table (local persistent, docker, ssh, modal, daytona, vercel_sandbox); background processes; `execute_code` kernel with tool RPC |
| sandbox | Backend-level containers/VMs; none for local; opt-in git worktree for subagents |
| approval_model | manual/smart/off, **default smart** (aux-LLM guardian); regex dangerous → prompt; hardline + deny globs survive YOLO; cron/-q/unattended deny |
| compaction_trigger | 50% of window (75% floor if <512K), gateway at 85%; prune tool output → aux-LLM structured summary; lean tail 2.5% (10K–25K) |
| subagents | `delegate_task`: in-process threaded child AIAgents, leaf/orchestrator, depth 2, 3 concurrent, sync or background; plus kanban workers, MoA |
| mcp | Full client (stdio/HTTP, OAuth, sampling, elicitation) deferred via tool_search; also an MCP server |
| skills | SKILL.md (agentskills.io), 44 + 141 optional + hub; **agent-authored via `skill_manage`**; curator archives |
| hooks | ~40 plugin events (pre_tool_call veto, transforms, pre_verify…); Claude-Code-compatible shell hooks (exit 2 blocks) |
| memory | MEMORY.md 2,200 + USER.md 1,375 chars, frozen per session; 1 pluggable provider (honcho, mem0…); SQLite+FTS5 session_search; background review every 10 turns/iters |
| surfaces | CLI, Ink TUI, Electron, web dashboard, ACP, OpenAI-compatible API, webhook, cron, 26 chat platforms |
| providers | 40 provider plugins; transports chat_completions / anthropic_messages / codex_responses / codex_app_server / bedrock / gemini; fallback chains, credential pools, per-task aux routing |
| language | Python 3.11+ (~1.13M LOC non-test) + TypeScript UIs |
| notable_unique_feature | Built-in closed learning loop (self-written skills + memory nudges + forked reviewer + curator) in an always-on multi-platform gateway; CI-enforced prompt-cache byte-stability; RL trajectory export in Hermes `<tool_call>` format |

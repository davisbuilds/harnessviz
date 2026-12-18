# Prime Agent (Prime Intellect) — harness analysis

## Refresh 2026-12-15

The data now records `d46a3d41a3d4` (2026-12-15, 5,593 commits, releases 0.10.4 to 0.10.8): 272 commits after `ad1613303`. The report body below is left as written at `ad1613303`. These figures and statements in it are superseded:

- §1, §2: 16 bundled skills, not 13 (new: `artifact`, which publishes to private Hugging Face Spaces; `attach-video`; the opt-in Markdown `rlm-review-evidence`). Crate sizes are now about pa-daemon 225k, pa-tui 167k, pa-core 165k, pa-cli 87k, pa-ai 43k lines. `pa-cli` adds `--mode a2a`, an Agent2Agent 1.0 JSON-RPC server on 127.0.0.1:7800 behind a bearer token (`47e351443`).
- §3 step 2: the system prompt is rebuilt when the session switches model (`c3ec7e480`), and an optional `subagent-effort` segment can follow the session role (`3a887bcc7`). The session-role segment now carries the agent-inbox note and the cell auto-background rule.
- §3 step 11, §4, §15 `shell_model`: `await bash()` waits up to 30 s, not 1 s, tightening to 10, 4, 2 and 1 s as concurrent jobs and subagents rise to 16 or more (`683254fae`). Notices are no longer `[<kind>...]` bracket headers: completions arrive as closed `<harness_notice ...>` tags, and machine notices and agent messages collect in a durable per-session agent inbox (`e7fd2039a`, on by default), read with `rlm.inbox.read()`.
- §4: `edit.run` now refuses a file the REPL session has not read or that changed on disk since (`3b8f40e6c`). New REPL calls: `rlm.spawn_many`, `rlm.collect(wait_any=True)`, `rlm.spawn(kind="decision")`, `rlm.board`, `attach_video`, `artifact.*`. `python_repl` gains a `stop_cell` field, and a cell that outlives its wait budget auto-backgrounds.
- §6 "Auto-refine gating", §13 bet 4: in daemon sessions the separate review call is gone (`c83ae783a`); a spawned refine child, running a full agent turn with the normal tools (`503f0bf14`), proposes the edits and the parent applies them. Only print mode still runs the review call first.
- §8: agent messages are no longer delivered steer-only as their own rows; in daemon sessions they land in the recipient's inbox first.
- §11, §15 `providers`: the `google` default is now `gemini-4-neon`, and `model_prompts.toml` has a second rule (`gemini-4-neon*` → `neon-async-v2.md`). The `--models` scoped-models feature was removed (`064b1f6d7`).
- §12: commit volume continues with 272 commits from 2026-11-13 to 2026-12-15.

**Correction (2026-12-15).** The figures below were superseded when the data was re-checked against source at the recorded ref. The report body is left as written.

- Report says compaction triggers at 95% of the window or window − 16,384; source at the recorded ref shows the trigger is the smaller of 95% and window − max output − max(reserve, 4,096) (`compaction_threshold`), so with the default 32,000-token output budget a 200k window compacts at about 76%.
- Report says auto-refine runs every 25 settled turns; source at the recorded ref shows `turn_interval: 25` is parsed but never read, so auto-refine runs after a compaction, subject to the 20-minute cooldown.

Source: [PrimeIntellect-ai/prime-agent](https://github.com/PrimeIntellect-ai/prime-agent) at `ad1613303` (2026-11-13), workspace version `0.10.3`. All paths are relative to that root. Read-only analysis (git log/show + file reads).

---

## 1. Identity

- **Maker:** Prime Intellect (PrimeIntellect-ai/prime-agent). Core post-fork authors by commit count: `kt`/Kevin Thomas (~530), Sebastian Müller (481), Seth Karten (202), plus Sami Jaghouar, Konstantin Dunas. Paper: *Prime Agent: A Self-Improving RLM Harness*, arXiv 2608.23552 (Karten, Zhang, Thomas, Müller, … Jaghouar). Alex L. Zhang (RLM author) is a co-author.
- **Language/runtime:** Rust 2021 workspace of 10 `pa-*` crates (~628k lines of Rust incl. tests: pa-daemon 186k, pa-tui 148k, pa-core 141k, pa-cli 77k, pa-ai 41k) **plus** a Python kernel runtime package `prime-agent-runtime/` (`rlm` package, ~14k lines, Python ≥3.11, deps `mcp`, `pyjwt`, `opentelemetry-api`, `tyro`), plus 13 bundled skills in `skills/` (mostly Python packages with `SKILL.md`). `unsafe_code = "forbid"`, clippy pedantic at `-D warnings`.
- **Lineage:**
  - Shares 3,981 commits with Pi ([earendil-works/pi](https://github.com/earendil-works/pi)). Last shared commit = **`0bcaab420` (2026-05-08 00:56 +0200, Mario Zechner, "Add 'herrnel' to approved contributors list")**.
  - **Fork commit `8b5abc6a5` (2026-05-07 PT, Kevin Thomas, "fork pi-mono as prime agent")** — README-only change; then same day `9f17320f0` "add ipython tool that runs python in a persistent kernel (#2)" and `4a7a55c9a` "make ipython default and remove legacy tools (#3)".
  - **TS era** 2026-05-08 → 2026-09-29 (v0.0.2 … v0.9.8, ~1,340 commits after fork), still the pi-mono TypeScript monorepo (`packages/coding-agent`, `pi-ai`, `pi-tui`).
  - **Rust port** `39bc99a91` (2026-09-29, kt, "Port Prime Agent to Rust (#2524)"): squash of a 100+-PR branch, 2,797 files, +668,428/−416,209. Behavior pinned to TS by a differential battery; first stable Rust release 0.10.0 on 2026-10-09 (`846656dc6`).
- **Positioning (README):** "an open-source coding and research agent for general and long-running work," built on two abstractions: the **Recursive Language Model** (prompt-as-a-variable, programmatic tool/subagent calling inside a persistent REPL) and the **Continual Harness** (durable, refinable supplemental prompts/memories/skills/subagent specs).
- Branding rule (AGENTS.md): "The product is Prime Agent - we are not a pi fork" — scrub pi naming from user surfaces but keep wire identifiers (`PI_PACKAGE_DIR`, `PI_OFFLINE`, `herdr:pi` source tags) because "COMPATIBILITY BEATS BRANDING ON THE WIRE."

## 2. Architecture map

Crate dependency direction (AGENTS.md "Crates" table; cycle-free, `pa-types` is the only shared vocabulary crate):

| Component | Path | Role | Depends on / talks to |
|---|---|---|---|
| pa-types | `crates/pa-types` | wire + domain types (messages, daemon protocol, compaction validators) | — |
| pa-telemetry | `crates/pa-telemetry` | fire-and-forget event sinks (background worker) | — |
| pa-agent | `crates/pa-agent` | provider-independent turn loop, steer/follow-up queues, abort | — (receives `StreamFn`, tools via trait) |
| pa-ai | `crates/pa-ai` | provider streaming clients, model registry, retries | pa-types |
| pa-models | `crates/pa-models` | live model catalog (remote + cache + bundled + compiled fallback), Prime Inference catalog | pa-ai, pa-types |
| pa-core | `crates/pa-core` | session engine: prompts, tools (`python_repl`), kernel manager, skills, MCP, compaction, refinement, goals, autonomous, cron | pa-types, pa-ai, pa-models, pa-agent, pa-telemetry |
| pa-daemon | `crates/pa-daemon` | supervisor + per-session worker processes, wire protocol, RLM child ledger, agent messaging, ACP server, scheduled jobs, herdr | pa-core, pa-agent, pa-ai, pa-models, pa-types, pa-telemetry |
| pa-tui | `crates/pa-tui` | ratatui TUI; renders from wire types only, never links the engine | pa-types (talks to daemon over socket) |
| pa-cli | `crates/pa-cli` | `prime-agent` binary, composition root (modes: interactive, print, json, rpc, acp; subcommands agents/attach/send/schedule/factory/mcp/doctor/…) | everything except pa-perf |
| pa-perf | `crates/pa-perf` | perf corpora + pty bench (CI only) | pa-core, pa-daemon |
| Python kernel runtime | `prime-agent-runtime/src/rlm/` | `python -P -s -m rlm.repl` — NDJSON-over-stdio REPL; `rlm.*`, `bash()`, `mcp.*`, harness store, factory executor | host via `host_request` frames |
| Bundled skills | `skills/*` | Python packages imported into the kernel (`edit`, `compact`, `goal`, `refine`, `agent-message`, `agent-observe`, `attach-image`, `rlm-heartbeat`, `websearch`, `mcp`, `factory`, `skill-creator`, `prime-intellect`) | kernel |

**Process model** (AGENTS.md "Reliability model"; `crates/pa-daemon/README.md`):

```
TUI client (pa-tui)  ──unix socket──▶  Supervisor daemon (pa-daemon/supervisor)
                                          │  spawns + restarts w/ backoff
                                          ▼
                                 Worker process per active session (pa-daemon/worker)
                                   ├─ AgentSession (pa-core) + agent loop (pa-agent) ──HTTP──▶ provider (pa-ai)
                                   ├─ Python kernel subprocess: `python -P -s -m rlm.repl` (stdin/stdout NDJSON)
                                   └─ RLM children = *other worker processes* (one per subagent), linked via supervisor ledger
```

- One supervisor per user; one worker process per active session; one Python kernel subprocess per session; each `rlm.spawn` child is a full daemon session with its own worker and kernel (`pa-daemon/src/rlm_children.rs`: "Unlike TS, each child runs in its own supervised worker process").
- Sessions persist as append-only JSONL under `~/.prime/agent/sessions` (Pi's layout, `.pi` → `.prime`). Workers re-register after supervisor restarts; the roster rebuilds. Direct-attach uses supervisor-issued single-use tickets (10 s TTL).
- Daemonless "print" mode (`pa-cli/src/print_rlm.rs`, `9eec445aa`) runs RLM children inline and waits for them.

## 3. The agent loop

1. **Input admission.** TUI/ACP/print client sends a prompt over the daemon wire; the worker's queue (`pa-daemon/src/worker/queue.rs`, `prompt_admission.rs`) admits it as a prompt, a *steer* (inject into a running turn) or a *follow-up* (after the turn). Agent messages and heartbeats default to steer (`8273e62c6`, `97d933bf6`).
2. **Prompt assembly.** `pa-core/src/prompts/system_prompt.rs::system_prompt_breakdown` concatenates a **static, cache-stable prefix** — layer files `core.md`, `usage.md`, `opinionated.md` (+ per-model additions from `model_prompts.toml`, e.g. `glm-5.3*` → `bash-over-subprocess.md`) — then a **dynamic tail**: pre-installed packages, `# Project Context` (AGENTS.md discovery), skills inventory, generic MCP servers, environment (date, cwd, conversation-log path, vision capability), session role (RLM depth, daemonless notes, child-reply instructions). `cached_prefix_len` is computed so the static bytes are identical across sessions. Harness state is **not** in the system prompt; it arrives as a separate `[harness-digest]` user message (§5).
3. **Message conversion.** `pa-core/src/session_engine/refinement_gate.rs::convert_to_llm` runs at every provider request and strips typed harness rows (`harness_digest`, `refinement_notice`, `refinement_outcome`) if refinements are disabled.
4. **Model call.** `pa-agent/src/agent_loop/run.rs::run_loop` (comment: "Direct port of the TS turn loop") → `response.rs::stream_assistant_response` → provider stream in pa-ai.
5. **Code emission.** The model has exactly one tool, `python_repl` (`pa-core/src/tools/ipython.rs::create_ipython_tool_definition`), schema `{code: string, timeout?: int}`; `timeout` clamps to 1–180 s (`PYTHON_REPL_TIMEOUT_MAX_S`), default cell limit 60 s (`DEFAULT_PYTHON_CELL_TIMEOUT_MS`). `execution_mode: Sequential` — "The kernel is single-threaded; calls must not run in parallel."
6. **Kernel execution.** `execute_ipython` → `IpythonKernelProvisioner::ensure` (lazy start/bootstrap of the uv venv + skills imports) → `KernelExecutor::execute` → kernel manager (`pa-core/src/kernel/manager/requests.rs`) writes `{"type":"execute","id","code"}` to the kernel's stdin. In Python, `repl.py::_handle_execute` → `_compile_cell` (AST split: body as `exec`, trailing expression as `eval`, `PyCF_ALLOW_TOP_LEVEL_AWAIT`) → `_run_codes` as an asyncio task in one persistent `__main__` namespace.
7. **Return path.** Kernel emits NDJSON events: `stdout`/`stderr` (tagged with cell id via contextvars; raw fd writes arrive with `id:null` as "background output"), `result` (repr of trailing expression, also bound to `_`), `display` (MIME dicts — e.g. edit diffs `application/vnd.prime-agent.diff+json`), `host_request`, `error`, `done`. Host composes `format_execute_text` (stdout + stderr + result + traceback/timeout message + unattributed background output) into a tool-result message; images from `attach_image` become image blocks. Variables stay in the kernel — only printed/returned text enters context.
8. **Host requests (programmatic tool calling).** Any `rlm.*`, `agent_message.*`, `refine.*`, `compact.*`, `goal.*` call inside a cell does `await host_request(type, payload)` → a `host_request` frame → the Rust host dispatches (`kernel/manager/host_requests.rs`, `session_engine/rlm_host.rs`, daemon `rlm_children/host.rs`) → `host_reply` written back to stdin. The cell keeps running while it awaits.
9. **Recursive spawn.** `rlm.spawn(prompt, name=…)` sends wire type `"rlm.run"`; the daemon creates a new daemon session one depth deeper (default `DEFAULT_RLM_MAX_DEPTH = 2`, `RLM_MAX_DEPTH` env/`rlmMaxDepth` setting), records a spawn edge in the supervisor-owned ledger, and returns a handle **immediately**. "Results never arrive as `rlm.spawn()` return values, they arrive only via agent_message" (core.md). Parent may poll with `rlm.collect(timeout_ms=…)`.
10. **Loop continuation/stop.** After each assistant message, if there were tool calls and none returned `terminate`, loop again. `rlm.end_turn()` sets `ended_turn` → `terminate: Some(true)` → `should_terminate_tool_batch` ends the batch (`pa-agent/src/agent_loop/tools.rs`). A text-only assistant message ends the run (usage.md explicitly sanctions text-only turns and forbids `pass`-only cells). Error/Aborted stop reasons end immediately.
11. **Post-turn hooks.** `should_stop_after_turn`, then steering poll, then follow-up poll, then `get_continuation_messages` (used by goal continuation, autonomous mode, `[bash-done]` wakes, child terminal notices). Background `bash()` jobs, children and heartbeats re-enter the session later as harness messages formatted `[<kind>(: <qualifier>)( <address>)]`.
12. **Interruption.** Abort signal races every await (`agent_loop/abort.rs`); the kernel gets an `interrupt` frame → SIGINT handler cancels the cell's asyncio task. If a timed-out cell ignores the interrupt (`KERNEL_ABORT_GRACE_MS = 1000`), the provisioner kills and restarts the kernel and the model sees `<ipython_kernel_reset>`.

## 4. Tools

- **Model-visible tool:** only `python_repl` (`core.md`: "The prime-agent harness has one tool: `python_repl`… All other tools are 'programmatic tools'"). Pi's `read/write/edit/bash/grep/find/ls` were stripped on day one (`4a7a55c9a`); the last dead Rust `bash`/`edit` tool implementations were deleted in `c13415b44` (2026-10-27). Note: AGENTS.md's "Surface contract" still lists `bash`, `edit`, `python_repl` — stale relative to the code.
- **REPL API surface (from `crates/pa-core/src/prompts/layers/core.md`):**
  - `bash(command, persistent=False) -> BashHandle` — synchronous, returns immediately, runs in background; `await bash(...)` waits at most **1 s** then returns a snapshot (`running`, `output`, `handle`); completion notifies the agent with `[bash-done]`. Each call is a fresh process (no shell state; use `os.chdir`/`os.environ` in Python). `persistent=True` shells survive kernel/worker/daemon restarts (`e8dc89969`). Implementation `prime-agent-runtime/src/rlm/bash.py` (1,843 lines, process-tree kill, Windows Job objects in `_winjob.py`).
  - `edit.run(path, old_str, new_str)` / `await edit(...)` — exact-unique-match replace (`skills/edit/src/edit/__init__.py`): raises on 0 or >1 matches, emits a diff display event for the TUI.
  - `attach_image(*paths)`; `rlm.end_turn()`.
  - Subagents: `rlm.spawn`, `rlm.create_session` (new depth-0 session, daemon only), `rlm.find_models`, `rlm.list_subagents`, `rlm.delete_subagent`, `rlm.rename`, `rlm.collect`, `rlm.progress_note` (≤512 chars, ~1 per 10 s).
  - A2A: `agent_message.send(message, receiver_role="parent"|"sibling"|"child", receiver_name=…)`, broadcast `send("all", …)`; `agent_observe.list_agents/get_agent/recent_messages`.
  - Continual harness: `refine.run/status`; `rlm.harness.{create,update,delete}_{memory,prompt_note,skill,subagent}` (+ `create_factory`), `record_refinement`, `plan_refinement`, `overview`, `search` (IDF-ranked); `rlm.get_harness_state(state_dir, global_)` (can read *another agent's* state).
  - Context: `compact.run/status`; `rlm.session.messages(start, limit, role=…, agent=…)` / `rlm.session.count` — paged access to the full transcript **including messages compaction summarized away**, and to family members' transcripts.
  - `goal.create/get/complete`; `rlm_heartbeat.create/list/update/delete` (default every 5 min; steer or follow_up delivery).
  - MCP: `mcp.list_tools`, `mcp.call_tool`, `mcp.list_plugins`, `mcp.search_plugins`, `mcp.list_connections`, `mcp.search_tools`, `mcp.describe_tool` — **MCP tools are Python functions, not model tools**; schemas discovered at runtime.
  - `rlm.factory.run/status/stop/resume/graph/watch/help` (opt-in state-machine workflows, `factory.py` 5,757 lines).
- **File reading/search:** no dedicated tool; usage.md mandates Python for reading/searching and "always assign read/search results to named variables."
- **Output truncation:** per-cell stdout/stderr capped at `DEFAULT_MAX_OUTPUT_CHARS = 65_536` via `HeadTailBuffer` (`kernel/manager/requests.rs`: head gets ¾, tail ¼, middle counted in a marker; `5241d87de` "Keep head and tail of python_repl cell output"). Unattributed background output 64 KiB; kernel stderr 8 KiB. In-kernel caps: result repr 1,048,576 chars, stream frame 64 Ki chars, display/host_request payload 16 Mi chars (`repl.py`). In compaction summaries tool results are 2,000 chars with a 500-char tail (`compaction_utils.rs`, `6be5d4f29`).
- **Cell watchdog:** an over-budget cell's error text teaches the fix ("start the work as a task… Run shell commands with `bash()`"), `f07099812`.

## 5. Context engineering

- **Base vs supplemental.** Base system prompt = immutable static layers (~3,900 words). Supplemental harness state (prompt notes, memories, skill descriptors, subagent specs, factories) is delivered **in-context** as a `[harness-digest]` user message, never by rewriting the system prompt. Decided in `71766abb2` (2026-09-08, "Static system prompt across refinements; harness state moves in-context (RES-1318)"): "Applying a refinement no longer rebuilds and swaps agent.state.systemPrompt, so the provider prefix cache survives every refinement." Digest appears at *cold boundaries* only: session start, resume (only if disk state changed — fingerprint dedupe), and attached mechanically to compaction entries. Each applied refinement appends one `refinement_notice` (`[auto-refinement]`/`[user-refinement]`/`[self-refinement]`).
- **Digest ranking.** `session_engine/harness_digest.rs::digest_query_terms` builds relevance terms from the active goal objective (strongest weight) + last few user/assistant texts (≤48 terms); entries ranked IDF-weighted (`ad4df9364`, `7f39eb825`); only the newest digest kept in built contexts (`a8ae6269a`). Overview limits: 3 entries/kind, 10 refinements, 140 chars content (`refinement/mod.rs`).
- **Prompt-as-a-variable in practice.** The large-context mechanism is the REPL namespace: tool outputs land in Python variables, only what the model prints/reprs enters the transcript; the model is instructed to keep data in variables and slice it. History is itself a queryable object (`rlm.session.messages`), including pre-compaction messages and family transcripts. Note: the user's prompt is **not** automatically bound to a REPL variable (unlike the original RLM paper's `context` variable); the harness relies on transcript APIs + instructions instead.
- **Compaction.** Defaults (`session_engine/compaction.rs`): `reserve_tokens = 16_384`, `keep_recent_tokens = 20_000` (both inherited verbatim from Pi's `settings-defaults.ts`), plus `COMPACT_THRESHOLD_RATIO = 0.95` (95% default `compaction.thresholdPercent`, settable 1–100 in 5-point steps in `/settings`), `COMBINED_LIMIT_HEADROOM_FLOOR = 4_096` for input+output-limited providers. Token estimate chars/4, images ~1,200 tokens. Triggers: threshold, provider overflow (`pa-daemon/src/overflow_compaction.rs`), user `/compact [instructions]`, agent `compact.run()` (at next turn boundary). Summarizer can use an `auxiliaryModel` without evicting the session's prompt cache (`4f6df9d14`); summaries preserve file-edit lists, tool-result tails, outstanding orchestration state (`00ec2549e`). **REPL state survives compaction** (kernel kept alive since `bb6ede725`), except variables >16 MiB serialized. Successful compaction arms an auto-refine review.
- **Kernel state persistence.** Namespace snapshotted with dill to a framed file (`PRIME-AGENT-KERNEL-SNAPSHOT-V2`), max 256 MiB total / 16 MiB per variable, debounced 1.5 s; restored on resume ("revived on a best-effort basis").
- **Caching.** Static-prefix-first layering; per-model extras are the last static segment; Anthropic cache marker advanced across tool results (`9f712708b`); refinement and compaction passes designed not to evict the session cache (`2f5cd0cc1`, `6d2c57d72`).

## 6. Safety & permissions

- **No approval model.** There is no per-tool permission prompt anywhere (Pi heritage; Pi also had none by default). README warning: "Prime Agent executes model-generated Python and project commands with your user permissions. Its worker and kernel processes improve lifecycle isolation and recovery; they are **not** a security sandbox." Recommends disposable clones/worktrees or external sandboxes.
- **Kernel hardening (not sandboxing):** kernel launched with `python -P -s` and `env_clear()` + curated env (`kernel/manager/startup.rs`) so a repo's own `rlm` package or user-site can't hijack startup; `6abb29e69` (2026-11-09) "block project-controlled code on session startup" (uv discovery, ambient import roots). fd 0 rebound to `/dev/null` so `input()` can't eat protocol frames.
- **Skill trust split:** Python (executable) skills are imported into the kernel only from user/global/bundled sources; **project-scoped Python skills are filtered out** (`pa-core/src/skills/mod.rs::get_python_skill_runtime_info` — `scope != SourceScope::Project`); repo skills are Markdown-only.
- **What `/refine` can change:** only harness store entries of kinds `prompt | memory | skill | subagent | factory` via create/update/delete JSON edits (`refinement/planner.rs::REFINEMENT_SYSTEM_PROMPT`): "The base system prompt is immutable and MUST NOT be rewritten… Never edit source files directly." Skill edits must carry a `reference` (`{"type":"python"}`, import, callable) and `arguments` — it describes skills, it does not author executable code (README: "It does not replace packaging and reviewing new executable skills"). Local refinements treat global entries as read-only. Edits are validated (`validate_edit`), malformed entries skipped (`41e4e0e18`); factory specs validated at write time. Every refinement is logged with before/after snapshots for rollback. A master toggle (`harnessRefinements`, `f0c2d328a`) disables apply and strips harness rows from model context.
- **Auto-refine gating:** a separate review model call (`AUTO_REFINE_REVIEW_SYSTEM_PROMPT`, ≤4,096 output tokens) must approve before refinement runs; "Reject one-off noise, unsupported hypotheses, and transient tool outputs."
- **Other guardrails:** destructive git discards behind a dirty-tree check (TS `ec56defc1`); factory ships disabled (`/factory on`); `/btw` side questions declare but block session tools (`48d7fca76`).

## 7. Extensibility

- **Skills:** a dir with `SKILL.md` frontmatter (`name`, `description`). If it also has `pyproject.toml` + `src/<import_name>/__init__.py` it's an **executable Python skill**, pip-installed into the kernel venv and pre-imported as a module (call `await <skill>(...)` or `<skill>.run(...)`; also exposed as a shell command of the same name). Without Python it's a Markdown doc read from disk. Discovery: `pa-core/src/skills/discovery.rs`; sources user (`~/.prime/agent/skills`), project (`.agents/skills`, ancestors), packages, settings `skills: [...]`. Most "built-in tools" (edit, compact, goal, refine, agent_message, …) are themselves bundled Python skills.
- **Harness skills:** `rlm.harness.create_skill` entries are descriptors pointing at Python callables, surfaced via the digest — a second, refinable skill index.
- **MCP:** client only, via kernel `mcp.*` (`prime-agent-runtime/src/rlm/mcp.py`) plus a host-side catalog/OAuth (`pa-core/src/mcp/`: oauth, connection_store, service_catalog). `/mcp login slack|linear|notion|…`; Google Drive/Sheets via user OAuth client (`docs/google-workspace-mcp.md`, `docs/slack-mcp.md`). ACP clients can inject MCP servers, proxied as callables (`7f21fa343`).
- **Hooks/plugins:** Pi's TS extension system (hooks, custom tools, UI) survived the TS era (`session_before_refine` hook `108eff32e`) but was **deleted in the Rust product** (`f54551d99` "remove user extensions (#3189)": "The Rust product is Rust-native"). Remaining extension points: skills, MCP, `model-prompts.toml` per-model prompt rules, `--system-prompt`/`--append-system-prompt`, `models.json` custom providers, autonomous gate commands, packages (`prime-agent package`).

## 8. Multi-agent

- **`rlm.spawn`**: non-blocking (`d4fdb8e49`, `00f4c8b09` "fire-and-forget agent spawn and roled a2a replies"); children are first-class persistent sessions (`3b4685563` "make subagents first-class sessions instead of a parent projection") — "retained" after finishing, can be messaged again, deleted only on user request (`3d639f7ba`). Optional per-child `model`, `thinking`, `cwd`. Depth limit default 2. Children are told to reply with `agent_message.send(..., receiver_role="parent")` and report progress with `rlm.progress_note`. Usage guidance: "Have children write files and read those files for fan-in."
- **Ledger:** supervisor-owned RLM spawn ledger is the family authority (`97b994c3d`, `pa-daemon/src/rlm_ledger*`); parent death closes resident children (`supervisor_parent_death.rs`); usage of children is attributed to the parent transcript (`d592d5e77`).
- **Agent-to-agent messaging:** "nuclear family" topology — parent, siblings, children; all root sessions are siblings. Delivery: worker-to-worker direct peer path with supervisor-routed fallback (`pa-daemon/src/agent_messaging.rs`); receipts `delivered|queued`. Messages are **steer-only** (`e714b3a61`) — they interrupt a busy recipient's turn via Pi's steering queue. User orchestration: `prime-agent agents/attach/send` and the TUI agents view (`2c30b48b4` "user orchestrator for agent messaging and observation").
- **Factory:** declarative state-machine/DAG of subagent states with guards, joins, foreach, budgets; stored as harness entries of kind `factory`; bundled machines `builder`, `pr-manager`, `review-sweep` (`prime-agent-runtime/src/rlm/machines/*/MACHINE.md`); TUI live page with machine-diagram highlighting (`2b962da26`).
- **Daemon:** supervisor with restart/backoff, per-session workers, self-healing version mismatches, sessions survive self-updates (`461525815`).

## 9. Memory & persistence

- **Continual-harness store:** JSON file `harness_state.json` in a `harness/` dir.
  - Local (default): `<session artifact dir>/harness/harness_state.json` (`RLM_HARNESS_STATE_DIR` / `RLM_SESSION_DIR`).
  - Global: `~/.prime/agent/harness/harness_state.json` (`global_=True`).
  - Entry schema (`HarnessEntry`): `id, kind ∈ {prompt, memory, skill, subagent, factory}, title, content, path, scope, reference, arguments, metadata, source ∈ {agent, refine}, created_at, updated_at, version`. File-locked writes (`harness.py`: lock stale after 10 s, 50 attempts × 20 ms).
  - Refinement history: `refinement_history.jsonl`; each `RefinementResult` stores per-edit before/after snapshots and optional `rollback_of`. `/refine rollback <id>` builds a `rollback_proposal` (`refinement/planner.rs`) that restores the snapshots (an entry created with no "before" is deleted).
- **Default scope flipped to session-local** (doc fix `8598dedad`, 2026-08-14); the original `#97` persisted globally.
- **Auto-refine triggers** (`session_engine/refine.rs::AutoRefineGates` defaults): enabled, every **25** settled turns, after compaction, **20-minute** review cooldown; plus agent-called `refine.run()` and user `/refine [--global] [instructions]`. Runs at turn end, in background (`ea035c8a0`).
- **Sessions:** append-only JSONL tree (Pi format) under `~/.prime/agent/sessions`; resume selector `--resume`; branch navigation; kernel namespace snapshots restore Python variables on resume (`7684225df`).
- **Other persistent state:** goals (one active), heartbeats/cron jobs (`pa-core/src/cron/store/`), persistent bash shells, agent traces.

## 10. Surfaces

- **Interactive TUI** (`pa-tui`, ratatui; Pi's differential-render TUI was rewritten): agents view (forest of sessions/subagents/shells/factory runs), activity dock, condensed `python_repl` cells with inline edit diffs, a2a message rendering, factory page. Strict paint-latency rule: "Nothing user-visible awaits the network" (AGENTS.md, regression #3288).
- **Daemon/background:** `prime-agent agents | attach | send | stop | rename | status | doctor | shutdown`; sessions keep running when the terminal detaches.
- **Headless:** `--mode print|json|rpc`, `print_autonomous.rs`, `headless_autonomous.rs` (`/autonomous` with turn/token/time budgets and user-defined quality-gate commands; `DEFAULT_AUTONOMOUS_CONTINUATION_PROMPT` says "the verifier/evaluator decides completion").
- **ACP** (`--mode acp`, `pa-daemon/src/acp`): Agent Client Protocol JSON-RPC over stdio for editor clients (`4f88e6a89`, 2026-08-04).
- **Scheduling:** `/heartbeat`, `rlm_heartbeat`, `prime-agent schedule` (cron).
- **Integrations:** Slack, Linear, Notion, Google Drive/Sheets via MCP; herdr terminal workspace manager pane-state reporting (`pa-daemon/src/herdr.rs`); Prime Intellect platform skill (`skills/prime-intellect`).
- **RL/eval:** README links verifiers/prime-rl but no in-repo RL environment; what exists is the eval-shaped substrate — autonomous mode with gates, print mode, `pa-cli/tests/eval_composition_e2e.rs`, pre-release behavioral eval CI (`c13e03113`), "Autonomous Eval (#278)". 75 commits tagged `[RSI]` (Seth Karten) are harness self-improvement changes (compaction tails, digest ranking, cache stability), apparently mined from trajectories.

## 11. Models & providers

- **Abstraction:** Pi's `pi-ai` ported to `pa-ai`: `Provider` trait + streaming clients for anthropic, openai-completions, openai-responses, openai-codex-responses, azure, google/vertex, bedrock, mistral, plus a faux provider. Thinking levels `off|minimal|low|medium|high|xhigh|max`. Retry, failover (`provider_failover.rs`), and quota "parking" up to 24 h (`ProviderWaitSettings`).
- **Catalog:** `pa-models` — remote catalog with ETag, last-good disk cache → bundled snapshot → compiled fallback (42 transport tuples + 110 offline Prime Inference entries); transport pinning (remote models must match a compiled `(provider, api, baseUrl)` tuple).
- **Prime Inference** first-class: `PRIME_INFERENCE_BASE_URL = https://api.pinference.ai/api/v1`, browser login + team selection, default model `z-ai/glm-5.3` (`pa-core/src/models/resolver.rs`). Per-provider defaults include `claude-opus-4-7` (anthropic), `gpt-5.4`/`gpt-5.5` (openai/codex), `gemini-3.1-pro-preview`, `kimi-k2.6`, `deepseek-v4-pro`, `grok-4.20`. Subscription logins (Claude/Codex OAuth) inherited from Pi.
- **Model-specific prompting:** `model_prompts.toml` rule map (first rule: GLM-5.3 gets "use bash() over subprocess", `e41c9c4c6`) — evidence they tune the harness for open-weight models served on their own inference, consistent with the prime-rl/verifiers link (train models on this harness).

## 12. Evolution

| Date | Commit | Milestone |
|---|---|---|
| 2025-08-09 | `a74c5da11` | Pi monorepo begins (Mario Zechner); 3,981 commits shared with Pi |
| 2026-05-08 | `0bcaab420` | Last shared Pi commit (fork point) |
| 2026-05-07/08 | `8b5abc6a5`, `9f17320f0`, `4a7a55c9a` | "fork pi-mono as prime agent"; ipykernel-backed `ipython` tool; legacy tools removed — REPL becomes the single tool |
| 2026-05-08 | `b396363a8`, `8bfef71c4` | Model-agnostic RLM system prompt; RLM recursion bridge (`rlm.run`) |
| 2026-05-12 | `6ee71004f`, `7554e5512` | Long-running goal continuation; background RLM subagents |
| 2026-05-19 | `6e46b9273`, `94ece04f5` | Prime Inference provider; "clean up legacy pi artifacts" |
| 2026-06-01 | `2cb2f491a` | Python-backed skills |
| 2026-06-03 | `3ad60e982` | Daemon session manager (Jackmin801) |
| 2026-06-11 | `aa3a52907` | v0.1.0 |
| 2026-06-15 | `8893b31d8` | **`/refine` + harness state (Continual Harness)**; `feea52dc8` edit becomes a Python skill |
| 2026-06-18 | `ce095e9fc` | Session + RLM heartbeats |
| 2026-07-01 | `87479b15a`, `2c30b48b4` | Auto-refine review hook; agent messaging + user orchestrator |
| 2026-07-08 | `51a3ac196`, `8273e62c6`, `45a13c73d` | Auto-refine on by default; agent messages steer by default; agent-callable compaction |
| 2026-07-13 | `4d19005d4`, `461bae098` | Sessions isolated in worker processes; Autonomous Eval |
| 2026-07-23 | `42ea9046a`, `ea035c8a0` | Agent-callable `refine` skill; backgrounded refinement |
| 2026-08-04 | `4f88e6a89` | ACP mode |
| 2026-08-14 | `97b994c3d` | Supervisor-owned RLM spawn ledger |
| 2026-08-26/27 | `0940833b7`, `61eb64748` | Async `bash()` in kernel; **own CPython NDJSON REPL replaces Jupyter/ipykernel/ZMQ** |
| 2026-09-08 | `71766abb2` | Static system prompt; harness state moves in-context as digest |
| 2026-09-14→21 | `ad4df9364`, `7f39eb825`, `a8ae6269a` | [RSI] relevance-ranked digest, IDF search, newest-digest-only |
| 2026-09-29 | `39bc99a91` | **Rust port** (v0.9.8 last TS) |
| 2026-09-30 | `f54551d99` | User extensions removed |
| 2026-10-02/03 | `e38702160`, `e78f11f54` | Factory state machines + machine library |
| 2026-10-09 | `846656dc6` | 0.10.0 (Rust stable; TS→Rust updater `c174739ad`) |
| 2026-10-10/12 | `1e894a62c`, `3e0893260` | Per-model prompt rules; tool renamed `ipython` → `python_repl` |
| 2026-10-20 | `e8dc89969` | Persistent `bash()` shells surviving restarts |
| 2026-10-27 | `c13415b44` | Dead built-in bash/edit tool code removed |
| 2026-11-09 | `6abb29e69` | Block project-controlled code at session startup |

Commit volume after the fork: ~146 (May) → 184 (Jun) → 192 (Jul) → 184 (Aug) → 317 (Sep) → 317 (Oct) → 87 (to Nov 13).

**Kept from Pi:** agent loop shape with steer/follow-up queues (`run.rs` "Direct port of the TS turn loop"), multi-provider AI layer + OAuth subscription logins, JSONL session tree + branching, compaction algorithm and defaults (16,384/20,000), AGENTS.md context discovery, SKILL.md skills, settings/models.json, RPC/print modes, `PI_*` env names. **Replaced:** tool set (all → one Python REPL), TUI (pi-tui → ratatui), process model (in-process → supervisor + worker + kernel), extensions (deleted), TypeScript (→ Rust), plus new subsystems: RLM recursion, A2A messaging, continual harness/refine, goals, heartbeats, autonomous, factory, ACP, catalog.

## 13. Distinctive design bets & WHY

1. **One tool: a persistent Python REPL; everything else is programmatic.** Evidence: `core.md`, `4a7a55c9a`, `c13415b44`. Rationale (README + usage.md): "Everything is programmatic"; Python variables let agents "slice, filter, and act on without re-reading"; Python is "the orchestration language," `bash()` only invokes programs. Trade-off: one sequential tool means no parallel native tool calls (parallelism moves into asyncio tasks/subagents), weaker models need nudging (GLM rule `bash()` over `subprocess`), and arbitrary code execution with zero permission layer.
2. **Prompt-as-a-variable via REPL state + transcript-as-API.** Evidence: kernel snapshots, `rlm.session.messages` (incl. compacted history), 16 MiB variable cap. Rationale: the RLM blog's idea that context should live in variables the model manipulates programmatically rather than in tokens. Trade-off: state can be lost on kernel restart; the model must remember what it stored.
3. **Subagents as real, persistent, message-addressable sessions (not function returns).** Evidence: `rlm.spawn` returns a handle only; results via `agent_message`; `3b4685563`, `e714b3a61`. Rationale: long-running/background work, retained experts you can re-message, user can attach to any child. Trade-off: heavy (a process + kernel per child), complex supervision (the daemon is the largest crate at 186k lines).
4. **Continual Harness: self-editing supplemental state, never the base prompt.** Evidence: `REFINEMENT_SYSTEM_PROMPT`, rollback snapshots, review gate, local-by-default. Rationale (README, arXiv 2605.09998 cited): "small, evidence-backed updates," reviewable and reversible. Trade-off: risk of memory pollution — mitigated by reviewer gate, 20-min cooldown, session-local default, digest ranking.
5. **Cache-stable prompt; harness state as an in-context message.** Evidence: `71766abb2`, `SegmentKind::Static/Dynamic`, `cached_prefix_len`. Rationale: "provider prefix cache survives every refinement." Trade-off: digest only refreshes at cold boundaries; between them the model learns of edits via `refinement_notice` deltas.
6. **Own NDJSON REPL instead of Jupyter.** Evidence: `61eb64748` removes ipykernel/ZMQ/forkserver; `repl.md` protocol v3. Rationale (commit): cold-boot failures and raw ZMQ EAGAIN leaks; need cell-attributed output, host requests, out-of-band bash activity, snapshot/restore. Trade-off: no `%magics`/`!shell` (they now error with a pointer to `bash()`).
7. **Daemon-first, paint-latency-obsessed Rust rewrite with differential parity.** Evidence: `39bc99a91`, AGENTS.md performance rules, `pa-perf`. Rationale: long-running background agents need crash-isolated workers and a supervisor that survives updates; the TS→Rust port was pinned to TS behavior by a differential battery.
8. **Built for open models + RL loop.** Evidence: Prime Inference default `z-ai/glm-5.3`, per-model prompt rules, autonomous gates, `[RSI]` commit stream, links to verifiers/prime-rl. Rationale: the harness doubles as an environment for training and evaluating models on long-horizon tasks.

## 14. Teaching excerpts

**(a) The single tool definition — `crates/pa-core/src/tools/ipython.rs`**
```rust
ToolDefinition {
    name: pa_types::ai::PYTHON_TOOL_NAME.to_string(),
    description: ipython_tool_description().to_string(),
    prompt_snippet:
        "python_repl - persistent Python REPL for code, state, and bash() orchestration"
            .to_string(),
    // The kernel is single-threaded; calls must not run in parallel.
    execution_mode: Some(ExecutionMode::Sequential),
    parameters: ipython_tool_schema(),
    prepare_arguments: None,
    execute,
}
```

**(b) Cell compilation with top-level await — `prime-agent-runtime/src/rlm/repl.py::_compile_cell`**
```python
tree = ast.parse(code, filename)
trailing: ast.Expression | None = None
if tree.body and isinstance(tree.body[-1], ast.Expr):
    trailing = ast.Expression(tree.body.pop().value)
flags = ast.PyCF_ALLOW_TOP_LEVEL_AWAIT
codes: list[types.CodeType] = []
if tree.body:
    codes.append(compile(tree, filename, "exec", flags=flags, dont_inherit=True))
if trailing is not None:
    codes.append(compile(trailing, filename, "eval", flags=flags, dont_inherit=True))
```

**(c) Spawn is a host request, not a tool — `prime-agent-runtime/src/rlm/__init__.py::_spawn`**
```python
kwargs: dict[str, Any] = {"name": name}
if model is not None:
    kwargs["model"] = model
...
# Wire type stays "rlm.run" so kernels and hosts of different versions stay compatible.
payload = await host_request("rlm.run", {"prompt": prompt, "kwargs": kwargs})
return _spawn_handle_from_payload(payload)
```

**(d) Auto-refine gates — `crates/pa-core/src/session_engine/refine.rs`**
```rust
impl Default for AutoRefineGates {
    fn default() -> Self {
        Self {
            enabled: true,
            turn_interval: 25,
            compact: true,
            cooldown_ms: 20 * 60 * 1000,
        }
    }
}
```

**(e) Head+tail output cap — `crates/pa-core/src/kernel/manager/requests.rs`**
```rust
/// Python prints its verdicts last — tracebacks, summaries, exit status — so a
/// failing run loses exactly its outcome to a head-only cap.
fn split_cap(max_chars: usize) -> (usize, usize) {
    let tail_cap = max_chars / 4;
    (max_chars - tail_cap, tail_cap)
}
```

## 15. Comparison hooks

| key | value |
|---|---|
| loop_style | Pi-derived ReAct turn loop (`pa-agent run_loop`) with steer/follow-up/continuation queues; model emits Python cells into one sequential `python_repl` tool; ends on text-only reply or `rlm.end_turn()` |
| edit_tool | `edit(path, old_str, new_str)` Python skill inside REPL; exact-unique-match; emits diff display MIME |
| shell_model | `bash()` in kernel: async-by-default background processes, 1 s await window then snapshot, `[bash-done]` notifications, optional persistent shells surviving restarts; no shell state between calls |
| sandbox | none ("not a security sandbox"); process isolation only (worker + kernel subprocesses), `python -P -s` + env_clear + project-code blocking at startup |
| approval_model | none (no per-tool approvals); auto-refine gated by an LLM review; factory opt-in |
| compaction_trigger | 95% of window or window−16,384 reserve (keep 20,000 recent); overflow; `/compact`; agent `compact.run()`; REPL vars persist (≤16 MiB each) |
| subagents | `rlm.spawn` → full persistent daemon session (own worker + kernel), non-blocking, results via messages, depth ≤2 default, retained; plus factory state machines |
| mcp | client; MCP tools exposed as Python functions (`mcp.call_tool`), OAuth catalog (Slack/Linear/Notion/Google); ACP-injected MCP proxied |
| skills | SKILL.md; Python-package skills pre-imported into kernel (user/bundled only); project skills Markdown-only; harness skill descriptors |
| hooks | none in Rust (TS extensions/hooks removed `f54551d99`) |
| memory | Continual Harness JSON store (local per-session default, global `~/.prime/agent/harness`), kinds prompt/memory/skill/subagent/factory, refinement_history.jsonl with rollback snapshots, delivered as `[harness-digest]` |
| surfaces | ratatui TUI, daemon attach/agents view, print/json/rpc, ACP, schedule/heartbeat, autonomous mode, herdr |
| providers | Pi-derived multi-provider (Anthropic, OpenAI/Codex, Google, Bedrock, Mistral, xAI, many OpenAI-compatible); Prime Inference default `z-ai/glm-5.3` |
| language | Rust (10 crates, ~628k LOC) + Python kernel runtime (~14k LOC) |
| notable_unique_feature | REPL-as-the-only-tool RLM with message-addressable recursive subagents, plus self-refining supplemental harness state with LLM-gated auto-refine and rollback |

# Qwen Code (Alibaba / QwenLM): harness analysis

## Refresh 2026-12-15

The dataset now cites `5091f3fd2d` (2026-12-16 upstream time), root package version `0.30.2`, 14,455 commits reachable, 1,573 more than the study ref. The body below is unchanged and describes `f4186a3434`; these statements in it are superseded:

- **Size (§1, §15):** non-test `.ts/.tsx` in `packages/core/src` and `packages/cli/src` grew from about 1.28 million to about 1.48 million lines (3,147 files by the same count). `client.ts` is 6,887 lines, `llm-chat.ts` 8,391, `coreToolScheduler.ts` 9,551, `config/config.ts` about 559 KB; `Session.ts` (§13) is about 848 KB.
- **Loop (§3 intro, §3 step 8, §12.3, §15 loop_style):** every surface now runs on the shared `runAgentLoop`, on the event-bus kernel by default (Ink TUI `8eeae32589`, subagents `945a356ca2`, ACP `1696b99d3c`, OpenTUI `49c888add7`), and the legacy per-surface loops were deleted between `109f858bf7` (2026-12-07) and `639ca792b1` (2026-12-11). Loop detection is gone (`5b9c780f16`, 2026-11-26): no `LoopDetectionService`, no thresholds, no exploration reminder. `loop_detected` now comes only from an optional `model.maxToolCallsPerTurn` cap, unset by default (`services/turn-tool-call-cap.ts`); a tool hook's `continue: false` adds a `hook_stopped` stop.
- **Code mode (§4):** `tools.codeModeOnly` is replaced by `tools.mode` (`direct` default, `code_mode`, `repl` for a persistent REPL, `dc0f330856`, 2026-12-04); settings moved to `packages/settings`.
- **Auto mode (§6):** no longer described as a "three-layer filter". Since `d9321ebd24` (2026-12-14) read-only shell commands pass a tree-sitter risk screen (`permissions/auto-shell-review.ts`), and edits to protected files (rc files, `package.json`, `QWEN.md`, `AGENTS.md` and others) always go to review.
- **Skills (§7, §15):** 16 bundled skills; `new-app` was retired with the New Applications prompt subsection (`cd7089c408`, 2026-12-05).
- **Prompt (§12.3, §16):** the `# Git Repository` section was removed (`35915da438`, 2026-12-05), so Gemini CLI's git guidance no longer survives; the Outside of Sandbox text kept only its first sentence; "We are setting up the context for our chat" was dropped from the startup prelude (`f23df4f379`, 2026-12-07), which now carries the Qwen Code version; the deferred-tools reminder lists names only, with usage hints for six tools (`a5120fd882`). `prompts.ts` is 1,679 lines; the blame count in §12.3 was not re-run.
- **Compaction (§5):** the summary ends with a pointer to the session's JSONL transcript (`3fb59fd988`), and a provider rejection for repetitive tool calls triggers a compaction (`974d24b191`, 2026-12-15). Thresholds are unchanged.
- **Scope note:** the v1.0 line is no longer outside `main`. `a98413ec5a` (2026-11-25) imported its Harness `cli`, `core` and `resource` packages into `packages/harness`, synced from a separate repository; `packages/qwen` ("Qwen Code CLI on the Harness kernel") is private and unpublished. The shipped `qwen` CLI is still `packages/cli`.
- **New surfaces (§10):** `qwen serve` shards sessions across ACP child processes, 8 per child by default (`packages/acp-bridge/src/channel-sharding.ts`), and a new private `packages/serve` describes itself as "The daemon behind qwen serve"; `packages/cli/src/serve` remains. Interactive turns run through `ui/hooks/shared-loop-round.ts`; `useReactToolScheduler.ts` still exists.

Source: [QwenLM/qwen-code](https://github.com/QwenLM/qwen-code) at `f4186a3434` (2026-11-23; HEAD when the study began, and the ref every citation is checked against), root package version `0.28.3`. 12,882 commits reachable from HEAD. All paths are relative to that root. Read-only analysis (git log/show/blame/rev-list + file reads). License: Apache-2.0 (`LICENSE`); most inherited files still carry `Copyright 2025 Google LLC` headers, new ones `Copyright 2025/2026 Qwen Team`.

Scope note: the tag `v1.0.0-preview` (`587e3429ca`, 2026-11-11, "initialize Qwen Code v1.0.0-preview") is an orphan single-commit tree, not an ancestor of `main`. The README says it "brings together the agent harness capabilities of Qoder and Qwen Code". It is out of scope; everything below describes `main`.

---

## 1. Identity

- **Maker:** Alibaba's Qwen team (QwenLM). Top post-fork authors by non-merge commits: Shaojin Wen (1,752), 秋 (1,697), jinye (778), tanzhenxin (692), qqqys (630), yiliang114 (333), `qwen-code-dev-bot` (297), mingholy.lmh (236). Early fork work: koalazf.99/Fan, Yiheng Xu, pomelo, tanzhenxin, mingholy.lmh.
- **Language/runtime:** TypeScript, ESM, Node ≥ 22, pnpm workspace (`package.json` lists ~40 workspaces). Core packages are `packages/core` (engine) and `packages/cli` (TUI, ACP, `qwen serve`), plus `acp-bridge`, `channels/*` (Telegram, WeChat, DingTalk, WeCom, Feishu, QQ, email, GitHub, GitLab, MS Teams, …), `desktop`, `web-shell`, `vscode-ide-companion`, `zed-extension`, `sdk-typescript|python|java`, `managed-agent-server` (Java), `cua-driver` (computer use), `browser-use`, `node-repl`, `qwen-live` (realtime voice).
- **Size:** about 1.28 million non-test, non-generated lines across 2,756 `.ts/.tsx` files in `packages/core/src` and `packages/cli/src`. The same directories at upstream gemini-cli v0.3.4 (`20b6246dde`) held 69,643 non-test lines: an 18× growth. Single files are very large: `packages/core/src/core/client.ts` is 7,149 lines, `llm-chat.ts` 8,357, `coreToolScheduler.ts` 8,991, and `config/config.ts` about 556 KB.
- **Lineage:** a fork of Google's **Gemini CLI** ([google-gemini/gemini-cli](https://github.com/google-gemini/gemini-cli)), with Gemini CLI's history from its first commit (`add233c504`, "Initial commit of Gemini Code CLI", authored 2025-04-15, committed 2025-04-17) inside the repo. §12 covers the details. The README's acknowledgment reads: "This project was originally based on Google Gemini CLI v0.8.2 … Starting from Qwen Code v0.1, we stopped syncing with upstream and began independent development as a multi-protocol, multi-platform agent framework."
- **Positioning (README):** "The open-source AI coding agent for your terminal, editor, desktop, browser, and chat." It is "Multi-protocol — Supports OpenAI, Anthropic, Gemini, and Qwen APIs", with Auto-Memory, Skills, SubAgents, MCP, Agent Teams, Agent Arena, Dynamic Workflows, Goals, and scheduled tasks. It also says it is "actively iterating on itself — using its own agent and models to file issues, submit PRs, review code".

## 2. Architecture map

| Component | Path | Role | Talks to |
|---|---|---|---|
| CLI entry + TUI | `packages/cli/src/llm.tsx`, `packages/cli/src/ui` | yargs entry, Ink TUI (an OpenTUI renderer under `ui/opentui`), `use-llm-stream.ts` (formerly `useGeminiStream`), React tool scheduler | core in-process |
| Headless | `packages/cli/src/nonInteractiveCli.ts` (`runNonInteractive`) | `qwen -p`, stream-json I/O; runs on the shared `runAgentLoop` | core |
| ACP agent | `packages/cli/src/acp-integration/acpAgent.ts` (`runAcpAgent`) | `qwen --acp` (old `--experimental-acp`) for Zed, VS Code, JetBrains, other ACP hosts | core |
| Daemon | `packages/cli/src/serve/run-qwen-serve.ts` (`runQwenServe`) | `qwen serve` / `qwen daemon`: multi-workspace, Web Shell, HTTP + SSE (ACP) API, channel workers | ACP sessions |
| LlmClient | `packages/core/src/core/client.ts` | Session engine (formerly `GeminiClient`): startup prelude, system instruction, reminders, memory recall, compaction, goals, next-speaker check | LlmChat, scheduler |
| LlmChat | `packages/core/src/core/llm-chat.ts` | History, send lock, pre-send compaction gate, retries, stream validation (formerly `GeminiChat`; `geminiChat.ts` is now an 8-line deprecated re-export) | content generators |
| Content generators | `packages/core/src/core/{openaiContentGenerator,openaiResponsesContentGenerator,anthropicContentGenerator,geminiContentGenerator}`, `packages/core/src/qwen` | Provider adapters; `openaiContentGenerator/provider/*` has DashScope, DeepSeek, OpenRouter, Mistral, MiniMax, Z.ai, Cerebras, Fireworks, ModelScope, MiMo | HTTP |
| Tool scheduler | `packages/core/src/core/coreToolScheduler.ts` | Validation, permission flow, hooks, confirmation, concurrency batches | tools |
| Tools | `packages/core/src/tools` | ~70 tool names (`tool-names.ts`), MCP client and transport pool, `exec` code mode | MCP servers, shell |
| Permissions | `packages/core/src/permissions` | Rule parser, PermissionManager, Auto-mode classifier, destructive-command detection | scheduler |
| Agents | `packages/core/src/agents`, `packages/core/src/subagents` | AgentHeadless/AgentCore runtime, fork subagents, background tasks, teams (tmux/iTerm/in-process backends), arena, workflows, ACP/Codex executors | own LlmChat |
| Memory | `packages/core/src/memory` | QWEN.md/AGENTS.md discovery, managed auto-memory, extraction, dream, autoSkill | client |
| Services | `packages/core/src/services` | Compression, microcompaction, chat recording (JSONL), shell execution (node-pty), loop detection, git worktrees, cron | |
| Sandbox | `packages/cli/src/config/sandboxConfig.ts`, `packages/core/src/sandbox` | Seatbelt / Docker / Podman for the whole process; bwrap / Landlock tool confinement | |

**Process model:** the default `qwen` is one Node process (TUI + engine + in-process subagents). Shell commands run as PTY children, MCP stdio servers as subprocesses, and optional Agent Team members in tmux/iTerm panes. `qwen serve` turns the same engine into a long-lived daemon that the desktop app, Web Shell, SDKs, and chat channels reach over ACP (HTTP + SSE). The README warns that by default it "listens on loopback without bearer authentication".

## 3. The agent loop

The structure is still Gemini CLI's: the client streams a single model round as a `Turn`, the caller schedules the tool calls the round produced, and the results are sent back as a `ToolResult` message. Interactive mode keeps this split between `use-llm-stream.ts` and `useReactToolScheduler.ts`. Headless and ACP now share `runAgentLoop` (`packages/core/src/core/agent-loop.ts`, added `bafe530a84`, 2026-10-24, "add an experimental shared agent loop and run headless on it").

1. **Admission.** `LlmClient.admitUserPrompt` / `sendMessageStream` (`client.ts`) takes a `SendMessageType`: UserQuery, ToolResult, Retry, Hook, Notification, Teammate, Cron, and others. A UserPromptSubmit hook may add context, which is wrapped in a `<qwen:user-prompt-submit-context>` tag. Steering input typed mid-turn is consumed at continuation points (`takeSteerInput`).
2. **Assembly** (§16). The system instruction is built once per chat by `getMainSessionSystemInstruction`. Per user turn, reminders are prepended in front of the user parts: memory recall, advisor, paused goal, date change, plan mode, arena, output style. MCP/skill/agent deltas and IDE context are drained first.
3. **Budget.** `LlmChat` estimates the upcoming prompt and checks `computeThresholds` (`chatCompressionService.ts`) before sending. Crossing `auto` triggers compression; crossing `hard` forces it and bypasses the 3-strike breaker. Microcompaction clears old tool results.
4. **Sample.** The content generator streams. Retry layers cover transient stream anomalies (`6e59c48834`), status-less upstream errors (`d47fa0202d`), and rate-limit throttling with a countdown (`3fb641ca1a`). XML-style tool calls that a model wrote as plain text are recovered (`xml-tool-call-fallback.ts`, `912f73998a`).
5. **Dispatch.** `CoreToolScheduler` partitions calls into consecutive concurrency-safe batches (`isToolCallConcurrencySafe`) and runs each safe batch with up to `QWEN_CODE_MAX_TOOL_CONCURRENCY` (default 10) calls at once.
6. **Gate.** Permission rules, then PreToolUse hooks, then the approval mode (§6).
7. **Execute → integrate.** Tools run; oversized output is persisted to disk with a `<persisted-output>` preview; PostToolUse/PostToolBatch hooks can add context or stop.
8. **Decide.** `runAgentLoop` returns `completed` when a round has no calls. Other stops are `loop_detected` (LoopDetectionService: `TOOL_CALL_LOOP_THRESHOLD = 5`, `CONTENT_LOOP_THRESHOLD = 10`), `duplicate_provider_call`, `tool_ended_turn`, and `cancelled`. Stop hooks can force further rounds (an in-flight Stop-hook chain tracks at most `MAX_STOP_HOOK_CHAIN_PROMPT_IDS = 32` prompt ids). Gemini CLI's LLM `checkNextSpeaker` ("Please continue.") is still wired in but `skipNextSpeakerCheck` defaults to `true` (`config.ts`; the default arrived with the v0.8.2 sync squash). Goals (`/goal`) can keep a session going until an independent verifier accepts.
9. **Persist.** `ChatRecordingService` appends `<sessionId>.jsonl`, and the background memory tasks run (`runManagedAutoMemoryBackgroundTasks`).

## 4. Tools

`packages/core/src/tools/tool-names.ts` defines about 70 names. The core set is `read_file`, `write_file`, `edit`, `grep_search` (ripgrep), `glob`, `list_directory`, `run_shell_command`, `web_fetch`, `web_search`, `save_memory` / `manage_memory` / `search_memory`, `todo_write` (opt-in, off by default), `agent`, `skill`, `enter_plan_mode`, `exit_plan_mode`, `ask_user_question`, `tool_search`, `tool_call`, `monitor`, `notebook_edit`, `lsp`, `cron_*`, `task_*`, `team_*`, `send_message`, `enter_worktree` / `exit_worktree`, `image_gen`, `advisor`, `workflow`, `exec`, `get_goal` / `update_goal`, and a family of `omni_*` media tools. Many of these names and their semantics match Claude Code's.

- **Edit:** `EditToolParams {file_path, old_string, new_string, replace_all?}`. An exact unique match is required unless `replace_all` is set; on a miss, `normalizeEditStrings` tries whitespace, curly-quote, and Unicode-escape normalization ("Fuzzy Matching Pipeline", `0752a31e1e`, 2025-11-13). Gemini CLI's LLM-based `editCorrector` was deleted in `673854b446` (2025-09-25, "Remove unreliable editCorrector that injects extra escape characters"). Prior-read enforcement lives in `priorReadEnforcement.ts`.
- **Shell:** `run_shell_command {command, is_background, timeout?, description?, directory?}`. A fresh PTY per command via `@lydell/node-pty` (`ShellExecutionService.executeWithPty`), with a child_process fallback; `DEFAULT_FOREGROUND_TIMEOUT_MS = 120000`. Background commands are tracked in `backgroundShellRegistry.ts`, a running foreground command can be promoted to the background, and `monitor` streams `tail -f`-style output back as events.
- **Deferred tools:** a tool constructed with `shouldDefer` is withheld from declarations. The comment in `tools.ts` says this "Mirrors the `shouldDefer` field described in Claude Code's tool framework". `tool_search` (`ecc6828948`, 2026-05-10) reveals schemas; `tool_call` (`70edbf475e`, 2026-09-20, "preserve prompt cache for deferred tools") invokes a revealed tool *through a stable bridge* so the declaration list never changes mid-session. Deferred by default: all MCP tools plus `agent`, `web_fetch`, `web_search`, `monitor`, `lsp`, `cron_*`, `send_message`, worktree tools, `workflow`, and others. `tools.toolSearch.threshold` (default 0) can preload them when they fit a percentage of the window.
- **Code mode:** `tools.codeModeOnly` (experimental, default false; `4ec9f63d0a`, 2026-09-11). Ordinary tools become `tools.<jsName>()` inside an isolated JavaScript `exec`; control tools (`agent`, `ask_user_question`, plan-mode, `send_message`, worktree) stay direct (`code-mode.ts` `DIRECT_ONLY_TOOLS`).
- **Truncation:** `OVERSIZED_TOOL_RESULT_THRESHOLD_CHARS = 30_000` (`tool-result-retention.ts`); previews of `PREVIEW_SIZE_CHARS = 2000` with full output persisted (`truncation.ts`).

## 5. Context engineering

- **Layered system prompt.** `assembleSystemPrompt` (`prompts.ts`) is the single place that orders `base → mediaGuidance → contextFiles → appendPrompt → autoMemory`, "ordered stable → context → volatile". The auto-memory section is "Always last, so a save invalidates the shortest possible cached prompt prefix."
- **Startup prelude instead of system-prompt facts.** `getInitialChatHistory` (`environmentContext.ts`) creates history[0]: one user message whose parts are `<system-reminder>`s for MCP server instructions, `<available_skills>`, the startup environment (date, OS, shell, folder tree), a git snapshot, and the deferred-tools list. The comments give the reasons. The git snapshot moved out of the system prompt because "providers that only cache at the end of the system message (DashScope) would lose the whole system prompt across sessions". Skills moved out of the Skill tool's description because a change there "would bust the whole cache on every skill change".
- **Deltas, never edits.** Mid-session changes to MCP tools, servers, skills, or subagent types, and date changes, arrive as per-turn reminders (`buildChangedMcpToolsReminder`, `buildChangedSkillsReminder`, `buildChangedAgentsReminder`, `buildDateReminder`). All reminder bodies pass through `wrapSystemReminder`, which escapes nested `</system-reminder>` so a hostile MCP tool name cannot break out of the envelope.
- **Prompt surface gating.** At session start a snapshot of declared tool names is taken (`setPromptToolSnapshot`). `gateToolGuidance` and `filterToolCallExamples` drop prompt lines and examples that name undeclared tools (#12032).
- **Compaction** (`chatCompressionService.ts`, redesigned in `a8a6ad2d06`, 2026-05-25). `computeThresholds(window, pct=0.85)` computes `effectiveWindow = window − 20,000` (`SUMMARY_RESERVE = COMPACT_MAX_OUTPUT_TOKENS`), `auto = min(0.85·window, effectiveWindow − 13,000)`, `warn = auto − 20,000`, and `hard = min(window, max(effectiveWindow − 3,000, auto + 3,000))`. **On a 200k window: auto = min(170,000, 167,000) = 167,000 (83.5%), warn 147,000, hard 177,000.** The comments cite Claude Code by constant name: `AUTOCOMPACT_BUFFER` "Matches claude-code's AUTOCOMPACT_BUFFER_TOKENS", `WARN_BUFFER` and `HARD_BUFFER` likewise, and `COMPACT_MAX_OUTPUT_TOKENS` "Mirrors claude-code's MAX_OUTPUT_TOKENS_FOR_SUMMARY". The commit message says it "Replaces the single 70% proportional threshold", which was Gemini CLI's `COMPRESSION_TOKEN_THRESHOLD = 0.7` (still visible at v0.3.4 in `packages/core/src/core/client.ts`). The summary prompt (`getCompressionPrompt`) asks for `<analysis>` then a `<state_snapshot>` "with 9 sub-sections aligned to claude-code's compaction format". `composePostCompactHistory` rebuilds history as [summary (user), "Got it. Thanks for the additional context!" (model), attachments: plan-mode reminder, running-subagent snapshot, up to 5 recent files (`POST_COMPACT_MAX_FILES_TO_RESTORE`, 5,000 tokens each, 50,000 budget) and 3 images]. A retained verbatim tail is kept when the last response is complete. Afterwards the startup prelude is re-generated (`restoreStartupContextAfterCompaction`). Microcompaction (`services/microcompaction/microcompact.ts`) separately replaces old tool results with `[Old tool result content cleared]`.
- **Token defaults:** `DEFAULT_TOKEN_LIMIT = 200_000`, `DEFAULT_OUTPUT_TOKEN_LIMIT = 32_000` (`tokenLimits.ts`); limits can come from a models.dev catalog (`354ae9292d`, 2026-10-02).

## 6. Safety & permissions

- **Approval modes** (`config/approval-mode.ts`): `plan`, `default` (ask), `auto-edit`, `auto`, `yolo`. Despite its name, `default` is not the starting mode: since `389a1f9ceb` (2026-07-15) normal sessions start in `auto`, because asking every time produced "dozens of confirmation prompts per task". Untrusted folders, `--safe-mode` and `--bare` keep asking (`packages/cli/src/config/config.ts`). Plan mode is Claude-Code-style: a long `<system-reminder>` on every user turn plus `exit_plan_mode` to request approval (`getPlanModeSystemReminder`). If the mode changes outside that flow, a one-shot notice says so (`getManualPlanExitSystemReminder`, #7671).
- **Rules:** `PermissionManager` (`permissions/permission-manager.ts`, introduced `eeb4d85785`, 2026-03-04) evaluates allow/ask/deny rules and returns `'default'` when none matches.
- **Auto mode** (`permissions/autoMode.ts`, `1b66f79555`, 2026-05-20): a "three-layer filter". In-workspace Edit/Write are allowed via an acceptEdits fast path; a `SAFE_TOOL_ALLOWLIST` of read-only built-ins (MCP tools intentionally excluded) is allowed; everything else goes to `classifyAction` (`permissions/classifier.ts`), an LLM classifier with its own system prompt (`classifier-prompts/`). Denial tracking falls back to a human prompt; destructive commands and `git commit --amend` get extra checks (`destructive-commands.ts`). The layers only run when the rules returned `'default'`: "user intent takes precedence".
- **Prompt-level rules:** "Denied Tool Calls" forbids reaching a denied action through "shell indirection, generated script, alias, symlink, config change, hook, …"; "Executing actions with care" asks for confirmation before externally visible actions.
- **Sandboxing**, all opt-in:
  - Whole-process (inherited from Gemini CLI): `--sandbox` / `QWEN_SANDBOX` selects `sandbox-exec` (macOS Seatbelt profiles), `docker`, or `podman` (`sandboxConfig.ts`). Seatbelt is the only one picked without asking for containers explicitly.
  - Tool confinement (Qwen): `tools.executionSandbox {backend: auto|bwrap|landlock, filesystem: read-only|workspace-write, network: open|closed}`, settable only in operator scopes ("workspace settings cannot override it"), implemented in `packages/core/src/sandbox/{bwrap,landlock}-*.ts`, with an egress package `packages/network-policy`.
- **Trust:** folder trust gates project-level settings, styles, and LSP servers (`c9839a9442`, 2026-09-19, "require explicit trust for undecided workspaces"). `--safe-mode` and `--bare` strip extensions.

## 7. Extensibility

- **Hooks** (`packages/core/src/hooks`): events include `PreToolUse`, `PostToolUse`, `PostToolUseFailure`, `PostToolBatch`, `Notification`, `UserPromptSubmit`, `UserPromptExpansion`, `SessionStart`, `Stop`, `StopFailure`, `SubagentStart`, `SubagentStop`, `PreCompact`, `PostCompact`, `SessionEnd`, `PermissionRequest`, `PermissionDenied`, and `TodoCreated`. Hook types are command, http, function, and prompt. Command hooks get JSON on stdin, and exit code 2 is a blocking error that uses stderr (`hookRunner.ts`, `isBlockingError`). Event names were explicitly aligned with Claude Code ("align hook event with claude", `44a1da9972`, 2026-02-24), and a source comment still reads "Stop - Right before Claude concludes its response".
- **Skills** (`packages/core/src/skills`, first draft `bd6e16d41b` 2025-12-10): `SKILL.md` folders from `.qwen/skills` and `.agents/skills` (`SKILL_PROVIDER_CONFIG_DIRS`) at user and project level, plus 17 bundled (`skills/bundled`: review, batch, loop, new-app, simplify, stuck, workflow-authoring, …). The `skill` tool loads one. `/learn` and opt-in autoSkill (`f5af7fbf95`, 2026-05-09) let the agent author skills; `/curator` maintains them.
- **Extensions:** Gemini-style extensions remain, and Qwen added installing Gemini CLI and Claude Code extensions (`22504b0a5b` "add extension for gemini and claude", 2026-01-07; `cea97a0107` auto-convert `gemini-extension.json`, 2026-01-27).
- **MCP:** a direct client with a transport pool, OAuth, resources (`read_mcp_resource`), and prompts surfaced as skills/commands. Tools are deferred by default (§4).
- **Overrides:** `QWEN_SYSTEM_MD` replaces the base prompt (inherited from Gemini's `GEMINI_SYSTEM_MD`, upstream `3bf0304e31`, 2025-05-17), `QWEN_WRITE_SYSTEM_MD` dumps it, `QWEN_SYSTEM_IDENTITY_MD` replaces only the identity sentence, `--append-system-prompt` appends, output styles restyle it, and `QWEN_CODE_TOOL_CALL_STYLE` forces an example dialect.
- **LSP** (experimental, opt-in), **SDKs** (TS/Python/Java), and **Computer Use / Browser Use** via MCP.

## 8. Multi-agent

- **Subagents** (`c49e4f6e8a`, 2025-09-02, "subagents phase 1 with file-based configuration system"): Markdown definitions with frontmatter (`subagents/agent-frontmatter-schema.ts`), invoked through the `agent` tool and run in-process as `AgentHeadless` (`agents/runtime/agent-headless.ts`) with their own LlmChat. A subagent's system prompt is its own definition's prompt plus context files and the memory policy (`renderSubagentSystemPrompt`), not the core prompt. Built-ins: `Explore` (read-only search), `statusline-setup`, review agents, and **`claude-code` and `codex` executors**. Since `89da433888` (2026-09-10, "delegate a subagent turn to an external agent over ACP (Claude Code first)") and `642d36e6d8` (2026-09-11, "add Codex executor"), a subagent can be Claude Code via `claude-agent-acp` or the Codex CLI, "using its own authentication and model settings".
- **Fork subagents** (`tools/agent/fork-subagent.ts`) inherit the parent's history for cache reuse; background agents report back as task notifications ("do not read its transcript, predict its findings, or launch a replacement").
- **Agent Teams** (experimental): `team_create`, `send_message`, `task_*`, `team_plan_approval`; backends in `agents/backends` (`InProcessBackend`, `TmuxBackend`, `ITermBackend`).
- **Agent Arena** (`agents/arena`): the same task on multiple models in separate git worktrees, then merge the winner. **Dynamic Workflows** (`workflow` tool): model-written JavaScript that orchestrates agents.

## 9. Memory & persistence

- **Instruction files:** `QWEN.md` and `AGENTS.md` by default (`memory-constants.ts`; AGENTS.md was added as a default in `89a8ce85a0`, 2026-02-28), plus `QWEN.local.md`, discovered globally and up the tree, each wrapped as `--- Context from: <path> ---` (`memory/memoryDiscovery.ts`). Path-scoped rules come from `.qwen/rules/` (`355ac5d54a`, 2026-04-17). `GEMINI.md` was renamed to `QWEN.md` in `4807434d9f` (2025-08-09), and the `## Qwen Added Memories` header descends from Gemini's `save_memory`.
- **Managed auto-memory** (`9e2f63a1ca`, 2026-04-16, "managed auto-memory and auto-dream system"; on by default via `enableManagedAutoMemory ?? true`): typed topic files (`user`, `feedback`, `project`, `reference`) with YAML frontmatter under user, project, and optional team roots, each indexed by a `MEMORY.md` of one-line pointers. Background extraction agents write them, a dream pass consolidates them, and recall is a side query whose results are injected as a reminder. The system section is `buildResidentAutoMemoryPrompt` ("structured" recall mode swaps it once a corpus index is ready). The changing catalog rides as the last part of the outgoing user message (`getAutoMemorySnapshot`). The format follows Claude Code's memory directory design closely, including "**Why:** and **How to apply:** lines"; that is an inference from the wording, not a cited source.
- **Sessions:** JSONL per session, `/resume`, rewind, branch points, session titles, `/recap`. File history and checkpoints back rewinds of edits.

## 10. Surfaces

The terminal TUI (Ink, with an OpenTUI renderer in progress), headless `qwen -p` (text/json/stream-json), ACP over stdio for **Zed** (`packages/zed-extension`, 2026-01-27), **VS Code** (`packages/vscode-ide-companion`, inherited from Gemini's companion `e9d680e8a4`, 2025-07-14, and later cut over to the Web Shell UI), and JetBrains. Beyond those: `qwen serve` daemon with Web Shell (`870bdf2a9d`, 2026-05-13), desktop app (`62e45c567f`, 2026-06-11), IM **channels** starting with Telegram (`3eedc43238`, 2026-03-24, with DM pairing `8753245b5f`), SDKs, a Chrome extension, a managed-agent server, Qwen Live realtime voice, and scheduled tasks (`/loop`, cron tools). The README also advertises `.qwen/skills/qwen-code-claw/SKILL.md` for letting "other agents (Claude, Codex, etc.) delegate coding tasks to Qwen Code via ACP" through `openclaw/acpx`.

## 11. Models & providers

- **Auth types** (`utils/auth-type.ts`): `openai`, `openai-responses`, `qwen-oauth`, `qwen-subscription`, `gemini`, `vertex-ai`, `anthropic`. The default model id is `coder-model` (`utils/default-qwen-model.ts`).
- **OpenAI-compatible layer:** present from the first snapshot (`packages/core/src/core/openaiContentGenerator.ts`, 1,774 lines in `a9d6965bef`), converting Gemini `Content`/`Part` types to Chat Completions. It is still built on `@google/genai` types throughout. It is now a pipeline with per-provider adapters and presets (`providers/presets`: Alibaba Coding Plan / Token Plan / standard, QwenCloud, ModelScope, OpenRouter, DeepSeek, Moonshot, MiniMax, Z.ai, Grok, Requesty, custom).
- **Qwen OAuth:** `ea7dcf8347` (2025-08-08, "add Qwen OAuth integration"; `packages/core/src/qwen/qwenOAuth2.ts`, shared token manager with lock ownership). A discontinued built-in OAuth model was hidden in 2026-07 (`442a697b8a`), and a "Qwen subscription" path for Plus/Pro plans landed on 2026-11-05 (`0cc37bf444`). The repo does not say in one place what happened to any free tier; I did not establish it.
- **Google:** the legacy Google OAuth / Code Assist path and its quota-fallback UI were removed, and Gemini was re-added as one API-key provider (`17129024f4`, 2025-12-19). Anthropic (with Claude-specific reasoning and cache scope handling) and OpenAI Responses (`85ae860cce`, 2026-09-09) were added later.
- **Model-specific prompting:** tool-call examples per family (§16), `systemPromptMappings` per model (`bd0d3479c1`, 2025-07-29), reasoning-effort adapters for DeepSeek/Kimi/Gemini/Anthropic (`core/*-reasoning.ts`), and the XML tool-call text fallback.
- **Self-reported evaluation (README):** SWE-bench Verified 76.40–77.80% across seven Qwen Code versions on one model.

## 12. Evolution

### 12.1 The Gemini CLI fork, from git

**Two roots.** `git rev-list --max-parents=0 HEAD` returns:
- `add233c504`, Taylor Mullen, "Initial commit of Gemini Code CLI": Google's history (authored 2025-04-15, committed 2025-04-17).
- `71f8c070ec`, Binyuan Hui, 2025-06-26, "Initial commit": LICENSE and a 2-line README only. This is the Qwen repository's own root.

**The code arrived as a history-less snapshot.** `a9d6965bef` (koalazf.99, 2025-07-22, "pre-release commit", parent `c5dee4bb17`) adds 485 files (+111,444 lines) in one commit: the Gemini CLI tree plus Qwen changes (`@qwen/qwen-code` 0.0.1-dev1, `QWEN.md`, `openaiContentGenerator.ts`, `OpenAIKeyPrompt.tsx`, `qwen-dark/light` themes, OpenAI logging). It has no upstream parent, so in git terms there is no merge-base for the original fork.

**Which upstream commit was snapshotted?** By diffing `packages/` in `a9d6965bef` against each upstream first-parent commit from 2025-07-14 to 2025-07-17, the nearest tree is upstream **`97cc1e6418` (2025-07-15 09:50 UTC, "Fix: Standardize capitalization for 'Troubleshooting Guide' in README")**, tied with its parent `123c3e7c7f` (packages/ trees identical). The residual is 105 files / ~4,500 changed lines, which is Qwen's own edits. This is an inference from tree similarity (the snapshot predates the v0.1.13 release of 2025-07-19); confidence: inferred.

**Fork-point facts, stated plainly:**
- *Last upstream-only commit before the fork (by tree):* `97cc1e6418`, 2025-07-15.
- *First Qwen-specific commits:* `71f8c070ec` (2025-06-26, repo root, LICENSE/README) and `a9d6965bef` (2025-07-22, first code); then `1f65bcfe5d` (2025-07-23, "update OpenAI API key prompt with Bailian URL") and `01d88eef4d` (2025-07-23, DashScope API instructions).
- *Last upstream-only commit in the repository:* `20b6246dde` (2025-09-06, "chore(release): v0.3.4", gemini-cli-robot).
- *Last sync of any kind:* `eb95c131be` (2025-10-23, "Sync upstream Gemini-CLI v0.8.2 (#838)"), a squash of 644 files (+70,194 / −23,514).

**Syncing after the fork.** Nine syncs, in two styles:

| Date | Commit | Upstream | Style |
|---|---|---|---|
| 2025-08-01 | `b69b2ce376` | tag v0.1.15 (`ed1483b06f`, 2025-07-30) | merge: grafts Google's history into the repo |
| 2025-08-05 | `cd375fefe5` | v0.1.17 (`42a0336876`) | merge |
| 2025-08-13 | `bc92da04e9` | v0.1.18 (`ea96293e16`) | merge |
| 2025-08-18 | `7dbc240847` | v0.1.19 (`5349c4d02b`) | merge |
| 2025-08-20 | `c546d86d44` | v0.1.21 (`2582173982`, 2025-08-14) | merge (PR merged `5cc65697bd`, 08-25) |
| 2025-09-01 | `2572faf726` | v0.2.1 | squash, 292 files |
| 2025-09-10 | `14ea33063f` | v0.3.0 (`76553622f6`) | merge |
| 2025-09-11 | `8bb8660c72` | v0.3.4 (`20b6246dde`) | merge (PR merged `b99de25e38`, 09-17) |
| 2025-10-23 | `eb95c131be` | v0.8.2 | squash, 644 files |

Two upstream merges from April 2025 (`b56d9c8639`, `d3ee91ff92`) are Google's own internal PR merges. After 2025-10-23 there are no sync commits. Later commits mentioning `upstream/main` (`7cda73c89c`, `573c33f68a`) are contributors merging Qwen's own main into their branches. I found no `cherry picked from` trailers referencing gemini-cli. The first Qwen release tag after the last sync, **v0.1.0, is dated 2025-10-27**, which fits the README's "Starting from Qwen Code v0.1, we stopped syncing".

**What upstream did, as visible in this repo (up to v0.3.4 only):** 2,139 upstream-only commits (2,137 non-merge) from 2025-04-15 to 2025-09-06. Upstream milestones visible inside: `.gemini/system.md` override (`3bf0304e31`, 2025-05-17), compression that preserves recent history (`0c70a99b56`, 2025-07-07), the VS Code companion (`e9d680e8a4`, 2025-07-14), and Zed integration over ACP (`761ffc6338`, 2025-07-17; "Zed integration schema upgrade" `d3fda9dafb`, 2025-08-13). The Zed/ACP work postdates the snapshot, so Qwen received it through the v0.1.15+ merges. Anything upstream did after v0.3.4 is visible only as squashed content, and nothing about current upstream is claimed here.

### 12.2 Commits by origin and pace

- Upstream-only: 2,139 commits (17%). Qwen lineage (descendants of `71f8c070ec`): 10,743 commits, 9,929 non-merge plus 814 merges. The v0.2.1 and v0.8.2 squashes put upstream content under Qwen commits, so blame-based counts understate the upstream share.
- Monthly Qwen non-merge commits: 29 (2025-07) → 132 (08) → 90 (09) → 44 (10) → 152 (11) → 379 (12) → 433 (2026-01) → 334 (02) → 608 (03) → 493 (04) → 362 (05) → 764 (06) → 1,312 (07) → 1,074 (08) → 1,181 (09) → 1,443 (10) → 1,097 (11, to the 23rd). The project went from a sync-tracking fork to a team producing over 1,000 commits a month.

### 12.3 What was inherited largely unchanged

- **The turn shape**: `Turn`/`ServerGeminiStreamEvent`-style events (now `LlmEventType`), the UI-side scheduler split, `CoreToolScheduler`'s validate → confirm → execute state machine, `LoopDetectionService` (252 of 2,138 lines still blame to upstream), and the next-speaker checker (87 of 114 lines upstream, but now disabled by default).
- **`@google/genai` as the internal type system**: `Content`, `Part`, `FunctionDeclaration`, and `GenerateContentConfig` are used even when talking to OpenAI or Anthropic.
- **Prompt skeleton**: the `getCoreSystemPrompt` signature and section order (Core Mandates, Primary Workflows / Software Engineering Tasks / New Applications, Operational Guidelines / Tone and Style / Security and Safety Rules, Interaction Details, sandbox section, `# Git Repository`, `# Examples`, `# Final Reminder`). The macOS Seatbelt and "Outside of Sandbox" sections are word for word the 2025-07-22 snapshot text. Yet only 2 of 1,715 lines of today's `prompts.ts` blame to upstream commits.
- **Sandboxing via Seatbelt/Docker/Podman**, `SANDBOX` env conventions, the `.gemini/system.md` override (now `QWEN_SYSTEM_MD`), MCP client roots, `glob`/`ls` tools (`ls.ts` 276 of 386 lines still upstream; `glob.ts` 165 of 453), the `save_memory` header idea, the IDE companion, and ACP for Zed.
- File-level: of the 589 `.ts` files (tests included) under `packages/{core,cli}/src` at v0.3.4, 484 paths still exist but only 30 are byte-identical at HEAD (small utilities such as `injectionParser.ts`, `semantic-colors.ts`, `useBracketedPaste.ts`). By blame, `turn.ts` is 19% upstream, `edit.ts` 29%, `mcp-client.ts` 25%, and `llm-chat.ts` 0% (rewritten under its new name).

### 12.4 What Qwen replaced or added

- **Provider layer:** the OpenAI-compatible generator was in the first snapshot. Then came Qwen OAuth (`ea7dcf8347`, 2025-08-08), OpenRouter (`e27610789f`, 2025-07-31), per-model prompt mappings (`bd0d3479c1`), removal of Google OAuth/Code Assist (`17129024f4`, 2025-12-19), Anthropic, OpenAI Responses (`85ae860cce`, 2026-09-09), the Qwen subscription (`0cc37bf444`, 2026-11-05), and models.dev limits (`354ae9292d`).
- **Tools and prompts for Qwen models:** identity "You are Qwen Code" (`df5c4e8079`, 2025-07-30); per-family tool-call examples (qwen-coder XML, qwen-vl JSON, later Gemma 4) to "avoid malformed tool_calls" (`5f68a8b6b3`, 2025-09-18); the XML tool-call text fallback (`912f73998a`, 2026-08-01); removal of the LLM edit corrector (`673854b446`); and the fuzzy edit pipeline (`0752a31e1e`).
- **Claude-Code-pattern features:** subagents (`c49e4f6e8a`, 2025-09-02), skills (`bd6e16d41b`, 2025-12-10), hooks aligned with Claude's names (`44a1da9972`, 2026-02-24), the permission system (`eeb4d85785`, 2026-03-04), Kind-based parallel batches (`6e29505b08`, 2026-04-13), auto-memory and dream (`9e2f63a1ca`, 2026-04-16), ToolSearch (`ecc6828948`, 2026-05-10), Auto mode with an LLM classifier (`1b66f79555`, 2026-05-20), the three-tier compaction ladder (`a8a6ad2d06`, 2026-05-25), and the stable `tool_call` bridge (`70edbf475e`, 2026-09-20).
- **ACP/IDE/daemon:** the ACP agent moved to `packages/cli/src/acp-integration` (earliest commit there `0a75d85ac9`, 2025-12-03, "Session-Level Conversation History Management"), Zed extension (`d94a163a09`, 2026-01-27), channels (`3eedc43238`, 2026-03-24), `acp-bridge` (`f97cb680a0`, 2026-05-19), `qwen serve` (`870bdf2a9d`, 2026-05-13), desktop (`62e45c567f`), and external-agent executors (`89da433888`, `642d36e6d8`).
- **Renames out of Gemini:** `GEMINI.md`→`QWEN.md` (`4807434d9f`, 2025-08-09), leftover UI strings and env vars (`68295d0bbf`, `bf905dcc17`, 2025-12-10; `0b9164b649`, 2026-02-27), and the identifiers `GeminiClient`/`GeminiChat`→`LlmClient`/`LlmChat` (`983fafd1ed`, 2026-08-28, "rename generic Gemini identifiers to Llm"). Deprecated shims remain (`geminiChat.ts`, `setGeminiMdFilename`).

### 12.5 Milestones

| Date | Commit | Milestone |
|---|---|---|
| 2025-04-15 | `add233c504` | Gemini Code CLI initial commit (Google) |
| 2025-06-26 | `71f8c070ec` | QwenLM repo root (LICENSE/README) |
| 2025-07-22 | `a9d6965bef` | Snapshot of Gemini CLI (nearest upstream `97cc1e6418`, 07-15) + OpenAI-compatible generator |
| 2025-07-30 | `df5c4e8079` | "You are Qwen Code" identity |
| 2025-08-01 | `b69b2ce376` | Merge of gemini-cli v0.1.15 grafts upstream history |
| 2025-08-08 | `ea7dcf8347` | Qwen OAuth |
| 2025-09-02 | `c49e4f6e8a` | File-based subagents |
| 2025-09-11 | `8bb8660c72` | Last upstream merge (v0.3.4) |
| 2025-09-25 | `673854b446` | LLM edit corrector removed |
| 2025-10-23 | `eb95c131be` | Last sync (v0.8.2 squash); v0.1.0 follows on 10-27 |
| 2025-12-19 | `17129024f4` | Google OAuth removed; Gemini becomes one API-key provider |
| 2026-02-24 | `44a1da9972` | Hook events aligned with Claude Code |
| 2026-04-16 | `9e2f63a1ca` | Managed auto-memory + auto-dream |
| 2026-05-13 | `870bdf2a9d` | `qwen serve` daemon |
| 2026-05-20 | `1b66f79555` | Auto approval mode (LLM classifier) |
| 2026-05-25 | `a8a6ad2d06` | Three-tier compaction replaces 70% threshold |
| 2026-07-15 | `389a1f9ceb` | Auto becomes the default approval mode |
| 2026-08-28 | `983fafd1ed` | Gemini identifiers renamed to Llm |
| 2026-09-10/11 | `89da433888`, `642d36e6d8` | Claude Code and Codex as subagent executors |
| 2026-09-11 | `4ec9f63d0a` | CodeModeOnly (exec) |
| 2026-09-20 | `70edbf475e` | Stable tool_call bridge for deferred tools |
| 2026-10-24 | `bafe530a84` | Shared agent loop for headless |

## 13. Distinctive design bets & WHY

1. **Fork Gemini CLI, track it briefly, then diverge.** Evidence: `a9d6965bef`, nine syncs ending with `eb95c131be`, README acknowledgment. Rationale: the snapshot-to-launch window was about a week, so a working agent with Seatbelt, MCP, and IDE plumbing was bought rather than built. The README frames stopping as the start of "independent development as a multi-protocol, multi-platform agent framework". Trade-off: Gemini names lingered for over a year, `@google/genai` types remain the lingua franca, and upstream fixes after v0.8.2 no longer arrive.
2. **Teach each model in its own tool-call dialect.** Evidence: `getToolCallExamples`, `5f68a8b6b3`, `xml-tool-call-fallback.ts`. Rationale: Qwen coder models are trained on XML `<tool_call><function=…>` calls, and showing JSON-style examples produced malformed calls. Trade-off: four example sets to maintain, and unmatched models get none.
3. **Claude Code as the reference design.** Evidence: comments citing Claude Code's compaction constants by name, `shouldDefer` "Mirrors … Claude Code's tool framework", hook names "align … with claude", `<system-reminder>`, `[Old tool result content cleared]`, plan mode, TodoList, Explore and statusline-setup agents. Rationale (inferred): Claude Code's behaviors are what users and agentic models expect, and matching them lets Qwen's models be evaluated on familiar scaffolding. Trade-off: the design follows a competitor's product, and the surface area exploded.
4. **Cache-boundary discipline for providers with coarse caching.** Evidence: `assembleSystemPrompt` layer order, git snapshot and skills in the prelude, `tool_call` bridge, DashScope markers. Rationale (comments): DashScope caches only at the end of the system message, so anything volatile there "would lose the whole system prompt across sessions". Trade-off: the request is spread over three places (system, prelude, per-turn reminders) with hand-maintained order.
5. **One engine, every surface, via ACP.** Evidence: `runAcpAgent`, `runQwenServe`, channels and desktop over ACP, external agents as ACP subagents. Rationale: Gemini CLI's Zed ACP integration generalized into the product's internal bus. Trade-off: the ACP session files are among the largest in the repo (`Session.ts` ~842 KB).
6. **Built-in competitors.** Evidence: the `claude-code` and `codex` built-in agents. Rationale: let the user route a subtask to another vendor's agent "using its own authentication and model settings". Trade-off: behavior of those subagents is outside Qwen's control (Codex: "no messages or resume").

## 14. Teaching excerpts

**(a) The compaction trigger: `packages/core/src/services/chatCompressionService.ts::computeThresholds`**
```ts
const effectiveWindow = Math.max(0, window - SUMMARY_RESERVE);
const proportional = effectivePct * window;
const absoluteCeiling = effectiveWindow - AUTOCOMPACT_BUFFER;
const auto =
  absoluteCeiling > 0
    ? Math.min(proportional, absoluteCeiling)
    : proportional;
```

**(b) Layer order in one function: `packages/core/src/core/prompts.ts::assembleSystemPrompt`**
```ts
export function assembleSystemPrompt(layers: SystemPromptLayers): string {
  return (
    layers.base +
    buildSystemPromptSuffix(layers.mediaGuidance ?? undefined) +
    buildSystemPromptSuffix(layers.contextFiles) +
    buildSystemPromptSuffix(layers.appendPrompt) +
    buildSystemPromptSuffix(layers.autoMemory)
  );
}
```

**(c) Per-family examples: `packages/core/src/core/prompts.ts::getToolCallExamples`**
```ts
if (/qwen[^-]*-coder/i.test(model)) {
  return qwenCoderToolCallExamples;
}
// Match qwen*-vl patterns (e.g., qwen-vl, qwen2-vl, qwen3-vl)
if (/qwen[^-]*-vl/i.test(model)) {
  return qwenVlToolCallExamples;
}
```

**(d) Another vendor's agent as a subagent: `packages/core/src/subagents/builtin-agents.ts`**
```ts
{
  name: 'claude-code',
  description:
    'Delegate to Claude Code through the installed claude-agent-acp adapter, using its own authentication and model settings. Foreground by default.',
  systemPrompt:
    'Complete the delegated task and report the verified result.',
  background: false,
  executor: { kind: 'acp', command: 'claude-agent-acp' },
},
```

## 15. Comparison hooks

| key | value |
|---|---|
| loop_style | Gemini CLI turn shape: one streamed round per `sendMessageStream`, tools scheduled by the caller (UI hook, or shared `runAgentLoop` for headless/ACP), results sent back as a ToolResult turn; loop detection and Stop hooks; LLM next-speaker check inherited but off |
| edit_tool | `edit {file_path, old_string, new_string, replace_all?}`; whitespace/quote/Unicode normalization fallback; LLM corrector removed |
| shell_model | Fresh PTY per command, 120 s default, `is_background` + `monitor`, foreground→background promotion |
| tool_parallelism | Consecutive Read/Search/Fetch + read-only shell + agent calls in parallel batches (≤10) |
| sandbox | Opt-in: Seatbelt/Docker/Podman (inherited) or bwrap/Landlock tool confinement (operator-only) |
| approval_model | Rules → hooks → mode: plan / default / auto-edit / auto (LLM classifier) / yolo |
| compaction_trigger | auto = min(85% window, window − 33k) → 167k of 200k (83.5%); warn −20k; hard; 9-section state snapshot; 5 files + 3 images reattached; microcompaction |
| subagents | In-process Markdown-defined agents; fork, background, teams (tmux/iTerm), arena, workflows; Claude Code and Codex executors |
| mcp | Client; tools deferred behind tool_search + stable tool_call bridge |
| skills | SKILL.md in `.qwen/skills` / `.agents/skills` + 17 bundled; listing in first user message; autoSkill opt-in |
| hooks | Claude-Code-named events, command/http/function/prompt hooks, stdin JSON, exit 2 blocks |
| memory | QWEN.md + AGENTS.md; managed auto-memory with MEMORY.md catalogs, extraction, dream (on by default) |
| surfaces | TUI, headless, ACP (Zed/VS Code/JetBrains), daemon + Web Shell, desktop, SDKs, ~13 chat channels |
| providers | OpenAI-compatible (DashScope and ~10 adapters), OpenAI Responses, Anthropic, Gemini/Vertex, Qwen OAuth/subscription |
| language | TypeScript (~1.28M non-test lines in core+cli) |
| notable_unique_feature | A fork that converged on another vendor's design: Gemini CLI's skeleton re-dressed in Claude Code's conventions, tuned per model family, with Claude Code and Codex callable as built-in subagents |

**Against the other harnesses:**
- **vs Prime Agent (the other fork in this set).** Prime Agent forked Pi with a clean git ancestry (3,981 shared commits, one fork commit) and immediately subtracted Pi's tools for a single REPL. Qwen started from a *history-less snapshot*, grafted upstream history in later through tag merges, kept syncing for three months, and *added* rather than subtracted. Both eventually renamed away the parent's identity: Prime with a Rust port, Qwen with `983fafd1ed`'s Llm rename.
- **vs Claude Code.** Qwen is the clearest case here of *compatible-with / borrowed-idea* toward Claude Code: hook names, `<system-reminder>` injections, deferred tools + ToolSearch, plan mode reminder, Explore/statusline-setup agents, microcompaction stub text, compaction constants cited by name. It diverges in two ways. Its deferred tools are invoked through a separate `tool_call` bridge instead of being re-declared, keeping the tool block byte-stable. And it caters to providers that cache only at the system-message end.
- **vs Codex.** Both have an opt-in JavaScript `exec` code mode and an LLM approval reviewer, but Codex makes code mode the default for current models and sandboxes by default. Qwen keeps a direct tool list and leaves sandboxing opt-in. Qwen also *drives* Codex as a subagent executor.
- **vs Pi / OpenClaw.** Pi stays minimal (no subagents, YOLO); Qwen is the maximal end of the spectrum. OpenClaw and Qwen both reach chat apps, but Qwen's channels front a coding engine rather than a personal-assistant gateway. The README points other agents at `openclaw/acpx` to drive Qwen over ACP.
- **vs Hermes.** Both ship automatic memory with background review. Hermes curates skills on a 10-turn cadence; Qwen's autoSkill is opt-in. Both read AGENTS.md.
- **vs T3 Code.** T3 Code drives agents and owns no loop. Qwen owns a full loop but also drives Claude Code and Codex for single subagent turns, a narrower version of the same idea.

## 16. Request anatomy

The first request of an ordinary interactive session is traced from `LlmClient.startChat` → `getInitialChatHistory` + `getMainSessionSystemInstruction` → `sendMessageStream`. The session is in a git repo with QWEN.md/AGENTS.md, no MCP, default model `coder-model`, Qwen OAuth/DashScope, and auto-memory on. Full block data is in `data/assembly/qwen-code.json`; notes are in `research/assembly/qwen-code.md`.

1. **Tools** (~6k tokens, estimated): declared built-ins plus `tool_search` + `tool_call`. MCP tools and rarely used built-ins (including `agent`) are absent and listed later as deferred. Code mode swaps in `exec`.
2. **System message**, built by `assembleSystemPrompt`:
   - **base** (`getCoreSystemPrompt` lineage): identity "You are Qwen Code, … developed by Alibaba Group" (role varies by interactive/headless/ACP) → Core Mandates → Primary Workflows → Operational Guidelines → Using Your Tools (gated on declared tools) → Interaction Details → sandbox section (none/Seatbelt/container/bwrap/Landlock) → Executing actions with care → `# Git Repository` (git only) → worked examples in the model's dialect (qwen-coder XML by default; none for unmatched models) → Final Reminder + interaction-mode rule. About 4.3k tokens, global.
   - **context files** (QWEN.md/AGENTS.md, `--- Context from: … ---`), session; the Anthropic converter puts its cross-session breakpoint here (`staticSystemPrefix`).
   - **append prompt** (if any).
   - **`# auto memory`** policy, last so a memory save busts only the tail. DashScope marks the end of the system message.
3. **History[0], the startup prelude** (one user message of `<system-reminder>` parts, ordered stable-first): MCP server instructions → `<available_skills>` → "This is the Qwen Code. We are setting up the context for our chat." (date, OS, shell, folder tree) → git status snapshot → deferred-tools list.
4. **The user turn:** [memory recall?, plan-mode reminder?, …] + user text (+ IDE context) + MEMORY.md catalog snapshot as the last part.

**Where it still matches Gemini CLI:** the `getCoreSystemPrompt(userMemory, model, …)` entry point and its section order; the env-var-chosen sandbox section, whose Seatbelt and outside-sandbox text is verbatim; the `# Git Repository` section; a `# Examples` block; a closing `# Final Reminder`; user memory appended after the base; and an opening "We are setting up the context for our chat" user message. **Where it diverged:** identity; rewritten section bodies; per-model example dialects; tool-surface gating; layered order with a volatile tail; the env message as a `<system-reminder>` with no "Got it" model ack (the ack survives only after compaction); skills, git status, and deferred tools in the prelude; and per-turn reminders in Claude Code's style.

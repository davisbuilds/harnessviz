# Qwen Code: proposed entries for shared files

Source: QwenLM/qwen-code at `f4186a3434` (2026-11-23). Every entry is `confidence: "reported"` or `"inferred"`; the parent re-checks before upgrading. Evidence paths and commits belong to the qwen-code repository unless an entry says otherwise. Note that Gemini CLI's own commits (for example `add233c504`) are reachable inside the qwen-code repository, so they are valid qwen-code evidence. Each JSON block marked "validates" was checked against the current `src/data/schema.ts`.

## Timeline milestones (`data/timeline.json`)

Ten entries, in date order. Validates as `Milestone[]`.

```json
[
  { "date": "2025-04-15", "harness": "qwen-code", "kind": "origin", "title": "History begins with Google's 'Initial commit of Gemini Code CLI'", "detail": "Authored 2025-04-15, committed 2025-04-17 by Taylor Mullen. Qwen Code's repository carries Gemini CLI's history from this root; a second root (2025-06-26) holds only Qwen's LICENSE and README.", "evidence": [{ "commit": "add233c504" }, { "commit": "71f8c070ec", "note": "Qwen repository root, 2025-06-26" }], "confidence": "reported" },
  { "date": "2025-07-22", "harness": "qwen-code", "kind": "lineage", "title": "Qwen Code forks Gemini CLI as a history-less 485-file snapshot", "detail": "The 'pre-release commit' adds Gemini CLI's tree plus an OpenAI-compatible content generator and QWEN.md. The nearest upstream tree is 97cc1e6418 (2025-07-15), inferred by diffing packages/ against each upstream commit.", "evidence": [{ "commit": "a9d6965bef" }, { "commit": "97cc1e6418", "note": "nearest upstream tree, inferred" }, { "path": "packages/core/src/core/openaiContentGenerator", "note": "began as one 1,774-line file in the snapshot" }], "confidence": "reported" },
  { "date": "2025-08-01", "harness": "qwen-code", "kind": "lineage", "title": "Merging gemini-cli v0.1.15 grafts Google's history into the repo", "detail": "First of seven upstream tag merges (v0.1.15 to v0.3.4); two more syncs (v0.2.1, v0.8.2) were squashed.", "evidence": [{ "commit": "b69b2ce376" }, { "commit": "8bb8660c72", "note": "last merge, tag v0.3.4, 2025-09-11" }], "confidence": "reported" },
  { "date": "2025-08-08", "harness": "qwen-code", "kind": "feature", "title": "Qwen OAuth sign-in", "evidence": [{ "commit": "ea7dcf8347" }, { "path": "packages/core/src/qwen/qwenOAuth2.ts" }], "confidence": "reported" },
  { "date": "2025-10-23", "harness": "qwen-code", "kind": "lineage", "title": "Last upstream sync (Gemini CLI v0.8.2); v0.1.0 four days later", "detail": "A 644-file squash. The README: 'Starting from Qwen Code v0.1, we stopped syncing with upstream.'", "evidence": [{ "commit": "eb95c131be" }, { "commit": "1577dabf41", "note": "tag v0.1.0, 2025-10-27" }, { "path": "README.md", "note": "Acknowledgments" }], "confidence": "reported" },
  { "date": "2025-12-19", "harness": "qwen-code", "kind": "removal", "title": "Google OAuth and Code Assist removed; Gemini becomes one API-key provider", "evidence": [{ "commit": "17129024f4" }], "confidence": "reported" },
  { "date": "2026-02-24", "harness": "qwen-code", "kind": "feature", "title": "Hook events aligned with Claude Code's names", "evidence": [{ "commit": "44a1da9972" }, { "path": "packages/core/src/hooks/types.ts", "symbol": "HookEventName" }], "confidence": "reported" },
  { "date": "2026-05-25", "harness": "qwen-code", "kind": "reversal", "title": "Gemini's 70% compaction threshold replaced by a Claude-Code-style ladder", "detail": "auto = min(85% of the window, window − 33,000): 167,000 tokens on a 200k window. The buffers are commented as matching Claude Code's compaction constants by name.", "evidence": [{ "commit": "a8a6ad2d06" }, { "path": "packages/core/src/services/chatCompressionService.ts", "symbol": "computeThresholds" }], "confidence": "reported" },
  { "date": "2026-08-28", "harness": "qwen-code", "kind": "rename", "title": "GeminiClient and GeminiChat renamed LlmClient and LlmChat", "evidence": [{ "commit": "983fafd1ed" }, { "path": "packages/core/src/core/geminiChat.ts", "note": "deprecated re-export shim" }], "confidence": "reported" },
  { "date": "2026-09-10", "harness": "qwen-code", "kind": "feature", "title": "Claude Code and Codex become built-in subagent executors", "detail": "A subagent turn can be delegated to Claude Code over ACP (claude-agent-acp) or to the Codex CLI, each with its own auth and models.", "evidence": [{ "commit": "89da433888" }, { "commit": "642d36e6d8", "note": "Codex executor, 2026-09-11" }, { "path": "packages/core/src/subagents/builtin-agents.ts", "symbol": "claude-agent-acp" }], "confidence": "reported" }
]
```

Candidates left out: `qwen serve` daemon (`870bdf2a9d`, 2026-05-13); Auto approval mode with an LLM classifier (`1b66f79555`, 2026-05-20); managed auto-memory and dream (`9e2f63a1ca`, 2026-04-16); LLM edit corrector removed (`673854b446`, 2025-09-25, kind removal); stable `tool_call` bridge for deferred tools (`70edbf475e`, 2026-09-20); CodeModeOnly (`4ec9f63d0a`, 2026-09-11); Qwen subscription auth (`0cc37bf444`, 2026-11-05).

## Lineage edges (`data/lineage.json`)

### Needs a schema extension: external ancestor

The schema only allows harness ids. Proposed shape, with `to` naming an external project:

```json
{ "from": "qwen-code", "to": "gemini-cli", "toName": "Gemini CLI", "toRepository": "https://github.com/google-gemini/gemini-cli", "kind": "forked-from", "date": "2025-07-22", "summary": "Qwen Code began as a history-less snapshot of Gemini CLI (nearest upstream tree 2025-07-15), grafted upstream history in by merging release tags from v0.1.15 to v0.3.4, squash-synced v0.2.1 and v0.8.2, and stopped syncing after 2025-10-23. It kept the turn shape, the tool scheduler, @google/genai types, the prompt skeleton and sandbox text, and the IDE/ACP plumbing.", "evidence": [{ "commit": "a9d6965bef", "note": "snapshot" }, { "commit": "b69b2ce376", "note": "v0.1.15 merge" }, { "commit": "eb95c131be", "note": "last sync, v0.8.2" }, { "path": "README.md", "note": "originally based on Gemini CLI v0.8.2" }], "confidence": "reported" }
```

`20b6246dde` (gemini-cli v0.3.4, 2025-09-06) is the newest upstream-only commit in the repository. The date could also be 2025-07-15 (the snapshotted upstream state) instead of 2025-07-22 (the first Qwen code commit); I used the latter because it is an actual commit in the repo.

### Within the current schema

Validates as `LineageEdge[]`.

```json
[
  { "from": "qwen-code", "to": "claude-code", "kind": "borrowed-idea", "date": "2026-05-25", "summary": "Compaction buffers, the summary output cap, and the nine-section summary format are commented as matching Claude Code by constant name. Deferred tools 'mirror the shouldDefer field described in Claude Code's tool framework', and plan mode, <system-reminder> injections, the Explore and statusline-setup agents, and the '[Old tool result content cleared]' stub follow it too.", "evidence": [{ "path": "packages/core/src/services/chatCompressionService.ts", "symbol": "AUTOCOMPACT_BUFFER" }, { "path": "packages/core/src/tools/tools.ts", "symbol": "shouldDefer" }, { "path": "packages/core/src/core/prompts.ts", "symbol": "claude-code's compaction format" }], "confidence": "reported" },
  { "from": "qwen-code", "to": "claude-code", "kind": "compatible-with", "date": "2026-02-24", "summary": "Hook event names were aligned with Claude Code's (PreToolUse, UserPromptSubmit, Stop, PreCompact, …); command hooks take JSON on stdin and exit code 2 blocks. Claude Code extensions can be installed and converted.", "evidence": [{ "commit": "44a1da9972" }, { "path": "packages/core/src/hooks/hookRunner.ts", "symbol": "isBlockingError" }, { "commit": "22504b0a5b", "note": "add extension for gemini and claude, 2026-01-07" }], "confidence": "reported" },
  { "from": "qwen-code", "to": "claude-code", "kind": "drives", "date": "2026-09-10", "summary": "The built-in claude-code subagent delegates a turn to Claude Code through the claude-agent-acp adapter, using Claude Code's own authentication and model settings.", "evidence": [{ "commit": "89da433888" }, { "path": "packages/core/src/subagents/builtin-agents.ts", "symbol": "claude-agent-acp" }], "confidence": "reported" },
  { "from": "qwen-code", "to": "codex", "kind": "drives", "date": "2026-09-11", "summary": "The built-in codex subagent hands one self-contained task to the installed Codex CLI, foreground by default, with 'no messages or resume'.", "evidence": [{ "commit": "642d36e6d8" }, { "path": "packages/core/src/subagents/builtin-agents.ts", "symbol": "kind: 'codex'" }], "confidence": "reported" }
]
```

Not proposed, for lack of evidence in the right repository: an `openclaw → qwen-code` "drives" edge. Qwen's README points other agents at `openclaw/acpx` to delegate to Qwen Code over ACP, but lineage evidence must belong to `from` (OpenClaw), and I did not check the OpenClaw repo. AGENTS.md support (`89a8ce85a0`, 2026-02-28) is a shared convention rather than compatibility with one harness, so it goes under the theme below.

## Theme instances and counterexamples (`data/themes.json`)

Validates as the `instances` / `counterexamples` item shapes.

```json
{
  "cache-first": { "instances": [
    { "harness": "qwen-code", "how": "One function orders the system prompt stable to volatile; the git snapshot and skill listing moved into the first user message because DashScope caches only at the end of the system message; deferred tools are invoked through a stable tool_call bridge so the tool list never changes.", "evidence": [{ "path": "packages/core/src/core/prompts.ts", "symbol": "assembleSystemPrompt" }, { "path": "packages/core/src/core/client.ts", "symbol": "providers that only cache at the end of the" }, { "commit": "70edbf475e" }] }
  ]},
  "tools-as-code": { "counterexamples": [
    { "harness": "qwen-code", "how": "Keeps a direct tool list by default and manages its size by deferral behind tool_search; an exec code mode exists but is experimental and off by default." }
  ]},
  "model-reviews-model": { "instances": [
    { "harness": "qwen-code", "how": "Auto approval mode passes in-workspace edits and a read-only allowlist, then asks an LLM classifier; explicit ask rules bypass it. Opt-in, not the default mode.", "evidence": [{ "path": "packages/core/src/permissions/autoMode.ts", "symbol": "SAFE_TOOL_ALLOWLIST" }, { "commit": "1b66f79555" }] }
  ]},
  "self-improvement": { "instances": [
    { "harness": "qwen-code", "how": "Managed auto-memory (on by default) extracts typed memories in the background and an auto-dream pass consolidates them; opt-in autoSkill writes project skills.", "evidence": [{ "commit": "9e2f63a1ca" }, { "commit": "f5af7fbf95" }] }
  ]},
  "harness-as-component": { "instances": [
    { "harness": "qwen-code", "how": "Every non-terminal surface (editors, desktop, web shell, chat channels, SDKs) reaches the engine over ACP, and Claude Code and Codex can be called as built-in subagents.", "evidence": [{ "path": "packages/cli/src/acp-integration/acpAgent.ts", "symbol": "runAcpAgent" }, { "path": "packages/core/src/subagents/builtin-agents.ts", "symbol": "claude-agent-acp" }] }
  ]},
  "subtraction": { "counterexamples": [
    { "harness": "qwen-code", "how": "Mostly additive: core and cli grew about 18 times past Gemini CLI v0.3.4 (69,643 to about 1.28 million non-test lines). The removals are few and targeted: the LLM edit corrector, Google OAuth and Code Assist, the standalone webui package." }
  ]},
  "shared-conventions": { "instances": [
    { "harness": "qwen-code", "how": "Loads QWEN.md and AGENTS.md by default, reads skills from .agents/skills, names its hook events after Claude Code's, and installs Gemini CLI and Claude Code extensions.", "evidence": [{ "path": "packages/core/src/utils/memory-constants.ts", "symbol": "AGENT_CONTEXT_FILENAME" }, { "path": "packages/core/src/config/storage.ts", "symbol": "SKILL_PROVIDER_CONFIG_DIRS" }, { "commit": "44a1da9972" }] }
  ]}
}
```

`stream-time-tools`: not determined. I did not trace whether `CoreToolScheduler` starts a call before the stream completes, so neither an instance nor a counterexample is proposed.

## Proposed new theme

**Prompts are tuned per model family.** Validates as `Theme`. The qwen-code instance is reported. The others rest on the existing reports' evidence and are marked as such in each `how`; the parent should re-check them.

```json
{
  "id": "per-model-prompting",
  "title": "Prompts are tuned per model family",
  "claim": "Harnesses that serve open or multiple model families ship model-specific prompt fragments and tool-call formats instead of one universal system prompt.",
  "why": "Models are trained on different tool-call syntaxes and fail in different ways. Showing a Qwen coder model JSON-style calls produced malformed calls; teaching it in its own XML dialect, and parsing that dialect back when it appears as text, is cheaper than retraining.",
  "instances": [
    { "harness": "qwen-code", "how": "Worked examples are rendered in the model's native call syntax (qwen-coder XML, qwen-vl JSON, Gemma 4), chosen by model-id regex; text-only XML calls are recovered into real calls.", "evidence": [{ "path": "packages/core/src/core/prompts.ts", "symbol": "getToolCallExamples" }, { "commit": "5f68a8b6b3" }, { "commit": "912f73998a" }] },
    { "harness": "prime-agent", "how": "Per the Prime Agent report: model_prompts.toml maps model patterns to extra prompt layers, the first rule telling GLM-5.3 to use bash() over subprocess.", "evidence": [{ "commit": "e41c9c4c6", "note": "from the Prime Agent report, not re-checked here" }] }
  ],
  "counterexamples": [
    { "harness": "pi", "how": "One short system prompt for every model; per-model behavior is left to extensions." }
  ]
}
```

The Pi counterexample is inferred from the Pi report's description of a ~550-token prompt; the parent should confirm that Pi has no per-model prompt variants. The opencode proposal mentions per-model prompts becoming plugins (`720f062cd0`), which would be a third instance.

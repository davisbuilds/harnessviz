# opencode: proposed entries for shared files

Source: anomalyco/opencode at `d1f98703ab` (2026-11-23). Every entry is `confidence: "reported"` or `"inferred"`; the parent re-checks before upgrading. Evidence paths and commits belong to the opencode repository unless an entry says otherwise. Each JSON block below was validated against the current `src/data/schema.ts` (`Milestone`, `LineageEdge`, `Theme`).

## Timeline milestones (`data/timeline.json`)

Ten entries, in date order.

```json
[
  { "date": "2025-03-21", "harness": "opencode", "kind": "origin", "title": "termai: Kujtim Hoxha's Go terminal coding agent", "detail": "Go module github.com/kujtimiihoxha/termai, Bubble Tea TUI; 'initial working agent' three days later.", "evidence": [{ "commit": "4b0ea68d7a" }, { "commit": "005b8ac167" }], "confidence": "reported" },
  { "date": "2025-04-16", "harness": "opencode", "kind": "rename", "title": "termai renamed opencode", "detail": "Module becomes github.com/kujtimiihoxha/opencode, then github.com/opencode-ai/opencode on 2025-04-24.", "evidence": [{ "commit": "cc07f7a186" }, { "commit": "b106787a50" }], "confidence": "reported" },
  { "date": "2025-05-13", "harness": "opencode", "kind": "lineage", "title": "Module moves to sst/opencode; the original author's commits stop", "detail": "Kujtim Hoxha's last commit is 2025-05-01. PR numbers drop from #158 to #18 on 2025-05-16. From outside the repo: the opencode-ai Go code continued at Charm as Crush.", "evidence": [{ "commit": "2391e338b4" }, { "commit": "a61b2026eb", "note": "last commit by the original author" }, { "commit": "623d132772", "note": "first low PR number (#18)" }], "confidence": "reported" },
  { "date": "2025-05-17", "harness": "opencode", "kind": "rewrite", "title": "TypeScript rewrite starts as a server; Go becomes its TUI client", "detail": "js/src/server/server.ts is in the first commit. The Go TUI gets a generated OpenAPI client the next day, the Go agent is deleted on 05-29, and on 05-30 js/ becomes packages/opencode and the Go code packages/tui.", "evidence": [{ "commit": "a34d020bc6" }, { "commit": "99af6146d5" }, { "commit": "37c0c1f358" }, { "commit": "f3da73553c" }], "confidence": "reported" },
  { "date": "2025-10-31", "harness": "opencode", "kind": "rewrite", "title": "OpenTUI TypeScript TUI and v1.0.0; Go deleted two days later", "evidence": [{ "commit": "96bdeb3c7b" }, { "commit": "b9a39b816c" }, { "commit": "f68374ad22", "note": "DELETE GO BUBBLETEA, 2025-11-02, -28,760 lines" }], "confidence": "reported" },
  { "date": "2026-01-02", "harness": "opencode", "kind": "rename", "title": "Repository references move from sst/opencode to anomalyco/opencode", "evidence": [{ "commit": "3c41e4e8f1" }], "confidence": "reported" },
  { "date": "2026-06-03", "harness": "opencode", "kind": "rewrite", "title": "V2 durable session runtime; v1 package removed 07-20", "detail": "Event-sourced inbox, per-Step reload, durable tool calls and write-ahead recovery, in packages/core. The v1 packages/opencode left the dev branch on 2026-07-20; v1 releases continue from a separate line.", "evidence": [{ "commit": "76ee87ead8" }, { "commit": "44b6938b2a" }, { "path": "specs/v2/session.md" }], "confidence": "reported" },
  { "date": "2026-07-26", "harness": "opencode", "kind": "feature", "title": "MCP tools default to Code Mode behind `execute`", "detail": "Experimental codemode was added and reverted on 2026-07-02. The catalog moved into instructions on 07-21, and an opt-out followed. The interpreter is opencode's own psychoscript.", "evidence": [{ "commit": "8db7487c89" }, { "commit": "7ec1b6e580" }, { "path": "packages/core/src/tool/mcp.ts", "symbol": "codemode: tool.codemode !== false" }], "confidence": "reported" },
  { "date": "2026-09-11", "harness": "opencode", "kind": "release", "title": "opencode v2.0.0 under the @opencode npm scope", "detail": "The scope moved from @opencode-ai to @opencode on 2026-09-07.", "evidence": [{ "commit": "63f7ceecbe" }, { "commit": "a5312e169b" }], "confidence": "reported" },
  { "date": "2026-10-30", "harness": "opencode", "kind": "feature", "title": "Claude Code becomes a model provider behind opencode's tools", "detail": "Claude Agent provider: runs the user's claude binary through the Agent SDK with Claude Code's own tools, CLAUDE.md, hooks, compaction and memory turned off.", "evidence": [{ "commit": "f29e281322" }, { "path": "specs/v2/claude-agent-provider.md" }], "confidence": "reported" }
]
```

Candidates I left out: Tauri desktop to Electron (`6f82b321d8` 2025-11-22, `5cf235fa6c` 2026-03-04, Tauri removed `b4147c8d08` 2026-05-05); session sharing retired (`9e68770074`, 2026-10-15, kind removal); per-model prompts become plugins (`720f062cd0`, 2026-07-15); Rust native client (`6b1df0cceb`, 2026-11-22).

## Lineage edges (`data/lineage.json`)

Edges within the current schema:

```json
[
  { "from": "opencode", "to": "claude-code", "kind": "drives", "date": "2026-10-30", "summary": "The Claude Agent provider runs the user's claude binary through Anthropic's Agent SDK as a model provider. Claude Code's tools, settings, hooks, compaction and memory are off, and Claude gets opencode's tools over MCP so permissions and history stay opencode's.", "evidence": [{ "commit": "f29e281322" }, { "path": "packages/core/src/plugin/provider/claude-agent" }, { "path": "specs/v2/claude-agent-provider.md" }], "confidence": "reported" },
  { "from": "opencode", "to": "claude-code", "kind": "compatible-with", "date": null, "summary": "Reads CLAUDE.md where no AGENTS.md exists, ~/.claude/CLAUDE.md when the global AGENTS.md is missing, and skills from .claude/skills.", "evidence": [{ "path": "packages/core/src/instruction-discovery.ts", "symbol": "preferAgents" }, { "path": "packages/core/src/config/plugin/compatibility.ts" }], "confidence": "reported" },
  { "from": "opencode", "to": "codex", "kind": "borrowed-idea", "date": "2026-01-17", "summary": "GPT-5+ models edit with a patch tool in Codex's *** Begin Patch / *** Update File envelope, sent as grammar-constrained freeform input since 2026-11-10. The commit calls it an apply_patch tool; the repo does not cite Codex by name for it.", "evidence": [{ "commit": "b7ad6bd839" }, { "path": "packages/core/src/tool/patch-grammar.txt" }, { "path": "packages/core/src/tool/model-policy.ts", "symbol": "usesPatch" }], "confidence": "inferred" },
  { "from": "opencode", "to": "codex", "kind": "compatible-with", "date": null, "summary": "The ChatGPT-subscription provider mirrors the Codex client's session headers, because ChatGPT derives prompt-cache affinity from them.", "evidence": [{ "path": "packages/core/src/plugin/provider/chatgpt.ts", "symbol": "Mirror the Codex client's session headers" }], "confidence": "reported" },
  { "from": "t3code", "to": "opencode", "kind": "drives", "date": "2026-04-18", "summary": "T3 Code drives opencode's HTTP+SSE server through its SDK: 1.x runs one server per thread, 2.x one per instance, with per-thread MCP entries and permission rules.", "evidence": [{ "commit": "ce94feeea1", "note": "T3 Code repository: OpenCode provider (#1758)" }, { "path": "packages/provider-opencode/src/server/adapter.ts", "note": "T3 Code repository" }], "confidence": "reported" }
]
```

The `t3code → opencode` evidence comes from the T3 Code report, so it belongs to the T3 repo (lineage evidence follows `from`). It probably replaces nothing existing; `data/lineage.json` has no opencode edge today.

**External project (needs a schema extension).** Crush is not in `HARNESS_IDS`. Proposed shape, with fields matching `LineageEdge` except that `to` is an external node:

```json
{ "from": "opencode", "to": { "external": "Crush", "maker": "Charm", "repository": "https://github.com/charmbracelet/crush" }, "kind": "forked-from", "date": "2025-05-01", "summary": "Shared Go ancestor. Up to Kujtim Hoxha's last commit here (2025-05-01) the opencode history is the Go codebase that, per outside sources, continued at Charm as Crush. opencode's line then moved to sst/opencode and was rewritten in TypeScript. The repository never mentions Crush.", "evidence": [{ "commit": "a61b2026eb", "note": "last commit by the original author in this repo" }, { "commit": "b106787a50", "note": "module github.com/opencode-ai/opencode" }, { "commit": "2391e338b4", "note": "module github.com/sst/opencode" }], "confidence": "inferred" }
```

Strictly this is two siblings of a common ancestor rather than "opencode forked from Crush". A `shares-ancestor` kind, or a `kind: "forked-from"` edge from Crush to an external "opencode-ai/opencode (Go)" node, would describe it more honestly. The date is approximate; the repo shows only when the original author stopped committing.

## Theme instances and counterexamples (`data/themes.json`)

Each item is the object to add to the named theme's `instances` or `counterexamples` array.

```json
{
  "cache-first": { "instances": [{ "harness": "opencode", "how": "Instruction sources are hashed and frozen per epoch, ordered most-shared first. Changes arrive as chronological system messages, plan mode is a message just before the prompt, the final capped Step keeps tools with toolChoice none, and image cuts are quantized so the replaced prefix rarely moves.", "evidence": [{ "path": "packages/core/src/session/context.ts", "symbol": "Instructions.combine" }, { "path": "packages/core/src/plugin/plan.ts", "symbol": "lastReminder" }, { "path": "packages/core/src/session/model-request.ts", "symbol": "boundImages" }] }] },
  "tools-as-code": { "instances": [{ "harness": "opencode", "how": "MCP tools and secondary built-ins default to Code Mode: listed in an instruction catalog and called from model-written JavaScript in `execute`, run by opencode's own pure interpreter rather than an isolate.", "evidence": [{ "path": "packages/core/src/tool/runtime.ts", "symbol": "defaultCodeMode" }, { "path": "packages/codemode/README.md", "symbol": "psychoscript" }] }] },
  "model-reviews-model": { "counterexamples": [{ "harness": "opencode", "how": "Rules and a human only: allow/deny/ask with last-match-wins, unmatched requests ask, and a permission.evaluate plugin hook where a reviewer could be added. There is no built-in LLM reviewer, and the default agent allows almost everything." }] },
  "self-improvement": { "instances": [{ "harness": "opencode", "how": "Flag-gated and off in release builds: home_memory gives home-folder sessions a memory, docs and scripts workspace. A daily unattended session reads that day's transcripts and updates, prunes and reorganizes it, and with project_overlay writes skills.", "evidence": [{ "path": "packages/core/src/plugin/home-memory.ts", "symbol": "Daily memory maintenance" }, { "path": "packages/schema/src/config/flag.ts", "symbol": "home_memory" }] }] },
  "harness-as-component": { "instances": [{ "harness": "opencode", "how": "The loop lives in a background HTTP+SSE service; the TUI, desktop, web, ACP bridge and an in-memory SDK are all clients. T3 Code drives it as a provider, and opencode in turn drives Claude Code as a model provider.", "evidence": [{ "path": "packages/client/src/service.ts", "symbol": "serve --service" }, { "path": "packages/sdk/README.md", "symbol": "no listener" }, { "commit": "f29e281322" }] }] },
  "stream-time-tools": { "instances": [{ "harness": "opencode", "how": "Each complete local tool-call event is published and its execution forked inside the stream consumer, so tools run while the model is still streaming, all concurrently.", "evidence": [{ "path": "packages/core/src/session/runner/step.ts", "symbol": "Effect.forkScoped" }] }] },
  "subtraction": { "instances": [{ "harness": "opencode", "how": "The Go agent was deleted (2025-05), then the Go TUI (2025-11), the Tauri desktop (2026-05), the whole v1 package (2026-07) and session sharing (2026-10). Per-model prompts shrank: v1's 5.5 KB Anthropic prompt became a 300-byte append to a 1 KB base, and the beast, gemini and codex prompts are gone.", "evidence": [{ "commit": "f68374ad22" }, { "commit": "44b6938b2a" }, { "commit": "9e68770074" }, { "path": "packages/core/src/session/runner/prompt/system.txt" }] }] },
  "shared-conventions": { "instances": [{ "harness": "opencode", "how": "Reads AGENTS.md with CLAUDE.md as a fallback, ~/.claude/CLAUDE.md, and SKILL.md folders under .claude/skills and .agents/skills. It also speaks ACP and adopts Codex's patch envelope for GPT models.", "evidence": [{ "path": "packages/core/src/instruction-discovery.ts", "symbol": "preferAgents" }, { "path": "packages/core/src/config/discovery.ts" }] }] }
}
```

## New themes

### 1. Durable sessions: the conversation is an event log

Validated as a `Theme` object. The T3 Code and Pi evidence paths are cited from their reports and belong to those repositories; they need the parent's re-check.

```json
{
  "id": "durable-sessions",
  "title": "Sessions are becoming durable event logs",
  "claim": "Instead of an in-memory loop that writes a transcript, harnesses commit input, tool calls and side effects as durable events first, then rebuild what the model sees from projections, so a crash, restart, or second client can resume the same run.",
  "why": "Steering from several clients, phone approvals, and long background work all need state that survives the process. Committing before acting makes retries idempotent and recovery explicit, at the price of projection complexity and no exactly-once guarantees.",
  "instances": [
    { "harness": "opencode", "how": "Prompts enter a durable inbox before execution; every tool call is durable before side effects; each Step reloads projected history; write-ahead execution claims resume interrupted sessions and fail orphaned tool calls on startup.", "evidence": [{ "path": "specs/v2/session.md", "symbol": "write-ahead claim" }, { "path": "packages/core/src/session/runner/llm.ts", "symbol": "settleStaleToolCalls" }] },
    { "harness": "t3code", "how": "A pure decider emits events committed with projections, a command receipt and outbox rows in one SQLite transaction; side effects run only after commit.", "evidence": [{ "path": "apps/server/src/orchestration-v2/EventSink.ts", "note": "from the T3 Code report" }] },
    { "harness": "pi", "how": "The pi-durable runtime commits every entry, task checkpoint and document atomically before showing it; after a crash the run resumes and an in-flight model request counts as a failed attempt.", "evidence": [{ "path": "packages/durable", "note": "from the Pi report" }] }
  ],
  "counterexamples": []
}
```

I don't know of a deliberate counterexample. Claude Code and Codex persist append-only transcripts and resume from them, but neither, as far as the reports say, commits intent before execution. The parent could decide whether that is a counterexample or just a weaker instance.

### 2. Candidate (needs a second instance checked): the model's family picks the prompt and the edit tool

opencode keys both `system[0]` (`plugin/optimize.ts`) and edit versus patch (`tool/model-policy.ts`, `usesPatch`) on the model ID. The Hermes data says Hermes offers "V4A patches for OpenAI-family models only". Qwen Code and Codex have model-family prompt files too, according to their data, but I did not check those sources. If two instances hold up, a theme like "Harnesses adapt their prompt and tools to the model's training" would capture it. I have not written it as validated JSON because I can cite only opencode's evidence myself.

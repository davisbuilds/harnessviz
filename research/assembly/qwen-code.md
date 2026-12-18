# Qwen Code: request anatomy notes

Source: [QwenLM/qwen-code](https://github.com/QwenLM/qwen-code) at `f4186a3434` (2026-11-23). Basis: source only; no captured request. Data: `data/assembly/qwen-code.json`.

## How the assembly was traced

Entry: `LlmClient.startChat` (`packages/core/src/core/client.ts`) runs once per chat, again after `/clear`, and on the compression path.

1. `toolRegistry.warmAll()`, deferred-tool reveal for resumed history, `preloadDeferredToolsWithinBudget` (threshold 0 by default, so a no-op), and `resolveDeferredToolsForReminder`.
2. A snapshot of declared tool names, `setPromptToolSnapshot`. The prompt builder uses it to drop guidance lines and examples for undeclared tools.
3. `getInitialChatHistory` (`packages/core/src/core/environmentContext.ts`) builds history[0]: one `user` Content with parts, in this order:
   `buildMcpServerInstructionsReminder` → `buildAvailableSkillsReminder` → `buildStartupContextReminder` (`getEnvironmentContext`) → git status (`getCachedGitStatus`) → `buildDeferredToolsReminder`.
   The comment explains the order: "Stable parts first … Deferred-tools is last because progressive MCP discovery can change it."
4. `getMainSessionSystemInstruction` → `getMainSessionBaseSystemPrompt` → `getCoreSystemPrompt` → `buildDefaultBasePrompt`, then `assembleSystemPrompt({base, mediaGuidance, contextFiles, appendPrompt, autoMemory})`. It records `setStaticSystemPrefix` (everything before autoMemory), which the Anthropic converter uses to split the system text into two cache-marked blocks.
5. `new LlmChat(config, {systemInstruction}, history)`, then the SessionStart hook (its additional context is applied to the chat), then `setTools()` → tool declarations.
6. On the first user turn, `sendMessageStream` (client.ts) prepends `systemReminders` to the request in this order: memory recall (unshifted first), advisor, paused goal, date (absent on turn one because the prelude carries it), plan mode, arena, and output style. IDE context is merged into the first text part of the prompt. `LlmChat` then appends the MEMORY.md catalog snapshot (`getAutoMemorySnapshot` / `appendAutoMemorySnapshot` in `packages/core/src/memory/request-context.ts`) as the last part of the outgoing user content.
7. Provider shaping. For the default Qwen OAuth, `QwenContentGenerator` uses `DashScopeOpenAICompatibleProvider`, whose `addDashScopeCacheControl` puts `cache_control` on the system message and, in `'all'` mode, on the last stable message. Tools get no marker: "the system marker already covers them (they render first)". For Anthropic, `buildSystemWithCacheControl` splits at `staticSystemPrefix` and the last tool gets a marker.

Subagents: `AgentCore` (`packages/core/src/agents/runtime/agent-core.ts`) calls `getInitialChatHistory` with `includeDeferredToolsReminder: false` and skills only if the agent has the Skill tool. Its system prompt is `renderSubagentSystemPrompt`: the agent definition's own prompt, non-interactive rules, context files, and the auto-memory policy. The core prompt is not used.

## Lineage: what still matches Gemini CLI's getCoreSystemPrompt

Compared against upstream v0.3.4 (`20b6246dde`, `packages/core/src/core/prompts.ts`), the last upstream tree in this repo:

- **Same:** the function name and first parameter (`getCoreSystemPrompt(userMemory?, …)`); the system-md override (`GEMINI_SYSTEM_MD` became `QWEN_SYSTEM_MD`, plus `QWEN_WRITE_SYSTEM_MD`); and the section order: Core Mandates → Primary Workflows (Software Engineering Tasks, New Applications) → Operational Guidelines (Tone and Style, Security and Safety Rules) → tool section → Interaction Details (Help Command, Feedback) → sandbox section chosen from `process.env.SANDBOX` → `# Git Repository` (via `isGitRepository(process.cwd())`) → `# Examples (Illustrating Tone and Workflow)` → `# Final Reminder`. Several bullet titles carry over (Conventions, Libraries/Frameworks, Comments, Proactiveness, Confirm Ambiguity/Expansion, Do Not revert changes, Explain Critical Commands, Security First, Interactive Commands). The macOS Seatbelt and Outside of Sandbox texts match the 2025-07-22 snapshot word for word, including its "macos seatbelt … MacOS Seatbelt" spelling. Context files are still appended after the base.
- **Also inherited:** the opening environment message. Gemini's was "This is the Gemini CLI. We are setting up the context for our chat." followed by a model "Got it. Thanks for the context!". Qwen's reads "This is the Qwen Code. We are setting up the context for our chat." (`getEnvironmentContext`). The ack pair is gone; `getStartupContextLength` still recognizes the "legacy ack-pair prelude" in old sessions. A "Got it. Thanks for the additional context!" ack survives only after a compaction summary. That ack is itself Gemini's: the same text follows the compression summary in v0.3.4's `client.ts`.
- **Diverged:**
  - identity ("You are Qwen Code, … developed by Alibaba Group", from `df5c4e8079`, 2025-07-30), with an interaction-mode role and a replaceable identity file;
  - nearly all bullet text (only 2 of 1,715 lines of today's file blame to upstream);
  - "## Tool Usage" became "## Using Your Tools", gated by the declared-tool snapshot;
  - Gemini's "Minimal Output: fewer than 3 lines" and "Remembering Facts" rules are gone;
  - new sections: Executing actions with care, Task Management (todo_write opt-in), bwrap/Landlock/kernel sandbox variants, and Git as Source of Truth;
  - examples per model family;
  - the layered assembly with a volatile auto-memory tail.

## What did not fit the schema

- **The tools/system order depends on the provider.** On DashScope (OpenAI Chat Completions) tools are a separate field; the code comments describe a tools → system → messages cache prefix. I placed tools first.
- **Cache markers depend on the provider.** I flagged `final-reminder`, `context-files`, and `auto-memory-policy`, so with a shared breakpoint group the marker lands after whichever is last present: DashScope's end-of-system marker. Anthropic's separate breakpoint after the static prefix (after context files, before auto-memory) and its last-tool marker cannot be shown at the same time. The DashScope conversation anchor on the last stable message is not flagged, because I did not confirm that `'all'` is the default `cacheControl` mode for Qwen OAuth.
- **MCP tool schemas have no block.** They are deferred by default (`mcp-tool.ts` passes `true, // shouldDefer`), so in a default session they appear only as names in `prelude-deferred-tools`. A server with `alwaysLoadTools`, or `tools.toolSearch.enabled: false`, would add schemas to the tools block; I modeled neither as a toggle.
- **Sandbox is not mapped to the generic `sandboxed`.** It has four "on" values (seatbelt, container, bwrap, landlock) and `genericValue` takes one. The parent may want to map it to `seatbelt` or extend the schema.
- **The prelude and the first prompt are two consecutive user Contents.** Whether a provider converter merges them was not traced.
- **Skills have no toggle.** 17 bundled skills (`packages/core/src/skills/bundled`) mean the `<available_skills>` block is present whenever the Skill tool is registered.

## Token basis

Estimates are characters ÷ 4 of source text. The prompt test snapshot (`packages/core/src/core/__snapshots__/prompts.test.ts.snap`) gives cross-checks: the base prompt without git is about 13.1k chars (~3,300 tokens), with git about 14.9k, and qwen3-coder with examples about 15.7k. My per-block sum (~4,300 tokens incl. git + qwen-coder examples) is a little higher than that snapshot (~3,900), so treat the base blocks as ±20%. **The built-in tools block (6,000) is the weakest number:** I did not sum the tool descriptions. A captured request would settle it.

## Surprises worth a callout

1. **No examples for non-Qwen models.** `getToolCallExamples` returns `''` unless the model id matches qwen-coder, qwen-vl, coder-model, or gemma4, or `QWEN_CODE_TOOL_CALL_STYLE` is set. Claude or GPT sessions get no worked examples, while the default `coder-model` gets XML `<tool_call><function=…>` examples.
2. **The git snapshot was moved out of the system prompt on purpose.** "providers that only cache at the end of the system message (DashScope) would lose the whole system prompt across sessions."
3. **The skills listing was moved out of the Skill tool description**, because that sits "at the front of the tools→system→messages cache prefix and would bust the whole cache on every skill change".
4. **Deferred tools are called through a `tool_call` bridge** rather than re-declared, so the tools block never changes mid-session (`70edbf475e`).
5. **Reminder envelopes are escape-hardened.** `wrapSystemReminder` escapes nested `</system-reminder>` so MCP-supplied names cannot break out.
6. **The auto-memory section is deliberately the last system layer**, and the changing MEMORY.md catalog rides at the very end of the user message, outside the cached system prompt.

## Open questions

- The actual size of the tools block in a default Qwen OAuth session.
- Whether DashScope `cacheControl` is `'all'` or `'system_only'` by default for Qwen OAuth (`resolveCacheControl`).
- Whether the managed memory recall usually lands in time to be included on the first turn, or only from later turns.
- How the OpenAI converter serializes two consecutive user Contents (prelude + prompt).

# Pi: request anatomy notes

Source: earendil-works/pi at `a9878e136f5576c2ffd00c6ff054c9cd07a4b277` (the ref in `data/harnesses/pi.json`). Basis: source reading only, with no captured request. The tokens are chars ÷ 4 of text rendered from source with default options.

## How I traced it

- **Prompt options.** `AgentSession._rebuildSystemPrompt` (`packages/coding-agent/src/core/agent-session.ts`) collects the custom prompt (SYSTEM.md), the append prompt, skills, context files, the tool snippets and the tool guidelines into `normalizeBuildSystemPromptOptions`.
- **Per run.** `_prepareRun` calls `emitBeforeAgentStart`, where extensions can edit `systemPromptOptions.sections`. The MCP extension uses this hook to set `mcp_servers`. `_preparePromptAndToolLoadout` then diffs `buildSystemPromptSections(options)` against the sections replayed from the transcript (`getCurrentSystemMessage`).
  - On the first prompt there is nothing to replay, so the patch contains every section and becomes the leading `SystemMessage{sections}`.
- **Tools.** `declareToolChanges` (`packages/agent/src/agent-loop.ts`) attaches `toolsAdded` to that same system message, so the transcript records the initial loadout.
- **Wire request.** `buildParams` (`packages/ai/src/api/anthropic-messages.ts`) builds the request:
  - `system` is `getSystemMessageText(initialSystemMessage)`. The sections are joined with blank lines into **one text block** with `cache_control`.
  - `tools` is `convertTools(initialTools)`, with `cache_control` on the last tool, followed by `DEFERRED_TOOL_PLACEHOLDER` when `nativeToolChanges` applies.
  - `messages` comes from `convertMessages`: `cache_control` goes on the last user or system message, and `insertThinkingLevelMessages` adds effort markers after it.
- **Block order.** Blocks are in Anthropic's cache-prefix order (tools → system → messages), because that is the order the breakpoints are measured in.

## Token arithmetic (default: 4 tools, no AGENTS.md)

| Section | chars | tokens |
|---|---|---|
| preamble | 126 | 32 |
| `<tools>` | 274 | 68 |
| `<rules>` (8 bullets) | 589 | 147 |
| `<docs>` (one assumed ~55-char install path) | 1,239 | 310 |
| `<cwd>` | 40 | 10 |
| **system text** | **2,276** | **~570 (289 words)** |
| 4 tool schemas as sent (strict, JSON) | 3,047 | ~760 (read 180, bash 145, edit 316, write 117) |
| deferred placeholder | | ~50 |

- **Total fixed overhead: about 1,380 tokens** before AGENTS.md and the user's message. This matches the report's ~550-token system prompt.
- The `<docs>` block is 54% of the system text, and its size varies with the install path.
- The search tools (grep/find/ls) add about 510 tokens of schemas.
- Skills cost about 80 tokens of framing plus about 70 per skill.
- With MCP enabled, the cost is the codemode tool (about 1,200 tokens, which I inferred: about 350 of intro and globals plus the inlined built-in tool sections, capped by `inlineBudget` 3,000) plus `<mcp_servers>` (at most 4,096 chars).

## Cache breakpoints (Anthropic)

- On an API key Pi sets three breakpoints: on the last tool, on the end of the system text, and on the last user message.
- With OAuth there is a fourth, a separate `cache_control` on the "You are Claude Code…" identity block. That uses Anthropic's maximum of four.
- The breakpoint flags rely on breakpoint groups (one group name per marker):
  - Tools: `builtin-tools` and `codemode-tool`. Codemode is appended last when MCP activates it.
  - System: `cwd-section` and `mcp-servers-section`. `<mcp_servers>` is an extension section rendered after `<cwd>`.
- The placeholder tool sits after the tools breakpoint and before the system breakpoint. It is always the same bytes, so it is still inside the cached prefix of the system marker.
- Effort markers come after the last breakpoint, which is why they are `uncached`. The top-level `output_config.effort` is pinned to `"low"`, so a change of effort never touches the cached prefix.

## Corrections to the report

1. **`.pi/SYSTEM.md` replaces more than the preamble.** When `customPrompt` is set, `buildSystemPromptSections` skips `tools`, `rules` and `docs` entirely (`if (customPrompt) { preamble = customPrompt } else { …tools, rules, docs… }`). The report says "`.pi/SYSTEM.md` replaces the preamble". In fact SYSTEM.md replaces the whole default prefix. `addendum`, `project_context`, `skills`, `cwd` and the extension sections still render. Project SYSTEM.md is honoured only in a trusted project; the global one always is.
2. The report's `before_agent_start` "force a whole prompt" is real, but it is a *projection*. The transcript keeps the structured sections, and `_installAgentForcedPromptProjection` swaps in the forced text at request time. It is not modelled as a toggle (see below).
3. Not in the report:
   - the OAuth identity block and its fourth breakpoint;
   - the deferred placeholder tool;
   - effort markers;
   - the fact that `<docs>` is the largest section.

## What the schema couldn't express

- **Provider-dependent channel and cache layout.**
  - On OpenAI Responses with `supportsAdditionalTools`, tools are not top-level. They ride an `additional_tools` input item at the head, and later changes ride later items.
  - On "other" APIs, all system messages are collapsed into the head, so a section patch rewrites the prefix.
  - The `provider` toggle gates the placeholder, the identity block, effort markers and the injection channel. However, `builtin-tools` stays `channel: tools` in every variant, and there is no per-variant channel field.
- **Breakpoints that exist only on Anthropic.** `cacheBreakpoint` can't be conditioned on a toggle. On OpenAI the same blocks have no explicit markers, only `prompt_cache_key` session caching.
- **Forced prompt** (`before_agent_start` returning `systemPrompt`). This is a third prompt state alongside default and SYSTEM.md: the sections are replaced wholesale on the wire only. I left it out to keep `custom_system_prompt` boolean and generic.
- **`git_repo` has no effect.** Pi injects no git status or branch. Git matters only for worktree shadowing in AGENTS.md discovery (`findShadowedContextFile`). So there is no `git_repo` toggle, and the page should show Pi as unaffected.
- **No plan mode or subagents, by design.** There is no toggle for either.
- **Section patches vs. tool changes on non-Anthropic APIs.** Both become the `collapsed-head` injection. Its channel is really "the head is rewritten", which is not an append.

## Surprises worth a callout

- **The prompt is in the transcript.** The system prompt and tool loadout are a `SystemMessage` entry in the JSONL session, not hidden request state. That one decision is what makes the following possible:
  - patches;
  - restoring the tool loadout on resume (`_restoreToolsFromTranscript`);
  - compaction snapshots.
- **Native `tool_addition`/`tool_removal`.** These use the `inline-tools-2026-09-15` beta, from `b271b0a52` (2026-10-02, after the mid-conversation system messages of `9e05370b2`). The top-level tool list is frozen after request one. Adding an MCP tool mid-session costs only the new tool's bytes.
- **The OpenAI-family wire uses Kimi/Codex-style `additional_tools`.** This is the same idea Codex uses (see `codex.json`). It is a nice cross-harness rhyme.
- **Pi states one environment fact: cwd.** There is no date, OS, model, git or shell line. Bash's guideline instead tells the model to inspect `PI_*` env vars for model and session details.
- **T3 Code uses Pi's named sections.** When T3 drives Pi, it adds a `t3_code_orchestration` section through the same `before_agent_start` hook (see `t3code.md`).

## Open questions

- I did not measure the real tokenizer count for the four strict tool schemas. Anthropic may add per-tool overhead beyond chars ÷ 4, and a capture would settle it.
- `supportsCacheControlOnTools` is assumed true for first-party Anthropic. If it is false, the tools breakpoint disappears and only the system and message markers remain.
- I did not trace the exact codemode description for the default loadout. The 1,200 figure is inferred from the description template and the inline budget.

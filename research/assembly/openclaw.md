# OpenClaw request anatomy: notes

Ref: `4a0e45492b8987d67d8b56e8d6dcdb3765aa61ed`.

The working-tree checkout was refreshed to a newer commit during this task. All OpenClaw facts, sizes and excerpts were re-grounded with `git show <ref>:<path>`.
That re-check caught several drifts:
- wording of Execution Bias and Silent Replies
- skills text
- Codex snapshot sizes
- the location of the MCP directory (see below)

## How the assembly was traced

1. `src/agents/system-prompt.ts::buildAgentSystemPrompt` is a pure renderer. `stablePrefix` is memoized by a hash of its inputs and contains, in order:
   - the identity line
   - provider `interaction_style` and Execution Bias
   - Promised Work
   - the provider stable prefix
   - Runtime Context guidance
   - Workspace or Directory Roles
   - bootstrap sections
   - the "Workspace Files (injected)" header
   - Reasoning Format
   - `buildProjectContextSection` (bootstrap files, in `WORKSPACE_BOOTSTRAP_FILENAMES` order: AGENTS, SOUL, IDENTITY, USER, BOOTSTRAP, MEMORY)
   - `SYSTEM_PROMPT_CACHE_BOUNDARY`
2. Below the boundary:
   - Tooling, including the deferred-schema directory and MCP Server Instructions
   - workflow hints, Tool Call Style, Care, OpenClaw Control
   - Skills, per-tool guidance, Memory Recall, Model Aliases, Documentation
   - Sandbox, ACP hints, Delegation
   - output directives, Silent Replies, exec-approval guidance, Authorized Senders, UI Presentation, Control UI, Messaging, Collapsible Details, Voice, Conversation or Subagent Context, Reactions
   - the Runtime line inside the RELOCATABLE markers
3. On Anthropic, `packages/ai/src/transports/anthropic-payload-policy.ts::normalizeAnthropicSystemBlocks` splits the prompt at the boundary into a stable block with a marker, a session-shared suffix, and the session-owned Runtime tail.
   `applyAnthropicRequestCacheControl` then marks:
   - the last tool
   - the session-shared block, on the opening request only
   - the last 2 user messages
4. Per-turn facts are attached by `src/agents/embedded-agent-runner/run/runtime-context-prompt.ts`: the runtime-context carrier and the inbound "Conversation info" envelope.
5. The Pi-derived contribution comes from `packages/agent-core`, adapted from pi-mono per `THIRD_PARTY_NOTICES.md`:
   - the loop (`agent-loop.ts`: steering checkpoints, `prepareContinuation` swaps systemPrompt and tools between rounds)
   - `convertToLlm` / `transformContext`
   - compaction (`harness/compaction/*`: threshold, cut point, `generateSummary`, 20k keep-recent)

   Pi's own system prompt is not used. OpenClaw owns all prompt text.
6. Codex harness: `extensions/codex/src/app-server/thread-prompt.ts::buildCodexBaseInstructions` reuses the thread-stable policy sections plus `CODEX_RUNTIME_GUIDANCE` as Codex `baseInstructions`. `buildDeveloperInstructions` produces `<thread_policy>`.
   The committed snapshot `test/fixtures/agents/prompt-snapshots/codex-runtime-happy-path/telegram-direct-codex-message-tool.md` reconstructs the layer stack and gives the rough sizes used in the data. Its own caveat: it is not a raw capture.

## Corrections to research/reports/openclaw.md §5

- The report's section order ("Tooling → Execution Bias → ...") comes from the docs' feature list, not the render order. The render order is identity, Execution Bias, Promised Work, Runtime Context, Workspace, Project Context, **boundary**, then Tooling and the rest.
- Post-compaction reinjection is not "AGENTS.md capped at 1,800 chars". Only the configured sections are extracted and re-injected under that cap (`src/auto-reply/reply/post-compaction-context.ts`). The defaults are "Session Startup" and "Red Lines".
- The compaction reserve default in agent-core is 16,384. OpenClaw floors it at 20,000 (`DEFAULT_AGENT_COMPACTION_RESERVE_TOKENS_FLOOR`), which matches the report's 20k example.
- At this ref, the deferred **MCP tool directory sits in the `tool_search` description** (tools channel), per `docs/tools/tool-search.md`. An MCP inventory change therefore rewrites the tools prefix. A later upstream commit moved it into the system prompt.
- The docs at this ref say the capability directory is placed "above the system-prompt cache boundary". In the code, `toolSchemaDirectoryPrompt` renders inside the Tooling section *below* the boundary (`system-prompt.ts` lines 591 vs 603). The data follows the code.

## Notable facts for the page

- **Biggest block:**
  - embedded runtime: the bootstrap files (AGENTS.md template about 7 KB; cap 20K per file, 60K total) followed by tools
  - Codex harness: the dynamic tool catalog, about 88K chars or 22k tokens, against about 3.8k tokens of text layers
- **Cache breakpoints (Anthropic):**
  - after the last tool
  - after Project Context (end of stable prefix)
  - after the session-shared dynamic suffix, on the opening request
  - the last 2 user messages

  Date and time never enter the system prompt.
- **Toggles that invalidate the most cache:**
  - `runtime` changes everything.
  - Within the embedded runtime, `subagent` (minimal mode) changes the stable prefix (`promptMode` is part of its hash) and drops the persona and MEMORY.md files.
  - Channel, skills, tools and sandbox changes stay below the boundary by design.
- Runtime-context carrier roles by route:
  - direct Anthropic: in-history **system** message (`inline-system`)
  - OpenAI Responses: developer/operator
  - compatible and local servers: user role with header/footer
- When Codex replaces the loop:
  - persona files move to parent-only request instructions, so native Codex children do not inherit them
  - AGENTS.md is left to Codex native discovery
  - MEMORY.md moves to turn input (or a memory-tool note)
  - Codex permissions are pinned to danger-full-access + never, because OpenClaw gates risk itself
  - native Default collaboration mode is suppressed in favor of OpenClaw's policy

## Did not fit the schema

- The channel cannot vary per variant. The runtime-context carrier needed three blocks (system, developer, user), and MEMORY.md under Codex lives inside the user-message variant.
- No OR clauses. Codex-harness and OpenAI-Responses both use developer-role context; they are modeled as separate blocks.
- Breakpoints exist only on Anthropic routes (and Bedrock/Google variants). The flags assume `provider_route=anthropic`. The session-shared marker is set on the opening request only.
- Codex-runtime blocks owned by Codex itself (native AGENTS.md, environment context, memories, apps) are `inferred`. OpenClaw cannot see them.
- In the Codex runtime the true order is Codex's: `developer_instructions` first in the aggregated developer message. The snapshot lists permissions first. The data follows the Codex source order.

## Open questions

- Exact embedded tool-surface size with Tool Search on for a cloud model. The only committed fixture is local Ollama; 5k tokens is an estimate.
- Whether the docs or the code is the intended placement for the capability directory relative to the cache boundary.
- Proposal for `src/data/schema.ts`: allow a per-variant `channel` override and OR clauses (`anyOf`). Both came up in all three harnesses.

# T3 Code: request anatomy notes

Source: pingdotgg/t3code at `f6d941fa4fa41741a881b8f646c6737d845ea91c` (the ref in `data/harnesses/t3code.json`). Basis: source reading only.

T3 composes requests rather than assembling one. Every block except T3's own text is the delegate's opaque assembly (`delegate-prompt`, labeled with the delegate's name per variant). Cross-reference the delegate's own anatomy file for its real block list.

## How I traced it

- **Shared text.** It lives in `packages/provider-core/src/server/`:
  - `runtimeInstructions.ts`: `buildRuntimeInstructions` plus `PULL_REQUEST_LINKING_INSTRUCTIONS`;
  - `orchestrationInstructions.ts`: `T3_CODE_ORCHESTRATION_SECTIONS`, browser and device text, ACP mode text, `t3AcpPromptWithInstructions`.
- **Per-delegate delivery.** I followed each adapter's call sites:
  - **Claude** (`ClaudeAdapterV2.ts`): `systemPrompt: {type:"preset", preset:"claude_code", append: runtime + (mcp ? orchestration + background-wait + send_to_user + device : "")}`. MCP is registered as `mcpServers["t3-code"]` over HTTP. A `SubagentStart` hook adds device text for native subagents. Plan mode maps to `permissionMode: "plan"`.
  - **Codex** (`CodexAdapterV2.ts` + `provider/CodexDeveloperInstructions.ts`): `buildCodexAdditionalContext` produces `t3_code_orchestration_01..03`, `t3_code_runtime` and `t3_code_tools` as `additionalContext` entries on `turn/start`. It is only built when `hasT3Mcp`. Each entry is ≤4,000 bytes, because Codex truncates anything over 1,000 tokens. `restoreAdditionalContext` re-injects the entries with `thread/inject_items` after Codex compacts. MCP is registered as `mcp_servers.t3-code` (with Code Mode and deferral) plus `t3-code-direct` for `t3_thread_wait` and `delegate_task`. Plan mode maps to `collaborationMode.mode`.
  - **OpenCode v2**: one session instructions entry (key `t3-code`) holding the runtime text, the orchestration text and a background-wait line.
  - **Pi** (`provider-pi/src/server/mcpExtensionSource.ts`): an injected extension sets `sections.t3_code_orchestration` (orchestration + PR linking) in `before_agent_start`. Pi gets no `<runtime_info>`.
  - **ACP**: `<t3_code_instructions>…</t3_code_instructions>` followed by `<user_request>` in the prompt text, plus the runtime info as a second text block. Both are re-sent only on a change or after compaction.
- **Handoff.** `ContextHandoffService.prepareProviderHandoff` uses the strategies `delta_since_target_last_seen` and `full_thread_summary`. Selection is `handoffBudget.selectHistory` with the `handoffCoverage` header. Delivery is `ContextHandoffDelivery.deliverContextHandoffs`:
  - `inject` → `injectHistory`, which only Codex has;
  - otherwise `withInlineContext`.

## Token arithmetic (T3's own text)

| Piece | tokens |
|---|---|
| `<runtime_info>` | ~104 |
| `<pull_request_linking>` | ~313 |
| orchestration sections (3) | ~1,030 |
| browser guidance (Codex, ACP) | ~98 |
| device guidance | ~390 |
| Claude background-wait + send_to_user | ~165 |
| ACP mode text (default / plan) | ~73 / ~98 |
| ACP MCP fallback | ~117 |
| handoff (on a provider switch) | ≤16,000 by default (counted as one token per byte, so real tokens are lower) |

What T3 itself adds to the first request in the default state:

| Delegate | T3's own tokens |
|---|---|
| Codex | ~1,550 developer text + T3 tool listing |
| Claude | ~1,620 system append + ~900 deferred tool names |
| OpenCode | ~1,500 system + the full MCP tool listing (about 14k inferred) |
| Pi | ~1,345 section + ~600 tools |
| ACP | ~1,740 user-prompt text + tools |

The delegate-prompt variant tokens are rough and inferred:

- Pi's ~1,400 is from `pi.json`.
- Codex's ~10,000 is roughly `codex.json`'s tools + base + permissions + skills.
- Claude's ~20k is a guess.

The page should prefer the delegate's own anatomy.

## Corrections to the report

1. **Codex delivery is `additionalContext`, not `developer_instructions`.** The report says "Codex: `developer_instructions` and `additionalContext`". At this ref T3 never sets `developer_instructions`; the comment says catalog mode text would override it. `CodexDeveloperInstructions.ts` is a misleading filename. The entries become developer messages `<key>value</key>`. One more detail: **without the T3 MCP server, Codex gets no T3 text at all**, including no runtime info.
2. **The idle-compaction threshold is 200k tokens, not 100k.** `IdleCompaction.ts` uses `MIN_CONTEXT_TOKENS = COMPACTION_SUGGESTION_MIN_TOKENS = 200_000`. The 100k in the report comes from the code comment ("won't go below 100K"), which describes Claude Code's own floor. The 2-minute lead before cache expiry is right.
3. **Pi gets a named section.** The report says the Pi bridge is a "namespaced extension bridge". The prompt part is specifically a Pi *named section* (`t3_code_orchestration`), so it benefits from Pi's patch and cache machinery. When a forced prompt is active, it falls back to string concatenation.
4. **ACP sends runtime info as a separate block.** The report says ACP instructions are re-sent "on tool or mode changes". Also after compaction (`compactionMarker`). Runtime info is a *separate* trailing text block, and its PR-linking part is dropped when the ACP session already carries it.
5. **The doc drift the report noted is confirmed.** `docs/internals/context-handoffs.md` still describes the 240-character prefix, while the code uses `selectHistory`.

## What the schema couldn't express

- **Per-variant channel.** The same T3 text lands in `system` (Claude, OpenCode, Pi), `developer` (Codex) or `user` (ACP). I split it into provider-gated blocks (`runtime-info`, `orchestration-system`, `codex-context`, `acp-instructions`, `acp-runtime-info`). The page can't show "same text, different slot" as one block.
- **Position inside the delegate's prompt.**
  - The Claude append goes at the end of Claude Code's system prompt.
  - The Pi section sits among Pi's sections, after `<cwd>`.
  - Codex additionalContext entries are developer items after Codex's own.
  - A single opaque `delegate-prompt` block placed first approximates all three.
- **Cache breakpoints.** T3 sets none. Whether its text lands before or after the delegate's markers decides its cache tier, and that is the delegate's business. For example, Claude's append is inside the cached system prompt, while ACP prompt text sits after it.
- **Handoff byte-vs-token accounting.** The 16k cap is in bytes treated as tokens, so the real token count is about ¼ for English prose. I kept 16,000 as the bound and noted it in `scalesWith`.
- **Several provider threads per app thread.** One app thread can hold many native threads. The handoff strategy (`delta_since_target_last_seen` vs `full_thread_summary`) depends on history, not on a boolean toggle.

## Surprises worth a callout

- **The handoff is verbatim, not summarized.** It is a budgeted selection of intact messages. It tries the latest user message, then the latest assistant message, then the original request, then fills newest-first. Omitted items are listed by ID with a `t3_thread_read` recovery call. The only summary path left is fork merge-back.
- **T3 works around each delegate's compaction:**
  - re-injecting Codex additionalContext after compaction;
  - re-sending ACP instructions;
  - compacting idle Claude threads just before the cache expires.
- **The T3 MCP surface is ~89 tools.** How many the model sees varies wildly:
  - Claude: deferred names behind Claude Code's ToolSearch;
  - Codex: Code Mode plus 2 direct tools;
  - Pi and deferring ACP agents: 3 direct tools plus `tool_search`, through T3's own `McpToolExposure`;
  - OpenCode: full listing.
- **The instructions are sized to the weakest consumer.** They are chunked below 4,000 bytes because Codex truncates larger entries.

## Open questions

- I assumed OpenCode lists every T3 tool, with no deferral header in the v2 adapter. A capture would settle the ~14k figure.
- I did not trace ACP's `deferMcpTools` condition per flavor (Cursor, Grok, Kiro), so the 600-token deferred variant is inferred.
- The Claude delegate's own prompt size should come from `claude-code.json` once it exists.

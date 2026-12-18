# Cursor: request anatomy, data gaps and a proposed dimension

Source: public material only, as of Cursor 3.31 and CLI 2026.11.19 (2026-11-26); see `research/reports/cursor.md` for sources and `docs/project/DECISIONS.md` for the sourcing rules. Nothing here was captured, extracted or coaxed from a model. **Status (2026-11-27):** the maintainer approved sections 3 and 5. Adopted: `basis: "documented"`, `ordered`, and `unknown` channels and cache tiers (item 3.1, 3.3, 3.4), with `assemblyProblems` enforcing the contract, and `data/assembly/cursor.json`; and the `prompt_assembly` dimension (section 5) with the values in its table. Not adopted: `assembledAt` (the dimension carries it), a `reported` token basis (no Cursor block has a published size), and `harnessDomain` (`cacheDomain` covers the model picker for now). Section 4's other gaps stay open.

## 1. What is publicly documented about Cursor's model request

Cursor publishes the categories its context window is split into, plus scattered facts about what fills each one. In the order the context-usage tray lists them ([prompting](https://cursor.com/docs/agent/prompting)), which is not stated to be request order:

| Category (Cursor's label) | What Cursor says goes in it | Varies with | Source |
| :- | :- | :- | :- |
| System prompt | "Cursor's built-in instructions for the model"; custom prompting per provider and per model version; Codex-specific instructions published as examples; action-bias wording "even stronger" in Cloud Agents; take-over instructions after a mid-chat model switch | model, surface (local vs cloud), model switch, mode | [prompting](https://cursor.com/docs/agent/prompting), [b-harness](https://cursor.com/blog/continually-improving-agent-harness), [b-codex](https://cursor.com/blog/codex-model-harness) |
| Tools | "definitions of every tool available to the agent"; a tool set and edit format per model (patch for OpenAI, string replacement for Anthropic); shell-like names for every model; Shell tool description explains sandbox constraints from the user's settings | model, sandbox settings, mode | [prompting](https://cursor.com/docs/agent/prompting), [b-harness](https://cursor.com/blog/continually-improving-agent-harness), [b-sandbox](https://cursor.com/blog/agent-sandboxing) |
| Rules | team, project and user rules; always-apply rules in full, intelligent rules by description, glob rules when matching files are in context; AGENTS.md in the root and subdirectories | rules on disk and in the dashboard, files in context | [rules](https://cursor.com/docs/rules) |
| Skills | "skill descriptions injected into the system context"; a skill in use as a Custom Mode stays in context every turn | skills on disk, active mode | [prompting](https://cursor.com/docs/agent/prompting), [b-dcd](https://cursor.com/blog/dynamic-context-discovery) |
| MCP | "instructions and catalog from connected MCP servers"; tool names only, with descriptions in files the agent reads | MCP servers | [prompting](https://cursor.com/docs/agent/prompting), [b-dcd](https://cursor.com/blog/dynamic-context-discovery) |
| Subagents | "documentation for subagent types the agent can launch" | custom subagents | [prompting](https://cursor.com/docs/agent/prompting) |
| Static session context | "operating system, git status, current and recently viewed files"; `sessionStart` hooks can add `additional_context` to "the conversation's initial system context" | workspace, editor state, hooks | [b-harness](https://cursor.com/blog/continually-improving-agent-harness), [hooks](https://cursor.com/docs/hooks) |
| @-attached context | files, folders, terminals, past chats, git diffs, browser state | user's @ mentions | [prompting](https://cursor.com/docs/agent/prompting) |
| Semantic search results | returned as tool results when the agent calls semantic search (IDE); not a static block | agent's choice | [b-sem](https://cursor.com/blog/semsearch), [ide release notes](https://cursor.com/docs/release-notes/ide) |
| Summarized conversation | "compressed summaries of earlier turns"; a reference to the full history as a file | compaction | [prompting](https://cursor.com/docs/agent/prompting), [b-dcd](https://cursor.com/blog/dynamic-context-discovery) |
| Conversation | messages, replies, tool results; reasoning items preserved for OpenAI reasoning models | turns | [prompting](https://cursor.com/docs/agent/prompting), [b-codex](https://cursor.com/blog/codex-model-harness) |

Mid-session injections Cursor documents:

- a steering message "attaches to tool results" and is delivered at the next tool call ([overview](https://cursor.com/docs/agent/overview));
- long shell and MCP output replaced by a file reference the agent can tail ([b-dcd](https://cursor.com/blog/dynamic-context-discovery));
- sandbox failures rendered in the Shell result with the blocking constraint and, sometimes, an escalation suggestion ([b-sandbox](https://cursor.com/blog/agent-sandboxing));
- an Auto-review block returned to the agent as an explanation ([b-autoreview](https://cursor.com/blog/agent-autonomy-auto-review));
- after a model switch, instructions that the new model is taking over and should avoid tools outside its set ([b-harness](https://cursor.com/blog/continually-improving-agent-harness));
- for Composer, a synthetic summarize query at a fixed token trigger, then the summary plus plan state, remaining tasks and summarization count ([b-selfsum](https://cursor.com/blog/self-summarization)).

Compaction fates Cursor documents: older turns summarized; the latest user request kept word for word ([CLI changelog](https://cursor.com/docs/cli/changelog)); the full history kept as a searchable file.

## 2. What cannot be known

Cursor's servers do the final prompt building for every request, including requests made with the user's own API key ([api keys](https://cursor.com/help/models-and-usage/api-keys), [data use](https://cursor.com/data-use)). A capture on the user's machine would show only what the client sends to Cursor, not what reaches the model, and capturing or reverse engineering is excluded anyway (Terms of Service §1.5). So these stay unknown:

- **Order and channel.** Which categories are system, developer or user content, and in what order. The tray order is a display order.
- **Sizes.** No token count for any block is published. The tray shows a user's own breakdown, but reading it would mean running Cursor, which this research does not do, and it would be one model on one day.
- **Cache layout.** Where markers sit, what is byte-stable across turns, whether Cursor uses provider cache markers at all for each provider. Only effects are documented (hit rate tracked; model switch misses).
- **Text.** Beyond the short Codex excerpts Cursor published, no prompt text is public. Every model has a different prompt, and Cursor changes them without a client release.
- **Server-added content.** What the server adds that the client never sends (for example, the per-model instructions themselves) versus what it only reorders.
- **Variants.** How many harness variants are live at once, given that Cursor A/B-tests harness changes on real usage.

## 3. Proposed schema change for `data/assembly` (not made)

The `Assembly` schema assumes the request was read from source or captured: `basis` is `source`, `capture` or `source+capture`, every block has a `channel` and a `cache` tier, and pages stack blocks in order and to scale. For a server-assembled request, the honest representation is an unordered set of documented components with no sizes.

Proposed changes to `src/data/schema.ts`:

1. **`Assembly.basis` gains `"documented"`**: the anatomy comes from the vendor's public descriptions, not from reading or capturing the request. `assemblyProblems` should then require every block to cite at least one `url`, forbid `capture` and `path` evidence, and forbid `verified` confidence.
2. **`Assembly.assembledAt: "client" | "vendor-server"`** (default `"client"`), so a page can say why the anatomy is coarse.
3. **`Assembly.ordered: boolean`** (default `true`). With `false`, pages show blocks as an unordered list grouped by `kind`, not a stacked bar, and `cacheBreakpoint` must be `false` everywhere.
4. **`AssemblyBlock.channel` and `cache` gain `"unknown"`**. A documented-basis assembly may use `unknown`; source and capture assemblies may not.
5. **`Tokens` stays optional** and gains `basis: "reported"` for numbers a vendor publishes (Composer's summaries average about 1,000 tokens; MCP-as-files cut total tokens by 46.9% in runs that used MCP). Blocks with unknown size omit `tokens`, and `cacheReuse` and to-scale views skip assemblies whose `ordered` is false.
6. **A new toggle flag `harnessDomain: true`**, like `cacheDomain`, for a toggle that switches the whole harness (Cursor's model picker): it changes the prompt, the tool set and the cache together.

A sketch of `data/assembly/cursor.json` under the proposed schema (does **not** validate against the current one):

```json
{
  "harness": "cursor",
  "basis": "documented",
  "assembledAt": "vendor-server",
  "ordered": false,
  "summary": "Cursor documents the categories of its context window and finishes the prompt on its servers, per model; order, sizes and cache markers are not public.",
  "toggles": [
    { "id": "model_family", "label": "Model family", "description": "Each model gets its own harness: prompts, tool set and edit format.", "options": ["anthropic", "openai", "composer", "other"], "default": "anthropic", "cacheDomain": true, "harnessDomain": true },
    { "id": "surface", "label": "Where the agent runs", "description": "Cloud agents get stronger action-bias wording.", "options": ["local", "cloud"], "default": "local" },
    { "id": "mode", "label": "Mode", "description": "Agent, Plan or Ask.", "options": ["agent", "plan", "ask"], "default": "agent", "generic": "plan_mode", "genericValue": "plan" },
    { "id": "sandbox", "label": "Sandbox on", "description": "The Shell tool description explains the sandbox limits from the user's settings.", "default": true, "generic": "sandboxed" },
    { "id": "mcp", "label": "MCP servers", "description": "Tool names in the prompt; descriptions in files.", "default": false, "generic": "mcp_servers" },
    { "id": "rules", "label": "Rules or AGENTS.md", "description": "Project, user or team rules, or AGENTS.md.", "default": true, "generic": "project_instructions" },
    { "id": "skills", "label": "Skills", "description": "Skill descriptions in the system context.", "default": true, "generic": "skills" }
  ],
  "request": [
    { "id": "system", "label": "System prompt (per model)", "kind": "behavior", "channel": "unknown", "cache": "unknown", "purpose": "Cursor's built-in instructions, tuned per provider and model version, and per surface.", "confidence": "reported", "evidence": [{ "url": "https://cursor.com/docs/agent/prompting" }, { "url": "https://cursor.com/blog/continually-improving-agent-harness" }] },
    { "id": "tools", "label": "Tools (per model)", "kind": "tool_schemas", "channel": "tools", "cache": "unknown", "purpose": "The model's own tool set, with the edit format it trained on.", "confidence": "reported", "evidence": [{ "url": "https://cursor.com/blog/continually-improving-agent-harness" }] },
    { "id": "rules", "label": "Rules and AGENTS.md", "kind": "project_instructions", "channel": "unknown", "cache": "unknown", "when": [{ "toggle": "rules", "is": true }], "purpose": "Team, project and user rules; AGENTS.md.", "confidence": "reported", "evidence": [{ "url": "https://cursor.com/docs/rules" }] },
    { "id": "skills", "label": "Skill descriptions", "kind": "skills", "channel": "unknown", "cache": "unknown", "when": [{ "toggle": "skills", "is": true }], "purpose": "Names and descriptions; bodies loaded on demand.", "confidence": "reported", "evidence": [{ "url": "https://cursor.com/docs/agent/prompting" }] },
    { "id": "mcp", "label": "MCP tool names", "kind": "mcp", "channel": "unknown", "cache": "unknown", "when": [{ "toggle": "mcp", "is": true }], "purpose": "Server instructions and tool names; descriptions in files.", "tokens": { "value": 0, "basis": "reported", "scalesWith": "number of MCP tools" }, "confidence": "reported", "evidence": [{ "url": "https://cursor.com/blog/dynamic-context-discovery" }] },
    { "id": "session", "label": "OS, git status, open files", "kind": "environment", "channel": "unknown", "cache": "unknown", "purpose": "The static context Cursor still includes.", "confidence": "reported", "evidence": [{ "url": "https://cursor.com/blog/continually-improving-agent-harness" }] }
  ]
}
```

The `mcp` block's `tokens` shows the shape only; no absolute size is published, so a real file would omit it.

## 4. Other data gaps Cursor exposed

- **Process shape.** `processModel.shape` has no value for a local client plus a vendor backend that finishes prompts and runs services such as the approval classifier. `app-server` was the closest; a `client-plus-backend` shape would describe Cursor and, partly, Claude Code's server-side classifier review.
- **`source.ref` for closed source with no captures.** The schema calls `ref` "the version captured". For Cursor it is the IDE version the documentation describes (3.31); the CLI version (2026.11.19) lives in the caveat. A `ref` description of "the version captured or documented" would be accurate.
- **Forced categories.** Every harness must answer every dimension. For Cursor, `shell_model`, `tool_parallelism`, `mcp`, `memory` and `cache_strategy` rest on thin public evidence and are `inferred`. `cache_strategy` needed a new `server-assembled` category that describes the evidence, not a mechanism. An explicit `undocumented` flag on a dimension value would be more honest than a best-fit category.
- **No compaction number.** `triggerPctOf200k` cannot be filled; Cursor publishes no threshold except Composer's research triggers (80K and 40K tokens in evaluation).
- **Several harnesses in one.** Cursor's harness varies by model and by surface (cloud wording), and the Agent SDK has dropped semantic search while the IDE keeps it. The schema records one value per dimension per harness; a `variants` field on a dimension value, or a dated value history (the maintainer's "snapshot first, living later" goal), would carry this.
- **Staff forum posts.** Evidence has no type for "vendor staff statement"; the forum URLs carry a note instead. A `kind` on `url` evidence (`docs`, `changelog`, `blog`, `staff-post`) would let pages weight sources.
- **Prototype layout.** Cursor's 2023 origin stretches the atlas time axis by about two years, so most of the map is empty to the left of 2025. The atlas may want a compressed or broken axis before 2025.

## 5. Proposed dimension: where the prompt is assembled

**Question:** Who builds the final request the model receives?

| Category | Description |
| :- | :- |
| `client` | The harness process on the user's machine (or the user's VM) builds every byte the provider receives. |
| `client-plus-provider-state` | The client builds the request, but the provider holds part of the context: an opaque server-side compaction item, or a response chain the client points to. |
| `vendor-server` | The harness vendor's own server finishes the prompt between the client and the model provider, so the user cannot see or reproduce the final request. |
| `delegated` | The product drives other agents; each driven agent's own assembly applies. |

Expected values, from what the existing data and reports already show:

| Harness | Value | Basis in this repository |
| :- | :- | :- |
| Claude Code | `client` | `data/assembly/claude-code.json` has `basis: "capture"`: the shipped CLI's full requests were recorded at a local stand-in API, so the client builds them. The server-side classifier review on a direct connection reviews actions in the request; nothing public says it changes the prompt. |
| Codex | `client-plus-provider-state` | `data/harnesses/codex.json`: `store:false` with the full history, but WebSocket `previous_response_id` reuse and an encrypted server-side compaction summary (`compaction` category `server-side`). |
| Hermes | `client` | Read from source (`data/assembly/hermes.json`, `basis: "source"`). Its `codex_app_server` mode hands whole turns to Codex, which would be `delegated` for those turns. |
| OpenClaw | `client` | Read from source. Its Codex app-server and Claude CLI runtimes replace its own loop per route. |
| Pi | `client` | Read from source. |
| Prime Agent | `client` | Read from source. |
| opencode | `client` | Read from source. Its Claude Code provider route is a delegation. |
| Qwen Code | `client` | Read from source. |
| T3 Code | `delegated` | Owns no loop; drives Codex, Claude Code, Cursor, opencode, Pi and ACP agents. |
| Cursor | `vendor-server` | "all requests are routed through Cursor's servers for final prompt building", including own-key requests. |

Why it is worth a dimension: it decides what a study like this can know. A `client` harness can be read or captured block by block; a `vendor-server` harness can only be described from what the vendor publishes, and it can change between two requests without a release. It also predicts cache behavior a user cannot control, data paths (own-key requests still transit the vendor), and whether an outside tool can embed the exact harness (Cursor's answer is its own SDK).

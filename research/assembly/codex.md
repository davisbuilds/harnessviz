# Codex request anatomy: notes

Ref: `090be4df0724cdef5758e6a0934ba557af8b6bbe` (all paths below are relative to the repo root, under `codex-rs/`).
Every evidence path and symbol in `data/assembly/codex.json` was re-checked with `git show <ref>:<path>`.

## How the assembly was traced

1. `core/src/session/turn.rs::build_prompt` builds the `Prompt` (input, tools, base_instructions).
2. `core/src/client.rs::build_responses_request` turns it into `ResponsesApiRequest`. There is **no `instructions` field** on that struct.
   The base instructions become a `BaseInstructionsFragment` (role `developer`) spliced into `input[0]`. On Responses Lite, a `ResponseItem::AdditionalTools` item is pushed ahead of it.
3. Current catalog models (`models-manager/models.json`: every gpt-6 and gpt-5.6 entry) have `use_responses_lite: true`. `Feature::IncrementalTools` is stable and on by default.
   So `build_prompt` sends an empty base and only hosted `web_search` as top-level tools. Tools and instructions are recorded **in history** instead, as WorldState prefix items (`top_level_tools.rs`, `world_state/model.rs`).
4. `core/src/session/world_state.rs::build_world_state_for_step` registers the sections in this order:
   - command sessions, top-level tools, model, token budget, context-window guidance, realtime
   - `AgentsMd`, `Permissions` (or `CompactPermissions`), `CollaborationMode`, `PersistentMode`, `Environments`, `EnvironmentsInstructions`
   - `AppsInstructions`, `PluginsInstructions`, `Tools` (deferred namespaces)
   - extension sections (`host_skills` is moved just ahead of permissions)
   - multi-agent usage hint and mode, model catalog, managed developer instructions
5. `core/src/session/mod.rs::assemble_initial_context` groups the result:
   - prefix items (tools, then instructions)
   - **one aggregated developer message**, built in this order:
     - config `developer_instructions`
     - extension thread and turn contributions (memories read path, bundled/MCP skills catalog)
     - world-state developer fragments in registration order
     - recommended plugins
   - standalone developer items: multi-agent role, token budget
   - `<multi_agent_mode>`
   - **one contextual user message**: AGENTS.md, then `<environment_context>`
   - the Guardian policy item, then managed developer instructions
6. The test snapshots confirm this layout: `core/tests/suite/snapshots/all__suite__scenarios__astra_*.snap` (items 00 `additional_tools/developer`, 01 base instructions, 02 `message/developer[n]`, ...).
   There is also a `configuration_update:reasoning` item after the user message.

## Corrections to research/reports/codex.md §5

- "Sent as the Responses `instructions` field" is wrong at this ref. Base instructions are a developer message inside `input`: index 1 behind the `additional_tools` item on current models, index 0 otherwise.
- The tool schemas for current models are not the top-level `tools` param either. They are an `additional_tools` developer item, recorded once per window, with deltas appended.
- The aggregated developer message starts with config `developer_instructions` and extension fragments (memories, skills), not with permissions. Host skills are explicitly placed ahead of permissions.
- Apps and plugins usage fragments render only for catalog entries with `include_apps_usage_instructions` / `include_plugin_usage_instructions`, which is true for gpt-5.5 and gpt-5.6, false for gpt-6.
  The gpt-6 base template carries that guidance itself.
- Guardian: the reviewer config **replaces the base instructions** with classifier instructions plus the security policy (`core/src/guardian/reviewer_config.rs`). The separate `GuardianPolicy` item renders only when a guardian session also has `developer_instructions`.
  Guardian sessions also drop skills, collaboration mode and the multi-agent items, and keep only `exec`/`wait` tools (`guardian_review_request_layout.snap`).

## Notable facts for the page

- **Biggest block:** the base instructions, about 21 KB, roughly 5.3k tokens for gpt-6-astra. Plan mode adds the next largest variable chunk: a 9 KB template, about 2.3k tokens, versus about 320 for Default.
- **No explicit cache breakpoints.** Caching relies on OpenAI prefix caching with a session-derived `prompt_cache_key`. Guardian sessions get the key `guardian:<parent_thread_id>`, so reviews share a cache.
- The design goal is a byte-stable prefix. Later turns append world-state *diffs*: a new permissions item, a new `environment_context`, an AGENTS.md replacement notice, incremental `additional_tools`.
  Reasoning effort travels as an in-band `configuration_update` item.
- **Toggle with the most cache impact:** changing sandbox or approval mid-session does *not* invalidate anything, because it appends a diff. Switching model family (lite vs legacy) changes the entire prefix shape.
  Within a session, only compaction rebuilds the prefix.
- **Code mode** (`tool_mode: code_mode_only` on every gpt-6 entry): the model sees a JavaScript `exec` tool. shell, apply_patch and MCP tools are callable only as `tools.*` inside it.
- MCP tools are `ToolExposure::Deferred` whenever the model supports tool search. The prefix carries just a one-line-per-namespace `<tools>` section.
- **Compaction:**
  - Remote v2 (OpenAI) yields an `encrypted_content` compaction item the client cannot read. Local compaction (other providers) writes a readable summary.
  - Both rebuild the full initial context in a new window and keep recent user messages (≤20k tokens) plus retained tool outputs and pending mail.
  - Thresholds: 90% auto, 65% async (`core/src/config/mod.rs`).

## Did not fit the schema

- Cache breakpoints are provider-implicit: there are no markers to flag.
- `subagent` and `guardian_session` can both be true, which is not a real state. Guardian is a `SubAgent(Other)` source, not a ThreadSpawn. The page should treat them as exclusive.
- Token-budget mode (feature off) adds standalone `TokenBudgetContext` items and a summary-free reset compaction. It is omitted from the toggles.
- Per-environment permissions (several `<permissions instructions>` sections, one per environment) are not modeled.
- Order of the top-level `tools` param relative to `input` on the legacy path is provider-side. The tools block is placed first to match the lite layout.

## Open questions

- Exact token size of the code-mode `exec` description. It embeds TypeScript declarations of every nested tool; 3.5k is an estimate. A captured request would settle it.
- Whether OpenAI's server renders `additional_tools` ahead of `input[1]` exactly as the history order suggests.

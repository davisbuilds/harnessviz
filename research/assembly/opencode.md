# opencode request anatomy: notes

Source: anomalyco/opencode at `d1f98703ab` (2026-11-23), v2 (`dev` branch). Basis is source reading only; no captured request. Data: `data/assembly/opencode.json`.

## How I traced it

Entry point `packages/core/src/session/runner/llm.ts`:

- `drain` → `advanceToStep` → `prepareContext`:
  - `SessionContext.select` (`session/context.ts`) fixes the agent, the tool snapshot (`Tool.snapshot` + `modelTools`), and the eight ordered instruction sources;
  - `InstructionState.prepare` hashes the sources and admits the delta.
- `SessionInbox.promote` → `SessionContext.load` → `SessionHistory.entriesForRunner`, which returns `initial` (the epoch baseline, rendered from stored values) and the active messages.
- `runStep`:
  - `SessionModelRequest.baseTranscript` (`session/model-request.ts`) builds `system = [agent.system || SessionSystemPrompt.make(tools), Instructions.join(initial)]` and the messages (`runner/to-llm-message.ts`);
  - `request.primary` → `prepare` runs the plugin `session.context` hooks, then `ai.request(...)`, then the `model.request` and `http.*` hooks.
- `SessionStep.attempt` → `llm.stream`; `applyCachePolicy` in `packages/ai/src/cache-policy.ts` places the breakpoints.

Plugins that edit the request in the `context` hook:

- `plugin/optimize.ts` replaces or appends to `system[0]` by model ID;
- `plugin/identity.ts` splices `# Your Model` at index 1;
- `tool/plugin/opencode.ts` pushes the worktree hint last;
- `tool/plugin/subagent.ts` appends the available subagents to its tool description;
- `plugin/plan.ts` inserts the Plan `<system-update>` before the prompt;
- `plugin/goal.ts` inserts a goal reminder after the first message while a goal is active;
- `plugin/verbosity.ts` sets `textVerbosity: low` for OpenAI.

## Ordering choice

Blocks are listed in Anthropic cache-prefix order (tools → system → messages), because that is where opencode's explicit breakpoints matter:

- the last tool (`execute`);
- the first system part (the base prompt);
- the last system part (the worktree hint, or the end of the instruction baseline when the hint is absent);
- the conversation tail.

On OpenAI Responses the instructions travel first and caching is implicit (a `promptCacheKey` derived from session affinity), and no inline markers are sent.

## Things that didn't fit the schema

- **The instruction baseline is one system part.** Code Mode catalog, MCP instructions, references, skills, machines (flag), AGENTS.md, date/env and API entries are joined with blank lines into a single `SystemPart`. I split it into blocks because each source can appear or disappear and each is hashed separately, but on the wire it is one string with one shared fate.
- **The breakpoint after the baseline depends on the worktree hint.** I flagged `date-env`, `instruction-entries` and `worktree-hint` as one breakpoint group so it puts the marker correctly in both cases. Breakpoint 1 is likewise flagged on both `tools-direct` and `tools-execute`.
- **Cache tier of the baseline.** I used `session` for the whole baseline. Most of it is stable across a user's sessions in one project (most-shared first is the stated design), but the env block contains the working directory, and the date changes daily. Within a session the bytes are frozen per epoch, because later changes arrive as deltas.
- **Machines and references.** The `machines` source (flag) is not modeled. References are modeled only through `home_memory`, although configured references in config also produce this block.
- **Goal reminder.** The goal plugin's reminder (after the first message, not persisted) needs a `/goal`. I left it out of the first request and the turn list; it matters mostly after compaction.
- **websearch.** The tool is present only when a search provider is available (`websearch.available()`). I folded it into the tools-direct token estimate rather than adding a toggle.
- **Explore vs general.** Both are subagents. I mapped `subagent` to general and `custom_agent_prompt` to an agent with its own `system` (explore is the built-in example). Choosing explore as a subagent means turning on both toggles. Because `custom_agent_prompt` variants come first, explore wins.

## Surprises worth a callout

1. **Plan mode never touches the system prompt.** It is a user-role `<system-update>` inserted just before the prompt, persisted as synthetic input, and re-asserted every request in case compaction or revert removed it (`plugin/plan.ts`). Leaving plan produces "You are NO LONGER in Plan mode."
2. **MCP tools are never tool schemas by default.** They are lines in a Code Mode catalog inside the instruction baseline, called from `execute`. `execute` is present even with zero MCP servers, because opencode's own session and model tools live there.
3. **Instructions are content-addressed.** Each source is SHA-256 hashed over canonical JSON. A change is rendered once, as a diff when that is shorter than restating the file, and frozen into the durable event. Replays are therefore byte-identical even if the renderer later changes.
4. **The final capped step keeps every tool schema** and sets `toolChoice: "none"`, appending the max-steps text as an *assistant* message, "to preserve the provider's cached prefix."
5. **Image cuts are quantized** (25 MiB trigger → 15 MiB target), so the replaced prefix moves only every ~10 MiB of new images.
6. **The background summary reads the prefix the provider just cached** and is held until compaction is due, not applied early.
7. **The base prompt is tiny** (~1 KB). The v1 `anthropic.txt` it replaced was 5.5 KB, and v1's `gemini.txt` 15 KB. Kimi, Arcee and Meta models still get 8–9 KB overrides.
8. **Drivers can write instructions.** `/api/experimental/session/:id/instructions/entries` adds keyed, hashed sources at the end of the baseline. This is a clean way for a meta-harness to add standing context, though I did not check whether T3 Code uses it.

## Token estimates

All estimates are characters ÷ 4 of static source text:

- base prompt: 1,035 B plus the tool guidance bullets;
- gpt.txt: 2,851 B; kimi.txt: 8,978 B;
- the env block: about 400 B.

The tool block estimate (~4k) is rough: I summed description strings but did not render JSON schemas. The Code Mode catalog (~650) assumes about 15 default Code Mode tools at about 150 characters per line plus a 600-character header.

## Open questions

- What does `Message.system` lower to on Anthropic Messages? I confirmed the `<system-update>` fallback in `protocols/shared.ts`, but not which routes declare native support.
- Hook order between `IdentityPlugin` and the opencode tools plugin is set by `plugin/internal.ts` registration. I inferred that the worktree hint ends up last because it uses `push` while identity uses `splice(1, 0)`. A capture would settle it.
- What address does the background service bind to by default? I did not trace `ServerProcess` options.
- A captured request (for example through the `http.request` plugin hook, which sees the final `Request`) would turn the estimates into measurements.

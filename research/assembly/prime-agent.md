# Prime Agent: request anatomy notes

Source: PrimeIntellect-ai/prime-agent at `ad1613303dff0c642b9a95706678559356086107` (the ref in `data/harnesses/prime-agent.json`). Basis: source reading only. The tokens are chars ÷ 4 of the layer files and of the rendered segment templates.

## How I traced it

- **Session creation.** `session_engine/engine.rs` runs `create_session`, which calls `crate::prompts::system_prompt::build_system_prompt` **once** with:
  - the resources (custom prompt, context files, model-visible skills);
  - the model-prompt extras (`load_model_prompts`);
  - the active tools (`python_repl` only);
  - RLM depth, daemonless and can_spawn, and the generic MCP servers.
- **Assembly.** `system_prompt_breakdown` (`crates/pa-core/src/prompts/system_prompt.rs`) builds a static prefix of `core`, `usage`, `opinionated` and, optionally, `model-prompts`. It records `cached_prefix_len`, then appends a dynamic tail in a fixed order:
  `packages → project-context → skills-inventory → mcp-servers → environment → session-role → appended-prompt`.
  Segments are joined with `\n\n` into one string.
- **Wire request.** `pa-ai/src/providers/anthropic/params.rs::build_params` is a direct port of Pi's pre-September `buildParams`:
  - the system prompt is one text block with `cache_control`;
  - the OAuth identity block, when present, gets its own marker;
  - `convert_tools` puts `cache_control` on the last (only) tool;
  - `convert.rs` marks the last user message.
- **First message.** `ensure_harness_digest_context` sets `digest_pending` for an empty context. `pending_digest_prompt_row` then prepends the `[harness-digest]` custom row to the first admitted turn. Custom rows convert to user messages at the LLM boundary.

## Token arithmetic

| Segment | chars | tokens |
|---|---|---|
| core.md (REPL/RLM API reference) | 16,952 | 4,240 |
| usage.md (mandatory rules) | 6,277 | 1,570 |
| opinionated.md | 2,385 | 600 |
| **static prefix** | ~25,600 | **~6,400 (3,840 words)** |
| packages | ~270 | 70 |
| skills inventory (12 bundled, no websearch) | ~5,800 | ~1,450 |
| environment | ~240 | 60 |
| session role (root, daemon) | ~600 | 150 |
| python_repl schema | ~1,000 | 250 |
| `[harness-digest]`, empty harness | 2,647 | 660 |

- **Default first request: about 9,000 tokens** (with AGENTS.md about 10,000), against Pi's ~1,380.
- The bundled skill inventory alone is bigger than Pi's whole prompt.
- With an empty harness, the digest is still about 660 tokens of routing and call-contract text.

## Answers to the brief's questions

- **RLM and what the REPL exposes.**
  - Only `python_repl` is declared. `core.md` documents the rest as "programmatic tools" called from Python:
    - `bash()` handles, `edit`, `attach_image`, `rlm.end_turn`;
    - `rlm.spawn` and family, `agent_message`, `agent_observe`;
    - `refine`, `rlm.harness.*`, `compact`, `rlm.session.messages`;
    - `goal`, `rlm_heartbeat`, `mcp.*`, `rlm.factory`.
  - MCP tool schemas never enter the request.
  - The user prompt is not bound to a REPL variable. History is reachable through `rlm.session.messages`, including the rows compaction summarized away.
- **Does the continual harness or refine loop change the prompt across runs?**
  - **Within a session, no.** The system prompt is byte-identical after `71766abb2` ("Static system prompt across refinements; harness state moves in-context"). The digest appears at:
    - session start (first turn);
    - resume, only when the state fingerprint changed;
    - the compaction head.
  - **Each applied refinement** appends one `[auto|user|self-refinement]` user message.
  - **Across sessions, indirectly.** New memories, prompt notes, skill and subagent specs, and factories show up in the *next* session's digest, ranked IDF-weighted against the goal and recent text. A Python skill installed with skill-creator would enter the next session's `<available_skills>`, because that inventory is rebuilt at session start.
- **How much of Pi's assembly survives?**
  - **Kept, ported to Rust:**
    - the Anthropic marker layout;
    - Claude Code OAuth identity and tool renaming;
    - the `<available_skills>` format, extended with `<type>` and `<python_import>`;
    - root-first AGENTS.md discovery, without `AGENTS.override.md`;
    - SYSTEM-style replace and append prompts;
    - compaction defaults (reserve 16,384, keep 20,000) and Pi's checkpoint format, plus Outstanding Work;
    - the branch-summary framing.
  - **Gone:**
    - XML-tagged named sections and section patches;
    - mid-conversation system messages and native `tool_addition` (Pi added these after the 2026-05-08 fork);
    - the `<docs>` self-documentation block;
    - tool snippets and rules.
  - The structure is now markdown layers with a static/dynamic boundary instead of named sections.

## Corrections to the report

1. **The decision commit date.** `71766abb2` has author date 2026-09-09 (+0200) and commit date 2026-09-08 (−0400). Both 09-08 and 09-09 are defensible; I cite the commit without a date.
2. **"Static-prefix-first" layering does not yield cross-session Anthropic cache hits.**
   - The static and dynamic parts are joined into **one** system text block with one `cache_control` after it.
   - Anthropic caching only hits at breakpoint or block boundaries, so a different date, cwd, AGENTS.md or skill list misses the whole system prompt.
   - The design pays off for automatic prefix caches (OpenAI-compatible providers) and for byte-stability within a session.
   - The report's "Caching. Static-prefix-first layering…" implies more than the Anthropic path delivers.
3. **The report under-weights the built-in skills.** It does not mention that the 12 bundled skills land in the system prompt by default (`enableBuiltinSkills` defaults to true; websearch only with a credential). That inventory is ~1,450 tokens, the largest dynamic segment.
4. **Codebase location.** The report's paths under `crates/` are right for this ref. The TypeScript `packages/coding-agent` code that `71766abb2` touched was replaced by the Rust port `39bc99a91` (2026-09-29), which kept the design ("Strings must stay byte-identical with the TS formatter").

## What the schema couldn't express

- **The static/dynamic boundary is invisible on the wire.** It is a byte offset (`cached_prefix_len`), not a block boundary, so it is not a cache breakpoint. I marked the static layers `global` and the tail `session`, and left `cacheBreakpoint` only where markers really sit.
- **The digest's ranking depends on content.** Relevance terms come from the goal and recent text. That is better expressed as `scalesWith` than as a toggle.
- **"Only the newest digest is kept in built contexts."** A resume-time digest makes the older one *disappear* from context, a retroactive edit that the `turn` list can't show.
- **Provider.** OpenAI-compatible providers get `cache_control` only on proxies that use Anthropic-style markers (`cache_control_format`). I didn't add a provider toggle and kept the Anthropic layout.

## Surprises worth a callout

- **The tool count and prompt size invert Pi's.** There is one tool, but a ~6,400-token API manual in the system prompt. Pi has four tools and a ~570-token prompt. The tools moved into the prompt, as prose.
- **The prompt warns that harness messages are not user-generated.** The core layer says user messages starting with `[<kind>…]` "are not user-generated". The harness then speaks through about a dozen such tags: `[bash-done]`, `[agent-message from …]`, `[heartbeat: …]`, `[goal: continuation]`, `[python-state]`, `[harness-digest]`, `[*-refinement]`, `[task from parent]`.
- **The REPL state outlives compaction.** Variables survive; only those over 16 MiB are dropped, with a `[python-state]` notice listing them. Data that never entered context can't be lost by summarization.
- **The date is frozen.** It is set once at session start, which is fine for caching but stale for multi-day sessions.

## Open questions

- I did not check whether an empty digest message plus the user prompt become one Anthropic user message (merged) or two adjacent user turns. Either way the tokens are the same.
- I estimated the ACP and daemon paths for children (`rlm_children/host.rs`), but did not trace the prompt options a child gets in full (e.g. whether `allow_recursion` defaults to false at the depth limit).

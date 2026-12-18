# Hermes request anatomy: notes

Ref: `477d72105be3d871221b8ccd0628a42f8d64393d`. Evidence paths and symbols were re-checked with `git show <ref>:<path>`.

## How the assembly was traced

1. `agent/system_prompt.py::build_system_prompt` joins `build_system_prompt_parts` into three tiers: stable, context, volatile. It is cached on the agent and rebuilt only by `invalidate_system_prompt`, which runs after compression.
2. Stable tier:
   - `_identity_parts`: SOUL.md or `DEFAULT_AGENT_IDENTITY`
   - help guidance
   - `_guidance_parts`: finishing the job, parallel tool calls, memory/skills routing, steer note, model-gated enforcement and execution blocks
   - Alibaba identity fix
   - `_auto_load_parts` (pinned skills)
   - the coding brief from `agent/coding_context.py::coding_system_prompt_parts`
3. Context tier:
   - caller `system_message`
   - `_context_files_part`, which calls `prompt_builder.build_context_files_prompt`
   - when a workspace snapshot exists: the snapshot, operator coding instructions, and `_post_workspace_parts` (env probe, bot-mode protocol, platform hint)
4. Volatile tier:
   - skills index (`build_skills_system_prompt`)
   - `_memory_parts` (MEMORY.md and USER.md frozen snapshot, external provider block)
   - plugin sections
   - profile line
   - `_timestamp_line`
   - runtime environment block
5. At API time `agent/conversation_loop.py` appends `ephemeral_system_prompt`. The gateway puts its pinned "Current Session Context" there (`gateway/run_agent_cache.py`, `gateway/session.py::build_session_context_prompt`); delegate children put the subagent prompt there.
6. `agent/prompt_caching.py::apply_anthropic_cache_control` places up to 4 markers:
   - end of the static prefix (stable tier)
   - end of the session prompt and/or end of the ephemeral tail
   - the last 2 cacheable messages

   `build_prompt_cache_plan` with `direct_native_tool_cache` moves one marker onto the last tool.
7. The current user message gets the memory-provider prefetch and `pre_llm_call` context appended through the `api_content` sidecar (`agent/turn_context.py::compose_user_api_content`).

The committed prompt-surface snapshot (`tests/fixtures/prompt_surface/`, produced by `scripts/ci/prompt_surface.py`) gave sizes. These are chars/4 renders of the real code for 9 surfaces, so they are still "estimated" in schema terms.

## Corrections to research/reports/hermes.md §5

- The report puts the env probe, bot-mode protocol and platform hint in the context tier unconditionally. They land there **only when a workspace snapshot exists**, meaning the coding posture is on.
  Otherwise they are appended to the end of the stable tier (`stable_parts.extend([*coding_trailing_parts, *post_workspace_parts])`). That is why the data has two platform-hint blocks.
- The coding posture activates only on interactive surfaces: `INTERACTIVE_CODING_PLATFORMS` is cli, tui, acp, desktop. Telegram, Discord and cron never get the coding brief or the workspace block.
- Compaction is confirmed: `threshold: 0.50`, raised to 0.75 for windows under 512K (`_SMALL_CTX_THRESHOLD_PERCENT`). The gateway's hygiene pass is a separate 0.85 safety net (`gateway/run_turn_hygiene.py`).
- "Learning loop" pieces in the request are prompt text only: `build_memory_guidance` and `SKILLS_GUIDANCE`.
  The loop itself runs **out of band**. `agent/background_review.py` forks the agent after a turn every `nudge_interval` (10) user turns or `creation_nudge_interval` (10) tool iterations, and writes memory and skills without touching the main context or cache.
- Mid-session memory writes do not reach the prompt. `format_for_system_prompt` returns a frozen load-time snapshot, and the store is reloaded from disk only in `invalidate_system_prompt`, which runs at compression.
- The honcho provider is not bundled. It is catalog-installed (`plugin-catalog/hermes-honcho-plugin.yaml`); the bundled providers are retaindb and byterover. Every external provider contributes a static `system_prompt_block` plus per-turn `prefetch` into the user message.

## Notable facts for the page

- **Biggest block:** the tool schemas, about 9.5k tokens for 21 stock CLI tools. The whole system prompt is only about 2.5k to 3.2k tokens on a stock install.
- **Cache breakpoints:**
  - after the stable tier, which ends at the coding brief or at the platform hint
  - after the volatile tier
  - after the ephemeral tail when present
  - the last 2 messages (the user message on the first request)
- **Toggles that invalidate the most cached tokens:**
  - `model_family`: gpt adds about 1.2k tokens *inside* the stable tier, so every model switch misses from early in the prefix.
  - `coding_posture`: moves the platform hint and adds the brief inside the stable tier.
  - Skills and memory live in the volatile tail by design, so their churn costs only the tail.
- Everything mid-session is routed into user messages or tool results:
  - `<memory-context>` recall
  - the `[OUT-OF-BAND USER MESSAGE]` steering marker
  - gateway, surface and skills-delta notes
  - subdirectory AGENTS.md appended to tool results (32,000-char cap)
- For `gpt-5`/`codex` models the system prompt is sent as role `developer` (`DEVELOPER_ROLE_MODELS`). This is a channel change the schema cannot vary by toggle, so it is noted in the identity block's purpose.
- Delegate children send one identical system prompt across siblings, with per-task text in the first user turn, so siblings share the cache.

## Did not fit the schema

- A block's position cannot depend on a toggle. The platform hint is modeled as two blocks: `platform-hint-stable` (no posture) and the hint folded into `workspace-snapshot` (posture).
- No OR clauses. "Not (cli AND workspace)" is approximated by the `coding_posture` toggle, which only makes sense on cli. Choosing messaging with posture on is an impossible state.
- The channel cannot vary per variant, so system-vs-developer for gpt-5 is only described.
- Breakpoints apply only on Anthropic-family routes. OpenAI-compatible routes send no markers; there is no route toggle.
- The out-of-band background review fork (a separate request that reuses the parent's prefix) has no slot.

## Open questions

- The stock install renders no SOUL.md difference: the seeded SOUL.md equals the default identity. It is unclear whether `hermes init` always seeds it.
- Which of the 21 stock tools stay eager when MCP servers connect. The tool_search catalog listing is bounded by min(4,000 tokens, 5% of the window).

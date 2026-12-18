# Research

## Method

Each harness was studied from source by a dedicated research agent working read-only in a local checkout, following the same 15-section outline: identity, architecture map, the agent loop, tools, context engineering, safety and permissions, extensibility, multi-agent, memory and persistence, surfaces, models and providers, evolution (from git history), design bets and their rationale, teaching excerpts, and a comparison table.

The parent agent then:

1. re-checked the claims most likely to be featured against source and git history (thresholds, defaults, dates, fork points, removals) and corrected the reports where they were wrong;
2. normalized the comparable facts into `data/` with evidence and a confidence level;
3. resolved every evidence pointer mechanically with `scripts/verify-evidence.ts`.

Corrections made during verification:

- Prime Agent's static-system-prompt commit (`71766abb2`) is dated 2026-09-08, not 09-09.
- Pi's steer/follow-up queue split (`d0a4c3702`) is committed 2026-01-03.
- Prime Agent's 95% compaction figure is a ceiling; output and reserve headroom can trigger compaction earlier.

## Sources

| Report | Source | Ref | As of |
| --- | --- | --- | --- |
| [claude-code.md](reports/claude-code.md) | Closed source: Anthropic docs, changelog and posts, plus captures of the shipped CLI | 2.1.348 | 2026-12-15 |
| [codex.md](reports/codex.md) | [openai/codex](https://github.com/openai/codex) | `709e721fb1` | 2026-12-15 |
| [hermes.md](reports/hermes.md) | [NousResearch/hermes-agent](https://github.com/NousResearch/hermes-agent) | `2c82b20007` | 2026-12-15 |
| [openclaw.md](reports/openclaw.md) | [openclaw/openclaw](https://github.com/openclaw/openclaw) | `75dfd8f596b` | 2026-12-15 |
| [pi.md](reports/pi.md) | [earendil-works/pi](https://github.com/earendil-works/pi) | `ad7432138` | 2026-12-15 |
| [prime-agent.md](reports/prime-agent.md) | [PrimeIntellect-ai/prime-agent](https://github.com/PrimeIntellect-ai/prime-agent) | `d46a3d41a` | 2026-12-15 |
| [t3code.md](reports/t3code.md) | [pingdotgg/t3code](https://github.com/pingdotgg/t3code) | `203ae39eed` | 2026-12-15 |
| [opencode.md](reports/opencode.md) | [anomalyco/opencode](https://github.com/anomalyco/opencode) | `487a556ca5` | 2026-12-15 |
| [qwen-code.md](reports/qwen-code.md) | [QwenLM/qwen-code](https://github.com/QwenLM/qwen-code) | `5091f3fd2d` | 2026-12-16 |
| [cursor.md](reports/cursor.md) | Closed source: cursor.com docs, changelog, release notes, blog and help center, staff forum posts, and Anysphere's Priompt repository | desktop 3.34, Terminal UI 2.0.13 | 2026-12-15 |

Paths inside each report are relative to that source's root.

## Provenance: Claude Code

Claude Code is closed source. Its report and data rest only on public material: Anthropic's documentation, changelog and engineering posts, the Apache-2.0 [sandbox-runtime](https://github.com/anthropics/sandbox-runtime) repository, and differential captures of the requests the shipped CLI sends (`scripts/capture/claude-code.sh`). Claims nothing public supports are left out. Captured prompt text may appear only as short quotes with commentary, never as a full prompt, and no code is quoted. Leaked or extracted source code, and writeups derived from it, are not sources; see `docs/project/DECISIONS.md`.

## Provenance: Cursor

Cursor is closed source, and unlike Claude Code it has no captures: Cursor's Terms of Service (§1.5) forbid reverse engineering, and every request is assembled on Cursor's servers, so a local capture would not show the final prompt anyway. Its report and data rest on Cursor's public documentation, changelog, release notes, blog and help center, on forum posts by Cursor staff (cited at `reported` confidence), and on Anysphere's MIT-licensed [Priompt](https://github.com/anysphere/priompt) library. Leaked or extracted Cursor prompts, prompt text coaxed out of a model, and intercepted traffic are not sources. Facts only those sources could supply are listed as gaps in the report.

## Reading the reports

The reports are research notes: long, dense, and written for someone who wants the mechanism. They are not edited for publication. Code excerpts are short quotations from the cited files under each project's license (Apache-2.0 for Codex and Qwen Code, MIT for the others). Claude Code and Cursor have no code excerpts.

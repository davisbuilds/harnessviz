# Operations

## Verify the citations

`pnpm check` proves the data is well-formed. It cannot prove the citations are real. For that, clone the upstream repositories into one directory and run the verifier:

| Harness | Directory name | Repository |
| --- | --- | --- |
| Codex | `codex` | https://github.com/openai/codex |
| Hermes Agent | `hermes-agent` | https://github.com/NousResearch/hermes-agent |
| OpenClaw | `openclaw` | https://github.com/openclaw/openclaw |
| Pi | `pi` | https://github.com/earendil-works/pi |
| Prime Agent | `prime-agent` | https://github.com/PrimeIntellect-ai/prime-agent |
| T3 Code | `t3code` | https://github.com/pingdotgg/t3code |
| opencode | `opencode` | https://github.com/anomalyco/opencode |
| Qwen Code | `qwen-code` | https://github.com/QwenLM/qwen-code |

```bash
HARNESS_CLONES_DIR=<dir> pnpm verify:evidence
```

Claude Code and Cursor are closed source and need no checkout; their evidence is public URLs (and, for Claude Code, captures; see below), and the verifier rejects repository paths or commits for them. For the others, it checks that every evidence path exists, every cited `symbol` occurs in its file, every commit exists, and every cited `capture` names a variant defined in `scripts/capture/<harness>.sh`. Public `url` evidence is counted but not fetched. It warns when a checkout's HEAD differs from the `source.ref` in the data, and it reports harnesses with no checkout as skipped rather than passed.

| Exit | Verdict |
| --- | --- |
| `0` | All required checkouts were present, at least one pointer was checked, and every checked pointer resolved. |
| `1` | A checked citation failed. This takes precedence even if other harnesses were skipped. |
| `2` | Verification was incomplete. Set `HARNESS_CLONES_DIR`, supply the listed checkouts, or check that the dataset contains evidence. |

**A clean run is only meaningful if the detector fires.** After changing the verifier, plant a missing path, a missing symbol, and a fake commit in a scratch copy of one harness file and confirm all three are reported with exit code 1. That control last passed on 2026-12-18 (3 of 3 caught, 2,555 real pointers resolved).

For git sources, paths and symbols are resolved at the recorded `source.ref` (`git cat-file` / `git show <ref>:<path>`), not the working tree, so a refreshed clone does not change the verdict; the run only needs that commit to be present in the checkout. On 2026-11-24, with every clone refreshed past its recorded ref, the ref-based check resolved 1,189 of 1,191 pointers and caught two symbols an in-progress anatomy file had taken from a newer HEAD.

## See what a data change does to the film

The film computes its figures from `data/`, so a data change can move numbers on screen without touching a page. `node scripts/film-captions.ts` prints everything the film says for every beat and every harness: the caption, the note under it, and the titles of the sources it cites. Run it before and after the change and diff the two:

```bash
node scripts/film-captions.ts > /tmp/before.txt
# change data/
node scripts/film-captions.ts | diff /tmp/before.txt -
```

Every changed line should trace to the data you changed; anything else is a surprise to explain before merging. On 2026-12-17, re-basing Codex's anatomy on its default model moved only Codex lines: its opening request, its largest share, its window share and its cache figures.

## Record a clip or a still of the film

`pnpm film:clip` draws the film frame by frame in Chrome and encodes the frames with `ffmpeg`, so it needs both installed (`CHROMIUM_PATH` points it at another Chromium). Output goes to `clips/`, which is not committed.

```bash
pnpm film:clip --chapter V                                    # a whole chapter, 1920×1080 at 60 fps
pnpm film:clip --beats 22-24 --harness codex --format vertical # beats by their #b= index, 1080×1920
pnpm film:clip --from 225 --to 240 --pick 6:codex --ui full   # switch harness six seconds in, keep the page chrome
pnpm film:clip --still 100 --format share --out prototypes/film/share.png
pnpm film:clip --help
```

A clip keeps the title and hides the harness picker, the link home and the transport unless `--ui full` asks for them. Recording runs at about a quarter of real time at 1080p60 on an M-series Mac. The last command above regenerates the link-preview picture; rerun it when the film's second chapter or its colors change.

## Check the film in a real browser

`pnpm test:browser` runs `tests/browser/`, which `pnpm check` and CI skip because they need Chrome. It loads the page, plays through every chapter and fails if anything is requested from another address; records the same stretch twice and fails unless every frame matches; and checks that captions change on the film's clock, that the speed button and its keys set the pace, that a caption change already waiting follows the clock when the recorder takes it, that a still lands on the moment asked for, and that the stage survives each way a clip can hide the page chrome. Run it after changing `prototypes/film.html`, `prototypes/film/player.js` or `scripts/film-clip.ts`.

## Capture a harness's real requests

Request anatomy (`data/assembly/`) can come from reading source, or from capturing what a shipped binary actually sends. Claude Code has no public source, so its anatomy comes only from captures.

```bash
scripts/capture/claude-code.sh <out-dir> default plan-mode mcp interactive   # any variants from the script
node scripts/summarize-capture.ts <out-dir>/default/001-anthropic.json        # structure, sizes, cache markers
node scripts/summarize-capture.ts <a>/001-anthropic.json --diff <b>/001-anthropic.json
```

The script runs the installed `claude` against `scripts/capture-requests.ts`, a local stand-in for the provider API that records each request and answers with a minimal streamed reply. Each variant gets a throwaway git project, an isolated `HOME`, config dir and git identity, and a dummy API key, so the operator's own memory, instructions, skills and name never enter the request. The `interactive` variant drives the TUI through `tmux` for two turns.

Rules:

- **Keep `<out-dir>` outside the repository.** Captures contain the vendor's prompt text. Publish only derived structure: labels, sizes, order, conditions, cache markers.
- **Not under an agent's scratchpad.** Claude Code deliberately skips instruction files there, so the CLAUDE.md block silently disappears. The script puts its projects in a fresh `mktemp -d` for this reason.
- **Check the detector.** A variant that should differ from `default` (for example `no-claude-md`) must produce a diff before an absence is trusted.
- **Know what a capture cannot see.** The stand-in is a gateway, and Claude Code caches differently behind one (identity marker, no global scope). The `direct` variant shows the other side: one real, billed request on the operator's own login, written to disk by Claude Code's `OTEL_LOG_RAW_API_BODIES=file:<dir>`. It runs only with `HV_CAPTURE_DIRECT=1`, and its body carries the operator's own instructions, memory and MCP servers, so read only its structure. Compaction and mid-session switches need longer scripted sessions.

Cite a capture as `{ "capture": "<variant>" }`, and record the version, date and method in the assembly's `capture` field.

## Refresh the research

Harnesses move weekly. To refresh one:

1. Update its checkout and note the new HEAD and date.
2. Re-run its deep dive against the 15-section outline in `research/README.md`, or diff the upstream history since the old ref and update the report by hand.
3. Update `data/harnesses/<id>.json` (`source.ref`, `asOf`, `commitCount`, changed dimensions), add timeline entries, and re-check any theme instance that cites it.
4. Lower `confidence` to `reported` for anything you did not re-check yourself.
5. Run `pnpm build:prototype-data` and commit the regenerated `prototypes/data.js` with the data; `pnpm check` fails while it is stale.
6. Run `pnpm check` and `pnpm verify:evidence`.

## Add a harness

1. Add its id to `HARNESS_IDS` in `src/data/schema.ts` and its checkout name to `CLONE_DIRS` in `scripts/verify-evidence.ts`. A closed-source harness still needs a `CLONE_DIRS` entry because the map is typed by harness id, but no checkout is read for it. The test suite then fails until steps 2–3 are done.
2. Write the report in `research/reports/` with an upstream link and ref, and no machine paths.
3. Write `data/harnesses/<id>.json`, an origin milestone, and any lineage edges and theme instances.
4. If no existing category fits a dimension, add one to `data/dimensions.json` with a description, rather than forcing a fit.
5. Map its request anatomy in `data/assembly/<id>.json` per `research/assembly/BRIEF.md`, and check it with `node scripts/validate-file.ts assembly data/assembly/<id>.json`. Cursor's anatomy is `documented` rather than read or captured: its prompt is assembled on Cursor's servers, so `data/assembly/cursor.json` rests on Cursor's public descriptions, unordered and never `verified`, as `research/proposals/cursor.md` proposed and the maintainer approved on 2026-11-27.

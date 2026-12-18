# harnessviz

How do AI agent harnesses actually work, and why do they differ?

harnessviz compares ten harnesses — **Claude Code**, **OpenAI Codex**, **Hermes Agent**, **OpenClaw**, **Pi**, **Prime Agent**, **T3 Code**, **opencode**, **Qwen Code**, and **Cursor** — and turns the findings into interactive diagrams: the agent loop each one runs, how its processes fit together, the design choices it makes on sixteen axes, how the projects borrowed from and forked each other, and how they changed over time.

Every fact is cited, with a confidence level: to a file, symbol, or commit in the upstream repository, or, for closed-source Claude Code and Cursor, to public documentation (and, for Claude Code, a reproducible capture of the requests the shipped CLI sends).

## What's here

| Path | Contents |
| --- | --- |
| `data/` | The structured, cited dataset every page reads. |
| `research/reports/` | Long-form deep dives, one per harness, on a shared 15-section outline. |
| `prototypes/` | `film.html`, the animated film the site will be built around, and its scripts. |
| `src/data/` | The schema and loader. |
| `scripts/verify-evidence.ts` | Resolves every citation against local checkouts. |

## Running

```bash
pnpm install --frozen-lockfile
pnpm check
```

To watch the film:

```bash
pnpm film   # then open http://localhost:8770/film.html (set PORT to change it)
```

`pnpm film:clip --chapter V` records a chapter to `clips/` as a video (it needs Chrome and `ffmpeg`); `docs/system/OPERATIONS.md` has the options.

To re-verify the citations, clone the upstream repositories into one directory (names in `scripts/verify-evidence.ts`) and run `HARNESS_CLONES_DIR=<dir> pnpm verify:evidence`.

## License

MIT; see [`LICENSE`](LICENSE). It covers this repository's own code, data and writing. Short excerpts quoted from the harnesses' repositories stay under those repositories' licenses (MIT or Apache-2.0) and are cited by path, text quoted from vendors' documentation stays theirs, and the fonts in `prototypes/film/fonts/` are under the SIL Open Font License.

## Status

Research and data are in place; the site is at the prototype stage. See `docs/project/ROADMAP.md`.

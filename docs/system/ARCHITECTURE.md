# Architecture

harnessviz has three layers. Research reports are the long-form source. The data layer is the structured, cited contract. Pages are views over the data.

```
research/reports/*.md   →   data/*.json   →   prototypes/ (later: the site)
  (prose, per harness)       (schema-checked,      (read data, never
                              cited, versioned)     restate facts)
```

## Authorities

| Question | Owner |
| --- | --- |
| What shape may data take? | `src/data/schema.ts` (zod). |
| Is the data internally consistent? | `tests/data.test.ts`, run by `pnpm check` and CI. |
| Is a cited path, symbol, or commit real? | `scripts/verify-evidence.ts` against local checkouts at the recorded `source.ref`. |
| Is a claim true? | The upstream repository at the recorded ref. Reports and data are secondary. |
| Why a harness made a choice | Upstream docs, commit messages, and code comments, quoted in reports and summarized in `bets`. |

When a report and the data disagree, re-check the source and fix both.

## Data files

| File | Contents |
| --- | --- |
| `data/harnesses/<id>.json` | One harness: identity, source ref, process model (components and labeled edges), loop steps mapped to generic stages, one value per comparison dimension, design bets, teaching excerpts. |
| `data/dimensions.json` | The 16 comparison axes, each with a question and a closed set of categories. A harness's answer must use one of them. |
| `data/decisions.json` | The 11 engineering decisions pages present: each groups one or more dimensions (every dimension in exactly one) under a question, with a summary and related themes. |
| `data/gates.json` | One command followed through every harness's default settings: who decides whether it runs, whether a sandbox is around it, how, and the team's stated reason, each cited. Categories say what a harness can do; this says what happens out of the box. The film's gate chapter also tells the latest reversal of an approval default from `data/timeline.json`. |
| `data/loop-stages.json` | The ten generic loop stages (intake → persist) that make different loops comparable. |
| `data/timeline.json` | Dated milestones, kept in date order, each tied to a harness and a kind (origin, rewrite, removal, reversal, …), and to the dimensions it changed. |
| `data/lineage.json` | Directed edges between harnesses: forked-from, embedded, internalized, drives, borrowed-idea, compatible-with. |
| `data/ancestors.json` | Parent projects outside the studied set (Gemini CLI for Qwen Code, Crush for opencode, VS Code for Cursor), kept apart from lineage edges so every edge's two ends stay studied harnesses. Evidence belongs to `harness`. |
| `data/themes.json` | Cross-harness convergences, each with participating instances and deliberate counterexamples. |
| `data/assembly/<id>.json` | Request anatomy: the toggles that change a session, the first request's blocks in order (channel, size, cache tier, conditions, variants), what gets injected during a session, what survives compaction, and what the harness does on its own while a session sits idle so the prompt cache does not go to waste (`idle`: keep it warm with cheap requests, or compact while it is still warm; `on` says whether a default install does it). `basis` says whether it was read from source, captured from the shipped binary, or `documented` from the vendor's public descriptions when the request is finished where it cannot be read (Cursor). A documented anatomy may be unordered (`ordered: false`) and use `unknown` channels and cache tiers; it has no sizes or cache markers, cites public URLs only, and is never `verified` (`assemblyProblems` enforces this). |

### Evidence and confidence

Every dimension value, loop step, bet, milestone, lineage edge, theme instance, and anatomy block carries `evidence`. A pointer is one or more of: `path` (relative to that harness's repository root) with an optional `symbol` that must appear in the file; `commit`; `capture`, a variant of `scripts/capture/<harness>.sh` whose recorded request shows the claim; or `url`, a public document. It may add a `note`. The repository an evidence pointer refers to is:

- the harness file's own `id`, for anything inside a harness file;
- `harness`, for timeline entries and theme instances, except that a theme-instance pointer may set its own `harness` to cite the other side of the relation it describes (Prime Agent's fork commit for Pi's instance, T3 Code's Cursor driver for Cursor's); the verifier then resolves it in that harness's repository at its `source.ref`, under that harness's source rules. No other evidence may set `harness`;
- `from`, for lineage edges;
- `harness`, for anatomy files and outside ancestors.

`confidence` is `verified` (re-checked against source), `reported` (from a deep-dive report with citations, not re-checked), or `inferred` (reasoned from indirect evidence). Pages should show it.

### Normalized numbers

Dimension values may carry `numbers` for charts. `triggerPctOf200k` on `compaction` is the occupancy at which auto-compaction fires on a 200,000-token window, so harnesses that express thresholds differently (a percentage, window minus a reserve, a ceiling) can share one axis. It is a simplification; the `detail` text states the real rule.

`declaredTools` on `tool_interface` is the number of tools declared to the model, each with its own schema, in the first request of a default session. It leaves out tools reachable only from inside a code tool, tools behind a search tool, and placeholders. Every open-source harness that defines its own tools has one; the `detail` text names the session it assumes.

## Pages

Pages load the JSON and render. They should:

- derive every label, number, and category from data;
- show confidence and link evidence to the upstream file or commit at the recorded ref (GitHub: `<repository>/blob/<ref>/<path>` or `<repository>/commit/<sha>`);
- show a closed-source harness's provenance (public documents, and captures of the shipped binary where they exist) wherever its data appears.

The site will be built in Astro (see `docs/project/DECISIONS.md`). Until it exists, prototypes are standalone HTML pages in `prototypes/` that load `prototypes/data.js`, a generated bundle (`pnpm build:prototype-data`) that sets `window.HARNESS_DATA` to the validated dataset plus per-harness `links` (upstream URL prefixes at the recorded ref, or `null` when there is no public repository), and `window.HARNESS_LOGIC` to the functions of `src/data/assembly.ts` with their types stripped. The bundle is committed: regenerate it after any change to the data or that file and commit it with the change. `tests/prototype-bundle.test.ts`, part of `pnpm check`, fails when the committed file differs from what the builder makes, and the publication-hygiene scan in `tests/data.test.ts` covers it like any other published file. The builder's output depends only on `data/` and `src/data/assembly.ts`: no timestamps or machine paths, and the same bytes on every Node version tried (24.22 to 26.13).

**The film as a static page.** At any commit on `main`, `prototypes/film.html`, `prototypes/film/**` and `prototypes/data.js` together are the complete film; nothing else is needed and nothing is built. davisbuilds.net serves it at `https://davisbuilds.net/harnessviz/` by copying those files from a pinned commit of this repository, with `film.html` as `harnessviz/index.html` and the rest beside it (see `docs/project/DECISIONS.md`). Everything the page loads is addressed relative to it, so it works under any folder whose address ends in a slash. Its canonical link, `og:url` and absolute `og:image` and `twitter:image` name that public address, and its header links home to `https://davisbuilds.net/`, because the page carries no site header of its own; `tests/film-page.test.ts` checks both.

| Prototype | Way in |
| --- | --- |
| `prototypes/film.html` | "One turn": a short film that follows one request through a harness, in seven chapters (the loop, the request, the cache, the window filling, the tools, the gate, the eleven decisions). It plays, pauses, scrubs and steps; switching harness redraws the frame from that harness's data. See "The film" below. |

### The film

`prototypes/film.html` is the current design direction (see `docs/project/DECISIONS.md`): one stage, one idea per beat, one line of narration, and sources in a drawer instead of on the page. Its code is in `prototypes/film/`:

| File | Role |
| --- | --- |
| `core.js` | Easing, color, paths a dot travels along, and a small canvas pen (text, shapes, hit regions, the travelling dot). |
| `model.js` | View models over the data: a resolved request, its groups, cache reuse for a changed setting, compaction fates, each tool list with its count and the instructions beside it, how the harnesses split on each decision. Calls `HARNESS_LOGIC`; holds no facts. |
| `parts.js` | Small drawings more than one scene uses: the loop marker, and the person, reviewer and hand-off icons. |
| `scene-loop.js`, `scene-window.js`, `scene-tools.js`, `scene-gate.js`, `scene-coda.js` | The scenes. Each is a list of beats (animation length, caption, sources) and one `draw(pen, clock, frame)` that is a pure function of time, so scrubbing and stepping show exactly what playback shows. |
| `timeline.js` | Lays the beats out in time and gives each scene its clock. A beat shows its caption, waits, animates, then rests; its length comes from the animation and from reading the longest caption any harness gives it. |
| `fonts/`, `share.png` | The two typefaces, served by the page itself with their licenses (see `fonts/README.md`), and the 1200×630 picture a link preview shows. |
| `player.js` | Transport (play, scrub, step, and a speed button from 0.75× to 2×), harness switching, tooltips and the sources drawer. `Film.advance(seconds)` hands the clock to a caller: from then on the film, and the timer that swaps captions, move only when it is called. Shortens a chapter label on the track to its numeral when it would run into the next one. |

Rules a scene follows:

- **Facts come from the data.** A caption that states a number or a name builds it from `model.js`. Framing sentences that state no fact about a harness are written in the scene.
- **Every beat cites.** A beat's `src` lists the claims on screen with their evidence and confidence; the drawer renders them and always shows the harness's provenance.
- **Illustration is labeled.** Conversation growth has no sizes in the data, so the film hatches it and says so. Tool results have none either, so the tools chapter's two call sketches say they are sketches.
- **Bars that share a stage share a scale.** In the tools chapter every tool list, the instructions beside it and what an example MCP server adds are drawn at one pixels-per-token rate; a harness with no public sizes gets a dashed placeholder.
- **A measurement stays with what was measured.** Claude Code's reviewer figure is drawn only into Claude Code's machine; with another harness selected the dots fade where they stand.
- **Tooltips follow what is visible.** A diagram registers its hover regions only while it is mostly on screen, and a morph between diagrams blends harnesses the same way on both sides.
- **One color system at a time.** Blocks are colored by purpose (six groups of the block kinds, a grouping the page owns) or by cache tier, never both. In the cache chapter gold means cached and coral means sent fresh.
- **A closed or unordered anatomy is shown as a list of parts**, never drawn to scale.
- **Motion can be followed.** Nothing moves until the caption has had a moment; a main move takes roughly one and a half to two and a half seconds; the travelling dot keeps a steady speed, rests at each stop and lights what it rests on; nothing jumps between frames.
- **Nothing comes from another site.** The page loads its scripts, fonts and data from its own folder and makes no request elsewhere.

`tests/film.test.ts` loads the scenes without a browser and checks that every beat can caption and cite every harness, and that the sizes and cache figures in captions equal what `src/data/assembly.ts` computes. It also draws every scene without a browser and checks the motion: the dot's top speed, its rests, the pause before each animation, and the time left to read each caption. For the tools chapter it also checks that the rows keep their harness while they regroup, that the bars share one scale, and that the timeline has one dot per dated change.

`pnpm film` serves the page with the bundle built fresh on each load and nothing cached, so a reload always shows the current scripts and data, whether or not the committed bundle has been regenerated yet.

`pnpm film:clip` (`scripts/film-clip.ts`) records the film to a video or a still. A clip keeps only the title by default: the harness picker, the link home and the transport are hidden. It opens the page in Chrome, takes the clock with `Film.advance`, steps the page's CSS transitions by the same amount, and photographs each frame, so a clip is the same every time and does not depend on how busy the machine is. `pnpm test:browser` uses the same driver for the checks that need a real browser (see `docs/system/OPERATIONS.md`).

### Links between mechanism and decisions

The data ties each harness's mechanism to its decisions, so pages draw these links instead of guessing them. Each dimension value's `livesIn` names the process-model components that shape the decision, with its own evidence and confidence. Each loop step's `runsIn` names the components that run it, covered by the step's evidence. Bets, milestones and themes name the dimensions they bear on. Tests require full coverage, and a source-verified `livesIn` must cite a path inside one of the components it names. The evidence verifier checks the link evidence like any other. No page draws them yet: the film states decisions without placing them in a machine, and the backlog lists the chapters that would.

### Request anatomy

`src/data/assembly.ts` holds the shared logic: `resolveRequest` evaluates every block's `when` clauses and picks the first matching variant, and `assemblyProblems` catches what the schema cannot (clauses on undeclared toggles, impossible values, dangling refs). A `when` list (and a variant's `when`, a `breakpointWhen`, an injection's `when`) holds when every clause in it holds; an empty list always holds. A clause names one toggle and the value or values it must have, or is `{ "anyOf": [...] }`, two or more such toggle clauses of which at least one must hold, for a condition one toggle cannot state ("coding posture off, or a messaging or cron surface"). An `anyOf` does not nest. The film calls this logic directly through `window.HARNESS_LOGIC`, and `tests/prototype-logic.test.ts` checks the bundled copy against the source on every toggle of every anatomy.

A toggle may map to a `generic` condition (`plan_mode`, `mcp_servers`, `non_interactive`, …) so a page can flip one condition across every harness; an enum toggle names the option that means "on" in `genericValue`. `cacheBreakpoint` places provider cache markers: `true` puts one right after that block whenever it is present; a group name (`"tools"`, `"system-end"`) puts one after the group's last present block, for markers whose position depends on the toggles (`breakpointsAfter` in `src/data/assembly.ts`). `breakpointWhen` makes a marker conditional, for example only on Anthropic routes, since OpenAI Responses caches implicitly and sends no markers. `cachedPrefix` is how much of a request its own cache can serve to a later request that extends it, such as the next turn: the prefix up to the last marker, or the whole request with implicit caching. `cacheReuse` estimates what a cache written by a default session can serve under other conditions: nothing after a change to a `cacheDomain` toggle (model, provider), the matching prefix with implicit caching, the prefix up to the default session's last marker before the change with explicit markers, and never a prefix shorter than the assembly's `cacheMinimum`. Sizes are characters ÷ 4: `measured` from a captured request, `estimated` from static text in source. Pages list an unordered anatomy instead of stacking it, and never compute a size or cache reuse for it (`cacheReuse` returns null).

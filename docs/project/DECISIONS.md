# Decisions

## Open

### What the film still has to cover

The film is the design direction (below). Open: which chapters to add next and in what order (the backlog lists candidates), and when it moves into the Astro site.

## Settled

### The film is served at davisbuilds.net/harnessviz/ from a committed bundle (2026-12-18)

Until the Astro site exists, the film is published as an ordinary first-party static page at `https://davisbuilds.net/harnessviz/`. davisbuilds.net copies `prototypes/film.html` (as `harnessviz/index.html`), `prototypes/film/` and `prototypes/data.js` from this repository at a pinned commit, with no build step on its side, and moves the pin to publish a new version. The contract is that at any commit on `main` those three paths are the complete, working film. That is why `prototypes/data.js` is committed rather than generated (a test in `pnpm check` holds it equal to what the builder makes), why the page names its public address in its head tags, and why it carries a small link home in its own header instead of the site's header. Building the bundle on the site's side instead would give that site this repository's toolchain and data. This interim arrangement does not change the decision below that the eventual Astro site lives in its own repository.

### Design direction: one film (2026-12-15)

The maintainer found eight prototypes too many to evaluate and the pages too dense with text, and handed design authority to the agent for now, with this brief: keep the building blocks, make the visualizations beautiful and explanatory, and make it feel like a live explainer video. The direction taken is one film, `prototypes/film.html` ("One turn"), instead of a set of pages:

- **One stage.** One idea per beat and one line of narration. Objects persist and transform (the request bar becomes a row among ten, then a sliver of the context window) instead of new panels appearing.
- **Live.** It plays like a video but every frame is computed from the data, so the viewer can pause, scrub, step, change a harness's settings, or switch harness and watch the same frame redraw.
- **Sources off the stage.** Evidence, confidence and provenance for whatever is on screen sit in a drawer, one key away, so nothing is uncited but nothing crowds the picture.
- **Scope of the first cut.** Five chapters: the loop, the request, the cache, the window filling, and how the ten harnesses split on the eleven decisions.

The maintainer watched the first cut, accepted the direction for its simplicity and design, and asked for the motion to be retimed. The rules it now follows are in `docs/system/ARCHITECTURE.md`.

The eight earlier prototypes (`explorer`, `story`, `atlas`, `anatomy`, `casebook`, `switchboard`, `flight-recorder`, `scenarios`) were retired on 2026-12-15 with the maintainer's agreement. Four of their ideas have no place in the film yet and are worth returning to: each team's stated reasons and their costs (`casebook`), a harness's parts and how they connect (`casebook`, `explorer`), milestones and lineage on a time axis (`atlas`), and everyday situations compared across harnesses (`scenarios`).

Inputs the maintainer gave on 2026-11-26, which still hold:

- **Reader.** An engineer who uses some of these harnesses deeply every day and wants the subtle differences between them, and the reasons behind each team's engineering decisions.
- **Downstream content** (essays, posts) should not drive the design; it can follow from what the site shows.
- **Desktop first**, with a deliberately designed simplified phone view.
- **About ten harnesses** once Cursor is added, stable for the foreseeable future, so one color and lane per harness still works.
- **Snapshot first, living later.** The goal is to show how a harness changed over time and how that changed its behavior. Data should carry dated versions from the start so history is additive.

### The dataset follows upstream month by month (2026-12-15)

Every harness was moved from its late-November snapshot to its upstream state of 2026-12-15, with each claim re-read at the new ref and the month's changes recorded in `research/refresh-2026-12.md`. Rulings made with that refresh:

- **Cursor stays one entry.** Its terminal agent now ships as `grok` under the Grok Build name and is configured separately from the editor's Agents Window. Claims describe the editor and Agents Window unless they say otherwise. Revisit if the terminal's prompt assembly or tool interface is documented as diverging.
- **Grok Build product documentation is citable for Cursor.** Pages that exist only on `docs.grok.com`, and the Grok Build release notes on `grok.com`, may be cited, limited to that product's documentation. Everything else in "Cursor rests on public sources only" still holds.
- **Themes.** Prime Agent leaves "A second model guards the first": its daemon sessions dropped the review before self-refinement on 2026-11-25, and only print mode still reviews. Prime Agent joins "Harnesses are becoming components of other harnesses" for its Agent2Agent server. Hermes joins "Maturity looks like deletion" for moving five messaging platforms out of core, worded as a move and not a deletion. The cache-first claim now reads "never edited into the system prompt outside a model switch", because Prime Agent, Pi and opencode change the prompt on a model switch, which breaks the cache anyway.

The refresh had one reader per harness and a spot check; it has had no independent second read (see the backlog).

### Theme evidence may come from either side of the relation (2026-12-15)

A theme instance describes a relation between harnesses, so evidence from the other harness's repository counts toward verifying it. Such a pointer names its own `harness`; the verifier resolves it against that harness's checkout, recorded ref and source rules. The field is allowed on theme-instance evidence only. First uses: the Pi instance of "harness as component" cites Prime Agent's fork commit, and the Cursor instance cites T3 Code's Cursor driver.

### Qwen Code's comments about Claude Code are citable (2026-12-15)

Qwen Code's public source comments describe parts of Claude Code, sometimes naming its internal files, constants and minified identifiers, and label some passages as taken verbatim from a Claude Code binary. The maintainer ruled that the repository is public, so these comments are citable for any claim, attributed to Qwen Code: a claim says what Qwen Code's source describes, not what Claude Code does first-hand. Passages labelled verbatim are cited by path and described, never copied into the data. This is the one exception to "Claude Code rests on public sources only" below; leaked or extracted source code and writeups derived from it stay excluded. Claude Code's own claims do not yet cite these comments: the verifier rejects repository paths for a closed-source harness (see the backlog).

### Cursor's redirected docs are accepted as served (2026-12-15)

By 2026-12-14 every cited `cursor.com/docs/*` and `cursor.com/help/*` page answered with a redirect to docs for the renamed product, Grok Build, and most of those pages were updated after the 2026-11-26 snapshot. The maintainer ruled that claims are graded against the pages as served, with the read dates recorded: all were re-read on 2026-12-14 and 2026-12-15. The data keeps the cursor.com URLs, the harness keeps the name Cursor, and `source.caveat` in `data/harnesses/cursor.json` carries the record, because evidence has no retrieval-date field. The rejected options were checking archived copies near the snapshot date, returning every such claim to `reported`, and re-snapshotting the product under its new name. The Cursor snapshot therefore mixes November and December facts.

### A condition can hold under any of several toggles (2026-12-15)

A `when` clause can be `{ "anyOf": [...] }` over two or more plain toggle clauses, with no nesting. The rejected option was splitting such a block into one copy per toggle, which duplicates text that can drift. Each prototype page carries its own copy of the evaluator, and a test holds every copy equal to the TypeScript one.

### Stack and shape: Astro, organized around decisions (2026-11-26)

The site is an Astro project in its own repository, served at davisbuilds.net/harnessviz, rather than a monorepo with davisbuilds.net. The research pipeline (checkouts, captures, the evidence verifier) has a different lifecycle and visibility from a personal site, and essays already publish there from the maintainer's notes. The site does two things as one experience: it shows how each harness works (its process model, loop, request anatomy and session over time, as first-class views) and why it was built that way (engineering decisions, each showing how every harness chose and why). The machine is the map: decisions attach to the parts of each harness's mechanism they shape, and a reader moves freely between "how Codex works" and "why harnesses split on sandboxing". The Story prototype was to be the spine; the film replaced it on 2026-12-15. The data layer stays framework-agnostic; pages read `src/data/` through Astro at build time. Next.js static export was the alternative, rejected because nothing needs React throughout or a server.

### Documented anatomies and a prompt-assembly dimension (2026-11-27)

The maintainer approved both proposals in `research/proposals/cursor.md`. A request anatomy may be `documented` from the vendor's public descriptions when the request is finished where it cannot be read or captured: unordered if the order is not public, `unknown` channels and cache tiers, no sizes or cache markers, public URLs only, never `verified`. Pages list such an anatomy instead of drawing it to scale. A new dimension, `prompt_assembly`, records who builds the final request (`client`, `client-plus-provider-state`, `vendor-server`, `delegated`), because it decides what this study can know about a harness.

### Cursor rests on public sources only (2026-11-26)

Cursor is added as `source.kind: "closed-source"` with no captures. Its claims cite cursor.com documentation, the changelog and release notes, Cursor's blog and help center, posts by verified Cursor staff on the Cursor forum (at `reported` confidence), talks by Cursor staff, and Cursor's public repositories (Anysphere's MIT-licensed Priompt). Excluded: leaked or "extracted" Cursor system prompts, prompt text coaxed out of a model, and anything from reverse engineering, intercepted traffic or non-public endpoints, which Cursor's Terms of Service §1.5 forbids. Cursor is not installed or run for the research. A fact available only from an excluded source is left out and named as a gap in the report. Published text is quoted only in short quotes under 200 characters, with attribution. Because Cursor assembles the prompt on its servers, it has no `data/assembly/` file until the schema can say an anatomy is documented rather than read or captured; see `research/proposals/cursor.md`.

### Prompt text: structure and short quotes, never the full text (2026-11-26)

A harness's prompt text may be used when it was observed from the maintainer's own use through a supported channel: captures of the shipped binary (for Claude Code, `scripts/capture/claude-code.sh`, including the documented raw-request logging) or the vendor's own published material. From it, pages may publish structure (blocks, order, sizes, cache markers), comparisons across models and harnesses, and short quotes with commentary. They never publish a full prompt text verbatim; analysis of structure and differences is the more useful product anyway.

Excluded as sources: leaked or extracted source code, and prompt text coaxed out of a model by asking it to repeat its instructions, which is unverifiable, fixed to one model's harness at one moment, and for some vendors against their terms. Copies on GitHub do not change either point.

For closed-source harnesses, `quoteProblems` in `src/data/assembly.ts` enforces the quoting part: each quote at most 200 characters, at most 1,500 quoted characters per harness so the quotes cannot reconstruct the prompt, and each quote's block cites a capture or a public URL. Open-source harnesses quote under their licenses as before.

### harnessviz keeps its own look (2026-11-26)

The site keeps the visual language of its prototypes rather than inheriting davisbuilds.net's, even if it is served there. Both are expected to keep changing.

### Claude Code rests on public sources only (2026-11-25)

Claude Code is `source.kind: "closed-source"`. Its claims cite Anthropic's docs, changelog and posts, the Apache-2.0 sandbox runtime, and captures of the shipped CLI (`scripts/capture/claude-code.sh`). The verifier rejects repository paths or commits for it. Leaked or extracted source code is never a source, and neither are third-party writeups about Claude Code's internals, which trace back to the same March 2026 leak. A claim with no public basis is left out rather than cited from one of them. The rejected option was leaving Claude Code out of the study.

### Outside ancestors live beside lineage, not in it (2026-11-25)

Qwen Code forked from Gemini CLI and opencode shares an ancestor with Charm's Crush, but neither parent is studied. They go in `data/ancestors.json` and pages draw them as ghost spurs or list them as "outside this study". Lineage edges stay harness-to-harness, so every page that resolves both ends keeps working.

### Theme: prompts and tools are tuned to the model family (2026-11-25)

Proposed independently by the opencode and Qwen Code passes. It was added after re-checking five instances against source or captures: Qwen Code, opencode, Prime Agent, Hermes, and Claude Code.

### Data before design (2026-11-19)

Facts live in schema-checked JSON with per-claim evidence and confidence, and pages only render them. This lets several prototypes share one verified dataset and keeps the eventual site, essays, and posts consistent. Revisit only if a page needs facts the schema cannot express; extend the schema rather than hard-coding.

### Closed category sets per dimension (2026-11-19)

Each comparison dimension has a fixed list of categories, and every harness must pick one. This makes grouping, color, and comparison mechanical. The cost is some lossy bucketing, which each value's `detail` text compensates for. Add a category when a harness genuinely doesn't fit.

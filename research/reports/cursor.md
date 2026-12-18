# Cursor (Anysphere) — Harness Report

## Refresh 2026-12-15

New ref: desktop **3.34** (2026-12-10) and Terminal UI **2.0.13** (2026-12-05), both released under the name Grok Build. Every cited docs and help page was re-read on 2026-12-15 as served after its redirect to docs.grok.com; `cursor.com/docs/cli/changelog` and `cursor.com/docs/release-notes/ide` now redirect to the combined Grok Build release notes at grok.com/product/build/changelog. No new Cursor blog post appeared after 2026-11-26; the one new cursor.com changelog post is "Multiplayer Agents Everywhere you Work" (2026-12-07). The body below is the 2026-11-26 report, left as written. Superseded there:

- **Header, §2 and §10: the CLI.** Grok Build 2.0 (2026-11-30) "unifies the Grok Build terminal interface with Cursor's upgraded agent harness" ([cli-cl]). The terminal surface is now the `grok` Terminal UI: `grok -p` with `--output-format` plain, json or streaming-json, and ACP as `grok agent stdio` ([cli-headless], which [cli-output] and [cli-acp] now also redirect to). `cursor-agent` is documented as "the legacy CLI" and migrates with `cursor-agent update --channel grok`. The `agent acp` command, `text|json|stream-json`, `--stream-partial-output`, the `system/init` event with `apiKeySource`, and the §6 statements about `--force`/`--yolo` and the client-side headless check are no longer on the pages those keys now serve.
- **The two surfaces are configured differently.** The docs now say the Agents Window and the Terminal UI differ in "real per-surface differences, not documentation drift". Terminal UI hooks are PascalCase files under `.grok/hooks`, only `PreToolUse` and `UserPromptSubmit` can block, the default timeout is 5 seconds, and project hooks need `/hooks-trust` ([hooks]). Its rules are `*.md` files in `.grok/rules` (plus `.cursor/rules` and `.claude/rules` `.md` files), each loaded in full every session ([rules]); its skills come from `.grok/skills` and `~/.agents/skills` ([skills]); its subagents nest up to five levels (two in the Agents Window, §8), have different built-ins (general-purpose, explore, plan) and can message each other ([sub], [cli-cl]). Its permission modes are Ask, Auto (the default) and Always-approve, with allow and deny rules in `config.toml` ([cli-perm] = https://cursor.com/docs/cli/reference/permissions). The §3 to §9 claims describe the Agents Window.
- **§5 Compaction.** "The latest user request 'word for word' (CLI, 2026)", the `/compress` and `/compact` aliases, and background summaries in long CLI sessions cited [cli-cl], which now serves the Grok Build release notes, where those Cursor CLI entries are absent. They stay at `reported`.
- **§1 and §11.** The models page no longer carries the phrase "Jointly trained by Cursor and SpaceXAI"; it lists Grok 4.7, 4.6, 4.5 and Composer 2.5 as Grok Build's own models. "Cursor Router" is now "Grok Build Router" ([models]).
- **§8 Subagents.** 3.33 (2026-12-09): in Max Mode subagents get the same large-context model as the main chat, and each uses its own configured effort level ([cli-cl]).
- **§8 Cloud agents.** Since 2026-12-07 cloud agents started from Slack, Microsoft Teams, Linear, GitHub and Jira are multiplayer by default: they run under team-owned service accounts, and they use the auth, attribution and billing of the teammate who steers them ([multiplayer](https://cursor.com/changelog/multiplayer-slack)).
- **§7 MCP and hooks.** 3.34 (2026-12-10): local MCP servers no longer receive the user's sign-in, and hooks on MCP tool calls receive the call ID and server name ([cli-cl]).
- **Still as written.** These were re-read on 2026-12-15 and still hold: the per-model harness, server-side prompt building ([byok], [data-use]), Auto-review and the sandbox ([run-modes]), the dates and figures in every cited blog post, the semantic-search history ([b-sem], [b-index]), the Agent SDK's removal of semantic search ([asdk-config]), and the Search doc's statement that no codebase embeddings are stored ([search]).
- **New open question.** The Terminal UI signs in through the browser or with `XAI_API_KEY`, and it supports custom model endpoints. The docs do not say whether its requests still go through Cursor's backend for final prompt building.

Sources: public material only, as of Cursor IDE **3.31** and CLI **2026.11.19** (2026-11-26). Cursor is proprietary and has no public source repository. This report rests on Cursor's documentation at cursor.com/docs, the help center, the changelog and per-product release notes, Cursor's blog, posts by verified Cursor staff on the Cursor forum (cited at `reported` confidence), and Anysphere's MIT-licensed [Priompt](https://github.com/anysphere/priompt) repository. No source code, binary, traffic capture or extracted prompt was used, and Cursor was not installed or run. Cursor's Terms of Service §1.5 forbid reverse engineering the service, and leaked or "extracted" Cursor prompts and prompt text coaxed out of a model are excluded on principle (see `docs/project/DECISIONS.md`). Prompt text that appears below was published by Cursor itself, in its blog, and is quoted only in short excerpts.

Changelog entries are cited as `CL x.y` with their date and link to `https://cursor.com/changelog/<slug>`. Docs and posts are cited by short key:

| Key | URL |
| :- | :- |
| [overview] | https://cursor.com/docs/agent/overview |
| [prompting] | https://cursor.com/docs/agent/prompting |
| [run-modes] | https://cursor.com/docs/agent/security/run-modes |
| [search] | https://cursor.com/docs/agent/tools/search |
| [terminal] | https://cursor.com/docs/agent/tools/terminal |
| [plan] | https://cursor.com/docs/agent/plan-mode |
| [rules] | https://cursor.com/docs/rules |
| [skills] | https://cursor.com/docs/skills |
| [sub] | https://cursor.com/docs/subagents |
| [hooks] | https://cursor.com/docs/hooks |
| [mcp] | https://cursor.com/docs/mcp |
| [cli-headless] | https://cursor.com/docs/cli/headless |
| [cli-output] | https://cursor.com/docs/cli/reference/output-format |
| [cli-using] | https://cursor.com/docs/cli/using |
| [cli-acp] | https://cursor.com/docs/cli/acp |
| [cli-cl] | https://cursor.com/docs/cli/changelog |
| [cloud] | https://cursor.com/docs/cloud-agent |
| [cloud-sec] | https://cursor.com/docs/cloud-agent/security |
| [sdk] | https://cursor.com/docs/sdk/typescript |
| [asdk-config] | https://cursor.com/docs/agent-sdk/reference/agent-config |
| [models] | https://cursor.com/docs/models-and-pricing |
| [ide-rn] | https://cursor.com/docs/release-notes/ide |
| [byok] | https://cursor.com/help/models-and-usage/api-keys |
| [data-use] | https://cursor.com/data-use |
| [help-term] | https://cursor.com/help/ai-features/terminal |
| [b-codex] | "Improving Cursor's agent for OpenAI Codex models", 2025-12-04: https://cursor.com/blog/codex-model-harness |
| [b-harness] | "Continually improving our agent harness" (Stefan Heule, Jediah Katz), 2026-04-30: https://cursor.com/blog/continually-improving-agent-harness |
| [b-dcd] | "Dynamic context discovery" (Jediah Katz), 2026-01-06: https://cursor.com/blog/dynamic-context-discovery |
| [b-sem] | Semantic search evaluation, 2025-11-06: https://cursor.com/blog/semsearch |
| [b-index] | "Securely indexing large codebases" (Jeremy Stribling), 2026-01-27: https://cursor.com/blog/secure-codebase-indexing |
| [b-selfsum] | Self-summarization (Federico Cassano, Sasha Rush), 2026-03-17: https://cursor.com/blog/self-summarization |
| [b-sandbox] | "Implementing a secure sandbox for local agents", 2026-02-18: https://cursor.com/blog/agent-sandboxing |
| [b-autoreview] | "Governing agent autonomy with Auto-review", 2026-06-11: https://cursor.com/blog/agent-autonomy-auto-review |
| [b-composer] | Composer, 2025-10-29: https://cursor.com/blog/composer |
| [b-c2] | Composer 2, 2026-03-19: https://cursor.com/blog/composer-2 |
| [b-c2tr] | Composer 2 technical report, 2026-03-27: https://cursor.com/blog/composer-2-technical-report |
| [b-c25] | Composer 2.5, 2026-05-18: https://cursor.com/blog/composer-2-5 |
| [b-c3] | Cursor 3 (Michael Truell, Sualeh Asif), 2026-04-02: https://cursor.com/blog/cursor-3 |
| [b-cli] | Cursor CLI, 2025-08-07: https://cursor.com/blog/cli |
| [b-priompt] | "Prompt design" (Arvid Lunnemark), 2023-06-11: https://cursor.com/blog/prompt-design |
| [b-jb] | Cursor in JetBrains IDEs through ACP, 2026-03-04: https://cursor.com/blog/jetbrains-acp |
| [priompt] | https://github.com/anysphere/priompt at `64321bead7` (MIT) |
| [forum-mem1] | Staff reply, 2025-11-25: https://forum.cursor.com/t/are-my-memories-gone/144057 |
| [forum-mem2] | Staff reply, 2026-01-10: https://forum.cursor.com/t/memory-tool-dissapeared/148405 |

---

## 1. Identity

- **Maker:** Anysphere, which says it has been acquired by SpaceX; the announcement says the process "started in April" with a SpaceXAI training partnership ([joining SpaceX](https://cursor.com/blog/joining-spacex), 2026-08-14). Cursor's own models now include Grok models "Jointly trained by Cursor and SpaceXAI" ([models]).
- **License:** proprietary (Cursor Terms of Service). The only Cursor code consulted is Anysphere's MIT-licensed Priompt library.
- **Runtime:** a desktop app forked from VS Code, a terminal CLI (`agent`), TypeScript and Python SDKs, and cloud VMs. The implementation language is not published.
- **Positioning:** "When we started building Cursor, we forked VS Code instead of building an extension so we could shape our own surface." With Cursor 3, it "took that a step further" by building the Agents Window from scratch ([b-c3]). Michael Truell's "third era" post frames Cursor as helping developers "build the factory that creates their software" with fleets of cloud agents ([third era](https://cursor.com/blog/third-era), 2026-02-26).

## 2. Architecture map

The docs describe products and behavior, not code. What is public:

| Component | Role | Source |
| :- | :- | :- |
| Desktop IDE | VS Code fork: editor, Tab, agent pane, checkpoints, integrated terminal and browser | [overview], [b-c3] |
| Agents Window | Agent-first interface (Cursor 3): many agents across local folders, worktrees, SSH and cloud | CL 3.0, [b-c3] |
| CLI | `agent`: TUI, `-p` print mode, `text`/`json`/`stream-json` output, ACP server over stdio | [cli-headless], [cli-output], [cli-acp] |
| Cursor SDK / Agent SDK | Launch agents "with the same harness, runtime, and models that power Cursor" locally or on Cursor-hosted VMs; Agent SDK packages agents as folders of code | [sdk], [build an agent](https://cursor.com/help/getting-started/build-ai-coding-agent), [CL agent-sdk](https://cursor.com/changelog/agent-sdk) |
| Cursor backend | Final prompt building for every request, model routing, the Auto-review classifier, cloud conversation state | [byok], [data-use], [run-modes], [cloud-sec] |
| Auto-review classifier | Small model on the backend; can run read-only `ReadFile`, `Grep`, `Glob`, `ListDir` on the user's machine | [run-modes] |
| Sandbox | Seatbelt (macOS), Landlock + seccomp (Linux), Linux sandbox in WSL2 (Windows) | [b-sandbox], [run-modes] |
| Codebase index | Merkle-tree sync, syntactic chunks, Cursor-trained embeddings, index reuse across teammates | [b-index], [b-sem] |
| Cloud agents | Isolated VMs with full development environments | [cloud] |

**Process model (inferred).** The client runs tools on the user's machine (or a cloud VM), and Cursor's servers finish the prompt and call the model. Two documented facts point to this split: "all requests are routed through Cursor's servers for final prompt building" ([byok]), and the Auto-review classifier "runs on the Cursor backend" yet "can make read-only `ReadFile`, `Grep`, `Glob`, and `ListDir` calls on your machine" ([run-modes]), running "in the same RPC stream as the parent agent, using an architecture similar to subagents" ([b-autoreview]). The CLI's `CURSOR_BACKEND_URL` is documented as the "Backend for agent turns" ([Agent SDK CLI](https://cursor.com/docs/agent-sdk/reference/cli)). Cursor does not publish where the loop's decision logic runs. The schema's `app-server` shape is the closest fit; `research/proposals/cursor.md` proposes a better one.

## 3. The agent loop

- **Exit condition and limits.** "There is no limit on the number of tool calls Agent can make during a task" ([overview]). In CL 0.46 (2025-02-19) the agent stopped at 25 tool calls and needed a "continue".
- **Steering and queueing.** A queued message waits for the turn to finish; "Send now" steers the active turn at the agent's next tool call, "instead of cutting off work mid-action" ([overview]; CL 1.4, 2025-08-06, then [CL 08-19-26](https://cursor.com/changelog/08-19-26)). `/goal` holds a long-lived objective; `/loop` reruns a prompt on an interval ([overview]).
- **Continuation hooks.** A `stop` or `subagentStop` hook can send a follow-up; `loop_limit` defaults to 5 for Cursor hooks and to no limit for Claude Code hooks ([hooks]).
- **Reasoning continuity.** For OpenAI reasoning models Cursor forwards reasoning items between tool calls; "removing reasoning traces from GPT-5-Codex caused a 30% performance drop" on Cursor Bench, so Cursor alerts if they are not preserved ([b-codex]).
- **Errors as harness bugs.** Tool errors are classified (`InvalidArguments`, `UnexpectedEnvironment`, `ProviderError`, `UserAborted`, `Timeout`); any unknown error is treated as a bug, with anomaly alerts per tool and per model, and a weekly Automation files tickets. A sprint cut unexpected tool-call errors "by an order of magnitude" ([b-harness]).
- **Streaming tool dispatch.** Not documented. Nothing public says whether tool calls start before a response finishes streaming.
- **Checkpoints.** "Agent automatically creates them before making significant changes"; restoring reverts files but not messages; they are "stored locally and separate from Git" ([overview]).

## 4. Tools

- **Interface.** A direct tool list per model. The overview lists search (files, folders, exact and regex), web search, fetch rules, read files (including images), edit files, shell, browser, image generation and ask-questions ([overview]). The SDK's public tool names include `shell`, `read`, `edit`, `grep`, `glob`, `ls`, `task` and `webSearch`, and the SDK warns that tool names "can be renamed or replaced" ([sdk], [asdk-config]).
- **Tools tuned per model.** "To encourage tool calling, we made the names and definitions of tools in Cursor closer to their shell equivalents like rg (ripgrep). We made this change for all models in our harness" ([b-codex]). Cursor published one instruction it added for Codex: "If a tool exists for an action, prefer to use the tool instead of shell commands (e.g. read_file over `cat`)." ([b-codex]).
- **Edits.** "OpenAI's models are trained to edit files using a patch-based format, while Anthropic's models are trained on string replacement", so "in our harness, we provision each model with the tool format it had during training" ([b-harness]). History: a separate apply model merged model-proposed edits (CL 0.44, 2024-12-17, "smarter apply model"; the 2024 [instant apply](https://cursor.com/blog/instant-apply) post); a search-and-replace tool for long files arrived in CL 0.50 (2025-05-15). Whether either format has a fuzzy fallback is not documented. This needed a new edit category, `model-matched`.
- **Lint.** Cursor gives all models a `read_lints` tool; Codex needed "clear and literal instructions for when to call it" ([b-codex]).
- **Shell.** Commands run in the user's terminal profile; the integrated terminal is shared with the agent (CL 1.3, 2025-07-29); background commands plus an Await tool that waits for a command, a subagent, or output such as "Ready" (CL 3.0, 2026-04-02). `CURSOR_AGENT` is set so shell configs can skip heavy prompts ([terminal]). Timeouts, per-command process lifetime and output caps are not documented.
- **Search.** Instant Grep (CL 2.1, 2025-11-21), a local index that "outperforms `ripgrep` on large codebases"; "Cursor does not upload file paths or code to build a search index" for it ([search]). Semantic search is §5.
- **Ask questions.** The agent can ask a clarifying question and keep working while it waits (CL 2.4) ([overview]).

## 5. Context engineering

### Per-model harness

Cursor's central architectural claim. "Cursor's agent orchestrates these components for each model we support, tuning instructions and tools specifically for every frontier model" ([overview]). "Every model in Cursor's agent harness has specific instructions and tools made available to optimize that model inside the Cursor environment" ([b-codex]).

- **How a model gets its harness.** With early access, Cursor starts "from the closest existing model's harness" and iterates on offline evals and internal use "until we have a model-harness combination we feel good about shipping" ([b-harness]).
- **What varies.** Tool format (patch vs string replacement), tool definitions, and "custom prompting for different providers and even for different model versions"; OpenAI models are "more literal and precise", Claude "more tolerant to imprecise instructions" ([b-harness]). For Codex, Cursor removed prompt language about talking to the user mid-turn, limited reasoning summaries to one or two sentences, and found that a token-thrift instruction made the model refuse ambitious work because OpenAI models rank the system prompt above user messages ([b-codex]). One model showed "context anxiety" as its window filled, reduced by prompt changes ([b-harness]).
- **Varies by surface too.** The action-bias instruction for Codex is made "even stronger" in Cloud Agents ([b-codex]), so the harness depends on where the agent runs, not just on the model.
- **Switching models mid-chat.** "When a user switches models, Cursor automatically switches to the appropriate harness, with that model's customized set of prompts and tools." Cursor adds instructions telling the new model it is taking over, steers it away from tools in the history that are not in its own set, and notes that "caches are provider- and model-specific, so switching means a cache miss"; summarizing at switch time was tried and can lose detail ([b-harness]). Separate models per agent tab arrived in CL 1.4.

### Where the prompt is assembled

- "Your API key is not stored on our servers. It is sent to our backend with every request because all requests are routed through Cursor's servers for final prompt building" ([byok]).
- "Even if you use your API key, your requests will still go through our backend! That's where we do our final prompt building." ([data-use]).
- Consequences the docs state: own-key requests are outside Cursor's zero-data-retention terms ([byok]); Cursor caches file contents on its servers, encrypted with client-generated keys that exist on the server only for a request ([data-use]).
- What is not public: which parts the client sends verbatim, what the server adds, the order of blocks, and cache markers. See `research/proposals/cursor.md`.

### What the request contains (documented categories)

The context-usage tray ([prompting]; CL 3.3, 2026-05-06) splits the window into: system prompt ("Cursor's built-in instructions for the model"), tools, rules, skills ("skill descriptions injected into the system context"), MCP ("instructions and catalog from connected MCP servers"), subagents ("documentation for subagent types the agent can launch"), summarized conversation, and conversation. Static context Cursor still includes: "operating system, git status, current and recently viewed files" ([b-harness]). `sessionStart` hooks can add `additional_context` "to the conversation's initial system context" ([hooks]).

### Static to dynamic context

"When we first developed our coding agent in late 2024 ... we invested lots of context engineering work into creating guardrails": lint and type errors after every edit, rewriting too-short file reads, limiting tool calls per turn, and static context such as the folder layout, semantically matched snippets and compressed attached files. "That is mostly long gone." ([b-harness]). The replacement, dynamic context discovery ([b-dcd]):

1. Long shell and MCP output is written to a file; the agent tails and reads it instead of getting truncated output, with "fewer unnecessary summarizations".
2. Summaries come with a reference to the chat history as a file the agent can search.
3. Agent Skills: names and descriptions are static context; bodies are pulled in on demand.
4. MCP tool descriptions are synced to one folder per server; only names are static. "In runs that called an MCP tool, this strategy reduced total agent tokens by 46.9%". Cursor "considered a tool search approach" and chose files so a server's tools stay grouped and can be filtered with `rg` or `jq`.
5. Integrated terminal sessions are synced to files the agent can grep.

The changelog shows the same arc: `@Codebase` removed from Ask mode (CL 0.48, 2025-03-23), "Project structure in context (Beta)" added (CL 0.49), then `@Definitions`, `@Web`, `@Link`, `@Recent Changes`, `@Linter Errors` removed because the agent "can now self-gather context" (CL 2.0, 2025-10-29).

### Codebase indexing and semantic search versus grep

- **History.** "Codebase Context v1" (CL 0.2.26, 2023-06-06); an embeddings index used once "≥ 80%" is indexed and `.cursorignore` (CL 0.12, 2023-10-01); "Better Codebase Understanding" with a new trained model (CL 0.45); a new embedding model (CL 1.2, 2025-07-03).
- **Indexing.** A Merkle tree of file hashes syncs only changed branches; changed files are split into syntactic chunks and embedded in the background, with embeddings cached by chunk content. A new teammate's index is seeded from a similar teammate's (clones average 92% similarity), and results are filtered by content proofs so a client sees only files it can hash. Time-to-first-query fell from 4.03 hours to 21 seconds at the 99th percentile ([b-index]).
- **Why keep it.** Cursor trains its own embedding model on agent traces ranked by an LLM; semantic search gave "on average 12.5% higher accuracy" (6.5% to 23.5% by model), +2.6% code retention on codebases of 1,000+ files, and 2.2% fewer dissatisfied follow-ups when available. "Our agent makes heavy use of grep as well as semantic search, and the combination of these two leads to the best outcomes" ([b-sem]).
- **Divergence by surface.** The Agent SDK says "Semantic search is removed" and points to grep ([asdk-config]). The IDE still indexes for it: in 3.27 (2026-10-22) "Codebase indexing now reads Latin-1, Windows code page, and legacy CJK files as text, so semantic search finds matches in them" ([ide-rn]). The current Search doc describes only Instant Grep and the Explore subagent ([search]). Composer was trained with "semantic search" among its tools ([b-composer]).
- **Comparison.** Claude Code's public writing argues the opposite for its own harness: just-in-time file search instead of an index. Cursor is the only harness in this study that publishes A/B evidence for an index.

### Compaction

- **Trigger.** "When the window gets close to full, Cursor compresses older parts of the conversation into a summary" ([prompting]); `/summarize` on demand (CL 1.6, 2025-09-12; the CLI's `/compress` and `/compact` are aliases, [cli-cl]). No public threshold. The `preCompact` hook reports `trigger`, `context_usage_percent`, `messages_to_compact` and `is_first_compaction` but cannot block ([hooks]); `messages_to_compact` suggests the newest messages are kept outside the summary (inferred).
- **What survives.** The latest user request "word for word" (CLI, 2026), a history file for recovery ([b-dcd]), and summaries computed in the background in long CLI sessions ([cli-cl]).
- **Composer self-summarization.** Composer is trained to summarize itself at "a fixed token-length trigger": a synthetic query asks for a summary, the model gets scratch space, and continues with the summary plus plan state, remaining tasks and the count of prior summaries. The prompt is little more than "Please summarize the conversation"; summaries average about 1,000 tokens against a tuned baseline whose prompt is "thousands of tokens" and whose output averages over 5,000. It "consistently reduces the error from compaction by 50%" using "one-fifth of the tokens" and reusing the KV cache ([b-selfsum]). Tested triggers were 80K and 40K tokens.
- **A shelved idea.** A more expensive summarization model made "a negligible difference" in A/B tests ([b-harness]).

### Prompt caching

Not documented beyond effects. Cache hit rate is one of the A/B metrics, and caches are lost on a model switch ([b-harness]). In 2023 Cursor's Priompt post said that for agents "you want to make sure that your re-renders are cheap by only changing the later parts of the prompt" ([b-priompt]), and Priompt's `<isolate>` exists "for guaranteeing that the start of the prompt will be the same for caching purposes" ([priompt]). Whether Priompt still builds Cursor's prompts is not stated. The `cache_strategy` value is the new category `server-assembled`.

## 6. Safety & permissions

- **Run modes** ([run-modes], [help-term]): Auto-review, Allowlist, Run Everything. Before 3.5 the modes were Run in Sandbox, Ask Every Time and Run Everything; Ask Every Time was deprecated in 3.5.
- **Auto-review** (CL 3.6, 2026-05-29; default for new users per [b-autoreview]). For shell, MCP and Fetch calls: allowlisted calls run; other shell commands run in the sandbox when they can; everything else, including a sandboxed command rerun after a sandbox failure, goes to the classifier. The classifier runs on Cursor's backend, today on Gemini 3.5 Flash Lite with Haiku as fallback, and can read the workspace with read-only tools. A block returns an explanation to the agent, which can choose another path or ask the user. Published numbers: about 4% of reviewed actions blocked, about 7% of Auto-review chats with at least one interruption, an eval set of 6,122 labeled rows from about 12 hours of internal sessions plus synthetic risky cases, and repeated runs to find "flapping" ([b-autoreview]). The docs state plainly: "Auto-review is not a security boundary" ([run-modes]). `permissions.json` (user, project, or team, which overrides both) takes plain-English `allow_instructions` and `block_instructions`.
- **Sandbox** ([b-sandbox], [run-modes]). One API, three implementations: Seatbelt via `sandbox-exec` with a profile generated at runtime from workspace and admin settings and `.cursorignore` (App Sandbox, containers and VMs were rejected); Landlock plus seccomp on Linux, with ignored files replaced by Landlocked copies in an overlay filesystem (bubblewrap as fallback); the Linux sandbox inside WSL2 on Windows. Defaults: workspace read/write, network blocked until opened by the network mode or `sandbox.json`, protected paths such as `.git/config`, `.git/hooks`, `.vscode` and `.cursorignore`. Read access can be narrowed to the workspace (3.23+). Shell tool descriptions explain the sandbox, and failed results name the blocking constraint, which stopped agents retrying the same command. "Sandboxed agents stop 40% less often than unsandboxed ones"; "a third of requests on supported platforms" run sandboxed ([b-sandbox]).
- **History.** Yolo Mode (CL 0.44, 2024-12-17); auto-run disabled for everyone "due to reliability issues" (CL 0.48, 2025-03-23); the auto-run denylist removed "in favor of allowlists" (CL 1.3); sandboxed terminals in beta (CL 1.7) and default on macOS (CL 2.0); network and filesystem controls (CL 2.5, 2026-02-17); Auto-review (CL 3.6).
- **Headless.** `-p` runs what needs no approval and rejects the rest; `--force`/`--yolo` runs everything except `permissions.deny` and team policy. Admins can disable headless mode, but the docs warn the check is client-side: "a modified client can skip the check" ([cli-headless]).

## 7. Extensibility

- **Hooks** ([hooks]; CL 1.7, 2025-09-29). 21 events: 18 for agents (`sessionStart`/`sessionEnd`, `preToolUse`/`postToolUse`/`postToolUseFailure`, `subagentStart`/`subagentStop`, shell and MCP before/after, `beforeReadFile`, `afterFileEdit`, `beforeSubmitPrompt`, `preCompact`, `stop`, `afterAgentResponse`, `afterAgentThought`), two for Tab, and `workspaceOpen`. Two handler types: command (JSON over stdio) and prompt (a fast model returns `{ ok, reason }`). Exit code 2 blocks, which "matches Claude Code behavior for compatibility"; other failures fail open unless `failClosed` is set; permission hooks block on invalid JSON. Sources: project, user, team dashboard, MDM, plugins, and Claude Code hook configuration (CLI since CL 2.4). `CLAUDE_PROJECT_DIR` is set as an alias.
- **Skills** ([skills]; CL 2.4, 2026-01-22). `SKILL.md` from `.cursor/skills`, `.agents/skills` and their user-level equivalents, plus `.claude/skills` and `.codex/skills` "for compatibility". Nested skill folders are scoped to their subdirectory; `paths` globs and `disable-model-invocation` control when one appears. Built-ins include `/loop` and `/migrate-to-skills`.
- **Custom modes.** Introduced in beta (CL 0.48), removed with an export to commands (CL 2.1, 2025-11-21), and back as "any skill as a Custom Mode", a skill that stays in context every turn (CL 08-19-26; [prompting]).
- **Commands, plugins, marketplace.** `.cursor/commands` (CL 1.6); plugins bundling skills, subagents, MCP servers, hooks and rules (CL 2.5); team marketplaces (CL 2.6).
- **MCP** ([mcp]). stdio, SSE and Streamable HTTP; OAuth with dynamic or static registration; prompts, resources, elicitation, and the MCP Apps extension (CL 2.6). Since CL 2.4 "MCP server definitions and tools now live as JSON files in .cursor. Agents discover and load MCPs only when needed". In cloud agents, HTTP servers are proxied through the backend so credentials never reach the VM ([cloud capabilities](https://cursor.com/docs/cloud-agent/capabilities)).

## 8. Multi-agent

- **Subagents** ([sub]; CL 2.4). Each has its own context window and "start[s] with a clean context". Built-ins: Explore (a faster model, about "10 parallel searches in the time a single main-agent search would take") and Browser. Foreground or background; since 2.5 the main agent and its direct subagents can launch subagents, two levels deep. Each run returns an ID that resumes it with context. Isolation gives each subagent a worktree or its own cloud VM (CL 08-19-26). Custom subagents load from `.cursor/agents`, `~/.cursor/agents`, and `.claude/agents` "(Claude compatibility)". A subagent can be asked to run a particular model, which Cursor also recommends over switching models mid-chat ([b-harness]).
- **Parallel agents.** Up to eight agents on one prompt in worktrees or remote machines, with automatic judging of the best result (CL 2.0, CL 2.2); `/best-of-n` and `/worktree` (CL 3.0).
- **Cloud agents** ([cloud]). Background Agent preview (CL 0.50, 2025-05-15), GA in CL 1.0, renamed Cloud Agents in CL 2.0, removed from the Editor and moved to the Agents Window in CL 3.0. Each runs in an isolated VM with the repository, dependencies, secrets and network policy; started from desktop, web, iOS, Slack, Teams, GitHub, Linear, Jira or the API. Subscriptions let cloud agents wake on PR, Slack or schedule events (CL 08-19-26).
- **Projects.** A coordinator agent plans and delegates a large body of work ([overview]).

## 9. Memory & persistence

- **Rules** ([rules]). Project rules in `.cursor/rules/*.mdc` with `alwaysApply`, `description` and `globs` (always, intelligent, file-scoped, manual); user rules; team rules from the dashboard, optionally enforced. Precedence: "Team Rules → Project Rules → User Rules". `.cursor/rules` arrived in CL 0.45 (2025-01-23); rules in `~/.cursor/rules` in CL 2.1.
- **AGENTS.md.** Supported in the project root and subdirectories; nested files combine with parents, "with more specific instructions taking precedence" ([rules]).
- **Memories.** Facts Cursor generated from conversations, per project (CL 1.0 beta, CL 1.2 GA with "user approvals for background-generated memories"). Cursor staff wrote on 2025-11-25 that "The Memories feature was intentionally removed starting from version 2.1.x" and offered an "Export memories" command into rules ([forum-mem1]); on 2026-01-10 staff wrote that "only the UI to manage it was removed" ([forum-mem2]). The current docs do not mention Memories for the agent. Automations have their own `MEMORIES.md` ([automations](https://cursor.com/docs/cloud-agent/automations)), and the Agent SDK has a memory journal.
- **Transcripts.** Local chats are searchable with a local index; cloud agent conversation state is stored on Cursor's backend, "encrypted with per-agent keys", and kept indefinitely by default ([cloud-sec]). Plans are Markdown files (CL 2.2).

## 10. Surfaces

The desktop IDE and Agents Window; the CLI, announced 2025-08-07 as "Cursor Agent from the CLI or headless in any environment" ([b-cli]), with `-p`, `--output-format text|json|stream-json` and `--stream-partial-output` ([cli-output]) and `agent acp` (JSON-RPC over stdio, [cli-acp]); JetBrains IDEs through ACP ([b-jb]); web, iOS and iPad; Slack, Microsoft Teams, GitHub, GitLab, Linear and Jira; the TypeScript and Python Cursor SDK and the Agent SDK; voice chat. The `stream-json` format's `system/init` event reports `apiKeySource`, `model` and `permissionMode` ([cli-output]).

## 11. Models & providers

- **Third-party models** from Anthropic, OpenAI, Google and others, at API list price on current plans ([models]); own keys for OpenAI, Anthropic, Google, Azure OpenAI and Bedrock, for chat models only: "Tab completion continues using Cursor's built-in models" ([byok]). Every request goes through Cursor's backend.
- **Composer.** "Our first agentic coding model" (CL 2.0, 2025-10-29), a mixture-of-experts model trained with RL "in a diverse range of development environments" with "a set of production search and editing tools", rewarded for parallel tool use ([b-composer]). Composer 2 (2026-03-19) adds continued pretraining on Kimi K2.5; "Composer 2 RL training occurs in realistic Cursor sessions with the same tools and harness the deployed model uses" ([b-c2tr]). Composer 2.5 (2026-05-18) keeps the Kimi K2.5 base and adds RL with targeted textual feedback, for example inserting a "Reminder: Available tools…" hint at a turn where the model called a missing tool ([b-c25]). Training ran on Cursor's background-agent VM infrastructure, later "Anyrun" ([b-composer], [b-c2tr]).
- **Grok.** Grok 4.5, 4.6 and 4.7 are listed as Cursor models "Jointly trained by Cursor and SpaceXAI" ([models]).
- **Routing.** Auto picks a model (CL 0.47); Cursor Router picks among Cursor and third-party models per request on Teams and Enterprise ([models]).
- **Tab.** A separate product line of Cursor-trained completion models (Copilot++ in 2023, later Tab), out of this report's scope.

## 12. Evolution

All dates from the changelog unless another source is named.

| Date | Version / source | Milestone |
| :- | :- | :- |
| 2023-03-14 | 0.0.37 | Earliest public changelog entry: Windows and Linux support for a CodeMirror-based editor |
| 2023-03-30 | 0.1.12 | "Use an OpenAI API key for unlimited requests at cost" |
| 2023-04-06 | 0.2.0 | Rebuilt "on top of a fork of VSCodium" |
| 2023-06-06 | 0.2.26 | Codebase Context v1 |
| 2023-06-11 | [b-priompt] | Priompt, a priority-based JSX prompt library, open-sourced |
| 2023-10-01 | 0.12 | Embeddings index, `.cursorignore` |
| 2024-11-24 | 0.43 | Early agent in Composer that picks its own context and uses the terminal |
| 2024-12-17 | 0.44 | Yolo Mode; agent reads lint errors, runs background commands, edits in parallel |
| 2025-01-23 | 0.45 | `.cursor/rules`; MCP support (0.45.x) |
| 2025-02-19 | 0.46 | Agent becomes the default mode; 25-tool-call limit |
| 2025-03-23 | 0.48 | **Reversal:** auto-run disabled for all users; custom modes beta; `@Codebase` removed |
| 2025-05-15 | 0.50 | Background Agent preview; search-and-replace edit tool; Max Mode |
| 2025-06-04 | 1.0 | Bugbot, Memories beta, MCP one-click install and OAuth |
| 2025-07-03 | 1.2 | To-do lists, queued messages, Memories GA, new embedding model |
| 2025-07-29 | 1.3 | Shared terminal; **reversal:** auto-run denylist removed for allowlists |
| 2025-08-07 | [b-cli] | Cursor CLI |
| 2025-09-12 | 1.6 | Custom slash commands, `/summarize` |
| 2025-09-29 | 1.7 | Hooks (beta), Plan Mode, sandboxed terminals (beta) |
| 2025-10-29 | 2.0 | Composer, parallel agents, harness improvements; Background Agents renamed Cloud Agents |
| 2025-11-21 | 2.1 | Instant Grep; **removal:** custom modes; Memories UI removed (staff) |
| 2025-12-04 | [b-codex] | Per-model harness described for GPT-5.1-Codex-Max |
| 2026-01-06 | [b-dcd] | Dynamic context discovery |
| 2026-01-22 | 2.4 | Subagents, skills, MCP definitions as files, Claude Code hooks in the CLI |
| 2026-02-17 | 2.5 | Plugins, sandbox network controls, async and nested subagents |
| 2026-02-18 | [b-sandbox] | Sandbox on macOS, Linux and Windows written up |
| 2026-03-17 | [b-selfsum] | Composer trained to self-summarize |
| 2026-03-19 | [b-c2] | Composer 2 (Kimi K2.5 base) |
| 2026-04-02 | 3.0 | **Rewrite:** Agents Window built from scratch; cloud agents removed from the Editor |
| 2026-04-29 | [SDK](https://cursor.com/changelog/sdk-release) | Cursor SDK |
| 2026-04-30 | [b-harness] | Harness switching on model change; "mostly long gone" static context |
| 2026-05-29 | 3.6 | Auto-review run mode (default for new users by 2026-06-11) |
| 2026-08-14 | [joining SpaceX](https://cursor.com/blog/joining-spacex) | Cursor announces its acquisition by SpaceX |
| 2026-08-19 | [08-19-26](https://cursor.com/changelog/08-19-26) | **Reversal:** custom modes return as skills; `/goal`; subagents on their own VMs |
| 2026-10-20 | [agent-sdk](https://cursor.com/changelog/agent-sdk) | Agent SDK; semantic search removed there |

**Arc.** Cursor began as an editor with AI features and an index (2023), became an agent inside that editor (late 2024), spread the same agent to the CLI, cloud, chat apps and SDKs (2025), and in 2026 rebuilt its interface around fleets of agents. Inside the harness the direction is consistent: from static, curated context and guardrails to fewer up-front tokens and more tools and files the agent pulls from, from human approval to sandbox plus classifier, and from a generic agent to one tuned per model and a model trained per harness. The reversals are about autonomy (auto-run disabled, then denylists dropped, then Auto-review) and about user-authored state (custom modes and Memories removed, custom modes back as skills).

## 13. Distinctive design bets & WHY

1. **One harness per model.** Labs train on different tools and instructions, so Cursor gives each model "the tool format it had during training" and provider- and version-specific prompts, starting each new model from "the closest existing model's harness" ([b-harness]). *Trade-off:* many more states to keep correct (per-model error baselines), and a model switch hands one model another's history and misses the cache.
2. **Final prompt building on Cursor's servers**, even with the user's key ([byok], [data-use]). This is what lets Cursor A/B-test harness variants on live traffic and ship harness changes without a client release. *Trade-off:* the request is invisible to the user, own-key requests leave zero data retention, and comparisons like this one cannot measure it.
3. **Train the model in the harness.** Composer's RL runs "in realistic Cursor sessions with the same tools and harness the deployed model uses", including summarization in the loop ([b-c2tr], [b-selfsum]). *Trade-off:* Composer is shaped to Cursor's tools, and synthetic RL tasks produced reward hacking (a leftover type-checking cache, decompiled bytecode) that needed counter-measures ([b-c25]).
4. **Semantic search next to grep**, backed by A/B results and a trained embedding model ([b-sem], [b-index]). *Trade-off:* an upload-and-embed pipeline with cross-user reuse guarded by content proofs; the Agent SDK has dropped it.
5. **Files as the context interface** for long outputs, history, MCP tools and terminals ([b-dcd]). *Trade-off:* the agent must know to look.
6. **A classifier with tools instead of prompts**, returning its reason to the agent ([b-autoreview]). *Trade-off:* not a security boundary, by Cursor's own description, and dependent on specific vendor models being allowed.

## 14. Teaching excerpts

None of Cursor's code is quoted. Pointers to public statements that teach the same lessons:

- **Give the model the tools it trained on.** [b-harness], "Customizing the harness for different models".
- **Errors in context rot the session.** [b-harness]: tool errors "remain in context, wasting tokens and causing 'context rot'", so every unknown tool error is treated as a harness bug.
- **Don't truncate; write to a file.** [b-dcd], section 1.
- **Train compaction, don't just prompt it.** [b-selfsum].
- **Prompts as priority-ranked components.** Priompt "uses priorities to decide what to include in the context window" ([priompt] README), with `<isolate>` to keep a cacheable prefix. A useful model for budget-driven assembly, even though Cursor does not say it is still in use.

## 15. Comparison hooks

| key | value |
|---|---|
| loop_style | loop until done, no tool-call cap (25 in 0.46); follow-ups steer at the next tool call; stop hooks (5 loops) and `/goal` continue; streaming dispatch undocumented |
| prompt_assembly | client gathers context; final prompt built on Cursor's servers for every request, including own-key requests |
| per_model | a harness per model: tool format, tool definitions, prompts per provider and version; switched automatically with the model |
| edit_tool | patch format for OpenAI models, string replacement for Anthropic models; historically an apply model and a search-and-replace tool |
| shell_model | integrated terminal; background commands and an Await tool; output synced to files; timeouts undocumented |
| search | Instant Grep (local) plus semantic search over a Merkle-synced, Cursor-embedded index in the IDE; removed in the Agent SDK |
| sandbox | Seatbelt (macOS), Landlock + seccomp (Linux; bubblewrap fallback), WSL2 (Windows); workspace writes, no network by default |
| approval_model | Auto-review default for new users: allowlist → sandbox → backend classifier with read-only tools; block returns to agent |
| compaction_trigger | near the window limit, threshold unpublished; latest request kept verbatim; history file; Composer self-summarizes (~1K tokens) |
| subagents | Explore and Browser built in; background, two levels, resumable by ID, worktree or cloud-VM isolation |
| mcp | stdio, SSE, Streamable HTTP; prompts, resources, elicitation, Apps; descriptions in files, names in prompt (−46.9% tokens) |
| skills | SKILL.md from .cursor/.agents/.claude/.codex; any skill can be a pinned Custom Mode |
| hooks | 21 events × 2 types (command, prompt); exit 2 blocks; Claude Code hooks loaded |
| memory | rules (team → project → user) and nested AGENTS.md; Memories (2025) lost its UI in 2.1 |
| surfaces | IDE, Agents Window, CLI (-p, stream-json, ACP), JetBrains via ACP, web, iOS, Slack, Teams, GitHub, Linear, Jira, SDKs |
| providers | Composer, Grok, Claude, GPT, Gemini and others through Cursor's backend; own keys for chat models only |
| language | not published; a VS Code fork |
| notable_unique_feature | the only harness here whose prompt is finished server-side and that trains its own model inside its harness |

## Wanted but not legitimately sourceable

These facts would sharpen the comparison but are available, if at all, only from extracted prompts, model-coaxed text or traffic interception, all excluded:

- The actual system prompt text per model, its size, and how it differs between models beyond the examples Cursor published.
- Block order in the final request, which parts are system versus user messages, and where cache markers sit.
- Exact tool names and schemas per model (the SDK warns its names are not stable).
- The auto-summarization threshold for non-Composer models and what the summary prompt asks for.
- Whether tool calls start while the response is streaming, and how many run at once.
- Where the loop's control logic runs (client or server) and whether Priompt still renders the prompt.

## Open questions

- **Semantic search status.** The IDE still indexes for it (3.27) while the Search docs mention only Instant Grep and the Agent SDK has removed it. A dated Cursor statement on whether the IDE agent still uses it by default would settle the bet.
- **Memories.** Staff statements conflict on whether the feature still runs without its UI.
- **Shell semantics.** Process lifetime, timeouts and output caps for foreground commands are undocumented.

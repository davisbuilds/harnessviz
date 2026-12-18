# Claude Code (Anthropic) — Harness Report

## Refresh 2026-12-15

The data now documents CLI **2.1.348** (published 2026-12-15; the docs changelog runs to 2.1.347, dated 2026-12-14). Every cited public page was re-read on 2026-12-15, and every capture variant except *direct* was re-run at 2.1.348 through the local stand-in. The *direct* capture was not repeated, so the body's direct-connection findings still describe 2.1.328. The body below is left as written; these figures and statements in it are superseded:

- **Version.** The body's "as of CLI 2.1.328 (2026-11-23)" and "the 2.1.328 captures" now read 2.1.348 for everything but *direct*.
- **Request sizes (§5).** Built-in tool schemas are about 7.6K tokens (7,627), not 7.7K, with the same eleven tools. AskUserQuestion fell from about 1,334 to 1,062 tokens (option previews were removed in CL 2.1.339). The plan-mode workflow is about 0.5K tokens (527), not 1.2K, and no longer has five phases: it says to explore first, ask rather than assume, what the plan file holds, and how to end the turn. The auto-mode note grew from 119 to 148 tokens (it now tells Claude to stop only the programs it started, CL 2.1.341), the deferred-tool list from 98 to 147, and the skills listing from 1,568 to 1,613. At 2.1.348 headless plan mode keeps the default-mode Bash description; only auto and bypass shorten it.
- **Prompt split (§5, "Direct connection").** The SDK docs no longer say the static/dynamic split happens "only when it calls the Claude API directly or runs on Claude Platform on AWS". Since CL 2.1.334 (2026-12-01) the text above a custom prompt's dynamic boundary gets its own cache breakpoint on Bedrock, Agent Platform, Foundry and gateways too.
- **CLAUDE.md order (§5).** The memory page now orders files "from the highest directory down to your working directory" and skips the filesystem root, rather than "from the filesystem root down".
- **Compaction trigger (§5, §15).** Native 1M models no longer compact at about 967K by default. Since CL 2.1.334, current 1M models default to an `auto` window of 400K and compact at about 367K tokens; about 967K applies after `/autocompact 1M`.
- **What survives compaction (§5).** The docs no longer say "a file over 5,000 tokens comes back as a path reference": a re-read file comes back as its text or its path, with no size given. The 5,000 and 25,000-token skill caps now live on the skills page. Since CL 2.1.333 uploaded files, downloads and saved tool results are not re-attached.
- **Auto mode (§6).** CL 2.1.339 (2026-12-07) warns that auto mode's built-in client-side check is ending in direct and gateway sessions that do not get server-side review. Under server-side review, read-only actions and in-project edits also wait for that review. Since CL 2.1.345 (2026-12-10) auto mode reviews sandboxed Bash commands even with auto-allow on, and ignores approvals from skill, command and agent hooks.
- **Sandbox (§6).** The docs now say Bash sandboxing "isn't a security boundary". Default writes are the working directories and a temporary folder. Since CL 2.1.341 (2026-12-09) common credential locations are hidden from sandboxed commands, and since CL 2.1.346 (2026-12-11) Claude Code's own program is read-only inside the sandbox. The sandboxing page no longer names the runtime; the sandbox-environments page says `@anthropic-ai/sandbox-runtime` uses "the same Seatbelt or bubblewrap isolation that the built-in Bash sandbox uses".
- **Hooks (§7, §15).** There are 35 events, not 33 or 34: `PreSkillShellCommand` (CL 2.1.332) and `Interrupt` (CL 2.1.335) joined. The Agent SDK 0.3.348 typings list 35 in `HOOK_EVENTS`.
- **MCP and skills (§7).** Skills from MCP servers are in public beta, not only "after the captured version", and reached cloud providers in CL 2.1.347 when an admin allows them. Since CL 2.1.346 background MCP results over 50,000 characters are saved to a file.

**Correction (2026-12-15).** The figure below was superseded when the data was re-checked against the public changelog. The report body is left as written.

- Report says that since CL 2.1.72 only Bash errors cancel parallel siblings; the changelog shows CL 2.1.128 (2026-05-04) stopped a failing read-only shell command from cancelling them, and CL 2.1.161 (2026-06-02) stopped a failed Bash command from cancelling them, so by 2.1.328 no failing call cancels its siblings.

Sources: public material only, as of CLI **2.1.328** (2026-11-23). Claude Code is proprietary and has no public source repository. This report rests on Anthropic's documentation at code.claude.com, the public changelog, Anthropic's engineering and product posts, the public Agent SDK typings on npm, the Apache-2.0 [`anthropics/sandbox-runtime`](https://github.com/anthropics/sandbox-runtime) repository, and differential captures of the requests the shipped 2.1.328 CLI sends ([`scripts/capture/claude-code.sh`](../../scripts/capture/claude-code.sh); variants are named in *italics*, e.g. *interactive*). No source code was used, and claims with no public basis are left out.

Changelog entries are cited as `CL x.y.z` with their date; the docs changelog page ([changelog](https://code.claude.com/docs/en/changelog)) is generated from the public `CHANGELOG.md` and carries the dates. Docs pages are cited by short key:

| Key | URL |
| :- | :- |
| [loop] | https://code.claude.com/docs/en/agent-sdk/agent-loop |
| [tools] | https://code.claude.com/docs/en/tools-reference |
| [cache] | https://code.claude.com/docs/en/prompt-caching |
| [ctx] | https://code.claude.com/docs/en/context-window |
| [model] | https://code.claude.com/docs/en/model-config |
| [perm-modes] | https://code.claude.com/docs/en/permission-modes |
| [sandbox] | https://code.claude.com/docs/en/sandboxing |
| [settings] | https://code.claude.com/docs/en/settings-reference |
| [hooks] | https://code.claude.com/docs/en/hooks |
| [skills] | https://code.claude.com/docs/en/skills |
| [mcp] | https://code.claude.com/docs/en/mcp |
| [sub] | https://code.claude.com/docs/en/sub-agents |
| [teams] | https://code.claude.com/docs/en/agent-teams |
| [mem] | https://code.claude.com/docs/en/memory |
| [env] | https://code.claude.com/docs/en/env-vars |
| [cli] | https://code.claude.com/docs/en/cli-reference |
| [gloss] | https://code.claude.com/docs/en/glossary |
| [sysprompt] | https://code.claude.com/docs/en/agent-sdk/modifying-system-prompts |
| [styles] | https://code.claude.com/docs/en/output-styles |
| [rc] | https://code.claude.com/docs/en/remote-control |
| [dir] | https://code.claude.com/docs/en/claude-directory |
| [blog-cache] | "Lessons from building Claude Code: Prompt caching is everything", 2026-04-30: https://claude.dev/blog/lessons-from-building-claude-code-prompt-caching-is-everything/ |
| [eng-auto] | "Claude Code auto mode", 2026-03-25: https://www.anthropic.com/research/claude-code-auto-mode |
| [blog-auto] | Auto mode announcement, 2026-03-24 (GA update 2026-07-10): https://claude.com/blog/auto-mode |
| [eng-sandbox] | "Beyond permission prompts", 2025-10-20: https://www.anthropic.com/research/claude-code-sandboxing |
| [eng-ctx] | "Effective context engineering for AI agents", 2025-09-29: https://www.anthropic.com/research/effective-context-engineering-for-ai-agents |
| [api-cache] | https://platform.claude.com/docs/en/build-with-claude/prompt-caching |
| [srt] | https://github.com/anthropics/sandbox-runtime at tag `v0.0.83` |

---

## 1. Identity

- **Maker:** Anthropic. Announced on 2025-02-24 with Claude 3.7 Sonnet as "a limited research preview" of Anthropic's first agentic coding tool ([news](https://www.anthropic.com/news/claude-3-7-sonnet)); generally available in 1.0.0 (CL 1.0.0, 2025-05-22).
- **License:** proprietary. The public `anthropics/claude-code` repository holds the changelog and issues, and its `LICENSE.md` reads "All rights reserved", with use under Anthropic's Commercial Terms ([legal](https://code.claude.com/docs/en/legal-and-compliance)).
- **Runtime:** shipped as a native binary with a bundled Bun runtime (CL 2.1.181, 2026-06-17: "Upgraded the bundled Bun runtime to 1.4"; `claude install` installs "the native binary", [cli]). The implementation language is not stated in the docs; the shipped artifact is a JavaScript bundle.
- **Positioning:** a terminal-first coding agent that runs on every developer surface. The glossary says "All surfaces share the same engine" ([gloss]), and the Agent SDK "runs the same execution loop that powers Claude Code" ([loop]).

## 2. Architecture map

The docs describe components and behaviour, not code structure. What is public:

| Component | Role | Source |
| :- | :- | :- |
| CLI entry | `claude` starts an interactive session; `-p` runs non-interactively; subcommands include `claude mcp serve`, `claude agents`, `claude install` | [cli] |
| Terminal UI | Interactive session with permission prompts, slash commands and skills, `!` shell mode, `@` mentions | [interactive-mode](https://code.claude.com/docs/en/interactive-mode) |
| Headless / Agent SDK | `-p` with `text`, `json`, `stream-json` output; the TypeScript and Python SDKs "bundle a native Claude Code binary" | [headless](https://code.claude.com/docs/en/headless), [loop] |
| Remote Control | "registers with the Anthropic API and polls for work", outbound HTTPS only, so web and mobile clients can drive a local session | [rc] |
| Background supervisor | Runs background sessions from agent view (`claude agents`) as their own processes; restarts them after sleep or updates | [agent-view](https://code.claude.com/docs/en/agent-view) |
| Agent loop | Calls tools until a response has no tool calls | [loop] |
| Model client | Anthropic API, Claude Platform on AWS, Bedrock, Google Cloud's Agent Platform, Foundry, LLM gateways; automatic model fallback | [model], [third-party](https://code.claude.com/docs/en/third-party-integrations) |
| Tool execution | Streaming tool execution; read-only concurrency; hooks around calls | CL 2.1.154, [loop], [hooks] |
| Permissions | Rules, modes, protected paths, auto-mode classifier | [perm-modes], [permissions](https://code.claude.com/docs/en/permissions) |
| Sandbox | Open-source `@anthropic-ai/sandbox-runtime` | [sandbox], [srt] |
| Compaction | Prefix-sharing summary request, re-attachment, idle compaction | [ctx], [cache] |
| Memory | CLAUDE.md files and auto memory | [mem] |
| MCP | Client over five transports; also an MCP server | [mcp] |

**Process model.** A session is one CLI process. Stdio MCP servers "run as local processes on your machine" that Claude Code starts and stops ([mcp]). Agent-team teammates run "in-process" by default, or in tmux or iTerm2 panes ([teams]). Background sessions run under a separate supervisor process ([agent-view](https://code.claude.com/docs/en/agent-view)). The docs do not say whether Agent-tool subagents share the parent's process.

## 3. The agent loop

- **Exit condition.** "Claude continues calling tools and processing results until it produces a response with no tool calls" ([loop]). Tool results return in a `UserMessage`.
- **Tools start mid-stream.** "Streaming tool execution is now always enabled … (previously behind a feature flag)" (CL 2.1.154, 2026-05-28).
- **Parallelism.** Read-only tools (Read, Glob, Grep, read-only MCP tools) can run concurrently; Edit, Write, and Bash run sequentially; custom tools default to sequential unless annotated `readOnlyHint` ([loop]). A `PostToolBatch` hook fires "after a full batch of parallel tool calls resolves" ([hooks]). Since CL 2.1.72 (2026-03-10) a failed Read, WebFetch, or Glob no longer cancels its siblings: "only Bash errors now cascade". That entry implies Bash can sit in a parallel batch, which the agent-loop page does not describe. No concurrency cap is documented.
- **Recovery.** A response cut off at the output limit continues automatically (CL 2.1.0, 2026-01-07). Automatic model fallback switches models on some failures ([model]). Autocompact has a circuit breaker that "stops after 3 attempts" (CL 2.1.76, 2026-03-14), and a thrash detector stops when context refills to the limit right after compacting three times in a row (CL 2.1.89, 2026-04-01).
- **Continuation.** A Stop hook that exits 2 "prevents Claude from stopping, continues the conversation" ([hooks]); `/goal` keeps working until a model judges a condition met ([goal](https://code.claude.com/docs/en/goal)).
- **Persistence.** Transcripts are JSONL per session ([sessions](https://code.claude.com/docs/en/sessions)), and store "the system prompt, tool definitions, and parameters of the requests Claude Code sent the model" ([dir]). `file-history/` keeps pre-edit snapshots "for the 100 most recent checkpoints", which back `/rewind` ([dir], [checkpointing](https://code.claude.com/docs/en/checkpointing)).

## 4. Tools

- **Interface.** A direct tool list. The tools reference documents dozens of tools, many conditional; Glob and Grep are "absent by default on macOS, Linux, and WSL" ([tools]). In a headless 2.1.328 capture (*default*) the request declares eleven built-in tool schemas plus a deferred placeholder; interactive sessions add AskUserQuestion (*interactive*). Tools come first in the request and carry no cache marker.
- **Deferred tools.** "Tool search is enabled by default: MCP tools are deferred and discovered on demand" ([mcp]); tool search became default in CL 2.1.7 (2026-01-14), with the `auto:N` threshold in CL 2.1.9. [blog-cache] describes deferred tools as "lightweight stubs (just the tool name, with `defer_loading: true`)". In the *mcp* capture, through a local stand-in API, the MCP tool's name joins a deferred-tool list in the session message and the tool schemas do not change. The docs note that tool search behaves differently behind gateways ([mcp]), so a direct-connection capture is needed to see the stubs.
- **Edit.** Exact replacement of `old_string` with `new_string`, no regex or fuzzy matching; `old_string` must be unique unless `replace_all` is set. Read-before-edit: "Claude Opus 4.6, Claude Haiku 4.5, and older models always require the read. Newer models can edit an unread file when reading it wouldn't need a permission prompt." A file changed since the last read can still be edited "when `old_string` matches the current content exactly and unambiguously" ([tools]).
- **Bash.** "Runs each command in a separate process." The shell sources `~/.zshrc` or `~/.bashrc` and applies the aliases, functions, and options it captures. A `cd` carries over in the main session only from a foreground command that exits 0 and ends inside a working directory; environment variables do not persist. Default timeout two minutes, ceiling ten minutes. Valid output comes back inline up to about 30,000 characters, beyond that as a saved file plus "a preview of up to the first 2,000 characters"; failures get a head-and-tail excerpt of about 10,000 characters ([tools]).
- **Code Mode.** "An experimental opt-in in which Claude writes JavaScript to call its tools" (CL 2.1.323, 2026-11-12); off by default ([code-mode](https://code.claude.com/docs/en/code-mode)). With it on, the code goes to the auto-mode classifier once, not each inner call ([perm-modes]).
- **Simple mode.** `--bare` / `CLAUDE_CODE_SIMPLE=1` runs with a minimal system prompt and Bash, file read, and file edit tools ([cli], [env]).

## 5. Context engineering

### Request layout (captured)

From the 2.1.328 captures, in the order the API receives them (sizes are captured characters ÷ 4; see `data/assembly/claude-code.json`):

1. **Tools**: built-in schemas (about 7.7K tokens), no cache marker of their own.
2. **System blocks**: a short block naming the CLI version and entrypoint; a one-sentence identity block, which carries the first cache marker and survives `--system-prompt` (*custom-prompt*); then the main system block, which closes with the second marker. The main block covers the agent's working stance, how the terminal and permission prompts work, care with irreversible or outward-facing actions, surface tips, auto-memory instructions that name a per-project directory (gone with *no-memory*), current model names, and context pacing. Opus gets a short model-specific note and Haiku several paragraphs (*haiku*); Sonnet gets none (*sonnet*). `--append-system-prompt` text lands at the end of this block (*append-prompt*).
3. **First user turn**: system reminders carrying CLAUDE.md (gone in *no-claude-md*), the git status snapshot (gone in *no-git* and *custom-prompt*), and commit attribution; then the user's text.
4. **A system-role message after the first user turn**: environment (working directory, platform, shell, OS), model identity, output style when set (*output-style*), deferred tool names, agent types, MCP server instructions (*mcp*), the skills listing (about 1.6K tokens with bundled skills alone), permission-mode text (*auto-mode*, *bypass*; *plan-mode* adds a planning workflow of about 1.2K tokens), and the date. The third cache marker sits here on the first turn and moves to the newest user message on later turns (*interactive*).

The docs agree in outline: CLAUDE.md and output-style instructions "aren't part of the system prompt" and arrive "as system reminders" ([gloss]); a system reminder appears "wrapped in `<system-reminder>` tags inside a user message, or on some models as a separate message with the `system` role" ([gloss]); "the conversation opens with an announcement of the working directory, platform, shell, and OS version" and "the system prompt embeds your auto memory paths" ([cache]). `--exclude-dynamic-system-prompt-sections` moves the per-user context, such as the auto-memory location, into the first user message (CL 2.1.98; [cli]).

**Direct connection.** The variants above went through `ANTHROPIC_BASE_URL`, and the SDK docs say Claude Code splits the system prompt into cached static and dynamic parts "only when it calls the Claude API directly or runs on Claude Platform on AWS" ([sysprompt]). One real request on a Claude login, logged by Claude Code's own `OTEL_LOG_RAW_API_BODIES` (*direct*), confirms the difference:

- the identity line has no cache marker of its own;
- the opening of the system prompt (role, security policy, harness mechanics, about 500 tokens) is its own block, marked with a one-hour lifetime and `scope: "global"`;
- the rest of the system prompt is a second block with a one-hour marker;
- connector tools arrive as `tool_addition` blocks inside the session message, and the conversation's marker sits on the last of them.

The direct request also used a subscription login, so the login type and the connection changed together; the capture does not separate them.

### Instructions and model variants

- CLAUDE.md files load from managed, user, and project locations, "ordered from the filesystem root down to your working directory", with `CLAUDE.local.md` appended after `CLAUDE.md` in each directory; subdirectory files and `paths:`-scoped rules load on demand, and the `InstructionsLoaded` hook fires ([mem]). Imports recurse "a maximum depth of four hops". The guidance is to keep each file under 200 lines; a file over 4 MiB is skipped ([mem]). AGENTS.md is read in a project with no CLAUDE.md (CL 2.1.277, 2026-09-18).
- `CLAUDE_CODE_SIMPLE_SYSTEM_PROMPT` chooses between the full system prompt and "a shorter one with abbreviated tool descriptions"; older model families get the full prompt by default ([env]). Output styles drop the software-engineering section, which "only the full system prompt includes", unless `keep-coding-instructions` is set ([styles]).

### Compaction

- **How.** "To produce the summary, Claude Code sends a separate request. The request repeats your conversation's system prompt, tools, and the history being summarized" and ends with a summarization instruction, so it reads the cache while warm ([cache]). [blog-cache] calls this cache-safe forking and notes it needs a "compaction buffer" for the summary. Images stay in the summary request for cache reuse (CL 2.1.70, 2026-03-06).
- **When.** Without an auto-compact window, Claude Code "compacts when the conversation reaches the model's context limit"; Sonnet 4.6 and Opus 4.6 without extended context "compact at the 200K boundary"; native 1M models compact "at about 967K tokens by default" ([model]; CL 2.1.247). The effective window "reserves space for max output tokens" (CL 2.1.7). No public source gives a percentage trigger for 200K models. `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE`, `CLAUDE_CODE_AUTO_COMPACT_WINDOW`, and `/autocompact` adjust it ([env], [model]). Idle compaction compacts a 200K+ token conversation left idle about 54 minutes, before the one-hour cache expires (CL 2.1.299, 2026-10-14).
- **What survives** ([ctx]): system prompt and output style still apply; root CLAUDE.md, unscoped rules, and auto memory are re-injected from disk; skill descriptions are rebuilt (2.1.304+); a fresh git snapshot is read; the plan file is re-injected; up to five recently modified files are re-read, and "a file over 5,000 tokens comes back as a path reference"; invoked skills return "capped at 5,000 tokens per skill and 25,000 tokens total"; nested CLAUDE.md and path rules are summarized away and reload on demand; SessionStart hooks matching `compact` run again. `/rewind` offers "Summarize from here" and "Summarize up to here".
- **Over-long input.** Compaction can leave the oldest messages out of its summary to fit, and since CL 2.1.305 (2026-10-20) cloud sessions and teammates are told when it does.

### Prompt caching

- **Layout.** [blog-cache]: "static content first, dynamic content last": static system prompt and tools ("globally cached"), CLAUDE.md ("cached within a project"), session context ("cached within a session"), then messages. [cache] gives the layers as system prompt and tools, project context, and conversation.
- **Updates as messages.** "We add a `<system-reminder>` tag in the next user message or tool result" ([blog-cache]). Plan mode and skill loading "append their instructions as conversation messages"; switching permission mode "does not change the system prompt or tool definitions"; a new output style arrives "as a message in the conversation"; the tool list from the conversation's first request is kept, so a late MCP server's tools arrive as deferred definitions ([cache]). One captured exception to watch: the Bash tool's description differs by the session's *starting* permission mode (*auto-mode* vs *default*).
- **Scope.** Anthropic describes the static part as globally cached across users (CL 2.1.84 "Global system-prompt caching now works when `ToolSearch` is enabled", CL 2.1.98 "cross-user prompt caching", CL 2.1.275). The API says "Different organizations never share caches" ([api-cache]), and [cache] says the Claude Code cache "is effectively scoped to one machine and directory". The *interactive* capture shows no scope field; a direct-connection capture would settle what is sent there.
- **Forks.** A fork "inherits the parent's system prompt, tools, and conversation history exactly, so its first request reads the parent's cache"; ordinary subagents build their own ([cache]).
- **TTL.** One hour for the main conversation on a subscription within plan usage, five minutes otherwise and for subagents, forks, and compaction ([cache]).
- **Monitoring.** `/cost` and the status line name the likely cause of a cache miss (CL 2.1.260, 2026-09-03).

## 6. Safety & permissions

- **Modes** ([perm-modes]): `default` (alias `manual`), `acceptEdits`, `plan`, `auto`, `dontAsk`, `bypassPermissions`. Deny rules block in every mode; allow rules have no effect in bypass.
- **Starting mode.** Since CL 2.1.284 (2026-09-28) interactive terminal and VS Code sessions start in auto mode when no mode is configured, "on every plan and provider"; the permission-modes page gives v2.1.283 as the threshold. `-p` and the Agent SDK start in `default`. Auto mode needs a supported model and falls back to Manual otherwise.
- **Decision order in auto mode** ([perm-modes]): (1) allow, ask, and deny rules resolve, except that protected-path writes, critical-path removals, and some MCP tools still go to the classifier or a prompt; (2) read-only actions and file edits in the working directory pass; (3) everything else goes to the classifier.
- **The classifier** ([eng-auto]). Stage 1 is "a fast single-token filter", and stage 2 runs chain-of-thought "only if the first filter flags". It is "reasoning-blind by design": Claude's own messages and tool outputs are stripped. Published numbers: 8.5% false positives for stage 1, 0.4% for the full pipeline, and 17% false negatives on real overeager actions, which the post calls "the honest number". A server-side prompt-injection probe screens tool outputs before they reach the agent. The docs add that the classifier also sees CLAUDE.md, and that read-only lookups are left out ([perm-modes]).
- **Server-side review.** On a direct Anthropic API connection, and on cloud providers and gateways from 2.1.278, Claude Code asks the server to review actions as part of the model request; when the server does not review, Claude Code sends its own classifier requests, to Sonnet 5 by default. `CLAUDE_CODE_AUTO_MODE_SERVER=0` opts out ([perm-modes]; CL 2.1.282).
- **Protected paths** ([perm-modes]): `.git`, `.vscode`, `.idea`, `.husky`, `.claude` (with exceptions), and others. Writes prompt in `default` and `acceptEdits`, go to the classifier in `auto`, are denied in `dontAsk`, and are allowed in `bypassPermissions` (CL 2.1.126, 2026-05-01). Catastrophic removals still prompt.
- **Sandbox** ([sandbox], [srt]). An OS boundary for Bash, PowerShell, and Monitor commands: `sandbox-exec` with generated Seatbelt profiles on macOS; bubblewrap with the network namespace removed on Linux and WSL2, with socat relays; HTTP and SOCKS5 proxies on the host that enforce allowed domains (`src/sandbox/macos-sandbox-utils.ts`, `linux-sandbox-utils.ts`, `http-proxy.ts`, `socks-proxy.ts` in [srt] at `v0.0.83`). Defaults: writes to the working directory, a per-user temp directory, and added directories; reads to most of the machine; no direct network route. `sandbox.enabled` defaults to `false`, and `autoAllowBashIfSandboxed` defaults to `false` "Before v2.1.324, the default was `true`" ([settings]). File tools, MCP servers, and hooks run outside it. [eng-sandbox] reports sandboxing "safely reduces permission prompts by 84%" internally.

## 7. Extensibility

- **Hooks** ([hooks]). At 2.1.328 there are 33 events; `PreSkillShellCommand` (CL 2.1.332, 2026-11-25) makes 34 in the current docs. Five handler types: `command`, `http` (CL 2.1.63), `mcp_tool` (CL 2.1.118), `prompt`, and `agent` (prompt and agent hooks from plugins, CL 2.1.0). The Agent SDK 0.2.89 typings (published 2026-03-31) list 27 events in `HOOK_EVENTS` ([npm](https://www.npmjs.com/package/@anthropic-ai/claude-agent-sdk/v/0.2.89)). Command hooks read JSON on stdin; exit 0 applies JSON output, exit 2 blocks where the event can block. Hooks live in settings, plugins, and skill or subagent frontmatter.
- **Skills** ([skills]). `SKILL.md` folders from enterprise, personal, project, and plugin locations, plus bundled skills. "Custom commands have been merged into skills"; `.claude/commands/` files keep working. Frontmatter includes `allowed-tools`, `model`, `effort`, `hooks`, and `context: fork`. The listing budget "scales dynamically at 1% of the context window, with a fallback of 8,000 characters" ([env]); each description plus `when_to_use` is cut at 1,536 characters. Skills from MCP servers arrived in beta in CL 2.1.332, after the captured version.
- **Plugins.** Commands, agents, hooks, MCP servers, and skills from marketplaces (CL 2.0.12, 2025-10-09).
- **MCP** ([mcp]). Transports: stdio, `http` (alias `streamable-http`), `sse`, `ws`, and in-process `sdk` servers that only an SDK host can register. Scopes: local, project (`.mcp.json`, approved per workspace), user, plus managed configuration. OAuth, elicitation, MCP prompts as commands, and long calls as MCP tasks. `claude mcp serve` exposes Claude Code's own tools.
- **Output styles** ([styles]). Change the instructions Claude gets; delivered in the conversation, not the system prompt.

## 8. Multi-agent

- **Subagents** ([sub], [tools]). The Agent tool spawns a subagent "with its own context window"; it runs its own system prompt and only the final result returns. Built-in subagents include Explore, which [blog-cache] says runs on Haiku. Background subagents report "inside a completion notification, which is marked as an automated event". `isolation: worktree` gives a subagent its own git worktree. Custom subagents arrived in CL 1.0.60 (2025-07-24).
- **Forks** ([sub]). "A fork is a subagent that inherits the entire conversation so far": same system prompt, tools, model, and history, so it reuses the parent's cache. Fork mode is on by default.
- **Agent teams** ([teams]). Experimental and off by default since the CL 2.1.32 research preview (2026-02-05). Teammates are full sessions; each has a mailbox JSON file; display is in-process or split panes in tmux or iTerm2.
- **Auto mode for subagents** ([eng-auto]): subagents run the same classifier pipeline, with handoff checks at delegation and return.

## 9. Memory & persistence

- **CLAUDE.md** as in §5.
- **Auto memory** ([mem]; CL 2.1.59, 2026-02-26). Claude saves four kinds of notes, typed `user`, `feedback`, `project`, and `reference`, as plain Markdown under a per-project directory. "The first 200 lines or 25KB of `MEMORY.md`, whichever comes first, load at session start"; topic files are read "on demand using its standard file tools". The *no-memory* capture shows the memory instructions leave the system prompt when it is off.
- **Recall and extraction.** The docs describe only on-demand reads. The changelog names a memory-recall step that uses structured outputs (CL 2.1.288) and a default Sonnet model (CL 2.1.286, a Claude Tag fix), and an auto-memory extraction pass (CL 2.1.323, CL 2.1.273). Their timing and models are not documented.
- **No index service.** Memory is plain files read with the normal tools.
- **Transcripts and checkpoints** as in §3.

## 10. Surfaces

Terminal; VS Code and JetBrains (with a built-in IDE MCP server); the desktop app, with local, cloud, and SSH sessions ([desktop](https://code.claude.com/docs/en/desktop)); claude.ai web and mobile; Remote Control of a local session ([rc]); headless `-p` and the TypeScript and Python Agent SDKs; agent view for background sessions; Slack via Claude Tag. The glossary says all of them "share the same engine" ([gloss]).

## 11. Models & providers

- Claude models only, through the Anthropic API, Claude Platform on AWS, Amazon Bedrock, Google Cloud's Agent Platform (formerly Vertex AI), Microsoft Foundry, or an LLM gateway ([third-party](https://code.claude.com/docs/en/third-party-integrations), [model]).
- Side work: `ANTHROPIC_DEFAULT_HAIKU_MODEL` is "also used for background functionality" ([env]); auto-mode classifier requests default to Sonnet 5 ([perm-modes]).
- Reasoning: "Fable models, Sonnet 5 and later, Haiku 5.5, and Opus 4.7 and later always use adaptive reasoning"; Opus 4.6 and Sonnet 4.6 can revert to fixed budgets ([model]). Effort level drives adaptive reasoning.
- Prompt variants by model: full vs shorter system prompt ([env]); model-specific guidance blocks in the captures (*haiku*, *sonnet*).
- 1M context on Fable, Sonnet 5+, Haiku 5.5, Opus 4.6+, and Sonnet 4.6 ([ctx]).

## 12. Evolution

All dates from the docs changelog unless another source is named.

| Date | Version / source | Milestone |
| :- | :- | :- |
| 2025-02-24 | [news](https://www.anthropic.com/news/claude-3-7-sonnet) | Limited research preview with Claude 3.7 Sonnet |
| 2025-05-09 | 0.2.107 | CLAUDE.md `@path` imports |
| 2025-05-22 | 1.0.0 | Generally available |
| 2025-06-30 | 1.0.38 | Hooks released |
| 2025-07-24 | 1.0.60 | Custom subagents (`/agents`) |
| 2025-08-14 | 1.0.81 | Output styles |
| 2025-09-29 | 2.0.0 | Claude Code SDK renamed the Claude Agent SDK; `/rewind` |
| 2025-09-29 | [eng-ctx] | Context-engineering post describes just-in-time retrieval in Claude Code |
| 2025-10-09 | 2.0.12 | Plugin system |
| 2025-10-16 | 2.0.20 | Skills |
| 2025-10-20 | 2.0.24, [eng-sandbox] | Bash sandbox on Linux and macOS; sandbox runtime open-sourced |
| 2026-01-07 | 2.1.0 | Prompt and agent hooks from plugins; auto-continue after output cutoff |
| 2026-01-14 | 2.1.7 | MCP tool search on by default (defer above 10% of context) |
| 2026-01-16 | 2.1.9 | `auto:N` tool-search threshold |
| 2026-02-05 | 2.1.32 | Agent teams research preview |
| 2026-02-26 | 2.1.59 | Auto memory |
| 2026-02-28 | 2.1.63 | HTTP hooks |
| 2026-03-10 | 2.1.72 | Only Bash errors cancel parallel siblings |
| 2026-03-14 | 2.1.76 | Autocompact circuit breaker (3 attempts) |
| 2026-03-24 | [blog-auto], [eng-auto] | Auto mode research preview (Team plan); GA 2026-07-10 |
| 2026-03-26 | 2.1.84 | Global system-prompt caching works with ToolSearch and MCP tools |
| 2026-03-31 | SDK 0.2.89 on npm | Public typings list 27 hook events |
| 2026-04-09 | 2.1.98 | `--exclude-dynamic-system-prompt-sections` for cross-user caching |
| 2026-04-23 | 2.1.118 | `mcp_tool` hook type |
| 2026-04-30 | [blog-cache] | "Prompt caching is everything" design post |
| 2026-05-01 | 2.1.126 | Bypass mode allows writes to protected paths |
| 2026-05-28 | 2.1.154 | Streaming tool execution always on |
| 2026-08-26 | 2.1.247 | Sonnet 5 auto-compacts at about 967K on the 1M window |
| 2026-09-03 | 2.1.260 | Likely cause of cache misses shown |
| 2026-09-17 | 2.1.275 | `__SYSTEM_PROMPT_DYNAMIC_BOUNDARY__` honoured in `--system-prompt` text |
| 2026-09-18 | 2.1.277 | AGENTS.md read when there is no CLAUDE.md |
| 2026-09-24 | 2.1.282 | Server-side classifier by default on a direct connection with telemetry off |
| 2026-09-28 | 2.1.284 | Auto mode becomes the starting mode in interactive sessions |
| 2026-10-14 | 2.1.299 | Idle compaction before the one-hour cache expires |
| 2026-11-12 | 2.1.323 | Code Mode (experimental opt-in) |
| undated | 2.1.324 (per [settings]) | `autoAllowBashIfSandboxed` default flips to `false` |
| 2026-11-25 | 2.1.332 | `PreSkillShellCommand` hook; MCP skills (beta) |

**Arc.** The early releases added extension points (hooks, subagents, output styles, plugins, skills). From late 2025 the changelog turns to autonomy with fewer prompts (the sandbox, then auto mode) and to context economics (tool search, cache-preserving changes, compaction fixes). In autumn 2026 auto mode became the default and server-side review moved the classifier into the model request.

## 13. Distinctive design bets & WHY

1. **The prompt cache is the architecture.** "At Claude Code, we build our entire harness around prompt caching", and Anthropic alerts on hit rate and declares incidents when it drops ([blog-cache]). Hence static-before-dynamic ordering, updates as messages, plan mode as tools rather than a tool swap, deferred tools, and cache-safe forks. *Trade-off:* fragility; the post lists past breaks (a detailed timestamp in the static prompt, nondeterministic tool order, changed Agent tool parameters).
2. **A model reviewer instead of most prompts.** Auto mode targets "overeager" behaviour and honest mistakes with a two-stage, reasoning-blind classifier, so the agent cannot argue its way past it and injected content in tool results cannot reach it ([eng-auto]). *Trade-off:* a published 17% false-negative rate on real overeager actions; the post calls auto mode "arguably a regression" for someone who reviews every action carefully.
3. **An OS sandbox, open-sourced.** OS-enforced filesystem and network limits let shell commands run with fewer prompts, and the runtime is published for other agents ([eng-sandbox], [srt]). *Trade-off:* shell commands only, off by default, and since 2.1.324 not auto-approved unless chosen.
4. **Just-in-time context instead of an index.** "CLAUDE.md files are naively dropped into context up front, while primitives like glob and grep allow it to navigate its environment and retrieve files just-in-time" ([eng-ctx]). Memory is plain Markdown. *Trade-off:* exploration spends turns and tokens, which subagents and compaction offset.
5. **One loop, sold as an SDK.** The SDK runs "the same execution loop that powers Claude Code" and bundles the binary ([loop]). *Trade-off:* embedders inherit the CLI's defaults and cadence and opt out of features (`--bare`, setting sources) rather than opt in.
6. **Server-fetched feature flags.** "Claude Code turns some features on through feature flags it fetches from Anthropic" ([env]); streaming tool execution sat behind one until 2.1.154. *Trade-off:* the same version behaves differently by account and setup; sessions that skip the fetch get other defaults (CL 2.1.282).

## 14. Teaching excerpts

None. Anthropic's code and prompt text are not quoted. Pointers to public statements that teach the same lessons:

- **Exit on what streamed.** [loop]: the loop runs "until it produces a response with no tool calls"; CL 2.1.154 starts tools mid-stream.
- **Compaction must share the prefix.** [blog-cache], "Compacting without breaking the cache": the summary request reuses the parent's system prompt, tools, and history so it hits the cache.
- **Failure loops need breakers.** CL 2.1.76 ("a circuit breaker now stops after 3 attempts") and CL 2.1.89 (stop after three compactions that refill the window).
- **A reviewer the agent cannot argue with.** [eng-auto]: "we strip out Claude's own messages and tool outputs, making it reasoning-blind by design."

## 15. Comparison hooks

| key | value |
|---|---|
| loop_style | streaming; tool calls start mid-stream (always on since 2.1.154); loop until a response has no tool calls; Stop hooks and `/goal` can continue |
| edit_tool | `Edit{old_string,new_string,replace_all}`: exact, unique; read-before-edit relaxed on newer models; stale files editable when the match is exact |
| shell_model | separate process per command; sources `~/.zshrc`/`~/.bashrc`; cwd carries inside the project; 2 min default, 10 min ceiling; ~30,000 chars inline then file + 2,000-char preview |
| sandbox | opt-in `@anthropic-ai/sandbox-runtime`: Seatbelt (macOS), bubblewrap + socat (Linux/WSL2), host HTTP/SOCKS5 proxies with domain allowlists; auto-allow off by default since 2.1.324 |
| approval_model | six modes; auto is the interactive default since 2.1.284; rules → in-project edits pass → two-stage reasoning-blind classifier, server-side on direct connections; -p/SDK start in default |
| compaction_trigger | at the model's limit; 200K boundary on 4.6 models without 1M; about 967K on native 1M models; idle compaction at about 54 min for 200K+ conversations; no public percentage |
| subagents | Agent tool with own context; forks inherit prompt and history; worktree isolation; experimental agent teams with mailbox files |
| mcp | client over stdio, http, sse, ws, sdk; tool search on by default; OAuth, elicitation, tasks; `claude mcp serve` |
| skills | SKILL.md (enterprise, personal, project, plugin, bundled); listing 1% of context; 1,536-char descriptions; `context: fork` |
| hooks | 33 events × 5 types (command, http, mcp_tool, prompt, agent) at 2.1.328; exit 2 blocks |
| memory | CLAUDE.md hierarchy + auto memory (typed Markdown topic files, MEMORY.md index, 200 lines / 25 KB loaded); changelog-named recall and extraction |
| surfaces | terminal, VS Code, JetBrains, desktop (local/cloud/SSH), web and mobile, Remote Control, -p, Agent SDK, Slack |
| providers | Claude only: Anthropic API, Claude Platform on AWS, Bedrock, Agent Platform, Foundry, gateways |
| language | shipped as a native binary with a bundled Bun runtime; closed source |
| notable_unique_feature | session context moved out of the system prompt into a system-role message after the first user turn, so the system prompt stays stable; a published-error-rate classifier as the default approver |

## Open questions

- **Direct-connection layout.** All captures used a local stand-in API. A capture with `OTEL_LOG_RAW_API_BODIES=file:<dir>` and no base-URL override ([env]) would show whether the system prompt splits further, whether a cache scope field is sent, and how deferred tools appear on a direct connection.
- **Concurrency.** No public source states a cap on concurrent tool calls or how read-only Bash commands are classified.
- **Memory recall and extraction.** The changelog names both; their timing, models, and limits are undocumented.

import { z } from "zod";

/**
 * Data contract for the harness research. Every claim a page renders comes
 * from these files, and every claim carries evidence that a reader can chase
 * in the upstream repository (a path, a commit, or both).
 */

export const HARNESS_IDS = [
  "claude-code",
  "codex",
  "hermes",
  "openclaw",
  "pi",
  "prime-agent",
  "t3code",
  "opencode",
  "qwen-code",
  "cursor",
] as const;
export const HarnessId = z.enum(HARNESS_IDS);
export type HarnessId = z.infer<typeof HarnessId>;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");
const commitSha = z.string().regex(/^[0-9a-f]{7,40}$/, "expected an abbreviated or full commit SHA");

/**
 * A pointer that supports a claim: a path or commit in the upstream
 * repository, a reproducible capture of the shipped binary's requests
 * (a variant of scripts/capture/<harness>.sh), or a public document.
 */
const evidenceShape = {
  path: z.string().min(1).optional(),
  symbol: z.string().min(1).optional(),
  commit: commitSha.optional(),
  capture: z.string().regex(/^[a-z0-9-]+$/).optional(),
  url: z.string().url().optional(),
  note: z.string().min(1).optional(),
};
type EvidenceFields = { path?: string; symbol?: string; commit?: string; capture?: string; url?: string };
const evidenceRules = <T extends z.ZodType<EvidenceFields>>(schema: T) =>
  schema
    .refine((e) => e.path !== undefined || e.commit !== undefined || e.capture !== undefined || e.url !== undefined, {
      message: "evidence needs a path, a commit, a capture, or a url",
    })
    .refine((e) => e.symbol === undefined || e.path !== undefined, { message: "a symbol needs a path" });

export const Evidence = evidenceRules(z.strictObject(evidenceShape));
export type Evidence = z.infer<typeof Evidence>;

export const ThemeEvidence = evidenceRules(z.strictObject({ ...evidenceShape, harness: HarnessId.optional() }));
export type ThemeEvidence = z.infer<typeof ThemeEvidence>;

/**
 * How sure we are. `verified` = re-checked against source by the parent agent;
 * `reported` = taken from a deep-dive report with cited evidence but not
 * independently re-checked; `inferred` = reasoned from indirect evidence
 * (flags, migrations, comments) and should be presented as such.
 */
export const Confidence = z.enum(["verified", "reported", "inferred"]);

/** The comparison axes. Order here is display order. */
export const DIMENSION_IDS = [
  "tool_interface",
  "edit_tool",
  "shell_model",
  "tool_parallelism",
  "sandbox",
  "approval",
  "compaction",
  "cache_strategy",
  "subagents",
  "mcp",
  "skills",
  "hooks",
  "memory",
  "surfaces",
  "providers",
  "prompt_assembly",
] as const;
export const DimensionId = z.enum(DIMENSION_IDS);
export type DimensionId = z.infer<typeof DimensionId>;

export const Dimension = z.object({
  id: DimensionId,
  label: z.string().min(1),
  question: z.string().min(1),
  /** Normalized categories a harness's `category` must come from. */
  categories: z
    .array(z.object({ id: z.string().min(1), label: z.string().min(1), description: z.string().min(1) }))
    .min(2),
});
export type Dimension = z.infer<typeof Dimension>;

/** An engineering decision: one or more dimensions that pages present as one question. */
export const Decision = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1).max(80),
  summary: z.string().min(1),
  dimensions: z.array(DimensionId).min(1),
  themes: z.array(z.string().regex(/^[a-z0-9-]+$/)).default([]),
});
export type Decision = z.infer<typeof Decision>;

/** Who settles a command when no rule of the user's does: `wall` means a sandbox that permits it, so nobody is asked. */
export const GATE_DECIDERS = ["person", "model", "wall", "nobody", "delegate"] as const;
/** The sandbox around the command by default: `off` means the harness offers one that is not on. */
export const GATE_WALLS = ["on", "off", "none", "delegated"] as const;

export const GateAnswer = z.strictObject({
  harness: HarnessId,
  decidedBy: z.enum(GATE_DECIDERS),
  wall: z.enum(GATE_WALLS),
  how: z.string().min(1).max(120),
  confidence: Confidence,
  evidence: z.array(Evidence).min(1),
  /** The team's own reason, as a clause that can follow "Its reason:". Omitted when none is stated. */
  why: z.strictObject({ text: z.string().min(1).max(120), confidence: Confidence, evidence: z.array(Evidence).min(1) }).optional(),
});
export type GateAnswer = z.infer<typeof GateAnswer>;

/** One command, under stated conditions, and what every harness does with it by default. */
export const GateCase = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  command: z.string().min(1).max(40),
  wants: z.string().min(1).max(80),
  setup: z.string().min(1),
  answers: z.array(GateAnswer).min(1),
});
export type GateCase = z.infer<typeof GateCase>;

export const DimensionValue = z.object({
  /** One of the dimension's category ids, for grouping and color. */
  category: z.string().min(1),
  /** A short phrase for a table cell. */
  summary: z.string().min(1).max(140),
  /** The mechanism, in a few sentences. */
  detail: z.string().min(1),
  /** Load-bearing numbers (thresholds, limits), for charts and callouts. */
  numbers: z.record(z.string(), z.number()).optional(),
  confidence: Confidence,
  evidence: z.array(Evidence).min(1),
  /**
   * Where this decision lives: the components of the harness's process model
   * it shapes, with its own evidence and confidence.
   */
  livesIn: z
    .object({ components: z.array(z.string().regex(/^[a-z0-9-]+$/)).min(1), confidence: Confidence, evidence: z.array(Evidence).min(1) })
    .optional(),
});
export type DimensionValue = z.infer<typeof DimensionValue>;

export const LoopStep = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  label: z.string().min(1).max(40),
  detail: z.string().min(1),
  /** Which generic loop stage this step implements (see data/loop-stages.json). */
  stage: z.string().min(1),
  /** True when the harness delegates this step to another harness. */
  delegated: z.boolean().optional(),
  /** Components of this harness's process model that run the step; its evidence covers the claim. */
  runsIn: z.array(z.string().regex(/^[a-z0-9-]+$/)).min(1).optional(),
  confidence: Confidence.optional(),
  evidence: z.array(Evidence).min(1),
});

export const Component = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  label: z.string().min(1).max(40),
  role: z.string().min(1),
  path: z.string().min(1).optional(),
  /** Edges to other components in the same harness, with a labeled relation. */
  talksTo: z.array(z.object({ to: z.string().min(1), via: z.string().min(1) })).default([]),
});

export const Harness = z.object({
  id: HarnessId,
  name: z.string().min(1),
  maker: z.string().min(1),
  kind: z.enum(["coding-agent", "personal-assistant", "research-agent", "control-plane"]),
  tagline: z.string().min(1).max(160),
  positioning: z.string().min(1),
  languages: z.array(z.string().min(1)).min(1),
  license: z.string().min(1),
  source: z.object({
    /** Public repository, or null when there is none. */
    repository: z.string().url().nullable(),
    /**
     * `git`: a public repository at `ref`. `closed-source`: no source at
     * all; claims rest on public documents (`url`) and captures of the
     * shipped binary (`capture`), and `ref` is the version captured.
     */
    kind: z.enum(["git", "closed-source"]),
    ref: z.string().min(1),
    asOf: isoDate,
    firstCommit: isoDate.nullable(),
    commitCount: z.number().int().nonnegative().nullable(),
    caveat: z.string().min(1).optional(),
  }),
  processModel: z.object({
    shape: z.enum(["single-process", "app-server", "gateway-daemon", "supervisor-workers", "control-plane"]),
    summary: z.string().min(1),
    components: z.array(Component).min(2),
  }),
  loop: z.object({
    summary: z.string().min(1),
    steps: z.array(LoopStep).min(3),
  }),
  dimensions: z.record(DimensionId, DimensionValue),
  bets: z
    .array(
      z.object({
        title: z.string().min(1).max(90),
        rationale: z.string().min(1),
        tradeoff: z.string().min(1),
        /** The comparison dimensions this bet argues for. */
        dimensions: z.array(DimensionId).min(1).optional(),
        confidence: Confidence.optional(),
        evidence: z.array(Evidence).min(1),
      }),
    )
    .min(3),
  excerpts: z.array(
    z.object({
      title: z.string().min(1),
      path: z.string().min(1),
      language: z.string().min(1),
      code: z.string().min(1),
      lesson: z.string().min(1),
    }),
  ),
});
export type Harness = z.infer<typeof Harness>;

export const LoopStage = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  label: z.string().min(1),
  description: z.string().min(1),
});

export const Milestone = z.object({
  date: isoDate,
  harness: HarnessId,
  kind: z.enum(["origin", "rewrite", "rename", "feature", "removal", "reversal", "lineage", "release"]),
  title: z.string().min(1).max(90),
  detail: z.string().min(1).optional(),
  /** The comparison dimensions this milestone changed. */
  dimensions: z.array(DimensionId).min(1).optional(),
  evidence: z.array(Evidence).min(1),
  confidence: Confidence,
});
export type Milestone = z.infer<typeof Milestone>;

export const LineageEdge = z.object({
  from: HarnessId,
  to: HarnessId,
  kind: z.enum(["forked-from", "embedded", "internalized", "borrowed-idea", "drives", "compatible-with"]),
  date: isoDate.nullable(),
  summary: z.string().min(1),
  evidence: z.array(Evidence).min(1),
  confidence: Confidence,
});
export type LineageEdge = z.infer<typeof LineageEdge>;

/**
 * A parent project outside the studied set (for example Gemini CLI for Qwen
 * Code). Kept apart from lineage edges, whose two ends are always studied
 * harnesses. Evidence belongs to `harness`.
 */
export const Ancestor = z.object({
  harness: HarnessId,
  project: z.object({ name: z.string().min(1), maker: z.string().min(1), repository: z.string().url() }),
  relation: z.enum(["forked-from", "shares-ancestor"]),
  date: isoDate,
  summary: z.string().min(1),
  evidence: z.array(Evidence).min(1),
  confidence: Confidence,
});
export type Ancestor = z.infer<typeof Ancestor>;

export const Theme = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1).max(80),
  claim: z.string().min(1),
  why: z.string().min(1),
  /** How each participating harness expresses the theme. */
  instances: z
    .array(z.object({ harness: HarnessId, how: z.string().min(1), confidence: Confidence.optional(), evidence: z.array(ThemeEvidence).min(1) }))
    .min(2),
  /** Harnesses that deliberately don't, and why. */
  counterexamples: z
    .array(z.object({ harness: HarnessId, how: z.string().min(1), confidence: Confidence.optional(), evidence: z.array(Evidence).default([]) }))
    .default([]),
});
export type Theme = z.infer<typeof Theme>;

/*
 * Request anatomy: what the model actually receives, assembled block by block,
 * and how that changes with the session's conditions. One file per harness in
 * data/assembly/. Pages flip toggles and re-evaluate each block's `when`.
 */

/**
 * Cross-harness conditions. A harness toggle that means the same thing maps to
 * one of these, so a page can flip "plan mode" for every harness at once.
 */
export const GENERIC_CONDITIONS = [
  "git_repo",
  "project_instructions",
  "mcp_servers",
  "skills",
  "memory",
  "plan_mode",
  "subagent",
  "non_interactive",
  "custom_system_prompt",
  "sandboxed",
] as const;

const slug = z.string().regex(/^[a-z0-9_-]+$/);

export const AssemblyToggle = z
  .object({
    id: slug,
    label: z.string().min(1).max(48),
    description: z.string().min(1),
    /** Boolean switch, or an enum with named options. */
    options: z.array(slug).min(2).optional(),
    default: z.union([z.boolean(), slug]),
    generic: z.enum(GENERIC_CONDITIONS).optional(),
    /** For an enum toggle mapped to a generic condition: the option that means "on". */
    genericValue: slug.optional(),
    /** Changing this toggle starts a separate provider cache (a different model or provider), so nothing carries over. */
    cacheDomain: z.boolean().optional(),
  })
  .refine((t) => !t.genericValue || (t.generic && t.options?.includes(t.genericValue)), {
    message: "genericValue needs a generic condition and must be one of the options",
  })
  .refine((t) => !(t.generic && t.options && !t.genericValue), {
    message: "an enum toggle mapped to a generic condition needs a genericValue",
  })
  .refine((t) => (t.options ? typeof t.default === "string" && t.options.includes(t.default) : typeof t.default === "boolean"), {
    message: "boolean toggles need a boolean default; enum toggles need a default from options",
  });
export type AssemblyToggle = z.infer<typeof AssemblyToggle>;

export const ToggleClause = z.strictObject({
  toggle: slug,
  is: z.union([z.boolean(), slug, z.array(slug).min(1)]),
});
export type ToggleClause = z.infer<typeof ToggleClause>;

/**
 * A block is present when every clause holds. An empty list means always. An
 * `anyOf` clause holds when at least one of its toggle clauses does, for a
 * condition that one toggle cannot state ("off, or on another surface").
 */
export const Clause = z.union([ToggleClause, z.strictObject({ anyOf: z.array(ToggleClause).min(2) })]);
export type Clause = z.infer<typeof Clause>;

export const BLOCK_KINDS = [
  "identity",
  "behavior",
  "tool_guidance",
  "safety",
  "environment",
  "project_instructions",
  "memory",
  "skills",
  "tool_schemas",
  "mcp",
  "subagents",
  "mode",
  "output_style",
  "reminder",
  "history",
  "summary",
  "user_input",
] as const;

/** `unknown` is allowed only in a documented anatomy, where the vendor does not say. */
export const CHANNELS = ["tools", "system", "developer", "user", "inline-system", "history", "unknown"] as const;

/** How long a block's bytes stay stable, which decides what it does to the prompt cache. */
export const CACHE_TIERS = ["global", "session", "turn", "uncached", "unknown"] as const;

const Tokens = z.object({
  /** Approximate size in tokens (chars / 4 unless `basis` says measured). */
  value: z.number().int().nonnegative(),
  basis: z.enum(["estimated", "measured"]),
  /** When the size depends on the user's content (an AGENTS.md, an MCP server's tools). */
  scalesWith: z.string().min(1).optional(),
});

export const AssemblyBlock = z.object({
  id: slug,
  label: z.string().min(1).max(48),
  kind: z.enum(BLOCK_KINDS),
  /** Where the block lands in the provider request. `inline-system` is a system-role message placed inside the conversation. */
  channel: z.enum(CHANNELS),
  purpose: z.string().min(1),
  when: z.array(Clause).default([]),
  /** Alternative contents chosen by conditions; the first matching variant wins. */
  variants: z
    .array(
      z.object({
        when: z.array(Clause).min(1),
        label: z.string().min(1).max(60),
        tokens: Tokens.optional(),
        excerpt: z.string().min(1).max(600).optional(),
      }),
    )
    .default([]),
  tokens: Tokens.optional(),
  cache: z.enum(CACHE_TIERS),
  /**
   * Where a provider cache marker sits. `true`: right after this block
   * whenever it is present. A group name: after whichever present block of
   * that group comes last, for a marker whose position depends on which
   * blocks the toggles include (for example "after the last tool").
   */
  cacheBreakpoint: z.union([z.boolean(), slug]).default(false),
  /** Conditions under which the marker applies; empty means whenever the block is present. */
  breakpointWhen: z.array(Clause).default([]),
  /** A short quotation of the block's text; omitted where publication is restricted. */
  excerpt: z.string().min(1).max(600).optional(),
  confidence: Confidence,
  evidence: z.array(Evidence).min(1),
});
export type AssemblyBlock = z.infer<typeof AssemblyBlock>;

/** Something added to the conversation during a session rather than at its start. */
export const Injection = z.object({
  id: slug,
  label: z.string().min(1).max(48),
  kind: z.enum(BLOCK_KINDS),
  channel: z.enum(CHANNELS),
  trigger: z.string().min(1),
  when: z.array(Clause).default([]),
  purpose: z.string().min(1),
  tokens: Tokens.optional(),
  excerpt: z.string().min(1).max(600).optional(),
  confidence: Confidence,
  evidence: z.array(Evidence).min(1),
});

/** What happens to each part of the context when the harness compacts. */
export const CompactionFate = z.object({
  target: z.string().min(1).max(60),
  /** A block or injection id when the target is one. */
  ref: slug.optional(),
  /**
   * `kept`, `rebuilt` and `reattached` stay in the model's context;
   * `persisted` leaves it but survives outside (on disk or in a running
   * process) and can be recovered.
   */
  fate: z.enum(["kept", "rebuilt", "summarized", "reattached", "persisted", "cleared", "dropped"]),
  detail: z.string().min(1),
  confidence: Confidence,
  evidence: z.array(Evidence).min(1),
});

/**
 * What the harness does on its own while a session sits idle, because the
 * prompt cache would expire: `keep-warm` sends a cheap request before it
 * does, `compact` compacts while the cache can still serve the summary call.
 */
export const IdleAction = z.object({
  action: z.enum(["keep-warm", "compact"]),
  /** Whether a default install does it; `trigger` and `limit` name the conditions. */
  on: z.boolean(),
  trigger: z.string().min(1).max(120),
  limit: z.string().min(1).max(120).optional(),
  detail: z.string().min(1),
  confidence: Confidence,
  evidence: z.array(Evidence).min(1),
});
export type IdleAction = z.infer<typeof IdleAction>;

export const Assembly = z.object({
  harness: HarnessId,
  /**
   * How the anatomy was established: reading source, capturing real requests,
   * both, or `documented` from the vendor's public descriptions when the
   * request is finished where it cannot be read (see `prompt_assembly`).
   */
  basis: z.enum(["source", "capture", "source+capture", "documented"]),
  capture: z
    .object({ version: z.string().min(1), date: isoDate, method: z.string().min(1) })
    .optional(),
  summary: z.string().min(1),
  /** The shortest prefix the default route will cache; a shorter prefix is never served from cache. */
  cacheMinimum: z.object({ tokens: z.number().int().positive(), evidence: z.array(Evidence).min(1) }).optional(),
  toggles: z.array(AssemblyToggle),
  /**
   * Whether `request` is in the order the provider receives it. A documented
   * anatomy whose order is not public sets false; pages then list blocks
   * instead of stacking them, and nothing is drawn to scale.
   */
  ordered: z.boolean().default(true),
  /** The first request of a session, in the order the provider receives it (when `ordered`). */
  request: z.array(AssemblyBlock).min(1),
  turn: z.array(Injection).default([]),
  compaction: z.array(CompactionFate).default([]),
  idle: z.array(IdleAction).default([]),
});
export type Assembly = z.infer<typeof Assembly>;

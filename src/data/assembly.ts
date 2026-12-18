import type { Assembly, AssemblyBlock, Clause, Evidence, ToggleClause } from "./schema.ts";

export type ToggleState = Record<string, boolean | string>;

/** The default state of every toggle an assembly declares. */
export function defaultState(a: Assembly): ToggleState {
  return Object.fromEntries(a.toggles.map((t) => [t.id, t.default]));
}

export function leaves(clause: Clause): ToggleClause[] {
  return "anyOf" in clause ? clause.anyOf : [clause];
}

export function holds(clause: Clause, state: ToggleState): boolean {
  return leaves(clause).some((c) => {
    const value = state[c.toggle];
    return Array.isArray(c.is) ? c.is.includes(value as string) : value === c.is;
  });
}

export function allHold(clauses: Clause[], state: ToggleState): boolean {
  return clauses.every((c) => holds(c, state));
}

export interface ResolvedBlock {
  block: AssemblyBlock;
  present: boolean;
  /** True when the block is present and its cache marker's conditions hold. */
  breakpoint: boolean;
  /** Index into block.variants, or -1 for the base contents. */
  variant: number;
  tokens: number | null;
}

/** Evaluate every block of the first request under a toggle state, in request order. */
export function resolveRequest(a: Assembly, state: ToggleState): ResolvedBlock[] {
  return a.request.map((block) => {
    const present = allHold(block.when, state);
    const variant = block.variants.findIndex((v) => allHold(v.when, state));
    const tokens = (variant >= 0 ? block.variants[variant]!.tokens : undefined) ?? block.tokens;
    const breakpoint = present && block.cacheBreakpoint !== false && allHold(block.breakpointWhen, state);
    return { block, present, breakpoint, variant, tokens: tokens?.value ?? null };
  });
}

/**
 * Structural problems the schema cannot see: clauses that name undeclared
 * toggles or impossible values, duplicate ids, and compaction refs that point
 * nowhere.
 */
export function assemblyProblems(a: Assembly): string[] {
  const problems: string[] = [];
  const toggles = new Map(a.toggles.map((t) => [t.id, t]));
  if (toggles.size !== a.toggles.length) problems.push("duplicate toggle id");

  const checkClauses = (where: string, clauses: Clause[]) => {
    for (const c of clauses.flatMap(leaves)) {
      const t = toggles.get(c.toggle);
      if (!t) {
        problems.push(`${where}: unknown toggle "${c.toggle}"`);
        continue;
      }
      const values = Array.isArray(c.is) ? c.is : [c.is];
      for (const v of values) {
        const ok = t.options ? typeof v === "string" && t.options.includes(v) : typeof v === "boolean";
        if (!ok) problems.push(`${where}: toggle "${c.toggle}" cannot be ${JSON.stringify(v)}`);
      }
    }
  };

  const ids = new Set<string>();
  for (const b of a.request) {
    if (ids.has(b.id)) problems.push(`duplicate block id "${b.id}"`);
    ids.add(b.id);
    checkClauses(`request.${b.id}`, b.when);
    b.variants.forEach((v, i) => checkClauses(`request.${b.id}.variants[${i}]`, v.when));
    checkClauses(`request.${b.id}.breakpointWhen`, b.breakpointWhen);
    if (b.breakpointWhen.length && b.cacheBreakpoint === false) problems.push(`request.${b.id}: breakpointWhen without a cacheBreakpoint`);
  }
  for (const inj of a.turn) {
    if (ids.has(inj.id)) problems.push(`duplicate id "${inj.id}"`);
    ids.add(inj.id);
    checkClauses(`turn.${inj.id}`, inj.when);
  }
  for (const f of a.compaction) {
    if (f.ref && !ids.has(f.ref)) problems.push(`compaction "${f.target}": unknown ref "${f.ref}"`);
  }
  const actions = a.idle.map((i) => i.action);
  for (const action of new Set(actions)) if (actions.filter((x) => x === action).length > 1) problems.push(`idle: two entries for ${action}`);
  const generic = a.toggles.filter((t) => t.generic).map((t) => t.generic);
  if (new Set(generic).size !== generic.length) problems.push("two toggles map to the same generic condition");

  const documented = a.basis === "documented";
  if (!a.ordered && !documented) problems.push("only a documented anatomy may be unordered");
  const claims: Array<{ where: string; channel?: string; cache?: string; confidence: string; evidence: Evidence[]; marker?: boolean }> = [
    ...a.request.map((b) => ({ where: `request.${b.id}`, channel: b.channel, cache: b.cache, confidence: b.confidence, evidence: b.evidence, marker: b.cacheBreakpoint !== false })),
    ...a.turn.map((t) => ({ where: `turn.${t.id}`, channel: t.channel, confidence: t.confidence, evidence: t.evidence })),
    ...a.compaction.map((f) => ({ where: `compaction "${f.target}"`, confidence: f.confidence, evidence: f.evidence })),
    ...a.idle.map((i) => ({ where: `idle ${i.action}`, confidence: i.confidence, evidence: i.evidence })),
  ];
  for (const c of claims) {
    if (!documented) {
      if (c.channel === "unknown") problems.push(`${c.where}: channel "unknown" is only for a documented anatomy`);
      if (c.cache === "unknown") problems.push(`${c.where}: cache "unknown" is only for a documented anatomy`);
      continue;
    }
    if (c.evidence.some((e) => e.url === undefined)) problems.push(`${c.where}: a documented anatomy cites public urls only`);
    if (c.confidence === "verified") problems.push(`${c.where}: a documented anatomy cannot be verified`);
    if (!a.ordered && c.marker) problems.push(`${c.where}: no cache markers in an unordered anatomy`);
  }
  return problems;
}

/**
 * Ids of the present blocks a provider cache marker immediately follows: every
 * present block flagged `true`, plus the last present block of each named group.
 */
export function breakpointsAfter(resolved: ResolvedBlock[]): Set<string> {
  const out = new Set<string>();
  const lastOfGroup = new Map<string, string>();
  for (const r of resolved) {
    if (!r.breakpoint) continue;
    const bp = r.block.cacheBreakpoint;
    if (bp === true) out.add(r.block.id);
    else if (typeof bp === "string") lastOfGroup.set(bp, r.block.id);
  }
  for (const id of lastOfGroup.values()) out.add(id);
  return new Set(resolved.filter((r) => out.has(r.block.id)).map((r) => r.block.id));
}

export interface CacheReuse {
  /** First block of the current request that differs from the default session's, or null when the change only trims the end. */
  divergesAt: AssemblyBlock | null;
  /** Tokens before the first difference: the byte-identical prefix. */
  matched: number;
  /** Tokens a cache built by the default session can serve. */
  reusable: number;
  /** Whether the default session sets explicit cache markers. */
  explicitMarkers: boolean;
  /**
   * Why nothing is reusable despite a matching prefix: a different model or
   * provider, a prefix (or every marker before the change) below the cache
   * minimum, or no cache marker before the change at all.
   */
  limitedBy: "cache-domain" | "minimum" | "no-marker" | null;
  /** Ids of changed toggles that switch to a separate cache. */
  domainChanges: string[];
  total: number;
}

/**
 * How much of the request under `state` a cache written by a default
 * session can serve. A change to a cache-domain toggle (model, provider)
 * means none of it. With implicit prefix caching it is the matching prefix;
 * with explicit markers a cache entry exists only where the default session
 * placed a marker, so reuse stops at the last such marker before the first
 * difference. Either way a prefix shorter than `cacheMinimum` is never cached.
 * Returns null when the two requests are identical.
 */
export function cacheReuse(a: Assembly, state: ToggleState): CacheReuse | null {
  if (!a.ordered) return null;
  const defaults = defaultState(a);
  const base = resolveRequest(a, defaults).filter((r) => r.present);
  const cur = resolveRequest(a, state).filter((r) => r.present);
  const baseMarks = breakpointsAfter(base);
  const total = cur.reduce((n, r) => n + (r.tokens ?? 0), 0);
  let i = 0;
  while (i < cur.length && i < base.length && base[i]!.block.id === cur[i]!.block.id && base[i]!.variant === cur[i]!.variant) i++;
  const domainChanges = a.toggles.filter((t) => t.cacheDomain && state[t.id] !== defaults[t.id]).map((t) => t.id);
  if (i === cur.length && i === base.length && domainChanges.length === 0) return null;
  const min = a.cacheMinimum?.tokens ?? 0;
  const explicitMarkers = baseMarks.size > 0;
  let matched = 0;
  let atMarker = 0;
  let markerBeforeChange = false;
  for (let k = 0; k < i; k++) {
    matched += cur[k]!.tokens ?? 0;
    if (baseMarks.has(cur[k]!.block.id)) {
      markerBeforeChange = true;
      if (matched >= min) atMarker = matched;
    }
  }
  let reusable = explicitMarkers ? atMarker : matched >= min ? matched : 0;
  let limitedBy: CacheReuse["limitedBy"] = null;
  if (domainChanges.length) {
    reusable = 0;
    limitedBy = "cache-domain";
  } else if (reusable === 0 && matched > 0) {
    if (explicitMarkers && !markerBeforeChange) limitedBy = "no-marker";
    else if (min > 0) limitedBy = "minimum";
  }
  return { divergesAt: i < cur.length ? cur[i]!.block : null, matched, reusable, explicitMarkers, limitedBy, domainChanges, total };
}

export interface CachedPrefix {
  /** Tokens of this request that a cache it wrote can serve to a later request that begins with the same bytes. */
  tokens: number;
  total: number;
  explicitMarkers: boolean;
}

/**
 * How much of the request under `state` its own cache can serve to a later
 * request that extends it, such as the next turn. With explicit markers that
 * is the prefix up to the last marker; with implicit prefix caching it is
 * the whole request. Either way a prefix shorter than `cacheMinimum` is
 * never cached. Returns null for an unordered anatomy.
 */
export function cachedPrefix(a: Assembly, state: ToggleState): CachedPrefix | null {
  if (!a.ordered) return null;
  const present = resolveRequest(a, state).filter((r) => r.present);
  const marks = breakpointsAfter(present);
  const min = a.cacheMinimum?.tokens ?? 0;
  let total = 0;
  let atMarker = 0;
  for (const r of present) {
    total += r.tokens ?? 0;
    if (marks.has(r.block.id) && total >= min) atMarker = total;
  }
  const explicitMarkers = marks.size > 0;
  return { tokens: explicitMarkers ? atMarker : total >= min ? total : 0, total, explicitMarkers };
}

export const QUOTE_LIMITS = { each: 200, total: 1500 };

export function quoteProblems(a: Assembly, limits = QUOTE_LIMITS): string[] {
  type Quote = { where: string; text: string; evidence: Assembly["request"][number]["evidence"] };
  const quotes: Quote[] = [
    ...a.request.flatMap((b) => [
      ...(b.excerpt ? [{ where: b.id, text: b.excerpt, evidence: b.evidence }] : []),
      ...b.variants.flatMap((v) => (v.excerpt ? [{ where: `${b.id}/${v.label}`, text: v.excerpt, evidence: b.evidence }] : [])),
    ]),
    ...a.turn.flatMap((t) => (t.excerpt ? [{ where: t.id, text: t.excerpt, evidence: t.evidence }] : [])),
  ];
  const problems: string[] = [];
  for (const q of quotes) {
    if (q.text.length > limits.each) problems.push(`${q.where}: quote is ${q.text.length} characters; the limit is ${limits.each}`);
    if (!q.evidence.some((e) => e.capture !== undefined || e.url !== undefined)) problems.push(`${q.where}: quote must cite a capture or a public url`);
  }
  const total = quotes.reduce((n, q) => n + q.text.length, 0);
  if (total > limits.total) problems.push(`quotes total ${total} characters; the limit is ${limits.total}`);
  return problems;
}

/**
 * Reduce a captured request (from capture-requests.ts) to its structure: the
 * blocks in order, their sizes, cache markers, and section headings, without
 * the prose. This is what feeds data/assembly/*.json for a capture-based
 * anatomy; the raw text stays out of the repository.
 *
 *   node scripts/summarize-capture.ts <capture.json> [--diff <other.json>]
 *
 * Sizes are characters and an estimate of tokens (chars / 4).
 */
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

interface Part {
  where: string;
  chars: number;
  cache?: string;
  headings: string[];
  note?: string;
}

const est = (chars: number) => Math.round(chars / 4);

function headingsOf(text: string): string[] {
  const out: string[] = [];
  for (const line of text.split("\n")) {
    const m = /^(#{1,3})\s+(.{1,60})/.exec(line) ?? /^<([a-z_-]{2,40})>\s*$/.exec(line);
    if (m) out.push(m[2] ?? `<${m[1]}>`);
  }
  return out;
}

function textOf(block: any): string {
  if (typeof block === "string") return block;
  if (block?.type === "text") return block.text ?? "";
  if (block?.type === "input_text" || block?.type === "output_text") return block.text ?? "";
  return JSON.stringify(block);
}

function cacheOf(block: any): string | undefined {
  const cc = block?.cache_control;
  if (!cc) return undefined;
  return [cc.type, cc.ttl, cc.scope].filter(Boolean).join("/");
}

function summarize(capture: any): { kind: string; meta: Record<string, unknown>; parts: Part[] } {
  const body = capture.body ?? {};
  const parts: Part[] = [];
  if (Array.isArray(body.messages) && (body.system !== undefined || capture.url?.includes("/messages"))) {
    const system = typeof body.system === "string" ? [{ type: "text", text: body.system }] : (body.system ?? []);
    system.forEach((b: any, i: number) => {
      const t = textOf(b);
      parts.push({ where: `system[${i}]`, chars: t.length, cache: cacheOf(b), headings: headingsOf(t) });
    });
    for (const tool of body.tools ?? []) {
      const s = JSON.stringify(tool);
      parts.push({ where: `tool ${tool.name ?? tool.type}`, chars: s.length, cache: cacheOf(tool), headings: [], note: tool.defer_loading ? "defer_loading" : undefined });
    }
    body.messages.forEach((m: any, i: number) => {
      const content = typeof m.content === "string" ? [{ type: "text", text: m.content }] : m.content;
      content.forEach((b: any, j: number) => {
        const t = textOf(b);
        const reminder = /^<system-reminder>/.test(t.trim());
        parts.push({ where: `messages[${i}].${m.role}[${j}]`, chars: t.length, cache: cacheOf(b), headings: headingsOf(t), note: reminder ? "system-reminder" : b.type !== "text" ? b.type : undefined });
      });
    });
    const meta = {
      model: body.model,
      max_tokens: body.max_tokens,
      thinking: body.thinking,
      context_management: body.context_management,
      output_config: body.output_config,
      betas: capture.headers?.["anthropic-beta"],
      toolCount: (body.tools ?? []).length,
      deferredTools: (body.tools ?? []).filter((t: any) => t.defer_loading).length,
    };
    return { kind: "anthropic-messages", meta, parts };
  }
  if (body.input !== undefined) {
    if (body.instructions) parts.push({ where: "instructions", chars: String(body.instructions).length, headings: headingsOf(String(body.instructions)) });
    for (const tool of body.tools ?? []) {
      parts.push({ where: `tool ${tool.name ?? tool.type}`, chars: JSON.stringify(tool).length, headings: [], note: tool.defer_loading ? "defer_loading" : undefined });
    }
    (Array.isArray(body.input) ? body.input : [{ role: "user", content: body.input }]).forEach((item: any, i: number) => {
      const content = typeof item.content === "string" ? [{ type: "input_text", text: item.content }] : (item.content ?? [item]);
      content.forEach((b: any, j: number) => {
        const t = textOf(b);
        parts.push({ where: `input[${i}].${item.role ?? item.type}[${j}]`, chars: t.length, headings: headingsOf(t) });
      });
    });
    const meta = { model: body.model, reasoning: body.reasoning, prompt_cache_key: body.prompt_cache_key ? "set" : undefined, toolCount: (body.tools ?? []).length, parallel_tool_calls: body.parallel_tool_calls, store: body.store };
    return { kind: "openai-responses", meta, parts };
  }
  if (Array.isArray(body.messages)) {
    body.messages.forEach((m: any, i: number) => {
      const text = typeof m.content === "string" ? m.content : (m.content ?? []).map(textOf).join("\n");
      const calls = m.tool_calls ? JSON.stringify(m.tool_calls) : "";
      const note = calls ? `tool_calls: ${m.tool_calls.map((c: any) => c.function?.name ?? c.type).join(", ")}` : m.tool_call_id ? "tool result" : undefined;
      parts.push({ where: `messages[${i}].${m.role}`, chars: text.length + calls.length, cache: cacheOf(m), headings: headingsOf(text), note });
    });
    for (const tool of body.tools ?? []) parts.push({ where: `tool ${tool.function?.name ?? tool.type}`, chars: JSON.stringify(tool).length, headings: [] });
    return { kind: "chat-completions", meta: { model: body.model, toolCount: (body.tools ?? []).length }, parts };
  }
  return { kind: "unknown", meta: {}, parts };
}

function print(s: ReturnType<typeof summarize>) {
  console.log(`${s.kind} ${JSON.stringify(s.meta)}`);
  let total = 0;
  for (const p of s.parts) {
    total += p.chars;
    const tags = [p.cache && `cache:${p.cache}`, p.note].filter(Boolean).join(" ");
    console.log(`${p.where.padEnd(34)} ${String(p.chars).padStart(7)}ch ~${String(est(p.chars)).padStart(6)}t ${tags}`);
    for (const h of p.headings.slice(0, 40)) console.log(`${"".padEnd(36)}· ${h}`);
  }
  console.log(`TOTAL ${total}ch ~${est(total)}t`);
}

const { values, positionals } = parseArgs({ allowPositionals: true, options: { diff: { type: "string" } } });
const a = summarize(JSON.parse(readFileSync(positionals[0]!, "utf8")));
if (!values.diff) {
  print(a);
} else {
  const b = summarize(JSON.parse(readFileSync(values.diff, "utf8")));
  // Parts with the same shape (location without indices, headings, note) are
  // told apart by their occurrence number, so repeated blocks keep their
  // identities instead of overwriting one another.
  const shape = (p: Part) => `${p.where.replace(/\[\d+\]/g, "")}|${p.headings.join("/")}|${p.note ?? ""}`;
  const keyed = (parts: Part[]) => {
    const seen = new Map<string, number>();
    return new Map(
      parts.map((p) => {
        const n = (seen.get(shape(p)) ?? 0) + 1;
        seen.set(shape(p), n);
        return [`${shape(p)}#${n}`, p] as const;
      }),
    );
  };
  const aKeys = keyed(a.parts);
  const bKeys = keyed(b.parts);
  for (const [k, p] of aKeys) {
    const q = bKeys.get(k);
    if (!q) console.log(`- ${p.where} ${p.chars}ch ${p.headings.slice(0, 3).join(" / ")} ${p.note ?? ""}`);
    else {
      if (q.chars !== p.chars) console.log(`~ ${p.where} ${p.chars}ch -> ${q.chars}ch`);
      if (q.cache !== p.cache) console.log(`~ ${p.where} cache ${p.cache ?? "none"} -> ${q.cache ?? "none"}`);
    }
  }
  for (const [k, p] of bKeys) if (!aKeys.has(k)) console.log(`+ ${p.where} ${p.chars}ch ${p.headings.slice(0, 3).join(" / ")} ${p.note ?? ""}`);
}

/**
 * A local stand-in for model provider APIs that records every request a
 * harness sends and answers with a minimal, well-formed streamed reply. Point a
 * harness at it (for example ANTHROPIC_BASE_URL or an OpenAI base URL) with a
 * dummy key to see exactly what the shipped binary puts in front of the model.
 *
 *   node scripts/capture-requests.ts --out <dir> [--port 8787]
 *
 * Each request is written to <dir>/<seq>-<route>.json as { method, url,
 * headers (auth redacted), body }. Supported routes: Anthropic Messages
 * (/v1/messages, /v1/messages/count_tokens), OpenAI Responses (/v1/responses,
 * /responses) and Chat Completions (/v1/chat/completions, /chat/completions).
 * Anything else is recorded and answered 404.
 *
 * Captures can contain proprietary prompt text. Keep them outside the
 * repository; publish only the derived structure (see summarize-capture.ts).
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: { out: { type: "string" }, port: { type: "string", default: "8787" }, reply: { type: "string", default: "ok" } },
});
if (!values.out) {
  console.error("usage: node scripts/capture-requests.ts --out <dir> [--port 8787] [--reply text]");
  process.exit(2);
}
const outDir = values.out;
mkdirSync(outDir, { recursive: true });
const replyText = values.reply!;
let seq = 0;

const REDACT = new Set(["authorization", "x-api-key", "cookie", "openai-organization", "chatgpt-account-id"]);

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function sse(res: ServerResponse, events: Array<[string | null, unknown]>) {
  res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" });
  for (const [event, data] of events) {
    if (event) res.write(`event: ${event}\n`);
    res.write(`data: ${typeof data === "string" ? data : JSON.stringify(data)}\n\n`);
  }
  res.end();
}

function anthropic(res: ServerResponse, body: any) {
  const id = `msg_capture_${seq}`;
  const usage = { input_tokens: 1, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };
  const message = { id, type: "message", role: "assistant", model: body?.model ?? "capture", content: [] as unknown[], stop_reason: null, stop_sequence: null, usage };
  if (!body?.stream) {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ...message, content: [{ type: "text", text: replyText }], stop_reason: "end_turn" }));
    return;
  }
  sse(res, [
    ["message_start", { type: "message_start", message }],
    ["content_block_start", { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }],
    ["content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: replyText } }],
    ["content_block_stop", { type: "content_block_stop", index: 0 }],
    ["message_delta", { type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 1 } }],
    ["message_stop", { type: "message_stop" }],
  ]);
}

function responses(res: ServerResponse, body: any) {
  const id = `resp_capture_${seq}`;
  const item = { type: "message", id: `msg_capture_${seq}`, role: "assistant", status: "completed", content: [{ type: "output_text", text: replyText, annotations: [] }] };
  const base = { id, object: "response", created_at: Math.floor(Date.now() / 1000), model: body?.model ?? "capture", output: [] as unknown[], status: "in_progress" };
  const usage = { input_tokens: 1, input_tokens_details: { cached_tokens: 0 }, output_tokens: 1, output_tokens_details: { reasoning_tokens: 0 }, total_tokens: 2 };
  if (!body?.stream) {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ...base, status: "completed", output: [item], output_text: replyText, usage }));
    return;
  }
  sse(res, [
    ["response.created", { type: "response.created", response: base }],
    ["response.output_item.added", { type: "response.output_item.added", output_index: 0, item: { ...item, status: "in_progress", content: [] } }],
    ["response.output_text.delta", { type: "response.output_text.delta", item_id: item.id, output_index: 0, content_index: 0, delta: replyText }],
    ["response.output_item.done", { type: "response.output_item.done", output_index: 0, item }],
    ["response.completed", { type: "response.completed", response: { ...base, status: "completed", output: [item], usage } }],
  ]);
}

function chat(res: ServerResponse, body: any) {
  const id = `chatcmpl_capture_${seq}`;
  const model = body?.model ?? "capture";
  const created = Math.floor(Date.now() / 1000);
  if (!body?.stream) {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ id, object: "chat.completion", created, model, choices: [{ index: 0, message: { role: "assistant", content: replyText }, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } }));
    return;
  }
  sse(res, [
    [null, { id, object: "chat.completion.chunk", created, model, choices: [{ index: 0, delta: { role: "assistant", content: replyText }, finish_reason: null }] }],
    [null, { id, object: "chat.completion.chunk", created, model, choices: [{ index: 0, delta: {}, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } }],
    [null, "[DONE]"],
  ]);
}

const server = createServer(async (req, res) => {
  const raw = await readBody(req);
  let body: unknown = raw;
  try {
    body = raw ? JSON.parse(raw) : null;
  } catch {
    /* keep raw text */
  }
  const path = (req.url ?? "/").split("?")[0]!;
  const route = path.endsWith("/messages/count_tokens")
    ? "count_tokens"
    : path.endsWith("/messages")
      ? "anthropic"
      : path.endsWith("/responses")
        ? "responses"
        : path.endsWith("/chat/completions")
          ? "chat"
          : "other";
  seq++;
  const headers = Object.fromEntries(Object.entries(req.headers).map(([k, v]) => [k, REDACT.has(k) ? "[redacted]" : v]));
  writeFileSync(join(outDir, `${String(seq).padStart(3, "0")}-${route}.json`), JSON.stringify({ method: req.method, url: req.url, headers, body }, null, 2));
  console.log(`${seq} ${req.method} ${req.url} -> ${route}`);

  if (req.method !== "POST" && route !== "other") {
    res.writeHead(405).end();
    return;
  }
  switch (route) {
    case "anthropic":
      return anthropic(res, body);
    case "count_tokens":
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ input_tokens: 0 }));
    case "responses":
      return responses(res, body);
    case "chat":
      return chat(res, body);
    default:
      res.writeHead(404, { "content-type": "application/json" });
      return res.end(JSON.stringify({ error: { type: "not_found", message: "capture server: unsupported route" } }));
  }
});

server.listen(Number(values.port), "127.0.0.1", () => {
  console.log(`capturing to ${outDir} on http://127.0.0.1:${values.port}`);
});

/**
 * A minimal stdio MCP server with one tool and server instructions, used by
 * the capture scripts to see how a harness folds MCP into its request.
 */
import { createInterface } from "node:readline";

const rl = createInterface({ input: process.stdin });
const send = (msg: unknown) => process.stdout.write(JSON.stringify(msg) + "\n");

rl.on("line", (line) => {
  let msg: any;
  try {
    msg = JSON.parse(line);
  } catch {
    return;
  }
  if (msg.id === undefined) return;
  switch (msg.method) {
    case "initialize":
      return send({
        jsonrpc: "2.0",
        id: msg.id,
        result: {
          protocolVersion: msg.params?.protocolVersion ?? "2025-06-18",
          capabilities: { tools: {} },
          serverInfo: { name: "demo", version: "0.0.1" },
          instructions: "Use the demo server's lookup tool for questions about the demo catalog.",
        },
      });
    case "tools/list":
      return send({
        jsonrpc: "2.0",
        id: msg.id,
        result: {
          tools: [
            {
              name: "lookup",
              description: "Look up an item in the demo catalog by name.",
              inputSchema: { type: "object", properties: { name: { type: "string" } }, required: ["name"] },
            },
          ],
        },
      });
    default:
      return send({ jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: "method not found" } });
  }
});

import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { DATA_DIR } from "../src/data/load.ts";
import { pageScript } from "./build-prototype-data.ts";

const ROOT = join(DATA_DIR, "..", "prototypes");
const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".woff2": "font/woff2", ".png": "image/png" };

export function filmServer() {
  return createServer(async (req, res) => {
    const send = (status: number, body: string | Buffer, type = "text/plain; charset=utf-8") => {
      res.writeHead(status, { "content-type": type, "cache-control": "no-store" });
      res.end(body);
    };
    try {
      const path = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
      if (path === "/data.js") return send(200, pageScript(), TYPES[".js"]);
      const file = normalize(join(ROOT, path === "/" ? "film.html" : path));
      const type = TYPES[extname(file)];
      if (!file.startsWith(ROOT + sep) || !type) return send(404, "Not found");
      send(200, await readFile(file), type);
    } catch (e) {
      const missing = (e as NodeJS.ErrnoException).code === "ENOENT";
      send(missing ? 404 : 500, missing ? "Not found" : String(e));
    }
  });
}

if (import.meta.main) {
  const port = Number(process.env.PORT ?? 8770);
  filmServer().listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}/film.html`));
}

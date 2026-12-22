// A static server for local work: node tools/serve.mjs [folder] [port]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".md": "text/markdown; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".png": "image/png", ".webp": "image/webp", ".xml": "application/xml" };
export function serve(root, port = 0) {
  root = resolve(root);
  const s = createServer(async (q, r) => {
    let p; try { p = join(root, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname))); } catch { r.writeHead(400).end(); return; }
    if (p !== root && !p.startsWith(root + sep)) { r.writeHead(403).end(); return; }
    for (const f of extname(p) ? [p] : [join(p, "index.html"), `${p}.html`]) try { const b = await readFile(f); r.writeHead(200, { "content-type": TYPES[extname(f)] ?? "application/octet-stream" }).end(b); return; } catch { /* next */ }
    r.writeHead(404, { "content-type": "text/plain" }).end("not found");
  });
  return new Promise((ok) => s.listen(port, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${s.address().port}`, close: () => s.close() })));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log((await serve(process.argv[2] ?? ".", +(process.argv[3] ?? 4880))).url);

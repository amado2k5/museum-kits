#!/usr/bin/env node
// Why does a small edit re-upload the whole site?   compare-builds.mjs <old build> <new build>
// Compares two build folders by content and names the extensions and folders that changed. Reads only.
import { createHash } from "node:crypto";
import { createReadStream, lstatSync, readdirSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { pipeline } from "node:stream/promises";
import { pathToFileURL } from "node:url";

async function list(root) {
  const out = new Map(), todo = [];
  (function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f), s = lstatSync(p); if (s.isDirectory()) walk(p); else if (s.isFile()) todo.push([p, s.size]); } })(root);
  for (const [p, size] of todo) { const h = createHash("sha256"); await pipeline(createReadStream(p), h); out.set(relative(root, p).split(sep).join("/"), { size, hash: h.digest("hex") }); }
  return out;
}
export async function compare(a, b) {
  const [x, y] = [await list(a), await list(b)], r = { files: y.size, same: 0, changed: [], added: [], deleted: [...x.keys()].filter((k) => !y.has(k)), renamed: 0, bytes: 0 };
  const old = new Set([...x.values()].map((v) => v.hash));
  for (const [k, v] of y) { const o = x.get(k); if (o?.hash === v.hash) { r.same++; continue; } r.bytes += v.size; if (o) r.changed.push(k); else { r.added.push(k); if (old.has(v.hash)) r.renamed++; } }
  return r;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [a, b] = process.argv.slice(2); if (!a || !b) { console.error("usage: compare-builds.mjs <old build> <new build>"); process.exit(1); }
  const r = await compare(a, b), up = [...r.changed, ...r.added];
  console.log(`${r.files} files: ${r.same} the same, ${r.changed.length} changed, ${r.added.length} added (${r.renamed} of them old content under a new name), ${r.deleted.length} deleted`);
  console.log(`to upload: ${up.length} files, ${(r.bytes / 1e6).toFixed(1)} MB (${r.files ? Math.round(100 * up.length / r.files) : 0}% of the build)`);
  const tally = (f) => Object.entries(up.reduce((t, k) => { const g = f(k); t[g] = (t[g] ?? 0) + 1; return t; }, {})).sort((p, q) => q[1] - p[1]).slice(0, 8).map(([k, n]) => `  ${String(n).padStart(7)}  ${k}`).join("\n");
  if (up.length) console.log(`by type\n${tally((k) => extname(k) || "(none)")}\nby folder\n${tally((k) => k.includes("/") ? k.split("/")[0] : "(root)")}`);
}

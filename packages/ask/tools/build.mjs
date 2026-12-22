// Turns pages into the files the browser reads: small ones, fetched only when a question needs them.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { hash, reader } from "../src/text.js";
import { readSite } from "./read.mjs";
const PER = 32, CAP = 4000;
/** The files of the index in memory: { "ask.json": "...", "i-<hash>/t/0.json": "..." }. */
export function makeIndex(pages, c = {}) {
  const r = reader(c), all = [], post = new Map(), where = {}; let len = 0;
  for (const p of pages) { const a = all.length; p.passages.forEach((x, k) => all.push({ t: p.title, h: x.heading, u: p.url, a: x.anchor, x: x.text, ...(k ? {} : { o: 1 }) })); where[p.url] = [a, all.length]; }
  const tfs = all.map((x) => { const tf = new Map(), add = (s, w) => { const ts = r.terms(s); for (const t of ts) tf.set(t, (tf.get(t) ?? 0) + w); return ts.length; }; const n = add(x.x, 1); add(x.t, 1.5); add(x.h, 2); len += n; return [tf, n]; }), avg = len / Math.max(1, all.length);
  tfs.forEach(([tf, n], i) => { for (const [t, f] of tf) (post.get(t) ?? post.set(t, []).get(t)).push([i, Math.max(1, Math.round((255 * f) / (f + 1.2 * (0.3 + 0.7 * (n / avg)))))]); });
  const shards = Math.max(1, Math.min(512, Math.ceil(post.size / 150))), t = Array.from({ length: shards }, () => ({})), files = {};
  for (const term of [...post.keys()].sort()) { let l = post.get(term); const df = l.length; if (df > CAP) l = l.sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, CAP).sort((a, b) => a[0] - b[0]); let p = 0; t[hash(term) % shards][term] = [df, l.map(([i]) => { const d = i - p; p = i; return d; }), l.map((x) => x[1])]; }
  t.forEach((x, i) => (files[`t/${i}.json`] = JSON.stringify(x))); for (let i = 0; i < all.length; i += PER) files[`p/${i / PER}.json`] = JSON.stringify(all.slice(i, i + PER)); files["pages.json"] = JSON.stringify(where);
  const h = createHash("sha256"); for (const [f, s] of Object.entries(files)) h.update(f).update(s); const index = `i-${h.digest("hex").slice(0, 10)}`; // a new index gets a new folder: a page open in a browser never mixes two
  return { "ask.json": JSON.stringify({ format: "museum-kits.ask", version: 1, index, name: c.name ?? "", about: c.about ?? "", lang: c.lang ?? "en", pages: pages.length, passages: all.length, shards, per: PER, ...(c.stop ? { stop: c.stop } : {}), ...(c.spellings ? { spellings: c.spellings } : {}), ...(c.same ? { same: c.same } : {}), ...(c.light ? { light: c.light } : {}), ...(c.examples ? { examples: c.examples } : {}), ...(c.labels ? { labels: c.labels } : {}) }), ...Object.fromEntries(Object.entries(files).map(([f, s]) => [`${index}/${f}`, s])) };
}
export function buildIndex(c) {
  if (!existsSync(c.source)) throw new Error(`the folder ${c.source} is not there: build your site first, or change "source" in ask.config.json`);
  const { pages, skipped } = readSite(c); if (!pages.length) throw new Error(`no ${c.kind === "markdown" ? "Markdown" : "HTML"} pages with text in ${c.source}`);
  const files = makeIndex(pages, c), old = existsSync(join(c.out, "ask.json")) ? JSON.parse(readFileSync(join(c.out, "ask.json"), "utf8")).index : null, m = JSON.parse(files["ask.json"]); let bytes = 0;
  for (const [f, s] of Object.entries(files)) { const p = join(c.out, f); mkdirSync(join(p, ".."), { recursive: true }); writeFileSync(p, s); bytes += Buffer.byteLength(s); }
  // the last index stays one build longer, for pages still open in a browser
  for (const d of existsSync(c.out) ? readdirSync(c.out) : []) if (/^i-[0-9a-f]{10}$/.test(d) && d !== m.index && d !== old) rmSync(join(c.out, d), { recursive: true, force: true });
  return { pages: m.pages, passages: m.passages, bytes, files: Object.keys(files).length, skipped };
}
export const memory = (files) => async (f) => { if (!(f in files)) throw new Error(`no file ${f}`); return JSON.parse(files[f]); };

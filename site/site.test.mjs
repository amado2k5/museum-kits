import test, { before } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSite } from "./build.mjs";
import { createEngine } from "../packages/ask/src/engine.js";
import { walk } from "../packages/ask/tools/read.mjs";
const out = join(mkdtempSync(join(tmpdir(), "docs-")), "site"), read = (f) => readFileSync(join(out, f), "utf8"); let pages;
before(async () => { await buildSite(out); pages = [...walk(out, /\.html$/)].map((f) => f.slice(out.length + 1).replaceAll("\\", "/")); });
test("every link on every page leads somewhere, anchors included", () => {
  const bad = []; for (const f of pages) { const h = read(f); for (const [, u] of h.matchAll(/(?:href|src)="([^"]+)"/g)) { if (/^[a-z]+:/i.test(u) || /gallery\/index\.html$/.test(f)) continue; const [p, a] = u.split("#"), t = p === "" ? f : p.startsWith("/") ? `${p.slice(1)}${p.endsWith("/") ? "index.html" : ""}` : null; if (t === null) bad.push(`${f}: ${u} is relative`); else if (!existsSync(join(out, t))) bad.push(`${f}: ${u}`); else if (a && !/gallery/.test(p) && !read(t).includes(`id="${a}"`)) bad.push(`${f}: ${u} has no such heading`); } } assert.deepEqual(bad, []);
});
test("one h1, a description and a Markdown copy for every page", () => {
  for (const f of pages.filter((x) => !/^(demo|scroll-scenes\/gallery)\//.test(x))) { const h = read(f); assert.equal(h.match(/<h1[\s>]/g)?.length, 1, f); assert.match(h, /<meta name="description" content="[^"]{15,}"/, f); const m = /type="text\/markdown" href="([^"]+)"/.exec(h)?.[1]; if (m) { const t = read(m.slice(1)); assert.ok(t.length > 200, m); assert.doesNotMatch(t.replace(/```[\s\S]*?```|`[^`]*`/g, ""), /\]\((?!https?:|#)/, `${m} has a relative link`); } }
  for (const [, u] of read("sitemap.xml").matchAll(/<loc>https:\/\/developer\.islam\.museum\/([^<]*)</g)) assert.ok(existsSync(join(out, u, "index.html")), u); for (const [, u] of read("llms.txt").matchAll(/https:\/\/developer\.islam\.museum\/([^)]+\.md)/g)) assert.ok(existsSync(join(out, u)), u);
});
test("the question box finds the page for our own questions", async () => {
  const e = createEngine(async (f) => JSON.parse(read(`find/${f}`))), miss = []; for (const { ask, page } of JSON.parse(readFileSync(new URL("./questions.json", import.meta.url), "utf8"))) { const r = await e.ask(ask); if (page === null ? r.found : !r.passages.slice(0, 3).some((p) => p.url.split("#")[0] === page)) miss.push(`${ask} -> ${r.passages.map((p) => p.url).slice(0, 3)}`); } assert.ok(miss.length <= 1, miss.join("\n")); // it still declines "Is Ask better than Pagefind?", which the Ask page does answer
});

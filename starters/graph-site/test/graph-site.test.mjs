import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build, check, load } from "../build.mjs";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), copy = () => { const d = mkdtempSync(join(tmpdir(), "graph-")); for (const f of ["records", "site.json", "style.css"]) cpSync(join(ROOT, f), join(d, f), { recursive: true }); return d; };
test("builds pages, links back, data and redirects", () => {
  const d = copy(), r = build(d), read = (f) => readFileSync(join(d, "dist", f), "utf8"); assert.equal(r.records, 4);
  const b = read("place/old-bridge/index.html"); assert.match(b, /<dt>Built by<\/dt><dd><a href="\/person\/ada-mason\/">Ada Mason/); assert.match(b, /<dt>What happened here<\/dt>/); assert.match(b, /<h2>The sixth arch<\/h2>/); assert.match(read("person/ada-mason/index.html"), /<dt>Built<\/dt><dd><a href="\/place\/old-bridge\/">/);
  assert.equal(JSON.parse(read("api/place/old-bridge.json")).linked_from[0].target, "event/first-crossing"); assert.match(read("_redirects"), /\/place\/town-bridge\/\* \/place\/old-bridge\/ 301/); assert.match(read("sitemap.xml"), /example\.com\/place\/old-bridge\//); assert.match(read("llms.txt"), /Ada Mason/);
  for (const [, h] of b.matchAll(/href="(\/[^"]*)"/g)) assert.doesNotThrow(() => read(h.endsWith("/") ? `${h.slice(1)}index.html` : h.slice(1)), h);
});
test("every kind of mistake is found, and nothing is built", () => {
  const d = copy(); writeFileSync(join(d, "records/place/nul.md"), "---\ntitle: X\naliases: place/old-bridge\n- near: place/nowhere\n---\n[[person/none]]"); const bad = check(load(d)).join("\n");
  for (const w of ["reserved name", "no summary", "no source", "is a record", '"near" is not a relation', "place/nowhere, which does not exist", "text links to person/none"]) assert.ok(bad.includes(w), w); assert.throws(() => build(d));
});
test("text in a record cannot become code in the page", () => {
  const d = copy(); writeFileSync(join(d, "records/place/x.md"), "---\ntitle: <script>alert(1)</script>\nsummary: \"><img onerror=1>\n- source: s | javascript:alert(1)\n---\n<b>hi</b> [a](javascript:alert(1)) `</code><script>`"); build(d); const h = readFileSync(join(d, "dist/place/x/index.html"), "utf8");
  assert.doesNotMatch(h, /<script>alert|<img|<b>hi|javascript:|<\/code><script>/);
});

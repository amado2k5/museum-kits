import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createEngine } from "../src/engine.js";
import { normalize, reader, sentences, stem } from "../src/text.js";
import { makeIndex, memory } from "../tools/build.mjs";
import { passages, readHtml, readMarkdown, slug } from "../tools/read.mjs";
const BIN = join(dirname(fileURLToPath(import.meta.url)), "../bin/ask.mjs"), html = (t, b) => `<!doctype html><html lang="en"><head><title>${t} | Boats</title></head><body><nav><a href="/">Boats and prices</a></nav><main><h1>${t}</h1>${b}</main><footer>All about anchors</footer></body></html>`;
export const SITE = { "index.html": html("Boats for hire", "<p>We hire out small boats on the lake.</p>"), "prices/index.html": html("Prices", `<p>Every boat is priced by the hour.</p><h2 id="rowing">What does a rowing boat cost?</h2><p>A rowing boat costs 12 euros an hour. Children under six ride free.</p><h2 id="deposit">Deposit</h2><p>We ask for a deposit of 50 euros. It is returned when the boat comes back.</p>`), "safety/index.html": html("Safety", `<h2 id="jackets">Life jackets</h2><p>Life jackets are required for everyone because the lake is cold. We lend them at no charge.</p><h2 id="wind">Wind</h2><p>We close the jetty when the wind is strong.</p>`), "404.html": html("Lost", "<p>x</p>"), "old.html": '<meta http-equiv="refresh" content="0;url=/">' };
export const make = () => { const d = mkdtempSync(join(tmpdir(), "ask-")); for (const [f, s] of Object.entries(SITE)) { mkdirSync(dirname(join(d, "dist", f)), { recursive: true }); writeFileSync(join(d, "dist", f), s); } return d; };
export const run = (d, ...a) => spawnSync(process.execPath, [BIN, ...a], { cwd: d, encoding: "utf8" });

test("words: accents, endings, names of languages, scripts without spaces", () => {
  const r = reader(); assert.deepEqual(r.terms("How do I install the café's C++ boats?"), ["instal", "cafe", "cplusplu", "boat"].map((x, i) => (i === 2 ? r.terms("c++")[0] : x))); assert.notEqual(r.terms("c#")[0], r.terms("c")[0]); assert.equal(stem("installing"), stem("installed")); assert.equal(normalize("Zürich’s"), "zurich"); assert.deepEqual(reader({ lang: "ja" }).terms("東京都"), ["東京", "京都"]); assert.deepEqual(reader({ spellings: { colour: "color" } }).terms("colour"), reader().terms("color")); assert.equal(sentences("See Fig. 2 for Dr. Lee. Then stop. Go!").length, 3);
});
test("a page is read as its reader sees it", () => {
  const d = readHtml(`<html lang=en><head><title>Install | Tool</title><script>var a="<main>no"</script></head><body><nav>Menu</nav><main><h1>Install &amp; run</h1><p>Use <b>npm</b> now.</p><section id="need"><h2>What do I need? <a href="#x">#</a></h2><ul><li>Node<li>Git</ul><pre>npm i\n  tool</pre></section><div hidden><p>secret</p></div><h2 id=y>End</h2>Last<br>line</main><footer>foot</footer></body>`);
  assert.equal(d.title, "Install & run"); assert.equal(d.lang, "en"); assert.deepEqual(d.parts.map((p) => [p.heading, p.anchor, p.text]), [["", "", "Use npm now."], ["What do I need?", "need", "• Node\n• Git\nnpm i\ntool"], ["End", "y", "Last\nline"]]); assert.equal(readHtml("<dl><div><dt>Born</dt><dd>1851</dd></div><div><dt>Built</dt> <dd><a>Bridge</a></dd></div></dl>").parts[0].text, "Born: 1851\nBuilt: Bridge"); assert.equal(readHtml('<meta name="robots" content="noindex">x'), null); assert.equal(readHtml("<p class='ad big'>buy</p><p>text</p>", ["ad"]).parts[0].text, "text");
});
test("Markdown is read without its marks", () => {
  const d = readMarkdown("---\ntitle: Guide\n---\nRead [this](x.md) and `a_b_c`.\n\n## Set *up* {#go}\n- **one**\n\n```sh\n# not a heading\n```\n## Again\nx\n## Again\ny");
  assert.equal(d.title, "Guide"); assert.deepEqual(d.parts.map((p) => [p.heading, p.anchor]), [["", ""], ["Set up", "go"], ["Again", "again"], ["Again", "again-1"]]); assert.equal(d.parts[0].text, "Read this and `a_b_c`."); assert.match(d.parts[1].text, /• one\n# not a heading/); assert.equal(slug("What's new?"), "whats-new"); assert.equal(readMarkdown("---\ndraft: true\n---\nx"), null);
});
test("long text is cut into passages and nothing is lost", () => { const s = Array.from({ length: 90 }, (_, i) => `Sentence ${i} has five words.`).join(" "), p = passages([{ heading: "h", text: s }]); assert.ok(p.length > 3 && p.every((x) => x.text.split(" ").length < 200)); assert.equal(p.map((x) => x.text).join(" ").replace(/\s+/g, " ").trim(), s); });
test("init, build, try and check on a small site", () => {
  const d = make(); assert.match(run(d, "init").stdout, /written for dist/); assert.equal(run(d, "init").status, 1); const b = run(d, "build"); assert.match(b.stdout, /3 pages, 6 passages/, b.stderr); assert.match(b.stdout, /1 left out .*old\.html/); assert.match(run(d, "build").stdout, /3 pages/, "the ask page is not indexed itself");
  const t = run(d, "try", "How much is a rowing boat?").stdout; assert.match(t, /\[(high|partial)\]/); assert.match(t, /\/prices\/#rowing\nA rowing boat costs 12 euros/); assert.match(run(d, "try", "do you sell submarines").stdout, /\[none\].*Not found: .*submarines/); assert.doesNotMatch(t, /All about anchors/);
  writeFileSync(join(d, "ask.questions.json"), JSON.stringify([{ ask: "Why are life jackets required?", page: "/safety/" }, { ask: "Who is the president of France?", page: null }])); assert.equal(run(d, "check").status, 0, run(d, "check").stdout); writeFileSync(join(d, "ask.questions.json"), JSON.stringify([{ ask: "Why are life jackets required?", page: "/prices/" }])); assert.equal(run(d, "check").status, 1);
  assert.match(readFileSync(join(d, "dist/ask/index.html"), "utf8"), /<ask-site remember>/); assert.equal(readdirSync(join(d, "dist/ask")).filter((f) => f.startsWith("i-")).length, 1);
});
test("the answer is the page's own words, with the sentence that answers", async () => {
  const f = makeIndex([{ url: "/s/", title: "Safety", passages: [{ heading: "Life jackets", anchor: "j", text: "We have many sizes. Life jackets are required because the lake is cold." }] }]), e = createEngine(memory(f)), r = await e.ask("Why are life jackets required?"); assert.equal(r.confidence, "high"); assert.equal(r.passages[0].sentences[r.passages[0].key], "Life jackets are required because the lake is cold."); assert.equal(r.passages[0].url, "/s/#j"); for (const q of ["", "???", "the of and", "x".repeat(5000), "constructor __proto__"]) assert.equal((await e.ask(q)).found, false); assert.equal((await e.read("/s/")).sections.length, 1); assert.equal(await e.read("/none/"), null);
});
test("same site, same files", () => { const p = [{ url: "/a", title: "A", passages: [{ heading: "", anchor: "", text: "One boat." }] }]; assert.deepEqual(makeIndex(p), makeIndex(p)); });
test("agents get the same answers over MCP", async () => {
  const d = make(); run(d, "init"); run(d, "build"); const c = spawn(process.execPath, [BIN, "mcp"], { cwd: d }), got = []; let buf = ""; c.stdout.on("data", (x) => { buf += x; let i; while ((i = buf.indexOf("\n")) >= 0) { got.push(JSON.parse(buf.slice(0, i))); buf = buf.slice(i + 1); } });
  const m = [{ id: 1, method: "initialize", params: { protocolVersion: "1999-01-01" } }, { method: "notifications/initialized" }, { id: 2, method: "tools/list" }, { id: 3, method: "tools/call", params: { name: "ask", arguments: { question: "What deposit do you ask for?" } } }, { id: 4, method: "tools/call", params: { name: "read_page", arguments: { url: "/safety/" } } }, { id: 5, method: "nope" }]; for (const x of m) c.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", ...x })}\n`);
  for (let i = 0; i < 100 && got.length < 5; i++) await new Promise((r) => setTimeout(r, 30)); c.kill(); const by = Object.fromEntries(got.map((x) => [x.id, x])); assert.equal(by[1].result.protocolVersion, "2025-06-18", "never agrees to a version it does not know"); assert.equal(by[2].result.tools.length, 2); assert.match(by[3].result.content[0].text, /\/prices\/#deposit\nWe ask for a deposit of 50 euros/); assert.match(by[4].result.content[0].text, /Life jackets/); assert.equal(by[5].error.code, -32601);
});

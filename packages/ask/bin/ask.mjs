#!/usr/bin/env node
// ask init | build | serve | try "question" | check | mcp
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createEngine } from "../src/engine.js";
import { buildIndex } from "../tools/build.mjs";
import { readHtml, walk } from "../tools/read.mjs";
const HERE = join(dirname(fileURLToPath(import.meta.url)), ".."), [cmd, ...a] = process.argv.slice(2), opt = (n, d) => (a.includes(n) ? a[a.indexOf(n) + 1] : d), CONFIG = opt("--config", "ask.config.json"), fail = (m) => { console.error(m); process.exit(1); };
const config = () => { if (!existsSync(CONFIG)) fail(`no ${CONFIG} here. Start with: ask init`); let c; try { c = JSON.parse(readFileSync(CONFIG, "utf8")); } catch (e) { fail(`${CONFIG}: ${e.message}`); } const dir = dirname(resolve(CONFIG)); c.source = resolve(dir, c.source ?? "dist"); c.out = resolve(dir, c.out ?? join(c.source, "ask")); const inside = relative(c.source, c.out); if (inside && !inside.startsWith("..")) c.exclude = [...(c.exclude ?? []), inside.split(sep).join("/")]; return c; };
const any = (d, end) => { try { return !walk(d, end).next().done; } catch { return false; } };
const engine = (c) => { if (!existsSync(join(c.out, "ask.json"))) fail("no index yet. Run: ask build"); return createEngine(async (f) => JSON.parse(readFileSync(join(c.out, f), "utf8"))); };
const esc = (s) => String(s).replace(/[&<>"]/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[x]);

if (cmd === "init") {
  if (existsSync(CONFIG)) fail(`${CONFIG} is there already`);
  const asked = a.find((x) => !x.startsWith("--")), built = [asked, "dist", "build", "_site", "public", "out", "site"].find((d) => d && any(d, /\.html?$/i)), md = built ? null : [asked, "docs", "content"].find((d) => d && any(d, /\.(md|mdx)$/i));
  if (!built && !md) fail("no built site (dist, build, _site, public, out) and no docs folder with Markdown here. Name the folder: ask init <folder>");
  let name = "", lang = "en"; try { const d = readHtml(readFileSync(join(built, "index.html"), "utf8")); name = d.title; lang = d.lang || lang; } catch {} if (!name) try { name = JSON.parse(readFileSync("package.json", "utf8")).name ?? ""; } catch {}
  writeFileSync(CONFIG, `${JSON.stringify({ name: name || "this site", about: "Ask a question and read what this site says about it.", lang, source: built ?? md, ...(built ? {} : { kind: "markdown", out: "ask" }), url: "", examples: [] }, null, 2)}\n`); console.log(`${CONFIG} written for ${built ?? md}/. Next: ask build && ask serve`);
} else if (cmd === "build") {
  const c = config(); let r; try { r = buildIndex(c); } catch (e) { fail(e.message); }
  for (const f of ["ask-site.js", "engine.js", "text.js"]) copyFileSync(join(HERE, "src", f), join(c.out, f));
  if (c.page !== false) writeFileSync(join(c.out, "index.html"), readFileSync(join(HERE, "page/index.html"), "utf8").replace(/\{\{(\w+)\}\}/g, (_, k) => esc({ lang: c.lang ?? "en", name: c.name ?? "Home", about: c.about ?? "", home: c.url || "/", title: c.title ?? `Ask ${c.name ?? "this site"}` }[k])));
  console.log(`${r.pages} pages, ${r.passages} passages, ${(r.bytes / 1024).toFixed(0)} KB in ${r.files} files: ${relative(process.cwd(), c.out) || "."}`); if (r.skipped.length) console.log(`${r.skipped.length} left out (redirects, noindex or no text): ${r.skipped.slice(0, 4).join(", ")}${r.skipped.length > 4 ? "..." : ""}`);
} else if (cmd === "try") {
  const q = a.filter((x, i) => !x.startsWith("--") && a[i - 1] !== "--config").join(" "); if (!q) fail('usage: ask try "a question"'); const r = await engine(config()).ask(q);
  console.log(r.found ? `[${r.confidence}]` : `[none] The site does not seem to answer that.${r.unknown.length ? ` Not found: ${r.unknown.join(", ")}` : ""}`); for (const p of r.passages) console.log(`\n${p.title}${p.heading ? ` > ${p.heading}` : ""}\n${p.url}\n${p.text.slice(0, 600)}`);
} else if (cmd === "check") {
  // ask.questions.json: [{ "ask": "How do I install it?", "page": "/install/" }, { "ask": "Who won the cup?", "page": null }]
  const c = config(), f = opt("--questions", "ask.questions.json"); if (!existsSync(f)) fail(`no ${f}. Write a few: [{ "ask": "How do I install it?", "page": "/install/" }, { "ask": "Something you do not cover", "page": null }]`);
  const e = engine(c), list = JSON.parse(readFileSync(f, "utf8")); let good = 0; const is = (u, p) => u.split("#")[0].replace(/\/$/, "").endsWith(p.replace(/\/$/, ""));
  for (const { ask, page } of list) { const r = await e.ask(ask), first = r.passages[0]?.url, ok = page === null ? !r.found : r.passages.slice(0, 3).some((p) => is(p.url, page)); good += ok; if (!ok) console.log(`✗ ${ask}\n    wanted ${page ?? "no answer"}, got ${first ?? "no answer"}`); }
  console.log(`${good} of ${list.length} right (the page is among the first three, or no answer was given where none exists)`); process.exit(good >= list.length * +opt("--at-least", "1") ? 0 : 1);
} else if (cmd === "serve") {
  const c = config(), root = relative(c.source, c.out).startsWith("..") ? dirname(c.out) : c.source, port = +opt("--port", 4321), at = `/${relative(root, c.out).split(sep).join("/")}/`, T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2" };
  createServer((q, s) => { let p; try { p = join(root, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname))); } catch { p = ""; } if (p !== root && !p.startsWith(root + sep)) p = ""; if (p && existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html"); if (p && !existsSync(p) && existsSync(`${p}.html`)) p += ".html"; if (!p || !existsSync(p)) { s.writeHead(404); return s.end("Not found"); } s.writeHead(200, { "content-type": T[extname(p)] ?? "application/octet-stream" }); s.end(readFileSync(p)); }).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}${at}`));
} else if (cmd === "mcp") { const c = config(), { stdio } = await import("../tools/mcp.mjs"); stdio(engine(c), c); }
else fail('ask init [folder]     write ask.config.json\nask build             read the site, write the index and the page\nask serve             look at it on this computer\nask try "question"    one question in the terminal\nask check             run your own test questions\nask mcp               the same answers for AI agents');

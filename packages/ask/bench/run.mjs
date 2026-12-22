// Compares the Ask kit with MiniSearch, Pagefind and plain BM25 on pages that are not ours: npm's documentation,
// the Python language reference and git's manual, all read from the copies on this computer. A missing one is skipped.
//   npm i --no-save minisearch pagefind && node packages/ask/bench/run.mjs
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createEngine } from "../src/engine.js";
import { makeIndex, memory } from "../tools/build.mjs";
import { readSite, walk } from "../tools/read.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)), Q = JSON.parse(readFileSync(join(HERE, "questions.json"), "utf8")), VERBOSE = process.argv.includes("--show"), esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
function corpora() {
  const root = mkdtempSync(join(tmpdir(), "ask-bench-")), npm = join(root, "npm"), py = join(root, "python"); for (const d of [npm, py]) mkdirSync(d);
  for (const f of walk(join(execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim(), "npm/docs/output"), /\.html$/)) { const s = readFileSync(f, "utf8"); writeFileSync(join(npm, basename(f)), s.replace(/<section id="table_of_contents">[\s\S]*?<\/section>/, "").replace(/<span class="version">.*?<\/span>/g, "").replace(/<style>[\s\S]*?<\/style>/, "").replace("<html>", '<html lang="en">')); }
  const t = JSON.parse(execFileSync("python3", ["-c", "import json, pydoc_data.topics as t; print(json.dumps(t.topics))"], { encoding: "utf8", maxBuffer: 1 << 28 }));
  for (const [k, s] of Object.entries(t)) { // underlined lines are headings, a blank line ends a paragraph
    const l = s.split("\n"); let b = "", title = k, p = []; const end = () => { if (p.length) b += `<p>${esc(p.join("\n"))}</p>\n`; p = []; };
    for (let i = 0; i < l.length; i++) if (l[i].trim() && /^([*=\-~^])\1{2,}\s*$/.test(l[i + 1] ?? "")) { end(); if (title === k && !b) title = l[i].trim(); else b += `<h2>${esc(l[i].trim())}</h2>\n`; i++; } else if (!l[i].trim()) end(); else p.push(l[i]);
    end(); writeFileSync(join(py, `${k}.html`), `<!doctype html><html lang="en"><head><title>${esc(title)}</title></head><body><main><h1>${esc(title)}</h1>\n${b}</main></body></html>`);
  }
  const git = join(root, "git"), where = spawnSync("man", ["-w", "git-commit"], { encoding: "utf8" }).stdout?.trim(); if (!where) return { npm, python: py }; mkdirSync(git); const m1 = dirname(where);
  for (const d of [m1, m1.replace(/man1$/, "man5"), m1.replace(/man1$/, "man7")]) if (existsSync(d)) for (const f of readdirSync(d)) if (/^git/.test(f) && !/^git-credential-osx|^gitk|^git-gui/.test(f)) { const name = f.replace(/\.\d.*$/, ""), s = execFileSync("sh", ["-c", 'man "$1" | col -bx', "sh", join(d, f)], { encoding: "utf8", env: { ...process.env, MANWIDTH: "100", MANPAGER: "cat" } }); writeFileSync(join(git, `${name}.html`), `<!doctype html><html lang="en"><head><title>${name}</title></head><body><main><h1>${name}</h1>\n${s.split("\n").slice(1, -2).join("\n").split(/\n\s*\n/).map((b) => b.split("\n").reduce((a, l) => (/^[A-Z][A-Z ,&-]+$/.test(l) ? { ...a, h: `<h2>${esc(l)}</h2>` } : { ...a, t: `${a.t}\n${esc(l.trim())}` }), { h: "", t: "" })).map((b) => `${b.h}<p>${b.t}</p>`).join("\n")}</main></body></html>`); }
  return { npm, python: py, git };
}
const page = (u) => u.replace(/^.*\//, "").replace(/\.html.*$/, ""), uniq = (l) => [...new Set(l)];
async function systems(dir) {
  const { pages } = readSite({ source: dir }), docs = pages.map((p) => ({ id: page(p.url), title: p.title, headings: uniq(p.passages.map((x) => x.heading)).join(" "), text: p.passages.map((x) => x.text).join(" ") })), out = {};
  const files = makeIndex(pages, {}), ask = createEngine(memory(files)); out["Ask kit"] = async (q) => { const r = await ask.ask(q); return { pages: uniq((r.ranked ?? []).map(page)), none: !r.found, confidence: r.confidence }; };
  const w = (s) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [], tf = docs.map((d) => { const m = new Map(); for (const t of w(`${d.title} ${d.headings} ${d.text}`)) m.set(t, (m.get(t) ?? 0) + 1); return m; }), len = tf.map((m) => [...m.values()].reduce((a, b) => a + b, 0)), avg = len.reduce((a, b) => a + b, 0) / len.length;
  out["Plain BM25"] = async (q) => { const s = docs.map((d, i) => [d.id, w(q).reduce((a, t) => { const f = tf[i].get(t) ?? 0, n = tf.filter((m) => m.has(t)).length; return a + (Math.log(1 + (docs.length - n + 0.5) / (n + 0.5)) * f * 2.2) / (f + 1.2 * (0.25 + (0.75 * len[i]) / avg)); }, 0)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]); return { pages: s.map((x) => x[0]), none: !s.length }; };
  try { const { default: MiniSearch } = await import("minisearch"), m = new MiniSearch({ fields: ["title", "headings", "text"], searchOptions: { boost: { title: 3, headings: 2 }, prefix: true, fuzzy: 0.2 } }); m.addAll(docs); out.MiniSearch = async (q) => { const r = m.search(q); return { pages: r.map((x) => x.id), none: !r.length }; }; } catch { console.log("(MiniSearch is not installed)"); }
  if (existsSync(join(HERE, "../../../node_modules/pagefind"))) {
    const r = spawnSync("npx", ["pagefind", "--site", dir], { encoding: "utf8" }); if (r.status) throw new Error(r.stderr); const { serve } = await import("../../../tools/serve.mjs"), { chromium } = await import("playwright"), s = await serve(dir), b = await chromium.launch(), p = await b.newPage(); writeFileSync(join(dir, "empty.txt"), ""); await p.goto(new URL(docs[0].id + ".html", s.url).href);
    out.Pagefind = async (q) => { const l = await p.evaluate(async (q) => { const pf = (window.pf ??= await import("/pagefind/pagefind.js")); const r = await pf.search(q); return Promise.all(r.results.slice(0, 5).map(async (x) => (await x.data()).url)); }, q); return { pages: l.map(page), none: !l.length }; }; out.close = async () => { await b.close(); s.close(); };
  } else console.log("(Pagefind is not installed)");
  return { out, docs, size: Object.values(files).reduce((a, s) => a + s.length, 0) };
}
const dirs = corpora(), table = [];
for (const [name, set] of Object.entries(Q)) {
  if (!dirs[name]) { console.log(`(${name} is not on this computer)`); continue; }
  const { out, docs, size } = await systems(dirs[name]), { close, ...sys } = out; console.log(`\n${name}: ${docs.length} pages, ${docs.reduce((a, d) => a + d.text.split(/\s+/).length, 0).toLocaleString("en")} words; Ask index ${(size / 1024).toFixed(0)} KB`);
  for (const [q, re] of set.answerable) if (!docs.some((d) => new RegExp(`(^|-)(${re})`).test(d.id) || new RegExp(`^(${re})`).test(d.id))) console.log(`  the wanted page is not in this copy: ${q}`);
  for (const [n, f] of Object.entries(sys)) {
    let a1 = 0, a3 = 0, a5 = 0, mrr = 0, refused = 0, sure = 0, wrongSure = 0, quiet = 0; const t0 = performance.now();
    for (const [q, re] of set.answerable) { const r = await f(q), k = r.pages.slice(0, 5).findIndex((p) => new RegExp(`^(${re})`).test(p)); if (k === 0) a1++; if (k >= 0 && k < 3) a3++; if (k >= 0) { a5++; mrr += 1 / (k + 1); } if (r.none) refused++; if (r.confidence === "high") { sure++; if (k !== 0) wrongSure++; } if (VERBOSE && n === "Ask kit" && (k !== 0 || r.none)) console.log(`    ${r.confidence.padEnd(7)} ${k < 0 ? "missed" : `at ${k + 1}`.padEnd(6)} ${q}  -> ${r.pages.slice(0, 3).join(", ")}`); }
    const ms = (performance.now() - t0) / set.answerable.length; for (const q of set.unanswerable) { const r = await f(q); if (r.none) quiet++; else if (VERBOSE && n === "Ask kit") console.log(`    answered (${r.confidence}) what it could not: ${q} -> ${r.pages[0]}`); }
    const N = set.answerable.length; table.push({ set: name, tool: n, "first": `${a1}/${N}`, "in 3": `${a3}/${N}`, "in 5": `${a5}/${N}`, MRR: +(mrr / N).toFixed(2), "said nothing, rightly": `${quiet}/${set.unanswerable.length}`, "said nothing, wrongly": `${refused}/${N}`, ...(n === "Ask kit" ? { "sure": sure, "sure and wrong": wrongSure } : {}), ms: +ms.toFixed(1) });
  }
  await close?.();
}
console.table(table);

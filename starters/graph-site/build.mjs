#!/usr/bin/env node
// Checks the records and builds the site: pages, a JSON API, a sitemap and llms.txt. No dependencies.
//   node build.mjs            check and build into dist/
//   node build.mjs --check    check only (for CI)
// The shape comes from https://islam.museum, where the same idea carries a museum. MIT.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const safe = (u) => (/^(https?:|mailto:|\/|#)/i.test(u) ? esc(u) : "#");

/** One file: "key: value" facts and "- relation: target" links between two ---, then the text. */
export function parse(text, id) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text); if (!m) throw new Error(`${id}: no --- block at the top`);
  const r = { id, facts: {}, links: [], sources: [], aliases: [], body: m[2].trim() };
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim()) continue; const l = /^(- )?([a-z][a-z0-9_-]*):\s*(.+)$/.exec(line.trim()); if (!l) throw new Error(`${id}: cannot read "${line}"`); const [, list, k, v] = l;
    if (list && k === "source") { const [title, url] = v.split(/\s+\|\s+/); r.sources.push({ title, ...(url ? { url } : {}) }); } else if (list) r.links.push({ type: k, target: v });
    else if (k === "aliases") r.aliases = v.split(",").map((x) => x.trim()); else if (k === "title" || k === "summary") r[k] = v; else r.facts[k] = v;
  }
  return r;
}
export function load(root) {
  const site = JSON.parse(readFileSync(join(root, "site.json"), "utf8")), records = [], dir = join(root, "records");
  for (const c of readdirSync(dir, { withFileTypes: true })) if (c.isDirectory()) for (const f of readdirSync(join(dir, c.name))) if (f.endsWith(".md") && !f.startsWith("._")) records.push(parse(readFileSync(join(dir, c.name, f), "utf8"), `${c.name}/${f.slice(0, -3)}`));
  return { site, records: records.sort((a, b) => (a.id < b.id ? -1 : 1)) };
}
const LINK = /\[\[([a-z0-9/-]+)(?:\|([^\]]+))?\]\]/g;
/** Everything that is wrong. There is no way to ignore one: fix the record or the rule. */
export function check({ site, records }) {
  const out = [], ids = new Map(records.map((r) => [r.id, r])), names = new Map();
  for (const r of records) {
    const [c, slug] = r.id.split("/"), say = (s) => out.push(`${r.id}: ${s}`);
    if (!site.classes[c]) say(`"${c}" is not a class in site.json`); if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) say("a file name has small letters, digits and hyphens"); if (/^(con|prn|aux|nul|com\d|lpt\d)$/.test(slug)) say("a reserved name on Windows");
    if (!r.title) say("no title"); if (!r.summary) say("no summary"); if (!r.sources.length) say("no source");
    for (const a of r.aliases) { if (ids.has(a)) say(`the alias ${a} is a record`); if (names.has(a)) say(`the alias ${a} also belongs to ${names.get(a)}`); if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(a)) say(`the alias ${a} is not class/name`); names.set(a, r.id); }
    for (const l of r.links) { if (!site.relations[l.type]) say(`"${l.type}" is not a relation in site.json`); if (!ids.has(l.target)) say(`${l.type} points to ${l.target}, which does not exist${names.has(l.target) ? " under that name" : ""}`); if (l.target === r.id) say("points to itself"); }
    for (const [, t] of r.body.matchAll(LINK)) if (!ids.has(t)) say(`the text links to ${t}, which does not exist`);
  }
  return out;
}
function markdown(s, link) {
  const inline = (t) => { const kept = [], keep = (h) => `\u0001${kept.push(h) - 1}\u0001`; return esc(t.replace(/\u0001/g, "").replace(/`([^`]+)`/g, (_, x) => keep(`<code>${esc(x)}</code>`)).replace(LINK, (_, id, x) => keep(link(id, x))).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, x, u) => keep(`<a href="${safe(u)}">${esc(x)}</a>`))).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/\u0001(\d+)\u0001/g, (_, i) => kept[i]); };
  return s.split(/\n\s*\n/).map((b) => { const h = /^(#{2,4}) (.+)$/.exec(b.trim()); if (h) return `<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`; if (/^[-*] /.test(b)) return `<ul>${b.split(/\n(?=[-*] )/).map((x) => `<li>${inline(x.slice(2).trim())}</li>`).join("")}</ul>`; return b.trim() ? `<p>${inline(b.trim())}</p>` : ""; }).join("\n");
}
export function build(root, out = join(root, "dist")) {
  const g = load(root), bad = check(g); if (bad.length) throw new Error(bad.join("\n"));
  const { site, records } = g, ids = new Map(records.map((r) => [r.id, r])), back = new Map(), files = new Map(), base = site.url.replace(/\/$/, "");
  for (const r of records) for (const l of r.links) (back.get(l.target) ?? back.set(l.target, []).get(l.target)).push({ type: l.type, target: r.id });
  const a = (id, text) => `<a href="/${id}/">${esc(text ?? ids.get(id).title)}</a>`;
  const page = (path, title, about, body, data) => files.set(`${path}index.html`, `<!doctype html>\n<html lang="${esc(site.lang)}">\n<head>\n<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${esc(path ? `${title} | ${site.name}` : title)}</title>\n<meta name="description" content="${esc(about)}">\n<link rel="canonical" href="${esc(base)}/${path}"><link rel="stylesheet" href="/style.css">${data ? `\n<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>` : ""}\n</head>\n<body>\n<header><a class="name" href="/">${esc(site.name)}</a><nav aria-label="Main">${Object.entries(site.classes).map(([c, n]) => `<a href="/${c}/">${esc(n)}</a>`).join("")}</nav></header>\n<main>\n${body}\n</main>\n</body>\n</html>\n`);
  const list = (rs) => `<ul class="list">${rs.map((r) => `<li>${a(r.id)}<span>${esc(r.summary)}</span></li>`).join("")}</ul>`;
  page("", site.name, site.about, `<h1>${esc(site.name)}</h1>\n<p class="lede">${esc(site.about)}</p>\n${Object.entries(site.classes).map(([c, n]) => { const rs = records.filter((r) => r.id.startsWith(`${c}/`)); return rs.length ? `<h2><a href="/${c}/">${esc(n)}</a></h2>\n${list(rs.slice(0, 12))}` : ""; }).join("\n")}`);
  for (const [c, n] of Object.entries(site.classes)) page(`${c}/`, n, `${n} of ${site.name}`, `<h1>${esc(n)}</h1>\n${list(records.filter((r) => r.id.startsWith(`${c}/`)))}`);
  const index = [];
  for (const r of records) {
    const rel = {}; for (const l of r.links) (rel[site.relations[l.type].say] ??= []).push(l.target); for (const l of back.get(r.id) ?? []) (rel[site.relations[l.type].inverse] ??= []).push(l.target);
    const word = (k) => esc(k[0].toUpperCase() + k.slice(1).replace(/[-_]/g, " ")), rows = [...Object.entries(r.facts).map(([k, v]) => [word(k), esc(v)]), ...Object.entries(rel).map(([k, v]) => [esc(k), [...new Set(v)].map((t) => a(t)).join(", ")])];
    page(`${r.id}/`, r.title, r.summary, `<article>\n<p class="kind" data-ask-ignore><a href="/${r.id.split("/")[0]}/">${esc(site.classes[r.id.split("/")[0]])}</a></p>\n<h1>${esc(r.title)}</h1>\n<p class="lede">${esc(r.summary)}</p>\n${rows.length ? `<dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>\n` : ""}${markdown(r.body, a)}\n<h2>Sources</h2>\n<ul>${r.sources.map((s) => `<li>${s.url ? `<a href="${safe(s.url)}">${esc(s.title)}</a>` : esc(s.title)}</li>`).join("")}</ul>\n<p class="data" data-ask-ignore><a href="/api/${r.id}.json">This record as data</a></p>\n</article>`, { "@context": "https://schema.org", "@type": "Thing", name: r.title, description: r.summary, url: `${base}/${r.id}/` });
    const { body, ...data } = r; files.set(`api/${r.id}.json`, JSON.stringify({ ...data, url: `${base}/${r.id}/`, linked_from: back.get(r.id) ?? [], text: body }, null, 1)); index.push({ id: r.id, title: r.title, summary: r.summary });
  }
  files.set("api/index.json", JSON.stringify({ count: index.length, records: index }));
  files.set("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...files.keys()].filter((f) => f.endsWith("index.html")).map((f) => `<url><loc>${esc(`${base}/${f.replace(/index\.html$/, "")}`)}</loc></url>`).join("\n")}\n</urlset>\n`);
  files.set("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
  files.set("llms.txt", `# ${site.name}\n\n> ${site.about}\n\nEvery record is a page at /<class>/<name>/ and data at /api/<class>/<name>.json. The list is /api/index.json.\n\n${records.map((r) => `- [${r.title}](${base}/${r.id}/): ${r.summary}`).join("\n")}\n`);
  files.set("_redirects", records.flatMap((r) => r.aliases.map((x) => `/${x}/* /${r.id}/ 301`)).join("\n") + "\n");
  rmSync(out, { recursive: true, force: true }); for (const [f, t] of files) { mkdirSync(dirname(join(out, f)), { recursive: true }); writeFileSync(join(out, f), t); }
  cpSync(join(root, "style.css"), join(out, "style.css")); if (existsSync(join(root, "public"))) cpSync(join(root, "public"), out, { recursive: true });
  return { records: records.length, files: files.size };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = resolve(dirname(process.argv[1]));
  try { if (process.argv.includes("--check")) { const g = load(root), bad = check(g); for (const b of bad) console.log(b); console.log(`${g.records.length} records, ${bad.length} problem(s)`); process.exit(bad.length ? 1 : 0); } const r = build(root); console.log(`${r.records} records, ${r.files} files in dist/`); } catch (e) { console.error(e.message); process.exit(1); }
}

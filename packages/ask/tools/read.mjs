// Reads a site into passages: built HTML pages, or Markdown files. Every passage knows its page, its heading and its address.
import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
const SKIP = new Set(["script", "style", "noscript", "template", "svg", "nav", "form", "button", "select", "iframe", "dialog", "aside"]), VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
const BLOCK = new Set("address article blockquote dd details div dl dt fieldset figcaption figure footer header hr li main ol p pre section summary table tr ul h1 h2 h3 h4 h5 h6 br".split(" "));
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", copy: "©", times: "×", rarr: "→", larr: "←", middot: "·", shy: "" };
export const decode = (s) => s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (m, d, x, n) => (n ? NAMED[n] ?? m : (() => { try { return String.fromCodePoint(d ? +d : parseInt(x, 16)); } catch { return m; } })()));
const attr = (tag, n) => { const m = new RegExp(`\\s${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag); return m ? decode(m[1] ?? m[2] ?? m[3]) : new RegExp(`\\s${n}(?=[\\s>/])`, "i").test(tag) ? "" : null; };

/** The parts of a page: { heading, level, anchor, text }. `ignore` holds class names or ids to leave out. */
export function readHtml(html, ignore = []) {
  if (/<meta[^>]+name\s*=\s*["']?(?:robots|ask)["']?[^>]*noindex/i.test(html) || /<meta[^>]+http-equiv\s*=\s*["']?refresh/i.test(html)) return null;
  const canon = /<link[^>]+rel\s*=\s*["']?canonical["']?[^>]*>/i.exec(html)?.[0], out = { title: "", lang: attr(/<html[^>]*>/i.exec(html)?.[0] ?? "", "lang"), canonical: canon ? attr(canon, "href") : null, parts: [] }, head = decode(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "").replace(/\s+/g, " ").trim(), tokens = html.replace(/<!--[\s\S]*?-->/g, "").match(/<\/?[a-zA-Z][^\s>/]*(?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+|</g) ?? [];
  const main = tokens.some((t) => /^<main[\s>]/i.test(t)) ? "main" : tokens.filter((t) => /^<article[\s>]/i.test(t)).length === 1 ? "article" : "body"; let inside = main === "body" && !/<body[\s>]/i.test(html), depth = 0, raw = false, h = null, cur = { heading: "", level: 0, anchor: "", text: "" }; const stack = [];
  const push = () => { cur.text = cur.text.replace(/[ \t]+/g, " ").replace(/ *\n[\s]*/g, "\n").trim(); if (cur.text) out.parts.push(cur); };
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t[0] !== "<" || t === "<") { if (!inside || depth) continue; const x = decode(t); if (h) h.text += x; else cur.text += raw ? x : x.replace(/\s+/g, " "); continue; }
    const close = t[1] === "/", name = /^<\/?([a-zA-Z][^\s>/]*)/.exec(t)[1].toLowerCase();
    if (!close && (name === "script" || name === "style")) { while (i + 1 < tokens.length && !new RegExp(`^</${name}`, "i").test(tokens[i + 1])) i++; }
    if (close) {
      if (name === main) { inside = false; } const at = stack.map((s) => s.name).lastIndexOf(name); if (at >= 0) { for (const s of stack.splice(at)) if (s.skip) depth--; }
      if (name === "pre") { raw = false; cur.text += "\n"; }
      if (h && name === h.name) { const text = h.text.replace(/\s+/g, " ").replace(/\s*[#¶§]\s*$/, "").trim(), level = +name[1]; if (level === 1 && !out.title) out.title = text; else if (text) { push(); cur = { heading: text, level, anchor: h.id ?? "", text: "" }; } h = null; } else if (BLOCK.has(name) && inside && !depth) cur.text += "\n"; else if (/^t[dh]$/.test(name) && inside && !depth) cur.text += " | ";
      continue;
    }
    if (name === main) inside = true; if (!inside) continue;
    const names = `${attr(t, "class") ?? ""} ${attr(t, "id") ?? ""}`.split(/\s+/), skip = SKIP.has(name) || attr(t, "hidden") !== null || attr(t, "aria-hidden") === "true" || attr(t, "data-ask-ignore") !== null || attr(t, "role") === "navigation" || (main === "body" && ["header", "footer"].includes(name)) || names.some((n) => n && ignore.includes(n));
    if (!VOID.has(name) && !t.endsWith("/>")) { stack.push({ name, skip }); if (skip) depth++; }
    if (depth) continue; if (/^h[1-6]$/.test(name)) h = { name, text: "", id: attr(t, "id") ?? [...stack].reverse().map((s) => s.id).find(Boolean) }; else if (name === "pre") { raw = true; cur.text += "\n"; } else if (name === "li") cur.text += "\n• "; else if (name === "dt") cur.text += "\n"; else if (name === "dd") cur.text = `${cur.text.trimEnd()}: `; else if (BLOCK.has(name)) cur.text += "\n"; else if (name === "img" && attr(t, "alt")) cur.text += ` ${attr(t, "alt")} `;
    if (stack.length && !SKIP.has(name) && attr(t, "id") && /^(section|div|article)$/.test(name)) stack.at(-1).id = attr(t, "id");
  }
  push(); out.title ||= head.replace(/\s+[|·–—-]\s+[^|·–—]*$/, "") || head; return out;
}
export const slug = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-");
export function readMarkdown(md) {
  let title = "", m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(md); if (m) { if (/^(draft|noindex):\s*true/m.test(m[1])) return null; title = /^title:\s*["']?(.+?)["']?\s*$/m.exec(m[1])?.[1] ?? ""; md = md.slice(m[0].length); }
  const out = { title, lang: null, canonical: null, parts: [] }, used = new Map(); let cur = { heading: "", level: 0, anchor: "", text: "" }, fence = null;
  const plain = (s) => decode(s.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1").replace(/<\/?[a-zA-Z][^>]*>/g, " ").replace(/(\*\*|__)(.+?)\1/g, "$2").replace(/(?<![\w*])[*_](?!\s)(.+?)(?<!\s)[*_](?![\w*])/g, "$1")), push = () => { cur.text = cur.text.replace(/\n{2,}/g, "\n").trim(); if (cur.text) out.parts.push(cur); };
  for (const line of md.replace(/<!--[\s\S]*?-->/g, "").split(/\r?\n/)) {
    const f = /^\s*(`{3,}|~{3,})/.exec(line); if (f && (!fence || line.trim().startsWith(fence))) { fence = fence ? null : f[1]; continue; } if (fence) { cur.text += `${line}\n`; continue; }
    const h = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line); if (h) { const text = plain(h[2].replace(/\s*\{#[\w-]+\}$/, "")).trim(), own = /\{#([\w-]+)\}$/.exec(h[2])?.[1], n = used.get(slug(text)) ?? 0; used.set(slug(text), n + 1); if (h[1].length === 1 && !out.title) { out.title = text; continue; } push(); cur = { heading: text, level: h[1].length, anchor: own ?? slug(text) + (n ? `-${n}` : ""), text: "" }; continue; }
    if (/^\s*\|?[\s:|-]{3,}\|?\s*$/.test(line) && line.includes("-")) continue; cur.text += `${plain(line).replace(/^\s*>\s?/, "").replace(/^\s*[-*+]\s+/, "• ").trim()}\n`;
  }
  push(); return out;
}
/** Long parts are cut between paragraphs, at about `size` words, so that an answer is something one can read at a glance. */
export function passages(parts, size = 110) {
  const out = [], n = (s) => s.split(/\s+/).length;
  for (const p of parts) { let cur = ""; for (const b of p.text.split("\n").flatMap((b) => (n(b) > size * 1.8 ? b.match(/.+?(?:[.!?。！？]\s|$)(?:.+?(?:[.!?。！？]\s|$))?(?:.+?(?:[.!?。！？]\s|$))?/gs) ?? [b] : [b]))) { if (cur && n(cur) + n(b) > size * 1.3) { out.push({ ...p, text: cur }); cur = b; } else cur = cur ? `${cur}\n${b}` : b; } if (cur) out.push({ ...p, text: cur }); }
  return out;
}
export function* walk(dir, end) { for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { if (e.name.startsWith(".") || e.name === "node_modules") continue; const p = join(dir, e.name); if (e.isDirectory()) yield* walk(p, end); else if (end.test(e.name)) yield p; } }
/** All pages of a folder: { url, title, passages }. */
export function readSite(c) {
  const md = c.kind === "markdown", out = [], skipped = [], taken = new Map(), base = (c.url ?? "").replace(/\/$/, "");
  for (const f of walk(c.source, md ? /\.(md|mdx|markdown)$/i : /\.html?$/i)) {
    const rel = relative(c.source, f).split(sep).join("/"); if (/^(404|500)\.html$/.test(rel) || (c.exclude ?? []).some((x) => rel === x || rel.startsWith(x.replace(/\/?$/, "/")))) continue;
    const text = readFileSync(f, "utf8"), d = md ? readMarkdown(text) : readHtml(text, c.ignore); if (!d) { skipped.push(rel); continue; }
    const path = rel.replace(/(^|\/)(index|README)\.(html?|mdx?|markdown)$/i, "$1").replace(/\.(mdx?|markdown)$/i, c.links === "file" ? "$&" : "/").replace(/\.html?$/i, (x) => (c.links === "clean" ? "" : x)), url = `${base}/${path.split("/").map(encodeURIComponent).join("/")}`, ps = passages(d.parts, c.words);
    if (!ps.length) { skipped.push(rel); continue; } if (taken.has(url)) continue; taken.set(url, 1); out.push({ url, file: rel, title: d.title || rel, passages: ps });
  }
  return { pages: out, skipped };
}

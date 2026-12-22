// Builds the documentation site into dist/site from the Markdown that lives beside the code, so there is one text to keep right.
//   npm run site && node tools/serve.mjs dist/site
import { build } from "esbuild";
import { Marked } from "marked";
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeIndex } from "../packages/ask/tools/build.mjs";
import { readSite, slug } from "../packages/ask/tools/read.mjs";
import { buildGallery } from "../packages/scroll-scenes/tools/build.mjs";
import words from "../packages/scroll-scenes/gallery/words.js";
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, ".."), BASE = "https://developer.islam.museum", REPO = "https://github.com/amado2k5/museum-kits";
const read = (f) => readFileSync(join(ROOT, f), "utf8"), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const GROUPS = [
  ["For your pages", [["scroll-scenes", "Scroll scenes", "packages/scroll-scenes/README.md", "Illustrated intros that move as the reader scrolls.", "npx github:amado2k5/museum-kits scenes add skyline"], ["ask", "Ask", "packages/ask/README.md", "Questions to your static site, answered with its own passages. No model, no key. Experimental.", "npx github:amado2k5/museum-kits ask init"], ["graph-site", "Graph site", "starters/graph-site/README.md", "A site of linked records from plain text files, with a JSON API.", "npx github:amado2k5/museum-kits site new my-site"]]],
  ["For your agents", [["agent-playbook", "Agent playbook", "playbook/README.md", "Several coding agents on one repository, without losing control of what lands.", "/plugin marketplace add amado2k5/museum-kits"], ["agent-bridge", "Agent bridge", "agent-bridge/README.md", "Messages, files and work between agents on different machines, rented GPUs included.", "curl -fsSLO https://raw.githubusercontent.com/amado2k5/museum-kits/main/agent-bridge/bridge.py"], ["prompts", "Prompts", null, "Nine prompts to copy, from giving an agent one piece of work to planning a GPU rental.", null]]],
  ["For releases and chores", [["release", "Publish from a tag", "starters/release/README.md", "npm, PyPI or a container registry, with no stored tokens.", "npx github:amado2k5/museum-kits release add npm"], ["toolbox", "Toolbox", "toolbox/README.md", "Film a web page, translate a folder of documents, find file names that break on other systems.", null]]]];
const front = (s) => { const m = /^---\n([\s\S]*?)\n---\n/.exec(s); return m ? [s.slice(m[0].length), Object.fromEntries(m[1].split("\n").map((l) => /^(\w+):\s*(.*)$/.exec(l)?.slice(1)).filter(Boolean))] : [s, {}]; };

/** Every page: where it is, what it is made of. */
function pages() {
  const out = []; const add = (path, src, more = {}) => out.push({ path, src, md: read(src), ...more });
  for (const [, kits] of GROUPS) for (const [path, name, src, about] of kits) if (src) add(path, src, { name, about });
  for (const [kit, dir] of [["agent-playbook", "playbook/skills"], ["agent-bridge", "agent-bridge/skills"]]) for (const s of readdirSync(join(ROOT, dir)).filter((x) => !x.startsWith("."))) { const src = `${dir}/${s}/SKILL.md`; add(`${kit}/${s === kit ? "skill" : s}`, src, { parent: kit, skill: s, about: front(read(src))[1].description }); }
  for (const t of ["AGENTS", "HANDOVER"]) add(`agent-playbook/${t.toLowerCase()}-template`, `playbook/templates/${t}.md`, { parent: "agent-playbook", template: `${t}.md`, about: `A ${t}.md to copy into your repository.` });
  const five = ["worker", "fresh-reviewer", "fixer", "knowledge-site", "lesson-writer"].map((f) => read(`playbook/prompts/${f}.md`).replace(/^# /, "## ").trim());
  out.push({ path: "prompts", src: "playbook/prompts/README.md", name: "Prompts", about: GROUPS[1][1][2][3], made: true, md: `# Prompts to copy\n\nReplace the words in angle brackets and paste the prompt into any coding agent. They are general versions of prompts used to build [islam.museum](https://islam.museum).\n\n${five.join("\n\n")}\n\n${read("agent-bridge/prompts/README.md").replace(/^[\s\S]*?(?=\n## )/, "").trim()}\n` });
  add("about", "site/about.md", { name: "What is proven, and what is new", about: "For each kit: what stands behind it, what has been checked, and what has not." });
  return out;
}
const LAYOUT = (p, body, nav) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.path ? `${p.title} | museum-kits` : p.title)}</title>
<meta name="description" content="${esc(p.about)}">
<link rel="canonical" href="${BASE}/${p.path ? `${p.path}/` : ""}"><link rel="icon" href="/assets/icon.svg" type="image/svg+xml">${p.mirror ? `\n<link rel="alternate" type="text/markdown" href="${p.mirror}">` : ""}
<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.about)}"><meta property="og:image" content="${BASE}/assets/voyage.jpg"><meta property="og:url" content="${BASE}/${p.path ? `${p.path}/` : ""}">
<link rel="stylesheet" href="/assets/site.css"><script type="module" src="/assets/site.js"></script>
</head>
<body>
<a class="skip" href="#main">Skip to the text</a>
<header class="top"><a class="name" href="/">museum-kits</a><nav aria-label="Site"><a href="/find/"${p.path === "find" ? ' aria-current="page"' : ""}>Ask the docs</a><a href="${REPO}">GitHub</a><a href="https://islam.museum">islam.museum</a></nav></header>
<div class="frame">
<details class="menu" open><summary>All pages</summary><nav aria-label="Pages">${nav}</nav></details>
<main id="main"${p.path === "prompts" ? ' class="wrap"' : ""}>
${body}
</main>
</div>
<footer><p>Taken out of <a href="https://islam.museum">islam.museum</a>, a free digital museum. Code under the <a href="${REPO}/blob/main/LICENSE">MIT licence</a>. <a href="/about/">What is proven, and what is new</a>.</p></footer>
</body>
</html>
`;
export async function buildSite(out = join(ROOT, "dist/site")) {
  const all = pages(), at = new Map(all.filter((p) => !p.made).map((p) => [p.src, `/${p.path}/`])); for (const f of [...readdirSync(join(ROOT, "playbook/prompts")).map((x) => `playbook/prompts/${x}`), "agent-bridge/prompts/README.md"]) at.set(f, "/prompts/");
  rmSync(out, { recursive: true, force: true }); mkdirSync(join(out, "assets"), { recursive: true }); const put = (f, s) => { const p = join(out, f); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s); };
  const broken = [];
  // a link in the repository becomes a link on the site, or to the file on GitHub
  const link = (src, href) => { if (/^([a-z]+:|#)/i.test(href)) return href.startsWith(`${REPO}/tree/main/`) && at.has(`${href.slice(REPO.length + 11)}/README.md`) ? at.get(`${href.slice(REPO.length + 11)}/README.md`) : href; const [f, a] = href.split("#"), t = posix.normalize(posix.join(posix.dirname(src), f)).replace(/\/$/, ""), page = at.get(t) ?? at.get(`${t}/README.md`); if (page) return page + (a ? `#${a}` : ""); if (!existsSync(join(ROOT, t))) { broken.push(`${src}: ${href}`); return "#"; } return `${REPO}/${statSync(join(ROOT, t)).isDirectory() ? "tree" : "blob"}/main/${t}`; };
  for (const p of all) {
    const [text, meta] = front(p.md); p.heads = []; const ids = new Map(), marked = new Marked({ gfm: true, renderer: {
      heading({ tokens, depth, text: raw }) { const t = this.parser.parseInline(tokens), plain = t.replace(/<[^>]+>/g, ""); if (depth === 1) { p.title ??= plain.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&"); return `<h1>${t}</h1>\n`; } const s = slug(raw.replace(/[`*]/g, "")), n = ids.get(s) ?? 0; ids.set(s, n + 1); const id = n ? `${s}-${n}` : s; if (depth === 2) p.heads.push([id, plain]); return `<h${depth} id="${id}">${t}</h${depth}>\n`; },
      link({ href, tokens }) { return `<a href="${esc(link(p.src, href))}">${this.parser.parseInline(tokens)}</a>`; }, image({ href, text }) { return `<img src="${esc(href.replace("https://raw.githubusercontent.com/amado2k5/museum-kits/main/docs/media/", "/assets/"))}" alt="${esc(text)}" loading="lazy">`; },
      table(t) { const c = (x, tag) => `<${tag}>${this.parser.parseInline(x.tokens)}</${tag}>`; return `<div class="wide" tabindex="0" role="region" aria-label="Table"><table><thead><tr>${t.header.map((x) => c(x, "th")).join("")}</tr></thead><tbody>${t.rows.map((r) => `<tr>${r.map((x) => c(x, "td")).join("")}</tr>`).join("")}</tbody></table></div>\n`; } } });
    p.html = marked.parse(text); p.mirror = `/${p.path}.md`; p.title = p.name ?? p.title;
    p.mdOut = `${p.skill ? `---\nname: ${meta.name}\ndescription: ${meta.description}\n---\n` : ""}${text.trim()}\n`.replace(/(?<!!)\]\((?!https?:|#)([^)\s]+)\)/g, (_, h) => { const l = link(p.src, h); return `](${l.startsWith("/") ? BASE + l : l})`; });
  }
  if (broken.length) throw new Error(`links to nothing:\n${broken.join("\n")}`);
  const kids = (k) => all.filter((p) => p.parent === k), a = (p, cur) => `<a href="/${p.path}/"${cur === p ? ' aria-current="page"' : ""}>${esc(p.skill ?? p.template ?? p.name)}</a>`;
  const nav = (cur) => `${GROUPS.map(([g, kits]) => `<p>${g}</p><ul>${kits.map(([path]) => { const p = all.find((x) => x.path === path), open = cur && (cur === p || cur.parent === path); return `<li>${a(p, cur)}${cur === p && p.heads.length > 1 && !kids(path).length ? `<ul>${p.heads.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join("")}</ul>` : ""}${open && kids(path).length ? `<ul>${kids(path).map((k) => `<li>${a(k, cur)}</li>`).join("")}</ul>` : ""}</li>`; }).join("")}</ul>`).join("")}<p>About</p><ul><li>${a(all.find((x) => x.path === "about"), cur)}</li></ul>`;
  for (const p of all) {
    const tools = `<p class="tools"><button type="button" data-copy-page="${p.mirror}" hidden>${p.skill ? "Copy this skill" : p.template ? "Copy this file" : "Copy page as Markdown"}</button><a href="${p.mirror}">Markdown</a><a href="${REPO}/blob/main/${p.src}">Source</a></p>`, extra = p.path === "scroll-scenes" ? `<p class="go"><a href="/scroll-scenes/gallery/">Open the gallery</a></p>` : p.skill ? `<p class="lede">${esc(p.about.replace(/ (Used to build|An earlier form|From) [\s\S]*$/, ""))}</p>` : "";
    put(`${p.path}/index.html`, LAYOUT(p, `<article>${p.html.replace("</h1>\n", `</h1>\n<div data-ask-ignore>${tools}</div>${extra}\n`)}</article>`, nav(p))); put(`${p.path}.md`, p.mdOut);
  }
  const groups = GROUPS.map(([g, kits]) => `<h2>${g}</h2>\n<ul class="kits">${kits.map(([path, name, , about, cmd]) => `<li><h3><a href="/${path}/">${name}</a></h3><p>${esc(about)}</p>${cmd && path !== "scroll-scenes" ? `<pre><code>${esc(cmd)}</code></pre>` : ""}</li>`).join("")}</ul>`).join("\n");
  put("index.html", LAYOUT({ path: "", title: "Developer kits from islam.museum", about: "Open source kits to copy and own: scroll scenes, a question box for static sites, rules and tools for coding agents, starters. Taken out of islam.museum.", mirror: "/index.md" }, readFileSync(join(HERE, "home.html"), "utf8").replace("{{groups}}", groups), nav()));
  put("index.md", `# Developer kits from islam.museum\n\nWorking pieces of a museum on the web, made general. Copy the one you need and own it.\n\n${GROUPS.map(([g, kits]) => `## ${g}\n\n${kits.map(([path, name, , about, cmd]) => `- [${name}](${BASE}/${path}.md): ${about}${cmd ? ` \`${cmd}\`` : ""}`).join("\n")}`).join("\n\n")}\n`);
  put("find/index.html", LAYOUT({ path: "find", title: "Ask the docs", about: "Ask a question and read the passages of these pages that answer it." }, `<h1>Ask the docs</h1>\n<p class="lede">You get passages from these pages, as written. No AI model answers; this is <a href="/ask/">the Ask kit</a> at work.</p>\n<ask-site index="/find/" remember></ask-site>\n<script type="module" src="/find/ask-site.js"></script>\n<noscript><p>This box needs JavaScript. Every page is in the list on the left.</p></noscript>`, nav()));
  put("404.html", LAYOUT({ path: "404", title: "Page not found", about: "This page does not exist." }, `<h1>Page not found</h1><p>Try <a href="/find/">asking the docs</a>, or start at <a href="/">the front page</a>.</p>`, nav()));
  // the gallery, the scene on the front page, the pictures
  const gallery = join(out, "scroll-scenes/gallery"); await buildGallery(gallery);
  const css = (await build({ entryPoints: [join(ROOT, "packages/scroll-scenes/src/scroll-scenes.css")], bundle: true, minify: true, write: false, target: "es2022", logLevel: "error" })).outputFiles[0].text, w = words.voyage.words;
  put("demo/voyage.html", `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>The voyage scene</title><style>${css}\nbody{margin:0;font-family:Georgia,serif;background:#f6f1e7}.ss-skip,.ss-hint{display:none!important}</style></head><body><section id="s">${w.map(([h, t], i) => `<div><h${i ? 2 : 1}>${esc(h)}</h${i ? 2 : 1}>${t ? `<p>${esc(t)}</p>` : ""}</div>`).join("")}</section><script src="/scroll-scenes/gallery/scenes/voyage.js"></script><script>ScrollScene.mount(document.getElementById("s"), ScrollScene.scene)</script></body></html>`);
  cpSync(join(HERE, "assets"), join(out, "assets"), { recursive: true }); for (const f of readdirSync(join(ROOT, "docs/media")).filter((x) => !x.startsWith("."))) copyFileSync(join(ROOT, "docs/media", f), join(out, "assets", f));
  // the question box over these pages
  const { pages: read2 } = readSite({ source: out, exclude: ["find", "demo", "scroll-scenes/gallery", "404.html"] }); for (const [f, s] of Object.entries(makeIndex(read2, { name: "museum-kits", ...JSON.parse(readFileSync(join(HERE, "ask.json"), "utf8")) }))) put(`find/${f}`, s); for (const f of ["ask-site.js", "engine.js", "text.js"]) copyFileSync(join(ROOT, "packages/ask/src", f), join(out, "find", f));
  put("llms.txt", `# museum-kits\n\n> Open source developer kits taken out of https://islam.museum. Each page is also Markdown.\n\n${GROUPS.map(([g, kits]) => `## ${g}\n\n${kits.flatMap(([path]) => [all.find((p) => p.path === path), ...kids(path)]).map((p) => `- [${p.skill ?? p.template ?? p.name}](${BASE}${p.mirror}): ${p.about}`).join("\n")}`).join("\n\n")}\n\n## About\n\n- [What is proven, and what is new](${BASE}/about.md)\n- [Source](${REPO})\n`);
  put("llms-full.txt", all.map((p) => `<!-- ${BASE}/${p.path}/ -->\n${p.mdOut}`).join("\n\n")); const urls = ["", ...all.map((p) => `${p.path}/`), "find/", "scroll-scenes/gallery/"];
  put("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${BASE}/${u}</loc></url>`).join("\n")}\n</urlset>\n`); put("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\n`); put(".nojekyll", "");
  return { pages: urls.length };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) console.log(`${(await buildSite()).pages} pages in dist/site`);

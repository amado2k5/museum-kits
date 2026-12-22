import data from "./data.js";
const $ = (id) => document.getElementById(id), scripts = new Map();
let cur, colors, words, hue = 0, timer = 0, turn = 0;

/** Turn a colour round the wheel, keeping how light it looks. */
function shift(hex, deg) {
  if (!deg) return hex;
  const n = parseInt(hex.slice(1), 16), a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  const m = [[.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928], [.213 - c * .213 + s * .143, .715 + c * .285 + s * .14, .072 - c * .072 - s * .283], [.213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072]];
  return "#" + m.map((q) => Math.max(0, Math.min(255, Math.round(q[0] * r + q[1] * g + q[2] * b))).toString(16).padStart(2, "0")).join("");
}
const each = (v, fn) => typeof v === "string" ? fn(v) : Array.isArray(v) ? v.map((x) => typeof x === "number" ? x : each(x, fn)) : v;
/** Only the colours that differ from the scene's own. */
function changed() { const o = {}; for (const [k, v] of Object.entries(colors)) { const w = each(v, (h) => shift(h, hue)); if (JSON.stringify(w) !== JSON.stringify(cur.colors[k])) o[k] = w; } return o; }
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const captions = () => words.map(([h, p], i) => `  <div>\n    <h${i ? 2 : 1}>${esc(h)}</h${i ? 2 : 1}>${p ? `\n    <p>${esc(p)}</p>` : ""}\n  </div>`).join("\n");
function options(o = {}) { const c = changed(), all = { ...(Object.keys(c).length ? { colors: c } : {}), ...o }; return Object.keys(all).length ? `, ${JSON.stringify(all)}` : ""; }

/** The page to download. The preview plays this same page. */
function page(js, o) {
  return `<!doctype html>
<html lang="en"${$("rtl").checked ? ' dir="rtl"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(words[0][0])}</title>
<style>
body { margin: 0; background: #f7f3ea; color: #1b262b; font-family: Georgia, serif; }
main { max-width: 40rem; margin: auto; padding: 4rem 1.25rem 8rem; font-size: 1.15rem; line-height: 1.6; }
</style>
<!-- Scroll scenes, MIT, https://github.com/amado2k5/museum-kits (from https://islam.museum) -->
<style>${data.css.trim()}</style>
</head>
<body>
<section id="intro">
${captions()}
</section>
<main>
  <p>Your page goes here.</p>
</main>
<script>${js.trim()}</script>
<script>ScrollScene.mount(document.getElementById("intro"), ScrollScene.scene${options(o)});</script>
</body>
</html>
`;
}
const code = () => `<!-- First, in your project: npx github:amado2k5/museum-kits scenes add ${cur.id} --to scroll-scenes -->
<link rel="stylesheet" href="./scroll-scenes/scroll-scenes.css">
<section id="intro">
${captions()}
</section>

<script type="module">
  import { mount } from "./scroll-scenes/scroll-scenes.js";
  import scene from "./scroll-scenes/scenes/${cur.id}.js";
  mount(document.getElementById("intro"), scene${options()});
</script>
`;
const script = async (id) => { if (!scripts.has(id)) { const r = await fetch(`scenes/${id}.js`); if (!r.ok) throw new Error(`scenes/${id}.js: ${r.status}`); scripts.set(id, await r.text()); } return scripts.get(id); };
const file = async (o) => page(await script(cur.id), o);
async function play(keep) {
  const mine = ++turn, f = $("frame"), y = keep ? f.contentWindow?.scrollY ?? 0 : 0, html = await file($("still").checked ? { motion: "still" } : undefined);
  if (mine !== turn) return;
  f.onload = () => { if (y) f.contentWindow.scrollTo(0, y); f.dataset.scene = cur.id; }; f.srcdoc = html;
}
const later = () => { clearTimeout(timer); timer = setTimeout(() => play(true), 180); };
const say = (t) => { $("said").textContent = t; };

function choose(id, push) {
  cur = data.scenes.find((s) => s.id === id) ?? data.scenes[0]; colors = structuredClone(cur.colors); words = structuredClone(cur.words); hue = 0; $("hue").value = 0; say("");
  for (const b of $("picker").querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.id === cur.id));
  $("name").textContent = cur.name; $("about").textContent = cur.about; $("size").textContent = `${(cur.bytes / 1024).toFixed(0)} KB compressed, with the engine and the styles`;
  $("words").replaceChildren(...words.flatMap((w, i) => w.map((t, j) => { const x = document.createElement("input"); x.value = t; x.ariaLabel = `Caption ${i + 1}, ${j ? "text" : "title"}`; x.oninput = () => { w[j] = x.value; later(); }; return x; })));
  $("colors").replaceChildren(...Object.entries(colors).map(([k, v]) => {
    const row = document.createElement("div"), b = document.createElement("b"); b.textContent = k; row.append(b); let n = 0;
    const put = (hex, set) => { const x = document.createElement("input"); x.type = "color"; x.value = hex; x.ariaLabel = `${k} ${++n}`; x.oninput = () => { set(x.value); later(); }; row.append(x); };
    (function walk(q) { q.forEach((x, i) => typeof x === "string" ? put(x, (c) => { q[i] = c; }) : Array.isArray(x) && walk(x)); })(Array.isArray(v) ? v : [v]);
    if (!Array.isArray(v)) row.lastChild.oninput = (e) => { colors[k] = e.target.value; later(); };
    return row;
  }));
  if (push) history.replaceState(null, "", `#${cur.id}`);
  return play();
}
$("picker").append(...data.scenes.map((s) => { const li = document.createElement("li"), b = document.createElement("button"), i = document.createElement("img"), t = document.createElement("span"); b.type = "button"; b.dataset.id = s.id; i.src = `thumbs/${s.id}.jpg`; i.alt = ""; i.width = 480; i.height = 270; t.textContent = s.name; b.append(i, t); b.onclick = () => choose(s.id, true); li.append(b); return li; }));
$("replay").onclick = () => $("frame").contentWindow.scrollTo({ top: 0, behavior: "instant" });
for (const b of document.querySelectorAll("[data-size]")) if (b.tagName === "BUTTON") b.onclick = () => { $("screen").dataset.size = b.dataset.size; for (const x of document.querySelectorAll("button[data-size]")) x.setAttribute("aria-pressed", String(x === b)); };
$("rtl").onchange = $("still").onchange = () => play();
$("hue").oninput = () => { hue = +$("hue").value; later(); };
$("full").onclick = async () => { const u = URL.createObjectURL(new Blob([await file()], { type: "text/html" })); open(u, "_blank", "noopener"); setTimeout(() => URL.revokeObjectURL(u), 60000); };
$("download").onclick = async () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([await file()], { type: "text/html" })); a.download = `${cur.id}.html`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); say(`${a.download} downloaded. Open it in a browser, then edit the words in place.`); };
$("copy").onclick = async () => { try { await navigator.clipboard.writeText(code()); say("Copied."); } catch { say("The browser did not allow copying. Use Download HTML."); } };
addEventListener("hashchange", () => choose(location.hash.slice(1)));
choose(location.hash.slice(1));

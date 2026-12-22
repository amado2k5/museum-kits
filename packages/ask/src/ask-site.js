// <ask-site></ask-site>: the question box and its answers. Put it on any page of the site the index was built from.
//   <script type="module" src="/ask/ask-site.js"></script>
//   <ask-site></ask-site>              attributes: index="/ask/" (where ask.json is), remember (keeps ?q= in the address)
// Colours and type come from the page; set --ask-accent, --ask-mark and --ask-line to change the rest.
import { createEngine } from "./engine.js";
const WORDS = { label: "Ask a question", button: "Ask", busy: "Looking...", found: "From this site, as written:", partial: "This may not answer it fully. The closest passages:", none: "This site does not seem to answer that.", unknown: "Not found on this site: {words}", more: "More on this", nearest: "The closest pages:", failed: "The answers could not be loaded. Try again.", try: "Try:" };
const CSS = `:host{display:block;--a:var(--ask-accent,light-dark(#0f5f73,#86cbd8));--m:var(--ask-mark,light-dark(#fbe7a8,#5c4a12));--l:var(--ask-line,color-mix(in srgb,currentColor 22%,transparent))}*{box-sizing:border-box}form{display:grid;grid-template-columns:1fr auto;gap:.4rem .6rem}label{grid-column:1/-1;font-weight:600}input,button{font:inherit;padding:.6em .8em;border-radius:.4em;min-width:0}input{border:1px solid var(--l);background:transparent;color:inherit}form button{border:1px solid var(--a);background:var(--a);color:light-dark(#fff,#10191c);font-weight:600;cursor:pointer}:focus-visible{outline:3px solid var(--a);outline-offset:2px}a{color:var(--a);text-underline-offset:.15em}.try{display:flex;flex-wrap:wrap;gap:.2rem 1rem;margin:.7rem 0 0;padding:0;list-style:none}.try button{border:0;background:none;color:var(--a);padding:.2em 0;text-decoration:underline;text-underline-offset:.15em;cursor:pointer;text-align:start}[role=status]{margin:1.2rem 0 .4rem;min-height:1.5em}article{padding-block:.9rem;border-block-start:1px solid var(--l);overflow-wrap:anywhere}h2,h3{font-size:1.05em;margin:0 0 .3rem}h2{font-size:1em;margin-block:1.4rem .5rem}p{margin:.3rem 0;white-space:pre-line}mark{background:var(--m);color:inherit;padding-block:.1em}.first p{font-size:1.08em}`;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const safe = (u) => { try { return /^https?:$/.test(new URL(u, location.href).protocol) ? u : "#"; } catch { return "#"; } };

class AskSite extends (globalThis.HTMLElement ?? class {}) {          // a server that renders pages can import this too
  async connectedCallback() {
    if (this.shadowRoot) return;
    const base = new URL(this.getAttribute("index") ?? "./", this.hasAttribute("index") ? location.href : import.meta.url), root = this.attachShadow({ mode: "open" });
    this.engine = createEngine(async (f) => { const r = await fetch(new URL(f, base)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); });
    this.w = WORDS; const label = el("label", { htmlFor: "q", textContent: WORDS.label }), input = (this.input = el("input", { id: "q", name: "q", type: "search", autocomplete: "off", maxLength: 300, required: true })), button = el("button", { textContent: WORDS.button }), examples = el("ul", { className: "try", hidden: true });
    this.status = el("div"); this.status.setAttribute("role", "status"); this.out = el("div"); const form = el("form", {}, label, input, button);
    form.addEventListener("submit", (e) => { e.preventDefault(); this.ask(input.value); });
    root.append(el("style", { textContent: CSS }), form, examples, this.status, this.out);
    const start = this.hasAttribute("remember") ? new URL(location.href).searchParams.get("q") : null;
    try {
      const m = await this.engine.open(); this.w = { ...WORDS, ...m.labels }; label.textContent = this.w.label; button.textContent = this.w.button; if (m.lang) this.out.lang = m.lang;
      for (const q of m.examples ?? []) examples.append(el("li", {}, el("button", { type: "button", textContent: q, onclick: () => { input.value = q; this.ask(q); } }))); examples.hidden = !m.examples?.length;
    } catch { this.status.textContent = this.w.failed; }
    if (start) { input.value = start; this.ask(start); }
  }
  async ask(q) {
    q = q.trim(); if (!q) return; const turn = (this.turn = (this.turn ?? 0) + 1), w = this.w; this.status.textContent = w.busy; this.out.replaceChildren();
    if (this.hasAttribute("remember")) { const u = new URL(location.href); u.searchParams.set("q", q); history.replaceState(null, "", u); }
    let r; try { r = await this.engine.ask(q); } catch { if (turn === this.turn) this.status.textContent = w.failed; return; }
    if (turn !== this.turn) return;                                    // a newer question was asked meanwhile
    this.status.textContent = r.found ? (r.confidence === "high" ? w.found : w.partial) : [w.none, r.unknown.length ? w.unknown.replace("{words}", r.unknown.join(", ")) : ""].join(" ").trim();
    r.passages.forEach((p, i) => {
      if (i === 1) this.out.append(el("h2", { textContent: w.more }));
      const text = el("p"), link = el("a", { href: safe(p.url), textContent: p.heading && p.heading !== p.title ? `${p.title}: ${p.heading}` : p.title });
      if (i) text.textContent = p.sentences[Math.max(0, p.key)].slice(0, 320); else if (p.key < 0) text.textContent = p.text;
      else { const s = p.sentences[p.key], at = p.text.indexOf(s); at < 0 ? (text.textContent = p.text) : text.append(p.text.slice(0, at), el("mark", { textContent: s }), p.text.slice(at + s.length)); }
      this.out.append(el("article", { className: i ? "" : "first" }, el("h3", {}, link), text));
    });
    if (r.nearest.length) this.out.append(el("h2", { textContent: w.nearest }), el("ul", {}, ...r.nearest.map((p) => el("li", {}, el("a", { href: safe(p.url), textContent: p.title })))));
    this.dispatchEvent(new CustomEvent("ask-answer", { detail: r, bubbles: true }));
  }
}
if (globalThis.customElements && !customElements.get("ask-site")) customElements.define("ask-site", AskSite);

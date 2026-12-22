// Scroll scenes: an illustrated scene that follows the reader's own scrolling. From https://islam.museum. MIT.
// The page keeps its native scroll: nothing here moves it, except the skip link and a link focused in a hidden caption.
import { seg, clamp, f } from "./kit.js";
export * as kit from "./kit.js";

const HEX = /^#[0-9a-f]{6}$/i;
let count = 0;

/** Colours go into markup and into the mixer, so only plain #rrggbb values are let through. */
function checkColors(v, at) {
  if (typeof v === "string") { if (!HEX.test(v)) throw new TypeError(`scroll-scenes: ${at} must be a #rrggbb colour, not "${v}"`); }
  else if (Array.isArray(v)) v.forEach((x, i) => { if (typeof x !== "number") checkColors(x, `${at}[${i}]`); });
  else throw new TypeError(`scroll-scenes: ${at} must be a #rrggbb colour`);
}
/** The colour behind an element, as #rrggbb: the scene fades into it at the end. */
function ground(el) {
  for (let n = el; n; n = n.parentElement) {
    const m = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(getComputedStyle(n).backgroundColor);
    if (m && m[4] !== "0") return "#" + [m[1], m[2], m[3]].map((x) => (+x).toString(16).padStart(2, "0")).join("");
  }
  return "#ffffff";
}
const luma = (h) => parseInt(h.slice(1, 3), 16) * 0.299 + parseInt(h.slice(3, 5), 16) * 0.587 + parseInt(h.slice(5, 7), 16) * 0.114;

/** When each caption shows. The scene's own times when the numbers match, else an even spread. */
export function schedule(n, slots) {
  if (n === slots.length) return slots;
  if (n === 1) return [{ ...slots[0], from: 0, to: 1 }];
  return Array.from({ length: n }, (_, i) => {
    const last = i === n - 1, w = 0.9 / (n - 1);
    return last ? { from: 0.93, to: 1, at: "mid" } : { from: i ? i * w + 0.02 : 0, to: (i + 1) * w - 0.03, at: "top", small: i > 0, shade: true };
  });
}

export function mount(el, scene, options = {}) {
  if (!el || el.nodeType !== 1) throw new TypeError("scroll-scenes: mount(element, scene): the element was not found");
  if (!scene || typeof scene.build !== "function") throw new TypeError("scroll-scenes: mount(element, scene): the scene has no build()");
  if (el.hasAttribute("data-ss")) throw new Error("scroll-scenes: this element already holds a scene");
  const o = { skip: "Skip", hint: "Scroll", motion: "auto", ...options };
  const colors = { ...scene.colors };
  for (const [k, v] of Object.entries(o.colors ?? {})) { if (!(k in colors)) throw new TypeError(`scroll-scenes: "${scene.id}" has no colour called ${k}; it has ${Object.keys(colors).join(", ")}`); checkColors(v, `colors.${k}`); colors[k] = v; }

  const d = el.ownerDocument, w = d.defaultView, mk = (tag, cls) => { const x = d.createElement(tag); x.className = cls; return x; };
  const captions = [...el.children], quiet = w.matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
  const stage = mk("div", "ss-stage"), art = mk("div", "ss-art"), veil = mk("div", "ss-veil"), capsEl = mk("div", "ss-captions"), foot = mk("div", "ss-foot"), counter = mk("span", "ss-count"), hint = mk("span", "ss-hint"), skip = mk("button", "ss-skip"), bar = mk("i", "ss-bar"), end = mk("span", "ss-end");
  for (const x of [art, veil, counter, hint, bar]) x.setAttribute("aria-hidden", "true");
  hint.textContent = o.hint; skip.type = "button"; skip.textContent = o.skip; end.tabIndex = -1;
  foot.append(counter, hint, skip); stage.append(art, veil, foot, bar);

  let scn = null, cur = -1, raf = 0, last = 0, near = false, still = false, bgNow, veilNow, toneNow, countNow, capNow = [];
  const S = {
    uid: `ss${++count}`, id: scene.id, colors, el: art, stage, W: 1000, H: 1000, u: 1, vw: 0, vh: 0,
    num: (n) => { try { return new Intl.NumberFormat(S.lang || undefined, { useGrouping: false }).format(n); } catch { return String(n); } },
    bg(c) { if (c !== bgNow) art.style.background = bgNow = c; },
    veil(v, c) { v = clamp(v, 0, 1); if (c) veil.style.background = c; if (v !== veilNow) veil.style.opacity = veilNow = v; },
    tone(t) { if (t !== toneNow) stage.dataset.tone = toneNow = t; },
    count(s) { if (s !== countNow) counter.textContent = countNow = s; },
    /** A box holding one drawing in stage units: 1000 units are the height of the window. Move it with t(x, y, scale, opacity, turn). */
    layer({ w: wu = S.W, h: hu = S.H, html = "", flat = false } = {}) {
      const box = mk("div", flat ? "ss-layer" : "ss-layer ss-move"), L = { el: box, w: wu, h: hu };
      box.style.width = `${(wu * S.u).toFixed(1)}px`; box.style.height = `${(hu * S.u).toFixed(1)}px`;
      box.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(wu)} ${f(hu)}" preserveAspectRatio="none" focusable="false">${html}</svg>`;
      art.append(box);
      let tr = "", op = -1;
      L.t = (x, y, s = 1, a = 1, turn = 0) => {
        a = a < 0.004 ? 0 : a > 0.997 ? 1 : a;
        if (a !== op) { if (!a !== !op || op < 0) box.style.visibility = a ? "visible" : "hidden"; box.style.opacity = op = a; }
        if (!a) return L;
        const t = `translate(${(x * S.u).toFixed(2)}px,${(y * S.u).toFixed(2)}px)${s !== 1 ? ` scale(${s.toFixed(4)})` : ""}${turn ? ` rotate(${turn.toFixed(2)}deg)` : ""}`;
        if (t !== tr) box.style.transform = tr = t;
        return L;
      };
      L.zoom = (s, cx, cy, ox, oy, a) => L.t(ox - cx * s, oy - cy * s, s, a);
      L.q = (sel) => box.querySelector(sel); L.qa = (sel) => [...box.querySelectorAll(sel)];
      return L;
    },
  };
  const slots = schedule(captions.length, scene.captions);
  captions.forEach((c, i) => { c.classList.add("ss-caption"); c.dataset.at = slots[i].at; if (slots[i].small) c.dataset.small = ""; if (slots[i].shade) c.dataset.shade = slots[i].shade === "strong" ? "strong" : ""; });

  function draw(p) {
    scn.update(p);
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    if (still) return;
    captions.forEach((c, i) => {
      const { from, to } = slots[i], a = from <= 0 ? 1 : seg(p, from, from + 0.028), b = to >= 1 ? 0 : seg(p, to - 0.028, to), v = Math.round(a * (1 - b) * 100) / 100;
      if (v === capNow[i]) return;
      capNow[i] = v; c.style.opacity = v; c.style.transform = `translateY(${((1 - a - b) * 22).toFixed(1)}px)`; c.style.pointerEvents = v > 0.5 ? "" : "none";
    });
  }
  const progress = () => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - stage.offsetHeight), 0, 1); };
  function tick(t) {
    raf = 0;
    const goal = progress(), dt = Math.min(64, t - last || 16); last = t;
    cur += (goal - cur) * (1 - Math.exp(-dt / 90)); if (Math.abs(goal - cur) < 0.0004) cur = goal;
    draw(cur); if (cur !== goal && near) raf = w.requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && near && !still && scn) { last = w.performance.now(); raf = w.requestAnimationFrame(tick); } };
  function layout() {
    still = o.motion === "still" || quiet.matches;
    el.toggleAttribute("data-still", still); el.style.setProperty("--ss-pages", String(o.pages ?? scene.pages));
    // Moving: every caption lies over the picture. Still: the first one does, and the others follow it as ordinary text.
    if (still) { capsEl.replaceChildren(...captions.slice(0, 1)); el.replaceChildren(stage, ...captions.slice(1), end); captions.forEach((c) => { c.style.opacity = c.style.transform = c.style.pointerEvents = ""; }); capNow = []; }
    else { capsEl.replaceChildren(...captions); el.replaceChildren(stage, end); }
    veil.after(capsEl);
    const vw = stage.clientWidth, vh = stage.clientHeight; if (!vw || !vh) return;
    S.vw = vw; S.vh = vh; S.u = vh / 1000; S.W = vw / S.u; S.portrait = vw < vh * 0.82;
    S.rtl = getComputedStyle(el).direction === "rtl"; stage.dataset.dir = S.rtl ? "rtl" : "ltr"; S.lang = el.closest("[lang]")?.lang || "";
    S.pageBg = o.background ?? ground(el.parentElement); checkColors(S.pageBg, "background"); S.pageDark = luma(S.pageBg) < 128;
    veil.style.background = S.pageBg; stage.style.setProperty("--ss-page", S.pageBg);
    art.textContent = ""; art.style.transform = ""; bgNow = veilNow = toneNow = countNow = undefined;
    scn = scene.build(S); cur = still ? (o.still ?? scene.still) : progress(); draw(cur);
  }
  function leave() { w.scrollTo({ top: w.scrollY + el.getBoundingClientRect().bottom, behavior: "instant" }); end.focus({ preventScroll: true }); }
  function onKey(e) { if (e.key === "Escape" && !e.defaultPrevented && near && !still && (e.target === d.body || stage.contains(e.target)) && progress() < 1) leave(); }
  function onFocus(e) { const i = captions.findIndex((c) => c.contains(e.target)); if (i < 0 || still || capNow[i] > 0.5) return; const { from, to } = slots[i], r = el.getBoundingClientRect(); w.scrollTo({ top: w.scrollY + r.top + (r.height - stage.offsetHeight) * (from + to) / 2, behavior: "instant" }); }

  const seen = new w.IntersectionObserver(([x]) => { near = x.isIntersecting; el.toggleAttribute("data-near", near); wake(); }, { rootMargin: "10%" });
  let sized = 0, was = "";
  const size = new w.ResizeObserver(() => { const now = `${stage.clientWidth}x${stage.clientHeight}`; if (now === was) return; w.clearTimeout(sized); sized = w.setTimeout(() => { was = now; layout(); }, was ? 120 : 0); });
  el.dataset.ss = scene.id; layout(); was = `${stage.clientWidth}x${stage.clientHeight}`;
  seen.observe(el); size.observe(stage);
  w.addEventListener("scroll", wake, { passive: true }); quiet.addEventListener("change", layout); d.addEventListener("keydown", onKey); el.addEventListener("focusin", onFocus); skip.addEventListener("click", leave);
  if (w.getComputedStyle(stage).position === "static") w.console.warn("scroll-scenes: the stylesheet scroll-scenes.css is not loaded");

  return {
    get progress() { return Math.max(0, cur); },
    /** Build again, after a change of theme, direction or language. */
    refresh: layout,
    /** Take the scene away and leave the captions as they were written. */
    destroy() {
      seen.disconnect(); size.disconnect(); w.clearTimeout(sized); if (raf) w.cancelAnimationFrame(raf); near = false;
      w.removeEventListener("scroll", wake); quiet.removeEventListener("change", layout); d.removeEventListener("keydown", onKey); el.removeEventListener("focusin", onFocus);
      captions.forEach((c) => { c.classList.remove("ss-caption"); if (!c.classList.length) c.removeAttribute("class"); for (const k of ["at", "small", "shade"]) delete c.dataset[k]; for (const k of ["opacity", "transform", "pointer-events"]) c.style.removeProperty(k); if (!c.getAttribute("style")) c.removeAttribute("style"); });
      el.replaceChildren(...captions); for (const a of ["data-ss", "data-still", "data-near"]) el.removeAttribute(a); el.style.removeProperty("--ss-pages"); if (!el.getAttribute("style")) el.removeAttribute("style");
    },
  };
}

// The engine in real browsers. BROWSERS=chromium,firefox,webkit chooses; the default is all three.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as pw from "playwright";
import { serve } from "../../../tools/serve.mjs";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), SCENES = readdirSync(join(ROOT, "src/scenes")).map((f) => f.slice(0, -3));
let site; before(async () => { site = await serve(ROOT); }); after(() => site.close());

for (const name of (process.env.BROWSERS ?? "chromium,firefox,webkit").split(",")) test(name, { concurrency: 4 }, async (t) => {
  const browser = await pw[name].launch();
  async function open(query = "", o = {}) {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 600 }, ...o }), p = await ctx.newPage(); p.errs = [];
    p.on("pageerror", (e) => p.errs.push(e.message)); p.on("console", (m) => ["error", "warning"].includes(m.type()) && p.errs.push(m.text()));
    await p.goto(`${site.url}/gallery/try.html?${query}`); if (o.javaScriptEnabled !== false) await p.waitForFunction(() => window.h);
    p.to = async (q) => { await p.evaluate((v) => { const s = document.querySelector("#s"); scrollTo(0, (s.offsetHeight - innerHeight) * v); }, q); await p.waitForFunction((v) => Math.abs(h.progress - v) < 0.002, q); };
    p.shown = () => p.evaluate(() => [...document.querySelectorAll(".ss-caption")].map((c) => +c.style.opacity)); p.done = () => ctx.close();
    return p;
  }
  const all = [];
  for (const id of SCENES) all.push(t.test(`${id}: draws from start to end, wide, tall and right to left`, async () => {
    for (const [q, o] of [["", {}], ["", { viewport: { width: 390, height: 760 } }], ["&rtl", {}]]) {
      const p = await open(`s=${id}${q}`, o);
      for (const v of [0, 0.2, 0.45, 0.7, 0.93, 1]) await p.to(v);
      assert.deepEqual(p.errs, []); assert.ok(await p.evaluate(() => document.querySelectorAll(".ss-layer").length) >= 2);
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "no sideways scrolling"); await p.done();
    }
  }));
  all.push(t.test("one caption at a time, and the last over the page's own colour", async () => {
    const p = await open("s=skyline"); await p.to(0); assert.deepEqual(await p.shown(), [1, 0, 0, 0, 0]); await p.to(0.28); assert.deepEqual(await p.shown(), [0, 1, 0, 0, 0]); await p.to(1); assert.deepEqual(await p.shown(), [0, 0, 0, 0, 1]); await p.done();
  }));
  all.push(t.test("skip and Escape go past the scene and move the focus there", async () => {
    for (const how of ["click", "Escape"]) {
      const p = await open("s=skyline"); await p.to(0.2); if (how === "click") await p.click(".ss-skip"); else await p.keyboard.press("Escape");
      await p.waitForFunction(() => document.querySelector("#m").getBoundingClientRect().top <= 1); assert.equal(await p.evaluate(() => document.activeElement.className), "ss-end"); await p.done();
    }
  }));
  all.push(t.test("the page scrolls by itself: wheel and keys are the browser's own", async () => {
    const p = await open("s=voyage"); await p.mouse.move(500, 300); await p.mouse.wheel(0, 400); await p.waitForFunction(() => scrollY > 350); const y = await p.evaluate(() => scrollY); await p.waitForTimeout(300);
    assert.ok(Math.abs((await p.evaluate(() => scrollY)) - y) < 60, "nothing moves it afterwards"); await p.keyboard.press("End"); await p.waitForFunction(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 2); await p.done();
  }));
  all.push(t.test("a link in a hidden caption comes into view when it takes the focus", async () => {
    const p = await open("s=compass"); await p.to(0); await p.focus("a[href='#m']"); await p.waitForFunction(() => +document.querySelectorAll(".ss-caption")[4].style.opacity > 0.9); await p.done();
  }));
  all.push(t.test("reduced motion: one still picture, all the words, no long scroll", async () => {
    const p = await open("s=waterwheel", { reducedMotion: "reduce" });
    const r = await p.evaluate(() => ({ still: s.hasAttribute("data-still"), pad: s.offsetHeight / innerHeight, seen: [...document.querySelectorAll(".ss-caption")].every((c) => getComputedStyle(c).opacity === "1" && c.offsetHeight), moving: document.getAnimations().length }));
    assert.equal(r.still, true); assert.ok(r.pad < 2.5, `${r.pad} windows`); assert.equal(r.seen, true); assert.equal(r.moving, 0);
    await p.emulateMedia({ reducedMotion: "no-preference" }); await p.waitForFunction(() => !s.hasAttribute("data-still")); await p.done();
  }));
  all.push(t.test("without JavaScript the captions are ordinary text", async () => { const p = await open("", { javaScriptEnabled: false }); assert.match(await p.innerText("#s"), /First words[\s\S]*Last/); await p.done(); }));
  all.push(t.test("destroy leaves the page as it was", async () => {
    const p = await open("s=sundial"); const r = await p.evaluate(async () => { const { mount } = await import("../src/scroll-scenes.js"), sc = (await import("../src/scenes/sundial.js")).default; h.destroy(); const a = s.outerHTML; const again = mount(s, sc); again.destroy(); return [a, s.outerHTML]; });
    assert.equal(r[0], r[1]); assert.doesNotMatch(r[0], /ss-|data-|style=/); await p.done();
  }));
  all.push(t.test("two scenes on one page, each with its own ids; bad input is refused", async () => {
    const p = await open("s=voyage"); const r = await p.evaluate(async () => {
      const { mount } = await import("../src/scroll-scenes.js"), sc = (await import("../src/scenes/voyage.js")).default, x = document.createElement("section"); x.innerHTML = "<div><h2>x</h2></div>"; document.body.append(x); mount(x, sc);
      const ids = [...document.querySelectorAll("svg [id]")].map((e) => e.id), no = (f) => { try { f(); return "accepted"; } catch (e) { return e.message; } }, y = document.createElement("section"); document.body.append(y);
      return { dup: ids.length - new Set(ids).size, n: ids.length, bad: [no(() => mount(y, sc, { colors: { WOOD: '"><img onerror=1>' } })), no(() => mount(y, sc, { colors: { NOPE: "#ffffff" } })), no(() => mount(null, sc)), no(() => mount(x, sc))] };
    }); assert.ok(r.n > 4); assert.equal(r.dup, 0); assert.match(r.bad[0], /#rrggbb/); assert.match(r.bad[1], /no colour called NOPE/); assert.match(r.bad[2], /not found/); assert.match(r.bad[3], /already/); await p.done();
  }));
  all.push(t.test("a new window size keeps the reader's place", async () => { const p = await open("s=skyline"); await p.to(0.5); await p.setViewportSize({ width: 700, height: 600 }); await p.waitForTimeout(400); assert.ok(Math.abs((await p.evaluate(() => h.progress)) - 0.5) < 0.02); assert.deepEqual(p.errs, []); await p.done(); }));
  try { await Promise.all(all); } finally { await browser.close(); }
});

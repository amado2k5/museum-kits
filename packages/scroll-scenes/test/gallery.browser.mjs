// The gallery: what it shows is what it gives you.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as pw from "playwright";
import { serve } from "../../../tools/serve.mjs";
import { buildGallery } from "../tools/build.mjs";
const dir = mkdtempSync(join(tmpdir(), "gallery-")); let site, scenes;
before(async () => { scenes = await buildGallery(join(dir, "g")); site = await serve(join(dir, "g")); }); after(() => site.close());
for (const name of (process.env.BROWSERS ?? "chromium,firefox,webkit").split(",")) test(name, async () => {
  const b = await pw[name].launch();
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    const shown = (id) => p.waitForFunction((x) => document.getElementById("frame").dataset.scene === x, id);
    await p.goto(site.url); await shown("skyline");
    for (const s of scenes.slice(1)) { await p.click(`[data-id=${s.id}]`); await shown(s.id); assert.ok(await p.frames()[1].evaluate(() => document.querySelectorAll(".ss-layer").length) > 1, s.id); }
    await p.click("[data-id=voyage]"); await shown("voyage");
    await p.fill("#words input", 'Mine <b> & "yours"'); await p.locator("#hue").fill("90"); await p.check("#rtl");
    const [d] = await Promise.all([p.waitForEvent("download"), p.click("#download")]), f = join(dir, `${name}.html`); await d.saveAs(f);
    const html = readFileSync(f, "utf8"); assert.match(html, /"colors":\{/); assert.match(html, /dir="rtl"/); assert.doesNotMatch(html, /<b>/); assert.doesNotMatch(html, /src="|@import|url\(["']?https?:/, "the file loads nothing from elsewhere");
    const q = await (await b.newContext()).newPage(); q.on("pageerror", (e) => errs.push(`download: ${e.message}`)); await q.goto(pathToFileURL(f).href); await q.waitForSelector(".ss-layer", { state: "attached" }); assert.equal(await q.innerText("h1"), 'Mine <b> & "yours"');
    assert.deepEqual(errs, []);
  } finally { await b.close(); }
});
test("the copied code runs as its own comment says", async () => {
  const name = (process.env.BROWSERS ?? "chromium").split(",")[0], b = await pw[name].launch(), d = mkdtempSync(join(tmpdir(), "copied-"));
  try {
    const ctx = await b.newContext(); await ctx.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => { window.copied = t; } } })); const p = await ctx.newPage();
    await p.goto(`${site.url}#compass`); await p.waitForFunction(() => document.getElementById("frame").dataset.scene === "compass"); await p.click("#copy"); const code = await p.evaluate(() => window.copied), args = /museum-kits scenes (add compass --to \S+)/.exec(code)[1].split(" ");
    assert.equal(spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), "../bin/scroll-scenes.mjs"), ...args], { cwd: d }).status, 0); writeFileSync(join(d, "index.html"), `<!doctype html><html lang="en"><body>${code}<main>Page</main></body></html>`);
    const s = await serve(d), errs = []; try { const q = await b.newPage(); q.on("pageerror", (e) => errs.push(e.message)); await q.goto(`${s.url}/`); await q.waitForFunction(() => document.querySelectorAll(".ss-layer").length > 1); assert.equal(await q.evaluate(() => getComputedStyle(document.querySelector(".ss-stage")).position), "sticky"); assert.deepEqual(errs, []); } finally { s.close(); }
  } finally { await b.close(); }
});

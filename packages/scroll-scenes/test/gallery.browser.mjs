// The gallery: what it shows is what it gives you.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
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

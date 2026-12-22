import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as pw from "playwright";
import { serve } from "../tools/serve.mjs";
import { buildSite } from "./build.mjs";
const out = join(mkdtempSync(join(tmpdir(), "docs-b-")), "site");
for (const name of (process.env.BROWSERS ?? "chromium").split(",")) test(`the docs work in ${name}`, async () => {
  await buildSite(out); const s = await serve(out), b = await pw[name].launch(), errs = [];
  try {
    const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } }); await ctx.addInitScript(() => { Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => { window.copied = t; } } }); }); const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    await p.goto(`${s.url}/`); const at = () => p.frames().find((f) => /demo\/voyage/.test(f.url())).evaluate(() => scrollY); await p.waitForSelector("[data-ready]"); await p.fill("#sail", "0"); const from = await at(); await p.fill("#sail", "1000"); assert.ok((await at()) > from + 500, "the slider moves the scene"); await p.mouse.move(600, 400); await p.mouse.wheel(0, 500); await p.waitForFunction(() => scrollY > 100); // the scene never catches the wheel
    await p.locator(".box > button").first().click(); assert.equal(await p.evaluate(() => copied), "npx github:amado2k5/museum-kits scenes add voyage");
    await p.goto(`${s.url}/agent-playbook/change-gates/`); await p.getByRole("button", { name: "Copy this skill" }).click(); await p.waitForFunction(() => window.copied?.startsWith("---\nname: change-gates")); await p.goto(`${s.url}/prompts/`); assert.ok((await p.locator(".box > button").count()) >= 9); await p.locator("blockquote + button").first().click(); assert.match(await p.evaluate(() => copied), /^You are/);
    await p.goto(`${s.url}/find/?q=${encodeURIComponent("How do I stop an agent from deploying?")}`); await p.locator("ask-site article a").first().waitFor(); assert.ok(await p.locator("ask-site article a[href*=human-only-deploys]").count());
    for (const w of [340, 700]) for (const u of ["/", "/ask/", "/about/", "/prompts/", "/toolbox/", "/find/"]) { await p.setViewportSize({ width: w, height: 800 }); await p.goto(s.url + u); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${u} at ${w}`); }
    await p.locator(".menu summary").click(); await p.locator(".menu").getByRole("link", { name: "Agent bridge" }).click(); await p.waitForURL("**/agent-bridge/"); await p.goto(`${s.url}/scroll-scenes/gallery/`); await p.waitForFunction(() => document.getElementById("frame").dataset.scene);
    assert.deepEqual(errs, []); const still = await b.newPage({ reducedMotion: "reduce" }); await still.goto(`${s.url}/`); await still.waitForTimeout(200); assert.equal(await still.locator("#sail").isVisible(), false); assert.equal(await still.locator("iframe").count(), 0);
    const bare = await (await b.newContext({ javaScriptEnabled: false })).newPage(); await bare.goto(`${s.url}/agent-bridge/`); assert.equal(await bare.locator("button:visible").count(), 0); assert.ok(await bare.locator("nav a", { hasText: "Toolbox" }).isVisible());
  } finally { await b.close(); s.close(); }
});

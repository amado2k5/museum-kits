import test from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import * as pw from "playwright";
import { serve } from "../../../tools/serve.mjs";
import { make, run } from "./ask.test.mjs";
for (const name of (process.env.BROWSERS ?? "chromium").split(",")) test(`the question box works in ${name}`, async () => {
  const d = make(); run(d, "init"); writeFileSync(join(d, "dist/embed.html"), '<!doctype html><html dir="rtl"><style>body{font:20px serif;color:#123}</style><script type="module" src="/ask/ask-site.js"></script><ask-site index="/ask/"></ask-site>');
  writeFileSync(join(d, "ask.config.json"), JSON.stringify({ name: "<b>Boats</b>", about: "Ask about boats.", source: "dist", examples: ["What does a rowing boat cost?"], exclude: ["embed.html"] })); assert.equal(run(d, "build").status, 0);
  const s = await serve(join(d, "dist")), b = await pw[name].launch(), errors = [];
  try {
    const p = await b.newPage({ viewport: { width: 360, height: 700 } }); p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && !/favicon/.test(m.location().url) && errors.push(m.text()));
    const status = p.locator("ask-site [role=status]"), out = p.locator("ask-site article");
    await p.goto(new URL("/ask/", s.url).href); await p.getByRole("button", { name: "What does a rowing boat cost?" }).click(); await out.first().waitFor(); assert.equal(await status.textContent(), "From this site, as written:"); assert.equal(await p.locator("ask-site mark").textContent(), "A rowing boat costs 12 euros an hour."); assert.match(p.url(), /\?q=What\+does/); assert.equal(await p.locator("main > p a").first().textContent(), "<b>Boats</b>");
    await p.reload(); await out.first().waitFor(); assert.equal(await p.getByLabel("Ask a question").inputValue(), "What does a rowing boat cost?");
    await p.getByLabel("Ask a question").fill("Do you sell submarines?"); await p.keyboard.press("Enter"); await p.waitForFunction(() => /does not seem to answer/.test(document.querySelector("ask-site").shadowRoot.querySelector("[role=status]").textContent)); assert.match(await status.textContent(), /Not found on this site: .*submarines/); assert.equal(await out.count(), 0);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await p.getByRole("button", { name: "What does a rowing boat cost?" }).click(); await out.first().waitFor(); await p.getByRole("link", { name: "Prices: What does a rowing boat cost?" }).click(); await p.waitForURL(/\/prices\/#rowing/);
    await p.goto(new URL("/embed.html", s.url).href); await p.getByLabel("Ask a question").fill("why are life jackets required"); await p.keyboard.press("Enter"); await out.first().waitFor(); assert.match(await out.first().textContent(), /lake is cold/); assert.equal(await p.locator("ask-site").evaluate((e) => getComputedStyle(e.shadowRoot.querySelector("article p")).direction), "rtl"); assert.doesNotMatch(p.url(), /\?q=/);
    assert.deepEqual(errors, []);
    await p.route("**/ask.json", (r) => r.abort()); await p.reload(); await p.waitForFunction(() => /could not be loaded/.test(document.querySelector("ask-site").shadowRoot.querySelector("[role=status]").textContent));
  } finally { await b.close(); s.close(); }
});

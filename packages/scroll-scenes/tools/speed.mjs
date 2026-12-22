// Script time per frame while each scene is scrolled from end to end: node tools/speed.mjs [slowdown=4]
import { chromium } from "playwright";
import { serve } from "../../../tools/serve.mjs";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), rate = +(process.argv[2] ?? 4), s = await serve(ROOT), b = await chromium.launch();
console.log(`scene         script per frame (ms), processor slowed ${rate} times, 390 x 844\n              median    95%    worst   elements`);
for (const id of readdirSync(join(ROOT, "src/scenes")).map((f) => f.slice(0, -3))) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }), c = await p.context().newCDPSession(p);
  await p.goto(`${s.url}/gallery/try.html?s=${id}`); await p.waitForFunction(() => window.h); await c.send("Emulation.setCPUThrottlingRate", { rate });
  const r = await p.evaluate(async () => {
    const raf = requestAnimationFrame, t = [];
    window.requestAnimationFrame = (f) => raf((x) => { const a = performance.now(); f(x); t.push(performance.now() - a); });
    const H = document.querySelector("#s").offsetHeight - innerHeight;
    for (let i = 0; i <= 240; i++) { scrollTo(0, H * i / 240); await new Promise((k) => raf(k)); }
    t.sort((x, y) => x - y);
    return { n: t.length, m: t[t.length >> 1], q: t[Math.floor(t.length * .95)], w: t.at(-1), e: document.querySelectorAll("#s svg *").length };
  });
  console.log(id.padEnd(12), [r.m, r.q, r.w].map((x) => (x ?? NaN).toFixed(1).padStart(7)).join(""), String(r.e).padStart(9), `  (${r.n} frames)`);
  await p.close();
}
await b.close(); s.close();

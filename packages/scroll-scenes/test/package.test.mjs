import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), SCENES = readdirSync(join(ROOT, "src/scenes"));
const load = (f) => import(pathToFileURL(join(ROOT, "src", f)).href);
const cli = (cwd, ...a) => { const r = spawnSync(process.execPath, [join(ROOT, "bin/scroll-scenes.mjs"), ...a], { cwd, encoding: "utf8" }); return { code: r.status, out: r.stdout + r.stderr }; };

test("every scene has what the engine needs, and captions in order", async () => {
  for (const f of SCENES) {
    const s = (await load(`scenes/${f}`)).default;
    assert.equal(`${s.id}.js`, f); assert.equal(typeof s.build, "function"); assert.ok(s.pages >= 3 && s.pages <= 8 && s.still >= 0 && s.still <= 1);
    assert.equal(s.captions[0].from, 0); assert.equal(s.captions.at(-1).to, 1);
    s.captions.forEach((c, i) => { assert.ok(c.to > c.from); if (i) assert.ok(c.from >= s.captions[i - 1].to, `${f} caption ${i}`); });
    JSON.stringify(s.colors, (k, v) => { if (typeof v === "string") assert.match(v, /^#[0-9a-f]{6}$/i); return v; });
  }
});
test("captions are spread evenly when their number differs from the scene's", async () => {
  globalThis.document ??= undefined; const { schedule } = await load("scroll-scenes.js"), slots = (await load("scenes/skyline.js")).default.captions;
  assert.equal(schedule(slots.length, slots), slots);
  for (const n of [1, 2, 3, 8]) { const s = schedule(n, slots); assert.equal(s.length, n); assert.equal(s[0].from, 0); assert.equal(s.at(-1).to, 1); s.forEach((c, i) => { assert.ok(c.to > c.from); if (i) assert.ok(c.from >= s[i - 1].to, `${n}: ${i}`); }); }
});
test("nothing here fetches, stores, or reaches for the network", () => {
  for (const f of ["scroll-scenes.js", "kit.js", ...SCENES.map((s) => `scenes/${s}`)]) assert.doesNotMatch(readFileSync(join(ROOT, "src", f), "utf8").replace(/https:\/\/islam\.museum|http:\/\/www\.w3\.org\/2000\/svg/g, ""), /https?:|fetch\(|localStorage|sessionStorage|cookie|sendBeacon|eval\(/, f);
});
test("add copies a scene, keeps your changes, and says so", () => {
  const w = mkdtempSync(join(tmpdir(), "scenes-"));
  assert.equal(cli(w, "add", "nope").code, 1); assert.equal(cli(w, "add", "skyline", "--dry-run").code, 0); assert.equal(existsSync(join(w, "src")), false);
  assert.equal(cli(w, "add", "skyline").code, 0); const f = join(w, "src/scroll-scenes/kit.js"); writeFileSync(f, "// mine\n");
  assert.equal(cli(w, "add", "voyage").code, 2); assert.equal(readFileSync(f, "utf8"), "// mine\n"); assert.ok(existsSync(join(w, "src/scroll-scenes/scenes/voyage.js")));
  assert.equal(cli(w, "add", "voyage", "--force").code, 0); assert.match(readFileSync(f, "utf8"), /drawing kit/);
});

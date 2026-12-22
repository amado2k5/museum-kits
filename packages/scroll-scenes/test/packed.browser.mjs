// The packed file, installed in an empty project as a stranger would: imports, types, styles, command, and a scene on a page.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import * as pw from "playwright";
import { serve } from "../../../tools/serve.mjs";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), win = process.platform === "win32", NAME = "@museum-kits/scroll-scenes";
const sh = (cwd, cmd, ...a) => { const r = spawnSync(cmd, a, { cwd, encoding: "utf8", shell: win && cmd !== process.execPath }); assert.equal(r.status, 0, `${cmd} ${a.join(" ")}\n${r.stdout}${r.stderr}`); return r.stdout; };
test("the packed file works in an empty project", async () => {
  const d = mkdtempSync(join(tmpdir(), "packed-")), [info] = JSON.parse(sh(ROOT, "npm", "pack", "--json", "--pack-destination", d)), names = info.files.map((f) => f.path);
  for (const f of ["README.md", "LICENSE", "CHANGELOG.md", "src/scroll-scenes.js", "src/scroll-scenes.css"]) assert.ok(names.includes(f), f); assert.deepEqual(names.filter((f) => /test|gallery|dist|tools/.test(f)), []);
  writeFileSync(join(d, "package.json"), '{ "name": "stranger", "private": true, "type": "module" }'); sh(d, "npm", "install", "--offline", "--no-audit", "--no-fund", `./${info.filename}`);
  assert.match(sh(d, "npx", "--no-install", "scroll-scenes", "list"), /voyage/); sh(d, "npx", "--no-install", "scroll-scenes", "add", "compass"); assert.ok(readFileSync(join(d, "src/scroll-scenes/scenes/compass.js"), "utf8").length > 1000);
  writeFileSync(join(d, "app.ts"), `import { mount } from "${NAME}";\nimport voyage from "${NAME}/scenes/voyage";\nimport "${NAME}/style.css";\nconst s = mount(document.querySelector<HTMLElement>("#intro")!, voyage, { pages: 4, motion: "auto" });\nconst p: number = s.progress;\n(window as any).scene = s; (window as any).start = p;\n`); writeFileSync(join(d, "css.d.ts"), 'declare module "*.css";\n');
  const tsc = join(ROOT, "../../node_modules/typescript/bin/tsc"); for (const r of [["esnext", "bundler"], ["nodenext", "nodenext"]]) sh(d, process.execPath, tsc, "--noEmit", "--strict", "--target", "es2022", "--lib", "es2022,dom", "--module", r[0], "--moduleResolution", r[1], "app.ts", "css.d.ts");
  await build({ entryPoints: [join(d, "app.ts")], bundle: true, minify: true, format: "esm", outfile: join(d, "app.js"), logLevel: "error" });
  writeFileSync(join(d, "index.html"), '<!doctype html><html lang="en"><link rel="stylesheet" href="app.css"><section id="intro"><div><h1>Out</h1></div><div><h2>Home</h2></div></section><main>Page</main><script type="module" src="app.js"></script></html>');
  const s = await serve(d), b = await pw[(process.env.BROWSERS ?? "chromium").split(",")[0]].launch(), errs = []; try { const p = await b.newPage(); p.on("pageerror", (e) => errs.push(e.message)); await p.goto(`${s.url}/`); await p.waitForFunction(() => window.scene); assert.ok(await p.evaluate(() => document.querySelectorAll(".ss-layer").length) > 1); await p.evaluate(() => scrollTo({ top: 900, behavior: "instant" })); await p.waitForFunction(() => scene.progress > 0.05); assert.deepEqual(errs, []); } finally { await b.close(); s.close(); }
});

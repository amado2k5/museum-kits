// The packed file, installed in an empty project as a stranger would: imports, types, styles, command, and a scene on a page.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import * as pw from "playwright";
import { sh, stranger, types } from "../../../tools/packed.mjs";
import { serve } from "../../../tools/serve.mjs";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), NAME = "@museum-kits/scroll-scenes";
test("the packed file works in an empty project", async () => {
  const { d, files } = stranger(ROOT, NAME);
  for (const f of ["README.md", "LICENSE", "CHANGELOG.md", "src/scroll-scenes.js", "src/scroll-scenes.css"]) assert.ok(files.includes(f), f); assert.deepEqual(files.filter((f) => /test|gallery|dist|tools/.test(f)), []);
  assert.match(sh(d, "npx", "--no-install", "scroll-scenes", "list"), /voyage/); sh(d, "npx", "--no-install", "scroll-scenes", "add", "compass"); assert.ok(readFileSync(join(d, "src/scroll-scenes/scenes/compass.js"), "utf8").length > 1000);
  writeFileSync(join(d, "app.ts"), `import { mount } from "${NAME}";\nimport voyage from "${NAME}/scenes/voyage";\nimport "${NAME}/style.css";\nconst s = mount(document.querySelector<HTMLElement>("#intro")!, voyage, { pages: 4, motion: "auto" });\nconst p: number = s.progress;\n(window as any).scene = s; (window as any).start = p;\n`); writeFileSync(join(d, "css.d.ts"), 'declare module "*.css";\n');
  types(d, "app.ts", "css.d.ts");
  // Scenes copied with the command, in a strict project that reads JavaScript (Astro) and in one that does not.
  const all = sh(d, "npx", "--no-install", "scroll-scenes", "list").trim().split("\n").map((l) => l.split(" ")[0]); assert.equal(all.length, 6); sh(d, "npx", "--no-install", "scroll-scenes", "add", ...all);
  writeFileSync(join(d, "copied.ts"), `import { mount } from "./src/scroll-scenes/scroll-scenes.js";\n${all.map((n) => `import ${n} from "./src/scroll-scenes/scenes/${n}.js";\nmount(document.querySelector("#intro")!, ${n});`).join("\n")}\n`); types(d, "copied.ts"); types(d, "--allowJs", "copied.ts");
  await build({ entryPoints: [join(d, "app.ts")], bundle: true, minify: true, format: "esm", outfile: join(d, "app.js"), logLevel: "error" });
  writeFileSync(join(d, "index.html"), '<!doctype html><html lang="en"><link rel="stylesheet" href="app.css"><section id="intro"><div><h1>Out</h1></div><div><h2>Home</h2></div></section><main>Page</main><script type="module" src="app.js"></script></html>');
  const s = await serve(d), b = await pw[(process.env.BROWSERS ?? "chromium").split(",")[0]].launch(), errs = []; try { const p = await b.newPage(); p.on("pageerror", (e) => errs.push(e.message)); await p.goto(`${s.url}/`); await p.waitForFunction(() => window.scene); assert.ok(await p.evaluate(() => document.querySelectorAll(".ss-layer").length) > 1); await p.evaluate(() => scrollTo({ top: 900, behavior: "instant" })); await p.waitForFunction(() => scene.progress > 0.05); assert.deepEqual(errs, []); } finally { await b.close(); s.close(); }
});

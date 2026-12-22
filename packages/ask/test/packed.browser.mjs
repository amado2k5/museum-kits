// The packed file, installed in an empty project as a stranger would: the command after a site build, types, code in Node, agents, and the box in a bundle.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import * as pw from "playwright";
import { sh, stranger, types } from "../../../tools/packed.mjs";
import { serve } from "../../../tools/serve.mjs";
import { SITE } from "./ask.test.mjs";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), NAME = "@museum-kits/ask", Q = "What does a rowing boat cost?";
test("the packed file works in an empty project", async () => {
  const { d, files } = stranger(ROOT, NAME, { scripts: { build: "node site.mjs", postbuild: "ask build" } });
  for (const f of ["README.md", "LICENSE", "CHANGELOG.md", "page/index.html", "src/engine.d.ts", "tools/build.d.mts"]) assert.ok(files.includes(f), f); assert.deepEqual(files.filter((f) => /test|bench/.test(f)), []);
  writeFileSync(join(d, "site.mjs"), `import { mkdirSync, writeFileSync } from "node:fs"; import { dirname } from "node:path"; for (const [f, s] of Object.entries(${JSON.stringify(SITE)})) { mkdirSync(dirname("dist/" + f), { recursive: true }); writeFileSync("dist/" + f, s); }`);
  sh(d, process.execPath, "site.mjs"); sh(d, "npx", "--no-install", "ask", "init"); assert.match(sh(d, "npm", "run", "build"), /3 pages, 6 passages/);
  writeFileSync(join(d, "code.ts"), `import { createEngine, type Answer } from "${NAME}";\nimport { makeIndex, memory } from "${NAME}/build";\nimport { reader } from "${NAME}/text";\nimport "${NAME}/element";\nconst e = createEngine(memory(makeIndex([{ url: "/a", title: "Boats", passages: [{ heading: "", anchor: "", text: "A rowing boat costs 12 euros." }] }])));\nconst r: Answer = await e.ask("${Q}");\nconsole.log(r.passages[0]?.text, reader().terms("boats").length);\n`);
  writeFileSync(join(d, "box.ts"), `import "${NAME}/element";\ndocument.querySelector("ask-site")!.addEventListener("ask-answer", (e) => { document.title = e.detail.confidence; });\n`); types(d, "code.ts", "box.ts");
  await build({ entryPoints: [join(d, "code.ts")], outfile: join(d, "code.mjs"), format: "esm", logLevel: "error" }); assert.match(sh(d, process.execPath, "code.mjs"), /12 euros\. 1/, "in Node, the element included");
  const bin = join(d, "node_modules", NAME, "bin/ask.mjs"), m = spawnSync(process.execPath, [bin, "mcp"], { cwd: d, encoding: "utf8", input: '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}\n' }); assert.equal(JSON.parse(m.stdout).result.serverInfo.version, JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version);
  mkdirSync(join(d, "dist/own")); await build({ entryPoints: [join(d, "box.ts")], bundle: true, minify: true, format: "esm", outfile: join(d, "dist/own/box.js"), logLevel: "error" }); writeFileSync(join(d, "dist/own/index.html"), '<!doctype html><html lang="en"><ask-site index="/ask/"></ask-site><script type="module" src="box.js"></script></html>');
  const s = await serve(join(d, "dist")), b = await pw[(process.env.BROWSERS ?? "chromium").split(",")[0]].launch(), errs = [];
  try { const p = await b.newPage(); p.on("pageerror", (e) => errs.push(e.message)); for (const at of ["/ask/", "/own/"]) { await p.goto(new URL(at, s.url).href); await p.getByLabel("Ask a question").fill(Q); await p.keyboard.press("Enter"); await p.locator("ask-site article").first().waitFor(); assert.match(await p.locator("ask-site article").first().textContent(), /12 euros an hour/); } assert.match(await p.title(), /high|partial/); assert.deepEqual(errs, []); } finally { await b.close(); s.close(); }
});

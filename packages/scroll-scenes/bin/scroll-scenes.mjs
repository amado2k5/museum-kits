#!/usr/bin/env node
// Copies a scene into your project so that you own it.
//   scroll-scenes list
//   scroll-scenes add skyline [voyage ...] [--to src/scroll-scenes] [--dry-run] [--force]
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..", "src");
const scenes = readdirSync(join(SRC, "scenes")).map((f) => f.slice(0, -3));
// Every scene has the same type, so a copied one gets this file beside it. Without it a strict TypeScript project refuses the scene.
const TYPES = 'export { default } from "../scene.js";\n';
const [cmd, ...a] = process.argv.slice(2), names = []; let to = "src/scroll-scenes", force = false, dry = false;
const fail = (m) => { console.error(m); process.exit(1); };
for (let i = 0; i < a.length; i++) { if (a[i] === "--to") to = a[++i] ?? fail("--to needs a folder"); else if (a[i] === "--force") force = true; else if (a[i] === "--dry-run") dry = true; else if (a[i].startsWith("-")) fail(`unknown option ${a[i]}`); else names.push(a[i]); }
if (cmd === "list") for (const s of scenes) console.log(`${s.padEnd(12)} ${readFileSync(join(SRC, "scenes", `${s}.js`), "utf8").split("\n")[0].slice(3)}`);
else if (cmd === "add" && names.length) {
  const bad = names.filter((n) => !scenes.includes(n)); if (bad.length) fail(`no scene called ${bad.join(", ")}; there are ${scenes.join(", ")}`);
  // The engine and the kit may be there already from an earlier scene. A file that differs from ours is yours: it is kept.
  let kept = 0;
  for (const f of ["scroll-scenes.js", "scroll-scenes.d.ts", "scene.d.ts", "kit.js", "kit.d.ts", "scroll-scenes.css", ...names.flatMap((n) => [`scenes/${n}.js`, `scenes/${n}.d.ts`])]) {
    const out = join(to, f), text = /^scenes.*\.d\.ts$/.test(f) ? TYPES : readFileSync(join(SRC, f), "utf8"), has = existsSync(out), same = has && readFileSync(out, "utf8") === text;
    if (same) { console.log(`same     ${out}`); continue; }
    if (has && !force) { kept++; console.log(`kept     ${out} (yours differs; --force replaces it)`); continue; }
    if (!dry) { mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, text); }
    console.log(`${dry ? "would add" : has ? "replaced" : "added   "} ${out}`);
  }
  if (!dry) console.log(`\nimport { mount } from "./${to.split(/[\\/]/).pop()}/scroll-scenes.js";\nimport ${names[0]} from "./${to.split(/[\\/]/).pop()}/scenes/${names[0]}.js";\nmount(document.querySelector("#intro"), ${names[0]});`);
  if (kept) process.exitCode = 2;
} else fail("usage: scroll-scenes list | add <scene> [--to folder] [--dry-run] [--force]");

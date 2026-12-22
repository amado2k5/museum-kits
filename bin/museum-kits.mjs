#!/usr/bin/env node
// One command for every kit: npx github:amado2k5/museum-kits <kit> <command>
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const KITS = {
  scenes: [["packages/scroll-scenes/bin/scroll-scenes.mjs"], "illustrated scroll intros        scenes list | scenes add skyline"],
  ask: [["packages/ask/bin/ask.mjs"], "questions to your static site     ask init | ask build | ask serve"],
  site: [["starters/starters.mjs", "site"], "a site from linked records       site new my-site"],
  release: [["starters/starters.mjs", "release"], "publish from a git tag           release add npm"],
  film: [["toolbox/page-film.mjs"], "film a web page from a script    film film.json --gif"],
  names: [["toolbox/names.mjs"], "file names that break elsewhere  names"],
};
const [kit, ...args] = process.argv.slice(2);
if (!Object.hasOwn(KITS, kit ?? "")) { console.log(`museum-kits <kit> <command>\n\n${Object.entries(KITS).map(([k, v]) => `  ${k.padEnd(9)} ${v[1]}`).join("\n")}\n\nhttps://github.com/amado2k5/museum-kits`); process.exit(kit ? 1 : 0); }
const [[file, ...first]] = KITS[kit];
process.exit(spawnSync(process.execPath, [join(ROOT, file), ...first, ...args], { stdio: "inherit" }).status ?? 1);

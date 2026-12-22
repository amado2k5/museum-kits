#!/usr/bin/env node
// One command for every kit: npx github:amado2k5/museum-kits <kit> <command>
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const KITS = {
  scenes: ["packages/scroll-scenes/bin/scroll-scenes.mjs", "illustrated scroll intros:   scenes list | scenes add skyline"],
};
const [kit, ...args] = process.argv.slice(2);
if (!KITS[kit]) { console.log(`museum-kits <kit> <command>\n\n${Object.entries(KITS).map(([k, v]) => `  ${k.padEnd(9)} ${v[1]}`).join("\n")}\n\nhttps://github.com/amado2k5/museum-kits`); process.exit(kit ? 1 : 0); }
process.exit(spawnSync(process.execPath, [join(ROOT, KITS[kit][0]), ...args], { stdio: "inherit" }).status ?? 1);

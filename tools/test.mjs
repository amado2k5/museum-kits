// Finds the tests and runs them. Node 20 does not expand patterns itself, and Windows shells do not either.
//   node tools/test.mjs            every *.test.mjs
//   node tools/test.mjs browser    every *.browser.mjs
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), end = `.${process.argv[2] ?? "test"}.mjs`, files = [];
(function walk(d) { for (const e of readdirSync(d, { withFileTypes: true })) { if (["node_modules", "dist", ".git"].includes(e.name) || e.name.startsWith("._")) continue; const p = join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith(end)) files.push(p); } })(ROOT);
if (!files.length) { console.error(`no ${end} files found`); process.exit(1); }
process.exit(spawnSync(process.execPath, ["--test", ...files.sort()], { stdio: "inherit", cwd: ROOT }).status ?? 1);

// A package as a stranger gets it: packed, then installed in an empty project that knows nothing of this repository.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const win = process.platform === "win32", TSC = join(dirname(fileURLToPath(import.meta.url)), "../node_modules/typescript/bin/tsc");
export function sh(cwd, cmd, ...a) { const r = spawnSync(cmd, a, { cwd, encoding: "utf8", shell: win && cmd !== process.execPath }); assert.equal(r.status, 0, `${cmd} ${a.join(" ")}\n${r.stdout}${r.stderr}`); return r.stdout; }
/** Packs the package in `root` and installs it. FROM_NPM=1 installs the published version instead. */
export function stranger(root, name, more = {}) {
  const d = mkdtempSync(join(tmpdir(), "packed-")), [info] = JSON.parse(sh(root, "npm", "pack", "--json", "--pack-destination", d));
  writeFileSync(join(d, "package.json"), JSON.stringify({ name: "stranger", private: true, type: "module", ...more }));
  sh(d, "npm", "install", "--no-audit", "--no-fund", ...(process.env.FROM_NPM ? ["--prefer-online", `${name}@${info.version}`] : ["--offline", `./${info.filename}`]));
  return { d, files: info.files.map((f) => f.path) };
}
/** Checks files strictly, the way bundlers and the way Node look up types. */
export function types(d, ...files) { for (const [m, r] of [["esnext", "bundler"], ["nodenext", "nodenext"]]) sh(d, process.execPath, TSC, "--noEmit", "--strict", "--target", "es2022", "--lib", "es2022,dom", "--module", m, "--moduleResolution", r, ...files); }

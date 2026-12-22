#!/usr/bin/env node
// Finds file names that break a checkout on Windows, macOS or Linux. One file called nul.md stops every Windows clone.
//   node names.mjs              every tracked and new file of this repository
//   node names.mjs --staged     only what is about to be committed (for a pre-commit hook)
// From https://islam.museum, where a town called Nul did exactly that. MIT.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
const RESERVED = /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])$/i;
/** What is wrong with one path. */
export function problems(path) {
  const out = []; if (path.length > 240) out.push(`the path has ${path.length} characters; Windows stops at about 260 with its folder`);
  for (const c of path.split("/")) {
    if (RESERVED.test(c.split(".")[0])) out.push(`"${c}" is a reserved Windows name, with any ending`);
    const bad = /[<>:"|?*\\\u0000-\u001f]/.exec(c); if (bad) out.push(`"${c}" holds ${JSON.stringify(bad[0])}`);
    if (/[. ]$/.test(c)) out.push(`"${c}" ends in a dot or a space`);
    if (c === ".DS_Store" || c.startsWith("._")) out.push(`"${c}" is a macOS leftover`);
    if (Buffer.byteLength(c) > 255) out.push(`"${c.slice(0, 40)}..." is longer than 255 bytes`);
  }
  return out;
}
/** Every problem in a list of paths, with names that become one file where capitals or accents are not told apart. */
export function check(paths) {
  const out = [], seen = new Map();
  for (const p of paths) {
    for (const x of problems(p)) out.push(`${p}: ${x}`);
    const parts = p.split("/"); for (let i = 1; i <= parts.length; i++) { const real = parts.slice(0, i).join("/"), key = real.normalize("NFC").toLowerCase(), was = seen.get(key); if (was === undefined) seen.set(key, real); else if (was !== real) { out.push(`${real} and ${was} are one name on many computers`); seen.set(key, real); } }
  }
  return [...new Set(out)];
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const list = execFileSync("git", process.argv.includes("--staged") ? ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"] : ["ls-files", "-co", "--exclude-standard", "-z"], { encoding: "utf8", maxBuffer: 1 << 30 }).split("\0").filter(Boolean), bad = check(list);
  for (const b of bad) console.log(b); console.log(`${list.length} names, ${bad.length} problem(s)`); process.exit(bad.length ? 1 : 0);
}

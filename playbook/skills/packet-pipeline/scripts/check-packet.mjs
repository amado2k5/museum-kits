#!/usr/bin/env node
// A quick check of one packet of work before it is landed.   check-packet.mjs <packet folder> [--max 25]
// packet/manifest.json + packet/files/<the same paths as in the repository>. Reads only; writes nothing.
import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";

export function walk(d) { return existsSync(d) ? readdirSync(d).flatMap((f) => { const p = join(d, f), s = lstatSync(p); return s.isSymbolicLink() ? [{ p, link: true }] : s.isDirectory() ? walk(p) : [{ p }]; }) : []; }
export function checkPacket(dir, max = 25) {
  const bad = []; let m;
  try { m = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")); } catch (e) { return [`manifest.json: ${e.message}`]; }
  for (const k of ["id", "lane", "stage", "author", "base_commit", "summary"]) if (typeof m[k] !== "string" || !m[k].trim()) bad.push(`manifest: ${k} is missing`);
  if (!["drafting", "verified"].includes(m.stage)) bad.push("manifest: stage is drafting or verified");
  if (m.stage === "verified") {
    if (!m.verifier) bad.push("a verified packet names its verifier");
    else if (m.verifier === m.author) bad.push("the author cannot be the verifier");
  }
  if (m.base_commit && !/^[0-9a-f]{7,64}$/.test(m.base_commit)) bad.push("manifest: base_commit is not a commit id");
  const root = join(dir, "files"), found = walk(root);
  for (const f of found) if (f.link) bad.push(`${relative(root, f.p)} is a link`);
  const have = found.map((f) => relative(root, f.p).split(sep).join("/")).sort(), want = Array.isArray(m.files) ? m.files : [];
  if (!have.length) bad.push("files/ is empty");
  if (have.length > max) bad.push(`${have.length} files; the limit is ${max}`);
  for (const f of have) { if (!want.includes(f)) bad.push(`${f} is not in the manifest`); if (/^\.git(\/|$)/i.test(f)) bad.push(`${f} is inside .git`); }
  for (const f of want) if (!have.includes(f)) bad.push(`${f} is in the manifest but not in files/`);
  for (const f of have) if (f.endsWith(".json")) try { JSON.parse(readFileSync(join(root, f), "utf8")); } catch (e) { bad.push(`${f}: ${e.message}`); }
  for (const f of found) if (!f.link && /^(<{7} |>{7} )/m.test(readFileSync(f.p, "utf8"))) bad.push(`${relative(root, f.p)} holds a merge conflict marker`);
  return bad;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), i = a.indexOf("--max"), max = i < 0 ? 25 : Number(a.splice(i, 2)[1]);
  if (!a[0] || !(max > 0)) { console.error("usage: check-packet.mjs <packet folder> [--max 25]"); process.exit(1); }
  const bad = checkPacket(a[0], max); console.log(bad.length ? `FAIL\n${bad.map((b) => `  ${b}`).join("\n")}` : "PASS"); process.exit(bad.length ? 1 : 0);
}

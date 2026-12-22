#!/usr/bin/env node
// Release notes that never conflict: one file per change, folded into CHANGELOG.md by one writer.
//   notes.mjs new --slug faster-search --kind Added "What changed and why it matters." [--bump minor]
//   notes.mjs check                      every waiting note is well formed
//   notes.mjs pr-check --base origin/main   the change carries a note
//   notes.mjs fold [--dry-run] [--date YYYY-MM-DD]
// Works in the current folder. No dependencies.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const KINDS = ["Added", "Changed", "Fixed", "Removed", "Performance", "Tests", "Data", "Breaking", "Rolled back"];
export const BUMPS = ["patch", "minor", "major"];
export const DIR = "changes", FILE = "CHANGELOG.md";
export const NAME = /^(\d{4}-\d{2}-\d{2})-([a-z0-9][a-z0-9-]{2,79})\.md$/;
const VERSION = /^## v(\d+)\.(\d+)\.(\d+) - \d{4}-\d{2}-\d{2}$/m;
const realDate = (s) => { const d = new Date(`${s}T00:00:00Z`); return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === s; };

export function parseNote(name, text) {
  const problems = [], groups = []; let bump = null;
  const m = NAME.exec(name);
  if (!m || !realDate(m[1])) problems.push("the name must be <YYYY-MM-DD>-<slug>.md");
  let body = text.replace(/\r\n/g, "\n");
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(body);
  if (fm) {
    body = body.slice(fm[0].length);
    const b = /^bump: *(\w+)$/.exec(fm[1].trim());
    if (b && BUMPS.includes(b[1])) bump = b[1]; else problems.push(`the front matter may only say bump: ${BUMPS.join(" | ")}`);
  }
  let group = null;
  for (const line of body.split("\n")) {
    if (!line.trim()) continue;
    if (line.startsWith("### ")) {
      const kind = line.slice(4).trim();
      if (!KINDS.includes(kind)) problems.push(`"${kind}" is not one of ${KINDS.join(", ")}`);
      groups.push(group = { kind, items: [] });
    } else if (line.startsWith("- ") && group) group.items.push(line);
    else if (/^\s+\S/.test(line) && group?.items.length) group.items[group.items.length - 1] += `\n${line}`;
    else problems.push(`loose text: "${line.slice(0, 40)}"`);
  }
  if (!groups.length) problems.push("no entry");
  for (const g of groups) if (!g.items.length) problems.push(`"${g.kind}" has no entry`);
  return { name, bump, groups, problems };
}

export function fold(changelog, notes, date) {
  const step = Math.max(-1, ...notes.map((n) => BUMPS.indexOf(n.bump)));
  const cur = VERSION.exec(changelog);
  let head = changelog, block = "", rest = "", title;
  if (cur) {
    head = changelog.slice(0, cur.index);
    const after = changelog.slice(cur.index), next = after.slice(cur[0].length).search(/^## v/m);
    block = next < 0 ? after : after.slice(0, cur[0].length + next);
    rest = after.slice(block.length);
  } else if (head && !head.endsWith("\n\n")) head = `${head.trimEnd()}\n\n`;
  const v = cur ? cur.slice(1, 4).map(Number) : [0, 0, 0];
  if (step >= 0 || !cur) {
    const s = Math.max(step, 0);
    if (s === 2) { v[0]++; v[1] = v[2] = 0; } else if (s === 1) { v[1]++; v[2] = 0; } else v[2]++;
    rest = block + rest; block = ""; title = `## v${v.join(".")} - ${date}`;
  } else title = cur[0];
  const by = new Map(KINDS.map((k) => [k, []]));
  const add = (kind, item) => { const l = by.get(kind); if (!l.includes(item)) l.push(item); };
  if (block) {
    // A release block that was edited by hand and cannot be read is never rewritten.
    const old = parseNote("2000-01-01-block.md", block.slice(cur[0].length));
    const bad = old.problems.filter((p) => p !== "no entry");
    if (bad.length) throw new Error(`the top release block cannot be read: ${bad.join("; ")}`);
    for (const g of old.groups) for (const i of g.items) add(g.kind, i);
  }
  for (const n of notes) for (const g of n.groups) for (const i of g.items) add(g.kind, i);
  const out = [title, ""];
  for (const [k, items] of by) if (items.length) out.push(`### ${k}`, ...items, "");
  return { version: v.join("."), text: `${head}${out.join("\n")}${rest ? `\n${rest}` : ""}` };
}

function main([cmd, ...args]) {
  const fail = (m) => { console.error(m); process.exit(1); };
  const opt = {}, words = []; let kind = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--dry-run") opt.dry = true;
    else if (a.startsWith("--")) { const v = args[++i]; if (v === undefined) fail(`${a} needs a value`); if (a === "--kind") kind = v; else opt[a.slice(2)] = v; }
    else words.push([kind, a]);
  }
  const date = opt.date ?? new Date().toISOString().slice(0, 10);
  const names = existsSync(DIR) ? readdirSync(DIR).filter((f) => f !== "README.md" && !f.startsWith(".")).sort() : [];
  const notes = names.map((n) => parseNote(n, readFileSync(join(DIR, n), "utf8")));
  const bad = notes.flatMap((n) => n.problems.map((p) => `${DIR}/${n.name}: ${p}`));
  if (cmd === "new") {
    if (!words.length || words.some(([k]) => !k)) fail('usage: new --slug <slug> --kind <Kind> "<text>"');
    const name = `${date}-${opt.slug ?? ""}.md`, groups = new Map();
    for (const [k, t] of words) groups.set(k, [...(groups.get(k) ?? []), `- ${t.replace(/\n/g, "\n  ")}`]);
    const text = `${opt.bump ? `---\nbump: ${opt.bump}\n---\n` : ""}${[...groups].map(([k, l]) => `### ${k}\n${l.join("\n")}\n`).join("\n")}`;
    const p = parseNote(name, text).problems; if (p.length) fail(`not written: ${p.join("; ")}`);
    mkdirSync(DIR, { recursive: true });
    try { writeFileSync(join(DIR, name), text, { flag: "wx" }); } catch (e) { fail(e.code === "EEXIST" ? `${DIR}/${name} exists; choose another --slug` : e.message); }
    console.log(`${DIR}/${name}`);
  } else if (cmd === "check") { if (bad.length) fail(bad.join("\n")); console.log(`${notes.length} note(s) waiting, no problems`); }
  else if (cmd === "pr-check") {
    if (!opt.base) fail("give --base <ref>");
    const added = execFileSync("git", ["diff", "--name-only", "--diff-filter=A", "--no-renames", `${opt.base}...HEAD`, "--", DIR], { encoding: "utf8" }).split("\n").filter((f) => NAME.test(f.slice(DIR.length + 1)));
    if (!added.length) fail(`this change carries no release note: add one under ${DIR}/`);
    if (bad.length) fail(bad.join("\n"));
    console.log(`release note found: ${added[0]}`);
  } else if (cmd === "fold") {
    if (bad.length) fail(bad.join("\n"));
    if (!notes.length) return console.log("nothing to fold");
    let r; try { r = fold(existsSync(FILE) ? readFileSync(FILE, "utf8") : "# Changelog\n\n", notes, date); } catch (e) { fail(`not folded: ${e.message}`); }
    console.log(`${opt.dry ? "would fold" : "folded"} ${notes.length} note(s) into v${r.version}`);
    if (!opt.dry) { writeFileSync(FILE, r.text); for (const n of names) unlinkSync(join(DIR, n)); }
  } else fail("usage: notes.mjs new | check | pr-check | fold");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));

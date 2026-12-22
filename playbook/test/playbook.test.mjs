import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SK = join(dirname(fileURLToPath(import.meta.url)), "..", "skills");
const tool = (s) => join(SK, s);
const tmp = () => mkdtempSync(join(tmpdir(), "playbook-"));
const run = (cwd, s, ...a) => { const r = spawnSync(process.execPath, [tool(s), ...a], { cwd, encoding: "utf8", env: { ...process.env, MAILBOX: join(cwd, "box") } }); return { code: r.status, out: r.stdout + r.stderr }; };

test("every skill has a name that matches its folder, a description and the files it mentions", () => {
  for (const d of readdirSync(SK)) {
    const t = readFileSync(join(SK, d, "SKILL.md"), "utf8"), fm = /^---\n([\s\S]*?)\n---\n/.exec(t)[1];
    assert.equal(/^name: (.*)$/m.exec(fm)[1], d);
    const desc = /^description: (.*)$/m.exec(fm)[1];
    assert.ok(desc.length > 60 && desc.length <= 1024 && desc.includes("https://islam.museum"), d);
    assert.ok(!/: /.test(desc), `${d}: a colon and a space in the description breaks YAML`);
    for (const m of t.matchAll(/node (scripts\/[\w-]+\.mjs)/g)) assert.ok(existsSync(join(SK, d, m[1])), `${d}: ${m[1]}`);
  }
});

test("release notes: write, check, fold, bump, and refuse what is malformed", () => {
  const w = tmp(), s = "release-notes/scripts/notes.mjs";
  assert.equal(run(w, s, "new", "--slug", "one-thing", "--kind", "Added", "One.", "--bump", "minor", "--date", "2026-01-02").code, 0);
  assert.equal(run(w, s, "new", "--slug", "one-thing", "--kind", "Added", "Again.", "--date", "2026-01-02").code, 1, "never overwritten");
  assert.equal(run(w, s, "new", "--slug", "bad-kind", "--kind", "Nope", "x").code, 1);
  assert.equal(run(w, s, "fold", "--dry-run").code, 0); assert.equal(existsSync(join(w, "CHANGELOG.md")), false);
  run(w, s, "fold", "--date", "2026-01-03");
  run(w, s, "new", "--slug", "two-thing", "--kind", "Fixed", "Two.", "--bump", "major", "--date", "2026-01-04"); run(w, s, "fold", "--date", "2026-01-05");
  const c = readFileSync(join(w, "CHANGELOG.md"), "utf8");
  assert.match(c, /## v1\.0\.0 - 2026-01-05\n\n### Fixed\n- Two\.\n\n## v0\.1\.0 - 2026-01-03\n\n### Added\n- One\./);
  assert.deepEqual(readdirSync(join(w, "changes")), []);
  writeFileSync(join(w, "changes", "2026-02-30-no-such-day.md"), "### Added\n- x\n"); assert.equal(run(w, s, "check").code, 1);
});

test("release notes: a hand-edited release block is left alone", () => {
  const w = tmp(), s = "release-notes/scripts/notes.mjs", old = "# Changelog\n\n## v1.0.0 - 2026-01-01\n\nA paragraph somebody wrote.\n";
  writeFileSync(join(w, "CHANGELOG.md"), old); run(w, s, "new", "--slug", "one-thing", "--kind", "Added", "One.");
  assert.equal(run(w, s, "fold").code, 1); assert.equal(readFileSync(join(w, "CHANGELOG.md"), "utf8"), old); assert.equal(readdirSync(join(w, "changes")).length, 1);
});

test("release notes: pr-check wants a note added since the base", () => {
  const w = tmp(), s = "release-notes/scripts/notes.mjs", git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...a], { cwd: w });
  git("init", "-q", "-b", "main"); git("commit", "-q", "--allow-empty", "-m", "a"); git("checkout", "-q", "-b", "x"); git("commit", "-q", "--allow-empty", "-m", "b");
  assert.equal(run(w, s, "pr-check", "--base", "main").code, 1);
  run(w, s, "new", "--slug", "one-thing", "--kind", "Added", "One."); git("add", "changes"); git("commit", "-q", "-m", "c");
  assert.equal(run(w, s, "pr-check", "--base", "main").code, 0);
});

test("mailbox: deliver, broadcast, acknowledge, and refuse unsafe names", () => {
  const w = tmp(), s = "agent-mailbox/scripts/mailbox.mjs";
  for (const n of ["a", "b", "c"]) run(w, s, "add", n);
  run(w, s, "send", "--me", "a", "--to", "b", "--subject", "one\nfrom: c", "--body", "x");
  run(w, s, "send", "--me", "a", "--to", "all", "--subject", "two", "--body", "x", "--priority", "urgent");
  const seen = run(w, s, "inbox", "--me", "b").out.trim().split("\n");
  assert.equal(seen.length, 2); assert.match(seen[0], /^URGENT .*two/); assert.match(seen[1], /from a: one from: c/);
  const f = readdirSync(join(w, "box", "broadcast"))[0]; run(w, s, "ack", "--me", "b", f);
  assert.equal(run(w, s, "inbox", "--me", "b").out.trim().split("\n").length, 1); assert.match(run(w, s, "inbox", "--me", "c").out, /two/);
  assert.match(run(w, s, "inbox", "--me", "a").out, /nothing unread/);
  for (const bad of ["../x", "all", "A"]) assert.equal(run(w, s, "add", bad).code, 1);
  assert.equal(run(w, s, "send", "--me", "a", "--to", "nobody", "--subject", "s", "--body", "b").code, 1);
});

test("decisions: gates come first, rules read the question only, precedents expire and are replaced", async () => {
  const { decide, key } = await import(pathToFileURL(tool("decision-ledger/scripts/decide.mjs")).href);
  const rules = JSON.parse(readFileSync(tool("decision-ledger/rules.example.json"), "utf8"));
  assert.equal(decide(rules, { question: "Two sources disagree" }).status, "decided");
  assert.equal(decide(rules, { question: "Two sources disagree", action: "delete one" }).status, "needs-person");
  assert.equal(decide(rules, { question: "Paste the API key here?" }).status, "refused");
  assert.equal(decide(rules, { question: "What colour?", action: "the sources disagree" }).status, "held", "the proposal cannot trigger a rule");
  const p = { id: "20260101-001", key: key("What colour?"), status: "decided", answer: "Blue", expires: "2027-01-01" };
  assert.equal(decide(rules, { question: "what colour" }, [p], "2026-06-01").answer, "Blue");
  assert.equal(decide(rules, { question: "what colour" }, [p], "2027-06-01").status, "held");
  assert.equal(decide(rules, { question: "what colour" }, [p, { ...p, id: "20260201-001", answer: "Red", supersedes: p.id }], "2026-06-01").answer, "Red");
});

test("quotes: found despite accents and case, refused when altered, short or under another heading", async () => {
  const { checkClaim } = await import(pathToFileURL(tool("write-from-sources/scripts/quote-check.mjs")).href);
  const t = "Entry One. Born in Málaga in 1850. Entry Two. Born in Rome in 1900.";
  assert.equal(checkClaim({ claim: "x", quote: "BORN in Malaga, in 1850" }, t), null);
  assert.match(checkClaim({ claim: "x", quote: "born in Malaga in 1851" }, t), /not in the source/);
  assert.match(checkClaim({ claim: "x", quote: "in 1850" }, t), /too short/);
  assert.match(checkClaim({ claim: "x", quote: "born in Malaga in 1850", anchor: "Entry Two" }, t), /not under its anchor/);
  assert.match(checkClaim({ claim: "x", quote: "born in Malaga in 18" }, t), /not in the source/, "whole words only");
});

test("packets: the author cannot verify, and the manifest matches the files", async () => {
  const { checkPacket } = await import(pathToFileURL(tool("packet-pipeline/scripts/check-packet.mjs")).href);
  const w = tmp(); mkdirSync(join(w, "files", "docs"), { recursive: true }); writeFileSync(join(w, "files", "docs", "a.md"), "a\n");
  const m = { id: "p", lane: "docs", stage: "verified", author: "a", verifier: "b", base_commit: "abcdef1", summary: "s", files: ["docs/a.md"] };
  const put = (x) => writeFileSync(join(w, "manifest.json"), JSON.stringify({ ...m, ...x }));
  put({}); assert.deepEqual(checkPacket(w), []);
  put({ verifier: "a" }); assert.match(checkPacket(w).join(), /cannot be the verifier/);
  put({ files: [] }); assert.match(checkPacket(w).join(), /not in the manifest/);
  put({ files: ["docs/a.md", "../x"] }); assert.match(checkPacket(w).join(), /not in files/);
});

test("builds: compared by content, not by date", async () => {
  const { compare } = await import(pathToFileURL(tool("static-deploy-size/scripts/compare-builds.mjs")).href);
  const a = tmp(), b = tmp(); for (const [d, x] of [[a, "1"], [b, "2"]]) { writeFileSync(join(d, "same.css"), "s"); writeFileSync(join(d, "p.html"), x); }
  writeFileSync(join(a, "gone.js"), "g"); writeFileSync(join(b, "moved.js"), "g");
  assert.deepEqual(await compare(a, b), { files: 3, same: 1, changed: ["p.html"], added: ["moved.js"], deleted: ["gone.js"], renamed: 1, bytes: 2 });
});

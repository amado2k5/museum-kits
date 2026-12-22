#!/usr/bin/env node
// Agents from any vendor talk through Markdown files. No server, no network, no dependencies.
//   mailbox.mjs add <agent>
//   mailbox.mjs send --me a --to b|all --subject "..." --body "..." [--priority urgent] [--needs-reply] [--reply-to ID]
//   mailbox.mjs inbox --me b            unread, urgent first, broadcasts included
//   mailbox.mjs ack --me b <file>       you have read it: it moves to read/b/
//   mailbox.mjs status --me b --text "now, next, blocked"
//   mailbox.mjs who                     every agent's status and how old it is
// The folder is $MAILBOX, or ./.mailbox
import { existsSync, linkSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { randomBytes } from "node:crypto";

const ROOT = process.env.MAILBOX ?? ".mailbox";
const fail = (m) => { console.error(m); process.exit(1); };
const [cmd, ...args] = process.argv.slice(2);
const o = { priority: "normal" }, rest = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--needs-reply") o.needs = true;
  else if (a.startsWith("--")) { o[a.slice(2)] = args[++i] ?? fail(`${a} needs a value`); }
  else rest.push(a);
}
const safe = (n) => /^[a-z0-9][a-z0-9-]{0,30}$/.test(n ?? "") && n !== "all" ? n : fail(`not an agent name: ${n}`);
const dir = (...p) => { const d = join(ROOT, ...p); mkdirSync(d, { recursive: true }); return d; };
const known = () => existsSync(join(ROOT, "status")) ? readdirSync(join(ROOT, "status")).filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3)) : [];
const me = () => { const n = safe(o.me); return known().includes(n) ? n : fail(`${n} is not registered: run add ${n}`); };
const files = (d) => existsSync(d) ? readdirSync(d).filter((f) => f.endsWith(".md") && !f.startsWith(".")).sort() : [];
const line = (v) => String(v ?? "").replace(/[\r\n]+/g, " ").trim();
/** Written whole beside its place, then linked in: a reader never sees half a message, and none is overwritten. */
function put(d, name, text) { const t = join(d, `.${name}.${randomBytes(4).toString("hex")}`); writeFileSync(t, text); try { linkSync(t, join(d, name)); } finally { unlinkSync(t); } }
function unread(n) {
  const seen = new Set(files(join(ROOT, "read", n)));
  return [...files(join(ROOT, `to-${n}`)).map((f) => join(ROOT, `to-${n}`, f)), ...files(join(ROOT, "broadcast")).filter((f) => !seen.has(f)).map((f) => join(ROOT, "broadcast", f))]
    .map((path) => { const t = readFileSync(path, "utf8"), g = (k) => new RegExp(`^${k}: (.*)$`, "m").exec(t)?.[1] ?? ""; return { path, from: g("from"), subject: g("subject"), priority: g("priority"), needs: g("needs_reply") === "true" }; })
    .filter((m) => m.from !== n).sort((a, b) => (b.priority === "urgent") - (a.priority === "urgent"));
}

if (cmd === "add") { const n = safe(rest[0]); dir(`to-${n}`); dir("read", n); const s = join(dir("status"), `${n}.md`); if (!existsSync(s)) writeFileSync(s, "registered, no status yet\n"); console.log(`${n} can send and receive`); }
else if (cmd === "send") {
  const from = me(), to = o.to === "all" ? "all" : safe(o.to);
  if (to !== "all" && !known().includes(to)) fail(`${to} is not registered`);
  if (!["urgent", "normal", "fyi"].includes(o.priority)) fail("--priority is urgent, normal or fyi");
  if (!line(o.subject) || !o.body) fail("--subject and --body are required");
  const id = `${new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15)}-${from}-${randomBytes(3).toString("hex")}`;
  const text = `---\nfrom: ${from}\nto: ${to}\nid: ${id}\nsubject: ${line(o.subject)}\npriority: ${o.priority}\nneeds_reply: ${!!o.needs}\nin_reply_to: ${line(o["reply-to"])}\n---\n${o.body}\n`;
  put(dir(to === "all" ? "broadcast" : `to-${to}`), `${id}.md`, text); console.log(id);
} else if (cmd === "inbox") { const l = unread(me()); if (!l.length) console.log("nothing unread"); for (const m of l) console.log(`${m.priority === "urgent" ? "URGENT " : ""}${m.path}  from ${m.from}: ${m.subject}${m.needs ? "  (needs a reply)" : ""}`); }
else if (cmd === "ack") {
  const n = me(), f = basename(rest[0] ?? fail("give the file")), mine = join(ROOT, `to-${n}`, f), all = join(ROOT, "broadcast", f), done = join(dir("read", n), f);
  if (existsSync(mine)) renameSync(mine, done); else if (existsSync(all)) writeFileSync(done, readFileSync(all)); else fail(`no such message: ${f}`);
  console.log(`acknowledged ${f}`);
} else if (cmd === "status") { const n = me(); if (!o.text) fail("--text is required"); const s = join(dir("status"), `${n}.md`), t = `${s}.tmp`; writeFileSync(t, `${o.text}\n`); renameSync(t, s); console.log("status saved"); }
else if (cmd === "who") for (const n of known()) { const s = join(ROOT, "status", `${n}.md`); console.log(`${n}  ${Math.round((Date.now() - statSync(s).mtimeMs) / 60000)} min ago  ${line(readFileSync(s, "utf8"))}`); }
else fail("usage: mailbox.mjs add | send | inbox | ack | status | who");

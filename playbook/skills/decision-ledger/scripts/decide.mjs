#!/usr/bin/env node
// Fixed rules answer routine questions; anything else is held. No model is called and nothing is executed.
//   decide.mjs --rules rules.json --question "..." [--action "what the agent wants to do"] [--ledger decisions] [--write]
// Order: refuse -> ask a person -> rule -> an earlier decision on the same question -> hold.
// Gates read the question and the action. Rules read the question only, so wording in the proposal cannot steer them.
// Exit status: 0 decided, 2 needs a person or is held, 3 refused, 1 error.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const key = (q) => createHash("sha256").update(q.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()).digest("hex").slice(0, 16);
const hit = (r, t) => { if (!r.id || !r.match) throw new Error("every rule and gate needs id and match"); return new RegExp(r.match, "iu").test(t); };
export function decide(rules, { question, action = "" }, earlier = [], today = new Date().toISOString().slice(0, 10)) {
  const all = `${question}\n${action}`;
  for (const g of rules.refuse ?? []) if (hit(g, all)) return { status: "refused", by: g.id, answer: g.why };
  for (const g of rules.ask_person ?? []) if (hit(g, all)) return { status: "needs-person", by: g.id, answer: g.why };
  for (const r of rules.rules ?? []) if (hit(r, question)) return { status: "decided", by: r.id, answer: r.answer };
  const dead = new Set(earlier.map((d) => d.supersedes).filter(Boolean));
  const p = earlier.filter((d) => d.key === key(question) && d.status === "decided" && !dead.has(d.id) && (!d.expires || d.expires >= today)).sort((a, b) => a.id.localeCompare(b.id)).pop();
  if (p) return { status: "decided", by: p.id, answer: p.answer };
  return { status: "held", by: "default", answer: rules.default ?? "Keep the current state, log the question and take the next item." };
}
function main(args) {
  const o = { ledger: "decisions" };
  for (let i = 0; i < args.length; i++) { if (args[i] === "--write") o.write = true; else if (args[i].startsWith("--") && args[i + 1] !== undefined) o[args[i].slice(2)] = args[++i]; else throw new Error(`cannot read ${args[i]}`); }
  if (!o.rules || !o.question?.trim()) throw new Error('usage: decide.mjs --rules rules.json --question "..."');
  const old = existsSync(o.ledger) ? readdirSync(o.ledger).filter((f) => /^\d{8}-\d{3}\.json$/.test(f)).sort().map((f) => JSON.parse(readFileSync(join(o.ledger, f), "utf8"))) : [];
  const today = new Date().toISOString().slice(0, 10);
  const v = decide(JSON.parse(readFileSync(o.rules, "utf8")), o, old, today);
  console.log(JSON.stringify(v, null, 2));
  if (o.write) {
    mkdirSync(o.ledger, { recursive: true });
    const day = today.replaceAll("-", ""), expires = new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);
    for (let n = 1; ; n++) {
      const id = `${day}-${String(n).padStart(3, "0")}`;
      try { writeFileSync(join(o.ledger, `${id}.json`), `${JSON.stringify({ id, date: today, expires, key: key(o.question), question: o.question, action: o.action ?? "", ...v }, null, 2)}\n`, { flag: "wx" }); break; }
      catch (e) { if (e.code !== "EEXIST" || n > 998) throw e; }
    }
  }
  process.exitCode = { decided: 0, refused: 3 }[v.status] ?? 2;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { try { main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(1); } }

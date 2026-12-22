#!/usr/bin/env node
// Is every quoted fact really in its source text?   quote-check.mjs claims.json [more.json]
// claims.json: { "claims": [ { "claim": "...", "text_file": "sources/a.txt", "quote": "...", "anchor": "optional heading" } ] }
// text_file is relative to claims.json. Case, accents, punctuation and spacing are ignored.
// With an anchor, the quote must follow it within 12,000 characters: the same words in a neighbouring entry do not count.
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const norm = (s) => String(s ?? "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export function checkClaim(c, text) {
  const q = norm(c.quote), t = ` ${norm(text)} `;
  if (!norm(c.claim)) return "no claim";
  if (q.split(" ").length < 4) return "the quote is under four words: too short to prove anything";
  const inText = (hay) => hay.includes(` ${q} `);
  if (c.anchor === undefined) return inText(t) ? null : "the quote is not in the source";
  const a = norm(c.anchor); if (!a) return "the anchor is empty";
  let at = -1, seen = false;
  while ((at = t.indexOf(` ${a} `, at + 1)) >= 0) { seen = true; if (inText(t.slice(at, at + 12000))) return null; }
  if (!seen) return "the anchor is not in the source";
  return inText(t) ? "the quote is in the source, but not under its anchor" : "the quote is not in the source";
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const list = process.argv.slice(2); let bad = 0, n = 0;
  if (!list.length) { console.error("usage: quote-check.mjs claims.json"); process.exit(1); }
  for (const f of list) {
    const { claims } = JSON.parse(readFileSync(f, "utf8"));
    if (!Array.isArray(claims) || !claims.length) { console.log(`FAIL ${f}: no claims`); bad++; continue; }
    for (const [i, c] of claims.entries()) {
      n++; const p = c.text_file ? resolve(dirname(f), c.text_file) : null;
      const why = !p ? "no text_file" : !existsSync(p) ? `cannot read ${c.text_file}` : checkClaim(c, readFileSync(p, "utf8"));
      if (why) { bad++; console.log(`FAIL ${f} claim ${i + 1}: ${why}\n     ${c.claim ?? ""}`); }
    }
  }
  console.log(`${n} claim(s), ${bad} problem(s)`); process.exit(bad ? 1 : 0);
}

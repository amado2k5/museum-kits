// Finds the passages of a site that answer a question and shows them as they are written. It calls no AI model, writes no
// text of its own, and says so when it finds nothing. It runs in the browser, in Node and in a worker, from the same files.
//   question -> its words -> the passages they matter most in -> those read in full and ranked -> an answer, a lead, or none
import { hash, reader, sentences } from "./text.js";
const TYPES = [["compare", /\b(differences?|differs?|compare|comparison|versus|vs)\b/], ["who", /^(who|whom|whose)\b/], ["when", /^(when|(what|which) (year|date))\b/], ["where", /^where\b/], ["why", /^why\b|\breasons? (for|why)\b/], ["count", /^how (many|much|long|old|often|big|large)\b/], ["how", /^how\b/], ["what", /^(what|define|explain|describe)\b/]];
/** Words that show a passage gives the kind of answer asked for. */
const CUES = { why: /\b(because|since|reason|therefore|in order to|so that|purpose|due to)\b/i, when: /\b(\d{4}|century|year|month|day)\b/i, count: /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|dozen|hundred|thousand|once|twice)\b/i, how: /\b(by|first|then|run|use|set|add|open|click|steps?|install|create)\b|`/i, where: /\b(in|at|near|under|folder|directory|page|located)\b/i };

/** @param load a function that returns a file of the index as JSON: load("ask.json"), load("<index>/t/3.json") */
export function createEngine(load) {
  let ready; const files = new Map();
  const file = (f) => { if (!files.has(f)) { if (files.size > 400) files.delete(files.keys().next().value); files.set(f, load(f).catch((e) => { files.delete(f); throw e; })); } return files.get(f); };
  const open = () => (ready ??= load("ask.json").then((m) => { if (m.format !== "museum-kits.ask" || m.version !== 1) throw new Error("this index was made by another version"); const r = reader(m), same = new Map(); for (const g of m.same ?? []) for (const a of g) for (const b of g) { const k = r.terms(a), v = r.terms(b); if (a !== b && k.length === 1) for (const t of v) if (t !== k[0]) (same.get(k[0]) ?? same.set(k[0], new Set()).get(k[0])).add(t); } return { m, r, same, light: new Set((m.light ?? []).flatMap(r.terms)) }; }).catch((e) => { ready = undefined; throw e; }));

  async function ask(question, { most = 5 } = {}) {
    const { m, r, same, light } = await open(), s = r.words(question).join(" "), type = r.english ? TYPES.find(([, re]) => re.test(s))?.[0] ?? "topic" : "topic", none = { question, found: false, confidence: "none", type, passages: [], unknown: [], nearest: [] };
    const asked = r.english ? r.words(question).join(" ").replace(/^how (long|old|often|big|large|far) /, "how ") : question, own = [...new Set(r.terms(asked))].slice(0, 24); if (!own.length) return none;
    const define = /^(what|who) (is|are|was|were)\b|^(define|explain|describe|tell me about)\b/.test(s) || (type === "topic" && own.length <= 3);

    // ---- by words: how rare each is, and where it matters most
    const weight = new Map(own.map((t) => [t, 1])); for (const t of own) for (const x of same.get(t) ?? []) if (!weight.has(x)) weight.set(x, 0.45);
    const T = new Map(), by = Map.groupBy ? Map.groupBy(weight.keys(), (t) => hash(t) % m.shards) : [...weight.keys()].reduce((o, t) => { const k = hash(t) % m.shards; return (o.get(k) ?? o.set(k, []).get(k)).push(t), o; }, new Map());
    await Promise.all([...by].map(async ([k, ts]) => { const j = await file(`${m.index}/t/${k}.json`); for (const t of ts) if (Object.hasOwn(j, t)) T.set(t, j[t]); }));
    const idf = (t) => Math.log(1 + (m.passages - (T.get(t)?.[0] ?? 0) + 0.5) / ((T.get(t)?.[0] ?? 0) + 0.5)) * (light.has(t) && own.length > 1 ? 0.5 : 1), total = own.reduce((a, t) => a + idf(t), 0) || 1;
    const known = (t) => T.has(t) || [...(same.get(t) ?? [])].some((x) => T.has(x)), unknown = own.filter((t) => !known(t)), first = new Map();
    for (const [t, w] of weight) { const e = T.get(t); if (!e) continue; let p = 0; for (let i = 0; i < e[1].length; i++) { p += e[1][i]; first.set(p, (first.get(p) ?? 0) + (w * idf(t) * e[2][i]) / 255); } }
    const best = [...first].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 40); const spell = (t) => r.words(question).find((w) => r.terms(w)[0] === t) ?? t; if (!best.length) return { ...none, unknown: unknown.map(spell) };

    // ---- read the best in full, and rank
    const cand = await Promise.all(best.map(async ([i, base]) => ({ i, base: base / total, ...(await file(`${m.index}/p/${Math.floor(i / m.per)}.json`))[i % m.per] }))), has = (set, t) => (set.has(t) ? 1 : [...(same.get(t) ?? [])].some((x) => set.has(x)) ? 0.7 : 0), part = (set) => own.reduce((a, t) => a + idf(t) * has(set, t), 0) / total;
    for (const c of cand) {
      const body = r.terms(c.x), title = new Set(r.terms(c.t)), head = new Set(r.terms(c.h)), all = new Set([...body, ...title, ...head]), q = /[?？؟]\s*$/.test(c.h) ? head : c.h ? null : /[?？؟]\s*$/.test(c.t) ? title : null;
      c.cover = part(all); const back = (set) => (set.size ? [...set].reduce((a, t) => a + (own.includes(t) || own.some((o) => same.get(o)?.has(t)) ? 1 : 0), 0) / set.size : 0);
      c.asked = q ? part(q) * (0.35 + 0.65 * back(q)) : 0;      // a heading that asks nearly the same question
      const pos = []; body.forEach((t, k) => { if (own.includes(t)) pos.push([k, t]); }); let near = 0; for (let k = 0; k < pos.length; k++) { const w = new Set(); for (let j = k; j < pos.length && pos[j][0] - pos[k][0] < 14; j++) w.add(pos[j][1]); near = Math.max(near, w.size); }
      c.near = near / own.length;
      c.score = c.cover + 0.45 * part(new Set(body)) + 0.6 * c.base + 1.25 * c.asked ** 1.5 + 0.3 * c.near + 0.4 * back(title) * part(title) ** 0.5 + 0.35 * back(head) * part(head) ** 0.5 + (define && c.o ? 0.3 * back(title) : 0) + (CUES[type]?.test(c.x) ? 0.1 : 0);
    }
    cand.sort((a, b) => b.score - a.score || a.i - b.i);

    // ---- is it an answer? A rare word of the question that the best passage does not have means it is about something else.
    const top = cand[0], heavy = own.reduce((a, t) => (idf(t) > idf(a) ? t : a), own[0]), rare = m.passages > 60 ? own.filter((t) => idf(t) > Math.log(m.passages) - 0.7 || t === heavy) : [heavy], inTop = new Set(r.terms(`${top.x} ${top.t} ${top.h}`)), lost = rare.filter((t) => !has(inTop, t)).reduce((a, t) => a + idf(t), 0) / total;
    // Sure means: one sentence, with its heading, holds nearly the whole question, or a heading asks it. A page that only
    // shares the words is a lead, and is called one.
    const one = Math.max(0, ...sentences(top.x).map((x) => part(new Set(r.terms(`${x} ${top.h}`))))), titled = part(new Set(r.terms(`${top.t} ${top.h}`)));
    const confidence = !unknown.length && !lost && (top.asked > 0.72 || (one > 0.85 && titled > 0.3 && (own.length > 1 || titled > 0.9))) ? "high" : top.cover > (lost ? 0.62 : 0.5) && lost < 0.34 && unknown.length < own.length / 2 ? "partial" : "none";
    const passages = [], page = new Map(), seen = [];
    if (confidence !== "none") for (const c of cand) {
      if (passages.length >= most || (passages.length && c.score < top.score * 0.6)) break; if ((page.get(c.u) ?? 0) >= 2) continue;
      const set = new Set(r.terms(c.x)); if (seen.some((o) => [...set].filter((t) => o.has(t)).length / Math.max(1, Math.min(set.size, o.size)) > 0.8)) continue; seen.push(set); page.set(c.u, (page.get(c.u) ?? 0) + 1);
      const list = sentences(c.x), mark = list.map((x, k) => { const t = new Set(r.terms(x)); let n = k ? 0 : 0.4; for (const o of own) n += idf(o) * has(t, o); return n + (CUES[type]?.test(x) && n > 0.5 ? 0.5 : 0); }), k = mark.indexOf(Math.max(...mark));
      passages.push({ title: c.t, heading: c.h, url: c.u + (c.a ? `#${c.a}` : ""), text: c.x, sentences: list, key: list.length > 1 && mark[k] > 0.5 ? k : -1, score: Math.round(c.score * 100) / 100 });
    }
    return { question, found: confidence !== "none", confidence, type, passages, unknown: unknown.map(spell), nearest: confidence === "none" ? cand.filter((c, i) => c.cover > 0.4 && cand.findIndex((d) => d.u === c.u) === i).slice(0, 3).map((c) => ({ title: c.t, url: c.u })) : [], ranked: cand.map((c) => c.u) };
  }
  /** Every passage of one page, in order. */
  async function read(url) { const { m } = await open(), at = (await file(`${m.index}/pages.json`))[url.split("#")[0]]; if (!at) return null; const out = []; for (let i = at[0]; i < at[1]; i++) { const c = (await file(`${m.index}/p/${Math.floor(i / m.per)}.json`))[i % m.per]; out.push({ heading: c.h, text: c.x, title: c.t }); } return { url: url.split("#")[0], title: out[0]?.title, sections: out.map(({ heading, text }) => ({ heading, text })) }; }
  return { ask, read, open: () => open().then((x) => x.m) };
}

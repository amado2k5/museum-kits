// How text becomes terms. The index builder and the reader's browser run this same file, so a word in a question always
// meets the word as it was indexed. No imports and no data files.
const STOP_EN = ("a an the and or but if of in on at to for from by with about into over after before between through during as is are was were be been being am do does did doing done have has had having " +
  "i me my we us our you your he him his she her hers it its they them their this that these those there here what which who whom whose when where why how can could will would shall should may might must " +
  "much many not no nor so than too very just also any some such only own same more most other each few both all please tell explain describe give know want like mean means meaning called call say says said let get got whats whos wheres hows im ive s t").split(" ");
/** Lower case, no accents, every script kept. "TypeScript's" is typescript; "C++" and "C#" stay themselves. */
export const normalize = (s) => String(s ?? "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/['’](s)\b/g, "").replace(/['’ʼ`]/g, "").replace(/(^|[^\p{L}\p{N}])([cfj])(\+\+|#)(?![\p{L}\p{N}])/gu, (_, a, c, x) => `${a}${c}${x === "#" ? "sharp" : "plusplus"}`).replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// ---- The Porter stemmer (M. F. Porter, 1980), so that "installed", "installs" and "installing" meet. ----
const isC = (w, i) => ("aeiou".includes(w[i]) ? false : w[i] === "y" ? i === 0 || !isC(w, i - 1) : true);
const measure = (w) => { let m = 0, i = 0; const n = w.length; while (i < n && isC(w, i)) i++; while (i < n) { while (i < n && !isC(w, i)) i++; if (i >= n) break; m++; while (i < n && isC(w, i)) i++; } return m; };
const hasV = (w) => { for (let i = 0; i < w.length; i++) if (!isC(w, i)) return true; return false; };
const dbl = (w) => w.length > 1 && w.at(-1) === w.at(-2) && isC(w, w.length - 1);
const cvc = (w) => { const n = w.length; return n > 2 && isC(w, n - 1) && !isC(w, n - 2) && isC(w, n - 3) && !"wxy".includes(w[n - 1]); };
const S2 = [["ational", "ate"], ["tional", "tion"], ["enci", "ence"], ["anci", "ance"], ["izer", "ize"], ["abli", "able"], ["alli", "al"], ["entli", "ent"], ["eli", "e"], ["ousli", "ous"], ["ization", "ize"], ["ation", "ate"], ["ator", "ate"], ["alism", "al"], ["iveness", "ive"], ["fulness", "ful"], ["ousness", "ous"], ["aliti", "al"], ["iviti", "ive"], ["biliti", "ble"]];
const S3 = [["icate", "ic"], ["ative", ""], ["alize", "al"], ["iciti", "ic"], ["ical", "ic"], ["ful", ""], ["ness", ""]];
const S4 = ["ement", "ance", "ence", "able", "ible", "ment", "ant", "ent", "ism", "ate", "iti", "ous", "ive", "ize", "al", "er", "ic", "ou"];
const cache = new Map();
export function stem(word) {
  if (word.length < 4 || !/^[a-z]+$/.test(word)) return word;
  const hit = cache.get(word); if (hit) return hit;
  let w = word;
  if (w.endsWith("sses") || w.endsWith("ies")) w = w.slice(0, -2); else if (!w.endsWith("ss") && w.endsWith("s")) w = w.slice(0, -1);
  if (w.endsWith("eed")) { if (measure(w.slice(0, -3)) > 0) w = w.slice(0, -1); }
  else { const cut = w.endsWith("ed") && hasV(w.slice(0, -2)) ? w.slice(0, -2) : w.endsWith("ing") && hasV(w.slice(0, -3)) ? w.slice(0, -3) : null; if (cut !== null) { w = cut; if (/(at|bl|iz)$/.test(w)) w += "e"; else if (dbl(w) && !/[lsz]$/.test(w)) w = w.slice(0, -1); else if (measure(w) === 1 && cvc(w)) w += "e"; } }
  if (w.endsWith("y") && hasV(w.slice(0, -1))) w = `${w.slice(0, -1)}i`;
  for (const list of [S2, S3]) for (const [a, b] of list) if (w.endsWith(a)) { const st = w.slice(0, -a.length); if (measure(st) > 0) w = st + b; break; }
  { const a = S4.find((x) => w.endsWith(x)); if (a) { const st = w.slice(0, -a.length); if (measure(st) > 1) w = st; } else if (/[st]ion$/.test(w) && measure(w.slice(0, -3)) > 1) w = w.slice(0, -3); }
  if (w.endsWith("e")) { const st = w.slice(0, -1); if (measure(st) > 1 || (measure(st) === 1 && !cvc(st))) w = st; }
  if (measure(w) > 1 && dbl(w) && w.endsWith("l")) w = w.slice(0, -1);
  if (cache.size > 200000) cache.clear(); cache.set(word, w); return w;
}

/** Turns text into terms the way a site's settings ask for: { lang, stop, spellings: { colour: "color" } }. */
export function reader({ lang = "en", stop, spellings = {} } = {}) {
  const english = lang.split("-")[0] === "en", out = new Set((stop ?? (english ? STOP_EN : [])).map(normalize)), same = new Map(Object.entries(spellings).map(([a, b]) => [normalize(a), normalize(b)]));
  const words = (s) => { const n = normalize(s); return n ? n.split(" ").map((w) => same.get(w) ?? w) : []; };
  // Chinese, Japanese and Thai are written without spaces: pairs of letters stand in for words
  const cut = (w) => (/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]/u.test(w) && w.length > 2 ? [...w].slice(0, -1).map((c, i) => c + [...w][i + 1]) : [w]);
  const terms = (s) => words(s).flatMap(cut).filter((w) => !out.has(w)).map((w) => (english ? stem(w) : w));
  return { words, terms, english };
}
/** FNV-1a: which file a term is kept in. */
export function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const ABBR = /(?:\b(?:Fig|Vol|No|Dr|Mr|Mrs|Ms|St|vol|no|p|pp|ed|ca|c|fig|e\.g|i\.e|cf|etc|vs|v)|\b[A-Z])\.$/;
export function sentences(s) {
  const out = []; let cur = "";
  for (const part of String(s).split(/(?<=[.!?。！？؟][”’")\]]*)\s+(?=[\p{Lu}\p{Lo}\p{N}"“‘(\[`])|\n+/u)) { if (!part) continue; cur = cur ? `${cur} ${part}` : part; if (ABBR.test(cur)) continue; out.push(cur.trim()); cur = ""; }
  if (cur.trim()) out.push(cur.trim()); return out;
}

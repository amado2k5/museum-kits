// The drawing kit: small maths, colour, SVG markup and shapes. Everything returns a string or a number and touches no page.
export const TAU = Math.PI * 2;
const rgbCache = {};

export function c01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
/** Keep v between a and b. */
export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
/** Where p stands between a and b, as 0 to 1. */
export function seg(p, a, b) { return c01((p - a) / (b - a)); }
/** Ease in and out. */
export function io(t) { return t * t * (3 - 2 * t); }
/** Ease out. */
export function out(t) { return 1 - Math.pow(1 - t, 3); }
/** Ease in. */
export function inn(t) { return t * t * t; }
/** One decimal: keeps the markup short. */
export function f(n) { return Math.round(n * 10) / 10; }
/** Seeded random numbers: a drawing is the same on every visit. */
export function rng(seed) {
  var s = (seed >>> 0) || 1;
  return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function rgb(h) { var v = rgbCache[h]; if (!v) { var n = parseInt(h.slice(1), 16); v = rgbCache[h] = [n >> 16, (n >> 8) & 255, n & 255]; } return v; }
export function mixv(a, b, t) { var x = rgb(a), y = rgb(b); return [Math.round(lerp(x[0], y[0], t)), Math.round(lerp(x[1], y[1], t)), Math.round(lerp(x[2], y[2], t))]; }
/** Mix two #rrggbb colours. */
export function mix(a, b, t) { var v = mixv(a, b, c01(t)); return "#" + ((1 << 24) + (v[0] << 16) + (v[1] << 8) + v[2]).toString(16).slice(1); }
/** A colour along stops [[0, "#..."], [1, "#..."]]. */
export function ramp(stops, t) {
  for (var i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  return stops[stops.length - 1][1];
}
/** path */
export function P(dd, fill, extra) { return '<path d="' + dd + '" fill="' + (fill || "none") + '"' + (extra ? " " + extra : "") + "/>"; }
/** rect */
export function R(x, y, ww, hh, fill, extra) { return '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(ww) + '" height="' + f(hh) + '" fill="' + (fill || "none") + '"' + (extra ? " " + extra : "") + "/>"; }
/** circle */
export function Ci(cx, cy, r, fill, extra) { return '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(r) + '" fill="' + (fill || "none") + '"' + (extra ? " " + extra : "") + "/>"; }
/** line */
export function Ln(x1, y1, x2, y2, col, sw, extra) { return '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" stroke="' + col + '" stroke-width="' + (sw || 1) + '" stroke-linecap="round"' + (extra ? " " + extra : "") + "/>"; }
/** group */
export function G(inner, tr, extra) { return "<g" + (tr ? ' transform="' + tr + '"' : "") + (extra ? " " + extra : "") + ">" + inner + "</g>"; }
/** stroke attributes */
export function St(col, sw, extra) { return 'stroke="' + col + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round"' + (extra ? " " + extra : ""); }
/** transform: place, scale, turn */
export function at(x, y, s, r) { return "translate(" + f(x) + " " + f(y) + ")" + (r ? " rotate(" + f(r) + ")" : "") + (s != null && s !== 1 ? " scale(" + (Math.round(s * 1000) / 1000) + ")" : ""); }
/** A star of n points, as path data. */
export function star(cx, cy, n, Ro, ri, rot) {
  var s = "", a0 = (rot || 0) - Math.PI / 2, i, a, rad;
  for (i = 0; i < n * 2; i++) { a = a0 + i * Math.PI / n; rad = i % 2 ? ri : Ro; s += (i ? "L" : "M") + f(cx + Math.cos(a) * rad) + " " + f(cy + Math.sin(a) * rad); }
  return s + "Z";
}
/** The eight-point star made of two squares. */
export function khatim(cx, cy, Ro, rot) { return star(cx, cy, 8, Ro, Ro * 0.7654, rot); }
/** An opening closed along the floor: horseshoe, round, foil, ogee or pointed. */
export function arch(cx, by, wd, h, kind) {
  var x0 = cx - wd / 2, x1 = cx + wd / 2, ay = by - h, r, sy, rise, s, i, n, a, px, py, cr;
  if (kind === "horseshoe") {
    r = wd * 0.56; sy = ay + r + Math.sqrt(r * r - wd * wd / 4);
    return "M" + f(x0) + " " + f(by) + "V" + f(sy) + "A" + f(r) + " " + f(r) + " 0 1 1 " + f(x1) + " " + f(sy) + "V" + f(by) + "Z";
  }
  if (kind === "round") {
    r = wd / 2; sy = ay + r;
    return "M" + f(x0) + " " + f(by) + "V" + f(sy) + "A" + f(r) + " " + f(r) + " 0 0 1 " + f(x1) + " " + f(sy) + "V" + f(by) + "Z";
  }
  if (kind === "foil") {
    r = wd / 2; sy = ay + r; n = 7; s = "M" + f(x0) + " " + f(by) + "V" + f(sy);
    cr = r * Math.sin(Math.PI / (2 * n)) * 1.04;
    for (i = 1; i <= n; i++) { a = Math.PI - i * Math.PI / n; px = cx + Math.cos(a) * r; py = sy - Math.sin(a) * r; s += "A" + f(cr) + " " + f(cr) + " 0 0 1 " + f(px) + " " + f(py); }
    return s + "V" + f(by) + "Z";
  }
  if (kind === "ogee") {
    rise = Math.min(h * 0.62, wd * 0.95); sy = ay + rise;
    return "M" + f(x0) + " " + f(by) + "V" + f(sy) + "C" + f(x0) + " " + f(sy - rise * 0.52) + " " + f(cx - wd * 0.07) + " " + f(ay + rise * 0.4) + " " + f(cx) + " " + f(ay) +
      "C" + f(cx + wd * 0.07) + " " + f(ay + rise * 0.4) + " " + f(x1) + " " + f(sy - rise * 0.52) + " " + f(x1) + " " + f(sy) + "V" + f(by) + "Z";
  }
  rise = Math.min(h * 0.6, wd * 0.84); sy = ay + rise;
  return "M" + f(x0) + " " + f(by) + "V" + f(sy) + "C" + f(x0) + " " + f(sy - rise * 0.6) + " " + f(cx - wd * 0.2) + " " + f(ay + rise * 0.15) + " " + f(cx) + " " + f(ay) +
    "C" + f(cx + wd * 0.2) + " " + f(ay + rise * 0.15) + " " + f(x1) + " " + f(sy - rise * 0.6) + " " + f(x1) + " " + f(sy) + "V" + f(by) + "Z";
}
/** onion, point or round. */
export function dome(cx, by, wd, h, kind) {
  var x0 = cx - wd / 2, x1 = cx + wd / 2, ay = by - h;
  if (kind === "onion") return "M" + f(x0 + wd * 0.06) + " " + f(by) + "C" + f(x0 - wd * 0.14) + " " + f(by - h * 0.42) + " " + f(cx - wd * 0.2) + " " + f(by - h * 0.7) + " " + f(cx) + " " + f(ay) +
    "C" + f(cx + wd * 0.2) + " " + f(by - h * 0.7) + " " + f(x1 + wd * 0.14) + " " + f(by - h * 0.42) + " " + f(x1 - wd * 0.06) + " " + f(by) + "Z";
  if (kind === "point") return "M" + f(x0) + " " + f(by) + "C" + f(x0) + " " + f(by - h * 0.62) + " " + f(cx - wd * 0.16) + " " + f(by - h * 0.9) + " " + f(cx) + " " + f(ay) +
    "C" + f(cx + wd * 0.16) + " " + f(by - h * 0.9) + " " + f(x1) + " " + f(by - h * 0.62) + " " + f(x1) + " " + f(by) + "Z";
  return "M" + f(x0) + " " + f(by) + "C" + f(x0) + " " + f(by - h * 0.78) + " " + f(cx - wd * 0.3) + " " + f(ay) + " " + f(cx) + " " + f(ay) +
    "C" + f(cx + wd * 0.3) + " " + f(ay) + " " + f(x1) + " " + f(by - h * 0.78) + " " + f(x1) + " " + f(by) + "Z";
}
/** Crescent path data. */
export function crescentD(cx, cy, r) {
  var a = 0.96, tx = cx + r * Math.cos(a), dy = r * Math.sin(a), r2 = r * 0.84;
  return "M" + f(tx) + " " + f(cy - dy) + "A" + f(r) + " " + f(r) + " 0 1 0 " + f(tx) + " " + f(cy + dy) + "A" + f(r2) + " " + f(r2) + " 0 1 1 " + f(tx) + " " + f(cy - dy) + "Z";
}
export function crescent(cx, cy, r, fill, rot) { return P(crescentD(cx, cy, r), fill, 'transform="rotate(' + (rot == null ? -35 : rot) + " " + f(cx) + " " + f(cy) + ')"'); }
export function palm(x, by, h, lean, fill) {
  var tx = x + lean * h * 0.22, ty = by - h, L = h * 0.42, s, i, a, ex, ey;
  s = P("M" + f(x) + " " + f(by) + "Q" + f(x + lean * h * 0.04) + " " + f(by - h * 0.5) + " " + f(tx) + " " + f(ty), "none", St(fill, f(h * 0.04)));
  var ang = [-172, -150, -122, -96, -84, -58, -30, -8];
  for (i = 0; i < ang.length; i++) { a = ang[i] * Math.PI / 180; ex = tx + Math.cos(a) * L; ey = ty + Math.sin(a) * L * 0.55 + L * 0.38;
    s += P("M" + f(tx) + " " + f(ty) + "Q" + f(tx + Math.cos(a) * L * 0.62) + " " + f(ty + Math.sin(a) * L * 0.62 - L * 0.16) + " " + f(ex) + " " + f(ey), "none", St(fill, f(h * 0.03))); }
  return s;
}
export function cypress(x, by, h, fill) { var wd = h * 0.2; return P("M" + f(x) + " " + f(by - h) + "C" + f(x + wd * 0.9) + " " + f(by - h * 0.55) + " " + f(x + wd * 0.7) + " " + f(by - h * 0.12) + " " + f(x) + " " + f(by) + "C" + f(x - wd * 0.7) + " " + f(by - h * 0.12) + " " + f(x - wd * 0.9) + " " + f(by - h * 0.55) + " " + f(x) + " " + f(by - h) + "Z", fill); }
/** A line of hills, closed at `base`. */
export function ridge(W, y, amp, seed, base, n) {
  var r = rng(seed), a = r() * TAU, b = r() * TAU, c = r() * TAU, s = "M0 " + f(base), i, x;
  n = n || 56;
  for (i = 0; i <= n; i++) { x = W * i / n; s += "L" + f(x) + " " + f(y + amp * (0.55 * Math.sin(x / W * TAU * 1.1 + a) + 0.3 * Math.sin(x / W * TAU * 2.6 + b) + 0.15 * Math.sin(x / W * TAU * 5.3 + c))); }
  return s + "L" + f(W) + " " + f(base) + "Z";
}
export function stars(W, H, n, seed, col) {
  var r = rng(seed), s = "", i, big;
  for (i = 0; i < n; i++) { big = r() > 0.86; s += '<circle class="' + (r() > 0.55 ? "ss-twinkle" : "") + '" cx="' + f(r() * W) + '" cy="' + f(r() * H) + '" r="' + (big ? f(1.6 + r() * 1.3) : f(0.6 + r() * 0.9)) + '" fill="' + (col || "#f9f8f6") + '" opacity="' + f(0.45 + r() * 0.55) + '"/>'; }
  return s;
}
export function cloud(cx, cy, wd, fill, extra) { var h = wd * 0.26; return P("M" + f(cx - wd / 2) + " " + f(cy) + "a" + f(h * 0.7) + " " + f(h * 0.7) + " 0 0 1 " + f(wd * 0.2) + " " + f(-h * 0.7) + "a" + f(h) + " " + f(h) + " 0 0 1 " + f(wd * 0.36) + " " + f(-h * 0.25) + "a" + f(h * 0.8) + " " + f(h * 0.8) + " 0 0 1 " + f(wd * 0.34) + " " + f(h * 0.4) + "a" + f(h * 0.5) + " " + f(h * 0.5) + " 0 0 1 " + f(wd * 0.1) + " " + f(h * 0.55) + "Z", fill, extra); }
/** A hanging lantern. */
export function lamp(cx, top, cy, s, body, glow) {
  return Ln(cx, top, cx, cy - 26 * s, body, Math.max(0.8, 1.4 * s)) + Ci(cx, cy + 2 * s, 34 * s, glow, 'opacity=".22"') + Ci(cx, cy + 2 * s, 17 * s, glow, 'opacity=".45"') +
    P("M" + f(cx - 7 * s) + " " + f(cy - 26 * s) + "h" + f(14 * s) + "l" + f(4 * s) + " " + f(8 * s) + "c" + f(13 * s) + " " + f(8 * s) + " " + f(11 * s) + " " + f(26 * s) + " " + f(-2 * s) + " " + f(34 * s) + "l" + f(4 * s) + " " + f(9 * s) + "h" + f(-26 * s) + "l" + f(4 * s) + " " + f(-9 * s) + "c" + f(-13 * s) + " " + f(-8 * s) + " " + f(-15 * s) + " " + f(-26 * s) + " " + f(-2 * s) + " " + f(-34 * s) + "Z", body) +
    Ci(cx, cy + 2 * s, 5.5 * s, glow);
}
/** A small sailing boat. */
export function dhow(cx, cy, s, hull, sail) {
  return G(P("M-70 0C-52 26 40 30 78 -6L60 2C20 12-30 10-70 0Z", hull) + P("M-58 6C-30 22 34 24 66 2 40 30-40 30-58 6Z", hull) + Ln(-6, 6, -2, -92, hull, 3.5) + P("M-2 -92C40 -70 62 -36 70 -8L-40 -4C-20 -34-8 -62-2 -92Z", sail) + Ln(-44, -2, 72, -10, hull, 2.5), at(cx, cy, s));
}

/** A pole with a ball on it, for the top of a roof. */
export function finial(cx, y, h, fill) { return Ln(cx, y, cx, y - h * 0.8, fill, Math.max(1, h * 0.09)) + Ci(cx, y - h * 0.86, h * 0.13, fill); }
/** A tower drawn up from (x, by): "spire", "flat", "dome" or "clock". */
export function tower(x, by, wd, h, kind, fill, lit) {
  const t = by - h, s = R(x - wd / 2, t, wd, h, fill) + R(x - wd * 0.62, t - wd * 0.12, wd * 1.24, wd * 0.24, fill);
  if (kind === "spire") return s + P("M" + f(x - wd * 0.62) + " " + f(t) + "L" + f(x) + " " + f(t - wd * 2) + "L" + f(x + wd * 0.62) + " " + f(t) + "Z", fill);
  if (kind === "dome") return s + P(dome(x, t, wd * 1.1, wd * 0.7, "round"), fill) + finial(x, t - wd * 0.66, wd * 0.5, fill);
  if (kind === "clock") return s + P("M" + f(x - wd * 0.62) + " " + f(t) + "L" + f(x) + " " + f(t - wd * 1.1) + "L" + f(x + wd * 0.62) + " " + f(t) + "Z", fill) + finial(x, t - wd * 1.05, wd * 0.4, fill) + (lit ? Ci(x, t + wd * 0.62, wd * 0.32, lit) : "");
  return s + R(x - wd * 0.62, t - wd * 0.34, wd * 0.3, wd * 0.24, fill) + R(x - wd * 0.15, t - wd * 0.34, wd * 0.3, wd * 0.24, fill) + R(x + wd * 0.32, t - wd * 0.34, wd * 0.3, wd * 0.24, fill);
}
/** A town along a base line. Returns the walls and, apart from them, the windows, so that a scene can light them. */
export function town(W, by, seed, o) {
  const r = rng(seed), sc = o.scale || 1, fill = o.fill, lit = o.lit || "#e3c27a"; let x = -40, body = "", win = "";
  function windows(x0, y0, ww, hh) {
    const cols = Math.max(1, Math.floor(ww / (24 * sc))), rows = Math.max(1, Math.floor(hh / (38 * sc)));
    for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) if (r() > 0.42) win += R(x0 + (a + 0.5) * ww / cols - 4 * sc, y0 + (b + 0.35) * hh / rows, 8 * sc, 13 * sc, lit);
  }
  while (x < W + 40) {
    const k = r(), bw = (56 + r() * 96) * sc, bh = (70 + r() * 170) * sc;
    if (k < 0.12) { const w = (26 + r() * 16) * sc, h = (230 + r() * 150) * sc; body += tower(x + w * 0.62, by, w, h, r() > 0.5 ? "spire" : "dome", fill); windows(x + w * 0.12, by - h * 0.94, w, h * 0.5); x += w * 1.3 + 6 * sc; continue; }
    body += R(x, by - bh, bw, bh, fill);
    if (k < 0.5) { // pitched roof, sometimes a chimney
      const rise = bw * (0.3 + r() * 0.25); body += P("M" + f(x - 5 * sc) + " " + f(by - bh) + "L" + f(x + bw / 2) + " " + f(by - bh - rise) + "L" + f(x + bw + 5 * sc) + " " + f(by - bh) + "Z", fill);
      if (r() > 0.5) body += R(x + bw * 0.72, by - bh - rise * 0.9, 9 * sc, rise * 0.8, fill);
    } else if (k < 0.6) body += P(dome(x + bw / 2, by - bh, bw * 0.7, bw * 0.4, "round"), fill) + finial(x + bw / 2, by - bh - bw * 0.38, 22 * sc, fill);
    else if (k < 0.8) body += R(x + bw * 0.2, by - bh - 16 * sc, bw * 0.34, 17 * sc, fill) + Ln(x + bw * 0.75, by - bh, x + bw * 0.75, by - bh - 34 * sc, fill, 2 * sc);
    windows(x, by - bh + 8 * sc, bw, bh - 10 * sc); x += bw + (r() > 0.7 ? 12 * sc : 0);
  }
  return { body, win };
}

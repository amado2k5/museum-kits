export const TAU: number;
export function c01(v?: any): any;
/** Keep v between a and b. */
export function clamp(v?: any, a?: any, b?: any): any;
export function lerp(a?: any, b?: any, t?: any): any;
/** Where p stands between a and b, as 0 to 1. */
export function seg(p?: any, a?: any, b?: any): any;
/** Ease in and out. */
export function io(t?: any): any;
/** Ease out. */
export function out(t?: any): any;
/** Ease in. */
export function inn(t?: any): any;
/** One decimal: keeps the markup short. */
export function f(n?: any): any;
/** Seeded random numbers: a drawing is the same on every visit. */
export function rng(seed?: any): any;
export function rgb(h?: any): any;
export function mixv(a?: any, b?: any, t?: any): any;
/** Mix two #rrggbb colours. */
export function mix(a?: any, b?: any, t?: any): any;
/** A colour along stops [[0, "#..."], [1, "#..."]]. */
export function ramp(stops?: any, t?: any): any;
/** path */
export function P(dd?: any, fill?: any, extra?: any): any;
/** rect */
export function R(x?: any, y?: any, ww?: any, hh?: any, fill?: any, extra?: any): any;
/** circle */
export function Ci(cx?: any, cy?: any, r?: any, fill?: any, extra?: any): any;
/** line */
export function Ln(x1?: any, y1?: any, x2?: any, y2?: any, col?: any, sw?: any, extra?: any): any;
/** group */
export function G(inner?: any, tr?: any, extra?: any): any;
/** stroke attributes */
export function St(col?: any, sw?: any, extra?: any): any;
/** transform: place, scale, turn */
export function at(x?: any, y?: any, s?: any, r?: any): any;
/** A star of n points, as path data. */
export function star(cx?: any, cy?: any, n?: any, Ro?: any, ri?: any, rot?: any): any;
/** The eight-point star made of two squares. */
export function khatim(cx?: any, cy?: any, Ro?: any, rot?: any): any;
/** An opening closed along the floor: horseshoe, round, foil, ogee or pointed. */
export function arch(cx?: any, by?: any, wd?: any, h?: any, kind?: any): any;
/** onion, point or round. */
export function dome(cx?: any, by?: any, wd?: any, h?: any, kind?: any): any;
/** Crescent path data. */
export function crescentD(cx?: any, cy?: any, r?: any): any;
export function crescent(cx?: any, cy?: any, r?: any, fill?: any, rot?: any): any;
export function palm(x?: any, by?: any, h?: any, lean?: any, fill?: any): any;
export function cypress(x?: any, by?: any, h?: any, fill?: any): any;
/** A line of hills, closed at `base`. */
export function ridge(W?: any, y?: any, amp?: any, seed?: any, base?: any, n?: any): any;
export function stars(W?: any, H?: any, n?: any, seed?: any, col?: any): any;
export function cloud(cx?: any, cy?: any, wd?: any, fill?: any, extra?: any): any;
/** A hanging lantern. */
export function lamp(cx?: any, top?: any, cy?: any, s?: any, body?: any, glow?: any): any;
/** A small sailing boat. */
export function dhow(cx?: any, cy?: any, s?: any, hull?: any, sail?: any): any;
/** A pole with a ball on it, for the top of a roof. */
export function finial(cx?: any, y?: any, h?: any, fill?: any): any;
/** A tower drawn up from (x, by): "spire", "flat", "dome" or "clock". */
export function tower(x?: any, by?: any, wd?: any, h?: any, kind?: any, fill?: any, lit?: any): any;
/** A town along a base line. Returns the walls and, apart from them, the windows, so that a scene can light them. */
export function town(W?: any, by?: any, seed?: any, o?: any): any;

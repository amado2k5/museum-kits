#!/usr/bin/env node
// Films a real web page from a script: real clicks and typing, a pointer, captions, a voice if you have one.
//   node page-film.mjs film.json [--out film.mp4] [--gif] [--draft]
//
// The page's clock is stopped and moved one picture at a time, so nothing stutters on a slow computer and every run
// gives the same film. Loading happens between pictures and is not shown: say so if speed is what you claim.
// Needs Playwright with Chromium (npm i playwright && npx playwright install chromium) and ffmpeg.
// From https://islam.museum, whose walkthrough films were made with an earlier form of this. MIT.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const run = (cmd, a) => { const r = spawnSync(cmd, a, { encoding: "utf8", maxBuffer: 1 << 26 }); if (r.error) throw new Error(`${cmd} is not installed here`); if (r.status) throw new Error(`${cmd}: ${r.stderr.trim().slice(-600)}`); return r.stdout; };
const ff = (...a) => run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...a]);
const ACTS = { wait: 1, click: 1, type: 2, key: 1, scroll: 1, goto: 1, until: 1, point: 1 };

/** What is wrong with a film script, before a browser is started. */
export function faults(f) {
  const out = []; if (!/^https?:\/\//.test(f.url ?? "")) out.push("url: the full address of the page");
  if (!Array.isArray(f.scenes) || !f.scenes.length) out.push("scenes: at least one");
  for (const [i, s] of (f.scenes ?? []).entries()) for (const a of s.do ?? []) if (!Array.isArray(a) || !Object.hasOwn(ACTS, a[0])) out.push(`scene ${i + 1}: no action ${JSON.stringify(a?.[0] ?? a)}; there are ${Object.keys(ACTS).join(", ")}`); else if (a.length - 1 < ACTS[a[0]]) out.push(`scene ${i + 1}: ${a[0]} needs ${ACTS[a[0]]} value(s)`);
  return out;
}
export const srt = (marks) => { const t = (s) => { const ms = Math.round(s * 1000); return `${[3600000, 60000, 1000].map((d, i) => String(Math.floor(ms / d) % (i ? 60 : 100)).padStart(2, "0")).join(":")},${String(ms % 1000).padStart(3, "0")}`; }; return marks.filter((m) => m.text).map((m, i) => `${i + 1}\n${t(m.from)} --> ${t(m.to)}\n${m.text}\n`).join("\n"); };

/** Runs in the page: the pointer, the caption, and the page's own animations on the stopped clock. */
function stageHand(kind) {
  const seen = new WeakMap(); let host, tip, ring, cap;
  const make = () => {
    if (host?.isConnected || !document.documentElement) return;
    host = document.createElement("div"); host.setAttribute("aria-hidden", "true"); host.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none";
    const r = host.attachShadow({ mode: "closed" });
    r.innerHTML = `<style>#t,#r{position:absolute;left:0;top:0;transform:translate(-300px,-300px)}#d{width:40px;height:40px;margin:-20px;border-radius:50%;background:#fff5;border:2px solid #fffd;box-shadow:0 2px 10px #0008}#r i{display:block;width:56px;height:56px;margin:-28px;border-radius:50%;border:3px solid #f2b84b;opacity:0}#c{position:absolute;left:50%;bottom:5%;transform:translateX(-50%);max-width:84%;width:max-content;box-sizing:border-box;padding:.5em .9em;border-radius:.4em;background:#101820e8;color:#fff;font:600 clamp(18px,2.6vw,34px)/1.35 system-ui,sans-serif;text-align:center;text-wrap:balance}#c:empty{display:none}</style><div id="r"><i></i></div><div id="t">${kind === "touch" ? '<div id="d"></div>' : '<svg width="30" height="30" viewBox="0 0 24 24" style="display:block;filter:drop-shadow(0 2px 3px #0009)"><path d="M4.5 2.5v17l4.6-4.3 2.9 6.6 2.7-1.2-2.9-6.5h6.2z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>'}</div><div id="c" dir="auto"></div>`;
    tip = r.getElementById("t"); ring = r.getElementById("r"); cap = r.getElementById("c"); document.documentElement.append(host);
  };
  window.__film = (now, x, y, age, text) => {
    make(); const at = `translate(${x}px,${y}px)`; tip.style.transform = at; ring.style.transform = at; const i = ring.firstChild, u = age / 12; i.style.opacity = age >= 0 && age < 12 ? 1 - u : 0; i.style.transform = `scale(${0.3 + u})`; if (cap.textContent !== text) cap.textContent = text;
    for (const a of document.getAnimations()) { if (!seen.has(a)) { seen.set(a, now); try { a.pause(); } catch {} } const t = now - seen.get(a); try { const end = a.effect.getComputedTiming().endTime; if (t >= end) a.finish(); else a.currentTime = t; } catch {} }
  };
}

export async function film(f, { out = "film.mp4", base = ".", gif = false, draft = false, log = console.log } = {}) {
  const bad = faults(f); if (bad.length) throw new Error(bad.join("\n"));
  run("ffmpeg", ["-version"]);
  const { chromium } = await import("playwright"), fps = draft ? 10 : f.fps ?? 30, [w, h] = f.size ?? [1280, 720], kind = f.pointer ?? "mouse", work = mkdtempSync(join(tmpdir(), "film-"));
  out = resolve(out); mkdirSync(dirname(out), { recursive: true });
  // voices first: a scene lasts at least as long as its sentence
  const voices = f.scenes.map((s, i) => { if (s.audio) return resolve(base, s.audio); if (!s.say || !f.voice) return null; const v = join(work, `v${i}.wav`), [cmd, ...a] = f.voice.map((x) => x.replaceAll("{out}", v).replaceAll("{text}", s.say)); run(cmd, a); if (!existsSync(v)) throw new Error("the voice command wrote no file at {out}"); return v; });
  const long = voices.map((v) => (v ? +run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", v]) : 0));
  const b = await chromium.launch({ args: ["--hide-scrollbars", "--force-color-profile=srgb"] });
  try {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: draft ? 1 : f.scale ?? 2, colorScheme: f.scheme ?? "light", locale: f.lang ?? "en", bypassCSP: true });
    await ctx.addInitScript(stageHand, kind); const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p); await p.clock.install();
    let n = 0, t = 0, x = -300, y = -300, ring = -99, text = ""; const marks = [];
    const freeze = async () => { for (let k = 0; ; k++) try { await p.clock.pauseAt((await p.evaluate(() => Date.now())) + 100 * 4 ** k); return; } catch (e) { if (k > 3 || !/past/.test(String(e))) throw e; } };
    const load = async (go) => { await p.clock.resume(); await go(); await p.waitForLoadState("networkidle").catch(() => {}); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(f.settle ?? 600); await freeze(); };
    const frame = async () => { await p.clock.runFor(1000 / fps); t += 1000 / fps; await p.evaluate(([t, x, y, a, s]) => window.__film(t, x, y, a, s), [t, x, y, ((n - ring) * 30) / fps, text]); const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 92 }); writeFileSync(join(work, `f${String(n++).padStart(6, "0")}.jpg`), Buffer.from(data, "base64")); };
    const hold = async (s) => { for (let i = Math.round(s * fps); i > 0; i--) await frame(); };
    const ease = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);
    const scrollTo = async (sel, s = 1) => { const [a, z] = await p.evaluate(([sel, f]) => { const max = document.documentElement.scrollHeight - innerHeight; if (typeof sel === "number") return [scrollY, Math.min(sel, max)]; const e = document.querySelector(sel); if (!e) throw new Error(`nothing on the page matches ${sel}`); const r = e.getBoundingClientRect(); return [scrollY, Math.max(0, Math.min(max, scrollY + r.top - Math.max(40, (innerHeight - r.height) / f)))]; }, [sel, 2]); const k = Math.max(1, Math.round(s * fps)); if (Math.abs(a - z) < 2) return; for (let i = 1; i <= k; i++) { await p.evaluate((v) => window.scrollTo({ top: v, behavior: "instant" }), a + (z - a) * ease(i / k)); await frame(); } };
    const point = async (sel, s = 0.7) => {
      const el = p.locator(sel).first(); let r = await el.boundingBox({ timeout: 5000 }).catch(() => null); if (!r) throw new Error(`nothing to point at: ${sel}`);
      if (r.y < 0 || r.y + r.height > h) { await scrollTo(sel, 0.8); r = await el.boundingBox(); }
      const X = r.x + r.width / 2, Y = r.y + r.height / 2, x0 = x < 0 ? X + 120 : x, y0 = y < 0 ? Y + 90 : y, k = Math.max(1, Math.round(s * fps)), d = Math.hypot(X - x0, Y - y0) || 1, bow = Math.min(40, d * 0.08);
      for (let i = 1; i <= k; i++) { const u = ease(i / k), q = Math.sin(Math.PI * u) * bow; x = x0 + (X - x0) * u - ((Y - y0) / d) * q; y = y0 + (Y - y0) * u + ((X - x0) / d) * q; await p.mouse.move(x, y); await frame(); }
    };
    const act = { wait: hold, point, scroll: scrollTo, key: async (k) => { await p.keyboard.press(k); await hold(0.2); }, goto: (u) => load(() => p.goto(new URL(u, p.url()).href)),
      click: async (sel) => { await point(sel); ring = n; const was = p.url(); await p.mouse.down(); await hold(0.1); await p.mouse.up(); await hold(0.2); if (p.url().split("#")[0] !== was.split("#")[0]) await load(async () => {}); },
      type: async (sel, s) => { await act.click(sel); for (const c of s) { await p.keyboard.type(c); await hold(f.pace ?? 0.06); } },
      until: async (s) => { const end = Date.now() + 30000; while (!(await p.evaluate((s) => document.body.innerText.includes(s), s))) { if (Date.now() > end) throw new Error(`the page never showed "${s}"`); await p.clock.runFor(16); await new Promise((r) => setTimeout(r, 40)); } } };
    await load(() => p.goto(f.url));
    for (const [i, s] of f.scenes.entries()) {
      const from = n / fps; text = s.caption ?? (f.captions === false ? "" : s.say) ?? "";
      for (const [name, ...a] of s.do ?? []) try { await act[name](...a); } catch (e) { throw new Error(`scene ${i + 1}, ${name} ${JSON.stringify(a)}: ${e.message.split("\n")[0]}`); }
      const least = Math.max(long[i] + 0.35, s.seconds ?? 0, long[i] ? 0 : (text.length || 1) / 17 + 0.8); while (n / fps - from < least) await frame();
      marks.push({ from, to: n / fps, text: s.say ?? s.caption ?? "" }); log(`scene ${i + 1}: ${(n / fps - from).toFixed(1)} s`);
    }
    await b.close();
    const ins = [], mix = []; voices.forEach((v, i) => { if (v) { ins.push("-i", v); mix.push(`[${mix.length + 1}:a]aresample=48000,adelay=${Math.round((marks[i].from + 0.15) * 1000)}:all=1[a${mix.length}]`); } });
    ff("-framerate", String(fps), "-i", join(work, "f%06d.jpg"), ...ins, ...(mix.length ? ["-filter_complex", `${mix.join(";")};${mix.map((_, i) => `[a${i}]`).join("")}amix=inputs=${mix.length}:normalize=0,apad[a]`, "-map", "0:v", "-map", "[a]", "-c:a", "aac", "-b:a", "160k", "-shortest"] : []), "-c:v", "libx264", "-crf", draft ? "26" : "18", "-pix_fmt", "yuv420p", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-movflags", "+faststart", out);
    writeFileSync(out.replace(/\.\w+$/, ".srt"), srt(marks));
    if (gif) ff("-i", out, "-vf", `fps=12,scale=${Math.min(w, 800)}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`, out.replace(/\.\w+$/, ".gif"));
    return { out, seconds: n / fps, marks };
  } finally { await b.close().catch(() => {}); rmSync(work, { recursive: true, force: true }); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), file = a.find((x) => x.endsWith(".json")); if (!file) { console.error("usage: page-film.mjs film.json [--out film.mp4] [--gif] [--draft]"); process.exit(1); }
  try { const r = await film(JSON.parse(readFileSync(file, "utf8")), { out: a.includes("--out") ? a[a.indexOf("--out") + 1] : file.replace(/\.json$/, ".mp4"), base: dirname(file), gif: a.includes("--gif"), draft: a.includes("--draft") }); console.log(`${r.out}, ${r.seconds.toFixed(1)} s`); } catch (e) { console.error(e.message); process.exit(1); }
}

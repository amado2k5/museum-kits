import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serve } from "../../tools/serve.mjs";
import { faults, film } from "../page-film.mjs";
const none = spawnSync("ffmpeg", ["-version"]).error ? "ffmpeg is not installed" : (process.env.BROWSERS ?? "chromium").includes("chromium") ? false : "chromium only";
test("a script is checked before anything starts", () => { assert.deepEqual(faults({ url: "https://a.b", scenes: [{ do: [["click", "#a"]] }] }), []); assert.equal(faults({ url: "a", scenes: [{ do: [["jump"], ["type", "#q"]] }] }).length, 3); });
test("films a page: typing, a click to another page, a voice and captions", { skip: none }, async () => {
  const d = mkdtempSync(join(tmpdir(), "film-test-")), s = await serve(d);
  writeFileSync(join(d, "index.html"), `<!doctype html><style>body{height:300vh}@keyframes a{to{margin-left:200px}}#b{animation:a 2s}</style><input id=q><p id=o></p><p id=b>moving</p><a id=n href="two.html">next</a><script>q.oninput=()=>setTimeout(()=>o.textContent="got "+q.value,300)</script>`); writeFileSync(join(d, "two.html"), "<h1 id=h>Second page</h1>");
  execFileSync("ffmpeg", ["-loglevel", "error", "-f", "lavfi", "-i", "sine=d=2", join(d, "v.wav")]);
  try {
    const r = await film({ url: s.url, size: [480, 320], scale: 1, scenes: [{ say: "Type here", audio: "v.wav", do: [["type", "#q", "abc"], ["until", "got abc"]] }, { caption: "Go on", do: [["click", "#n"], ["until", "Second page"], ["point", "#h"]] }] }, { out: join(d, "o.mp4"), base: d, draft: true, gif: true, log() {} });
    assert.ok(r.marks[0].to >= 2.3 && r.seconds < 12); const j = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_streams", "-of", "json", join(d, "o.mp4")])); assert.deepEqual(j.streams.map((x) => x.codec_type).sort(), ["audio", "video"]); assert.ok(Math.abs(j.streams[0].duration - r.seconds) < 0.3); assert.match(readFileSync(join(d, "o.srt"), "utf8"), /^1\n00:00:00,000 --> 00:00:0\d,\d{3}\nType here/);
    await assert.rejects(film({ url: s.url, size: [320, 200], scenes: [{ do: [["click", "#missing"]] }] }, { out: join(d, "x.mp4"), draft: true, log() {} }), /scene 1, click \["#missing"\]: nothing to point at/);
  } finally { s.close(); }
});

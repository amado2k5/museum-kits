// Fails when a tracked or new file holds something that should not be public. Part of the CI.
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
const RULES = [
  ["home folder path", /\/(Users|home)\/(?!<)[a-z][\w.-]+\//i], ["volume path", /\/Volumes\/\w+/],
  ["IP address", /\b(?!127\.|0\.0\.0\.0|10\.0\.0\.|192\.0\.2\.|198\.51\.100\.|203\.0\.113\.)(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b(?!\.\d)/],
  ["private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/], ["token", /\b(ghp_|gho_|github_pat_|npm_|sk-|hf_|AKIA)[A-Za-z0-9_-]{16,}/],
  ["email address", /\b(?!git@)[\w.+-]+@(?!example\.|users\.noreply\.)[\w-]+\.(com|org|net|museum|io|ai|edu)\b/i],
];
const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { encoding: "utf8" }).split("\n").filter((f) => f && existsSync(f) && f !== "tools/check-private.mjs" && !/\.(png|jpg|webp|woff2|bin|gif|mp4)$/.test(f));
let bad = 0;
for (const f of files) readFileSync(f, "utf8").split("\n").forEach((l, i) => { for (const [n, r] of RULES) if (r.test(l)) { bad++; console.log(`${f}:${i + 1}  ${n}`); } });
console.log(`${files.length} files, ${bad} problem(s)`); process.exit(bad ? 1 : 0);

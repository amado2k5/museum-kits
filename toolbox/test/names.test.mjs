import test from "node:test";
import assert from "node:assert/strict";
import { check, problems } from "../names.mjs";
test("names that break a checkout are found, and ordinary ones are not", () => {
  for (const p of ["data/nul.md", "AUX", "a/com1.txt", "a:b", "what?.md", "end.", "end ", ".DS_Store", "x".repeat(256), "back\\slash"]) assert.ok(problems(p).length, p);
  for (const p of ["src/null.js", "console.log", "lib/auxiliary.ts", "مكتبة/كتاب.md", ".github/workflows/ci.yml", "com10.txt"]) assert.deepEqual(problems(p), [], p);
});
test("two names that are one file elsewhere", () => { assert.equal(check(["Readme.md", "README.md"]).length, 1); assert.equal(check(["a/caf\u00e9", "a/cafe\u0301"]).length, 1); assert.equal(check(["Docs/a", "docs/b"]).length, 1); assert.deepEqual(check(["a/b", "a/c", "b/a"]), []); });

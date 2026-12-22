#!/usr/bin/env node
// Copies a starter: museum-kits site new <folder> | museum-kits release add npm|pypi|container
import { cpSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), [kind, verb, ...a] = process.argv.slice(2), fail = (m) => { console.error(m); process.exit(1); };
if (kind === "site" && verb === "new" && a[0]) { if (existsSync(a[0]) && readdirSync(a[0]).length) fail(`${a[0]} is not empty`); cpSync(join(HERE, "graph-site"), a[0], { recursive: true, filter: (f) => !/[\\/](test|dist)$/.test(f) }); console.log(`${a[0]} is ready. Next: cd ${a[0]} && node build.mjs`); }
else if (kind === "release" && verb === "add" && a.length) { for (const n of a) { if (!["npm", "pypi", "container"].includes(n)) fail(`no release for ${n}; there are npm, pypi, container`); const to = `.github/workflows/release-${n}.yml`; if (existsSync(to)) fail(`${to} is there already`); mkdirSync(dirname(to), { recursive: true }); cpSync(join(HERE, "release", `release-${n}.yml`), to); console.log(`added ${to}`); } console.log("Set it up once: https://github.com/amado2k5/museum-kits/tree/main/starters/release"); }
else fail("usage: museum-kits site new <folder> | museum-kits release add npm|pypi|container");

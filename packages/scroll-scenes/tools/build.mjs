// Builds the gallery into dist/gallery: node tools/build.mjs
import { build } from "esbuild";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { brotliCompressSync } from "node:zlib";
import words from "../gallery/words.js";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), OUT = join(ROOT, "dist/gallery");
const mini = async (o) => (await build({ bundle: true, minify: true, write: false, target: "es2022", legalComments: "none", logLevel: "error", ...o })).outputFiles[0].text;
const br = (s) => brotliCompressSync(Buffer.from(s)).length;
export async function buildGallery(out = OUT) {
  rmSync(out, { recursive: true, force: true }); mkdirSync(join(out, "scenes"), { recursive: true });
  const css = await mini({ entryPoints: [join(ROOT, "src/scroll-scenes.css")] }), engine = br(await mini({ entryPoints: [join(ROOT, "src/scroll-scenes.js")], format: "esm" })), scenes = [];
  for (const id of Object.keys(words)) {
    if (!readdirSync(join(ROOT, "src/scenes")).includes(`${id}.js`)) throw new Error(`no scene ${id}`);
    // One file holding the engine and one scene: what the preview plays and the download contains.
    const js = await mini({ stdin: { contents: `import { mount } from "./src/scroll-scenes.js"; import scene from "./src/scenes/${id}.js"; export { mount, scene };`, resolveDir: ROOT }, format: "iife", globalName: "ScrollScene" });
    if (js.includes("</script")) throw new Error(`${id}: the bundle would close its own script`);
    writeFileSync(join(out, "scenes", `${id}.js`), js);
    const src = readFileSync(join(ROOT, `src/scenes/${id}.js`), "utf8"), s = (await import(`../src/scenes/${id}.js`)).default;
    scenes.push({ id, name: words[id].name, words: words[id].words, about: src.split("\n")[0].slice(3), colors: s.colors, bytes: br(js) + br(css) });
  }
  writeFileSync(join(out, "data.js"), `export default ${JSON.stringify({ css, engine: engine + br(css), scenes })};\n`);
  for (const f of ["index.html", "gallery.css", "gallery.js", "thumbs"]) cpSync(join(ROOT, "gallery", f), join(out, f), { recursive: true });
  return scenes;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) for (const s of await buildGallery()) console.log(s.id.padEnd(12), `${(s.bytes / 1024).toFixed(1)} KB compressed, engine and styles included`);

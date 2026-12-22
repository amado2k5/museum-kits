# Ask (experimental)

Let readers put a question to your static site and get back its own passages, with links. **No AI model, no key, no server**: a build step writes small files beside your pages, and the reader's browser looks the answer up.

It comes from the work behind [ask.islam.museum](https://ask.islam.museum), where the original answers questions over the pages of [islam.museum](https://islam.museum). This version was rewritten to fit any site. It is new, and has not run on a large public site yet.

## Try it on your site

In a project whose built pages are in `dist`, `build`, `_site`, `public` or `out`:

```bash
npm install --save-dev @museum-kits/ask
npx ask init
npx ask build
npx ask serve
```

`init` writes `ask.config.json`. `build` writes the index and a ready page into `<your site>/ask/`. Run `build` after each site build, and publish the folder with the rest: with `"postbuild": "ask build"` in the scripts of your `package.json`, `npm run build` does both. No built site? `npx ask init docs` reads a folder of Markdown.

Not a Node project? `npx @museum-kits/ask init` works without installing, and so do the others.

To put the box on a page of your own:

```html
<script type="module" src="/ask/ask-site.js"></script>
<ask-site index="/ask/"></ask-site>
```

It takes its type and colours from your page. `--ask-accent`, `--ask-mark` and `--ask-line` change the rest.

## What it does, and what it does not

- It **quotes**. It never writes a sentence of its own, so it cannot make one up. It can still pick the wrong passage.
- It **declines** when the words of the question are not on your site, and names the words it could not find.
- It matches words and their endings, not meaning. "How do I put my changes aside" does not find a page that only says "stash". Add such pairs to `same`.
- Word endings are handled for English. Other languages work with whole words. Set `lang`, and `stop` for small words to ignore.

## How well it works

Questions were written before the first run, on documentation that is not ours: npm's (85 pages), the Python language reference (81) and git's manual (194). Every tool got the same pages. "First" means that the right page came first.

| | First | In the first 3 | Said nothing when the pages had no answer | Said nothing when they did |
|---|---|---|---|---|
| **npm**: Ask | 16 of 30 | 20 | 10 of 10 | 7 of 30 |
| Plain BM25 | 9 | 12 | 0 | 0 |
| MiniSearch 7.2 | 3 | 6 | 0 | 0 |
| Pagefind 1.6 | 4 | 9 | 7 | 8 |
| **Python**: Ask | 18 of 30 | 26 | 9 of 10 | 1 of 30 |
| Plain BM25 | 14 | 21 | 0 | 0 |
| MiniSearch 7.2 | 4 | 12 | 0 | 0 |
| Pagefind 1.6 | 7 | 9 | 7 | 0 |
| **git**: Ask | 10 of 25 | 15 | 9 of 10 | 2 of 25 |
| Plain BM25 | 10 | 15 | 0 | 0 |
| MiniSearch 7.2 | 1 | 4 | 0 | 0 |
| Pagefind 1.6 | 6 | 10 | 4 | 1 |

Read it with care:

- The questions are few, and we wrote them. After the first run on npm and Python we corrected the answer key (npm ships some pages under two names) and made "sure" stricter. The git set was scored once, with nothing changed after it: there Ask **ties plain BM25** at finding the page. What it adds is declining, and the passage.
- MiniSearch and Pagefind are made for typing words, not whole questions, and ran with prefix and fuzzy matching (MiniSearch) or as installed (Pagefind). For search as you type, use them. They are smaller and faster at it.
- When Ask was sure (21 times), the right page was not first 5 times. So the page never says "correct"; it says "from this site, as written".
- The index was 842 KB for npm and 4.4 MB for git, before compression, in small files. A question loads only the ones it needs.

Run it yourself: `npm i --no-save minisearch pagefind playwright && node packages/ask/bench/run.mjs --show`.

## Test it on your own questions

This matters more than our table. Write `ask.questions.json`:

```json
[
  { "ask": "How do I install it?", "page": "/install/" },
  { "ask": "Something you do not cover", "page": null }
]
```

`ask check` counts a question as right when the page is among the first three, or when nothing is answered where `page` is null. It exits with 1 otherwise; `--at-least 0.8` sets the bar for CI.

## Settings

| `ask.config.json` | |
|---|---|
| `source`, `kind` | The folder, and `"markdown"` if it is not HTML |
| `out` | Where the index goes; `<source>/ask` if left out |
| `url` | Your site's address, if the answers should link to full addresses |
| `links` | `"clean"` for `/about`, `"file"` to keep `.md`; otherwise as the files are |
| `examples` | Questions shown under the box |
| `same` | Words that mean the same here: `[["stash", "put aside"], ["cost", "price"]]` |
| `spellings` | `{ "colour": "color" }` |
| `light` | Words that are everywhere on your site and say little |
| `ignore`, `exclude` | Class names or ids to skip; files or folders to skip |
| `labels` | The words of the box, in your language |

Pages with `noindex`, and anything inside `data-ask-ignore`, are left out. Only `<main>` (or the one `<article>`) is read when there is one.

## In your own code

```js
import "@museum-kits/ask/element";                          // registers <ask-site>, for a bundler
import { createEngine } from "@museum-kits/ask";            // the answers without the box

const engine = createEngine((file) => fetch(`/ask/${file}`).then((r) => r.json()));
const answer = await engine.ask("How do I install it?");    // { found, confidence, passages, unknown, ... }
```

`@museum-kits/ask/build` has `buildIndex` and `makeIndex`, for a build script. All of it has TypeScript types.

## For AI agents

`ask mcp` serves the same answers over the Model Context Protocol, on this computer:

```bash
claude mcp add my-site -- npx -y @museum-kits/ask mcp --config /path/to/ask.config.json
```

MIT

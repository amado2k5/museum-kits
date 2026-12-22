# Toolbox

Single files that each do one job. Copy the one you need. They grew out of the work on [islam.museum](https://islam.museum).

| File | What it does | Needs |
|---|---|---|
| [`page-film.mjs`](page-film.mjs) | Films a real web page from a script, with pointer, captions, voice and GIF | Playwright, ffmpeg |
| [`doc_translate.py`](doc_translate.py) | Translates a folder of Markdown through one Word document and refuses what came back damaged | Python 3.9 |
| [`names.mjs`](names.mjs) | Finds file names that break a checkout on another system | Node 20 |

## Film a page

```bash
npm i playwright && npx playwright install chromium
node page-film.mjs film.json --gif
```

```json
{
  "url": "https://your-site.example/",
  "voice": ["say", "-o", "{out}", "--data-format=LEI16@44100", "{text}"],
  "scenes": [
    { "say": "Search for anything.", "do": [["type", "#search", "bridges"], ["key", "Enter"], ["until", "results"]] },
    { "say": "Open the first one.", "do": [["click", ".result a"], ["scroll", "h2"]] }
  ]
}
```

Actions: `click`, `type`, `key`, `scroll`, `point`, `goto`, `wait`, and `until` (wait for a text). `voice` is any command that writes a sound file; the one above is the Mac's own. Without it the film is silent with captions. A scene can also bring its own `"audio": "file.wav"`. `--draft` is quick and rough. An `.srt` file is written beside the film.

The page's clock is stopped and moved picture by picture, so the film never stutters. It also means loading time is not shown.

## Translate many files at once

```bash
python3 doc_translate.py build docs/*.md --out job
# translate job.docx with Word (Review, Translate, Translate Document), save as translated.docx
python3 doc_translate.py import job.json translated.docx --to docs-es
```

Links, code, HTML and front matter are held back and returned to their places. A file is written only when every link, code span, number and paragraph came back. The method carried most of the museum's translations through Word; this general version is new and has been tested with a stand-in, not yet with Word or Google. It cannot tell a wrong translation from a right one.

## Check file names

```bash
node names.mjs            # the whole repository
node names.mjs --staged   # in a pre-commit hook
```

A record named `nul`, after a real town, stopped every Windows checkout of the museum for a while. That is why this exists.

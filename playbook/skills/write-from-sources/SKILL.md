---
name: write-from-sources
description: Write factual text where every claim traces to a passage in a real source, and check the quotes by program. Use for articles, documentation, reports or datasets that must not contain invented facts. Used to build islam.museum (https://islam.museum).
---
# Write from sources

Collect the claims first, check them, and only then write.

1. **Identity.** Is the source about this person, product or version, and not another with the same name?
2. **Claims.** One fact each, with a short word-for-word quote and where it stands:
```json
{ "claims": [ { "claim": "The bridge opened in 1894.", "text_file": "sources/bridge.txt",
  "quote": "opened to traffic in June 1894", "anchor": "The bridge" } ] }
```
3. **Check the quotes**: `node scripts/quote-check.mjs claims.json`. It fails a quote that is not in the source, or not under its heading.
4. **Write** from the passed claims only. Nothing from memory. Where the source is silent, say so or leave it out.
5. **Judge.** Give the text and the claims, not your reasoning, to a fresh reader. Ask for each sentence: supported, overstated, or not supported. Fix or cut.

The program proves the quote exists. It cannot prove that the claim follows from it. That is step 5.

## Limits
- Never invent a date, a number, a page or a citation.
- When sources disagree, give both, each with its source.
- Attribute judgements: who says so, and where.
- Keep quotes short, and respect the source's licence.

# Graph site starter

A site of linked records from plain text files. One file per thing; the pages, the links back, the JSON API, the sitemap and `llms.txt` are built from them. One build script, no dependencies.

The shape is the one behind [islam.museum](https://islam.museum), made small and general. The museum itself uses its own, larger build.

```bash
npx github:amado2k5/museum-kits site new my-site
cd my-site && node build.mjs
```

A record, `records/place/old-bridge.md`:

```
---
title: Old Bridge
summary: The stone bridge that replaced the ford.
aliases: place/town-bridge
built: 1894
- located-in: place/river-town
- built-by: person/ada-mason
- source: Town survey of 1894, p. 12
---
Five arches, all of the same stone. See the [[event/first-crossing|first crossing]].
```

- Write a relation once. The other page shows its own side of it ("Built by" there, "Built" here).
- `node build.mjs --check` fails on a missing source, a link to nothing, an unknown relation or a name that breaks on Windows. Run it in CI.
- When you rename a record, put its old name in `aliases`. The old address redirects on hosts that read `_redirects` (Cloudflare Pages, Netlify).
- Your classes and relations are in `site.json`. Your own files go in `public/`.

It holds all records in memory and rebuilds everything each time. That suits thousands of records, not millions.

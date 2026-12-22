---
name: knowledge-graph-site
description: Plan and build a static site from a graph of records kept in git, with pages, search and an API from one source. Use for a museum, encyclopedia, catalogue or documentation set with many linked things. Used to build islam.museum (https://islam.museum).
---
# A site from a graph in git

Facts live in one place, in files people can read. Pages, search and the API are all built from them.

```
schema/   classes.yaml, relations.yaml
data/     <class>/<slug>.yaml      facts, no language
content/  <lang>/<class>/<slug>.md prose, no facts of its own
site/     pages built from both
```
```yaml
id: place/old-bridge
label: { en: Old Bridge, ar: "..." }
dates: { built: "1894", precision: year }
relations:
  - { type: located-in, target: place/river-town }
sources:
  - { ref: source/town-survey, page: "12" }
aliases: [place/town-bridge]
```

## Rules that saved us
1. An id never changes. A rename adds an alias, and the old address redirects.
2. Relation types come from one list. Write each relation once; compute its inverse.
3. Every fact carries a source. A date carries its precision.
4. Search for the thing before you create it. A duplicate becomes an alias.
5. Keep file names legal on every system: no `con`, `nul` or `aux`, no two names that differ only by case.

## Order of work
1. Ten records by hand, across every class. Fix the shape now, while it is cheap.
2. A validator: ids, targets that exist, allowed types, required sources. It runs in CI and has no "ignore".
3. One page per class, readable without JavaScript.
4. JSON for every record, then search, then lists and maps.
5. Only then bulk writing, in small batches (see `write-from-sources` and `packet-pipeline`).

Ask before starting: which classes, which languages, which sources are allowed, who corrects a mistake, and what the site will not cover.

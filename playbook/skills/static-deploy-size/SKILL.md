---
name: static-deploy-size
description: Find out why a small edit to a static site re-uploads thousands of files, and fix it. Use when deploys are slow, storage writes cost too much, or caches empty on every release. Used to build islam.museum (https://islam.museum).
---
# Keep static deploys small

One changing value in a shared layout changes the bytes of every page.

## Measure
Build, copy the output aside, make a one-line edit to one page, build again:
```
node scripts/compare-builds.mjs build-before build-after
```
One edited page should change a handful of files. Build twice with no edit at all, too: anything that changes then is not deterministic.

## Usual causes
| Cause | Fix |
|---|---|
| Version, date or count in the footer | Load it from one small file in the browser |
| One script bundle whose hashed name is in every page | Split what changes often from what does not |
| Inline script or styles in the layout | Move to a file with a stable name (inlined styles can be worth it for speed: measure) |
| "Related" or "latest" lists on every page | Load them, or limit them to pages that need them |
| Random ids, unsorted output, build times | Sort, and derive ids from content |

## Then
- Upload by content hash, not by modified time.
- Upload new files first, pages second, and delete old files last, so no visitor meets a missing file.
- List the files that every page depends on, and batch changes to them.
- Keep the comparison in CI and set a limit on how much a one-page edit may change.

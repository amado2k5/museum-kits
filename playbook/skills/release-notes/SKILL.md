---
name: release-notes
description: Write release notes as one file per change, so parallel branches never conflict in the changelog. Use when several people or agents edit CHANGELOG.md at once. Used to build islam.museum (https://islam.museum).
---
# Release notes without conflicts

Everyone appends to the same lines of one changelog, so everyone conflicts there. Give each change its own file and let one step gather them. (Towncrier and Changesets use the same idea; choose them if you want package publishing too.)

```
node scripts/notes.mjs new --slug faster-search --kind Added "Search answers while you type." --bump minor
node scripts/notes.mjs check
node scripts/notes.mjs pr-check --base origin/main
node scripts/notes.mjs fold --dry-run
node scripts/notes.mjs fold
```

A note is `changes/<date>-<slug>.md`:
```markdown
---
bump: minor
---
### Added
- Search answers while you type.
```
Kinds: Added, Changed, Fixed, Removed, Performance, Tests, Data, Breaking, Rolled back. Leave `bump` out and the entry joins the current release.

## Rules
- Write for the reader: what changed and why it matters. Not the commit message.
- Never edit a note that has landed. Correct it with a new one.
- One writer folds, in a change of its own. Never fold inside a feature branch.
- A rollback gets its own note. Past releases are not rewritten.

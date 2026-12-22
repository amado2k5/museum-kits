---
name: change-gates
description: Keep a coding agent inside the change it was asked for. Use before editing a repository that other people or agents also work in, and again before every push. Used to build islam.museum (https://islam.museum).
---
# Change gates

Five gates, in order. Stop at the first that fails and say which one.

1. **Agreement.** Know exactly what was asked. For anything larger than a small fix, write the proposal first: the problem, the files you will touch, what you will not touch, how it will be checked, how it is undone. Wait for a yes where the project asks for one.
2. **Scope.** Change only what the agreement names. Something else is broken? Report it; do not fix it silently.
3. **Merge.** Fetch the main branch before you start and before you push. If it moved, read what landed, then merge. In a conflict, read both sides and keep the intent of both. Never settle one by taking a whole side, and never force-push a shared branch.
4. **Quality.** Run the project's own checks. Read the exit status, not the last line of the output: `check | tail` hides a failure. Never skip a test, loosen a rule or add a guard that hides bad data to get a pass.
5. **Attribution.** Commit named paths, never everything in the folder. Say in the commit which agent and model did the work.

## Before you push
- [ ] `git diff --stat` against main lists only files the agreement names
- [ ] Every check ran in this working tree, after the last edit
- [ ] No secret, private path or personal detail in the diff
- [ ] The message says what changed and what was not done

Report a skipped check as skipped. "Should pass" is not a result.

---
name: acceptance-spec
description: Turn a feature idea into numbered requirements that each name how they will be checked. Use before a build of more than a day, or before handing work to another agent. Used to build islam.museum (https://islam.museum).
---
# Acceptance spec

Write this before any code.

1. **Problem**, in two sentences, with who has it.
2. **Outcome**: what a person can do afterwards.
3. **Not in this work.**
4. **Requirements**

| Id | Requirement | How it is checked |
|---|---|---|
| R1 | The page can be read without JavaScript | Turn it off, load the page, read the whole text |
| R2 | Search answers in under 200 ms on the test data | `npm run bench`, 95th percentile |
| R3 | Works by keyboard alone | Tab through each control; focus is always visible |

5. **Open questions**, each with who answers it and what happens meanwhile.
6. **Undo**: how it is taken out.

## Rules
- One requirement, one check. No "fast", "clean" or "intuitive" without a measure.
- Include what must *not* change.
- Whoever built it does not sign it off alone. Someone else runs the third column and writes down the result.
- When it is done, each row says passed, failed or not checked. Nothing else.

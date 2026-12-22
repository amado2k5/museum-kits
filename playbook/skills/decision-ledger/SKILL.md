---
name: decision-ledger
description: Answer routine questions by written rules, record every decision, and send the rest to a person. Use when agents stop to ask the same things, or decide things nobody can trace later. Used to build islam.museum (https://islam.museum).
---
# Decision ledger

```
node scripts/decide.mjs --rules rules.json --question "Two sources disagree on the date. Which one?" --write
```
Copy `rules.example.json` and edit it. The order never changes:

1. **Refuse**: things never done.
2. **Ask a person**: public, costly or irreversible things.
3. **Rule**: a written answer to a known question.
4. **Precedent**: an earlier decision on the same question that has not expired or been replaced.
5. **Hold**: keep the current state, log it, take the next item. Holding costs little; guessing can cost a lot.

The first two read the question *and* the proposed action. Rules read only the question. Otherwise a persuasive proposal can talk its way into the answer it wants.

`rules.json` patterns catch wording, not meaning. They are a routing aid, **not a security control**: enforce the real limits with permissions (see `human-only-deploys`).

## Keeping it honest
- A model may recommend. It does not decide what the rules did not cover.
- One file per decision. To change one, write a new file with `"supersedes": "<id>"`.
- Decisions expire after a year, so old answers are looked at again.
- When a person answers a held question twice the same way, write the rule.

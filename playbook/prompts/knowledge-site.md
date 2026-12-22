# Knowledge site

```
Help me build a static site about <SUBJECT> for <READERS>, from a graph of records kept in git.

Facts live in data/<class>/<slug>.yaml. Prose lives in content/<language>/<class>/<slug>.md. Pages, search and a JSON API are built from both. No database, and nothing that must run on a server to read a page.

Before writing any code, ask me about: the classes and the relations between them; the languages and which is written first; which sources are allowed and how they are cited; the licence; who corrects mistakes; what the site will not cover.

Then work in this order, and stop after each step for my answer:
1. A written plan with requirements, each with how it is checked.
2. The schema, and ten records made by hand across every class.
3. A validator for ids, relation types, targets that exist and required sources.
4. One page per class: readable without JavaScript, usable by keyboard, correct in right-to-left languages if we have any.
5. A JSON file for every record, then search.
6. A small batch of real content, reviewed by a fresh reader, before any large one.

Never invent a fact, a date or a source. Where sources disagree, show both. Say what you did not check.
```

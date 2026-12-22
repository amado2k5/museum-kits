---
name: packet-pipeline
description: Let several agents produce work in parallel while only one writes to the main branch. Use when parallel agents keep colliding in git, duplicating work or breaking shared files. Used to build islam.museum (https://islam.museum).
---
# Packet pipeline

Agents that all open pull requests spend their time merging each other. Here workers never touch the main branch. They hand over **packets**, and one **lander** puts many packets on one branch.

## Roles
- **Worker**: takes one lane, writes a packet, stops.
- **Verifier**: a different agent that reads the packet against its brief and sources. An author never verifies their own packet.
- **Lander**: the only writer. One at a time, holding a lock.

## A packet
```
packet/
  manifest.json
  files/<the same paths as in the repository>
```
```json
{ "id": "docs-0042", "lane": "docs", "stage": "verified", "author": "agent-a", "verifier": "agent-b",
  "base_commit": "4f2c1d9", "summary": "Adds the install guide.", "files": ["docs/install.md"] }
```
Check it with `node scripts/check-packet.mjs <packet folder>` (in this skill's folder). At most 25 files.

## Landing
1. Take the lock. Two landers build the same train twice.
2. Start a new branch from the current main branch.
3. For each verified packet, compare every file with its state at `base_commit`. If main changed that file since, merge by hand; never copy over it.
4. Write shared files (indexes, counts, release notes) here, once. Workers never edit them.
5. Run the full checks once for the whole train. If they fail, take out the packet that caused it and send it back with the message.
6. Open one pull request, merge, release the lock, and mark the packets landed.

## Lanes
A lane is a set of paths with one owner. Two lanes never share a path. Write the lanes down before starting workers, and land one small packet end to end before starting the rest.

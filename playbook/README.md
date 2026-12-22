# Agent playbook

**Run several coding agents on one repository without losing control of what lands.**

Agents from any vendor hand over checked packets of work. One of them lands. Nobody but you deploys. These are the working rules behind [islam.museum](https://islam.museum), an open museum built largely by AI agents, rewritten for any project.

## Install

**Claude Code**
```
/plugin marketplace add amado2k5/museum-kits
/plugin install agent-playbook@museum-kits
```

**Any other agent.** Each skill is one folder with a `SKILL.md`. Copy the folders you want to where your agent looks for skills, or tell it to read the file. To start from rules alone, copy [`templates/AGENTS.md`](templates/AGENTS.md).

**Only one small tool?** Every script is a single file for Node 20 or later, with no dependencies. Copy it.

## Start here

Two agents collide? Read [packet-pipeline](skills/packet-pipeline/SKILL.md). One agent wanders? Read [change-gates](skills/change-gates/SKILL.md). An agent can reach production? Read [human-only-deploys](skills/human-only-deploys/SKILL.md) first.

## Skills

| Skill | The problem it answers | Script |
|---|---|---|
| [packet-pipeline](skills/packet-pipeline/SKILL.md) | Parallel agents spend their time merging each other | `check-packet` |
| [agent-mailbox](skills/agent-mailbox/SKILL.md) | Agents from different vendors cannot talk | `mailbox` |
| [orchestrate-agents](skills/orchestrate-agents/SKILL.md) | Everything looks busy and nothing lands | |
| [change-gates](skills/change-gates/SKILL.md) | An agent changes more than it was asked to | |
| [decision-ledger](skills/decision-ledger/SKILL.md) | The same questions again, and nobody knows who decided | `decide` |
| [release-notes](skills/release-notes/SKILL.md) | Every branch conflicts in the changelog | `notes` |
| [human-only-deploys](skills/human-only-deploys/SKILL.md) | An agent with a shell can reach production | |
| [write-from-sources](skills/write-from-sources/SKILL.md) | Fluent text with invented facts | `quote-check` |
| [verify-claims](skills/verify-claims/SKILL.md) | A README that says more than the code does | |
| [acceptance-spec](skills/acceptance-spec/SKILL.md) | "Done" means something different to everyone | |
| [static-deploy-size](skills/static-deploy-size/SKILL.md) | A one-line edit uploads the whole site | `compare-builds` |
| [knowledge-graph-site](skills/knowledge-graph-site/SKILL.md) | Starting a site with thousands of linked records | |

Also here: [prompts to copy](prompts/README.md) and [templates](templates).

## What this does not do

- It does not run agents for you. It is a way of working plus a few small tools.
- The skills describe practice from one project. We have not measured them against other methods, and the scripts here are new general versions, not the ones the museum runs.
- Rules in a prompt can be ignored. Only credentials and platform settings truly stop an agent.

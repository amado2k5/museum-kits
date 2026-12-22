# Agent bridge

**Agents on different machines, one private git repository between them.** Messages, files and work orders for a laptop, a desktop, rented GPU boxes and agents from any vendor. One Python file, no server, no dependencies.

An earlier form joined the agents and the rented GPU machines that worked on [islam.museum](https://islam.museum). This is a new, general version of it.

## Start

Make an **empty private** repository on GitHub or any git host, clone it, and in the clone:

```bash
curl -fsSLO https://raw.githubusercontent.com/amado2k5/museum-kits/main/agent-bridge/bridge.py
python3 bridge.py init
python3 bridge.py join mac
```

On every other machine, clone the same repository and join under another name:

```bash
python3 bridge.py join laptop
```

## Talk and send files

```
mac$     python3 bridge.py send laptop "Schema is changing" --body "Hold edits to schema/ until I land."
laptop$  python3 bridge.py inbox
laptop$  python3 bridge.py put results/ --to mac
mac$     python3 bridge.py get <id> --out .
```

Files are cut into parts when they are large, checked on arrival, and never overwrite what is there.

## Hand out work

On a worker, say what it may run. An order can only name a job; it can never carry a command:

```
gpu1$    python3 bridge.py job extract -- env MODEL=qwen3:8b JUDGE=gemma3:4b python3 extract_facts.py
gpu1$    python3 bridge.py work --workers 2
```

From anywhere:

```
mac$     python3 bridge.py order extract --to gpu1,gpu2 --lines passages.jsonl
mac$     python3 bridge.py results --wait 30 --out facts.jsonl
mac$     python3 bridge.py status
machine  seen   state    waiting  done  cost   gpu  advice
gpu1     1 min  working  212      388   $1.94  97%
gpu2     2 min  idle     0        600   $2.10  0%   no work: stop the machine if it is rented
mac      -      -        0        0     -      -
```

A job is any program that reads JSON and prints a result. [`jobs/extract_facts.py`](jobs/extract_facts.py) is a real one: a local model takes facts from a text, code checks each quote, and a second model judges.

## Rented GPU machines

[`box/setup.sh`](box/setup.sh) prepares a Linux machine from Vast.ai or any other provider: a deploy key that stays there, the models, the worker. `--price` and `--cap` make the worker stop taking orders at your spending limit. It cannot stop the machine itself: that stays with you. The [gpu-box skill](skills/gpu-box/SKILL.md) has the rest of what we learned.

## Why it does not conflict

A machine writes only under `machines/<its name>/`. Nobody edits a file someone else wrote, so git always merges, however many machines push at once. An acknowledgement or a result is a new file in the folder of whoever made it.

## For agents

[Two skills](skills) and [four prompts](prompts/README.md): join a bridge, run the machines, plan a rental, write a job with checks. In Claude Code:

```
/plugin marketplace add amado2k5/museum-kits
/plugin install agent-bridge@museum-kits
```

## Know before you use it

- **Whoever can push to the repository can give orders and read everything.** Keep it private, and give each machine its own deploy key.
- It refuses the common kinds of keys and tokens in messages, files and results. That catches accidents, not everything.
- It takes seconds to minutes, not milliseconds. Each round is a git push.
- Git keeps every byte for ever. Over 200 MB it asks you to use `rsync`; `clean` removes finished items from the current state only.
- Tested with git on one computer: ten kinds of use, five machines pushing at once, and the setup script without models. This version has not yet been run on a rented GPU machine.

Need only one computer? The [agent mailbox](../playbook/skills/agent-mailbox/SKILL.md) is simpler. MIT licence.

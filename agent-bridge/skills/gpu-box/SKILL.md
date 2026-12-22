---
name: gpu-box
description: Use rented GPU machines (Vast.ai or any other) for batch work with local models, without idle bills, lost results or unchecked output. Use when planning, starting, watching or ending a rented GPU for extraction, drafting, transcription or OCR. From the practice behind islam.museum (https://islam.museum).
---
# Rented GPU machines

The machine bills by the hour whether it works or not, may vanish, and its model makes mistakes. Plan for all three.

## Before renting
- **The person rents, sets the cap, stops and destroys.** Prepare the exact choice for them: card, memory, disk, price per hour, hours needed, hard cap. Renting, adding credit and destroying are theirs to do or to approve one by one.
- Have the queue ready first. An idle machine waiting for its first order is the most common waste.
- Size it: all models that must be loaded at once, plus room for context, must fit the GPU memory.
- Assume the machine's owner can read what is on it. Send no personal data, no keys, and nothing you may not share.

## Setting it up
`BRIDGE=... NAME=gpu1 MODELS="..." PRICE=0.46 CAP=20 bash box/setup.sh` on the machine. The deploy key is made there, never leaves, and opens the bridge repository only. Never copy your own SSH key or a personal token to a rented machine.

## Pilot, then scale
1. Send 10 real tasks. Read every result yourself against its source.
2. Fix the prompt or the checks and repeat until you would accept the results unread. Then raise the number, and keep reading a sample at every scale.
3. Add a second machine only when the first is verified and the queue is longer than one can finish.

## Checks that work
- Demand a word-for-word quote for each fact and test it in code: the quote is in the source, the numbers are in the quote (`jobs/extract_facts.py`).
- Let a model of **another family** judge what is left. The same model agrees with itself.
- **Drop what fails; never let a model repair it.** Count the drops by reason: a reason that grows means the input or the prompt changed.
- Passing its own checks is not verified. In one of our pilots every one of 28 sentences passed the machine's own checks, and outside reviewers accepted 19 of 34. Verify by another route before use.

## While it runs
- `python3 bridge.py status`: *seen* over 15 minutes means look at it; *waiting* near zero means feed it or end it.
- One heavy job per GPU: `python3 bridge.py slot gpu -- <command>`.
- Write each finished unit whole and at once, so that a restart carries on where it stopped.
- The cost shown counts the worker's hours only. The provider's page has the real bill.

## Ending
In this order: queue empty, results fetched **and opened**, everything on the machine that you need sent, its deploy key removed from the repository, then the person destroys it. A stopped machine still bills for its disk, and may not come back.

---
name: orchestrate-agents
description: Run a group of coding agents as their coordinator, from the first hour to the handover. Use when starting, supervising or taking over several agents or long-running jobs. Used to build islam.museum (https://islam.museum).
---
# Orchestrate agents

## First hour
1. Read the state from its source: the main branch, open pull requests, the queue, the running processes. A status file is a claim, not a fact.
2. List who is working on what. Find two workers on one thing and stop one.
3. Look for finished work that never landed. Land it before starting anything new.
4. Run one item through the whole path (brief, work, check, land) before starting many.

## A brief a worker can use
The goal; the paths it owns; what it must not touch; what done looks like as a command and its expected result; what to do when stuck; what to report. If you cannot write it, you do not understand the task yet.

Use the cheapest model that passes the check. Keep judgement and review on the stronger one.

## Every round
- Measure output, not activity: items landed since last time. A process can beat for hours and produce nothing.
- Read a sample of the work yourself, chosen at random.
- Refill queues before they run dry. An idle paid machine is a cost.
- A failure seen twice becomes a rule or a check, not a third reminder.

## Traps we hit
- **A heartbeat that lies.** The loop was alive; the work inside had failed on every item. Report the last *success*.
- **Retrying out-of-memory inside the handler.** The failed attempt still holds its memory there. Leave the handler, free it, then retry smaller.
- **Fetching every branch** on every machine, every round. Fetch the one you need.
- **Watchers that expire quietly.** Check that the thing watching is still running.
- **Checking identity last.** Confirm it is the right person, file or version before judging the content.

## Handover
Leave one file: what is running and where, what is queued, what is half done and in which state, what waits for a person, and the next three actions. Test it by asking whether someone with no chat history could continue. No passwords or keys in it.

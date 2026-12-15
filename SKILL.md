---
name: study-material-qa
description: Answers questions over a folder of study material (.txt/.md) with citations. Ingests and chunks the files, builds a local BM25 index, retrieves the top chunks, and composes an extractive answer where every claim cites its source file and chunk number. Says not found plainly when the material does not cover the question.
author: Aryanmouli Cherupalli
---

# Study Material QA

Author: Aryanmouli Cherupalli

Answers questions strictly from study material the user provides. Retrieval is local BM25 over chunks of the user's own files; answers are verbatim sentences from that material, each with a citation. Nothing is answered from memory.

## How to trigger this skill

**Command style**

- `/study-material-qa`
- `/study-material-qa <folder> "<question>"`

**Plain-words style**

- "Answer questions from my study notes in this folder"
- "Ask my study material: <question>"
- "Use Study Material QA on these notes"
- "Find that in my study material, with sources"

**Help style**

- `/study-material-qa help`
- "study-material-qa help"
- "What does /study-material-qa do?"

When the help style is used, describe this skill in three to five plain lines: what it takes in, what it gives back, and its citation rule. Stop. Do not run the workflow.

If no folder or no question is given, ask for the missing one in one short message. Never guess a folder.

## What you give it

- **Required:** a folder of `.txt` / `.md` study files, and a question.
- **Optional:** top K chunks to retrieve (default 4) and max claims in the answer (default 4).

## Workflow

1. Confirm the folder exists and contains at least one `.txt` or `.md` file; otherwise say so and stop.
2. Ingest: run the companion CLI `ingest` command (or the library `ingestDirectory`) to chunk the files and build the BM25 index.
3. Ask: run `ask "<question>"` (or `answerQuestion`) to retrieve the top chunks and rank their sentences.
4. Check every returned claim carries a `[source-file, chunk N]` citation; drop any claim that does not.
5. Present the answer in the exact output format below.
6. If the result is not found, present the not-found line exactly; do not fill the gap from general knowledge.

The companion CLI in this repo does steps 2 to 4 mechanically: `node dist/src/cli.js ingest <folder>` then `node dist/src/cli.js ask "<question>"`.

## Exact output format

```text
Question: <the question>

- <verbatim sentence from the material> [<source-file>, chunk <N>]
- <verbatim sentence from the material> [<source-file>, chunk <N>]

Sources used: [<source-file>, chunk <N>], ...
```

Not found:

```text
Question: <the question>

No answer found in the study material for that question. Try different wording, or ingest more material.
```

## Honesty rules

- Only sentences that exist in the ingested material may appear as claims, quoted verbatim.
- Every claim carries a citation; an uncited claim is removed, never presented.
- Never answer from general knowledge when the material does not cover the question.
- Never invent a source file, chunk number, date, or fact.
- State plainly that retrieval is lexical: if a search misses, suggest rephrasing with terms from the material.

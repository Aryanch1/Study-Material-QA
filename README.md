# Study Material QA

Question answering over your own study material, with citations. Ingest `.txt` and `.md` study files, build a local BM25 index, and ask questions. Every answer is extractive: each claim is a sentence taken from your material and carries a citation like `[biology.md, chunk 1]`, so you can always check the source. No external API key is required and nothing leaves your machine.

Author: Aryanmouli Cherupalli

## Why this exists

Study notes are only useful if you can find the right paragraph fast, and trust what you find. Generic chatbots answer from memory and can invent facts. Study Material QA answers only from the files you give it: if the material does not contain the answer, it says so plainly instead of guessing.

## Features

- Ingest a folder of `.txt` / `.md` files (subfolders included); other file types are ignored
- Paragraph-aware chunking with overlapping word windows for long paragraphs
- Local TF-IDF / BM25-style ranking (k1 = 1.5, b = 0.75), zero dependencies at runtime
- Extractive answers: the best matching sentences, verbatim, each with a `[source-file, chunk N]` citation
- Honest not-found response when the material does not cover the question
- Index saved as plain JSON, so it can be inspected, shared, or rebuilt at any time
- CLI with `ingest`, `ask`, and `list` commands, plus a typed library API

## Architecture

```text
study files (.txt/.md)
        |
   ingest.ts  ---- reads files, strips markdown syntax
        |
   chunker.ts ---- paragraph-aware chunks (max 120 words, 20 word overlap)
        |
 index-store.ts -- Bm25Index: document frequencies, average length, BM25 search
        |
      qa.ts ------ retrieves top chunks, ranks their sentences, builds cited claims
        |
     cli.ts ------ ingest / ask / list commands; index persisted as JSON
```

- `src/tokenizer.ts` — lowercasing tokenizer with a stopword list, and a sentence splitter
- `src/chunker.ts` — chunking with validation of window and overlap options
- `src/index-store.ts` — `Bm25Index` with `addChunks`, `search`, `sources`, and JSON round trip
- `src/ingest.ts` — recursive directory ingest for `.txt` / `.md`
- `src/qa.ts` — extractive answer composition; every claim gets a citation
- `src/cli.ts` — command line entry point

## How to run

```bash
npm install
npm run build

# 1. Build the index from a folder of study material
node dist/src/cli.js ingest examples --index .study-index.json

# 2. Ask a question
node dist/src/cli.js ask "What is photosynthesis and where does it happen?" --index .study-index.json

# 3. Inspect what is indexed
node dist/src/cli.js list --index .study-index.json
```

Library use:

```ts
import { Bm25Index, ingestDirectory, answerQuestion } from "study-material-qa";

const index = new Bm25Index();
index.addChunks(ingestDirectory("examples"));
const answer = answerQuestion(index, "When was the Bastille stormed?");
console.log(answer.text);
```

## Real demo output

Captured from an actual run against the sample material in `examples/` (biology and history notes):

```text
$ node dist/src/cli.js ingest examples --index .study-index.json
Ingested 2 file(s), 9 chunk(s).
  - biology.md
  - history.txt
Index saved to .study-index.json

$ node dist/src/cli.js ask "What is photosynthesis and where does it happen?" --index .study-index.json
Question: What is photosynthesis and where does it happen?

- The overall equation for photosynthesis is carbon dioxide plus water, using light energy, producing glucose plus oxygen. [biology.md, chunk 2]
- The rate of photosynthesis increases with light intensity up to a saturation point. [biology.md, chunk 2]
- Temperature and carbon dioxide concentration also limit the rate of photosynthesis. [biology.md, chunk 2]
- Photosynthesis is the process by which green plants convert sunlight, water, and carbon dioxide into glucose and oxygen. [biology.md, chunk 1]

Sources used: [biology.md, chunk 2], [biology.md, chunk 1]

$ node dist/src/cli.js ask "When was the Bastille stormed?" --index .study-index.json
Question: When was the Bastille stormed?

- The Storming of the Bastille took place on 14 July 1789. [history.txt, chunk 1]
- The Bastille was a fortress prison in Paris, and its fall became a symbol of the revolution. [history.txt, chunk 1]

Sources used: [history.txt, chunk 1]
```

## Tests

```bash
npm test        # builds, then runs the node test runner suite
npm run typecheck
```

Test output from the current build:

```text
✔ tokenize lowercases, drops stopwords and punctuation
✔ splitSentences splits on sentence boundaries
✔ chunkText creates indexed chunks and validates options
✔ chunkText splits long paragraphs with overlap windows
✔ BM25 ranks the relevant chunk first
✔ index round trips through JSON
✔ ingestDirectory reads txt and md, ignores other files
✔ answerQuestion cites every claim and reports not-found honestly
✔ examples folder ingests and answers a real question
ℹ tests 9
ℹ pass 9
ℹ fail 0
```

Strict TypeScript typecheck (`tsc --noEmit`, `strict: true`) passes with zero errors.

## Honesty rules

- Answers contain only sentences that exist in the ingested material, quoted verbatim.
- Every claim carries a citation naming the source file and chunk number.
- A question the material does not cover returns a plain not-found message, never an invented answer.
- Retrieval is lexical (BM25), so wording matters: rephrase a question with terms from the material if a search misses.

## License

MIT License. Copyright (c) 2026 Aryanmouli Cherupalli. See [LICENSE](LICENSE).

© Aryanmouli Cherupalli

#!/usr/bin/env node
import * as fs from "fs";
import { Bm25Index } from "./index-store";
import { ingestDirectory } from "./ingest";
import { answerQuestion } from "./qa";

function argValue(args: string[], flag: string, fallback: string): string {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1]! : fallback;
}

function saveIndex(index: Bm25Index, file: string): void {
  fs.writeFileSync(file, JSON.stringify(index.toJSON(), null, 2), "utf8");
}
function loadIndex(file: string): Bm25Index {
  if (!fs.existsSync(file)) throw new Error(`Index file not found: ${file}. Run ingest first.`);
  return Bm25Index.fromJSON(JSON.parse(fs.readFileSync(file, "utf8")));
}

export function main(argv: string[]): number {
  const [cmd, ...rest] = argv;
  try {
    if (cmd === "ingest") {
      const dir = rest[0];
      if (!dir) { console.error("Usage: study-qa ingest <directory> [--index <file>]"); return 2; }
      const indexFile = argValue(rest, "--index", ".study-index.json");
      const chunks = ingestDirectory(dir);
      const index = new Bm25Index();
      index.addChunks(chunks);
      saveIndex(index, indexFile);
      console.log(`Ingested ${index.sources().length} file(s), ${index.size} chunk(s).`);
      for (const s of index.sources()) console.log(`  - ${s}`);
      console.log(`Index saved to ${indexFile}`);
      return 0;
    }
    if (cmd === "list") {
      const index = loadIndex(argValue(rest, "--index", ".study-index.json"));
      console.log(`${index.size} chunk(s) from ${index.sources().length} file(s):`);
      for (const c of index.allChunks) {
        console.log(`  [${c.source}, chunk ${c.index}] ${c.text.replace(/\s+/g, " ").slice(0, 90)}...`);
      }
      return 0;
    }
    if (cmd === "ask") {
      const question = rest.filter((a, i) => !a.startsWith("--") && rest[i - 1] !== "--index" && rest[i - 1] !== "--top").join(" ");
      if (!question) { console.error('Usage: study-qa ask "<question>" [--index <file>] [--top <n>]'); return 2; }
      const index = loadIndex(argValue(rest, "--index", ".study-index.json"));
      const top = Number(argValue(rest, "--top", "4")) || 4;
      const answer = answerQuestion(index, question, top);
      console.log(`Question: ${question}\n`);
      console.log(answer.text);
      if (answer.found) {
        console.log(`\nSources used: ${[...new Set(answer.claims.map((c) => c.citation))].join(", ")}`);
      }
      return 0;
    }
    console.log("Study Material QA\n\nCommands:\n  ingest <directory> [--index <file>]   Chunk .txt/.md files and build the index\n  ask \"<question>\" [--index <file>] [--top <n>]   Answer with citations\n  list [--index <file>]                 List indexed chunks");
    return cmd ? 2 : 0;
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    return 1;
  }
}

if (require.main === module) process.exit(main(process.argv.slice(2)));

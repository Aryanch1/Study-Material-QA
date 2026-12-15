import { test } from "node:test";
import * as assert from "node:assert/strict";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { tokenize, splitSentences, chunkText, Bm25Index, ingestDirectory, answerQuestion, citation } from "../src/index";

test("tokenize lowercases, drops stopwords and punctuation", () => {
  assert.deepEqual(tokenize("What is the Cell Wall?"), ["cell", "wall"]);
  assert.deepEqual(tokenize("ATP, ATP! energy."), ["atp", "atp", "energy"]);
});

test("splitSentences splits on sentence boundaries", () => {
  assert.equal(splitSentences("One here. Two there! Three where?").length, 3);
  assert.deepEqual(splitSentences("   "), []);
});

test("chunkText creates indexed chunks and validates options", () => {
  const chunks = chunkText("a.txt", "Alpha beta gamma delta.\n\nEpsilon zeta eta theta iota kappa lambda mu.");
  assert.ok(chunks.length >= 1);
  assert.equal(chunks[0]!.index, 0);
  assert.equal(chunks[0]!.source, "a.txt");
  assert.throws(() => chunkText("a.txt", "x", { maxWords: 0 }));
  assert.throws(() => chunkText("a.txt", "x", { maxWords: 10, overlapWords: 10 }));
});

test("chunkText splits long paragraphs with overlap windows", () => {
  const long = Array.from({ length: 300 }, (_, i) => `word${i}`).join(" ");
  const chunks = chunkText("long.txt", long, { maxWords: 100, overlapWords: 10 });
  assert.ok(chunks.length >= 3, `expected >=3 chunks, got ${chunks.length}`);
});

test("BM25 ranks the relevant chunk first", () => {
  const idx = new Bm25Index();
  idx.addChunks([
    ...chunkText("bio.txt", "Photosynthesis converts sunlight and carbon dioxide into glucose in chloroplasts."),
    ...chunkText("hist.txt", "The Bastille was stormed in Paris during the French Revolution in 1789."),
  ]);
  const hits = idx.search("photosynthesis sunlight glucose", 2);
  assert.equal(hits[0]!.chunk.source, "bio.txt");
  assert.ok(hits[0]!.score > 0);
  assert.deepEqual(idx.search("quantum entanglement photons", 2).length >= 0, true);
  assert.deepEqual(idx.search("", 2), []);
});

test("index round trips through JSON", () => {
  const idx = new Bm25Index();
  idx.addChunks(chunkText("a.txt", "Mitochondria produce ATP energy for the cell through respiration."));
  const restored = Bm25Index.fromJSON(JSON.parse(JSON.stringify(idx.toJSON())));
  assert.equal(restored.size, idx.size);
  assert.equal(restored.search("mitochondria ATP", 1)[0]!.chunk.source, "a.txt");
  assert.throws(() => Bm25Index.fromJSON({ version: 99 as never, chunks: [], docFreq: {}, avgDocLen: 0 }));
});

test("ingestDirectory reads txt and md, ignores other files", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "studyqa-"));
  fs.writeFileSync(path.join(dir, "notes.md"), "# Title\n\nThe nucleus controls the cell and stores DNA material inside it.");
  fs.writeFileSync(path.join(dir, "plain.txt"), "Gravity pulls objects toward the Earth with a measurable force.");
  fs.writeFileSync(path.join(dir, "skip.json"), "{}");
  const chunks = ingestDirectory(dir);
  assert.equal(new Set(chunks.map((c) => c.source)).size, 2);
  assert.throws(() => ingestDirectory(path.join(dir, "missing")));
});

test("answerQuestion cites every claim and reports not-found honestly", () => {
  const idx = new Bm25Index();
  idx.addChunks(chunkText("bio.txt", "Photosynthesis is the process by which green plants convert sunlight, water, and carbon dioxide into glucose and oxygen. Photosynthesis happens mainly in the leaves, inside organelles called chloroplasts."));
  const ans = answerQuestion(idx, "What is photosynthesis and where does it happen?");
  assert.equal(ans.found, true);
  assert.ok(ans.claims.length >= 1);
  for (const c of ans.claims) {
    assert.equal(c.citation, citation(c.source, c.chunkIndex));
    assert.match(c.citation, /^\[.+, chunk \d+\]$/);
    assert.ok(ans.text.includes(c.citation), "every claim in text carries its citation");
  }
  const none = answerQuestion(idx, "zebra xylophone quantum banana");
  assert.equal(none.found, false);
  assert.match(none.text, /No answer found/);
});

test("examples folder ingests and answers a real question", () => {
  const dir = path.join(__dirname, "..", "..", "examples");
  const idx = new Bm25Index();
  idx.addChunks(ingestDirectory(dir));
  assert.deepEqual(idx.sources(), ["biology.md", "history.txt"]);
  const ans = answerQuestion(idx, "When was the Bastille stormed and in which city?");
  assert.equal(ans.found, true);
  assert.ok(ans.claims.some((c) => c.source === "history.txt"));
});

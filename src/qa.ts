import { Bm25Index } from "./index-store";
import { Answer, Claim } from "./types";
import { splitSentences, tokenize } from "./tokenizer";

export function citation(source: string, chunkIndex: number): string {
  return `[${source}, chunk ${chunkIndex}]`;
}

/**
 * Extractive QA: retrieve top chunks with BM25, rank their sentences against
 * the question, and return the best sentences verbatim as claims. Every claim
 * carries a citation, so nothing is asserted without a source.
 */
export function answerQuestion(index: Bm25Index, question: string, topK = 4, maxClaims = 4): Answer {
  const retrieved = index.search(question, topK);
  const qTerms = new Set(tokenize(question));
  const claims: Claim[] = [];
  const seen = new Set<string>();

  const candidates: { sentence: string; source: string; chunkIndex: number; score: number }[] = [];
  for (const { chunk, score } of retrieved) {
    for (const sentence of splitSentences(chunk.text)) {
      const sTerms = tokenize(sentence);
      if (sTerms.length < 4) continue;
      const overlap = sTerms.filter((t) => qTerms.has(t)).length;
      candidates.push({ sentence, source: chunk.source, chunkIndex: chunk.index, score: score + overlap });
    }
  }
  candidates.sort((a, z) => z.score - a.score);
  for (const c of candidates) {
    const key = c.sentence.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    claims.push({ text: c.sentence, source: c.source, chunkIndex: c.chunkIndex, citation: citation(c.source, c.chunkIndex) });
    if (claims.length >= maxClaims) break;
  }

  const found = claims.length > 0;
  const text = found
    ? claims.map((c) => `- ${c.text} ${c.citation}`).join("\n")
    : "No answer found in the study material for that question. Try different wording, or ingest more material.";
  return { question, found, claims, retrieved, text };
}

import { Chunk, IndexData, ScoredChunk } from "./types";
import { tokenize } from "./tokenizer";

/** Local BM25 index over chunks. No external service or API key is involved. */
export class Bm25Index {
  private chunks: Chunk[] = [];
  private docFreq = new Map<string, number>();
  private avgDocLen = 0;

  addChunks(chunks: Chunk[]): void {
    for (const c of chunks) this.chunks.push(c);
    this.rebuild();
  }

  private rebuild(): void {
    this.docFreq.clear();
    let total = 0;
    for (const c of this.chunks) {
      total += c.tokens.length;
      for (const term of new Set(c.tokens)) {
        this.docFreq.set(term, (this.docFreq.get(term) ?? 0) + 1);
      }
    }
    this.avgDocLen = this.chunks.length ? total / this.chunks.length : 0;
  }

  get size(): number { return this.chunks.length; }
  get allChunks(): readonly Chunk[] { return this.chunks; }
  sources(): string[] { return [...new Set(this.chunks.map((c) => c.source))].sort(); }

  search(query: string, topK = 5): ScoredChunk[] {
    const qTokens = [...new Set(tokenize(query))];
    if (!qTokens.length || !this.chunks.length) return [];
    const k1 = 1.5, b = 0.75, n = this.chunks.length;
    const scored: ScoredChunk[] = [];
    for (const chunk of this.chunks) {
      const tf = new Map<string, number>();
      for (const t of chunk.tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
      let score = 0;
      for (const term of qTokens) {
        const f = tf.get(term) ?? 0;
        if (!f) continue;
        const df = this.docFreq.get(term) ?? 0;
        const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
        const denom = f + k1 * (1 - b + b * (this.avgDocLen ? chunk.tokens.length / this.avgDocLen : 1));
        score += idf * ((f * (k1 + 1)) / denom);
      }
      if (score > 0) scored.push({ chunk, score });
    }
    scored.sort((a, z) => z.score - a.score || a.chunk.index - z.chunk.index);
    return scored.slice(0, topK);
  }

  toJSON(): IndexData {
    const docFreq: Record<string, number> = {};
    for (const [k, v] of this.docFreq) docFreq[k] = v;
    return { version: 1, chunks: this.chunks, docFreq, avgDocLen: this.avgDocLen };
  }

  static fromJSON(data: IndexData): Bm25Index {
    if (data.version !== 1) throw new Error(`Unsupported index version: ${String(data.version)}`);
    const idx = new Bm25Index();
    idx.addChunks(data.chunks);
    return idx;
  }
}

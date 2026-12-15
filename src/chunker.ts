import { Chunk } from "./types";
import { tokenize } from "./tokenizer";

export interface ChunkOptions {
  maxWords?: number;
  overlapWords?: number;
}

/** Split a document into overlapping word-window chunks, preferring paragraph breaks. */
export function chunkText(source: string, text: string, options: ChunkOptions = {}): Chunk[] {
  const maxWords = options.maxWords ?? 120;
  const overlap = options.overlapWords ?? 20;
  if (maxWords <= 0) throw new Error("maxWords must be positive");
  if (overlap < 0 || overlap >= maxWords) throw new Error("overlapWords must be >= 0 and < maxWords");

  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const units: string[] = [];
  for (const p of paragraphs) {
    const words = p.split(/\s+/);
    if (words.length <= maxWords) { units.push(p); continue; }
    let i = 0;
    while (i < words.length) {
      units.push(words.slice(i, i + maxWords).join(" "));
      i += maxWords - overlap;
    }
  }
  // Merge very small units into the previous chunk to avoid fragment chunks.
  const merged: string[] = [];
  for (const u of units) {
    const prev = merged[merged.length - 1];
    if (prev !== undefined && u.split(/\s+/).length < 25 && prev.split(/\s+/).length + u.split(/\s+/).length <= maxWords) {
      merged[merged.length - 1] = prev + "\n\n" + u;
    } else merged.push(u);
  }
  return merged.map((t, i) => ({
    id: `${source}#${i}`,
    source,
    index: i,
    text: t,
    tokens: tokenize(t),
  }));
}

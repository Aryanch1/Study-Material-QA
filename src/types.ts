export interface Chunk {
  id: string;
  source: string;
  index: number;
  text: string;
  tokens: string[];
}

export interface ScoredChunk {
  chunk: Chunk;
  score: number;
}

export interface Claim {
  text: string;
  source: string;
  chunkIndex: number;
  citation: string;
}

export interface Answer {
  question: string;
  found: boolean;
  claims: Claim[];
  retrieved: ScoredChunk[];
  text: string;
}

export interface IndexData {
  version: 1;
  chunks: Chunk[];
  docFreq: Record<string, number>;
  avgDocLen: number;
}

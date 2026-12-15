import * as fs from "fs";
import * as path from "path";
import { Chunk } from "./types";
import { chunkText, ChunkOptions } from "./chunker";

export function listStudyFiles(dir: string): string[] {
  const out: string[] = [];
  const walk = (d: string): void => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(txt|md)$/i.test(entry.name)) out.push(full);
    }
  };
  walk(dir);
  return out.sort();
}

export function ingestDirectory(dir: string, options: ChunkOptions = {}): Chunk[] {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
    throw new Error(`Not a directory: ${dir}`);
  }
  const chunks: Chunk[] = [];
  for (const file of listStudyFiles(dir)) {
    const rel = path.relative(dir, file) || path.basename(file);
    const text = fs.readFileSync(file, "utf8");
    // Strip common markdown syntax so retrieval and sentences stay readable.
    const plain = text.replace(/^#{1,6}\s+/gm, "").replace(/[*_`>]/g, "");
    chunks.push(...chunkText(rel, plain, options));
  }
  return chunks;
}

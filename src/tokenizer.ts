const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "but", "if", "then", "else", "of", "at",
  "by", "for", "with", "about", "into", "through", "after", "over", "between",
  "out", "against", "during", "without", "before", "under", "around", "among",
  "is", "am", "are", "was", "were", "be", "been", "being", "have", "has", "had",
  "do", "does", "did", "will", "would", "shall", "should", "can", "could",
  "may", "might", "must", "i", "you", "he", "she", "it", "we", "they", "this",
  "that", "these", "those", "what", "which", "who", "whom", "when", "where",
  "why", "how", "in", "on", "to", "from", "as",
]);

export function tokenize(text: string): string[] {
  const raw = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return raw.filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

export function splitSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  const parts = cleaned.match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) ?? [cleaned];
  return parts.map((s) => s.trim()).filter((s) => s.length > 0);
}

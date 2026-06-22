import type { ChunkRecord, RetrievedChunk, SourceCitation } from "@/lib/types";

type RetrievalOptions = {
  limit?: number;
  analysisTitle?: string;
  preferSourceDiversity?: boolean;
  perDocumentLimit?: number;
};

const STOP_WORDS = new Set([
  "acaba",
  "ama",
  "ancak",
  "artık",
  "ayrıca",
  "bazı",
  "ben",
  "beri",
  "bir",
  "biri",
  "birkaç",
  "biz",
  "bu",
  "buna",
  "bunu",
  "da",
  "daha",
  "de",
  "diye",
  "en",
  "gibi",
  "hem",
  "her",
  "ile",
  "ise",
  "için",
  "kadar",
  "mi",
  "ne",
  "neden",
  "nasıl",
  "o",
  "olan",
  "olarak",
  "oldu",
  "olduğu",
  "olup",
  "sonra",
  "şu",
  "ve",
  "veya",
  "ya",
  "yani"
]);

export function tokenize(input: string) {
  return input
    .toLocaleLowerCase("tr-TR")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9çğıöşü\s]/gi, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}

function termFrequency(tokens: string[]) {
  const map = new Map<string, number>();
  for (const token of tokens) {
    map.set(token, (map.get(token) ?? 0) + 1);
  }
  return map;
}

function scoreChunk(questionTerms: Map<string, number>, chunk: ChunkRecord) {
  const chunkTerms = termFrequency(tokenize(chunk.text));
  let score = 0;

  for (const [term, questionWeight] of questionTerms.entries()) {
    const chunkWeight = chunkTerms.get(term) ?? 0;
    if (chunkWeight > 0) {
      score += questionWeight * (1 + Math.log(1 + chunkWeight));
    }
  }

  return score / Math.sqrt(Math.max(1, chunk.text.length / 1000));
}

function expansionForAnalysis(analysisTitle?: string) {
  const normalizedTitle = tokenize(analysisTitle ?? "").join(" ");

  if (normalizedTitle.includes("ozet")) {
    return "taraflar yükümlülük ödeme fesih süre ceza uyuşmazlık konu";
  }

  if (normalizedTitle.includes("risk")) {
    return "risk belirsiz ceza cezai şart temerrüt fesih sorumluluk yaptırım uyuşmazlık";
  }

  if (
    normalizedTitle.includes("tarih") ||
    normalizedTitle.includes("yukumluluk") ||
    normalizedTitle.includes("cikar")
  ) {
    return "tarih süre gün bildirim ödeme vade teslim yükümlülük gecikme";
  }

  if (normalizedTitle.includes("fesih")) {
    return "fesih sona erdirme bildirim ihbar süre tazminat cezai şart sonuç";
  }

  return "";
}

function selectWithSourceDiversity(
  chunks: RetrievedChunk[],
  limit: number,
  perDocumentLimit: number
) {
  const selected: RetrievedChunk[] = [];
  const selectedIds = new Set<string>();
  const perDocumentCounts = new Map<string, number>();

  for (const chunk of chunks) {
    const currentCount = perDocumentCounts.get(chunk.documentId) ?? 0;
    if (currentCount >= perDocumentLimit) continue;

    selected.push(chunk);
    selectedIds.add(chunk.id);
    perDocumentCounts.set(chunk.documentId, currentCount + 1);

    if (selected.length >= limit) {
      return selected.sort((a, b) => b.score - a.score);
    }
  }

  for (const chunk of chunks) {
    if (selectedIds.has(chunk.id)) continue;

    selected.push(chunk);

    if (selected.length >= limit) {
      break;
    }
  }

  return selected.sort((a, b) => b.score - a.score);
}

export function retrieveRelevantChunks(
  question: string,
  chunks: ChunkRecord[],
  options: number | RetrievalOptions = 5
): RetrievedChunk[] {
  const config: RetrievalOptions =
    typeof options === "number" ? { limit: options } : options;
  const limit = config.limit ?? 5;
  const expandedQuestion = [question, expansionForAnalysis(config.analysisTitle)]
    .filter(Boolean)
    .join(" ");
  const questionTerms = termFrequency(tokenize(expandedQuestion));

  if (questionTerms.size === 0) {
    return chunks.slice(0, limit).map((chunk) => ({ ...chunk, score: 0 }));
  }

  const scoredChunks = chunks
    .map((chunk) => ({ ...chunk, score: scoreChunk(questionTerms, chunk) }))
    .sort((a, b) => b.score - a.score);
  const positiveChunks = scoredChunks.filter((chunk) => chunk.score > 0);
  const candidates = positiveChunks.length > 0 ? positiveChunks : scoredChunks;

  if (!config.preferSourceDiversity) {
    return candidates.slice(0, limit);
  }

  return selectWithSourceDiversity(
    candidates,
    limit,
    config.perDocumentLimit ?? 3
  );
}

export function toSourceCitations(chunks: RetrievedChunk[]): SourceCitation[] {
  return chunks.map((chunk) => ({
    documentId: chunk.documentId,
    documentName: chunk.documentName,
    chunkId: chunk.id,
    chunkIndex: chunk.chunkIndex,
    fileType: chunk.fileType,
    text: chunk.text,
    preview:
      chunk.text.length > 220 ? `${chunk.text.slice(0, 220).trim()}...` : chunk.text
  }));
}

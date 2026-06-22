import type { ChunkRecord } from "@/lib/types";

const MAX_CHUNK_SIZE = 1100;
const MIN_CHUNK_SIZE = 700;
const OVERLAP_SIZE = 180;

export function normalizeText(input: string) {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[ \f\v]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function sliceWithWordBoundary(text: string, start: number, maxSize: number) {
  const proposedEnd = Math.min(start + maxSize, text.length);
  if (proposedEnd >= text.length) return text.length;

  const boundary = text.lastIndexOf(" ", proposedEnd);
  if (boundary <= start + MIN_CHUNK_SIZE) return proposedEnd;
  return boundary;
}

export function splitTextIntoChunks(text: string) {
  const cleanText = normalizeText(text);
  const chunks: string[] = [];
  let cursor = 0;

  while (cursor < cleanText.length) {
    const end = sliceWithWordBoundary(cleanText, cursor, MAX_CHUNK_SIZE);
    const chunk = cleanText.slice(cursor, end).trim();

    if (chunk.length > 0) {
      chunks.push(chunk);
    }

    if (end >= cleanText.length) break;
    cursor = Math.max(0, end - OVERLAP_SIZE);
  }

  return chunks;
}

export function buildChunkRecords(params: {
  documentId: string;
  documentName: string;
  fileType?: string;
  text: string;
  createdAt: string;
}): ChunkRecord[] {
  return splitTextIntoChunks(params.text).map((chunkText, index) => ({
    id: `${params.documentId}-chunk-${index + 1}`,
    documentId: params.documentId,
    documentName: params.documentName,
    fileType: params.fileType,
    chunkIndex: index + 1,
    text: chunkText,
    createdAt: params.createdAt
  }));
}

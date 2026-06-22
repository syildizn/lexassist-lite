import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import {
  getUploadsDir,
  readChunks,
  readDocuments,
  writeChunks,
  writeDocuments
} from "@/lib/storage";
import { buildChunkRecords, normalizeText } from "@/lib/text-processing";
import type { ChunkRecord, DocumentRecord } from "@/lib/types";

export class UnsupportedDocumentFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsupportedDocumentFormatError";
  }
}

export class DocumentProcessingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DocumentProcessingError";
  }
}

type IngestDocumentInput = {
  originalName: string;
  mimeType: string;
  fileBuffer: Buffer;
  size: number;
};

type IngestDocumentResult = {
  document: DocumentRecord;
  chunks: ChunkRecord[];
};

function getFileType(fileName: string) {
  const extension = path.extname(fileName).replace(".", "").toUpperCase();
  return extension || "TXT";
}

function sanitizeFileName(fileName: string) {
  const parsed = path.parse(fileName);
  const safeBase =
    parsed.name
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 90) || "dokuman";

  return `${safeBase}${parsed.ext.toLowerCase() || ".txt"}`;
}

async function extractDocxText(fileBuffer: Buffer) {
  try {
    const mammothModule = await import("mammoth");
    const mammoth = mammothModule.default ?? mammothModule;
    const result = await mammoth.extractRawText({ buffer: fileBuffer });
    return result.value;
  } catch {
    throw new DocumentProcessingError(
      "DOCX dosyasından metin çıkarılamadı. Lütfen dosyanın bozuk olmadığını kontrol edin veya içeriği TXT/MD olarak yükleyin."
    );
  }
}

export async function extractTextFromDocument(
  originalName: string,
  fileBuffer: Buffer
) {
  const extension = path.extname(originalName).toLowerCase();

  if (extension === ".txt" || extension === ".md") {
    return normalizeText(fileBuffer.toString("utf8").replace(/^\uFEFF/, ""));
  }

  if (extension === ".docx") {
    return normalizeText(await extractDocxText(fileBuffer));
  }

  if (extension === ".pdf") {
    throw new UnsupportedDocumentFormatError(
      "PDF metni çıkarılamadı. Bu dosya taranmış/görsel tabanlı olabilir veya demo PDF ayrıştırıcısı tarafından desteklenmiyor. Lütfen TXT, MD veya DOCX formatını deneyin."
    );
  }

  throw new UnsupportedDocumentFormatError(
    "Bu dosya formatı desteklenmiyor. Lütfen TXT, MD veya DOCX yükleyin."
  );
}

export async function ingestDocument({
  originalName,
  mimeType,
  fileBuffer,
  size
}: IngestDocumentInput): Promise<IngestDocumentResult> {
  const extractedText = await extractTextFromDocument(originalName, fileBuffer);

  if (extractedText.length < 20) {
    throw new DocumentProcessingError(
      "Dokümanda işlenebilir yeterli metin bulunamadı."
    );
  }

  const uploadedAt = new Date().toISOString();
  const documentId = randomUUID();
  const fileType = getFileType(originalName);
  const safeName = sanitizeFileName(originalName);
  const storedFileName = `${documentId}-${safeName}`;
  const chunks = buildChunkRecords({
    documentId,
    documentName: originalName,
    fileType,
    text: extractedText,
    createdAt: uploadedAt
  });

  if (chunks.length === 0) {
    throw new DocumentProcessingError("Doküman parçalara ayrılamadı.");
  }

  const documentRecord: DocumentRecord = {
    id: documentId,
    name: originalName,
    originalName,
    storedFileName,
    fileType,
    mimeType,
    size,
    uploadedAt,
    chunkCount: chunks.length
  };

  const uploadsDir = getUploadsDir();
  await fs.mkdir(uploadsDir, { recursive: true });
  await fs.writeFile(path.join(uploadsDir, storedFileName), fileBuffer);

  const [documents, existingChunks] = await Promise.all([
    readDocuments(),
    readChunks()
  ]);

  await Promise.all([
    writeDocuments([...documents, documentRecord]),
    writeChunks([...existingChunks, ...chunks])
  ]);

  return {
    document: documentRecord,
    chunks
  };
}

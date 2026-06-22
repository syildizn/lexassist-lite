import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { ingestDocument } from "@/lib/document-ingestion";
import { ensureDataStore, readDocuments } from "@/lib/storage";

export const runtime = "nodejs";

const SAMPLE_DOCUMENTS = [
  "kira-sozlesmesi.txt",
  "hizmet-sozlesmesi.txt",
  "dava-ozeti.txt"
];

export async function POST() {
  await ensureDataStore();

  const sampleDir = path.join(process.cwd(), "sample-documents");
  const existingDocuments = await readDocuments();
  const existingNames = new Set(
    existingDocuments.map((document) => document.originalName)
  );
  const imported: string[] = [];
  const skipped: string[] = [];

  for (const fileName of SAMPLE_DOCUMENTS) {
    if (existingNames.has(fileName)) {
      skipped.push(fileName);
      continue;
    }

    const filePath = path.join(sampleDir, fileName);
    const fileBuffer = await fs.readFile(filePath);

    await ingestDocument({
      originalName: fileName,
      mimeType: "text/plain",
      fileBuffer,
      size: fileBuffer.byteLength
    });

    imported.push(fileName);
  }

  return NextResponse.json({
    imported,
    skipped,
    message:
      imported.length > 0
        ? "Örnek dokümanlar yüklendi ve indekslendi."
        : "Örnek dokümanlar zaten yerel indekste bulunuyor."
  });
}

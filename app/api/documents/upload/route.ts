import { NextRequest, NextResponse } from "next/server";
import {
  DocumentProcessingError,
  ingestDocument,
  UnsupportedDocumentFormatError
} from "@/lib/document-ingestion";

export const runtime = "nodejs";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function isUploadedFile(value: FormDataEntryValue | null): value is File {
  return (
    typeof value === "object" &&
    value !== null &&
    "arrayBuffer" in value &&
    "name" in value &&
    "size" in value
  );
}

export async function POST(request: NextRequest) {
  const formData = await request.formData().catch(() => null);

  if (!formData) {
    return NextResponse.json(
      { error: "Yükleme isteği okunamadı. Lütfen dosyayı tekrar seçip deneyin." },
      { status: 400 }
    );
  }

  const upload = formData.get("file");

  if (!isUploadedFile(upload)) {
    return NextResponse.json(
      { error: "Yüklenecek doküman bulunamadı. Lütfen bir dosya seçin." },
      { status: 400 }
    );
  }

  const originalName = upload.name || "dokuman.txt";

  if (upload.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "Dosya boyutu 5 MB sınırını aşmamalı." },
      { status: 400 }
    );
  }

  const arrayBuffer = await upload.arrayBuffer();
  const fileBuffer = Buffer.from(arrayBuffer);

  try {
    const result = await ingestDocument({
      originalName,
      mimeType: upload.type || "application/octet-stream",
      fileBuffer,
      size: upload.size
    });

    return NextResponse.json(result);
  } catch (error) {
    if (
      error instanceof UnsupportedDocumentFormatError ||
      error instanceof DocumentProcessingError
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(
      { error: "Doküman yüklenirken beklenmeyen bir sorun oluştu." },
      { status: 500 }
    );
  }
}

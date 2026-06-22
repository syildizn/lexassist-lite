import { NextResponse } from "next/server";
import { readDocuments } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET() {
  const documents = await readDocuments();

  return NextResponse.json({
    documents: documents.sort(
      (a, b) =>
        new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    )
  });
}

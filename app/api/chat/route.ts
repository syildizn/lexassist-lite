import { NextRequest, NextResponse } from "next/server";
import { generateAnswer } from "@/lib/ai/providers";
import { appendAiLog, readChunks } from "@/lib/storage";
import { retrieveRelevantChunks, toSourceCitations } from "@/lib/retrieval";
import type { AiLogRecord, ChunkRecord, QueryScopeSummary } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const startedAt = Date.now();
  const body = (await request.json().catch(() => null)) as {
    question?: string;
    documentIds?: string[];
    analysisTitle?: string;
    title?: string;
  } | null;
  const question = body?.question?.trim() ?? "";
  const analysisTitle = body?.analysisTitle?.trim() || body?.title?.trim();

  if (question.length < 3) {
    return NextResponse.json(
      { error: "Lütfen daha açık bir soru yazın." },
      { status: 400 }
    );
  }

  const chunks = await readChunks();
  const requestedDocumentIds = Array.isArray(body?.documentIds)
    ? [
        ...new Set(
          body.documentIds
            .filter((id): id is string => typeof id === "string")
            .map((id) => id.trim())
            .filter(Boolean)
        )
      ]
    : [];
  const scopedChunks =
    requestedDocumentIds.length > 0
      ? chunks.filter((chunk: ChunkRecord) =>
          requestedDocumentIds.includes(chunk.documentId)
        )
      : chunks;
  const isQuickAnalysis = Boolean(analysisTitle);
  const relevantChunks = retrieveRelevantChunks(question, scopedChunks, {
    limit: isQuickAnalysis ? 10 : 5,
    analysisTitle,
    preferSourceDiversity: true,
    perDocumentLimit: isQuickAnalysis ? 2 : 3
  });
  const sources = toSourceCitations(relevantChunks);
  const sourceDocumentNames = [
    ...new Map(
      sources.map((source) => [
        source.documentId ?? source.documentName,
        source.documentName
      ])
    ).values()
  ];
  const queryScope: QueryScopeSummary = {
    mode: requestedDocumentIds.length > 0 ? "selected" : "all",
    selectedDocumentCount: requestedDocumentIds.length,
    retrievedChunkCount: sources.length,
    uniqueSourceDocumentCount: sourceDocumentNames.length,
    sourceDocumentNames
  };

  try {
    const aiResult = await generateAnswer({ question, chunks: relevantChunks });
    const log: AiLogRecord = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      provider: aiResult.provider,
      model: aiResult.model,
      analysisTitle,
      title: analysisTitle,
      question,
      answer: aiResult.answer,
      sources,
      queryScope,
      latencyMs: Date.now() - startedAt,
      limitedContext: aiResult.limitedContext,
      fallbackUsed: aiResult.fallbackUsed,
      fallbackNote: aiResult.fallbackNote
    };

    await appendAiLog(log);

    return NextResponse.json({
      answer: aiResult.answer,
      sources,
      provider: aiResult.provider,
      model: aiResult.model,
      analysisTitle,
      title: analysisTitle,
      limitedContext: aiResult.limitedContext,
      fallbackUsed: aiResult.fallbackUsed,
      fallbackNote: aiResult.fallbackNote,
      latencyMs: log.latencyMs,
      queryScope,
      logId: log.id
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "AI sağlayıcı isteği tamamlanamadı.";

    const log: AiLogRecord = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      provider: process.env.AI_PROVIDER || "mock",
      model: process.env.AI_MODEL || "",
      analysisTitle,
      title: analysisTitle,
      question,
      answer: "",
      sources,
      queryScope,
      latencyMs: Date.now() - startedAt,
      limitedContext: true,
      error: message
    };

    await appendAiLog(log);

    return NextResponse.json(
      { error: "AI sağlayıcısından cevap alınamadı. Ortam değişkenlerini kontrol edin." },
      { status: 502 }
    );
  }
}

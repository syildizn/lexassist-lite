import type { AiProviderResult, RetrievedChunk } from "@/lib/types";
import {
  DEFAULT_OPENAI_BASE_URL,
  DEFAULT_OPENAI_MODEL
} from "@/lib/ai/provider-status";
import { tokenize } from "@/lib/retrieval";

type GenerateAnswerInput = {
  question: string;
  chunks: RetrievedChunk[];
};

type ChatMessage = {
  role: "system" | "user";
  content: string;
};

const FALLBACK_NOTE =
  "OpenAI uyumlu sağlayıcı yanıt veremediği için Mock AI moduna dönüldü.";

function citationFor(chunk: RetrievedChunk) {
  return `[${chunk.documentName} / Chunk #${chunk.chunkIndex}]`;
}

function sentenceScore(sentence: string, questionTerms: Set<string>) {
  const sentenceTerms = tokenize(sentence);
  return sentenceTerms.reduce(
    (score, term) => score + (questionTerms.has(term) ? 1 : 0),
    0
  );
}

function selectEvidenceSentences(question: string, chunks: RetrievedChunk[]) {
  const questionTerms = new Set(tokenize(question));
  const candidates = chunks.flatMap((chunk) =>
    chunk.text
      .split(/(?<=[.!?])\s+|\n+/)
      .map((sentence) => sentence.trim())
      .filter((sentence) => sentence.length > 30)
      .map((sentence) => ({
        sentence,
        chunk,
        score: sentenceScore(sentence, questionTerms)
      }))
  );

  const sortedCandidates = candidates.sort(
    (a, b) => b.score - a.score || b.sentence.length - a.sentence.length
  );
  const positiveCandidates = sortedCandidates.filter((candidate) => candidate.score > 0);
  const candidatePool =
    positiveCandidates.length > 0 ? positiveCandidates : sortedCandidates;
  const selected: typeof candidatePool = [];
  const selectedIds = new Set<string>();
  const perDocumentCounts = new Map<string, number>();

  for (const candidate of candidatePool) {
    const currentCount = perDocumentCounts.get(candidate.chunk.documentId) ?? 0;
    if (currentCount >= 2) continue;

    selected.push(candidate);
    selectedIds.add(`${candidate.chunk.id}:${candidate.sentence}`);
    perDocumentCounts.set(candidate.chunk.documentId, currentCount + 1);

    if (selected.length >= 4) return selected;
  }

  for (const candidate of candidatePool) {
    const candidateId = `${candidate.chunk.id}:${candidate.sentence}`;
    if (selectedIds.has(candidateId)) continue;

    selected.push(candidate);

    if (selected.length >= 4) break;
  }

  return selected;
}

function buildMockAnswer(question: string, chunks: RetrievedChunk[]): AiProviderResult {
  if (chunks.length === 0) {
    return {
      provider: "mock",
      model: "local-mock-legal-assistant",
      limitedContext: true,
      answer:
        "Kısa cevap: Yüklenen dokümanlarda bu soruyu güvenilir biçimde cevaplamak için yeterli ilgili bölüm bulunamadı.\n\nDeğerlendirme: Lütfen daha hedefli bir soru sorun veya ilgili sözleşme, dilekçe ya da mevzuat metnini TXT/MD olarak yükleyin; DOCX için temel metin çıkarma denenir.\n\nNot: Bu çıktı hukuki görüş yerine geçmez; yalnızca yüklenen dokümanlardan getirilen bağlama dayanır."
    };
  }

  const evidence = selectEvidenceSentences(question, chunks);
  const sourceLines = chunks
    .map((chunk) => `- ${citationFor(chunk)} ilgili bağlam içinde kullanıldı.`)
    .join("\n");

  const evidenceLines =
    evidence.length > 0
      ? evidence
          .map(
            (item) =>
              `- ${item.sentence.slice(0, 260).trim()} ${citationFor(item.chunk)}`
          )
          .join("\n")
      : chunks
          .slice(0, 3)
          .map(
            (chunk) =>
              `- İlgili parçada konuya dair bağlam bulundu. ${citationFor(chunk)}`
          )
          .join("\n");

  const limitedContext = chunks.length < 3 || chunks.every((chunk) => chunk.score < 1.2);

  return {
    provider: "mock",
    model: "local-mock-legal-assistant",
    limitedContext,
    answer: `Kısa cevap: Yüklenen dokümanlardan getirilen bağlama göre soru, aşağıdaki kaynak parçalar üzerinden değerlendirilebilir. Bağlam sınırlıysa sonuç kesin hukuki kanaat olarak okunmamalıdır.\n\nÖne çıkan dayanaklar:\n${evidenceLines}\n\nKaynak kapsamı:\n${sourceLines}\n\nSınırlılık: Bu mock cevap yalnızca yerel arama ile getirilen metin parçalarına dayanır; dosyanın tamamını hukuki incelemeden geçirdiğini varsaymaz.`
  };
}

function buildMessages(question: string, chunks: RetrievedChunk[]): ChatMessage[] {
  const context = chunks
    .map(
      (chunk) =>
        `${citationFor(chunk)}\n${chunk.text}`
    )
    .join("\n\n---\n\n");

  return [
    {
      role: "system",
      content:
        "Sen LexAssist Lite adlı bir hukuk doküman asistanısın. Yalnızca verilen kaynak metinlere dayanarak Türkçe cevap ver. Kaynaklarda bulunmayan bilgiyi uydurma. Cevapta kısa değerlendirme, dayanaklar ve sınırlılık notu olsun. Her önemli iddianın yanında [Doküman Adı / Chunk #] biçiminde kaynak göster."
    },
    {
      role: "user",
      content: `Soru:\n${question}\n\nKaynak metinler:\n${context || "İlgili kaynak metin bulunamadı."}`
    }
  ];
}

function buildOpenAiEndpoint(baseUrl: string) {
  const trimmed = baseUrl.trim().replace(/\/+$/, "");
  if (!trimmed) return `${DEFAULT_OPENAI_BASE_URL}/chat/completions`;
  if (trimmed.endsWith("/chat/completions")) return trimmed;
  return `${trimmed}/chat/completions`;
}

function ensureCitations(answer: string, chunks: RetrievedChunk[]) {
  if (chunks.length === 0 || /\[[^\]]+\/\s*Chunk #\d+\]/.test(answer)) {
    return answer;
  }

  const citations = chunks.map((chunk) => citationFor(chunk)).join(", ");
  return `${answer}\n\nKaynaklar: ${citations}`;
}

async function callOpenAiCompatibleProvider({
  question,
  chunks
}: GenerateAnswerInput): Promise<AiProviderResult> {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    return buildMockAnswer(question, chunks);
  }

  const baseUrl = process.env.AI_BASE_URL?.trim() || DEFAULT_OPENAI_BASE_URL;
  const model = process.env.AI_MODEL?.trim() || DEFAULT_OPENAI_MODEL;
  const endpoint = buildOpenAiEndpoint(baseUrl);

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      messages: buildMessages(question, chunks),
      temperature: 0.2
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `OpenAI uyumlu sağlayıcı isteği başarısız oldu: ${response.status} ${errorText.slice(0, 180)}`
    );
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const answer = payload.choices?.[0]?.message?.content?.trim();

  if (!answer) {
    throw new Error("OpenAI uyumlu sağlayıcı boş cevap döndürdü.");
  }

  return {
    provider: "openai-compatible",
    model,
    limitedContext: chunks.length < 3,
    answer: ensureCitations(answer, chunks)
  };
}

export async function generateAnswer(
  input: GenerateAnswerInput
): Promise<AiProviderResult> {
  const provider = process.env.AI_PROVIDER?.trim().toLowerCase() || "mock";
  const hasApiKey = Boolean(process.env.AI_API_KEY?.trim());

  if (provider === "openai-compatible" && hasApiKey) {
    try {
      return await callOpenAiCompatibleProvider(input);
    } catch {
      return {
        ...buildMockAnswer(input.question, input.chunks),
        fallbackUsed: true,
        fallbackNote: FALLBACK_NOTE
      };
    }
  }

  return buildMockAnswer(input.question, input.chunks);
}

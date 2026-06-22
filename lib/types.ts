export type DocumentRecord = {
  id: string;
  name: string;
  originalName: string;
  storedFileName: string;
  fileType?: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  chunkCount: number;
};

export type ChunkRecord = {
  id: string;
  documentId: string;
  documentName: string;
  fileType?: string;
  chunkIndex: number;
  text: string;
  createdAt: string;
};

export type RetrievedChunk = ChunkRecord & {
  score: number;
};

export type SourceCitation = {
  documentId?: string;
  documentName: string;
  chunkId: string;
  chunkIndex: number;
  fileType?: string;
  preview: string;
  text?: string;
};

export type QueryScopeMode = "all" | "selected";

export type QueryScopeSummary = {
  mode: QueryScopeMode;
  selectedDocumentCount: number;
  retrievedChunkCount: number;
  uniqueSourceDocumentCount: number;
  sourceDocumentNames?: string[];
};

export type AiLogRecord = {
  id: string;
  createdAt: string;
  provider: string;
  model: string;
  analysisTitle?: string;
  title?: string;
  question: string;
  answer: string;
  sources: SourceCitation[];
  queryScope?: QueryScopeSummary;
  latencyMs: number;
  limitedContext: boolean;
  fallbackUsed?: boolean;
  fallbackNote?: string;
  error?: string;
};

export type AiProviderResult = {
  answer: string;
  provider: string;
  model: string;
  limitedContext: boolean;
  fallbackUsed?: boolean;
  fallbackNote?: string;
};

export type ProviderStatus = {
  providerMode: "mock" | "openai-compatible";
  hasApiKey: boolean;
  baseUrlConfigured: boolean;
  model: string | null;
};

"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type {
  AiLogRecord,
  DocumentRecord,
  ProviderStatus,
  QueryScopeMode,
  QueryScopeSummary,
  SourceCitation
} from "@/lib/types";

type DashboardProps = {
  initialDocuments: DocumentRecord[];
  initialLogs: AiLogRecord[];
  initialProviderStatus: ProviderStatus;
};

type ChatResponse = {
  answer: string;
  sources: SourceCitation[];
  provider: string;
  limitedContext: boolean;
  latencyMs?: number;
  queryScope?: QueryScopeSummary;
  fallbackUsed?: boolean;
  fallbackNote?: string;
};

const quickAnalyses = [
  {
    title: "Dokümanları Özetle",
    prompt:
      "Yüklenen dokümanları avukat bakış açısıyla kısa ve maddeli şekilde özetler misin? Önemli tarafları, yükümlülükleri ve kritik hükümleri kaynaklarıyla belirt."
  },
  {
    title: "Riskli Hükümleri Bul",
    prompt:
      "Yüklenen dokümanlarda avukat açısından dikkat edilmesi gereken riskli, belirsiz veya taraflardan biri aleyhine sonuç doğurabilecek hükümler var mı? Her bulguyu önem derecesi ve kaynak bilgisiyle açıkla."
  },
  {
    title: "Son Tarih ve Yükümlülükleri Çıkar",
    prompt:
      "Yüklenen dokümanlarda geçen tarihleri, bildirim sürelerini, ödeme yükümlülüklerini, cezai şartları ve tarafların yerine getirmesi gereken işleri maddeler halinde çıkar. Her maddeye kaynak ekle."
  },
  {
    title: "Fesih Şartlarını İncele",
    prompt:
      "Yüklenen dokümanlarda fesih şartları, bildirim süreleri ve fesih halinde doğacak sonuçlar nasıl düzenlenmiş? Kaynak göstererek açıkla."
  }
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} bayt`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function providerLabel(value: string) {
  if (value === "openai-compatible") return "OpenAI uyumlu";
  if (value === "mock") return "Mock AI";
  return value || "Mock AI";
}

function providerStatusTitle(status: ProviderStatus) {
  return status.providerMode === "openai-compatible"
    ? "Aktif mod: OpenAI uyumlu"
    : "Aktif mod: Mock AI";
}

function providerStatusDescription(status: ProviderStatus) {
  return status.providerMode === "openai-compatible"
    ? "Gerçek LLM sağlayıcısı sunucu tarafında yapılandırıldı."
    : "API anahtarı bulunmadığı için yerel deneme sağlayıcısı kullanılıyor.";
}

function scopeLabel(scope?: QueryScopeSummary) {
  if (!scope || scope.mode === "all") return "Tüm dokümanlar";
  return `${scope.selectedDocumentCount} seçili doküman`;
}

function shortPreview(value: string, maxLength = 180) {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (!normalized) return "Cevap önizlemesi bulunmuyor.";
  return normalized.length > maxLength
    ? `${normalized.slice(0, maxLength).trim()}...`
    : normalized;
}

function compactSourceNames(names?: string[]) {
  if (!names || names.length === 0) return "";
  const visibleNames = names.slice(0, 3).join(", ");
  const remainingCount = names.length - 3;
  return remainingCount > 0
    ? `${visibleNames} +${remainingCount} doküman`
    : visibleNames;
}

export default function Dashboard({
  initialDocuments,
  initialLogs,
  initialProviderStatus
}: DashboardProps) {
  const [documents, setDocuments] = useState<DocumentRecord[]>(initialDocuments);
  const [logs, setLogs] = useState<AiLogRecord[]>(initialLogs);
  const [providerStatus, setProviderStatus] =
    useState<ProviderStatus>(initialProviderStatus);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<SourceCitation[]>([]);
  const [provider, setProvider] = useState("");
  const [fallbackNote, setFallbackNote] = useState("");
  const [limitedContext, setLimitedContext] = useState(false);
  const [answerLatencyMs, setAnswerLatencyMs] = useState<number | null>(null);
  const [lastQueryScope, setLastQueryScope] = useState<QueryScopeSummary | null>(null);
  const [queryScopeMode, setQueryScopeMode] = useState<QueryScopeMode>("all");
  const [selectedDocumentIds, setSelectedDocumentIds] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [seedMessage, setSeedMessage] = useState("");
  const [chatError, setChatError] = useState("");
  const [selectedFileName, setSelectedFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalChunks = useMemo(
    () => documents.reduce((sum, document) => sum + document.chunkCount, 0),
    [documents]
  );
  const uniqueAnswerDocuments = useMemo(
    () => new Set(sources.map((source) => source.documentId ?? source.documentName)).size,
    [sources]
  );

  useEffect(() => {
    async function loadProviderStatus() {
      try {
        const response = await fetch("/api/provider-status", { cache: "no-store" });
        if (!response.ok) return;
        const payload = (await response.json()) as ProviderStatus;
        setProviderStatus(payload);
      } catch {
        // Durum kartı ilk sunucu verisiyle çalışmaya devam eder.
      }
    }

    void loadProviderStatus();
  }, []);

  async function loadDocuments() {
    const response = await fetch("/api/documents", { cache: "no-store" });
    const payload = await response.json();
    const nextDocuments = (payload.documents ?? []) as DocumentRecord[];
    setDocuments(nextDocuments);
    setSelectedDocumentIds((current) =>
      current.filter((id) => nextDocuments.some((document) => document.id === id))
    );
  }

  async function loadLogs() {
    const response = await fetch("/api/logs", { cache: "no-store" });
    const payload = await response.json();
    setLogs(payload.logs ?? []);
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploadMessage("");
    const file = fileInputRef.current?.files?.[0];

    if (!file) {
      setUploadMessage("Lütfen yüklemek için bir doküman seçin.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    setIsUploading(true);

    try {
      const response = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData
      });
      const payload = await response.json();

      if (!response.ok) {
        setUploadMessage(payload.error ?? "Doküman yüklenirken bir sorun oluştu.");
        return;
      }

      setUploadMessage("Doküman işlendi ve yerel arama indeksine eklendi.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      setSelectedFileName("");
      await loadDocuments();
    } catch {
      setUploadMessage("Doküman yükleme isteği tamamlanamadı.");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSeedDocuments() {
    setSeedMessage("");
    setIsSeeding(true);

    try {
      const response = await fetch("/api/documents/seed", {
        method: "POST"
      });
      const payload = await response.json();

      if (!response.ok) {
        setSeedMessage(payload.error ?? "Örnek dokümanlar yüklenemedi.");
        return;
      }

      const importedCount = payload.imported?.length ?? 0;
      const skippedCount = payload.skipped?.length ?? 0;
      setSeedMessage(
        `${payload.message} Yeni: ${importedCount}, zaten mevcut: ${skippedCount}.`
      );
      await loadDocuments();
    } catch {
      setSeedMessage("Örnek doküman yükleme isteği tamamlanamadı.");
    } finally {
      setIsSeeding(false);
    }
  }

  async function submitQuestion(questionText: string, title?: string) {
    const trimmedQuestion = questionText.trim();
    const scopeMode = queryScopeMode;
    const scopedDocumentIds =
      scopeMode === "selected" ? [...selectedDocumentIds] : [];
    setChatError("");
    setAnswer("");
    setSources([]);
    setFallbackNote("");
    setAnswerLatencyMs(null);
    setLastQueryScope(null);

    if (!trimmedQuestion) {
      setChatError("Lütfen dokümanlar hakkında bir soru yazın.");
      return;
    }

    if (scopeMode === "selected" && scopedDocumentIds.length === 0) {
      setChatError(
        "Seçili dokümanlarla arama yapmak için en az bir doküman seçmelisiniz."
      );
      return;
    }

    setIsAsking(true);

    try {
      const documentIds =
        scopeMode === "selected" ? scopedDocumentIds : undefined;
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmedQuestion,
          documentIds,
          analysisTitle: title,
          title
        })
      });
      const payload = await response.json();

      if (!response.ok) {
        setChatError(payload.error ?? "Cevap oluşturulurken bir sorun oluştu.");
        return;
      }

      const chatPayload = payload as ChatResponse;
      setAnswer(chatPayload.answer);
      setSources(chatPayload.sources);
      setProvider(chatPayload.provider);
      setFallbackNote(
        chatPayload.fallbackUsed ? chatPayload.fallbackNote ?? "" : ""
      );
      setLimitedContext(chatPayload.limitedContext);
      setAnswerLatencyMs(chatPayload.latencyMs ?? null);
      setLastQueryScope(chatPayload.queryScope ?? null);
      await loadLogs();
    } catch {
      setChatError("Soru isteği tamamlanamadı.");
    } finally {
      setIsAsking(false);
    }
  }

  async function handleAsk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitQuestion(question);
  }

  async function handleQuickAnalysis(title: string, prompt: string) {
    setQuestion(prompt);
    await submitQuestion(prompt, title);
  }

  function toggleDocumentSelection(documentId: string) {
    setSelectedDocumentIds((current) =>
      current.includes(documentId)
        ? current.filter((id) => id !== documentId)
        : [...current, documentId]
    );
  }

  function selectAllDocuments() {
    setSelectedDocumentIds(documents.map((document) => document.id));
  }

  function clearDocumentSelection() {
    setSelectedDocumentIds([]);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Hukuk doküman asistanı</p>
          <h1>LexAssist Lite</h1>
          <p className="subtitle">
            Yerel dosya depolama, basit RAG araması ve kaynaklı cevap üretimi için
            hızlı bir MVP vaka çalışması.
          </p>
        </div>
        <div className="security-note">
          <span>API anahtarları yalnızca sunucuda okunur.</span>
          <strong>{providerStatusTitle(providerStatus)}</strong>
          <small>{providerStatusDescription(providerStatus)}</small>
          {providerStatus.model ? <small>Model: {providerStatus.model}</small> : null}
        </div>
      </header>

      <section className="stats-grid" aria-label="Özet metrikler">
        <article>
          <span>Doküman</span>
          <strong>{documents.length}</strong>
        </article>
        <article>
          <span>Aranabilir parça</span>
          <strong>{totalChunks}</strong>
        </article>
        <article>
          <span>AI işlem kaydı</span>
          <strong>{logs.length}</strong>
        </article>
      </section>

      <div className="dashboard-grid">
        <aside className="panel sidebar-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Yerel indeks</p>
              <h2>Dokümanlar</h2>
            </div>
          </div>

          <form className="upload-box" onSubmit={handleUpload}>
            <label className="file-drop">
              <input
                ref={fileInputRef}
                type="file"
                name="file"
                accept=".txt,.md,.pdf,.docx,text/plain,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(event) =>
                  setSelectedFileName(event.target.files?.[0]?.name ?? "")
                }
              />
              <span>{selectedFileName || "Doküman dosyası seçin"}</span>
              <small>
                Desteklenen formatlar: TXT ve MD. DOCX için temel metin çıkarma
                denenir; PDF seçilebilir ancak demo kapsamında sınırlıdır.
              </small>
            </label>
            <button type="submit" disabled={isUploading}>
              {isUploading ? "Yükleniyor..." : "Dokümanı Yükle"}
            </button>
            {uploadMessage ? <p className="form-message">{uploadMessage}</p> : null}
          </form>

          <div className="seed-box">
            <button
              className="secondary-button"
              type="button"
              disabled={isSeeding}
              onClick={handleSeedDocuments}
            >
              {isSeeding ? "Örnekler Yükleniyor..." : "Örnek Dokümanları Yükle"}
            </button>
            {seedMessage ? <p className="form-message">{seedMessage}</p> : null}
          </div>

          <section className="scope-box" aria-label="Sorgu kapsamı">
            <div className="scope-heading">
              <p className="eyebrow">Sorgu Kapsamı</p>
              <h3>Arama yapılacak dokümanlar</h3>
            </div>
            <div className="scope-options">
              <label>
                <input
                  type="radio"
                  name="query-scope"
                  value="all"
                  checked={queryScopeMode === "all"}
                  onChange={() => setQueryScopeMode("all")}
                />
                <span>Tüm dokümanlar</span>
              </label>
              <label>
                <input
                  type="radio"
                  name="query-scope"
                  value="selected"
                  checked={queryScopeMode === "selected"}
                  onChange={() => setQueryScopeMode("selected")}
                />
                <span>Seçili dokümanlar</span>
              </label>
            </div>
            <div className="scope-actions">
              <button
                className="ghost-button"
                type="button"
                disabled={documents.length === 0}
                onClick={selectAllDocuments}
              >
                Tümünü Seç
              </button>
              <button
                className="ghost-button"
                type="button"
                disabled={selectedDocumentIds.length === 0}
                onClick={clearDocumentSelection}
              >
                Seçimi Temizle
              </button>
            </div>
            <p className="scope-note">
              {queryScopeMode === "all"
                ? "Tüm dokümanlar modu aktifken seçim kutuları dikkate alınmaz."
                : `Yalnızca işaretlenen dokümanlar aranır. ${selectedDocumentIds.length} doküman seçildi.`}
            </p>
          </section>

          <div className="document-list" aria-live="polite">
            {documents.length === 0 ? (
              <div className="empty-state">
                Henüz doküman yüklenmedi. Başlamak için kısa bir hukuk dokümanı ekleyin.
              </div>
            ) : (
              documents.map((document) => (
                <article className="document-row" key={document.id}>
                  <label className="document-select-row">
                    <input
                      type="checkbox"
                      checked={selectedDocumentIds.includes(document.id)}
                      onChange={() => toggleDocumentSelection(document.id)}
                      aria-label={`${document.name} dokümanını seç`}
                    />
                    <span>
                      <strong>{document.name}</strong>
                      <span>{formatDate(document.uploadedAt)}</span>
                      <small>
                        {document.fileType ?? "DOSYA"} · {document.chunkCount} parça ·{" "}
                        {formatBytes(document.size)}
                      </small>
                    </span>
                  </label>
                </article>
              ))
            )}
          </div>
        </aside>

        <section className="panel workspace-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Kaynaklı cevap</p>
              <h2>Soru Sor</h2>
            </div>
          </div>

          <form className="question-form" onSubmit={handleAsk}>
            <div className="quick-actions">
              <div>
                <p className="eyebrow">Hazır Analizler</p>
                <h3>Avukat iş akışları</h3>
              </div>
              <div className="quick-action-grid">
                {quickAnalyses.map((analysis) => (
                  <button
                    className="quick-action-button"
                    type="button"
                    disabled={isAsking}
                    key={analysis.title}
                    onClick={() => handleQuickAnalysis(analysis.title, analysis.prompt)}
                  >
                    {analysis.title}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Örn. Bu dokümanda fesih şartları ve bildirim süreleri nasıl düzenlenmiş?"
              rows={5}
            />
            <div className="form-actions">
              <span>Yanıt yalnızca yüklenen dokümanlardan getirilen parçalarla oluşturulur.</span>
              <button type="submit" disabled={isAsking}>
                {isAsking ? "Cevap Hazırlanıyor..." : "Cevap Oluştur"}
              </button>
            </div>
            {chatError ? <p className="error-message">{chatError}</p> : null}
          </form>

          <div className="answer-panel" aria-live="polite">
            {answer ? (
              <>
                <div className="answer-meta">
                  <span>AI sağlayıcı: {providerLabel(provider)}</span>
                  <span>Sorgu kapsamı: {scopeLabel(lastQueryScope ?? undefined)}</span>
                  {answerLatencyMs !== null ? (
                    <span>İşlem süresi: {answerLatencyMs} ms</span>
                  ) : null}
                  <span>
                    Getirilen parça: {lastQueryScope?.retrievedChunkCount ?? sources.length}
                  </span>
                  <span>
                    Kaynak doküman:{" "}
                    {lastQueryScope?.uniqueSourceDocumentCount ?? uniqueAnswerDocuments}
                  </span>
                  {limitedContext ? <span>Sınırlı bağlam uyarısı</span> : null}
                  {fallbackNote ? <span>Mock AI dönüşü</span> : null}
                </div>
                {fallbackNote ? (
                  <p className="fallback-message">{fallbackNote}</p>
                ) : null}
                <div className="answer-text">{answer}</div>
                <div className="source-list">
                  <h3>Getirilen Kaynak Parçaları</h3>
                  {sources.map((source) => (
                    <details className="source-detail" key={source.chunkId}>
                      <summary>
                        <strong>
                          {source.documentName} / Chunk #{source.chunkIndex}
                        </strong>
                        <span>{source.fileType ? `Format: ${source.fileType}` : "Format bilgisi yok"}</span>
                        <small>{source.preview}</small>
                      </summary>
                      <p>{source.text ?? source.preview}</p>
                    </details>
                  ))}
                </div>
              </>
            ) : (
              <div className="empty-state large">
                Bir soru sorduğunuzda cevap, ilgili doküman parçaları ve kaynakları burada
                görünecek.
              </div>
            )}
          </div>
        </section>

        <section className="panel logs-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">İzlenebilirlik</p>
              <h2>Son AI İşlemleri</h2>
            </div>
          </div>
          <div className="log-list">
            {logs.length === 0 ? (
              <div className="empty-state">Henüz AI işlem kaydı bulunmuyor.</div>
            ) : (
              logs.slice(0, 6).map((log) => {
                const sourceNames = compactSourceNames(
                  log.queryScope?.sourceDocumentNames
                );

                return (
                  <article className="log-row" key={log.id}>
                    <div>
                      <strong>{log.analysisTitle ?? log.title ?? log.question}</strong>
                      <span>{formatDate(log.createdAt)}</span>
                    </div>
                    <p>
                      {providerLabel(log.provider)} · {scopeLabel(log.queryScope)} ·{" "}
                      {log.queryScope?.retrievedChunkCount ?? log.sources.length} parça ·{" "}
                      {log.queryScope?.uniqueSourceDocumentCount ??
                        new Set(
                          log.sources.map(
                            (source) => source.documentId ?? source.documentName
                          )
                        ).size}{" "}
                      doküman · {log.latencyMs} ms
                      {sourceNames ? ` · Kaynaklar: ${sourceNames}` : ""}
                      {log.fallbackUsed ? " · Mock AI dönüşü" : ""}
                    </p>
                    <small>
                      {log.fallbackNote
                        ? `${log.fallbackNote} ${shortPreview(log.error ?? log.answer)}`
                        : shortPreview(log.error ?? log.answer)}
                    </small>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

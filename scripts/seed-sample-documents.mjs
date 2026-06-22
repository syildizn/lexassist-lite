import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";

const rootDir = process.cwd();
const dataDir = path.join(rootDir, "data");
const uploadsDir = path.join(dataDir, "uploads");
const documentsPath = path.join(dataDir, "documents.json");
const chunksPath = path.join(dataDir, "chunks.json");
const aiLogsPath = path.join(dataDir, "ai-logs.json");
const sampleDir = path.join(rootDir, "sample-documents");
const sampleDocuments = [
  "kira-sozlesmesi.txt",
  "hizmet-sozlesmesi.txt",
  "dava-ozeti.txt"
];

const maxChunkSize = 1100;
const minChunkSize = 700;
const overlapSize = 180;

async function ensureFile(filePath) {
  try {
    await fs.access(filePath);
  } catch {
    await fs.writeFile(filePath, "[]", "utf8");
  }
}

async function ensureDataStore() {
  await fs.mkdir(uploadsDir, { recursive: true });
  await ensureFile(documentsPath);
  await ensureFile(chunksPath);
  await ensureFile(aiLogsPath);
}

async function readJsonArray(filePath) {
  await ensureDataStore();
  const raw = await fs.readFile(filePath, "utf8");
  if (!raw.trim()) return [];
  return JSON.parse(raw);
}

async function writeJsonArray(filePath, records) {
  await ensureDataStore();
  await fs.writeFile(filePath, `${JSON.stringify(records, null, 2)}\n`, "utf8");
}

function normalizeText(input) {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[ \f\v]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function sliceWithWordBoundary(text, start, maxSize) {
  const proposedEnd = Math.min(start + maxSize, text.length);
  if (proposedEnd >= text.length) return text.length;

  const boundary = text.lastIndexOf(" ", proposedEnd);
  if (boundary <= start + minChunkSize) return proposedEnd;
  return boundary;
}

function splitTextIntoChunks(text) {
  const cleanText = normalizeText(text);
  const chunks = [];
  let cursor = 0;

  while (cursor < cleanText.length) {
    const end = sliceWithWordBoundary(cleanText, cursor, maxChunkSize);
    const chunk = cleanText.slice(cursor, end).trim();

    if (chunk.length > 0) chunks.push(chunk);
    if (end >= cleanText.length) break;
    cursor = Math.max(0, end - overlapSize);
  }

  return chunks;
}

function sanitizeFileName(fileName) {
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

function getFileType(fileName) {
  return path.extname(fileName).replace(".", "").toUpperCase() || "TXT";
}

async function importSampleDocument(fileName, documents, chunks) {
  const filePath = path.join(sampleDir, fileName);
  const fileBuffer = await fs.readFile(filePath);
  const text = normalizeText(fileBuffer.toString("utf8").replace(/^\uFEFF/, ""));
  const fileType = getFileType(fileName);

  if (text.length < 20) {
    throw new Error(`${fileName} içinde işlenebilir yeterli metin yok.`);
  }

  const documentId = randomUUID();
  const uploadedAt = new Date().toISOString();
  const storedFileName = `${documentId}-${sanitizeFileName(fileName)}`;
  const documentChunks = splitTextIntoChunks(text).map((chunkText, index) => ({
    id: `${documentId}-chunk-${index + 1}`,
    documentId,
    documentName: fileName,
    fileType,
    chunkIndex: index + 1,
    text: chunkText,
    createdAt: uploadedAt
  }));

  if (documentChunks.length === 0) {
    throw new Error(`${fileName} parçalara ayrılamadı.`);
  }

  await fs.writeFile(path.join(uploadsDir, storedFileName), fileBuffer);

  documents.push({
    id: documentId,
    name: fileName,
    originalName: fileName,
    storedFileName,
    fileType,
    mimeType: "text/plain",
    size: fileBuffer.byteLength,
    uploadedAt,
    chunkCount: documentChunks.length
  });
  chunks.push(...documentChunks);
}

await ensureDataStore();

const documents = await readJsonArray(documentsPath);
const chunks = await readJsonArray(chunksPath);
const existingNames = new Set(documents.map((document) => document.originalName));
const imported = [];
const skipped = [];

for (const fileName of sampleDocuments) {
  if (existingNames.has(fileName)) {
    skipped.push(fileName);
    continue;
  }

  await importSampleDocument(fileName, documents, chunks);
  imported.push(fileName);
}

await writeJsonArray(documentsPath, documents);
await writeJsonArray(chunksPath, chunks);

console.log(
  `Örnek doküman aktarımı tamamlandı. Yeni: ${imported.length}, zaten mevcut: ${skipped.length}.`
);

if (imported.length > 0) {
  console.log(`Yüklenenler: ${imported.join(", ")}`);
}

if (skipped.length > 0) {
  console.log(`Atlananlar: ${skipped.join(", ")}`);
}

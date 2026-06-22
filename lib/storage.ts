import { promises as fs } from "fs";
import path from "path";
import type { AiLogRecord, ChunkRecord, DocumentRecord } from "@/lib/types";

const dataDir = path.join(process.cwd(), "data");
const uploadsDir = path.join(dataDir, "uploads");
const documentsPath = path.join(dataDir, "documents.json");
const chunksPath = path.join(dataDir, "chunks.json");
const aiLogsPath = path.join(dataDir, "ai-logs.json");

async function ensureFile(filePath: string) {
  try {
    await fs.access(filePath);
  } catch {
    await fs.writeFile(filePath, "[]", "utf8");
  }
}

export async function ensureDataStore() {
  await fs.mkdir(uploadsDir, { recursive: true });
  await ensureFile(documentsPath);
  await ensureFile(chunksPath);
  await ensureFile(aiLogsPath);
}

async function readJsonArray<T>(filePath: string): Promise<T[]> {
  await ensureDataStore();
  const raw = await fs.readFile(filePath, "utf8");
  if (!raw.trim()) return [];
  return JSON.parse(raw) as T[];
}

async function writeJsonArray<T>(filePath: string, records: T[]) {
  await ensureDataStore();
  await fs.writeFile(filePath, `${JSON.stringify(records, null, 2)}\n`, "utf8");
}

export function getUploadsDir() {
  return uploadsDir;
}

export async function readDocuments() {
  return readJsonArray<DocumentRecord>(documentsPath);
}

export async function writeDocuments(records: DocumentRecord[]) {
  await writeJsonArray(documentsPath, records);
}

export async function readChunks() {
  return readJsonArray<ChunkRecord>(chunksPath);
}

export async function writeChunks(records: ChunkRecord[]) {
  await writeJsonArray(chunksPath, records);
}

export async function readAiLogs() {
  return readJsonArray<AiLogRecord>(aiLogsPath);
}

export async function writeAiLogs(records: AiLogRecord[]) {
  await writeJsonArray(aiLogsPath, records);
}

export async function appendAiLog(record: AiLogRecord) {
  const logs = await readAiLogs();
  logs.unshift(record);
  await writeAiLogs(logs.slice(0, 100));
}

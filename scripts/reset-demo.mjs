import { promises as fs } from "fs";
import path from "path";

const rootDir = process.cwd();
const dataDir = path.join(rootDir, "data");
const uploadsDir = path.join(dataDir, "uploads");
const runtimeJsonFiles = ["documents.json", "chunks.json", "ai-logs.json"];

function assertInside(parentDir, targetPath) {
  const resolvedParent = path.resolve(parentDir);
  const resolvedTarget = path.resolve(targetPath);

  if (
    resolvedTarget !== resolvedParent &&
    !resolvedTarget.startsWith(`${resolvedParent}${path.sep}`)
  ) {
    throw new Error(`Güvenlik nedeniyle bu yol temizlenmedi: ${resolvedTarget}`);
  }
}

async function ensureDataStore() {
  await fs.mkdir(uploadsDir, { recursive: true });
  await fs.writeFile(path.join(dataDir, ".gitkeep"), "", "utf8");
  await fs.writeFile(path.join(uploadsDir, ".gitkeep"), "", "utf8");
}

async function resetJsonFiles() {
  for (const fileName of runtimeJsonFiles) {
    const filePath = path.join(dataDir, fileName);
    assertInside(dataDir, filePath);
    await fs.writeFile(filePath, "[]\n", "utf8");
  }
}

async function clearUploads() {
  const entries = await fs.readdir(uploadsDir, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.name === ".gitkeep") continue;

    const entryPath = path.join(uploadsDir, entry.name);
    assertInside(uploadsDir, entryPath);
    await fs.rm(entryPath, { recursive: true, force: true });
  }
}

await ensureDataStore();
await resetJsonFiles();
await clearUploads();

console.log(
  "Demo verisi sıfırlandı. documents.json, chunks.json ve ai-logs.json boşaltıldı; uploads klasörü temizlendi."
);

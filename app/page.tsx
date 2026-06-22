import Dashboard from "@/components/Dashboard";
import { getProviderStatus } from "@/lib/ai/provider-status";
import { readAiLogs, readDocuments } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [documents, logs, providerStatus] = await Promise.all([
    readDocuments(),
    readAiLogs(),
    getProviderStatus()
  ]);

  const sortedDocuments = [...documents].sort(
    (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
  );

  return (
    <Dashboard
      initialDocuments={sortedDocuments}
      initialLogs={logs.slice(0, 20)}
      initialProviderStatus={providerStatus}
    />
  );
}

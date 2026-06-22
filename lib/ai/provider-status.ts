import type { ProviderStatus } from "@/lib/types";

export const DEFAULT_OPENAI_BASE_URL = "https://api.openai.com/v1";
export const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";

export function getProviderStatus(): ProviderStatus {
  const configuredProvider = process.env.AI_PROVIDER?.trim().toLowerCase();
  const hasApiKey = Boolean(process.env.AI_API_KEY?.trim());
  const baseUrlConfigured = Boolean(process.env.AI_BASE_URL?.trim());
  const configuredModel = process.env.AI_MODEL?.trim();
  const providerMode =
    configuredProvider === "openai-compatible" && hasApiKey
      ? "openai-compatible"
      : "mock";

  return {
    providerMode,
    hasApiKey,
    baseUrlConfigured,
    model:
      providerMode === "openai-compatible"
        ? configuredModel || DEFAULT_OPENAI_MODEL
        : null
  };
}

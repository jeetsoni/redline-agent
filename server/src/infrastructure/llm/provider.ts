import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";
import { env } from "../../config/env";

const DEFAULT_MODELS = {
  // Gateway ids are "provider/model" — any model the gateway offers works.
  gateway: "openai/gpt-4.1-mini",
  anthropic: "claude-sonnet-4-5",
  google: "gemini-2.5-flash",
  openai: "gpt-4o-mini",
} as const;

export interface ResolvedModel {
  model: LanguageModel;
  modelId: string;
}

/** Picks the provider from configured API keys; LLM_PROVIDER/LLM_MODEL override. */
export function resolveModel(): ResolvedModel | null {
  const provider = env.llmProvider;
  if (!provider) return null;

  const modelName = env.llmModel ?? DEFAULT_MODELS[provider];
  switch (provider) {
    case "gateway":
      // AI SDK v5 routes plain string model ids through the Vercel AI Gateway
      // (authenticated via AI_GATEWAY_API_KEY).
      return { model: modelName, modelId: modelName };
    case "anthropic":
      return { model: anthropic(modelName), modelId: `anthropic/${modelName}` };
    case "google":
      return { model: google(modelName), modelId: `google/${modelName}` };
    case "openai":
      return { model: openai(modelName), modelId: `openai/${modelName}` };
  }
}

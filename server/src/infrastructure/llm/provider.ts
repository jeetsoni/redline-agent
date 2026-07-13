import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";
import { env } from "../../config/env";

const DEFAULT_MODELS = {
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
    case "anthropic":
      return { model: anthropic(modelName), modelId: `anthropic/${modelName}` };
    case "google":
      return { model: google(modelName), modelId: `google/${modelName}` };
    case "openai":
      return { model: openai(modelName), modelId: `openai/${modelName}` };
  }
}

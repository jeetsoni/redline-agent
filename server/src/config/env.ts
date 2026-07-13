import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config();

export type LlmProviderName = "gateway" | "anthropic" | "google" | "openai";

function detectProvider(): LlmProviderName | null {
  const forced = process.env.LLM_PROVIDER as LlmProviderName | undefined;
  if (forced && ["gateway", "anthropic", "google", "openai"].includes(forced)) return forced;
  // The Vercel AI Gateway fronts every provider with one key, so it wins.
  if (process.env.AI_GATEWAY_API_KEY) return "gateway";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) return "google";
  if (process.env.OPENAI_API_KEY) return "openai";
  return null;
}

export const env = {
  port: Number(process.env.PORT ?? 8787),
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProduction: (process.env.NODE_ENV ?? "development") === "production",
  mongoUri: process.env.MONGODB_URI || null,
  llmProvider: detectProvider(),
  llmModel: process.env.LLM_MODEL || null,
};

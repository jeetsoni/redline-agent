import mongoose from "mongoose";
import { env } from "../../config/env";

/**
 * Connects to MONGODB_URI when provided; otherwise boots an in-memory MongoDB
 * so the demo runs with zero local setup. The in-memory path is dev-only —
 * production deploys must set MONGODB_URI (Railway Mongo / Atlas).
 */
export async function connectMongo(): Promise<{ uri: string; ephemeral: boolean }> {
  if (env.mongoUri) {
    await mongoose.connect(env.mongoUri);
    return { uri: redact(env.mongoUri), ephemeral: false };
  }

  if (env.isProduction) {
    throw new Error("MONGODB_URI is required in production");
  }

  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const memoryServer = await MongoMemoryServer.create();
  const uri = memoryServer.getUri("redline");
  await mongoose.connect(uri);
  return { uri, ephemeral: true };
}

function redact(uri: string): string {
  return uri.replace(/\/\/[^@]+@/, "//***@");
}

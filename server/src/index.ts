import { env } from "./config/env";
import { ExportRedlineUseCase } from "./domain/usecases/export-redline.usecase";
import { IngestContractUseCase } from "./domain/usecases/ingest-contract.usecase";
import { RunReviewUseCase } from "./domain/usecases/run-review.usecase";
import { connectMongo } from "./infrastructure/db/mongo";
import { DocxRedlineExporter } from "./infrastructure/docx/tracked-changes";
import { MammothDocumentParser } from "./infrastructure/docx/parse";
import { SseHub } from "./infrastructure/events/sse-hub";
import { AiSdkReviewModel } from "./infrastructure/llm/ai-sdk-review-model";
import { resolveModel } from "./infrastructure/llm/provider";
import { MongoContractRepo } from "./infrastructure/repos/contract.repo.impl";
import { MongoPlaybookRepo } from "./infrastructure/repos/playbook.repo.impl";
import { MongoReviewRepo } from "./infrastructure/repos/review.repo.impl";
import { seedDatabase } from "./infrastructure/seed";
import { buildApp } from "./presentation/http";

async function main(): Promise<void> {
  const db = await connectMongo();
  console.log(
    `[db] connected (${db.ephemeral ? "in-memory MongoDB — dev fallback" : "MongoDB"})`
  );

  const contracts = new MongoContractRepo();
  const playbooks = new MongoPlaybookRepo();
  const reviews = new MongoReviewRepo();

  const seed = await seedDatabase(contracts, playbooks, reviews);
  console.log(`[seed] playbook=${seed.playbookId} sampleRun=${seed.sampleRunId}`);

  const events = new SseHub();
  const resolved = resolveModel();
  const reviewModel = resolved ? new AiSdkReviewModel(resolved.model, resolved.modelId) : null;
  console.log(
    resolved
      ? `[llm] live reviews enabled with ${resolved.modelId}`
      : "[llm] no API key configured — sample review only (set ANTHROPIC_API_KEY to enable live runs)"
  );

  const app = buildApp({
    contracts,
    playbooks,
    reviews,
    events,
    seed,
    llmModelId: resolved?.modelId ?? null,
    ingestContract: new IngestContractUseCase(contracts, new MammothDocumentParser()),
    runReview: reviewModel
      ? new RunReviewUseCase(contracts, playbooks, reviews, reviewModel, events)
      : null,
    exportRedline: new ExportRedlineUseCase(reviews, contracts, playbooks, new DocxRedlineExporter()),
  });

  app.listen(env.port, () => {
    console.log(`[http] Redline Agent API listening on http://localhost:${env.port}`);
  });
}

main().catch((error) => {
  console.error("[fatal]", error);
  process.exit(1);
});

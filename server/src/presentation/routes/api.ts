import { Router } from "express";
import { ReviewEventBus } from "../../domain/interfaces/review-events";
import { ContractRepo, PlaybookRepo, ReviewRepo } from "../../domain/interfaces/repos";
import { ExportRedlineUseCase } from "../../domain/usecases/export-redline.usecase";
import { IngestContractUseCase } from "../../domain/usecases/ingest-contract.usecase";
import { RunReviewUseCase } from "../../domain/usecases/run-review.usecase";
import { SeedResult } from "../../infrastructure/seed";
import { liveReviewRateLimit } from "../middleware/rate-limit";
import { upload } from "../middleware/upload";
import { sseHandler } from "./sse";

export interface ApiDeps {
  contracts: ContractRepo;
  playbooks: PlaybookRepo;
  reviews: ReviewRepo;
  ingestContract: IngestContractUseCase;
  runReview: RunReviewUseCase | null;
  exportRedline: ExportRedlineUseCase;
  events: ReviewEventBus;
  seed: SeedResult;
  llmModelId: string | null;
}

export function buildApiRouter(deps: ApiDeps): Router {
  const router = Router();

  router.get("/health", (_req, res) => {
    res.json({
      ok: true,
      llm: { configured: deps.llmModelId !== null, modelId: deps.llmModelId },
    });
  });

  // Everything the UI needs to boot in one round-trip.
  router.get("/bootstrap", async (_req, res, next) => {
    try {
      const playbook = await deps.playbooks.findById(deps.seed.playbookId);
      res.json({
        playbook,
        sampleContractId: deps.seed.sampleContractId,
        sampleRunId: deps.seed.sampleRunId,
        llm: { configured: deps.llmModelId !== null, modelId: deps.llmModelId },
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/contracts", upload.single("file"), async (req, res, next) => {
    try {
      if (req.file) {
        const contract = await deps.ingestContract.execute({
          buffer: req.file.buffer,
          filename: req.file.originalname,
          title: req.body?.title,
        });
        res.status(201).json(contract);
        return;
      }

      const { text, title } = req.body ?? {};
      if (typeof text !== "string" || text.trim().length < 40) {
        res.status(400).json({ error: "Provide a .docx/.txt file or a 'text' field" });
        return;
      }
      const contract = await deps.ingestContract.execute({
        buffer: Buffer.from(text, "utf-8"),
        filename: `${title ?? "pasted-contract"}.txt`,
        title,
      });
      res.status(201).json(contract);
    } catch (error) {
      next(error);
    }
  });

  router.get("/contracts/:id", async (req, res, next) => {
    try {
      const contract = await deps.contracts.findById(req.params.id);
      if (!contract) {
        res.status(404).json({ error: "Contract not found" });
        return;
      }
      res.json(contract);
    } catch (error) {
      next(error);
    }
  });

  router.post("/reviews", liveReviewRateLimit, async (req, res, next) => {
    try {
      if (!deps.runReview) {
        res.status(503).json({
          error:
            "No LLM API key configured on the server — load the sample review, or set ANTHROPIC_API_KEY / GOOGLE_GENERATIVE_AI_API_KEY / OPENAI_API_KEY.",
        });
        return;
      }
      const { contractId, playbookId } = req.body ?? {};
      if (!contractId) {
        res.status(400).json({ error: "contractId is required" });
        return;
      }
      const run = await deps.runReview.start(contractId, playbookId ?? deps.seed.playbookId);
      res.status(202).json(run);
    } catch (error) {
      next(error);
    }
  });

  router.get("/reviews/:id", async (req, res, next) => {
    try {
      const run = await deps.reviews.findById(req.params.id);
      if (!run) {
        res.status(404).json({ error: "Review not found" });
        return;
      }
      res.json(run);
    } catch (error) {
      next(error);
    }
  });

  router.get("/reviews/:id/events", (req, res) => sseHandler(req, res, deps));

  router.get("/reviews/:id/export", async (req, res, next) => {
    try {
      const { filename, buffer } = await deps.exportRedline.execute(req.params.id);
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      );
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

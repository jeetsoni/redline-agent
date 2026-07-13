import { computeEvalReport } from "../../domain/services/evals";
import { segmentContract } from "../../domain/services/segmenter";
import { ContractRepo, PlaybookRepo, ReviewRepo } from "../../domain/interfaces/repos";
import { PlaybookModel, ReviewRunModel } from "../db/models";
import { DEFAULT_PLAYBOOK } from "./default-playbook";
import { SAMPLE_NDA_TEXT, SAMPLE_NDA_TITLE } from "./sample-nda";
import { buildSampleReviews, SAMPLE_GAPS, SAMPLE_MODEL_ID } from "./sample-run";

export interface SeedResult {
  playbookId: string;
  sampleContractId: string;
  sampleRunId: string;
}

/** Idempotent: safe to run on every boot; only fills what's missing. */
export async function seedDatabase(
  contracts: ContractRepo,
  playbooks: PlaybookRepo,
  reviews: ReviewRepo
): Promise<SeedResult> {
  let playbook = await playbooks.findDefault();
  if (!playbook) {
    playbook = await playbooks.create(DEFAULT_PLAYBOOK);
    await PlaybookModel.updateOne({ _id: playbook.id }, { $set: { isDefault: true } });
  }

  const existingSample = await ReviewRunModel.findOne({ isSample: true }).lean<{
    _id: unknown;
    contractId: unknown;
  }>();
  if (existingSample) {
    return {
      playbookId: playbook.id,
      sampleContractId: String(existingSample.contractId),
      sampleRunId: String(existingSample._id),
    };
  }

  const contract = await contracts.create({
    title: SAMPLE_NDA_TITLE,
    sourceType: "sample",
    clauses: segmentContract(SAMPLE_NDA_TEXT),
  });

  const clauseReviews = buildSampleReviews(contract.clauses, playbook);
  const run = await reviews.createCompleted({
    contractId: contract.id,
    playbookId: playbook.id,
    status: "completed",
    isSample: true,
    clauseReviews,
    gaps: SAMPLE_GAPS,
    evals: computeEvalReport(clauseReviews, SAMPLE_GAPS),
    model: SAMPLE_MODEL_ID,
    error: null,
    finishedAt: new Date(),
  });

  return { playbookId: playbook.id, sampleContractId: contract.id, sampleRunId: run.id };
}

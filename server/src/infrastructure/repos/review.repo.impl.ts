import {
  ClauseReview,
  EvalReport,
  GapFinding,
  ReviewRun,
  ReviewStatus,
} from "../../domain/entities/review";
import { ReviewRepo } from "../../domain/interfaces/repos";
import { ReviewRunModel } from "../db/models";

type ReviewDoc = {
  _id: unknown;
  contractId: unknown;
  playbookId: unknown;
  status: ReviewStatus;
  isSample: boolean;
  clauseReviews: ClauseReview[];
  gaps: GapFinding[];
  evals: (Omit<EvalReport, "riskCounts"> & { riskCounts: Map<string, number> | Record<string, number> }) | null;
  model: string | null;
  error: string | null;
  createdAt: Date;
  finishedAt: Date | null;
};

function toEntity(doc: ReviewDoc): ReviewRun {
  const evals = doc.evals
    ? {
        ...doc.evals,
        riskCounts: Object.fromEntries(
          doc.evals.riskCounts instanceof Map
            ? doc.evals.riskCounts
            : Object.entries(doc.evals.riskCounts ?? {})
        ),
      }
    : null;
  return {
    id: String(doc._id),
    contractId: String(doc.contractId),
    playbookId: String(doc.playbookId),
    status: doc.status,
    isSample: doc.isSample,
    clauseReviews: doc.clauseReviews,
    gaps: doc.gaps,
    evals: evals as EvalReport | null,
    model: doc.model,
    error: doc.error,
    createdAt: doc.createdAt,
    finishedAt: doc.finishedAt,
  };
}

export class MongoReviewRepo implements ReviewRepo {
  async create(
    input: Pick<ReviewRun, "contractId" | "playbookId" | "isSample" | "model">
  ): Promise<ReviewRun> {
    const doc = await ReviewRunModel.create({ ...input, status: "queued" });
    return toEntity(doc.toObject() as unknown as ReviewDoc);
  }

  async findById(id: string): Promise<ReviewRun | null> {
    const doc = await ReviewRunModel.findById(id).lean<ReviewDoc>();
    return doc ? toEntity(doc) : null;
  }

  async listByContract(contractId: string): Promise<ReviewRun[]> {
    const docs = await ReviewRunModel.find({ contractId })
      .sort({ createdAt: -1 })
      .lean<ReviewDoc[]>();
    return docs.map(toEntity);
  }

  async setStatus(id: string, status: ReviewStatus, error: string | null = null): Promise<void> {
    await ReviewRunModel.updateOne({ _id: id }, { $set: { status, error } });
  }

  async appendClauseReview(id: string, review: ClauseReview): Promise<void> {
    await ReviewRunModel.updateOne({ _id: id }, { $push: { clauseReviews: review } });
  }

  async setGaps(id: string, gaps: GapFinding[]): Promise<void> {
    await ReviewRunModel.updateOne({ _id: id }, { $set: { gaps } });
  }

  async finish(id: string, evals: EvalReport): Promise<void> {
    await ReviewRunModel.updateOne(
      { _id: id },
      { $set: { status: "completed", evals, finishedAt: new Date() } }
    );
  }

  async createCompleted(run: Omit<ReviewRun, "id" | "createdAt">): Promise<ReviewRun> {
    const doc = await ReviewRunModel.create(run);
    return toEntity(doc.toObject() as unknown as ReviewDoc);
  }
}

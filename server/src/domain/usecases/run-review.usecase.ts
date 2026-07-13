import { Clause } from "../entities/contract";
import { ClauseReview, ReviewRun } from "../entities/review";
import { ReviewEventBus } from "../interfaces/review-events";
import { ReviewModel } from "../interfaces/review-model";
import { ContractRepo, PlaybookRepo, ReviewRepo } from "../interfaces/repos";
import { computeEvalReport } from "../services/evals";
import { applyGroundingChecks } from "../services/grounding";

const CLAUSE_CONCURRENCY = 3;

export class RunReviewUseCase {
  constructor(
    private readonly contracts: ContractRepo,
    private readonly playbooks: PlaybookRepo,
    private readonly reviews: ReviewRepo,
    private readonly model: ReviewModel,
    private readonly events: ReviewEventBus
  ) {}

  /** Creates the run and returns immediately; the pipeline continues async. */
  async start(contractId: string, playbookId: string): Promise<ReviewRun> {
    const contract = await this.contracts.findById(contractId);
    if (!contract) throw Object.assign(new Error("Contract not found"), { statusCode: 404 });
    const playbook = await this.playbooks.findById(playbookId);
    if (!playbook) throw Object.assign(new Error("Playbook not found"), { statusCode: 404 });

    const run = await this.reviews.create({
      contractId,
      playbookId,
      isSample: false,
      model: this.model.modelId,
    });

    void this.execute(run.id, contractId, playbookId).catch(async (error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      await this.reviews.setStatus(run.id, "failed", message);
      this.events.publish({ type: "status", runId: run.id, status: "failed", error: message });
    });

    return run;
  }

  private async execute(runId: string, contractId: string, playbookId: string): Promise<void> {
    const contract = (await this.contracts.findById(contractId))!;
    const playbook = (await this.playbooks.findById(playbookId))!;
    const context = { contractTitle: contract.title, playbook };

    await this.reviews.setStatus(runId, "running");
    this.events.publish({ type: "status", runId, status: "running" });

    const total = contract.clauses.length;
    const completed: ClauseReview[] = [];

    // Bounded parallelism; events are published in clause order so the UI
    // fills top-to-bottom even when later clauses finish first.
    const results: ClauseReview[] = new Array(total);
    let nextToPublish = 0;
    let published = 0;

    const publishReady = async () => {
      while (nextToPublish < total && results[nextToPublish]) {
        const review = results[nextToPublish];
        await this.reviews.appendClauseReview(runId, review);
        published += 1;
        this.events.publish({ type: "clause", runId, review, done: published, total });
        completed.push(review);
        nextToPublish += 1;
      }
    };

    let cursor = 0;
    const worker = async (): Promise<void> => {
      while (cursor < total) {
        const index = cursor++;
        const clause: Clause = contract.clauses[index];
        const draft = await this.model.reviewClause(clause, context);
        results[index] = applyGroundingChecks(draft, clause, playbook);
        await publishReady();
      }
    };
    await Promise.all(
      Array.from({ length: Math.min(CLAUSE_CONCURRENCY, total) }, () => worker())
    );

    const mustExistRules = playbook.rules.filter((rule) => rule.mustExist);
    const gaps =
      mustExistRules.length > 0
        ? await this.model.findGaps(contract.clauses, mustExistRules, context)
        : [];
    await this.reviews.setGaps(runId, gaps);
    this.events.publish({ type: "gaps", runId, gaps });

    const evals = computeEvalReport(completed, gaps);
    await this.reviews.finish(runId, evals);
    this.events.publish({ type: "evals", runId, evals });
    this.events.publish({ type: "status", runId, status: "completed" });
  }
}

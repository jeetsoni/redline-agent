import { Contract } from "../entities/contract";
import { Playbook } from "../entities/playbook";
import { ClauseReview, EvalReport, GapFinding, ReviewRun, ReviewStatus } from "../entities/review";

export interface ContractRepo {
  create(input: Omit<Contract, "id" | "createdAt">): Promise<Contract>;
  findById(id: string): Promise<Contract | null>;
  list(): Promise<Contract[]>;
}

export interface PlaybookRepo {
  create(input: Omit<Playbook, "id" | "createdAt">): Promise<Playbook>;
  findById(id: string): Promise<Playbook | null>;
  findDefault(): Promise<Playbook | null>;
  list(): Promise<Playbook[]>;
}

export interface ReviewRepo {
  create(input: Pick<ReviewRun, "contractId" | "playbookId" | "isSample" | "model">): Promise<ReviewRun>;
  findById(id: string): Promise<ReviewRun | null>;
  listByContract(contractId: string): Promise<ReviewRun[]>;
  setStatus(id: string, status: ReviewStatus, error?: string | null): Promise<void>;
  appendClauseReview(id: string, review: ClauseReview): Promise<void>;
  setGaps(id: string, gaps: GapFinding[]): Promise<void>;
  finish(id: string, evals: EvalReport): Promise<void>;
  /** Used by the seeder to install the pre-computed sample run. */
  createCompleted(run: Omit<ReviewRun, "id" | "createdAt">): Promise<ReviewRun>;
}

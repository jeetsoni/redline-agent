import { RedlineExporter } from "../interfaces/document-io";
import { ContractRepo, PlaybookRepo, ReviewRepo } from "../interfaces/repos";

export class ExportRedlineUseCase {
  constructor(
    private readonly reviews: ReviewRepo,
    private readonly contracts: ContractRepo,
    private readonly playbooks: PlaybookRepo,
    private readonly exporter: RedlineExporter
  ) {}

  async execute(runId: string): Promise<{ filename: string; buffer: Buffer }> {
    const run = await this.reviews.findById(runId);
    if (!run) throw Object.assign(new Error("Review not found"), { statusCode: 404 });
    if (run.status !== "completed") {
      throw Object.assign(new Error("Review is not completed yet"), { statusCode: 409 });
    }

    const contract = await this.contracts.findById(run.contractId);
    const playbook = await this.playbooks.findById(run.playbookId);
    if (!contract || !playbook) {
      throw Object.assign(new Error("Contract or playbook missing"), { statusCode: 404 });
    }

    const buffer = await this.exporter.exportTrackedChanges(contract, run, playbook);
    const safeTitle = contract.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    return { filename: `${safeTitle}-redline.docx`, buffer };
  }
}

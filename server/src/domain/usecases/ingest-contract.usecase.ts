import { Contract } from "../entities/contract";
import { DocumentParser } from "../interfaces/document-io";
import { ContractRepo } from "../interfaces/repos";
import { segmentContract } from "../services/segmenter";

export interface IngestContractInput {
  buffer: Buffer;
  filename: string;
  title?: string;
}

export class IngestContractUseCase {
  constructor(
    private readonly contracts: ContractRepo,
    private readonly parser: DocumentParser
  ) {}

  async execute(input: IngestContractInput): Promise<Contract> {
    const text = await this.parser.extractText(input.buffer, input.filename);
    const clauses = segmentContract(text);

    if (clauses.length === 0) {
      throw Object.assign(new Error("No readable clauses found in the document"), {
        statusCode: 422,
      });
    }
    if (clauses.length > 80) {
      throw Object.assign(
        new Error(`Document has ${clauses.length} clauses; the demo caps at 80`),
        { statusCode: 413 }
      );
    }

    const title =
      input.title?.trim() ||
      input.filename.replace(/\.(docx|txt|md)$/i, "").replace(/[-_]+/g, " ").trim() ||
      "Untitled contract";

    return this.contracts.create({
      title,
      sourceType: input.filename.toLowerCase().endsWith(".docx") ? "docx" : "text",
      clauses,
    });
  }
}

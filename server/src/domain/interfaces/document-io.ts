import { Contract } from "../entities/contract";
import { Playbook } from "../entities/playbook";
import { ReviewRun } from "../entities/review";

export interface DocumentParser {
  /** Extracts plain text from an uploaded document buffer (.docx or plain text). */
  extractText(buffer: Buffer, filename: string): Promise<string>;
}

export interface RedlineExporter {
  /**
   * Renders the reviewed contract as a Word document whose proposed edits are
   * native tracked changes (accept/reject works in Word), with gap findings
   * appended as fully-inserted suggested clauses.
   */
  exportTrackedChanges(contract: Contract, run: ReviewRun, playbook: Playbook): Promise<Buffer>;
}

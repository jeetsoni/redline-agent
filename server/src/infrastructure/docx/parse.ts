import mammoth from "mammoth";
import { DocumentParser } from "../../domain/interfaces/document-io";

const TEXT_EXTENSIONS = [".txt", ".md"];

export class MammothDocumentParser implements DocumentParser {
  async extractText(buffer: Buffer, filename: string): Promise<string> {
    const lower = filename.toLowerCase();

    if (lower.endsWith(".docx")) {
      const result = await mammoth.extractRawText({ buffer });
      return result.value;
    }

    if (TEXT_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      return buffer.toString("utf-8");
    }

    throw Object.assign(new Error("Unsupported file type — upload .docx, .txt, or .md"), {
      statusCode: 415,
    });
  }
}

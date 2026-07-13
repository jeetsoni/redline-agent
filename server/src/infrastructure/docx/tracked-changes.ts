import {
  AlignmentType,
  DeletedTextRun,
  Document,
  HeadingLevel,
  InsertedTextRun,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import { diffWordsWithSpace } from "diff";
import { Contract } from "../../domain/entities/contract";
import { Playbook } from "../../domain/entities/playbook";
import { ClauseReview, ReviewRun } from "../../domain/entities/review";
import { RedlineExporter } from "../../domain/interfaces/document-io";

const AUTHOR = "Redline Agent";

/**
 * Emits proposed edits as real OOXML revisions (w:ins / w:del), so the
 * downloaded file opens in Word with working Accept/Reject — not a PDF-style
 * strikethrough imitation.
 */
export class DocxRedlineExporter implements RedlineExporter {
  async exportTrackedChanges(
    contract: Contract,
    run: ReviewRun,
    playbook: Playbook
  ): Promise<Buffer> {
    const date = new Date().toISOString();
    let revisionId = 1;
    const nextId = () => revisionId++;

    const reviewByClause = new Map<number, ClauseReview>(
      run.clauseReviews.map((review) => [review.clauseIndex, review])
    );

    const children: Paragraph[] = [
      new Paragraph({
        heading: HeadingLevel.TITLE,
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: contract.title })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 400 },
        children: [
          new TextRun({
            text: `Reviewed against "${playbook.name}" — proposed changes are tracked revisions by ${AUTHOR}.`,
            italics: true,
            size: 18,
            color: "666666",
          }),
        ],
      }),
    ];

    for (const clause of contract.clauses) {
      const review = reviewByClause.get(clause.index);
      const edit = review?.edit ?? null;

      // "No citation, no redline": only grounded, anchored, rule-cited edits
      // make it into the document lawyers will accept changes from.
      const groundingPassed =
        review !== undefined &&
        review.grounding.citationsValid &&
        review.grounding.anchored &&
        (review.edit?.citations.length ?? 0) > 0;

      if (!edit || !groundingPassed) {
        children.push(
          new Paragraph({
            spacing: { after: 240 },
            children: [new TextRun({ text: clause.text })],
          })
        );
        continue;
      }

      const parts = diffWordsWithSpace(clause.text, edit.revisedText);
      const runs = parts.map((part) => {
        if (part.added) {
          return new InsertedTextRun({ text: part.value, id: nextId(), author: AUTHOR, date });
        }
        if (part.removed) {
          return new DeletedTextRun({ text: part.value, id: nextId(), author: AUTHOR, date });
        }
        return new TextRun({ text: part.value });
      });
      children.push(new Paragraph({ spacing: { after: 240 }, children: runs }));
    }

    if (run.gaps.length > 0) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 400, after: 200 },
          children: [new TextRun({ text: "Suggested additions — missing required provisions" })],
        })
      );

      let clauseNumber = contract.clauses.length + 1;
      for (const gap of run.gaps) {
        children.push(
          new Paragraph({
            spacing: { after: 80 },
            children: [
              new TextRun({
                text: `${gap.title} · ${gap.severity.toUpperCase()} · rule ${gap.ruleId}`,
                bold: true,
                size: 18,
                color: "666666",
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 240 },
            children: [
              new InsertedTextRun({
                text: `${clauseNumber}. ${gap.suggestedClauseText}`,
                id: nextId(),
                author: AUTHOR,
                date,
              }),
            ],
          })
        );
        clauseNumber += 1;
      }
    }

    const document = new Document({
      creator: AUTHOR,
      description: `Rulebook-driven review of ${contract.title}`,
      styles: {
        default: {
          document: { run: { font: "Calibri", size: 22 } },
        },
      },
      sections: [{ children }],
    });

    return Packer.toBuffer(document);
  }
}

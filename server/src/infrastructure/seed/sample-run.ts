import { Clause } from "../../domain/entities/contract";
import { Playbook } from "../../domain/entities/playbook";
import { ClauseReview, GapFinding } from "../../domain/entities/review";
import { ClauseReviewDraft } from "../../domain/interfaces/review-model";
import { applyGroundingChecks } from "../../domain/services/grounding";

/**
 * Pre-computed review used when no LLM key is configured, so the public demo
 * always works. Drafts are hand-authored but flow through the same grounding
 * checks and eval computation as a live run — nothing is faked downstream.
 */

interface DraftSpec {
  /** Matches the clause whose text starts with this prefix. */
  prefix: string;
  draft: ClauseReviewDraft;
}

const DRAFTS: DraftSpec[] = [
  {
    prefix: "MUTUAL NON-DISCLOSURE AGREEMENT",
    draft: {
      classification: "Document title",
      matchedRuleIds: [],
      verdict: "info",
      risk: "none",
      riskRationale: "Title line; no substantive obligations.",
      edit: null,
    },
  },
  {
    prefix: "This Mutual Non-Disclosure Agreement",
    draft: {
      classification: "Parties and purpose",
      matchedRuleIds: [],
      verdict: "info",
      risk: "none",
      riskRationale:
        "Recitals identifying the parties and the Purpose; no playbook rule applies.",
      edit: null,
    },
  },
  {
    prefix: "1. Definition of Confidential Information",
    draft: {
      classification: "Confidentiality definition",
      matchedRuleIds: ["CONF-02"],
      verdict: "needs_edit",
      risk: "high",
      riskRationale:
        "The definition sweeps in 'any and all information' with no standard exclusions, so public or independently developed information would still be restricted.",
      edit: {
        revisedText:
          '1. Definition of Confidential Information. "Confidential Information" means any and all information disclosed by either Party to the other Party, in any form or medium, whether oral, written, electronic or visual, including without limitation business plans, financial information, customer lists, product roadmaps, technical data, source code, trade secrets, and the existence and terms of this Agreement and the Parties\' discussions. Confidential Information does not include information that: (a) is or becomes publicly available other than through a breach of this Agreement; (b) was rightfully known to the Recipient prior to disclosure; (c) is independently developed by the Recipient without use of or reference to the Discloser\'s Confidential Information; or (d) is rightfully received by the Recipient from a third party without restriction on disclosure.',
        rationale:
          "Adds the four standard exclusions required by the playbook so ordinary public and independently developed information is not captured.",
        citations: ["CONF-02"],
      },
    },
  },
  {
    prefix: "2. Confidentiality Obligations",
    draft: {
      classification: "Confidentiality term",
      matchedRuleIds: ["CONF-01"],
      verdict: "needs_edit",
      risk: "high",
      riskRationale:
        "Obligations run 'in perpetuity', which the playbook prohibits — confidentiality must be time-bound except for trade secrets.",
      edit: {
        revisedText:
          '2. Confidentiality Obligations. Each Party receiving Confidential Information (the "Recipient") shall hold all Confidential Information of the disclosing Party (the "Discloser") in strict confidence for a period of three (3) years from the date of disclosure, provided that trade secrets shall remain protected for so long as they qualify as trade secrets under applicable law, shall not disclose such Confidential Information to any third party without the Discloser\'s prior written consent, and shall protect such Confidential Information with at least the same degree of care it uses to protect its own confidential information, and in no event less than reasonable care.',
        rationale:
          "Replaces the perpetual obligation with the playbook's 3-year term while preserving trade-secret protection for as long as the law allows.",
        citations: ["CONF-01"],
      },
    },
  },
  {
    prefix: "3. Permitted Use",
    draft: {
      classification: "Permitted use / need to know",
      matchedRuleIds: [],
      verdict: "compliant",
      risk: "none",
      riskRationale:
        "Use is limited to the Purpose with need-to-know access and back-to-back confidentiality — consistent with the playbook.",
      edit: null,
    },
  },
  {
    prefix: "4. Ownership and License",
    draft: {
      classification: "IP ownership / feedback",
      matchedRuleIds: ["IP-01"],
      verdict: "needs_edit",
      risk: "critical",
      riskRationale:
        "Assigns all improvements, derivatives, and feedback — even jointly conceived — to the Discloser. An NDA must not transfer IP.",
      edit: {
        revisedText:
          "4. Ownership and License. All Confidential Information remains the property of the Discloser. No license or other right to any intellectual property is granted or implied by this Agreement, other than the limited right to use Confidential Information solely for the Purpose. If the Recipient voluntarily provides suggestions or feedback regarding the Discloser's products or services, the Discloser may use such feedback on a non-exclusive, royalty-free basis, and the Recipient retains all right, title and interest in its own technology, improvements, and independently developed materials.",
        rationale:
          "Removes the assignment of improvements and derivative works and replaces it with the narrow royalty-free feedback license the playbook permits.",
        citations: ["IP-01"],
      },
    },
  },
  {
    prefix: "5. Non-Solicitation",
    draft: {
      classification: "Non-solicitation",
      matchedRuleIds: ["NONSOL-01"],
      verdict: "needs_edit",
      risk: "high",
      riskRationale:
        "A 24-month restriction covering indirect solicitation and hiring is far broader than the playbook allows and could block ordinary recruiting.",
      edit: {
        revisedText:
          "5. Non-Solicitation. During the term of this Agreement and for a period of twelve (12) months thereafter, neither Party shall directly solicit for employment any employee of the other Party with whom it came into contact in connection with the Purpose; provided that nothing in this Section restricts general employment advertisements or postings not targeted at the other Party's employees, the use of recruiters not directed at such employees, or hiring any person who responds to such general solicitations or approaches a Party independently.",
        rationale:
          "Applies the playbook fallback: 12 months, direct solicitation only, with the standard carve-outs for general postings and independent applicants.",
        citations: ["NONSOL-01"],
      },
    },
  },
  {
    prefix: "6. Indemnification",
    draft: {
      classification: "Indemnification",
      matchedRuleIds: ["INDEM-01"],
      verdict: "needs_edit",
      risk: "critical",
      riskRationale:
        "One-sided: only the Recipient indemnifies, for a sweeping set of claims including attorneys' fees, with no reciprocal obligation.",
      edit: {
        revisedText:
          "6. Indemnification. Each Party shall indemnify, defend, and hold harmless the other Party from and against third-party claims, and resulting damages, losses, liabilities, costs, and expenses (including reasonable attorneys' fees), to the extent arising out of the indemnifying Party's breach of its confidentiality obligations under this Agreement.",
        rationale:
          "Converts the indemnity to a mutual obligation limited to third-party claims caused by a party's own breach of confidentiality, per the playbook.",
        citations: ["INDEM-01"],
      },
    },
  },
  {
    prefix: "7. Remedies",
    draft: {
      classification: "Remedies / injunctive relief",
      matchedRuleIds: ["REMEDY-01"],
      verdict: "needs_edit",
      risk: "medium",
      riskRationale:
        "Grants the Discloser injunctive relief 'as a matter of right' with proof and bond requirements waived, and only in one direction.",
      edit: {
        revisedText:
          "7. Remedies. Each Party acknowledges that a breach or threatened breach of this Agreement may cause the other Party irreparable harm for which monetary damages would be an inadequate remedy, and agrees that the non-breaching Party may seek injunctive or other equitable relief, in addition to any other remedies available at law or in equity, in accordance with the requirements of the governing law.",
        rationale:
          "Makes equitable relief mutual and available on the ordinary legal standard rather than as an automatic entitlement with waived safeguards.",
        citations: ["REMEDY-01"],
      },
    },
  },
  {
    prefix: "8. Term and Renewal",
    draft: {
      classification: "Term / renewal",
      matchedRuleIds: ["TERM-01", "CONF-01"],
      verdict: "needs_edit",
      risk: "medium",
      riskRationale:
        "A five-year evergreen term with a 90-day non-renewal window conflicts with the playbook's fixed 2-year, no-auto-renewal position.",
      edit: {
        revisedText:
          "8. Term and Renewal. This Agreement shall commence on the date of last signature and shall continue for a fixed term of two (2) years, unless terminated earlier by either Party on thirty (30) days' prior written notice. This Agreement shall not renew automatically. The Parties' confidentiality obligations shall survive termination or expiration of this Agreement for the period set out in Section 2.",
        rationale:
          "Sets the fixed 2-year term with 30-day termination and removes automatic renewal, with survival tied to the confidentiality period.",
        citations: ["TERM-01", "CONF-01"],
      },
    },
  },
  {
    prefix: "9. Governing Law",
    draft: {
      classification: "Governing law / jurisdiction",
      matchedRuleIds: ["LAW-01"],
      verdict: "needs_edit",
      risk: "medium",
      riskRationale:
        "England and Wales governing law with London courts contradicts the playbook's required Delaware (fallback New York) position.",
      edit: {
        revisedText:
          "9. Governing Law and Jurisdiction. This Agreement shall be governed by and construed in accordance with the laws of the State of Delaware, USA, without regard to its conflict of laws principles, and the Parties irrevocably submit to the exclusive jurisdiction of the state and federal courts located in Delaware for the resolution of any dispute arising under this Agreement.",
        rationale: "Moves governing law and exclusive jurisdiction to Delaware as the playbook requires.",
        citations: ["LAW-01"],
      },
    },
  },
  {
    prefix: "10. General",
    draft: {
      classification: "General / boilerplate",
      matchedRuleIds: [],
      verdict: "compliant",
      risk: "low",
      riskRationale:
        "Standard entire-agreement, amendment, assignment, severability, and counterparts language; no playbook rule is violated.",
      edit: null,
    },
  },
];

export const SAMPLE_GAPS: GapFinding[] = [
  {
    ruleId: "RETURN-01",
    title: "Return or destruction of materials",
    severity: "high",
    note: "No clause requires either party to return or destroy Confidential Information on request or termination, or to certify destruction.",
    suggestedClauseText:
      "Return or Destruction. Upon the Discloser's written request or upon termination or expiration of this Agreement, the Recipient shall promptly return or destroy all Confidential Information of the Discloser, including all copies, extracts, and summaries, and shall certify such destruction in writing upon request; provided that the Recipient may retain copies stored in accordance with its standard archival and backup procedures, which shall remain subject to this Agreement for as long as they are retained.",
  },
  {
    ruleId: "PUB-01",
    title: "No publicity without consent",
    severity: "medium",
    note: "Nothing prevents either party from using the other's name or logo, or disclosing the existence of the discussions, in publicity or marketing.",
    suggestedClauseText:
      "Publicity. Neither Party shall use the other Party's name, logo, or trademarks, or disclose the existence or status of the Parties' discussions, in any press release, marketing material, or other publicity without the prior written consent of the other Party.",
  },
];

export const SAMPLE_MODEL_ID = "cached/sample-review";

/** Pairs each hand-authored draft with its clause and runs real grounding checks. */
export function buildSampleReviews(clauses: Clause[], playbook: Playbook): ClauseReview[] {
  const reviews: ClauseReview[] = [];
  for (const clause of clauses) {
    const spec = DRAFTS.find((d) => clause.text.startsWith(d.prefix));
    if (!spec) continue;
    reviews.push(applyGroundingChecks(spec.draft, clause, playbook));
  }
  return reviews;
}

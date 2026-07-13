import { Playbook } from "../../domain/entities/playbook";

/**
 * A realistic customer-side NDA negotiation playbook. Rules are written the
 * way a legal team would brief outside counsel: requirement first, acceptable
 * fallback second.
 */
export const DEFAULT_PLAYBOOK: Omit<Playbook, "id" | "createdAt"> & { isDefault: boolean } = {
  name: "Standard NDA Playbook — Customer Side",
  description:
    "Negotiation positions for reviewing inbound NDAs as the receiving/customer party. Derived from common market positions for technology companies.",
  perspective:
    "We are the Recipient/customer party. Protect our ability to operate, keep obligations mutual and time-bound, and never accept IP leakage through an NDA.",
  isDefault: true,
  rules: [
    {
      id: "CONF-01",
      category: "Confidentiality",
      title: "Confidentiality term must be time-bound",
      severity: "high",
      requirement:
        "Confidentiality obligations must expire 3 years after the date of disclosure. Perpetual or indefinite confidentiality is not acceptable, except for trade secrets, which may remain protected for as long as they qualify as trade secrets under applicable law.",
      fallback: "A 5-year term is acceptable if the counterparty rejects 3 years.",
    },
    {
      id: "CONF-02",
      category: "Confidentiality",
      title: "Standard exclusions from Confidential Information",
      severity: "high",
      mustExist: true,
      requirement:
        "The definition of Confidential Information must exclude information that: (a) is or becomes publicly available without breach; (b) was rightfully known before disclosure; (c) is independently developed without use of the other party's information; (d) is rightfully received from a third party without confidentiality obligations.",
    },
    {
      id: "IP-01",
      category: "Intellectual Property",
      title: "No IP assignment or license through the NDA",
      severity: "critical",
      requirement:
        "The NDA must not assign any intellectual property or grant any license beyond the limited right to use Confidential Information for the stated Purpose. Clauses assigning improvements, feedback ownership, or derivative works to the discloser must be removed or reduced to a narrow, royalty-free feedback license.",
    },
    {
      id: "NONSOL-01",
      category: "Restrictive Covenants",
      title: "Non-solicitation must be narrow or deleted",
      severity: "high",
      requirement:
        "Non-solicitation obligations must be deleted from an NDA. If the counterparty insists, limit to 12 months, direct solicitation only, and carve out general job postings, recruiter contacts not targeted at the party, and employees who apply independently.",
      fallback:
        "12-month direct-solicitation-only restriction with the standard carve-outs.",
    },
    {
      id: "INDEM-01",
      category: "Liability",
      title: "No one-sided indemnification",
      severity: "critical",
      requirement:
        "One-sided indemnities are not acceptable in an NDA. Either delete indemnification entirely, or make it mutual and limited strictly to third-party claims arising from a party's breach of its confidentiality obligations.",
    },
    {
      id: "LIAB-01",
      category: "Liability",
      title: "Exclude consequential damages mutually",
      severity: "medium",
      requirement:
        "Any limitation-of-liability language must apply mutually, and must exclude indirect, incidental, and consequential damages for both parties.",
    },
    {
      id: "LAW-01",
      category: "Boilerplate",
      title: "Governing law: Delaware",
      severity: "medium",
      requirement:
        "Governing law must be the State of Delaware, USA, with courts located in Delaware having exclusive jurisdiction.",
      fallback: "New York law and courts are acceptable.",
    },
    {
      id: "TERM-01",
      category: "Term",
      title: "Fixed term, no auto-renewal",
      severity: "medium",
      requirement:
        "The agreement term must be fixed at 2 years and must not renew automatically. Either party may terminate earlier on 30 days' written notice; confidentiality obligations survive per CONF-01.",
      fallback:
        "Automatic renewal is acceptable only with a 30-day advance written opt-out right for both parties.",
    },
    {
      id: "RETURN-01",
      category: "Confidentiality",
      title: "Return or destruction of materials",
      severity: "high",
      mustExist: true,
      requirement:
        "The contract must require each party, on written request or termination, to return or destroy the other party's Confidential Information and certify destruction in writing, with a customary carve-out for archival copies retained under standard backup procedures.",
    },
    {
      id: "REMEDY-01",
      category: "Remedies",
      title: "Equitable relief must be mutual and not automatic",
      severity: "medium",
      requirement:
        "Injunctive-relief language must be mutual and must acknowledge that equitable relief is available where a breach would cause irreparable harm — not an automatic entitlement waiving the requirement to demonstrate harm or post a bond.",
    },
    {
      id: "PUB-01",
      category: "Boilerplate",
      title: "No publicity without consent",
      severity: "medium",
      mustExist: true,
      requirement:
        "The contract must prohibit each party from using the other party's name, logo, or the existence of discussions in any publicity or marketing without prior written consent.",
    },
  ],
};

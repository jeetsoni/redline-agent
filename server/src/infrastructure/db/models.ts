import mongoose, { Schema } from "mongoose";

const ClauseSchema = new Schema(
  {
    index: { type: Number, required: true },
    heading: { type: String, default: null },
    text: { type: String, required: true },
  },
  { _id: false }
);

const ContractSchema = new Schema(
  {
    title: { type: String, required: true },
    sourceType: { type: String, enum: ["docx", "text", "sample"], required: true },
    clauses: { type: [ClauseSchema], required: true },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: false } }
);

const RuleSchema = new Schema(
  {
    id: { type: String, required: true },
    category: { type: String, required: true },
    title: { type: String, required: true },
    severity: { type: String, enum: ["low", "medium", "high", "critical"], required: true },
    requirement: { type: String, required: true },
    fallback: { type: String },
    mustExist: { type: Boolean, default: false },
  },
  { _id: false }
);

const PlaybookSchema = new Schema(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    perspective: { type: String, required: true },
    isDefault: { type: Boolean, default: false },
    rules: { type: [RuleSchema], required: true },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: false } }
);

const GroundingSchema = new Schema(
  {
    citationsValid: { type: Boolean, required: true },
    anchored: { type: Boolean, required: true },
    flags: { type: [String], default: [] },
  },
  { _id: false }
);

const ProposedEditSchema = new Schema(
  {
    revisedText: { type: String, required: true },
    rationale: { type: String, required: true },
    citations: { type: [String], default: [] },
  },
  { _id: false }
);

const ClauseReviewSchema = new Schema(
  {
    clauseIndex: { type: Number, required: true },
    classification: { type: String, required: true },
    matchedRuleIds: { type: [String], default: [] },
    verdict: {
      type: String,
      enum: ["compliant", "needs_edit", "non_standard", "info"],
      required: true,
    },
    risk: { type: String, enum: ["none", "low", "medium", "high", "critical"], required: true },
    riskRationale: { type: String, required: true },
    edit: { type: ProposedEditSchema, default: null },
    grounding: { type: GroundingSchema, required: true },
  },
  { _id: false }
);

const GapFindingSchema = new Schema(
  {
    ruleId: { type: String, required: true },
    title: { type: String, required: true },
    severity: { type: String, enum: ["low", "medium", "high", "critical"], required: true },
    note: { type: String, required: true },
    suggestedClauseText: { type: String, required: true },
  },
  { _id: false }
);

const EvalReportSchema = new Schema(
  {
    totalClauses: Number,
    editsProposed: Number,
    gapsFound: Number,
    citationCoverage: Number,
    citationValidity: Number,
    anchorRate: Number,
    riskCounts: { type: Map, of: Number },
    flags: { type: [String], default: [] },
  },
  { _id: false }
);

const ReviewRunSchema = new Schema(
  {
    contractId: { type: Schema.Types.ObjectId, ref: "Contract", required: true },
    playbookId: { type: Schema.Types.ObjectId, ref: "Playbook", required: true },
    status: {
      type: String,
      enum: ["queued", "running", "completed", "failed"],
      default: "queued",
    },
    isSample: { type: Boolean, default: false },
    clauseReviews: { type: [ClauseReviewSchema], default: [] },
    gaps: { type: [GapFindingSchema], default: [] },
    evals: { type: EvalReportSchema, default: null },
    model: { type: String, default: null },
    error: { type: String, default: null },
    finishedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: false } }
);

export const ContractModel = mongoose.model("Contract", ContractSchema);
export const PlaybookModel = mongoose.model("Playbook", PlaybookSchema);
export const ReviewRunModel = mongoose.model("ReviewRun", ReviewRunSchema);

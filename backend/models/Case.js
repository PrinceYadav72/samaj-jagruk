const mongoose = require("mongoose");

/**
 * Every field below traces back to a specific question in the conversational
 * intake wizard. Nothing the user answers should be dropped — if you add a
 * new question to the wizard, add its field here first.
 *
 * caseId: short human-readable ID (CC-2026-000123) — used everywhere in UI,
 * PDFs, and admin search. Mongo's _id remains the internal reference key
 * that Document/CaseAnalysis/VoiceNote point to.
 */

const partySchema = new mongoose.Schema(
  {
    name: String,
    relationshipToUser: String, // landlord, business partner, neighbour, spouse, stranger, etc.
    role: String, // opposing party, witness, co-accused, etc.
  },
  { _id: false }
);

const timelineEventSchema = new mongoose.Schema(
  {
    date: String, // kept as string — user often gives approximate dates ("mid 2022")
    dateIsApproximate: { type: Boolean, default: false },
    event: String,
    addedBy: { type: String, enum: ["user", "system_inferred"], default: "user" },
  },
  { _id: false }
);

const evidenceItemSchema = new mongoose.Schema(
  {
    type: String, // FIR, Legal Notice, Court Order, Agreement, Sale Deed, Bank Statement, WhatsApp Export, Email, Photo, Other
    available: { type: Boolean, default: false },
    date: String,
    notes: String,
  },
  { _id: false }
);

const caseSchema = new mongoose.Schema(
  {
    caseId: { type: String, unique: true, index: true }, // e.g. CC-2026-000123
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

    title: { type: String, required: true, trim: true },

    // Stage A — Case Identity
    category: { type: String, required: true }, // property, criminal, cheque_bounce, consumer, family, contract, other
    subCategory: String,
    role: { type: String, required: true }, // Plaintiff, Defendant, Complainant, Accused, Petitioner, Respondent
    stage: String, // not_yet_filed, fir_registered, case_pending, notice_sent, notice_received, etc.

    jurisdiction: {
      city: String,
      district: String,
      state: { type: String, required: true },
      court: String,
      policeStation: String,
    },

    // Stage B/C — Parties & Narrative
    parties: [partySchema],
    narrative: String, // free-text "what happened" — guided, not raw dump
    facts: [String], // discrete extracted/confirmed facts

    // Stage B — Timeline (zero-token, user-editable)
    timeline: [timelineEventSchema],

    // Claims
    claims: {
      userClaim: String,
      oppositeClaim: String,
    },

    // Stage D — Evidence
    evidence: [evidenceItemSchema],
    missingEvidence: [String],

    // Linked uploaded documents (see Document model) — stored by reference,
    // not duplicated here
    documentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Document" }],

    // Linked voice notes (see VoiceNote model)
    voiceNoteIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "VoiceNote" }],

    // Stage E — Actions & goals
    actionsTaken: [String],
    interimOrders: [String],
    desiredOutcome: String,
    previousLegalAdvice: String,

    // Money/property involved (range, not exact figure required)
    amountInvolvedRange: String,

    // Old law / new law transition (BNS/BNSS/BSA vs IPC/CrPC/IEA) — captured
    // at intake so retrieval can query the right regime later
    incidentDate: String,
    lawRegimeHint: { type: String, enum: ["pre_july_2024", "post_july_2024", "unclear"], default: "unclear" },

    // Data-quality flags — critical for not forcing invented answers
    uncertainties: [String], // fields the user marked "I'm not sure" on
    contradictions: [String], // system-flagged inconsistencies between answers, for review

    questionsForLawyer: [String],

    // Intake progress
    intakeCompleted: { type: Boolean, default: false },
    intakeProgressPercent: { type: Number, default: 0 },
    userConfirmedSnapshot: { type: Boolean, default: false },

    // Quick Brief (cheap path) — generated on demand from intake JSON only,
    // no documents/OCR/retrieval involved
    quickBrief: {
      generatedAt: Date,
      data: mongoose.Schema.Types.Mixed, // the structured brief object from ai-service
    },

    status: {
      type: String,
      enum: [
        "intake_in_progress",
        "snapshot_ready",
        "brief_ready",
        "documents_uploaded",
        "analysis_ready",
        "report_generated",
      ],
      default: "intake_in_progress",
    },
  },
  { timestamps: true }
);

caseSchema.index({ caseId: 1 });
caseSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Case", caseSchema);

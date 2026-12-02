const mongoose = require("mongoose");

/**
 * Mirrors the OUTPUT SCHEMA in ai-service/prompts/case_analysis_prompt.py
 * field-for-field, so the response from POST /api/cases/:id/deep-analysis
 * can be saved here with no reshaping. If you change the prompt schema,
 * change this model in the same commit.
 */

const caseAnalysisSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: "Case", required: true, unique: true },

    summary: { type: String, default: "" },
    parties: [{ type: String }],
    timeline: [{ date: String, event: String }],
    legalIssues: [{ type: String }],

    applicableLaw: [
      {
        act: String,
        section: String,
        elementsRequired: [String],
        elementsSupportedByDocuments: [String],
        elementsWithGaps: [String],
        prescribedPunishmentOrRemedy: String,
        sourceVerified: { type: Boolean, default: false },
        sourceUrl: String,
      },
    ],

    similarPastCases: [
      {
        court: String,
        caseName: String,
        date: String,
        citation: String,
        whyRelevant: String,
        sourceUrl: String,
        note: String, // always includes "outcome depends on your own facts"
      },
    ],

    potentialStrengths: [String],
    potentialWeaknesses: [String],

    evidenceYouHave: [String],
    evidenceGaps: [String],
    evidenceAdmissibilityNotes: [{ evidence: String, note: String }],

    opposingPartysClaim: {
      asStatedInYourDocuments: String,
      howToFindMore: String,
    },

    possibleArguments: [
      {
        claim: String,
        supportingEvidence: String,
        applicableLaw: String,
        supportingPrecedent: String,
        possibleCounterargument: String,
      },
    ],

    nextStepsForTheUser: [String],
    disclaimer: { type: String, required: true },

    // Pipeline metadata — useful for admin/debugging, not shown to the user
    documentsAnalyzed: [{ type: mongoose.Schema.Types.ObjectId, ref: "Document" }],
    droppedCitationsCount: { type: Number, default: 0 }, // how many the citation checker rejected
  },
  { timestamps: true }
);

module.exports = mongoose.model("CaseAnalysis", caseAnalysisSchema);

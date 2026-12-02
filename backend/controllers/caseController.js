const Case = require("../models/Case");
const Document = require("../models/Document");
const VoiceNote = require("../models/VoiceNote");
const CaseAnalysis = require("../models/CaseAnalysis");
const ActivityLog = require("../models/ActivityLog");
const User = require("../models/User");
const { generateCaseId } = require("../utils/generateCaseId");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");

// Create a case with just the Stage-A basics — intake fills in the rest
// incrementally via updateIntake, so the user isn't blocked on a giant form.
exports.createCase = async (req, res) => {
  try {
    const { title, category, role, state } = req.body;

    if (!title || !category || !role || !state) {
      return res.status(400).json({ message: "title, category, role and state are required" });
    }

    const caseId = await generateCaseId();

    const newCase = await Case.create({
      caseId,
      userId: req.userId,
      title,
      category,
      role,
      jurisdiction: { state },
    });

    await ActivityLog.create({
      userId: req.userId,
      caseId: newCase._id,
      action: "case_created",
      meta: { caseId, category },
    });

    res.status(201).json({ case: newCase });
  } catch (err) {
    res.status(500).json({ message: "Could not create case", error: err.message });
  }
};

// Incremental save as the wizard progresses — accepts a partial patch of any
// intake fields defined on the Case model, so every question's answer is
// persisted immediately rather than only at the end.
exports.updateIntake = async (req, res) => {
  try {
    const allowedFields = [
      "subCategory",
      "stage",
      "jurisdiction",
      "parties",
      "narrative",
      "facts",
      "timeline",
      "claims",
      "evidence",
      "missingEvidence",
      "actionsTaken",
      "interimOrders",
      "desiredOutcome",
      "previousLegalAdvice",
      "amountInvolvedRange",
      "incidentDate",
      "lawRegimeHint",
      "uncertainties",
      "contradictions",
      "questionsForLawyer",
      "intakeCompleted",
      "intakeProgressPercent",
      "userConfirmedSnapshot",
      "status",
    ];

    const patch = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) patch[field] = req.body[field];
    }

    const updated = await Case.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: patch },
      { new: true, runValidators: true }
    );

    if (!updated) return res.status(404).json({ message: "Case not found" });

    await ActivityLog.create({
      userId: req.userId,
      caseId: updated._id,
      action: patch.intakeCompleted ? "intake_completed" : "intake_updated",
    });

    res.json({ case: updated });
  } catch (err) {
    res.status(500).json({ message: "Could not update intake", error: err.message });
  }
};

exports.getCases = async (req, res) => {
  try {
    const cases = await Case.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json({ cases });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch cases", error: err.message });
  }
};

exports.getCaseById = async (req, res) => {
  try {
    const found = await Case.findOne({ _id: req.params.id, userId: req.userId });
    if (!found) return res.status(404).json({ message: "Case not found" });
    res.json({ case: found });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch case", error: err.message });
  }
};

// Cheap path: calls ai-service's /api/quick-brief with only the intake JSON
// (no documents, no OCR, no retrieval) and saves the result on the case.
exports.generateQuickBrief = async (req, res) => {
  try {
    const caseDoc = await Case.findOne({ _id: req.params.id, userId: req.userId });
    if (!caseDoc) return res.status(404).json({ message: "Case not found" });

    const aiServiceUrl = process.env.AI_SERVICE_URL || "http://localhost:8000";

    const { data } = await axios.post(
      `${aiServiceUrl}/api/quick-brief`,
      { case_intake: caseDoc.toObject() },
      { timeout: 30000 }
    );

    caseDoc.quickBrief = { generatedAt: new Date(), data: data.quick_brief };
    caseDoc.status = "brief_ready";
    await caseDoc.save();

    await ActivityLog.create({
      userId: req.userId,
      caseId: caseDoc._id,
      action: "quick_brief_generated",
    });

    res.json({ quickBrief: caseDoc.quickBrief });
  } catch (err) {
    const detail = err.response?.data?.detail || err.message;
    res.status(502).json({ message: "Could not generate Quick Brief", error: detail });
  }
};

// Expensive path: credit-gated. Forwards every uploaded document for this
// case to ai-service's /api/analyze for OCR + PII redaction + retrieval +
// LLM + citation verification, then saves the verified result.
exports.startDeepAnalysis = async (req, res) => {
  try {
    const caseDoc = await Case.findOne({ _id: req.params.id, userId: req.userId });
    if (!caseDoc) return res.status(404).json({ message: "Case not found" });

    const documents = await Document.find({ caseId: caseDoc._id });
    if (documents.length === 0) {
      return res.status(400).json({ message: "Upload at least one document before starting Deep Analysis" });
    }

    // --- Mock credit-gated workflow ---
    const user = await User.findById(req.userId);
    if (!user || user.credits < 1) {
      return res.status(402).json({
        message: "No credits remaining for Deep Analysis. Add credits to continue.",
        credits: user?.credits || 0,
      });
    }

    caseDoc.status = "analysis_pending";
    await caseDoc.save();

    const form = new FormData();
    for (const doc of documents) {
      form.append("files", fs.createReadStream(doc.storageUrl), doc.fileName);
    }
    // Pass intake context (narrative, dates, law-regime hint) so ai-service's
    // dual-law mapping and retrieval have more than just raw document text to work with.
    form.append("case_context", JSON.stringify({
      category: caseDoc.category,
      narrative: caseDoc.narrative,
      incidentDate: caseDoc.incidentDate,
      lawRegimeHint: caseDoc.lawRegimeHint,
      claims: caseDoc.claims,
    }));

    const aiServiceUrl = process.env.AI_SERVICE_URL || "http://localhost:8000";

    let analysisResult;
    try {
      const { data } = await axios.post(`${aiServiceUrl}/api/analyze`, form, {
        headers: form.getHeaders(),
        timeout: 120000, // OCR + RAG can genuinely take a while
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      });
      analysisResult = data.analysis;
    } catch (err) {
      caseDoc.status = "documents_uploaded"; // roll back — don't strand the case in "pending"
      await caseDoc.save();
      const detail = err.response?.data?.detail || err.message;
      return res.status(502).json({ message: "Deep Analysis failed", error: detail });
    }

    // Only deduct the credit AFTER a successful analysis — a failed call
    // shouldn't cost the user anything.
    user.credits -= 1;
    await user.save();

    const savedAnalysis = await CaseAnalysis.findOneAndUpdate(
      { caseId: caseDoc._id },
      {
        caseId: caseDoc._id,
        summary: analysisResult.summary,
        parties: analysisResult.parties,
        timeline: analysisResult.timeline,
        legalIssues: analysisResult.legal_issues,
        applicableLaw: (analysisResult.applicable_law || []).map((l) => ({
          act: l.act,
          section: l.section,
          elementsRequired: l.elements_required,
          elementsSupportedByDocuments: l.elements_supported_by_documents,
          elementsWithGaps: l.elements_with_gaps,
          prescribedPunishmentOrRemedy: l.prescribed_punishment_or_remedy,
          sourceVerified: l.source_verified,
          sourceUrl: l.source_url,
        })),
        similarPastCases: (analysisResult.similar_past_cases || []).map((j) => ({
          court: j.court,
          caseName: j.case_name,
          date: j.date,
          citation: j.citation,
          whyRelevant: j.why_relevant,
          sourceUrl: j.source_url,
          note: j.note,
        })),
        potentialStrengths: analysisResult.potential_strengths,
        potentialWeaknesses: analysisResult.potential_weaknesses,
        evidenceYouHave: analysisResult.evidence_you_have,
        evidenceGaps: analysisResult.evidence_gaps,
        evidenceAdmissibilityNotes: analysisResult.evidence_admissibility_notes,
        opposingPartysClaim: {
          asStatedInYourDocuments: analysisResult.opposing_partys_claim?.as_stated_in_your_documents,
          howToFindMore: analysisResult.opposing_partys_claim?.how_to_find_more,
        },
        possibleArguments: (analysisResult.possible_arguments || []).map((a) => ({
          claim: a.claim,
          supportingEvidence: a.supporting_evidence,
          applicableLaw: a.applicable_law,
          supportingPrecedent: a.supporting_precedent,
          possibleCounterargument: a.possible_counterargument,
        })),
        nextStepsForTheUser: analysisResult.next_steps_for_the_user,
        disclaimer: analysisResult.disclaimer,
        documentsAnalyzed: documents.map((d) => d._id),
      },
      { upsert: true, new: true }
    );

    caseDoc.status = "analysis_ready";
    await caseDoc.save();

    await ActivityLog.create({
      userId: req.userId,
      caseId: caseDoc._id,
      action: "deep_analysis_run",
      meta: { documentsCount: documents.length, creditsRemaining: user.credits },
    });

    res.json({ analysis: savedAnalysis, creditsRemaining: user.credits });
  } catch (err) {
    res.status(500).json({ message: "Could not run Deep Analysis", error: err.message });
  }
};

exports.getAnalysis = async (req, res) => {
  try {
    const caseDoc = await Case.findOne({ _id: req.params.id, userId: req.userId });
    if (!caseDoc) return res.status(404).json({ message: "Case not found" });

    const analysis = await CaseAnalysis.findOne({ caseId: caseDoc._id });
    if (!analysis) return res.status(404).json({ message: "No analysis yet for this case" });

    res.json({ analysis });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch analysis", error: err.message });
  }
};

// DPDP-mandated: user can delete their case and ALL associated data anytime —
// cascade delete across every collection that references this case.
exports.deleteCase = async (req, res) => {
  try {
    const deleted = await Case.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) return res.status(404).json({ message: "Case not found" });

    await Promise.all([
      Document.deleteMany({ caseId: deleted._id }),
      VoiceNote.deleteMany({ caseId: deleted._id }),
      CaseAnalysis.deleteMany({ caseId: deleted._id }),
    ]);

    await ActivityLog.create({
      userId: req.userId,
      action: "case_deleted",
      meta: { caseId: deleted.caseId },
    });

    res.json({ message: "Case and all associated data deleted" });
  } catch (err) {
    res.status(500).json({ message: "Could not delete case", error: err.message });
  }
};

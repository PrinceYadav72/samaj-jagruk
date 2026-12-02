const express = require("express");
const requireAuth = require("../middleware/auth");
const {
  createCase,
  updateIntake,
  getCases,
  getCaseById,
  generateQuickBrief,
  startDeepAnalysis,
  getAnalysis,
  deleteCase,
} = require("../controllers/caseController");
const {
  addVoiceNote,
  updateTranscript,
  getVoiceNotes,
} = require("../controllers/voiceNoteController");

const router = express.Router();

router.use(requireAuth);

router.post("/", createCase);
router.get("/", getCases);
router.get("/:id", getCaseById);
router.patch("/:id/intake", updateIntake); // incremental wizard saves
router.post("/:id/quick-brief", generateQuickBrief); // cheap path — Gemini Flash, no OCR/retrieval
router.post("/:id/deep-analysis", startDeepAnalysis); // expensive path — credit-gated, OCR + RAG + citation check
router.get("/:id/analysis", getAnalysis);
router.delete("/:id", deleteCase);

const documentRoutes = require("./documents");
router.use("/:caseId/documents", documentRoutes);

router.post("/:caseId/voice-notes", addVoiceNote);
router.get("/:caseId/voice-notes", getVoiceNotes);

module.exports = router;

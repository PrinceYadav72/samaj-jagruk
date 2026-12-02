const Case = require("../models/Case");
const VoiceNote = require("../models/VoiceNote");
const ActivityLog = require("../models/ActivityLog");

/**
 * Records a voice note against a case. This route only stores the reference
 * (storageUrl) — actual file upload should go directly to your object
 * storage (R2/S3) via a signed URL from the frontend, and this endpoint
 * just registers the resulting URL. Transcription is triggered separately
 * (by the ai-service, async) and PATCHed back onto this record.
 */
exports.addVoiceNote = async (req, res) => {
  try {
    const { caseId } = req.params;
    const { storageUrl, durationSeconds, language, linkedQuestionKey } = req.body;

    if (!storageUrl) {
      return res.status(400).json({ message: "storageUrl is required" });
    }

    const caseDoc = await Case.findOne({ _id: caseId, userId: req.userId });
    if (!caseDoc) return res.status(404).json({ message: "Case not found" });

    const voiceNote = await VoiceNote.create({
      caseId: caseDoc._id,
      userId: req.userId,
      storageUrl,
      durationSeconds,
      language,
      linkedQuestionKey,
    });

    caseDoc.voiceNoteIds.push(voiceNote._id);
    await caseDoc.save();

    await ActivityLog.create({
      userId: req.userId,
      caseId: caseDoc._id,
      action: "voice_note_added",
    });

    res.status(201).json({ voiceNote });
  } catch (err) {
    res.status(500).json({ message: "Could not save voice note", error: err.message });
  }
};

// Called by the ai-service once speech-to-text finishes
exports.updateTranscript = async (req, res) => {
  try {
    const { transcript, transcriptionStatus } = req.body;

    const updated = await VoiceNote.findByIdAndUpdate(
      req.params.voiceNoteId,
      { $set: { transcript, transcriptionStatus } },
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: "Voice note not found" });
    res.json({ voiceNote: updated });
  } catch (err) {
    res.status(500).json({ message: "Could not update transcript", error: err.message });
  }
};

exports.getVoiceNotes = async (req, res) => {
  try {
    const voiceNotes = await VoiceNote.find({ caseId: req.params.caseId, userId: req.userId });
    res.json({ voiceNotes });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch voice notes", error: err.message });
  }
};

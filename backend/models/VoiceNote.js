const mongoose = require("mongoose");

/**
 * Voice intake: user records a note ("meri zameen ka dispute 2022 mein...").
 * Flow is audio -> storage -> speech-to-text -> transcript feeds the SAME
 * structured intake engine as typed answers. The raw audio is kept (for the
 * user's own record / re-transcription) but transcript is what everything
 * downstream actually uses — never send raw audio into the legal-analysis
 * LLM call directly, it should always go through transcription -> structured
 * fields first (keeps cost predictable and auditable).
 */

const voiceNoteSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: "Case", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    storageUrl: { type: String, required: true }, // encrypted object storage (R2/S3)
    durationSeconds: Number,
    language: { type: String, default: "hi" }, // hi | en | hinglish | other

    transcript: { type: String, default: "" },
    transcriptionStatus: {
      type: String,
      enum: ["pending", "processing", "done", "failed"],
      default: "pending",
    },

    // which intake question this voice note was answering, if any —
    // lets the answer be routed straight into the right structured field
    linkedQuestionKey: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("VoiceNote", voiceNoteSchema);

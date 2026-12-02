const mongoose = require("mongoose");

/**
 * Lightweight usage log so admins can see who used the platform and when —
 * "kis kis ne use kiya" — without having to reconstruct it from timestamps
 * scattered across other collections.
 *
 * Write to this from key actions: login, case created, intake completed,
 * document uploaded, analysis run. Keep entries small; this is an activity
 * trail, not a full audit/event-sourcing system.
 */

const activityLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: "Case" },
    action: {
      type: String,
      required: true,
      enum: [
        "user_registered",
        "user_login",
        "case_created",
        "intake_updated",
        "intake_completed",
        "voice_note_added",
        "document_uploaded",
        "quick_brief_generated",
        "deep_analysis_run",
        "case_deleted",
      ],
    },
    meta: { type: mongoose.Schema.Types.Mixed }, // small extra context, e.g. { ip, caseCategory }
  },
  { timestamps: true }
);

activityLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model("ActivityLog", activityLogSchema);

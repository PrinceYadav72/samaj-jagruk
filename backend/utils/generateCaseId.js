/**
 * generateCaseId.js
 *
 * Every case gets a short, human-readable, sortable ID in addition to its
 * MongoDB _id — e.g. CC-2026-000123. This is what shows up in the UI, the
 * Lawyer Case Pack PDF, and what admins search by. Mongo's _id stays as the
 * internal foreign key everywhere (Document, CaseAnalysis, VoiceNote all
 * reference caseId = Mongo _id) — this human ID is purely for people.
 *
 * Uses a dedicated Counter collection so numbering is atomic even with
 * concurrent case creation.
 */

const mongoose = require("mongoose");

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // e.g. "case-2026"
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.models.Counter || mongoose.model("Counter", counterSchema);

async function generateCaseId() {
  const year = new Date().getFullYear();
  const counterKey = `case-${year}`;

  const counter = await Counter.findOneAndUpdate(
    { _id: counterKey },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );

  const padded = String(counter.seq).padStart(6, "0");
  return `CC-${year}-${padded}`; // e.g. CC-2026-000001
}

module.exports = { generateCaseId, Counter };

const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: "Case", required: true, index: true },
    fileName: { type: String, required: true },
    fileType: { type: String, required: true }, // pdf | jpg | png | txt
    documentType: {
      type: String,
      enum: ["FIR", "Legal Notice", "Court Order", "Agreement", "Sale Deed", "Bank Statement", "WhatsApp Export", "Email", "Photo", "Other"],
      required: true,
    },
    storageUrl: { type: String, required: true },
    extractedText: { type: String, default: "" },
    processingStatus: {
      type: String,
      enum: ["pending", "processing", "done", "failed"],
      default: "pending",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Document", documentSchema);

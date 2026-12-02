const path = require("path");
const Case = require("../models/Case");
const Document = require("../models/Document");
const ActivityLog = require("../models/ActivityLog");

const DOCUMENT_TYPES = [
  "FIR",
  "Legal Notice",
  "Court Order",
  "Agreement",
  "Sale Deed",
  "Bank Statement",
  "WhatsApp Export",
  "Email",
  "Photo",
  "Other",
];

exports.uploadDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const { documentType } = req.body;
    if (!documentType || !DOCUMENT_TYPES.includes(documentType)) {
      return res.status(400).json({ message: `documentType must be one of: ${DOCUMENT_TYPES.join(", ")}` });
    }

    const caseDoc = await Case.findOne({ _id: req.params.caseId, userId: req.userId });
    if (!caseDoc) return res.status(404).json({ message: "Case not found" });

    const fileType = path.extname(req.file.filename).slice(1).toLowerCase();

    const document = await Document.create({
      caseId: caseDoc._id,
      fileName: req.file.originalname,
      fileType,
      documentType, // FIR / Legal Notice / Agreement / etc. — categorization tag
      storageUrl: req.file.path, // local path for now — see middleware/upload.js note
      processingStatus: "pending",
    });

    caseDoc.documentIds.push(document._id);
    caseDoc.status = "documents_uploaded";
    await caseDoc.save();

    await ActivityLog.create({
      userId: req.userId,
      caseId: caseDoc._id,
      action: "document_uploaded",
      meta: { documentType, fileType },
    });

    res.status(201).json({ document });
  } catch (err) {
    res.status(500).json({ message: "Could not upload document", error: err.message });
  }
};

exports.listDocuments = async (req, res) => {
  try {
    const caseDoc = await Case.findOne({ _id: req.params.caseId, userId: req.userId });
    if (!caseDoc) return res.status(404).json({ message: "Case not found" });

    const documents = await Document.find({ caseId: caseDoc._id }).sort({ createdAt: -1 });
    res.json({ documents });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch documents", error: err.message });
  }
};

exports.deleteDocument = async (req, res) => {
  try {
    const caseDoc = await Case.findOne({ _id: req.params.caseId, userId: req.userId });
    if (!caseDoc) return res.status(404).json({ message: "Case not found" });

    const deleted = await Document.findOneAndDelete({ _id: req.params.documentId, caseId: caseDoc._id });
    if (!deleted) return res.status(404).json({ message: "Document not found" });

    caseDoc.documentIds = caseDoc.documentIds.filter((id) => id.toString() !== req.params.documentId);
    await caseDoc.save();

    res.json({ message: "Document deleted" });
  } catch (err) {
    res.status(500).json({ message: "Could not delete document", error: err.message });
  }
};

exports.DOCUMENT_TYPES = DOCUMENT_TYPES;

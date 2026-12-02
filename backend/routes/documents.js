const express = require("express");
const requireAuth = require("../middleware/auth");
const { upload } = require("../middleware/upload");
const { uploadDocument, listDocuments, deleteDocument } = require("../controllers/documentController");

const router = express.Router({ mergeParams: true });

router.use(requireAuth);

router.post("/", upload.single("file"), uploadDocument);
router.get("/", listDocuments);
router.delete("/:documentId", deleteDocument);

module.exports = router;

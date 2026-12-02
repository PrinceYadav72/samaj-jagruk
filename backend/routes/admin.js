const express = require("express");
const rateLimit = require("express-rate-limit");
const requireAdminAuth = require("../middleware/adminAuth");
const {
  login,
  listUsers,
  getUserDetail,
  listCases,
  getCaseFull,
  getStats,
} = require("../controllers/adminController");

const router = express.Router();

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 });

// Public (but rate-limited): admin login only
router.post("/login", loginLimiter, login);

// Everything below requires a valid admin token
router.use(requireAdminAuth);

router.get("/stats", getStats);

router.get("/users", listUsers);
router.get("/users/:id", getUserDetail);

router.get("/cases", listCases);
router.get("/cases/:caseId", getCaseFull); // caseId = human-readable ID, e.g. CC-2026-000123

module.exports = router;

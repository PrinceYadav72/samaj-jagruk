const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Admin = require("../models/Admin");
const User = require("../models/User");
const Case = require("../models/Case");
const Document = require("../models/Document");
const VoiceNote = require("../models/VoiceNote");
const CaseAnalysis = require("../models/CaseAnalysis");
const ActivityLog = require("../models/ActivityLog");

function signAdminToken(adminId, role) {
  return jwt.sign({ adminId, role, isAdmin: true }, process.env.ADMIN_JWT_SECRET, {
    expiresIn: process.env.ADMIN_JWT_EXPIRES_IN || "12h", // shorter-lived than user tokens, deliberately
  });
}

// ---- Auth ----

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase() });
    if (!admin) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const match = await bcrypt.compare(password, admin.passwordHash);
    if (!match) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const token = signAdminToken(admin._id, admin.role);
    res.json({ token, admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role } });
  } catch (err) {
    res.status(500).json({ message: "Admin login failed", error: err.message });
  }
};

// ---- Users: "kis kis ne use kiya" ----

exports.listUsers = async (req, res) => {
  try {
    const { page = 1, limit = 50, search } = req.query;
    const filter = search
      ? { $or: [{ name: new RegExp(search, "i") }, { email: new RegExp(search, "i") }] }
      : {};

    const users = await User.find(filter)
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await User.countDocuments(filter);

    // Attach a quick case count per user for a useful admin overview
    const usersWithCounts = await Promise.all(
      users.map(async (u) => {
        const caseCount = await Case.countDocuments({ userId: u._id });
        return { ...u.toObject(), caseCount };
      })
    );

    res.json({ users: usersWithCounts, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch users", error: err.message });
  }
};

exports.getUserDetail = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-passwordHash");
    if (!user) return res.status(404).json({ message: "User not found" });

    const cases = await Case.find({ userId: user._id }).sort({ createdAt: -1 });
    const activity = await ActivityLog.find({ userId: user._id }).sort({ createdAt: -1 }).limit(100);

    res.json({ user, cases, activity });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch user detail", error: err.message });
  }
};

// ---- Cases: full data fetch, including linked documents/voice notes/analysis ----

exports.listCases = async (req, res) => {
  try {
    const { page = 1, limit = 50, status, category, search } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (search) filter.$or = [{ caseId: new RegExp(search, "i") }, { title: new RegExp(search, "i") }];

    const cases = await Case.find(filter)
      .populate("userId", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Case.countDocuments(filter);

    res.json({ cases, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch cases", error: err.message });
  }
};

// Full case fetch: everything linked to one case, in one call — this is the
// core "admin ko data fetch karna ho to fetch ho jaye" endpoint.
exports.getCaseFull = async (req, res) => {
  try {
    const caseDoc = await Case.findOne({ caseId: req.params.caseId }).populate("userId", "name email");
    if (!caseDoc) return res.status(404).json({ message: "Case not found" });

    const [documents, voiceNotes, analysis, activity] = await Promise.all([
      Document.find({ caseId: caseDoc._id }),
      VoiceNote.find({ caseId: caseDoc._id }),
      CaseAnalysis.findOne({ caseId: caseDoc._id }),
      ActivityLog.find({ caseId: caseDoc._id }).sort({ createdAt: -1 }),
    ]);

    res.json({ case: caseDoc, documents, voiceNotes, analysis, activity });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch case", error: err.message });
  }
};

// ---- Platform-wide usage stats ----

exports.getStats = async (req, res) => {
  try {
    const [totalUsers, totalCases, casesByStatus, casesByCategory, recentActivity] = await Promise.all([
      User.countDocuments(),
      Case.countDocuments(),
      Case.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Case.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
      ActivityLog.find().sort({ createdAt: -1 }).limit(50).populate("userId", "name email"),
    ]);

    res.json({ totalUsers, totalCases, casesByStatus, casesByCategory, recentActivity });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch stats", error: err.message });
  }
};

const mongoose = require("mongoose");

/**
 * Admins are deliberately a SEPARATE collection from User — there is no
 * public /register route for this. First admin is created via the seed
 * script (scripts/createAdmin.js), and that admin can create further admins
 * later through an authenticated admin-only route if you add one.
 */

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["superadmin", "support"], default: "support" },
    lastLoginAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Admin", adminSchema);

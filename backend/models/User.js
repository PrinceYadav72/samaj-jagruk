const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    languagePref: { type: String, default: "en" }, // 'en' | 'hi'
    // Mock credit system for gating Deep Analysis — swap for real
    // payment/subscription logic later (see blueprint's Monetization Model)
    credits: { type: Number, default: 1 }, // 1 free Deep Analysis to try the product
    // DPDP: consent must be explicitly captured at registration
    dataConsent: {
      accepted: { type: Boolean, default: false },
      acceptedAt: { type: Date },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);

/**
 * createAdmin.js
 *
 * Run this once to create the first admin account — there is no public
 * signup for admins by design. After this, that admin can log in at
 * /api/admin/login.
 *
 * Usage:
 *   node scripts/createAdmin.js "Your Name" your@email.com "a-strong-password"
 */

require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Admin = require("../models/Admin");

async function main() {
  const [, , name, email, password] = process.argv;

  if (!name || !email || !password) {
    console.error('Usage: node scripts/createAdmin.js "Name" email@example.com "password"');
    process.exit(1);
  }
  if (password.length < 10) {
    console.error("Use a strong admin password — at least 10 characters.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);

  const existing = await Admin.findOne({ email: email.toLowerCase() });
  if (existing) {
    console.error(`Admin with email ${email} already exists.`);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await Admin.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: "superadmin",
  });

  console.log(`Admin created: ${admin.email} (role: ${admin.role})`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

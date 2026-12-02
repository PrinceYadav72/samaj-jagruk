const jwt = require("jsonwebtoken");

/**
 * Separate from the regular user requireAuth middleware on purpose — admin
 * tokens carry { adminId, isAdmin: true } and are signed with a DIFFERENT
 * secret (ADMIN_JWT_SECRET), so a leaked/forged user token can never be used
 * to reach admin routes even if someone guesses the payload shape.
 */
function requireAdminAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Admin authentication required" });
  }

  try {
    const payload = jwt.verify(token, process.env.ADMIN_JWT_SECRET);
    if (!payload.isAdmin) {
      return res.status(403).json({ message: "Not an admin token" });
    }
    req.adminId = payload.adminId;
    req.adminRole = payload.role;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired admin token" });
  }
}

module.exports = requireAdminAuth;

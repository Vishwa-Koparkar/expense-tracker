const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { sendError } = require("../utils/errors");

// Requires a valid "Authorization: Bearer <token>" header and sets req.userId
module.exports = async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ success: false, message: "Please log in" });
  }

  const expired = () =>
    res.status(401).json({ success: false, message: "Session expired. Please log in again" });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return expired();
  }

  try {
    // Rejects tokens for deleted accounts and sessions that have been ended
    const user = await User.findById(payload.sub).select("tokenVersion");
    if (!user || (payload.ver || 0) !== (user.tokenVersion || 0)) return expired();
    req.userId = payload.sub;
    next();
  } catch (error) {
    sendError(res, error);
  }
};

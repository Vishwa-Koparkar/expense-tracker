const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");
const requireAuth = require("../middleware/auth");
const { sendError } = require("../utils/errors");

const router = express.Router();

const googleClient = new OAuth2Client();

const HASH_ROUNDS = 12;
// Compared against when the email is unknown, so both cases take similar time
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", HASH_ROUNDS);

// Slows down password guessing: 20 failed attempts per IP every 15 minutes
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Try again in 15 minutes" },
});

// Only accept plain strings, which also blocks query-operator injection
function readCredentials(body = {}) {
  const { email, password } = body;
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    return null;
  }
  return { email: email.trim().toLowerCase(), password };
}

function authResponse(user) {
  const token = jwt.sign({ sub: user.id, ver: user.tokenVersion }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: "7d",
  });
  return { success: true, data: { token, user: { id: user.id, email: user.email } } };
}

router.post("/register", limiter, async (req, res) => {
  try {
    const credentials = readCredentials(req.body);
    if (!credentials) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const { email, password } = credentials;
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters" });
    }
    // bcrypt silently ignores everything after 72 bytes
    if (Buffer.byteLength(password) > 72) {
      return res.status(400).json({ success: false, message: "Password is too long" });
    }

    const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);
    const user = await User.create({ email, passwordHash });
    res.status(201).json(authResponse(user));
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "An account with this email already exists" });
    }
    sendError(res, error);
  }
});

router.post("/login", limiter, async (req, res) => {
  try {
    const credentials = readCredentials(req.body);
    if (!credentials) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const user = await User.findOne({ email: credentials.email }).select("+passwordHash");
    const matches = await bcrypt.compare(credentials.password, user?.passwordHash || DUMMY_HASH);

    // Check passwordHash too: a Google-only account must never accept a password
    if (!user?.passwordHash || !matches) {
      return res.status(401).json({ success: false, message: "Incorrect email or password" });
    }
    res.json(authResponse(user));
  } catch (error) {
    sendError(res, error);
  }
});

// Finds or creates the account for a verified Google profile.
// Returns null if the email belongs to an account that can't safely be connected
async function findOrCreateGoogleUser(profile) {
  const googleId = profile.sub;
  const email = profile.email.toLowerCase();

  const returning = await User.findOne({ googleId });
  if (returning) return returning;

  const existing = await User.findOne({ email });
  if (!existing) return User.create({ email, googleId });

  // Only connect by email when Google manages the address (Gmail or Workspace).
  // For other addresses, ownership may have changed since Google checked it
  const googleOwnsEmail = email.endsWith("@gmail.com") || Boolean(profile.hd);
  if (existing.googleId || !googleOwnsEmail) return null;

  // Sign-up doesn't verify emails, so someone else may have set this password.
  // Remove it and end all earlier sessions; the real owner signs in with Google
  return User.findOneAndUpdate(
    { _id: existing._id, googleId: { $exists: false } },
    { $set: { googleId }, $unset: { passwordHash: 1 }, $inc: { tokenVersion: 1 } },
    { new: true }
  );
}

// "credential" is the ID token that Google's sign-in button gives the browser
router.post("/google", limiter, async (req, res) => {
  try {
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(503).json({ success: false, message: "Google sign-in isn't set up on the server" });
    }
    const credential = req.body?.credential;
    if (typeof credential !== "string" || !credential) {
      return res.status(400).json({ success: false, message: "Missing Google credential" });
    }

    let profile;
    try {
      // Checks the signature, issuer, expiry, and that the token was made for this app
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      profile = ticket.getPayload();
    } catch (error) {
      console.error("Google sign-in failed:", error.message.split(":")[0]);
      return res.status(401).json({ success: false, message: "Google sign-in failed. Try again" });
    }

    if (!profile.email || profile.email_verified !== true) {
      return res.status(401).json({ success: false, message: "Your Google email isn't verified" });
    }

    const user = await findOrCreateGoogleUser(profile);
    if (!user) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists and can't be connected to Google. Use its original sign-in method",
      });
    }
    res.json(authResponse(user));
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "Please try signing in again" });
    }
    sendError(res, error);
  }
});

// Who am I? Used by the frontend to restore a session
router.get("/me", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(401).json({ success: false, message: "Account not found" });
    }
    res.json({ success: true, data: { user: { id: user.id, email: user.email } } });
  } catch (error) {
    sendError(res, error);
  }
});

module.exports = router;

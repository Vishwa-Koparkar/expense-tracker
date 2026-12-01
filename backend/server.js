const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const expenseRoutes = require("./routes/expenses");
const requireAuth = require("./middleware/auth");

// Refuse to start with missing or weak settings, rather than run unprotected
if (!process.env.MONGO_URI) {
  console.error("❌ MONGO_URI is not set (see .env.example)");
  process.exit(1);
}
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("❌ JWT_SECRET must be set to at least 32 characters (see .env.example)");
  process.exit(1);
}

const app = express();

if (!process.env.GOOGLE_CLIENT_ID) {
  console.warn("⚠️  GOOGLE_CLIENT_ID is not set, so Google sign-in is off");
}

// Behind a hosting proxy (e.g. Render), set TRUST_PROXY=1 so the login rate
// limit sees each visitor's IP instead of the proxy's
if (process.env.TRUST_PROXY) {
  app.set("trust proxy", Number(process.env.TRUST_PROXY));
}

// Middleware
const allowedOrigins = [
  "http://localhost:3000",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/expenses", requireAuth, expenseRoutes);

// Health check (unprotected, so Render can ping it)
app.get("/", (req, res) => {
  res.json({ message: "Expense Tracker API is running!" });
});

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5001;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ Connected to MongoDB");
    app.listen(PORT, () => {
      console.log(`✅ Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
    process.exit(1);
  });

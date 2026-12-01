const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: [254, "Email is too long"],
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email"],
    },
    // Missing on accounts that only use Google
    passwordHash: {
      type: String,
      select: false, // never returned unless explicitly requested
    },
    // Google's permanent ID for the user. Left unset (not null) until connected,
    // so that "sparse" lets many accounts go without one
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    // Increase this to end every existing session for the user
    tokenVersion: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);

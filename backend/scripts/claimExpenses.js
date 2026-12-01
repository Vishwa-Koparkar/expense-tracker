// One-time migration: gives expenses created before login existed to one account.
// Usage: npm run claim-expenses -- you@example.com
const mongoose = require("mongoose");
require("dotenv").config();

const User = require("../models/User");
const Expense = require("../models/Expense");

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Usage: npm run claim-expenses -- you@example.com");

  await mongoose.connect(process.env.MONGO_URI);

  const user = await User.findOne({ email });
  if (!user) throw new Error(`No account for ${email}. Register in the app first`);

  // Only touches expenses that have no owner, so it's safe to run twice
  const result = await Expense.updateMany(
    { owner: { $exists: false } },
    { $set: { owner: user._id } },
    { timestamps: false }
  );
  console.log(`✅ Assigned ${result.modifiedCount} expense(s) to ${email}`);
}

main()
  .catch((err) => {
    console.error(`❌ ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

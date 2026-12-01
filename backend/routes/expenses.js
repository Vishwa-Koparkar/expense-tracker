const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const Expense = require("../models/Expense");
const { sendError } = require("../utils/errors");

// Every route here runs after requireAuth, so req.userId is always set.
// Every database query must be limited to that user.

const EDITABLE_FIELDS = ["title", "amount", "category", "date", "note"];

// Ignore anything else the client sends, such as "owner" or "_id"
function pickFields(body = {}) {
  return Object.fromEntries(
    EDITABLE_FIELDS.filter((field) => body[field] !== undefined).map((field) => [field, body[field]])
  );
}

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function parseDay(value, name, time) {
  const valid = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(`${value}T${time}Z`);
  // The round-trip check rejects impossible days such as 2026-02-31
  if (!valid || isNaN(date) || date.toISOString().slice(0, 10) !== value) {
    throw badRequest(`Invalid ${name}`);
  }
  return date;
}

// Shared by the list and the stats, so their totals always agree
function buildFilter(req) {
  const { category, startDate, endDate } = req.query;

  // Cast explicitly: aggregate() doesn't convert strings to ObjectIds
  const filter = { owner: new mongoose.Types.ObjectId(req.userId) };

  if (category && category !== "All") {
    if (typeof category !== "string") throw badRequest("Invalid category");
    filter.category = category;
  }
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = parseDay(startDate, "startDate", "00:00:00.000");
    if (endDate) filter.date.$lte = parseDay(endDate, "endDate", "23:59:59.999");
  }
  return filter;
}

function handleError(res, error) {
  if (error.status === 400) {
    return res.status(400).json({ success: false, message: error.message });
  }
  sendError(res, error);
}

function notFound(res) {
  return res.status(404).json({ success: false, message: "Expense not found" });
}

// GET all expenses (with optional filters)
router.get("/", async (req, res) => {
  try {
    const expenses = await Expense.find(buildFilter(req)).sort({ date: -1 });
    res.json({ success: true, count: expenses.length, data: expenses });
  } catch (error) {
    handleError(res, error);
  }
});

// GET summary stats (total, count, by category), with the same filters as the list
router.get("/stats/summary", async (req, res) => {
  try {
    const byCategory = await Expense.aggregate([
      { $match: buildFilter(req) },
      {
        $group: {
          _id: "$category",
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]);

    // Derived from one query, so the totals can't disagree with the breakdown
    const total = byCategory.reduce((sum, item) => sum + item.total, 0);
    const count = byCategory.reduce((sum, item) => sum + item.count, 0);

    res.json({ success: true, data: { total, count, byCategory } });
  } catch (error) {
    handleError(res, error);
  }
});

// GET single expense by ID
router.get("/:id", async (req, res) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, owner: req.userId });
    if (!expense) return notFound(res);
    res.json({ success: true, data: expense });
  } catch (error) {
    handleError(res, error);
  }
});

// POST create new expense
router.post("/", async (req, res) => {
  try {
    const expense = await Expense.create({ ...pickFields(req.body), owner: req.userId });
    res.status(201).json({ success: true, data: expense });
  } catch (error) {
    handleError(res, error);
  }
});

// PUT update expense
router.put("/:id", async (req, res) => {
  try {
    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      pickFields(req.body),
      { new: true, runValidators: true }
    );
    if (!expense) return notFound(res);
    res.json({ success: true, data: expense });
  } catch (error) {
    handleError(res, error);
  }
});

// DELETE expense
router.delete("/:id", async (req, res) => {
  try {
    const expense = await Expense.findOneAndDelete({ _id: req.params.id, owner: req.userId });
    if (!expense) return notFound(res);
    res.json({ success: true, message: "Expense deleted successfully" });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;

export const CATEGORIES = [
  "Food & Dining",
  "Transportation",
  "Housing",
  "Entertainment",
  "Healthcare",
  "Shopping",
  "Education",
  "Travel",
  "Utilities",
  "Other",
];

// Colors for charts — warm, editorial palette
export const CATEGORY_COLORS = {
  "Food & Dining":   "#c4855a",
  "Transportation":  "#6b8fa3",
  "Housing":         "#8a7968",
  "Entertainment":   "#b07d8c",
  "Healthcare":      "#6a9e7f",
  "Shopping":        "#c4a55a",
  "Education":       "#7a7eb0",
  "Travel":          "#5a9ea0",
  "Utilities":       "#a07060",
  "Other":           "#999087",
};

// Shows paise only when there are some: ₹250, ₹250.50
export const formatCurrency = (amount) => {
  const hasPaise = Math.round(amount * 100) % 100 !== 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: hasPaise ? 2 : 0,
  }).format(amount);
};

// Short labels for the chart axis: ₹500, ₹1.5k
export const formatAxisAmount = (amount) =>
  amount < 1000 ? `₹${amount}` : `₹${Number((amount / 1000).toFixed(1))}k`;

// Today in the user's own time zone, as YYYY-MM-DD
export const todayString = (now = new Date()) => {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

// Dates are stored as midnight UTC, so format in UTC to keep the same day
export const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};

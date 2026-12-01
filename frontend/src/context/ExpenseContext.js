import React, { createContext, useContext, useReducer, useCallback, useRef } from "react";
import api from "../utils/api";

// ─── Initial State ────────────────────────────────────────────────────────────
export const DEFAULT_FILTERS = { category: "All", startDate: "", endDate: "" };

const emptyStats = { total: 0, count: 0, byCategory: [] };

const initialState = {
  expenses: [],
  stats: emptyStats,
  loading: false,
  error: null,
  statsError: null,
  filters: DEFAULT_FILTERS,
};

// ─── Action Types ─────────────────────────────────────────────────────────────
const ACTIONS = {
  SET_LOADING: "SET_LOADING",
  SET_ERROR: "SET_ERROR",
  SET_EXPENSES: "SET_EXPENSES",
  SET_STATS: "SET_STATS",
  SET_STATS_ERROR: "SET_STATS_ERROR",
  SET_FILTERS: "SET_FILTERS",
};

// ─── Reducer ──────────────────────────────────────────────────────────────────
// On errors the old data is cleared, so it isn't shown as if it matched the filters
function expenseReducer(state, action) {
  switch (action.type) {
    case ACTIONS.SET_LOADING:
      return { ...state, loading: true, error: null };

    case ACTIONS.SET_ERROR:
      return { ...state, loading: false, error: action.payload, expenses: [] };

    case ACTIONS.SET_EXPENSES:
      return { ...state, loading: false, error: null, expenses: action.payload };

    case ACTIONS.SET_STATS:
      return { ...state, statsError: null, stats: action.payload };

    case ACTIONS.SET_STATS_ERROR:
      return { ...state, statsError: action.payload, stats: emptyStats };

    case ACTIONS.SET_FILTERS:
      return { ...state, filters: action.payload };

    default:
      return state;
  }
}

function toQuery({ category, startDate, endDate }) {
  const params = {};
  if (category && category !== "All") params.category = category;
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  return params;
}

const errorMessage = (err, fallback) => err.response?.data?.message || fallback;

// ─── Context ──────────────────────────────────────────────────────────────────
const ExpenseContext = createContext();

export function ExpenseProvider({ children }) {
  const [state, dispatch] = useReducer(expenseReducer, initialState);

  // Always the latest filters, even inside requests that are still running
  const filtersRef = useRef(DEFAULT_FILTERS);
  // Only the newest request of each kind may update the screen
  const latestList = useRef(0);
  const latestStats = useRef(0);

  // silent: reload without replacing the list with a spinner
  const fetchExpenses = useCallback(async ({ silent = false } = {}) => {
    const requestId = ++latestList.current;
    if (!silent) dispatch({ type: ACTIONS.SET_LOADING });
    try {
      const res = await api.get("/api/expenses", { params: toQuery(filtersRef.current) });
      if (requestId !== latestList.current) return;
      dispatch({ type: ACTIONS.SET_EXPENSES, payload: res.data.data });
    } catch (err) {
      if (requestId !== latestList.current) return;
      dispatch({ type: ACTIONS.SET_ERROR, payload: errorMessage(err, "Failed to fetch expenses") });
    }
  }, []);

  const fetchStats = useCallback(async () => {
    const requestId = ++latestStats.current;
    try {
      const res = await api.get("/api/expenses/stats/summary", { params: toQuery(filtersRef.current) });
      if (requestId !== latestStats.current) return;
      dispatch({ type: ACTIONS.SET_STATS, payload: res.data.data });
    } catch (err) {
      if (requestId !== latestStats.current) return;
      dispatch({ type: ACTIONS.SET_STATS_ERROR, payload: errorMessage(err, "Failed to fetch totals") });
    }
  }, []);

  const refresh = useCallback(
    (options) => Promise.all([fetchExpenses(options), fetchStats()]),
    [fetchExpenses, fetchStats]
  );

  const setFilters = useCallback((newFilters) => {
    filtersRef.current = newFilters;
    dispatch({ type: ACTIONS.SET_FILTERS, payload: newFilters });
    refresh();
  }, [refresh]);

  // After any change, reload from the server so filters, sort order and totals stay right
  const save = useCallback(async (request, fallback) => {
    try {
      await request();
    } catch (err) {
      return { success: false, message: errorMessage(err, fallback) };
    }
    await refresh({ silent: true });
    return { success: true };
  }, [refresh]);

  const addExpense = useCallback(
    (data) => save(() => api.post("/api/expenses", data), "Failed to add expense"),
    [save]
  );
  const updateExpense = useCallback(
    (id, data) => save(() => api.put(`/api/expenses/${id}`, data), "Failed to update expense"),
    [save]
  );
  const deleteExpense = useCallback(
    (id) => save(() => api.delete(`/api/expenses/${id}`), "Failed to delete expense"),
    [save]
  );

  return (
    <ExpenseContext.Provider
      value={{
        ...state,
        refresh,
        addExpense,
        updateExpense,
        deleteExpense,
        setFilters,
      }}
    >
      {children}
    </ExpenseContext.Provider>
  );
}

// Custom hook for easy access
export function useExpenses() {
  const context = useContext(ExpenseContext);
  if (!context) throw new Error("useExpenses must be used inside ExpenseProvider");
  return context;
}

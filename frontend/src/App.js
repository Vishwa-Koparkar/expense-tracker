import React, { useState, useEffect } from "react";
import { ExpenseProvider, useExpenses } from "./context/ExpenseContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AuthPage from "./pages/AuthPage";
import Navbar from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import ExpensesPage from "./pages/ExpensesPage";
import AddExpensePage from "./pages/AddExpensePage";
import ErrorBanner from "./components/ErrorBanner";

function AppContent() {
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [successMessage, setSuccessMessage] = useState("");
  const { refresh } = useExpenses();

  // Load data on mount
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Hide the success message after a few seconds
  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(""), 4000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const changeTab = (tab) => {
    setSuccessMessage("");
    setActiveTab(tab);
  };

  const handleAddSuccess = () => {
    setSuccessMessage("Expense added successfully!");
    setActiveTab("Expenses");
  };

  return (
    <div className="min-h-screen bg-cream-100">
      <Navbar activeTab={activeTab} setActiveTab={changeTab} />

      <main>
        {activeTab === "Dashboard" && <Dashboard />}
        {activeTab === "Expenses" && <ExpensesPage successMessage={successMessage} />}
        {activeTab === "Add Expense" && (
          <AddExpensePage onSuccess={handleAddSuccess} />
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-6 py-8 mt-8 border-t border-cream-200">
        <p className="text-xs font-sans text-ink-light text-center">
          Ledger — Personal Expense Tracker · Built with React, Node.js & MongoDB
        </p>
      </footer>
    </div>
  );
}

function AuthGate() {
  const { user, status, restoreSession, logout } = useAuth();

  if (status === "checking") {
    return <p className="text-center py-20 text-sm text-ink-light font-sans">Loading…</p>;
  }

  if (status === "unreachable") {
    return (
      <div className="max-w-sm mx-auto px-4 py-20 text-center">
        <ErrorBanner message="Could not reach the server." onRetry={restoreSession} />
        <button type="button" onClick={() => logout()} className="text-sm font-sans underline text-ink-light">
          Log out
        </button>
      </div>
    );
  }

  if (!user) return <AuthPage />;

  // The key gives each account a fresh store, so no data carries over between users
  return (
    <ExpenseProvider key={user.id}>
      <AppContent />
    </ExpenseProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}

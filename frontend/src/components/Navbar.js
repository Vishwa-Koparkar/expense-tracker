import React from "react";
import { useAuth } from "../context/AuthContext";

export default function Navbar({ activeTab, setActiveTab }) {
  const { user, logout } = useAuth();

  return (
    <nav className="bg-cream-50 border-b border-cream-300 sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <span className="text-2xl font-serif font-semibold text-ink-dark tracking-tight">
            Ledger
          </span>
          <span className="hidden sm:inline text-xs font-sans text-ink-light border border-cream-300 rounded px-2 py-0.5">
            Personal Finance
          </span>
        </div>

        {/* Tabs */}
        <div className="order-last w-full md:order-none md:w-auto flex gap-1 bg-cream-200 rounded-lg p-1">
          {["Dashboard", "Expenses", "Add Expense"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 md:flex-none whitespace-nowrap px-2 sm:px-4 py-1.5 rounded-md text-sm font-sans transition-all duration-150 ${
                activeTab === tab
                  ? "bg-cream-50 text-ink-dark shadow-sm font-medium"
                  : "text-ink-light hover:text-ink"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Account */}
        <div className="flex items-center gap-3 min-w-0">
          <span className="hidden lg:inline text-xs font-sans text-ink-light truncate max-w-[12rem]" title={user.email}>
            {user.email}
          </span>
          <button
            type="button"
            onClick={() => logout()}
            className="text-xs font-sans text-ink-light hover:text-ink border border-cream-300 rounded-lg px-3 py-1.5 transition-colors"
          >
            Log out
          </button>
        </div>
      </div>
    </nav>
  );
}

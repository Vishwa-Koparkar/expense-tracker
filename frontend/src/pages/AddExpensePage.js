import React from "react";
import ExpenseForm from "../components/ExpenseForm";

export default function AddExpensePage({ onSuccess }) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <h1 className="font-serif text-4xl text-ink-dark mb-1">Add Expense</h1>
        <p className="text-sm text-ink-light font-sans">
          Record a new entry to your personal ledger
        </p>
      </div>

      <ExpenseForm onSuccess={onSuccess} />
    </div>
  );
}

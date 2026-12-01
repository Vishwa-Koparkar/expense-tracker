import React from "react";

export default function ErrorBanner({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 bg-red-50 border border-red-200 text-red-600 rounded-xl px-5 py-3 text-sm font-sans mb-6">
      <span>{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="underline font-medium">
          Try again
        </button>
      )}
    </div>
  );
}

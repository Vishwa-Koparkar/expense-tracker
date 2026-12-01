import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import GoogleButton, { googleEnabled } from "../components/GoogleButton";

export default function AuthPage() {
  const { authenticate, signInWithGoogle, notice } = useAuth();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === "register";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return setError("Email and password are required");
    if (isRegister && password.length < 8) return setError("Password must be at least 8 characters");

    setError("");
    setSubmitting(true);
    const result = await authenticate(mode, email, password);
    // On success this page unmounts, so only update state on failure
    if (!result.success) {
      setError(result.message);
      setSubmitting(false);
    }
  };

  const handleGoogle = async (credential) => {
    setError("");
    setSubmitting(true);
    const result = await signInWithGoogle(credential);
    if (!result.success) {
      setError(result.message);
      setSubmitting(false);
    }
  };

  const switchMode = () => {
    setMode(isRegister ? "login" : "register");
    setError("");
  };

  const inputClass =
    "w-full border border-cream-300 rounded-lg px-3 py-2.5 text-sm font-sans text-ink bg-cream-50 focus:outline-none focus:ring-2 focus:ring-cream-200";
  const labelClass =
    "block text-xs font-sans font-medium text-ink-light uppercase tracking-widest mb-2";

  return (
    <div className="min-h-screen bg-cream-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <p className="text-center text-3xl font-serif font-semibold text-ink-dark mb-6">Ledger</p>

        <div className="bg-cream-50 rounded-2xl border border-cream-200 p-6 sm:p-8">
          <h1 className="font-serif text-2xl text-ink-dark mb-6">
            {isRegister ? "Create your account" : "Log in"}
          </h1>

          {notice && !error && (
            <p role="status" className="text-sm font-sans text-ink bg-cream-200 rounded-lg px-4 py-2 mb-4">
              {notice}
            </p>
          )}

          {googleEnabled && (
            <>
              <GoogleButton onCredential={handleGoogle} />
              <div className="flex items-center gap-3 my-5" aria-hidden="true">
                <div className="h-px flex-1 bg-cream-300" />
                <span className="text-xs font-sans text-ink-light">or use email</span>
                <div className="h-px flex-1 bg-cream-300" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-4">
              <label htmlFor="auth-email" className={labelClass}>Email</label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="mb-6">
              <label htmlFor="auth-password" className={labelClass}>Password</label>
              <input
                id="auth-password"
                type="password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
              {isRegister && (
                <p className="text-xs text-ink-light font-sans mt-1">At least 8 characters</p>
              )}
            </div>

            {error && (
              <p role="alert" className="text-red-500 text-sm mb-4 bg-red-50 border border-red-200 rounded-lg px-4 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-ink-dark text-cream-50 py-2.5 rounded-lg text-sm font-sans font-medium hover:bg-ink transition-colors disabled:opacity-50"
            >
              {submitting ? "Please wait…" : isRegister ? "Create account" : "Log in"}
            </button>
          </form>
        </div>

        <p className="text-center text-sm font-sans text-ink-light mt-5">
          {isRegister ? "Already have an account?" : "New to Ledger?"}{" "}
          <button type="button" onClick={switchMode} className="underline text-ink-dark">
            {isRegister ? "Log in" : "Create an account"}
          </button>
        </p>
      </div>
    </div>
  );
}

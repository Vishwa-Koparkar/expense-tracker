import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import api, { getToken, setToken, clearToken, setUnauthorizedHandler } from "../utils/api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // "checking" while a saved token is verified, then "ready" or "unreachable"
  const [status, setStatus] = useState(getToken() ? "checking" : "ready");
  const [notice, setNotice] = useState("");

  const logout = useCallback((message = "") => {
    clearToken();
    setUser(null);
    setNotice(message);
    setStatus("ready");
  }, []);

  const restoreSession = useCallback(async () => {
    if (!getToken()) return;
    setStatus("checking");
    try {
      const res = await api.get("/api/auth/me");
      setUser(res.data.data.user);
      setStatus("ready");
    } catch (err) {
      // A 401 is handled below. Anything else keeps the token, so a server
      // that is down or waking up doesn't log the user out.
      if (err.response?.status !== 401) setStatus("unreachable");
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    restoreSession();
  }, [logout, restoreSession]);

  // path is "login", "register" or "google"
  const startSession = useCallback(async (path, body) => {
    try {
      const res = await api.post(`/api/auth/${path}`, body);
      setToken(res.data.data.token);
      setUser(res.data.data.user);
      setNotice("");
      return { success: true };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || "Could not reach the server. Try again",
      };
    }
  }, []);

  const authenticate = useCallback(
    (mode, email, password) => startSession(mode, { email, password }),
    [startSession]
  );
  const signInWithGoogle = useCallback(
    (credential) => startSession("google", { credential }),
    [startSession]
  );

  return (
    <AuthContext.Provider value={{ user, status, notice, authenticate, signInWithGoogle, logout, restoreSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}

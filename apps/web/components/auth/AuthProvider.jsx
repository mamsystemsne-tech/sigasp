"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { ApiClient } from "../../lib/api-client.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [api] = useState(() => new ApiClient());
  const [user, setUser] = useState(null);
  const [mfaEnrollmentRequired, setMfaEnrollmentRequired] = useState(false);
  const [sessionNotice, setSessionNotice] = useState("");

  useEffect(() => {
    api.onSessionExpired = () => {
      setUser(null);
      setMfaEnrollmentRequired(false);
      setSessionNotice("La session a expiré. Connectez-vous à nouveau.");
    };

    return () => {
      api.onSessionExpired = null;
    };
  }, [api]);

  const signIn = async (credentials) => {
    const session = await api.login(credentials);
    setUser(session.user);
    setMfaEnrollmentRequired(session.mfaEnrollmentRequired);
    setSessionNotice("");
    return session;
  };

  const startMfaEnrollment = (password) => api.startMfaEnrollment(password);
  const enableMfa = (code) => api.enableMfa(code);

  const finishMfaEnrollment = () => {
    setMfaEnrollmentRequired(false);
    setSessionNotice("");
  };

  const signOut = async () => {
    let logoutError;
    try {
      await api.logout();
    } catch (error) {
      logoutError = error;
    } finally {
      api.clearSession();
      setUser(null);
      setMfaEnrollmentRequired(false);
    }

    return logoutError;
  };

  const value = useMemo(() => ({
    api,
    user,
    mfaEnrollmentRequired,
    sessionNotice,
    signIn,
    startMfaEnrollment,
    enableMfa,
    finishMfaEnrollment,
    signOut,
  }), [api, user, mfaEnrollmentRequired, sessionNotice]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé dans AuthProvider.");
  return context;
}

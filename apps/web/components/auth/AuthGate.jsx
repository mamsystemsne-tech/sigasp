"use client";

import { useAuth } from "./AuthProvider.jsx";
import { LoginForm } from "./LoginForm.jsx";
import { MfaEnrollmentPanel } from "./MfaEnrollmentPanel.jsx";

export function AuthGate({ children }) {
  const { user, mfaEnrollmentRequired } = useAuth();

  if (!user) return <LoginForm />;
  if (mfaEnrollmentRequired) return <MfaEnrollmentPanel />;
  return children;
}

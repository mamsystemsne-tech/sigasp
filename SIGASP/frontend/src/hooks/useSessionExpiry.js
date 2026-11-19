import { useEffect, useMemo, useState } from "react";
import { useAuthStore } from "../store/authStore";

function decodeJwtPayload(token) {
  try {
    const payload = String(token || "").split(".")[1];
    if (!payload) {
      return null;
    }

    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

function formatRemaining(ms) {
  if (ms <= 0) {
    return "expiree";
  }

  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return `${hours}h${String(rest).padStart(2, "0")}`;
  }

  return `${minutes}m${String(seconds).padStart(2, "0")}`;
}

export function useSessionExpiry() {
  const token = useAuthStore((state) => state.token);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  return useMemo(() => {
    const payload = decodeJwtPayload(token);
    const expiresAt = payload?.exp ? Number(payload.exp) * 1000 : null;
    const remainingMs = expiresAt ? expiresAt - now : null;

    return {
      expiresAt,
      isExpired: remainingMs !== null && remainingMs <= 0,
      isExpiringSoon: remainingMs !== null && remainingMs > 0 && remainingMs <= 5 * 60 * 1000,
      label: remainingMs === null ? "session active" : formatRemaining(remainingMs)
    };
  }, [now, token]);
}

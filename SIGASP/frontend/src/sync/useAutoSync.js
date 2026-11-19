import { useEffect } from "react";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { OFFLINE_SYNC_ENABLED } from "../services/featureFlags";
import { syncPendingChanges } from "../services/syncService";
import { useAuthStore } from "../store/authStore";

export function useAutoSync(intervalMs = 15000) {
  const token = useAuthStore((state) => state.token);
  const isOnline = useOnlineStatus();

  useEffect(() => {
    if (!token || !isOnline || !OFFLINE_SYNC_ENABLED) {
      return undefined;
    }

    syncPendingChanges().catch(() => undefined);
    const timer = setInterval(() => {
      syncPendingChanges().catch(() => undefined);
    }, intervalMs);

    return () => clearInterval(timer);
  }, [intervalMs, isOnline, token]);

  return { isOnline, syncEnabled: OFFLINE_SYNC_ENABLED };
}

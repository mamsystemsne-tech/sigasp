import { useNotificationStore } from "../store/notificationStore";

export function useToast() {
  const addNotification = useNotificationStore((s) => s.addNotification);

  function showToast(message, type = "success", options = {}) {
    addNotification({
      id: crypto.randomUUID(),
      message,
      type,
      durationMs: options.durationMs || 4000,
      title: options.title || null
    });
  }

  return { showToast };
}
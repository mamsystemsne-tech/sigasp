import { useEffect } from "react";
import { dismissNotification, useNotificationStore } from "../store/notificationStore";

function getToastPalette(type) {
  if (type === "error") {
    return "border-red-200 bg-red-50 text-red-700";
  }

  if (type === "queued") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  if (type === "info") {
    return "border-sky-200 bg-sky-50 text-sky-700";
  }

  return "border-emerald-200 bg-emerald-50 text-emerald-700";
}

function ToastItem({ notification }) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      dismissNotification(notification.id);
    }, notification.durationMs);

    return () => window.clearTimeout(timer);
  }, [notification.durationMs, notification.id]);

  return (
    <div
      className={`pointer-events-auto w-full rounded-3xl border px-4 py-4 shadow-xl backdrop-blur ${getToastPalette(
        notification.type
      )}`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <div className="mt-1 h-2.5 w-2.5 rounded-full bg-current opacity-70" />
        <div className="min-w-0 flex-1">
          {notification.title ? <p className="text-sm font-semibold">{notification.title}</p> : null}
          <p className="text-sm leading-6">{notification.message}</p>
        </div>
        <button
          type="button"
          className="rounded-full px-2 py-1 text-xs font-semibold opacity-70 transition hover:opacity-100"
          onClick={() => dismissNotification(notification.id)}
        >
          Fermer
        </button>
      </div>
    </div>
  );
}

export function ToastViewport() {
  const notifications = useNotificationStore((state) => state.notifications);

  if (!notifications.length) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[min(26rem,calc(100vw-2rem))] flex-col gap-3">
      {notifications.map((notification) => (
        <ToastItem key={notification.id} notification={notification} />
      ))}
    </div>
  );
}

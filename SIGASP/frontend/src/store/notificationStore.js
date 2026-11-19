import { create } from "zustand";

let notificationSequence = 0;

export const useNotificationStore = create((set) => ({
  notifications: [],
  notify: ({ type = "success", title, message, durationMs }) => {
    const id = `notification-${Date.now()}-${notificationSequence += 1}`;

    set((state) => ({
      notifications: [
        ...state.notifications,
        {
          id,
          type,
          title,
          message,
          durationMs: durationMs ?? (type === "error" ? 6000 : 4000)
        }
      ]
    }));

    return id;
  },
  dismiss: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((notification) => notification.id !== id)
    }))
}));

export function pushNotification(notification) {
  return useNotificationStore.getState().notify(notification);
}

export function dismissNotification(id) {
  return useNotificationStore.getState().dismiss(id);
}

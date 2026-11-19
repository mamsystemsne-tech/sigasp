import axios from "axios";
import { pushNotification } from "../store/notificationStore";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api",
  timeout: 10000,
  withCredentials: true
});

let sessionExpiryHandled = false;
let refreshPromise = null;

function decodeJwtPayload(token) {
  try {
    const base64UrlPayload = String(token || "").split(".")[1];
    if (!base64UrlPayload) {
      return null;
    }

    const base64Payload = base64UrlPayload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64Payload.padEnd(Math.ceil(base64Payload.length / 4) * 4, "=");
    const json = atob(padded);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function isTokenExpired(token) {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) {
    return false;
  }

  return Date.now() >= Number(payload.exp) * 1000;
}

function handleSessionExpired(getState) {
  const authStore = getState();
  authStore.clearSession?.();

  if (!sessionExpiryHandled) {
    sessionExpiryHandled = true;

    pushNotification({
      type: "error",
      title: "Session expiree",
      message: "Reconnecte-toi pour continuer."
    });

    setTimeout(() => {
      sessionExpiryHandled = false;
    }, 2000);
  }

  if (typeof window !== "undefined" && window.location.pathname !== "/login") {
    window.location.assign("/login");
  }
}

async function refreshSession(getState) {
  if (!refreshPromise) {
    refreshPromise = api
      .post("/auth/refresh", {}, { skipAuthRefresh: true })
      .then(({ data }) => {
        getState().setSession?.({ token: data.token, user: data.user });
        return data.token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export function bindApiAuthStore(getState) {
  api.interceptors.request.use(async (config) => {
    const token = getState().token;

    if (token) {
      if (typeof window !== "undefined" && isTokenExpired(token) && !config.skipAuthRefresh) {
        try {
          const nextToken = await refreshSession(getState);
          config.headers.Authorization = `Bearer ${nextToken}`;
          return config;
        } catch {
          handleSessionExpired(getState);
          return Promise.reject(new axios.CanceledError("Session token expired locally."));
        }
      }

      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  });

  api.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error?.config;

      if (
        error?.response?.status === 401 &&
        originalRequest &&
        !originalRequest._retry &&
        !originalRequest.skipAuthRefresh
      ) {
        originalRequest._retry = true;

        try {
          const nextToken = await refreshSession(getState);
          originalRequest.headers.Authorization = `Bearer ${nextToken}`;
          return api(originalRequest);
        } catch {
          handleSessionExpired(getState);
        }
      } else if (error?.response?.status === 401) {
        handleSessionExpired(getState);
      }

      return Promise.reject(error);
    }
  );
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";
const TOKEN_KEY = "template.session-token";

export const session = {
  get: () => typeof window === "undefined" ? null : window.localStorage.getItem(TOKEN_KEY),
  set: token => window.localStorage.setItem(TOKEN_KEY, token),
  clear: () => window.localStorage.removeItem(TOKEN_KEY)
};

export async function api(path, options = {}) {
  const token = session.get();
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers }
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.message || "The API request failed.");
  return payload;
}

export const apiClient = {
  login: body => api("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  logout: () => api("/auth/logout", { method: "POST" }),
  signup: body => api("/auth/signup", { method: "POST", body: JSON.stringify(body) }),
  me: () => api("/users/me"),
  updateProfile: body => api("/users/me", { method: "PATCH", body: JSON.stringify(body) }),
  dashboard: () => api("/dashboard/summary"),
  dashboardV2: () => api("/dashboard/v2"),
  dashboardV3: () => api("/dashboard/v3"),
  dashboardV4: () => api("/dashboard/v4"),
  invoices: () => api("/invoices"),
  invoice: id => api(`/invoices/${id}`),
  messages: () => api("/messages"),
  message: id => api(`/messages/${id}`),
  sendMessage: body => api("/messages", { method: "POST", body: JSON.stringify(body) }),
  readMessage: id => api(`/messages/${id}/read`, { method: "PATCH" }),
  events: (from, to) => api(`/calendar/events?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`),
  createEvent: body => api("/calendar/events", { method: "POST", body: JSON.stringify(body) }),
  contacts: () => api("/contacts"),
  chat: peerId => api(`/chat/conversations/${peerId}/messages`),
  sendChat: (peerId, body) => api(`/chat/conversations/${peerId}/messages`, { method: "POST", body: JSON.stringify(body) })
};

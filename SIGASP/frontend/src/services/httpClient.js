import { api } from "./api";

function normalizeError(err) {
  if (err?.response) {
    const { status, data } = err.response;
    const message = (data && data.message) || err.message || 'Erreur serveur';
    const e = new Error(message);
    e.status = status;
    e.payload = data;
    throw e;
  }

  throw err;
}

export const http = {
  async get(url, config) {
    try {
      const res = await http.raw.get(url, config);
      return res.data;
    } catch (err) {
      normalizeError(err);
    }
  },

  async post(url, payload, config) {
    try {
      const res = await http.raw.post(url, payload, config);
      return res.data;
    } catch (err) {
      normalizeError(err);
    }
  },

  async patch(url, payload, config) {
    try {
      const res = await http.raw.patch(url, payload, config);
      return res.data;
    } catch (err) {
      normalizeError(err);
    }
  },

  async put(url, payload, config) {
    try {
      const res = await http.raw.put(url, payload, config);
      return res.data;
    } catch (err) {
      normalizeError(err);
    }
  },

  async delete(url, config) {
    try {
      const res = await http.raw.delete(url, config);
      return res.data;
    } catch (err) {
      normalizeError(err);
    }
  },

  raw: {
    get: (url, config) => api.get(url, config),
    post: (url, payload, config) => api.post(url, payload, config),
    patch: (url, payload, config) => api.patch(url, payload, config),
    put: (url, payload, config) => api.put(url, payload, config),
    delete: (url, config) => api.delete(url, config)
  }
};

export default http;

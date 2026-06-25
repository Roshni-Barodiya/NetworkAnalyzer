/**
 * API utility — wraps fetch calls to the backend
 */

const BASE = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `HTTP ${res.status}`);
  }

  return res.json();
}

export const api = {
  getTraffic: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/api/traffic${q ? `?${q}` : ''}`);
  },
  getAlerts: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/api/alerts${q ? `?${q}` : ''}`);
  },
  getStats: () => apiFetch('/api/stats'),
  resolveAlert: (id) => apiFetch(`/api/alerts/${id}/resolve`, { method: 'PATCH' }),
  login: (credentials) =>
    apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  exportCsv: () => {
    window.open(`${BASE}/api/traffic/export`, '_blank');
  },
};

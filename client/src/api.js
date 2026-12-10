const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export function fetchCoolers() {
  return request('/coolers');
}

export function fetchCoolerHistory(coolerId, hours = 24) {
  return request(`/coolers/${encodeURIComponent(coolerId)}/history?hours=${hours}`);
}

export function fetchAlerts() {
  return request('/alerts');
}

export function postReading({ coolerId, tdsPpm, turbidityNtu }) {
  return request('/readings', {
    method: 'POST',
    body: JSON.stringify({ coolerId, tdsPpm, turbidityNtu }),
  });
}

export function resolveAlert(alertId, note) {
  return request(`/alerts/${encodeURIComponent(alertId)}/resolve`, {
    method: 'POST',
    body: JSON.stringify({ note }),
  });
}

export function resetDemoData() {
  return request('/demo/reset', { method: 'POST' });
}

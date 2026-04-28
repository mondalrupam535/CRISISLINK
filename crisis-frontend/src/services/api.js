// src/services/api.js
// All HTTP + WebSocket communication with the CrisisLink backend.
// Change API_BASE if you deploy the backend to a different URL.

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:4000/api';
const WS_BASE  = process.env.REACT_APP_WS_URL  || 'ws://localhost:4000';

// ── Generic fetch wrapper ─────────────────────────────────────────────────────
async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'API error');
  return json.data;
}

// ── Incidents ─────────────────────────────────────────────────────────────────
export const incidentsApi = {
  getAll:   ()           => apiFetch('/incidents'),
  getOne:   (id)         => apiFetch(`/incidents/${id}`),
  create:   (body)       => apiFetch('/incidents', { method: 'POST', body: JSON.stringify(body) }),
  update:   (id, body)   => apiFetch(`/incidents/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  escalate: (id, body)   => apiFetch(`/incidents/${id}/escalate`, { method: 'POST', body: JSON.stringify(body) }),
  stats:    ()           => apiFetch('/incidents/stats/summary'),
};

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authApi = {
  staffLogin: (name)     => apiFetch('/auth/staff',  { method: 'POST', body: JSON.stringify({ name }) }),
  adminLogin: (password) => apiFetch('/auth/admin',  { method: 'POST', body: JSON.stringify({ password }) }),
};

// ── WebSocket ─────────────────────────────────────────────────────────────────
/**
 * Connect to the WebSocket server and register event callbacks.
 *
 * Usage:
 *   const ws = connectWebSocket({
 *     onIncidentCreated: (incident) => { ... },
 *     onIncidentUpdated: (incident) => { ... },
 *   });
 *   // later:
 *   ws.disconnect();
 */
export function connectWebSocket(callbacks = {}) {
  let ws;
  let reconnectTimer;
  let active = true;

  function connect() {
    ws = new WebSocket(WS_BASE);

    ws.onopen = () => {
      console.log('🔌 WS connected');
      callbacks.onConnect?.();
    };

    ws.onmessage = (event) => {
      try {
        const { type, payload } = JSON.parse(event.data);
        switch (type) {
          case 'incident:created':  callbacks.onIncidentCreated?.(payload);  break;
          case 'incident:updated':  callbacks.onIncidentUpdated?.(payload);  break;
          case 'incident:escalated':callbacks.onIncidentEscalated?.(payload);break;
          default: break;
        }
      } catch { /* ignore malformed messages */ }
    };

    ws.onclose = () => {
      console.log('🔌 WS disconnected');
      callbacks.onDisconnect?.();
      if (active) {
        reconnectTimer = setTimeout(connect, 3000); // auto-reconnect after 3s
      }
    };

    ws.onerror = () => {
      ws.close();
    };
  }

  connect();

  return {
    disconnect() {
      active = false;
      clearTimeout(reconnectTimer);
      ws?.close();
    },
  };
}

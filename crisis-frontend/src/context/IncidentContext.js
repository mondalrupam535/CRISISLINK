// src/context/IncidentContext.js
// Global incident state — now backed by the real REST API + WebSocket.

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { incidentsApi, connectWebSocket } from '../services/api';

const IncidentContext = createContext();

export function IncidentProvider({ children }) {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [wsConnected, setWsConnected] = useState(false);

  const fetchIncidents = useCallback(async () => {
    try {
      setLoading(true);
      const data = await incidentsApi.getAll();
      setIncidents(data);
      setError(null);
    } catch (err) {
      console.error('Failed to load incidents:', err);
      setError('Could not connect to backend. Is the server running?');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchIncidents(); }, [fetchIncidents]);

  useEffect(() => {
    const ws = connectWebSocket({
      onConnect: () => setWsConnected(true),
      onDisconnect: () => setWsConnected(false),
      onIncidentCreated: (incident) => {
        setIncidents(prev => {
          const exists = prev.some(i => i.id === incident.id);
          return exists ? prev : [incident, ...prev];
        });
      },
      onIncidentUpdated: (incident) => {
        setIncidents(prev => prev.map(i => i.id === incident.id ? incident : i));
      },
      onIncidentEscalated: (incident) => {
        setIncidents(prev => prev.map(i => i.id === incident.id ? incident : i));
      },
    });
    return () => ws.disconnect();
  }, []);

  const addIncident = useCallback(async (incidentData) => {
    const newInc = await incidentsApi.create(incidentData);
    setIncidents(prev => {
      const exists = prev.some(i => i.id === newInc.id);
      return exists ? prev : [newInc, ...prev];
    });
    return newInc;
  }, []);

  const updateIncident = useCallback(async (id, changes) => {
    const updated = await incidentsApi.update(id, changes);
    setIncidents(prev => prev.map(i => i.id === id ? updated : i));
    return updated;
  }, []);

  const escalateIncident = useCallback(async (id, escalatedBy) => {
    const updated = await incidentsApi.escalate(id, { escalatedBy });
    setIncidents(prev => prev.map(i => i.id === id ? updated : i));
    return updated;
  }, []);

  return (
    <IncidentContext.Provider value={{
      incidents, loading, error, wsConnected,
      addIncident, updateIncident, escalateIncident,
      refreshIncidents: fetchIncidents,
    }}>
      {children}
    </IncidentContext.Provider>
  );
}

export function useIncidents() {
  return useContext(IncidentContext);
}

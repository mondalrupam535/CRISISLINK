import React, { useState } from 'react';
import { useIncidents } from '../context/IncidentContext';

const STATUS_COLORS = {
  Active: 'var(--accent)',
  Responding: 'var(--yellow)',
  Resolved: 'var(--green)',
};

function timeAgo(iso) {
  const diff = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

export default function Admin() {
  const { incidents, updateIncident } = useIncidents();
  const [loggedIn, setLoggedIn] = useState(false);
  const [password, setPassword] = useState('');
  const [escalated, setEscalated] = useState({});
  const [activeTab, setActiveTab] = useState('overview');

  const active = incidents.filter(i => i.status === 'Active');
  const responding = incidents.filter(i => i.status === 'Responding');
  const resolved = incidents.filter(i => i.status === 'Resolved');

  if (!loggedIn) {
    return (
      <div style={styles.loginPage}>
        <div style={styles.loginCard} className="fade-up">
          <div style={styles.loginIcon}>🎛️</div>
          <h2 style={styles.loginTitle}>Admin Access</h2>
          <p style={styles.loginSub}>Enter admin password to continue</p>
          <input
            type="password"
            style={styles.input}
            placeholder="Password (type anything for demo)"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && password.trim() && setLoggedIn(true)}
          />
          <button
            style={{ ...styles.loginBtn, opacity: password.trim() ? 1 : 0.5 }}
            disabled={!password.trim()}
            onClick={() => setLoggedIn(true)}
          >
            Access Admin Center →
          </button>
          <p style={styles.hint}>Demo: type anything as password</p>
        </div>
      </div>
    );
  }

  const handleEscalate = (id) => {
    setEscalated(prev => ({ ...prev, [id]: true }));
    updateIncident(id, { status: 'Responding' });
  };

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.topBar}>
        <div>
          <h1 style={styles.h1}>Admin Command Center</h1>
          <p style={styles.sub}>Full oversight & escalation control</p>
        </div>
        <div style={styles.liveBadge}>
          <span style={styles.liveDot} /> LIVE
        </div>
      </div>

      {/* KPI cards */}
      <div style={styles.kpiRow}>
        {[
          { label: 'Active', value: active.length, color: 'var(--accent)', icon: '🔴', desc: 'Need immediate attention' },
          { label: 'Responding', value: responding.length, color: 'var(--yellow)', icon: '🟡', desc: 'Staff on the way' },
          { label: 'Resolved', value: resolved.length, color: 'var(--green)', icon: '🟢', desc: 'Successfully handled' },
          { label: 'Total Today', value: incidents.length, color: 'var(--blue)', icon: '📋', desc: 'All incidents logged' },
        ].map(k => (
          <div key={k.label} style={{ ...styles.kpiCard, borderColor: k.color + '33' }}>
            <span style={styles.kpiIcon}>{k.icon}</span>
            <div style={{ ...styles.kpiValue, color: k.color }}>{k.value}</div>
            <div style={styles.kpiLabel}>{k.label}</div>
            <div style={styles.kpiDesc}>{k.desc}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={styles.tabs}>
        {['overview', 'incidents', 'reports'].map(t => (
          <button
            key={t}
            style={{ ...styles.tab, ...(activeTab === t ? styles.tabActive : {}) }}
            onClick={() => setActiveTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {activeTab === 'overview' && (
        <div style={styles.overviewGrid}>
          {/* Active incidents needing escalation */}
          <div style={styles.panel}>
            <h3 style={styles.panelTitle}>🚨 Active Incidents</h3>
            {active.length === 0 && <p style={styles.empty}>No active incidents. All clear.</p>}
            {active.map(inc => (
              <div key={inc.id} style={styles.incRow}>
                <div>
                  <div style={styles.incMeta}>
                    <span style={styles.incId}>{inc.id}</span>
                    <span style={styles.incRoom}>Room {inc.room}</span>
                    <span style={{ ...styles.sev, color: inc.severity === 'Critical' ? 'var(--accent)' : 'var(--yellow)' }}>
                      {inc.severity}
                    </span>
                  </div>
                  <p style={styles.incType}>{inc.type} Emergency</p>
                  <p style={styles.incDesc}>{inc.aiSummary}</p>
                </div>
                <div style={styles.incActions}>
                  {!escalated[inc.id] ? (
                    <button style={styles.escalateBtn} onClick={() => handleEscalate(inc.id)}>
                      📞 Escalate to 911
                    </button>
                  ) : (
                    <div style={styles.escalated}>✅ Escalated</div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Responding */}
          <div style={styles.panel}>
            <h3 style={styles.panelTitle}>🟡 Staff Responding</h3>
            {responding.length === 0 && <p style={styles.empty}>No active responses.</p>}
            {responding.map(inc => (
              <div key={inc.id} style={styles.incRowSmall}>
                <div>
                  <div style={styles.incMeta}>
                    <span style={styles.incId}>{inc.id}</span>
                    <span style={styles.incRoom}>Room {inc.room}</span>
                  </div>
                  <p style={styles.incType}>{inc.type}</p>
                  {inc.assignedTo && <p style={styles.assigned}>👤 {inc.assignedTo}</p>}
                </div>
                <button style={styles.resolveBtn} onClick={() => updateIncident(inc.id, { status: 'Resolved' })}>
                  Resolve
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All incidents tab */}
      {activeTab === 'incidents' && (
        <div style={styles.incidentTable}>
          <div style={styles.tableHeader}>
            <span>ID</span>
            <span>Room</span>
            <span>Type</span>
            <span>Severity</span>
            <span>Status</span>
            <span>Time</span>
            <span>Action</span>
          </div>
          {incidents.map(inc => (
            <div key={inc.id} style={styles.tableRow}>
              <span style={styles.tableMono}>{inc.id}</span>
              <span>{inc.room}</span>
              <span>{inc.type}</span>
              <span style={{ color: inc.severity === 'Critical' ? 'var(--accent)' : inc.severity === 'High' ? '#ff6b35' : 'var(--yellow)' }}>
                {inc.severity}
              </span>
              <span style={{ color: STATUS_COLORS[inc.status] }}>{inc.status}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{timeAgo(inc.time)}</span>
              <span>
                {inc.status === 'Active' && (
                  <button style={styles.tinyBtn} onClick={() => updateIncident(inc.id, { status: 'Responding' })}>
                    Dispatch
                  </button>
                )}
                {inc.status === 'Responding' && (
                  <button style={{ ...styles.tinyBtn, background: 'rgba(0,232,122,0.15)', color: 'var(--green)' }}
                    onClick={() => updateIncident(inc.id, { status: 'Resolved' })}>
                    Resolve
                  </button>
                )}
                {inc.status === 'Resolved' && <span style={{ color: 'var(--green)', fontSize: '0.8rem' }}>✓ Done</span>}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Reports tab */}
      {activeTab === 'reports' && (
        <div style={styles.reports}>
          <div style={styles.reportCard}>
            <h3 style={styles.reportTitle}>📊 Incident Summary Report</h3>
            <div style={styles.reportGrid}>
              {[
                { label: 'Medical Emergencies', value: incidents.filter(i => i.type === 'Medical').length },
                { label: 'Fire / Smoke', value: incidents.filter(i => i.type === 'Fire').length },
                { label: 'Security Threats', value: incidents.filter(i => i.type === 'Security').length },
                { label: 'Other Emergencies', value: incidents.filter(i => i.type === 'Other').length },
                { label: 'Critical Severity', value: incidents.filter(i => i.severity === 'Critical').length },
                { label: 'Resolution Rate', value: `${Math.round((resolved.length / incidents.length) * 100)}%` },
              ].map(r => (
                <div key={r.label} style={styles.reportStat}>
                  <div style={styles.reportValue}>{r.value}</div>
                  <div style={styles.reportLabel}>{r.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={styles.reportCard}>
            <h3 style={styles.reportTitle}>📋 Full Incident Log</h3>
            {incidents.map(inc => (
              <div key={inc.id} style={styles.logRow}>
                <div style={styles.logLeft}>
                  <span style={styles.logId}>{inc.id}</span>
                  <span style={styles.logRoom}>Room {inc.room}</span>
                  <span style={{ color: STATUS_COLORS[inc.status], fontSize: '0.78rem' }}>{inc.status}</span>
                </div>
                <div style={styles.logRight}>
                  <p style={styles.logDesc}>{inc.description}</p>
                  <p style={styles.logTime}>{new Date(inc.time).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  loginPage: {
    minHeight: '100vh', paddingTop: '64px',
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
  },
  loginCard: {
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', padding: '48px 40px',
    width: '100%', maxWidth: 420, textAlign: 'center',
  },
  loginIcon: { fontSize: '3rem', marginBottom: 16 },
  loginTitle: { fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.8rem', marginBottom: 8 },
  loginSub: { color: 'var(--text-muted)', marginBottom: 28, fontSize: '0.9rem' },
  input: {
    width: '100%', background: 'var(--bg3)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', padding: '13px 14px',
    color: 'var(--text)', fontSize: '1rem', outline: 'none',
    fontFamily: 'var(--font-body)', marginBottom: 16,
  },
  loginBtn: {
    width: '100%', background: 'var(--blue)', border: 'none',
    borderRadius: 'var(--radius)', padding: 14,
    color: '#fff', fontFamily: 'var(--font-display)', fontWeight: 700,
    fontSize: '1rem', cursor: 'pointer',
  },
  hint: { marginTop: 12, color: 'var(--text-muted)', fontSize: '0.78rem' },
  page: { minHeight: '100vh', paddingTop: '64px', padding: '80px 24px 40px', maxWidth: 1200, margin: '0 auto' },
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 16 },
  h1: { fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2rem', marginBottom: 4 },
  sub: { color: 'var(--text-muted)', fontSize: '0.9rem' },
  liveBadge: {
    display: 'flex', alignItems: 'center', gap: 8,
    background: 'rgba(255,59,59,0.12)', border: '1px solid rgba(255,59,59,0.3)',
    borderRadius: 999, padding: '8px 16px',
    color: 'var(--accent)', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.8rem',
    letterSpacing: '0.12em',
  },
  liveDot: {
    width: 8, height: 8, borderRadius: '50%',
    background: 'var(--accent)', animation: 'blink 1s infinite',
  },
  kpiRow: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 28 },
  kpiCard: {
    background: 'var(--bg2)', border: '1px solid',
    borderRadius: 'var(--radius-lg)', padding: '24px 20px',
  },
  kpiIcon: { fontSize: '1.4rem', display: 'block', marginBottom: 10 },
  kpiValue: { fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2.4rem', lineHeight: 1, marginBottom: 4 },
  kpiLabel: { fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.9rem', marginBottom: 4 },
  kpiDesc: { fontSize: '0.78rem', color: 'var(--text-muted)' },
  tabs: { display: 'flex', gap: 8, marginBottom: 24 },
  tab: {
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: 999, padding: '8px 20px',
    color: 'var(--text-muted)', cursor: 'pointer',
    fontFamily: 'var(--font-body)', fontSize: '0.88rem', transition: 'all 0.2s',
  },
  tabActive: { background: 'var(--bg3)', color: 'var(--text)', borderColor: 'rgba(255,255,255,0.2)' },
  overviewGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 20 },
  panel: {
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', padding: '24px',
  },
  panelTitle: {
    fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem',
    marginBottom: 20, paddingBottom: 12, borderBottom: '1px solid var(--border)',
  },
  empty: { color: 'var(--text-muted)', fontSize: '0.88rem', padding: '8px 0' },
  incRow: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
    padding: '16px 0', borderBottom: '1px solid var(--border)', gap: 16,
  },
  incRowSmall: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '12px 0', borderBottom: '1px solid var(--border)', gap: 12,
  },
  incMeta: { display: 'flex', gap: 10, alignItems: 'center', marginBottom: 4 },
  incId: { fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem' },
  incRoom: { color: 'var(--text-muted)', fontSize: '0.8rem' },
  sev: { fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em' },
  incType: { fontSize: '0.9rem', fontWeight: 600, marginBottom: 4 },
  incDesc: { fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 },
  assigned: { fontSize: '0.78rem', color: 'var(--blue)', marginTop: 4 },
  incActions: { flexShrink: 0 },
  escalateBtn: {
    background: 'rgba(255,59,59,0.15)', border: '1px solid rgba(255,59,59,0.4)',
    borderRadius: 'var(--radius)', padding: '8px 14px',
    color: 'var(--accent)', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600,
    whiteSpace: 'nowrap',
  },
  escalated: {
    background: 'rgba(0,232,122,0.1)', border: '1px solid rgba(0,232,122,0.3)',
    borderRadius: 'var(--radius)', padding: '8px 14px',
    color: 'var(--green)', fontSize: '0.82rem', fontWeight: 600,
  },
  resolveBtn: {
    background: 'rgba(0,232,122,0.12)', border: '1px solid rgba(0,232,122,0.3)',
    borderRadius: 8, padding: '6px 12px',
    color: 'var(--green)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600,
  },
  incidentTable: {
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', overflow: 'hidden',
  },
  tableHeader: {
    display: 'grid', gridTemplateColumns: '80px 70px 100px 90px 100px 90px 1fr',
    padding: '12px 20px', background: 'var(--bg3)',
    fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)',
    textTransform: 'uppercase', letterSpacing: '0.08em', gap: 8,
  },
  tableRow: {
    display: 'grid', gridTemplateColumns: '80px 70px 100px 90px 100px 90px 1fr',
    padding: '14px 20px', borderTop: '1px solid var(--border)',
    fontSize: '0.85rem', alignItems: 'center', gap: 8,
  },
  tableMono: { fontFamily: 'monospace', fontSize: '0.82rem' },
  tinyBtn: {
    background: 'rgba(255,214,0,0.1)', border: '1px solid rgba(255,214,0,0.3)',
    borderRadius: 6, padding: '4px 10px',
    color: 'var(--yellow)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600,
  },
  reports: { display: 'flex', flexDirection: 'column', gap: 20 },
  reportCard: {
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', padding: '28px',
  },
  reportTitle: {
    fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem',
    marginBottom: 24, paddingBottom: 12, borderBottom: '1px solid var(--border)',
  },
  reportGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16 },
  reportStat: {
    background: 'var(--bg3)', borderRadius: 'var(--radius)', padding: '20px',
    textAlign: 'center',
  },
  reportValue: { fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2rem', color: 'var(--blue)', marginBottom: 6 },
  reportLabel: { fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.4 },
  logRow: {
    display: 'flex', gap: 16, padding: '14px 0',
    borderBottom: '1px solid var(--border)', flexWrap: 'wrap',
  },
  logLeft: { display: 'flex', gap: 10, alignItems: 'center', minWidth: 180 },
  logId: { fontFamily: 'monospace', fontSize: '0.82rem', fontWeight: 700 },
  logRoom: { fontSize: '0.8rem', color: 'var(--text-muted)' },
  logRight: { flex: 1 },
  logDesc: { fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: 4 },
  logTime: { fontSize: '0.75rem', color: 'var(--text-muted)' },
};

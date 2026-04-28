import React, { useState } from 'react';
import { useIncidents } from '../context/IncidentContext';
import { QRCodeSVG } from 'qrcode.react';

const STATUS_COLORS = {
  Active: 'var(--accent)',
  Responding: 'var(--yellow)',
  Resolved: 'var(--green)',
};

const SEVERITY_COLORS = {
  Critical: 'var(--accent)',
  High: '#ff6b35',
  Moderate: 'var(--yellow)',
  Low: 'var(--green)',
};

function timeAgo(iso) {
  const diff = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

export default function Staff() {
  const { incidents, updateIncident } = useIncidents();
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState(null);
  const [staffName, setStaffName] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);
  const [qrRoom, setQrRoom] = useState('');

  const filtered = filter === 'All' ? incidents : incidents.filter(i => i.status === filter);

  if (!loggedIn) {
    return (
      <div style={styles.loginPage}>
        <div style={styles.loginCard} className="fade-up">
          <div style={styles.loginIcon}>👤</div>
          <h2 style={styles.loginTitle}>Staff Login</h2>
          <p style={styles.loginSub}>Enter your name to access the dashboard</p>
          <input
            style={styles.input}
            placeholder="Your name (e.g. John - Security)"
            value={staffName}
            onChange={e => setStaffName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && staffName.trim() && setLoggedIn(true)}
          />
          <button
            style={{ ...styles.loginBtn, opacity: staffName.trim() ? 1 : 0.5 }}
            disabled={!staffName.trim()}
            onClick={() => setLoggedIn(true)}
          >
            Enter Dashboard →
          </button>
        </div>
      </div>
    );
  }

  const activeInc = selected ? incidents.find(i => i.id === selected) : null;

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.h1}>Staff Dashboard</h1>
          <p style={styles.sub}>Welcome, <strong>{staffName}</strong></p>
        </div>
        <div style={styles.headerStats}>
          {['Active', 'Responding', 'Resolved'].map(s => (
            <div key={s} style={{ ...styles.miniStat, borderColor: STATUS_COLORS[s] + '44' }}>
              <span style={{ color: STATUS_COLORS[s], fontWeight: 700, fontSize: '1.4rem' }}>
                {incidents.filter(i => i.status === s).length}
              </span>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{s}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Filter tabs */}
      <div style={styles.tabs}>
        {['All', 'Active', 'Responding', 'Resolved', 'QR Generator'].map(f => (
          <button
            key={f}
            style={{ ...styles.tab, ...(filter === f ? styles.tabActive : {}) }}
            onClick={() => setFilter(f)}
          >
            {f}
            {f !== 'QR Generator' && (
              <span style={styles.tabCount}>
                {f === 'All' ? incidents.length : incidents.filter(i => i.status === f).length}
              </span>
            )}
          </button>
        ))}
      </div>

      <div style={styles.layout}>
        {filter === 'QR Generator' ? (
          <div style={styles.qrContainer} className="fade-up">
            <h2 style={styles.qrTitle}>Room QR Code Generator</h2>
            <p style={styles.qrSub}>Generate an SOS QR code for guests to place in their rooms.</p>
            <input 
              style={styles.qrInput} 
              placeholder="Enter Room Number (e.g. 204)" 
              value={qrRoom}
              onChange={e => setQrRoom(e.target.value)} 
            />
            {qrRoom.trim() && (
              <div style={styles.qrOutput}>
                <div style={styles.qrBox}>
                  <QRCodeSVG 
                    value={`${window.location.origin}/sos?room=${encodeURIComponent(qrRoom.trim())}`} 
                    size={200} 
                    level="H" 
                    includeMargin={true}
                  />
                </div>
                <p style={styles.qrLink}>{`${window.location.origin}/sos?room=${encodeURIComponent(qrRoom.trim())}`}</p>
                <button style={styles.printBtn} onClick={() => window.print()}>🖨️ Print QR Code</button>
              </div>
            )}
          </div>
        ) : (
          <>
        {/* Incident list */}
        <div style={styles.list}>
          {filtered.length === 0 && (
            <div style={styles.empty}>No incidents found.</div>
          )}
          {filtered.map(inc => (
            <div
              key={inc.id}
              style={{
                ...styles.incCard,
                borderColor: selected === inc.id ? STATUS_COLORS[inc.status] : 'var(--border)',
                background: selected === inc.id ? 'var(--bg3)' : 'var(--bg2)',
              }}
              onClick={() => setSelected(inc.id === selected ? null : inc.id)}
            >
              <div style={styles.incTop}>
                <div style={styles.incLeft}>
                  <span style={{ ...styles.statusDot, background: STATUS_COLORS[inc.status], boxShadow: `0 0 8px ${STATUS_COLORS[inc.status]}` }} />
                  <span style={styles.incId}>{inc.id}</span>
                  <span style={styles.incRoom}>Room {inc.room}</span>
                </div>
                <span style={{ ...styles.severity, color: SEVERITY_COLORS[inc.severity] }}>
                  {inc.severity}
                </span>
              </div>

              <div style={styles.incType}>
                {inc.type === 'Medical' ? '🏥' : inc.type === 'Fire' ? '🔥' : inc.type === 'Security' ? '🔒' : '⚠️'}
                {' '}{inc.type} Emergency
              </div>

              <p style={styles.incDesc}>{inc.description}</p>

              <div style={styles.incBottom}>
                <span style={styles.incTime}>{timeAgo(inc.time)}</span>
                <span style={{ ...styles.statusBadge, color: STATUS_COLORS[inc.status], borderColor: STATUS_COLORS[inc.status] + '55' }}>
                  {inc.status}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Detail panel */}
        {activeInc && (
          <div style={styles.detail} className="fade-up">
            <div style={styles.detailHeader}>
              <h2 style={styles.detailTitle}>{activeInc.id}</h2>
              <button style={styles.closeBtn} onClick={() => setSelected(null)}>✕</button>
            </div>

            <div style={styles.detailRow}>
              <span style={styles.detailLabel}>Room</span>
              <span style={styles.detailValue}>{activeInc.room}</span>
            </div>
            <div style={styles.detailRow}>
              <span style={styles.detailLabel}>Type</span>
              <span style={styles.detailValue}>{activeInc.type}</span>
            </div>
            <div style={styles.detailRow}>
              <span style={styles.detailLabel}>Severity</span>
              <span style={{ ...styles.detailValue, color: SEVERITY_COLORS[activeInc.severity] }}>{activeInc.severity}</span>
            </div>
            <div style={styles.detailRow}>
              <span style={styles.detailLabel}>Status</span>
              <span style={{ ...styles.detailValue, color: STATUS_COLORS[activeInc.status] }}>{activeInc.status}</span>
            </div>
            {activeInc.assignedTo && (
              <div style={styles.detailRow}>
                <span style={styles.detailLabel}>Assigned</span>
                <span style={styles.detailValue}>{activeInc.assignedTo}</span>
              </div>
            )}

            <div style={styles.aiSummaryBox}>
              <span style={styles.aiTag}>🤖 AI Summary</span>
              <p style={styles.aiText}>{activeInc.aiSummary}</p>
            </div>

            <div style={styles.descBox}>
              <p style={styles.aiText}>{activeInc.description}</p>
            </div>

            {/* Actions */}
            {activeInc.status !== 'Resolved' && (
              <div style={styles.actionBtns}>
                {activeInc.status === 'Active' && (
                  <button style={styles.respondBtn} onClick={() => updateIncident(activeInc.id, { status: 'Responding', assignedTo: staffName })}>
                    ✋ Acknowledge & Respond
                  </button>
                )}
                {activeInc.status === 'Responding' && (
                  <button style={styles.resolveBtn} onClick={() => updateIncident(activeInc.id, { status: 'Resolved' })}>
                    ✅ Mark as Resolved
                  </button>
                )}
              </div>
            )}

            {/* Timeline */}
            <div style={styles.timeline}>
              <h4 style={styles.timelineTitle}>Activity Log</h4>
              {activeInc.updates.map((u, i) => (
                <div key={i} style={styles.timelineItem} className="slide-in">
                  <div style={styles.timelineDot} />
                  <div>
                    <p style={styles.timelineText}>{u.text}</p>
                    <p style={styles.timelineTime}>{timeAgo(u.time)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
          </>
        )}
      </div>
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
  page: { minHeight: '100vh', paddingTop: '64px', padding: '80px 24px 40px', maxWidth: 1200, margin: '0 auto' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 16 },
  h1: { fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2rem', marginBottom: 4 },
  sub: { color: 'var(--text-muted)', fontSize: '0.9rem' },
  headerStats: { display: 'flex', gap: 12 },
  miniStat: {
    border: '1px solid', borderRadius: 'var(--radius)',
    padding: '12px 16px', textAlign: 'center',
    display: 'flex', flexDirection: 'column', gap: 4,
    background: 'var(--bg2)',
  },
  tabs: { display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' },
  tab: {
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: 999, padding: '8px 16px',
    color: 'var(--text-muted)', cursor: 'pointer',
    fontFamily: 'var(--font-body)', fontSize: '0.85rem',
    display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.2s',
  },
  tabActive: { background: 'var(--bg3)', color: 'var(--text)', borderColor: 'rgba(255,255,255,0.2)' },
  tabCount: {
    background: 'rgba(255,255,255,0.1)', borderRadius: 999,
    padding: '1px 7px', fontSize: '0.75rem', fontWeight: 600,
  },
  layout: { display: 'grid', gridTemplateColumns: '1fr', gap: 20 },
  list: { display: 'flex', flexDirection: 'column', gap: 12 },
  empty: { color: 'var(--text-muted)', textAlign: 'center', padding: 40 },
  incCard: {
    background: 'var(--bg2)', border: '1px solid',
    borderRadius: 'var(--radius-lg)', padding: '20px 24px',
    cursor: 'pointer', transition: 'all 0.2s',
  },
  incTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  incLeft: { display: 'flex', alignItems: 'center', gap: 10 },
  statusDot: { width: 8, height: 8, borderRadius: '50%', animation: 'blink 1.5s infinite' },
  incId: { fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.9rem' },
  incRoom: { color: 'var(--text-muted)', fontSize: '0.82rem' },
  severity: { fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' },
  incType: { fontWeight: 600, fontSize: '0.95rem', marginBottom: 6 },
  incDesc: { color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: 1.5, marginBottom: 12 },
  incBottom: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  incTime: { fontSize: '0.78rem', color: 'var(--text-muted)' },
  statusBadge: {
    border: '1px solid', borderRadius: 999,
    padding: '3px 10px', fontSize: '0.75rem', fontWeight: 600,
  },
  detail: {
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', padding: '28px',
  },
  detailHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  detailTitle: { fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.4rem' },
  closeBtn: {
    background: 'none', border: '1px solid var(--border)',
    borderRadius: 8, width: 32, height: 32,
    color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.9rem',
  },
  detailRow: {
    display: 'flex', justifyContent: 'space-between', padding: '10px 0',
    borderBottom: '1px solid var(--border)',
  },
  detailLabel: { fontSize: '0.82rem', color: 'var(--text-muted)' },
  detailValue: { fontSize: '0.88rem', fontWeight: 600 },
  aiSummaryBox: {
    background: 'rgba(77,171,247,0.08)', border: '1px solid rgba(77,171,247,0.2)',
    borderRadius: 'var(--radius)', padding: '14px', margin: '16px 0 8px',
  },
  descBox: {
    background: 'var(--bg3)', borderRadius: 'var(--radius)',
    padding: '14px', marginBottom: 16,
  },
  aiTag: { fontSize: '0.72rem', fontWeight: 700, color: 'var(--blue)', display: 'block', marginBottom: 6 },
  aiText: { fontSize: '0.87rem', color: 'var(--text-muted)', lineHeight: 1.6 },
  actionBtns: { display: 'flex', gap: 10, marginBottom: 20 },
  respondBtn: {
    flex: 1, background: 'var(--yellow)', border: 'none',
    borderRadius: 'var(--radius)', padding: '12px',
    color: '#000', fontWeight: 700, cursor: 'pointer', fontSize: '0.9rem',
    fontFamily: 'var(--font-display)',
  },
  resolveBtn: {
    flex: 1, background: 'var(--green)', border: 'none',
    borderRadius: 'var(--radius)', padding: '12px',
    color: '#000', fontWeight: 700, cursor: 'pointer', fontSize: '0.9rem',
    fontFamily: 'var(--font-display)',
  },
  timeline: { borderTop: '1px solid var(--border)', paddingTop: 16 },
  timelineTitle: {
    fontFamily: 'var(--font-display)', fontWeight: 700,
    fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 14,
    textTransform: 'uppercase', letterSpacing: '0.08em',
  },
  timelineItem: {
    display: 'flex', gap: 12, marginBottom: 14,
    animation: 'slide-in 0.3s ease forwards',
  },
  timelineDot: {
    width: 8, height: 8, borderRadius: '50%',
    background: 'var(--blue)', marginTop: 5, flexShrink: 0,
  },
  timelineText: { fontSize: '0.85rem', color: 'var(--text)', lineHeight: 1.5, marginBottom: 2 },
  timelineTime: { fontSize: '0.75rem', color: 'var(--text-muted)' },
  qrContainer: {
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', padding: '40px',
    textAlign: 'center', gridColumn: '1 / -1',
  },
  qrTitle: { fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.6rem', marginBottom: 8 },
  qrSub: { color: 'var(--text-muted)', marginBottom: 24, fontSize: '0.95rem' },
  qrInput: {
    width: '100%', maxWidth: 300, background: 'var(--bg3)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', padding: '12px 16px', color: 'var(--text)',
    fontSize: '1.1rem', outline: 'none', fontFamily: 'var(--font-body)', textAlign: 'center',
    marginBottom: 32,
  },
  qrOutput: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20,
    background: 'var(--bg3)', borderRadius: 'var(--radius)', padding: '32px',
    border: '1px solid var(--border)', maxWidth: 400, margin: '0 auto',
  },
  qrBox: {
    background: '#fff', padding: '16px', borderRadius: '12px',
  },
  qrLink: {
    fontSize: '0.85rem', color: 'var(--text-muted)', wordBreak: 'break-all',
  },
  printBtn: {
    background: 'var(--blue)', border: 'none', borderRadius: 'var(--radius)',
    padding: '12px 24px', color: '#fff', fontFamily: 'var(--font-display)',
    fontWeight: 700, cursor: 'pointer',
  },
};

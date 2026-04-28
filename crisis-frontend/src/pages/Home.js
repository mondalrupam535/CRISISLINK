import React from 'react';
import { Link } from 'react-router-dom';
import { useIncidents } from '../context/IncidentContext';

export default function Home() {
  const { incidents } = useIncidents();
  const active = incidents.filter(i => i.status === 'Active').length;
  const responding = incidents.filter(i => i.status === 'Responding').length;
  const resolved = incidents.filter(i => i.status === 'Resolved').length;

  return (
    <div style={styles.page}>
      {/* Background grid */}
      <div style={styles.gridBg} />

      {/* Hero */}
      <section style={styles.hero}>
        <div className="fade-up" style={styles.tag}>
          <span style={styles.tagDot} /> Emergency Response Platform
        </div>
        <h1 className="fade-up-2" style={styles.h1}>
          Every Second<br />
          <span style={styles.accent}>Counts.</span>
        </h1>
        <p className="fade-up-3" style={styles.sub}>
          CrisisLink bridges guests, staff, and emergency services in real-time —
          eliminating communication silos when it matters most.
        </p>
        <div className="fade-up-4" style={styles.ctaRow}>
          <Link to="/sos" style={styles.ctaPrimary}>🚨 Guest SOS</Link>
          <Link to="/staff" style={styles.ctaSecondary}>Staff Dashboard</Link>
          <Link to="/admin" style={styles.ctaSecondary}>Admin Center</Link>
        </div>
      </section>

      {/* Live stats */}
      <section style={styles.statsRow}>
        {[
          { label: 'Active Incidents', value: active, color: 'var(--accent)', glow: '#ff3b3b' },
          { label: 'Responding', value: responding, color: 'var(--yellow)', glow: '#ffd600' },
          { label: 'Resolved Today', value: resolved, color: 'var(--green)', glow: '#00e87a' },
          { label: 'Total Incidents', value: incidents.length, color: 'var(--blue)', glow: '#4dabf7' },
        ].map(s => (
          <div key={s.label} style={styles.statCard}>
            <div style={{ ...styles.statValue, color: s.color, textShadow: `0 0 24px ${s.glow}` }}>
              {s.value}
            </div>
            <div style={styles.statLabel}>{s.label}</div>
          </div>
        ))}
      </section>

      {/* How it works */}
      <section style={styles.section}>
        <h2 style={styles.h2}>How It Works</h2>
        <div style={styles.stepsRow}>
          {[
            { step: '01', title: 'Guest Reports', desc: 'Guest scans room QR code and submits emergency in seconds — no app needed.', icon: '📱' },
            { step: '02', title: 'AI Classifies', desc: 'AI instantly analyzes severity, type, and routes to the correct response team.', icon: '🤖' },
            { step: '03', title: 'Staff Notified', desc: 'Relevant staff get real-time alert with full incident details on their dashboard.', icon: '👥' },
            { step: '04', title: 'Crisis Resolved', desc: 'Admin oversees all incidents, escalates to 911 if needed, logs everything.', icon: '✅' },
          ].map((s, i) => (
            <div key={i} style={styles.stepCard}>
              <div style={styles.stepIcon}>{s.icon}</div>
              <div style={styles.stepNum}>{s.step}</div>
              <h3 style={styles.stepTitle}>{s.title}</h3>
              <p style={styles.stepDesc}>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Roles */}
      <section style={styles.section}>
        <h2 style={styles.h2}>Three Portals. One System.</h2>
        <div style={styles.rolesRow}>
          {[
            {
              title: 'Guest SOS',
              desc: 'One-tap emergency reporting from any room. No app, no login required.',
              link: '/sos',
              label: 'Open SOS Page',
              color: 'var(--accent)',
              bg: 'rgba(255,59,59,0.08)',
              icon: '🆘',
            },
            {
              title: 'Staff Dashboard',
              desc: 'Live incident feed. Acknowledge, respond, update status in real-time.',
              link: '/staff',
              label: 'Open Dashboard',
              color: 'var(--yellow)',
              bg: 'rgba(255,214,0,0.08)',
              icon: '🖥️',
            },
            {
              title: 'Admin Center',
              desc: 'Full command view. Escalate to services, export reports, oversee all staff.',
              link: '/admin',
              label: 'Open Admin',
              color: 'var(--blue)',
              bg: 'rgba(77,171,247,0.08)',
              icon: '🎛️',
            },
          ].map(r => (
            <div key={r.title} style={{ ...styles.roleCard, background: r.bg, borderColor: r.color + '33' }}>
              <div style={styles.roleIcon}>{r.icon}</div>
              <h3 style={{ ...styles.roleTitle, color: r.color }}>{r.title}</h3>
              <p style={styles.roleDesc}>{r.desc}</p>
              <Link to={r.link} style={{ ...styles.roleBtn, borderColor: r.color, color: r.color }}>
                {r.label} →
              </Link>
            </div>
          ))}
        </div>
      </section>

      <footer style={styles.footer}>
        CrisisLink — Hackathon Demo © 2025
      </footer>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', paddingTop: '64px', position: 'relative', overflowX: 'hidden' },
  gridBg: {
    position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
    backgroundImage: 'linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)',
    backgroundSize: '48px 48px',
  },
  hero: {
    position: 'relative', zIndex: 1,
    maxWidth: 800, margin: '0 auto', padding: '80px 24px 40px',
    textAlign: 'center',
  },
  tag: {
    display: 'inline-flex', alignItems: 'center', gap: 8,
    fontSize: '0.8rem', fontWeight: 500, letterSpacing: '0.1em',
    color: 'var(--text-muted)', textTransform: 'uppercase',
    border: '1px solid var(--border)', borderRadius: 999,
    padding: '6px 16px', marginBottom: 28,
  },
  tagDot: {
    width: 6, height: 6, borderRadius: '50%',
    background: 'var(--accent)', animation: 'blink 1.5s infinite',
  },
  h1: {
    fontFamily: 'var(--font-display)', fontWeight: 800,
    fontSize: 'clamp(3rem, 8vw, 6rem)', lineHeight: 1.05,
    color: 'var(--text)', marginBottom: 24,
  },
  accent: {
    color: 'var(--accent)',
    textShadow: '0 0 40px rgba(255,59,59,0.5)',
  },
  sub: {
    fontSize: '1.1rem', color: 'var(--text-muted)', lineHeight: 1.7,
    maxWidth: 560, margin: '0 auto 40px',
  },
  ctaRow: { display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' },
  ctaPrimary: {
    background: 'var(--accent)', color: '#fff',
    textDecoration: 'none', fontFamily: 'var(--font-display)',
    fontWeight: 700, fontSize: '1rem',
    padding: '14px 28px', borderRadius: 'var(--radius)',
    boxShadow: '0 0 32px rgba(255,59,59,0.4)',
    transition: 'transform 0.2s, box-shadow 0.2s',
  },
  ctaSecondary: {
    background: 'var(--bg3)', color: 'var(--text)',
    textDecoration: 'none', fontFamily: 'var(--font-display)',
    fontWeight: 600, fontSize: '1rem',
    padding: '14px 28px', borderRadius: 'var(--radius)',
    border: '1px solid var(--border)',
    transition: 'background 0.2s',
  },
  statsRow: {
    position: 'relative', zIndex: 1,
    display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
    gap: 16, maxWidth: 900, margin: '0 auto', padding: '0 24px 60px',
  },
  statCard: {
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', padding: '28px 20px', textAlign: 'center',
  },
  statValue: {
    fontFamily: 'var(--font-display)', fontWeight: 800,
    fontSize: '2.8rem', lineHeight: 1,
  },
  statLabel: { fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 8, fontWeight: 500 },
  section: {
    position: 'relative', zIndex: 1,
    maxWidth: 1100, margin: '0 auto', padding: '0 24px 80px',
  },
  h2: {
    fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '2rem',
    marginBottom: 40, textAlign: 'center',
  },
  stepsRow: {
    display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20,
  },
  stepCard: {
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', padding: '28px 24px',
  },
  stepIcon: { fontSize: '2rem', marginBottom: 12 },
  stepNum: {
    fontFamily: 'var(--font-display)', fontSize: '0.75rem',
    color: 'var(--accent)', fontWeight: 700, letterSpacing: '0.1em',
    marginBottom: 10,
  },
  stepTitle: {
    fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem', marginBottom: 8,
  },
  stepDesc: { fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.6 },
  rolesRow: {
    display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20,
  },
  roleCard: {
    border: '1px solid', borderRadius: 'var(--radius-lg)', padding: '32px 28px',
  },
  roleIcon: { fontSize: '2.2rem', marginBottom: 16 },
  roleTitle: {
    fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.3rem', marginBottom: 10,
  },
  roleDesc: { fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.65, marginBottom: 24 },
  roleBtn: {
    display: 'inline-block', textDecoration: 'none',
    border: '1px solid', borderRadius: 'var(--radius)',
    padding: '10px 20px', fontSize: '0.88rem', fontWeight: 600,
    transition: 'opacity 0.2s',
  },
  footer: {
    textAlign: 'center', padding: '32px', color: 'var(--text-muted)',
    fontSize: '0.8rem', borderTop: '1px solid var(--border)',
    position: 'relative', zIndex: 1,
  },
};

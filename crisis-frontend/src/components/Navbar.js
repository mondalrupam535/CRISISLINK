import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useIncidents } from '../context/IncidentContext';

export default function Navbar() {
  const location = useLocation();
  const { incidents } = useIncidents();
  const [menuOpen, setMenuOpen] = useState(false);
  const activeCount = incidents.filter(i => i.status === 'Active').length;

  const links = [
    { to: '/', label: 'Home' },
    { to: '/sos', label: 'Guest SOS' },
    { to: '/staff', label: 'Staff Dashboard' },
    { to: '/admin', label: 'Admin Center' },
  ];

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.brand}>
        <span style={styles.brandDot} />
        CrisisLink
      </Link>

      {/* Desktop links */}
      <div style={styles.links}>
        {links.map(l => (
          <Link key={l.to} to={l.to} style={{
            ...styles.link,
            ...(location.pathname === l.to ? styles.linkActive : {})
          }}>
            {l.label}
            {l.to === '/staff' && activeCount > 0 && (
              <span style={styles.badge}>{activeCount}</span>
            )}
          </Link>
        ))}
      </div>

      {/* Mobile hamburger */}
      <button style={styles.hamburger} onClick={() => setMenuOpen(!menuOpen)}>
        <span style={{ ...styles.bar, ...(menuOpen ? styles.bar1Open : {}) }} />
        <span style={{ ...styles.bar, opacity: menuOpen ? 0 : 1 }} />
        <span style={{ ...styles.bar, ...(menuOpen ? styles.bar3Open : {}) }} />
      </button>

      {menuOpen && (
        <div style={styles.mobileMenu}>
          {links.map(l => (
            <Link key={l.to} to={l.to} style={styles.mobileLink} onClick={() => setMenuOpen(false)}>
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}

const styles = {
  nav: {
    position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '0 32px', height: '64px',
    background: 'rgba(10,10,15,0.85)', backdropFilter: 'blur(16px)',
    borderBottom: '1px solid rgba(255,255,255,0.07)',
  },
  brand: {
    fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.3rem',
    color: 'var(--text)', textDecoration: 'none',
    display: 'flex', alignItems: 'center', gap: '10px',
  },
  brandDot: {
    width: 10, height: 10, borderRadius: '50%',
    background: 'var(--accent)',
    boxShadow: '0 0 12px var(--accent)',
    animation: 'blink 2s infinite',
  },
  links: { display: 'flex', gap: '4px', alignItems: 'center' },
  link: {
    fontFamily: 'var(--font-body)', fontSize: '0.88rem', fontWeight: 500,
    color: 'var(--text-muted)', textDecoration: 'none',
    padding: '6px 14px', borderRadius: '8px',
    transition: 'all 0.2s', position: 'relative',
    display: 'flex', alignItems: 'center', gap: '6px',
  },
  linkActive: {
    color: 'var(--text)',
    background: 'rgba(255,255,255,0.08)',
  },
  badge: {
    background: 'var(--accent)', color: '#fff',
    fontSize: '0.7rem', fontWeight: 700,
    padding: '1px 6px', borderRadius: '999px',
    animation: 'blink 1.5s infinite',
  },
  hamburger: {
    display: 'none', flexDirection: 'column', gap: '5px',
    background: 'none', border: 'none', cursor: 'pointer', padding: '4px',
    '@media (max-width: 600px)': { display: 'flex' },
  },
  bar: {
    display: 'block', width: 22, height: 2,
    background: 'var(--text)', borderRadius: 2, transition: 'all 0.3s',
  },
  bar1Open: { transform: 'rotate(45deg) translate(5px, 5px)' },
  bar3Open: { transform: 'rotate(-45deg) translate(5px, -5px)' },
  mobileMenu: {
    position: 'fixed', top: 64, left: 0, right: 0,
    background: 'var(--bg2)', borderBottom: '1px solid var(--border)',
    display: 'flex', flexDirection: 'column', padding: '16px',
    gap: '8px', zIndex: 99,
  },
  mobileLink: {
    color: 'var(--text)', textDecoration: 'none',
    fontFamily: 'var(--font-body)', fontSize: '1rem',
    padding: '12px 16px', borderRadius: 'var(--radius)',
    background: 'var(--bg3)',
  },
};

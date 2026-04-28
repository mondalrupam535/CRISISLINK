import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useIncidents } from '../context/IncidentContext';

const EMERGENCY_TYPES = [
  { id: 'Medical', label: 'Medical Emergency', icon: '🏥', color: '#ff3b3b', desc: 'Heart attack, injury, unconscious person' },
  { id: 'Fire', label: 'Fire / Smoke', icon: '🔥', color: '#ff6b35', desc: 'Fire, smoke smell, gas leak' },
  { id: 'Security', label: 'Security Threat', icon: '🔒', color: '#ffd600', desc: 'Suspicious person, theft, assault' },
  { id: 'Other', label: 'Other Emergency', icon: '⚠️', color: '#b197fc', desc: 'Flood, power failure, other crisis' },
];

const SCREAM_THRESHOLD = 85;
const SCREAM_HOLD_MS   = 600;
const COOLDOWN_MS      = 8000;

export default function SOS() {
  const [searchParams] = useSearchParams();
  const roomFromQR = searchParams.get('room') || '';
  const { addIncident } = useIncidents();

  const [step, setStep] = useState(1);
  const [selected, setSelected] = useState(null);
  const [room, setRoom] = useState(roomFromQR);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [incident, setIncident] = useState(null);

  const [listenActive, setListenActive] = useState(false);
  const [micPermission, setMicPermission] = useState('idle');
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [screamWarning, setScreamWarning] = useState(false);
  const [autoTriggered, setAutoTriggered] = useState(false);

  const audioCtxRef    = useRef(null);
  const analyserRef    = useRef(null);
  const streamRef      = useRef(null);
  const rafRef         = useRef(null);
  const screamStartRef = useRef(null);
  const cooldownRef    = useRef(false);
  const warningTimerRef = useRef(null);

  const stopListening = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    clearTimeout(warningTimerRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    screamStartRef.current = null;
    setListenActive(false);
    setVolumeLevel(0);
    setScreamWarning(false);
  }, []);

  const autoSubmitSOS = useCallback(async () => {
    stopListening();
    setAutoTriggered(true);
    setSelected(EMERGENCY_TYPES[0]);
    setStep(2);
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 1800));

    const inc = await addIncident({
      room: room || 'Unknown',
      type: 'Medical',
      severity: 'Critical',
      description: 'AUTO-DETECTED: Scream/shout detected by microphone. Possible distress situation.',
      aiSummary: `Voice distress signal detected${room ? ' in room ' + room : ''}. Immediate check required — possible medical emergency or attack.`,
      suggestedTeam: 'Medical Team + Security',
      source: 'voice',
    });

    setIncident(inc);
    setSubmitting(false);
    setStep(3);
  }, [addIncident, room, stopListening]);

  const startAnalysing = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const data = new Uint8Array(analyser.fftSize);

    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      const db  = rms > 0 ? 20 * Math.log10(rms) + 100 : 0;
      const pct = Math.min(100, Math.max(0, db));
      setVolumeLevel(pct);

      if (!cooldownRef.current) {
        if (db >= SCREAM_THRESHOLD) {
          if (!screamStartRef.current) screamStartRef.current = Date.now();
          if (Date.now() - screamStartRef.current >= SCREAM_HOLD_MS) {
            cooldownRef.current = true;
            setScreamWarning(true);
            warningTimerRef.current = setTimeout(() => {
              autoSubmitSOS();
              setTimeout(() => { cooldownRef.current = false; }, COOLDOWN_MS);
            }, 1500);
            return;
          }
        } else {
          screamStartRef.current = null;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [autoSubmitSOS]);

  const startListening = useCallback(async () => {
    setMicPermission('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;
      const ctx      = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const src = ctx.createMediaStreamSource(stream);
      src.connect(analyser);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      setMicPermission('granted');
      setListenActive(true);
      startAnalysing();
    } catch {
      setMicPermission('denied');
    }
  }, [startAnalysing]);

  useEffect(() => () => stopListening(), [stopListening]);

  const handleSubmit = async () => {
    if (!room.trim()) return;
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 1800));
    const severityMap = { Medical: 'Critical', Fire: 'High', Security: 'High', Other: 'Moderate' };
    const teamMap     = { Medical: 'Medical Team', Fire: 'Fire Safety + Maintenance', Security: 'Security Team', Other: 'Duty Manager' };
    const inc = await addIncident({
      room,
      type: selected.id,
      severity: severityMap[selected.id],
      description: description || 'Guest reported: ' + selected.label,
      aiSummary: selected.label + ' in room ' + room + '. ' + teamMap[selected.id] + ' alerted. Severity: ' + severityMap[selected.id] + '.',
      suggestedTeam: teamMap[selected.id],
    });
    setIncident(inc);
    setSubmitting(false);
    setStep(3);
  };

  const barColor = volumeLevel > SCREAM_THRESHOLD ? '#ff3b3b' : volumeLevel > 60 ? '#ffd600' : '#00e87a';

  if (step === 3 && incident) {
    return (
      <div style={styles.page}>
        <div style={styles.card} className="fade-up">
          <div style={styles.successIcon}>{autoTriggered ? '🎙️' : '✅'}</div>
          <h2 style={styles.successTitle}>{autoTriggered ? 'Voice SOS Detected!' : 'Help Is On The Way'}</h2>
          <p style={styles.successSub}>
            {autoTriggered ? 'A scream was detected. Staff have been alerted automatically.' : 'Your emergency has been reported. Staff have been alerted.'}
          </p>
          {autoTriggered && (
            <div style={styles.autoAlert}>🎙️ Auto-triggered by voice distress detection</div>
          )}
          <div style={styles.incidentBox}>
            {[['Incident ID', incident.id], ['Room', incident.room], ['Type', incident.type]].map(([l, v]) => (
              <div key={l} style={styles.incRow}>
                <span style={styles.incLabel}>{l}</span>
                <span style={styles.incValue}>{v}</span>
              </div>
            ))}
            <div style={styles.incRow}>
              <span style={styles.incLabel}>Severity</span>
              <span style={{ ...styles.incValue, color: incident.severity === 'Critical' ? 'var(--accent)' : 'var(--yellow)' }}>{incident.severity}</span>
            </div>
            <div style={styles.incRow}>
              <span style={styles.incLabel}>Team Alerted</span>
              <span style={{ ...styles.incValue, color: 'var(--green)' }}>{incident.suggestedTeam}</span>
            </div>
          </div>
          <div style={styles.aiBox}>
            <span style={styles.aiTag}>🤖 AI Summary</span>
            <p style={styles.aiText}>{incident.aiSummary}</p>
          </div>
          <p style={styles.stayCalm}>🙏 Please stay calm. Do not leave your room unless instructed. Staff will contact you shortly.</p>
          <button style={styles.newBtn} onClick={() => { setStep(1); setSelected(null); setRoom(roomFromQR); setDescription(''); setAutoTriggered(false); }}>
            Report Another Emergency
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.pulseRing} />
      <div style={{ ...styles.pulseRing, animationDelay: '0.6s', opacity: 0.3 }} />

      <div style={styles.card} className="fade-up">
        <div style={styles.header}>
          <div style={styles.sosIcon}>🚨</div>
          <h1 style={styles.title}>Emergency SOS</h1>
          <p style={styles.subtitle}>Your safety is our priority. Report any emergency instantly.</p>
        </div>

        {/* SCREAM DETECTION PANEL */}
        <div style={{
          ...styles.screamPanel,
          borderColor: listenActive ? (screamWarning ? '#ff3b3b' : '#00e87a44') : 'var(--border)',
          background: screamWarning ? 'rgba(255,59,59,0.1)' : listenActive ? 'rgba(0,232,122,0.05)' : 'var(--bg3)',
        }}>
          <div style={styles.screamTop}>
            <div style={styles.screamLabel}>
              <span style={styles.screamIcon}>🎙️</span>
              <div>
                <div style={styles.screamTitle}>Voice SOS — Scream for Help</div>
                <div style={styles.screamSub}>
                  {screamWarning ? '⚠️ Scream detected! Triggering SOS...'
                    : listenActive ? 'Listening… Shout or scream to auto-trigger SOS'
                    : micPermission === 'denied' ? '❌ Microphone permission denied'
                    : 'Tap to enable — shout for instant SOS'}
                </div>
              </div>
            </div>
            {!listenActive ? (
              <button
                style={{ ...styles.listenBtn, opacity: micPermission === 'denied' ? 0.4 : 1, cursor: micPermission === 'denied' ? 'not-allowed' : 'pointer' }}
                onClick={startListening}
                disabled={micPermission === 'denied'}
              >
                {micPermission === 'requesting' ? '⏳' : '▶ Enable'}
              </button>
            ) : (
              <button style={styles.stopBtn} onClick={stopListening}>■ Stop</button>
            )}
          </div>

          {listenActive && (
            <div style={styles.volTrack}>
              <div style={{
                ...styles.volBar,
                width: volumeLevel + '%',
                background: barColor,
                boxShadow: '0 0 12px ' + barColor + '88',
                transition: 'width 0.08s linear, background 0.2s',
              }} />
              <div style={{ ...styles.thresholdLine, left: SCREAM_THRESHOLD + '%' }} />
            </div>
          )}

          {listenActive && (
            <div style={styles.volLabels}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Quiet</span>
              <span style={{ color: '#ff3b3b', fontSize: '0.7rem' }}>▲ Scream threshold</span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Loud</span>
            </div>
          )}

          {screamWarning && (
            <div style={styles.screamAlert}>🚨 SCREAM DETECTED — alerting staff in 1.5s...</div>
          )}
        </div>

        <div style={styles.divider}>
          <div style={styles.dividerLine} />
          <span style={styles.dividerText}>or report manually</span>
          <div style={styles.dividerLine} />
        </div>

        {step === 1 && (
          <div>
            <p style={styles.stepLabel}>Step 1 of 2 — Select Emergency Type</p>
            <div style={styles.typeGrid}>
              {EMERGENCY_TYPES.map(t => (
                <button key={t.id} style={{ ...styles.typeBtn, borderColor: t.color + '66' }} onClick={() => { setSelected(t); setStep(2); }}>
                  <span style={styles.typeIcon}>{t.icon}</span>
                  <span style={{ ...styles.typeLabel, color: t.color }}>{t.label}</span>
                  <span style={styles.typeDesc}>{t.desc}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && selected && (
          <div>
            <button style={styles.backBtn} onClick={() => setStep(1)}>← Back</button>
            <p style={styles.stepLabel}>Step 2 of 2 — Provide Details</p>
            <div style={{ ...styles.selectedBadge, borderColor: selected.color + '66', background: selected.color + '18' }}>
              <span>{selected.icon}</span>
              <span style={{ color: selected.color, fontWeight: 600 }}>{selected.label}</span>
            </div>
            <div style={styles.fieldGroup}>
              <label style={styles.label}>Room Number *</label>
              <input style={styles.input} placeholder="e.g. 204" value={room} onChange={e => setRoom(e.target.value)} />
            </div>
            <div style={styles.fieldGroup}>
              <label style={styles.label}>Describe the situation (optional)</label>
              <textarea style={styles.textarea} placeholder="Any details that can help our team respond better..." value={description} onChange={e => setDescription(e.target.value)} rows={4} />
            </div>
            <button style={{ ...styles.submitBtn, opacity: room.trim() ? 1 : 0.5 }} onClick={handleSubmit} disabled={!room.trim() || submitting}>
              {submitting ? '⏳ Alerting staff...' : '🚨 Send Emergency Alert'}
            </button>
          </div>
        )}
      </div>

      <p style={styles.qrNote}>💡 In a real deployment, guests access this page by scanning a QR code in their room — no app needed.</p>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', paddingTop: '80px', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '80px 20px 40px', position: 'relative', overflow: 'hidden' },
  pulseRing: { position: 'fixed', top: '30%', left: '50%', transform: 'translate(-50%,-50%)', width: 600, height: 600, borderRadius: '50%', border: '1px solid rgba(255,59,59,0.15)', animation: 'pulse-ring 4s ease-out infinite', pointerEvents: 'none', zIndex: 0 },
  card: { position: 'relative', zIndex: 1, background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '40px 36px', width: '100%', maxWidth: 520 },
  header: { textAlign: 'center', marginBottom: 28 },
  sosIcon: { fontSize: '3rem', marginBottom: 12 },
  title: { fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2rem', marginBottom: 8 },
  subtitle: { color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 },
  screamPanel: { border: '1px solid', borderRadius: 'var(--radius)', padding: '16px', marginBottom: 20, transition: 'all 0.3s' },
  screamTop: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  screamLabel: { display: 'flex', alignItems: 'center', gap: 12, flex: 1 },
  screamIcon: { fontSize: '1.6rem', flexShrink: 0 },
  screamTitle: { fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', marginBottom: 2 },
  screamSub: { fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4 },
  listenBtn: { background: 'rgba(0,232,122,0.15)', border: '1px solid rgba(0,232,122,0.4)', borderRadius: 'var(--radius)', padding: '8px 14px', color: 'var(--green)', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.82rem', whiteSpace: 'nowrap', flexShrink: 0 },
  stopBtn: { background: 'rgba(255,59,59,0.12)', border: '1px solid rgba(255,59,59,0.3)', borderRadius: 'var(--radius)', padding: '8px 14px', color: 'var(--accent)', cursor: 'pointer', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.82rem', whiteSpace: 'nowrap', flexShrink: 0 },
  volTrack: { marginTop: 14, height: 8, borderRadius: 999, background: 'var(--bg3)', position: 'relative', overflow: 'visible' },
  volBar: { height: '100%', borderRadius: 999, minWidth: 4, maxWidth: '100%' },
  thresholdLine: { position: 'absolute', top: -4, bottom: -4, width: 2, background: 'rgba(255,59,59,0.7)', borderRadius: 1 },
  volLabels: { display: 'flex', justifyContent: 'space-between', marginTop: 6 },
  screamAlert: { marginTop: 12, background: 'rgba(255,59,59,0.15)', border: '1px solid rgba(255,59,59,0.4)', borderRadius: 8, padding: '10px 14px', color: 'var(--accent)', fontWeight: 700, fontSize: '0.85rem', animation: 'blink 0.5s infinite', textAlign: 'center' },
  divider: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 },
  dividerLine: { flex: 1, height: 1, background: 'var(--border)' },
  dividerText: { color: 'var(--text-muted)', fontSize: '0.75rem', whiteSpace: 'nowrap', textTransform: 'uppercase', letterSpacing: '0.08em' },
  stepLabel: { fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.08em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 16 },
  typeGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 },
  typeBtn: { background: 'var(--bg3)', border: '1px solid', borderRadius: 'var(--radius)', padding: '20px 16px', cursor: 'pointer', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 6, transition: 'transform 0.15s, background 0.15s' },
  typeIcon: { fontSize: '1.8rem' },
  typeLabel: { fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.9rem' },
  typeDesc: { fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.4 },
  backBtn: { background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.88rem', marginBottom: 16, padding: 0 },
  selectedBadge: { display: 'inline-flex', alignItems: 'center', gap: 8, border: '1px solid', borderRadius: 999, padding: '6px 14px', marginBottom: 24, fontSize: '0.9rem' },
  fieldGroup: { marginBottom: 20 },
  label: { display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8 },
  input: { width: '100%', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '12px 14px', color: 'var(--text)', fontSize: '1rem', outline: 'none', fontFamily: 'var(--font-body)' },
  textarea: { width: '100%', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '12px 14px', color: 'var(--text)', fontSize: '0.9rem', outline: 'none', resize: 'vertical', fontFamily: 'var(--font-body)' },
  submitBtn: { width: '100%', background: 'var(--accent)', border: 'none', borderRadius: 'var(--radius)', padding: '16px', color: '#fff', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', cursor: 'pointer', boxShadow: '0 0 24px rgba(255,59,59,0.4)', transition: 'opacity 0.2s, transform 0.2s' },
  successIcon: { fontSize: '4rem', textAlign: 'center', marginBottom: 16 },
  successTitle: { fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.8rem', textAlign: 'center', marginBottom: 10 },
  successSub: { color: 'var(--text-muted)', textAlign: 'center', marginBottom: 20 },
  autoAlert: { background: 'rgba(255,59,59,0.1)', border: '1px solid rgba(255,59,59,0.3)', borderRadius: 'var(--radius)', padding: '10px 14px', color: 'var(--accent)', fontSize: '0.85rem', fontWeight: 600, textAlign: 'center', marginBottom: 20 },
  incidentBox: { background: 'var(--bg3)', borderRadius: 'var(--radius)', padding: '20px', marginBottom: 20, border: '1px solid var(--border)' },
  incRow: { display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' },
  incLabel: { fontSize: '0.82rem', color: 'var(--text-muted)' },
  incValue: { fontSize: '0.88rem', fontWeight: 600 },
  aiBox: { background: 'rgba(77,171,247,0.08)', border: '1px solid rgba(77,171,247,0.2)', borderRadius: 'var(--radius)', padding: '16px', marginBottom: 20 },
  aiTag: { fontSize: '0.75rem', fontWeight: 700, color: 'var(--blue)', display: 'block', marginBottom: 6 },
  aiText: { fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.6 },
  stayCalm: { background: 'rgba(0,232,122,0.08)', border: '1px solid rgba(0,232,122,0.2)', borderRadius: 'var(--radius)', padding: '14px 16px', fontSize: '0.88rem', color: 'var(--green)', lineHeight: 1.6, marginBottom: 24 },
  newBtn: { width: '100%', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '12px', color: 'var(--text-muted)', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '0.88rem' },
  qrNote: { marginTop: 20, color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', maxWidth: 400, lineHeight: 1.6, zIndex: 1, position: 'relative' },
};

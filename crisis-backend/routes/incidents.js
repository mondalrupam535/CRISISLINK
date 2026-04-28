// routes/incidents.js
// All incident-related API endpoints.

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../db/database');
const { classifyIncident } = require('../services/ai');
const { broadcast } = require('../services/websocket');

const router = express.Router();

// ── Helper: generate unique ID ─────────────────────────────
// (Removed duplicate generateId)

// ── Helper: fetch a full incident with its updates ────────────────────────────
function getFullIncident(db, id) {
  const incident = db.prepare('SELECT * FROM incidents WHERE id = ?').get(id);
  if (!incident) return null;

  const updates = db.prepare(
    'SELECT id, text, created_at FROM incident_updates WHERE incident_id = ? ORDER BY created_at ASC'
  ).all(id);

  return formatIncident(incident, updates);
}

// ── Helper: shape DB row into the format the frontend expects ─────────────────
function formatIncident(row, updates = []) {
  return {
    id: row.id,
    room: row.room,
    type: row.type,
    severity: row.severity,
    description: row.description,
    status: row.status,
    assignedTo: row.assigned_to,
    aiSummary: row.ai_summary,
    suggestedTeam: row.suggested_team,
    source: row.source,
    time: row.created_at,
    updatedAt: row.updated_at,
    updates: updates.map(u => ({ id: u.id, text: u.text, time: u.created_at })),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/incidents
// Returns all incidents, newest first, each with their updates.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM incidents ORDER BY created_at DESC').all();

    const incidents = rows.map(row => {
      const updates = db.prepare(
        'SELECT id, text, created_at FROM incident_updates WHERE incident_id = ? ORDER BY created_at ASC'
      ).all(row.id);
      return formatIncident(row, updates);
    });

    res.json({ success: true, data: incidents });
  } catch (err) {
    console.error('GET /incidents error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch incidents' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/incidents/:id
// Returns a single incident with all its updates.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/:id', (req, res) => {
  try {
    const db = getDb();
    const incident = getFullIncident(db, req.params.id);
    if (!incident) return res.status(404).json({ success: false, error: 'Incident not found' });
    res.json({ success: true, data: incident });
  } catch (err) {
    console.error('GET /incidents/:id error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch incident' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/incidents
// Create a new incident. Runs AI classification automatically.
// Body: { room, type, description?, source? }
// ─────────────────────────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  console.log('POST /incidents received:', req.body); // Debug log
  const { room, type, description = '', source = 'manual' } = req.body;

  if (!room || !type) {
    return res.status(400).json({ success: false, error: 'room and type are required' });
  }

  const validTypes = ['Medical', 'Fire', 'Security', 'Other'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ success: false, error: `type must be one of: ${validTypes.join(', ')}` });
  }

  try {
    // Run AI classification (or rule-based fallback)
    const { severity, suggestedTeam, aiSummary } = await classifyIncident({ type, room, description, source });

    const db = getDb();
    const id = generateId(db);
    const now = new Date().toISOString();

    const insertIncident = db.prepare(`
      INSERT INTO incidents (id, room, type, severity, description, status, ai_summary, suggested_team, source, created_at, updated_at)
      VALUES (@id, @room, @type, @severity, @description, 'Active', @ai_summary, @suggested_team, @source, @created_at, @updated_at)
    `);

    const insertUpdate = db.prepare(`
      INSERT INTO incident_updates (incident_id, text, created_at) VALUES (?, ?, ?)
    `);

    const create = db.transaction(() => {
      console.log('Using ID:', id, 'type:', typeof id);
      insertIncident.run({
        id, room, type, severity,
        description: description || `Guest reported: ${type} emergency`,
        ai_summary: aiSummary,
        suggested_team: suggestedTeam,
        source,
        created_at: now,
        updated_at: now,
      });

      const firstMsg = source === 'voice'
        ? 'Incident auto-detected via voice (scream detection).'
        : 'Incident reported by guest.';
      insertUpdate.run(id, firstMsg, now);
    });

    create();

    const incident = getFullIncident(db, id);

    // Broadcast to all connected WebSocket clients
    broadcast('incident:created', incident);

    res.status(201).json({ success: true, data: incident });
  } catch (err) {
    console.error('POST /incidents error:', err);
    res.status(500).json({ success: false, error: 'Failed to create incident' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/incidents/:id
// Update an incident's status, assignedTo, or other fields.
// Body: { status?, assignedTo?, note? }
// ─────────────────────────────────────────────────────────────────────────────
router.patch('/:id', (req, res) => {
  const { status, assignedTo, note } = req.body;
  const { id } = req.params;

  const validStatuses = ['Active', 'Responding', 'Resolved'];
  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({ success: false, error: `status must be one of: ${validStatuses.join(', ')}` });
  }

  try {
    const db = getDb();
    const existing = db.prepare('SELECT id FROM incidents WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ success: false, error: 'Incident not found' });

    const now = new Date().toISOString();

    const update = db.transaction(() => {
      // Build dynamic SET clause based on what was provided
      const fields = [];
      const values = [];

      if (status) { fields.push('status = ?'); values.push(status); }
      if (assignedTo !== undefined) { fields.push('assigned_to = ?'); values.push(assignedTo); }

      if (fields.length > 0) {
        values.push(id);
        db.prepare(`UPDATE incidents SET ${fields.join(', ')} WHERE id = ?`).run(...values);
      }

      // Auto-log status changes
      if (status) {
        db.prepare('INSERT INTO incident_updates (incident_id, text, created_at) VALUES (?, ?, ?)')
          .run(id, `Status updated to: ${status}${assignedTo ? ` — assigned to ${assignedTo}` : ''}`, now);
      }

      // Log any manual note
      if (note && note.trim()) {
        db.prepare('INSERT INTO incident_updates (incident_id, text, created_at) VALUES (?, ?, ?)')
          .run(id, note.trim(), now);
      }
    });

    update();

    const incident = getFullIncident(db, id);
    broadcast('incident:updated', incident);

    res.json({ success: true, data: incident });
  } catch (err) {
    console.error('PATCH /incidents/:id error:', err);
    res.status(500).json({ success: false, error: 'Failed to update incident' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/incidents/:id/escalate
// Mark an incident as escalated to emergency services (911).
// ─────────────────────────────────────────────────────────────────────────────
router.post('/:id/escalate', (req, res) => {
  const { id } = req.params;
  const { escalatedBy = 'Admin' } = req.body;

  try {
    const db = getDb();
    const existing = db.prepare('SELECT id, status FROM incidents WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ success: false, error: 'Incident not found' });

    const now = new Date().toISOString();

    db.transaction(() => {
      // Move to Responding if still Active
      if (existing.status === 'Active') {
        db.prepare("UPDATE incidents SET status = 'Responding' WHERE id = ?").run(id);
      }
      db.prepare('INSERT INTO incident_updates (incident_id, text, created_at) VALUES (?, ?, ?)')
        .run(id, `Escalated to emergency services (911) by ${escalatedBy}.`, now);
    })();

    const incident = getFullIncident(db, id);
    broadcast('incident:escalated', incident);

    res.json({ success: true, data: incident });
  } catch (err) {
    console.error('POST /incidents/:id/escalate error:', err);
    res.status(500).json({ success: false, error: 'Failed to escalate incident' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/incidents/stats/summary
// Returns aggregate counts for the dashboard.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/stats/summary', (req, res) => {
  try {
    const db = getDb();
    const row = db.prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS active,
        SUM(CASE WHEN status = 'Responding' THEN 1 ELSE 0 END) AS responding,
        SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
        SUM(CASE WHEN type = 'Medical' THEN 1 ELSE 0 END) AS medical,
        SUM(CASE WHEN type = 'Fire' THEN 1 ELSE 0 END) AS fire,
        SUM(CASE WHEN type = 'Security' THEN 1 ELSE 0 END) AS security,
        SUM(CASE WHEN type = 'Other' THEN 1 ELSE 0 END) AS other,
        SUM(CASE WHEN severity = 'Critical' THEN 1 ELSE 0 END) AS critical,
        SUM(CASE WHEN source = 'voice' THEN 1 ELSE 0 END) AS voice_triggered
      FROM incidents
    `).get();

    res.json({ success: true, data: row });
  } catch (err) {
    console.error('GET /incidents/stats/summary error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch stats' });
  }
});

// ── Utility: generate next INC-XXX style ID ───────────────────────────────────
function generateId(db) {
  const last = db.prepare("SELECT id FROM incidents ORDER BY id DESC LIMIT 1").get();
  if (!last) return 'INC-001';
  const num = parseInt(last.id.replace('INC-', ''), 10) + 1;
  return 'INC-' + String(num).padStart(3, '0');
}

module.exports = router;

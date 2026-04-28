// db/database.js
// Sets up SQLite database with all tables and seeds mock data on first run.

const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'crisislink.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL'); // better concurrent read performance
    db.pragma('foreign_keys = ON');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    -- ── Incidents ────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS incidents (
      id            TEXT PRIMARY KEY,
      room          TEXT NOT NULL,
      type          TEXT NOT NULL CHECK(type IN ('Medical','Fire','Security','Other')),
      severity      TEXT NOT NULL CHECK(severity IN ('Critical','High','Moderate','Low')),
      description   TEXT NOT NULL,
      status        TEXT NOT NULL DEFAULT 'Active' CHECK(status IN ('Active','Responding','Resolved')),
      assigned_to   TEXT,
      ai_summary    TEXT,
      suggested_team TEXT,
      source        TEXT NOT NULL DEFAULT 'manual' CHECK(source IN ('manual','voice')),
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ── Incident activity log ────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS incident_updates (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      incident_id TEXT NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
      text        TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ── Staff users ──────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS staff (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL,
      role       TEXT NOT NULL DEFAULT 'staff' CHECK(role IN ('staff','admin')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ── Triggers to keep updated_at fresh ───────────────────────────────────
    CREATE TRIGGER IF NOT EXISTS incidents_updated_at
      AFTER UPDATE ON incidents
      BEGIN
        UPDATE incidents SET updated_at = datetime('now') WHERE id = NEW.id;
      END;
  `);

  seedMockData();
}

function seedMockData() {
  const count = db.prepare('SELECT COUNT(*) as c FROM incidents').get().c;
  if (count > 0) return; // already seeded

  const now = Date.now();

  const insertIncident = db.prepare(`
    INSERT INTO incidents (id, room, type, severity, description, status, assigned_to, ai_summary, suggested_team, source, created_at, updated_at)
    VALUES (@id, @room, @type, @severity, @description, @status, @assigned_to, @ai_summary, @suggested_team, @source, @created_at, @updated_at)
  `);

  const insertUpdate = db.prepare(`
    INSERT INTO incident_updates (incident_id, text, created_at)
    VALUES (@incident_id, @text, @created_at)
  `);

  const seedMany = db.transaction(() => {
    // INC-001
    insertIncident.run({
      id: 'INC-001', room: '204', type: 'Medical', severity: 'Critical',
      description: 'Guest reports chest pain and difficulty breathing.',
      status: 'Active', assigned_to: 'Security - John',
      ai_summary: 'Possible cardiac event. Immediate medical attention required.',
      suggested_team: 'Medical Team', source: 'manual',
      created_at: new Date(now - 4 * 60000).toISOString(),
      updated_at: new Date(now - 2 * 60000).toISOString(),
    });
    insertUpdate.run({ incident_id: 'INC-001', text: 'Incident reported by guest.', created_at: new Date(now - 4 * 60000).toISOString() });
    insertUpdate.run({ incident_id: 'INC-001', text: 'Staff acknowledged. En route to room 204.', created_at: new Date(now - 2 * 60000).toISOString() });

    // INC-002
    insertIncident.run({
      id: 'INC-002', room: '512', type: 'Security', severity: 'High',
      description: 'Suspicious individual near the fire exit on 5th floor.',
      status: 'Responding', assigned_to: 'Security - Maria',
      ai_summary: 'Potential security threat near emergency exit. Security deployment needed.',
      suggested_team: 'Security Team', source: 'manual',
      created_at: new Date(now - 12 * 60000).toISOString(),
      updated_at: new Date(now - 9 * 60000).toISOString(),
    });
    insertUpdate.run({ incident_id: 'INC-002', text: 'Incident reported by staff.', created_at: new Date(now - 12 * 60000).toISOString() });
    insertUpdate.run({ incident_id: 'INC-002', text: 'Security team dispatched.', created_at: new Date(now - 9 * 60000).toISOString() });

    // INC-003
    insertIncident.run({
      id: 'INC-003', room: '118', type: 'Fire', severity: 'Moderate',
      description: 'Smoke smell coming from kitchen area near room 118.',
      status: 'Resolved', assigned_to: 'Maintenance - Raj',
      ai_summary: 'Possible kitchen smoke. Maintenance and fire safety check required.',
      suggested_team: 'Maintenance', source: 'manual',
      created_at: new Date(now - 45 * 60000).toISOString(),
      updated_at: new Date(now - 35 * 60000).toISOString(),
    });
    insertUpdate.run({ incident_id: 'INC-003', text: 'Incident reported by guest.', created_at: new Date(now - 45 * 60000).toISOString() });
    insertUpdate.run({ incident_id: 'INC-003', text: 'Maintenance team inspected. False alarm — burnt food.', created_at: new Date(now - 40 * 60000).toISOString() });
    insertUpdate.run({ incident_id: 'INC-003', text: 'Incident resolved and logged.', created_at: new Date(now - 35 * 60000).toISOString() });
  });

  seedMany();
  console.log('✅ Database seeded with mock incidents');
}

module.exports = { getDb };

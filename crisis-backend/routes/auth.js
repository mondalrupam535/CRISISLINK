// routes/auth.js
// Simple session-free auth — just validates and echoes back a session token.
// For a hackathon this is sufficient; replace with JWT + bcrypt for production.

const express = require('express');
const { getDb } = require('../db/database');

const router = express.Router();

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/staff
// Staff login — any name is accepted (demo mode).
// Body: { name }
// ─────────────────────────────────────────────────────────────────────────────
router.post('/staff', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, error: 'name is required' });
  }

  try {
    const db = getDb();
    // Upsert staff member (log who's been accessing the system)
    db.prepare(`
      INSERT INTO staff (name, role) VALUES (?, 'staff')
    `).run(name.trim());

    res.json({
      success: true,
      data: { name: name.trim(), role: 'staff', token: `staff_${Date.now()}` },
    });
  } catch (err) {
    console.error('POST /auth/staff error:', err);
    res.status(500).json({ success: false, error: 'Login failed' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/admin
// Admin login — any password accepted in demo mode.
// Body: { password }
// ─────────────────────────────────────────────────────────────────────────────
router.post('/admin', (req, res) => {
  const { password } = req.body;
  if (!password || !password.trim()) {
    return res.status(400).json({ success: false, error: 'password is required' });
  }

  // TODO: Replace with real password check in production
  // e.g. bcrypt.compare(password, storedHash)
  res.json({
    success: true,
    data: { role: 'admin', token: `admin_${Date.now()}` },
  });
});

module.exports = router;

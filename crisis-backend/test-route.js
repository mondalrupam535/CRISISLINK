require('dotenv').config();

// Simulate what the POST /api/incidents route does
const { getDb } = require('./db/database');
const { classifyIncident } = require('./services/ai');

// Copy the EXACT generateId functions from routes/incidents.js to reproduce the bug
// First definition (line 13 in incidents.js) — gets OVERRIDDEN by second in real JS
function generateId_v1(db) {
  return 'INC-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
}

// Second definition (line 278) — this one WINS due to hoisting
function generateId_v2(db) {
  const last = db.prepare("SELECT id FROM incidents ORDER BY created_at DESC LIMIT 1").get();
  if (!last) return 'INC-001';
  const num = parseInt(last.id.replace('INC-', ''), 10) + 1;
  return 'INC-' + String(num).padStart(3, '0');
}

async function test() {
  const db = getDb();

  // Check what the last incident ID is
  const last = db.prepare("SELECT id FROM incidents ORDER BY created_at DESC LIMIT 1").get();
  console.log('Last incident in DB:', last);

  // Simulate generating ID twice (the bug in incidents.js)
  const outerID = generateId_v2(db);
  console.log('Outer ID (before transaction):', outerID);
  const innerID = generateId_v2(db);
  console.log('Inner ID (inside transaction):', innerID);
  console.log('IDs match?', outerID === innerID);

  // Test the classification
  console.log('\nRunning classify...');
  try {
    const result = await classifyIncident({ type: 'Fire', room: '301', description: 'Smoke smell', source: 'manual' });
    console.log('Classify OK:', result);
  } catch(e) {
    console.error('Classify FAILED:', e.message);
  }
}

test().catch(e => console.error('Test error:', e));

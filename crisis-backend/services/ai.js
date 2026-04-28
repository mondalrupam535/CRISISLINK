// services/ai.js
// AI classification service using Groq API.
// ─────────────────────────────────────────────────────────────────────────────
// SETUP: Add your Groq API key to .env as GROQ_API_KEY
// The rest is ready to go — just drop in the key and it works.
// ─────────────────────────────────────────────────────────────────────────────

require('dotenv').config();

const GROQ_API_KEY         = process.env.GROQ_API_KEY;
const GROQ_MODEL           = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';
const GROQ_FALLBACK_MODEL  = 'llama-3.1-8b-instant';
const AI_ENABLED           = GROQ_API_KEY && GROQ_API_KEY !== 'your_groq_key_here';

if (AI_ENABLED) {
  console.log(`🤖 Groq AI classification ENABLED (model: ${GROQ_MODEL})`);
} else {
  console.log('⚠️  Groq AI classification DISABLED — using rule-based fallback. Set GROQ_API_KEY in .env to enable.');
}

// ── Rule-based fallback (used when no API key is set) ─────────────────────────
const SEVERITY_MAP = { Medical: 'Critical', Fire: 'High', Security: 'High', Other: 'Moderate' };
const TEAM_MAP = {
  Medical: 'Medical Team',
  Fire: 'Fire Safety + Maintenance',
  Security: 'Security Team',
  Other: 'Duty Manager',
};

function fallbackClassify(type, room, description) {
  const severity      = SEVERITY_MAP[type] || 'Moderate';
  const suggestedTeam = TEAM_MAP[type] || 'Duty Manager';
  const aiSummary     = `${type} emergency reported in room ${room}. ${suggestedTeam} alerted. Severity: ${severity}. ${description ? 'Guest note: ' + description : ''}`.trim();
  return { severity, suggestedTeam, aiSummary };
}

// ── Groq AI classification ────────────────────────────────────────────────────
async function classifyWithGroq(type, room, description, source, model = GROQ_MODEL) {
  const prompt = `You are an emergency response AI for a hotel. Classify this incident and respond ONLY with valid JSON — no explanation, no markdown.

Incident details:
- Type: ${type}
- Room: ${room}
- Source: ${source === 'voice' ? 'Auto-detected scream/shout via microphone' : 'Manual guest report'}
- Description: ${description || 'No additional description provided'}

Respond with this exact JSON structure:
{
  "severity": "Critical" | "High" | "Moderate" | "Low",
  "suggestedTeam": "<team name>",
  "aiSummary": "<2-3 sentence summary with recommended immediate actions>"
}

Rules:
- Medical incidents are usually Critical or High
- Fire incidents are High unless confirmed minor
- Security threats are High
- Voice-detected screams should skew toward Critical
- suggestedTeam should be one of: Medical Team, Fire Safety + Maintenance, Security Team, Duty Manager, Medical Team + Security`;

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: 300,
      temperature: 0.1,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Groq API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content || '';

  // Strip markdown fences if present
  const clean = text.replace(/```json|```/g, '').trim();
  return JSON.parse(clean);
}

// ── Public classify function ──────────────────────────────────────────────────
/**
 * Classify an incident using Groq AI if available, otherwise rule-based fallback.
 * @returns {{ severity, suggestedTeam, aiSummary }}
 */
async function classifyIncident({ type, room, description = '', source = 'manual' }) {
  if (!AI_ENABLED) {
    return fallbackClassify(type, room, description);
  }

  try {
    const result = await classifyWithGroq(type, room, description, source);
    console.log(`🤖 Groq classified incident: severity=${result.severity}, team=${result.suggestedTeam}`);
    return result;
  } catch (err) {
    console.error('⚠️  Groq classification failed:', err.message);

    if (GROQ_MODEL !== GROQ_FALLBACK_MODEL) {
      try {
        console.log(`⚠️  Retrying Groq classification with fallback model ${GROQ_FALLBACK_MODEL}`);
        const result = await classifyWithGroq(type, room, description, source, GROQ_FALLBACK_MODEL);
        console.log(`🤖 Groq classified incident with fallback model: severity=${result.severity}, team=${result.suggestedTeam}`);
        return result;
      } catch (retryErr) {
        console.error('⚠️  Fallback Groq model also failed:', retryErr.message);
      }
    }

    return fallbackClassify(type, room, description);
  }
}

module.exports = { classifyIncident, AI_ENABLED };

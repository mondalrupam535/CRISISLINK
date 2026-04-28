# CrisisLink — Backend

Node.js + Express + SQLite + WebSockets backend for the CrisisLink Emergency Response System.

## Stack

| Layer | Tech |
|---|---|
| HTTP Server | Express 4 |
| Database | SQLite via better-sqlite3 |
| Real-time | WebSockets (ws library) |
| AI Classification | Claude API (plug-in ready) |

## Folder Structure

```
crisis-backend/
├── server.js                 # Entry point — starts HTTP + WS server
├── .env                      # Config (port, API key, CORS)
├── crisislink.db             # Auto-created SQLite file on first run
├── db/
│   └── database.js           # Schema setup, seeding, DB singleton
├── routes/
│   ├── incidents.js          # All incident CRUD endpoints
│   └── auth.js               # Staff + Admin login
├── services/
│   ├── ai.js                 # Claude AI classification (+ fallback)
│   └── websocket.js          # WS server + broadcast helper
└── middleware/
    └── errorHandler.js       # Global error + 404 handler
```

## Quick Start

```bash
cd crisis-backend
npm install
npm run dev      # dev mode with auto-reload
# or
npm start        # production
```

Server starts at: http://localhost:4000

## Environment Variables (.env)

```env
PORT=4000
FRONTEND_URL=http://localhost:3000
ANTHROPIC_API_KEY=your_api_key_here     # paste your key here
CLAUDE_MODEL=claude-sonnet-4-20250514
```

## Plugging in the Claude API Key

1. Open `.env`
2. Replace `your_api_key_here` with your actual Anthropic API key
3. Restart the server — AI classification activates automatically
4. If no key is set, a smart rule-based fallback is used (no crash)

## API Reference

### Incidents

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/incidents` | Get all incidents (newest first) |
| GET | `/api/incidents/:id` | Get single incident with activity log |
| POST | `/api/incidents` | Create incident (runs AI classification) |
| PATCH | `/api/incidents/:id` | Update status / assignedTo / add note |
| POST | `/api/incidents/:id/escalate` | Escalate to 911 |
| GET | `/api/incidents/stats/summary` | Aggregate counts for dashboard |

### Auth

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/staff` | Staff login — body: `{ name }` |
| POST | `/api/auth/admin` | Admin login — body: `{ password }` |

### WebSocket Events (ws://localhost:4000)

| Event | Triggered when |
|---|---|
| `incident:created` | New incident submitted |
| `incident:updated` | Status / assignee changed |
| `incident:escalated` | Admin escalated to 911 |

### Example: Create Incident

```bash
curl -X POST http://localhost:4000/api/incidents \
  -H "Content-Type: application/json" \
  -d '{"room":"204","type":"Medical","description":"Guest unconscious","source":"manual"}'
```

### Example: Update Status

```bash
curl -X PATCH http://localhost:4000/api/incidents/INC-001 \
  -H "Content-Type: application/json" \
  -d '{"status":"Responding","assignedTo":"John - Security"}'
```

## Database

SQLite file (`crisislink.db`) is auto-created in the project root on first run.
Three mock incidents are seeded automatically.

Tables:
- `incidents` — main incident records
- `incident_updates` — activity log per incident (FK → incidents)
- `staff` — tracks who has logged in

## Frontend Integration

The frontend needs two env vars (create `crisis-frontend/.env`):

```env
REACT_APP_API_URL=http://localhost:4000/api
REACT_APP_WS_URL=ws://localhost:4000
```

Run both simultaneously:
```bash
# Terminal 1
cd crisis-backend && npm run dev

# Terminal 2
cd crisis-frontend && npm start
```

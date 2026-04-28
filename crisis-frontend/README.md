# CrisisLink — Frontend

Emergency Response System for Hospitality | Hackathon Project

## Pages
- `/` — Home / Landing page with live stats
- `/sos` — Guest SOS page (scan QR from room)
- `/staff` — Staff Dashboard (login with any name)
- `/admin` — Admin Command Center (login with any password)

## Quick Start

```bash
npm install
npm start
```

Opens at http://localhost:3000

## Demo Flow
1. Go to `/sos?room=204` → report a Medical Emergency
2. Go to `/staff` → see it appear live, acknowledge it
3. Go to `/admin` → escalate, resolve, view reports

## Notes
- All data is in-memory (resets on refresh) — ready for backend integration
- QR code URL format: `yoursite.com/sos?room=ROOM_NUMBER`
- AI classification is mocked — plug in Claude API key in backend

// server.js
// CrisisLink Backend — Entry point
// Starts Express HTTP server + WebSocket server.

require('dotenv').config();

const http = require('http');
const express = require('express');
const cors = require('cors');

const { initWebSocket } = require('./services/websocket');
const { getDb } = require('./db/database');
const incidentsRouter = require('./routes/incidents');
const authRouter = require('./routes/auth');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const PORT = process.env.PORT || 4000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

// ── Express app ───────────────────────────────────────────────────────────────
const app = express();

app.use(cors({
  origin: [FRONTEND_URL, 'http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:3001', 'http://127.0.0.1:3001'],
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'CrisisLink API', timestamp: new Date().toISOString() });
});

// ── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/incidents', incidentsRouter);
app.use('/api/auth', authRouter);

// ── 404 + global error handler ────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── HTTP + WebSocket server ───────────────────────────────────────────────────
const server = http.createServer(app);
initWebSocket(server);

// ── Init DB then start listening ──────────────────────────────────────────────
getDb(); // triggers schema creation + seed

server.listen(PORT, () => {
  console.log('');
  console.log('🚨 ─────────────────────────────────────────');
  console.log('   CrisisLink Backend is running!');
  console.log(`   REST API  → http://localhost:${PORT}/api`);
  console.log(`   WebSocket → ws://localhost:${PORT}`);
  console.log(`   Health    → http://localhost:${PORT}/health`);
  console.log('─────────────────────────────────────────────');
  console.log('');
});

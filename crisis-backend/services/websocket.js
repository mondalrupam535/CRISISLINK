// services/websocket.js
// Manages the WebSocket server and broadcasts events to all connected clients.

const { WebSocketServer, WebSocket } = require('ws');

let wss = null;

/**
 * Attach the WebSocket server to an existing HTTP server.
 * Call this once from server.js after creating the HTTP server.
 */
function initWebSocket(httpServer) {
  wss = new WebSocketServer({ server: httpServer });

  wss.on('connection', (ws, req) => {
    const ip = req.socket.remoteAddress;
    console.log(`🔌 WS client connected [${ip}] — total: ${wss.clients.size}`);

    // Send a welcome ping so the client knows it's connected
    ws.send(JSON.stringify({ type: 'connected', message: 'CrisisLink real-time connected' }));

    ws.on('close', () => {
      console.log(`🔌 WS client disconnected — total: ${wss.clients.size}`);
    });

    ws.on('error', (err) => {
      console.error('WS error:', err.message);
    });
  });

  console.log('✅ WebSocket server ready');
}

/**
 * Broadcast a JSON event to ALL connected WebSocket clients.
 * @param {string} type   - Event type e.g. 'incident:created'
 * @param {object} payload - Data to send along with the event
 */
function broadcast(type, payload) {
  if (!wss) return;
  const message = JSON.stringify({ type, payload, timestamp: new Date().toISOString() });
  let sent = 0;
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
      sent++;
    }
  });
  console.log(`📡 Broadcast [${type}] → ${sent} client(s)`);
}

module.exports = { initWebSocket, broadcast };

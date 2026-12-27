import http from 'node:http';
import { createApp } from './app.js';
import { findSessionById } from './services/authService.js';
import { createRawWebSocketServer } from './websocket/wsServer.js';
import { createYjsWebSocketServer } from './websocket/yjsServer.js';

const PORT = process.env.PORT || 5001;
const app = createApp();

// Create a shared HTTP server for Express REST + WebSocket upgrades.
const httpServer = http.createServer(app);
const rawWss = createRawWebSocketServer();
const yjsWss = createYjsWebSocketServer();

httpServer.on('upgrade', async (request, socket, head) => {
  // Without this listener, a connection dropped during the login check would crash the server.
  socket.on('error', () => socket.destroy());

  try {
    const { pathname, searchParams } = new URL(request.url, 'http://localhost');
    const session = await findSessionById(searchParams.get('session'));

    if (session && pathname === '/ws') {
      rawWss.handleUpgrade(request, socket, head, (ws) => {
        rawWss.emit('connection', ws, request);
      });
    } else if (session && pathname.startsWith('/yjs')) {
      yjsWss.handleUpgrade(request, socket, head, (ws) => {
        yjsWss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  } catch (err) {
    console.error('[WS] Connection refused:', err.message);
    socket.destroy();
  }
});

httpServer.listen(PORT, () => {
  console.log(`CodeSync server listening on http://localhost:${PORT}`);
  console.log(`Yjs collaboration WebSocket ready at ws://localhost:${PORT}/yjs`);
});

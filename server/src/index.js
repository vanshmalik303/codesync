import http from 'node:http';
import { createApp } from './app.js';
import { createRawWebSocketServer } from './websocket/wsServer.js';
import { createYjsWebSocketServer } from './websocket/yjsServer.js';

const PORT = process.env.PORT || 5001;
const app = createApp();

// Create a shared HTTP server for Express REST + WebSocket upgrades.
const httpServer = http.createServer(app);
const rawWss = createRawWebSocketServer();
const yjsWss = createYjsWebSocketServer();

httpServer.on('upgrade', (request, socket, head) => {
  const pathname = (request.url || '/').split('?')[0];

  if (pathname === '/ws') {
    rawWss.handleUpgrade(request, socket, head, (ws) => {
      rawWss.emit('connection', ws, request);
    });
    return;
  }

  if (pathname.startsWith('/yjs')) {
    yjsWss.handleUpgrade(request, socket, head, (ws) => {
      yjsWss.emit('connection', ws, request);
    });
    return;
  }

  socket.destroy();
});

httpServer.listen(PORT, () => {
  console.log(`CodeSync server listening on http://localhost:${PORT}`);
  console.log(`Yjs collaboration WebSocket ready at ws://localhost:${PORT}/yjs`);
});

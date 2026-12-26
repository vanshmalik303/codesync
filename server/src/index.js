import http from 'node:http';
import express from 'express';
import cors from 'cors';
import workspaceRoutes from './routes/workspaceRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createRawWebSocketServer } from './websocket/wsServer.js';
import { createYjsWebSocketServer } from './websocket/yjsServer.js';

const app = express();
const PORT = process.env.PORT || 5001;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Allow the Vite dev frontend to call this API across origins.
app.use(cors({ origin: CLIENT_URL }));

// Parse incoming JSON request bodies into req.body.
app.use(express.json());

// Health-check endpoint used to verify the server is up and responding.
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      service: 'codesync-server',
      timestamp: new Date().toISOString(),
    },
  });
});

// Workspace & file REST endpoints.
app.use('/api/workspaces', workspaceRoutes);

// Catch unknown routes and forward all errors to the central error handler.
app.use(notFoundHandler);
app.use(errorHandler);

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

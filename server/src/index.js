import http from 'node:http';
import express from 'express';
import cors from 'cors';
import workspaceRoutes from './routes/workspaceRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { attachWebSocketServer } from './websocket/wsServer.js';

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

// Create a shared HTTP server so Express and WebSockets share the same port.
const httpServer = http.createServer(app);
attachWebSocketServer(httpServer);

httpServer.listen(PORT, () => {
  console.log(`CodeSync server listening on http://localhost:${PORT}`);
  console.log(`WebSocket endpoint ready at ws://localhost:${PORT}/ws`);
});

import express from 'express';
import cors from 'cors';
import workspaceRoutes from './routes/workspaceRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

/**
 * Builds and configures the Express application without binding to a port,
 * allowing both index.js and Supertest integration tests to share the exact same app.
 */
export function createApp() {
  const app = express();
  const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

  app.use(cors({ origin: CLIENT_URL }));
  app.use(express.json());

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

  app.use('/api/workspaces', workspaceRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

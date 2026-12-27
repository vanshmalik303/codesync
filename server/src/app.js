import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import workspaceRoutes from './routes/workspaceRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requireLogin } from './middleware/requireLogin.js';

function parseAllowedOrigins() {
  const raw = process.env.CLIENT_URL || 'http://localhost:5173';
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

/**
 * Builds and configures the Express application without binding to a port,
 * allowing both index.js and Supertest integration tests to share the exact same app.
 */
export function createApp() {
  const app = express();
  const allowedOrigins = parseAllowedOrigins();

  app.use(
    cors({
      origin(origin, callback) {
        // Allow non-browser tools (e.g. curl, server-to-server) with no Origin header,
        // or browser requests from explicitly configured origins.
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin "${origin}" is not allowed by CORS.`));
      },
      allowedHeaders: ['Content-Type', 'x-workspace-key'],
    })
  );

  // Importing a folder sends many files at once, so only this route accepts more data.
  app.use(
    '/api/workspaces/:workspaceId/files/import',
    requireLogin,
    express.json({ limit: '5mb' })
  );

  // Enforce a basic JSON body size limit to guard against oversized payloads.
  app.use(express.json({ limit: '100kb' }));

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

  app.use('/api/auth', authRoutes);
  app.use('/api/workspaces', requireLogin, workspaceRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

import express from 'express';
import workspaceRoutes from './routes/workspaceRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 5001;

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

app.listen(PORT, () => {
  console.log(`CodeSync server listening on http://localhost:${PORT}`);
});

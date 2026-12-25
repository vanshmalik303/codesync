import express from 'express';

const app = express();
const PORT = process.env.PORT || 5001;

// Health-check endpoint used to verify the server is up and responding.
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'codesync-server',
    timestamp: new Date().toISOString(),
  });
});

app.listen(PORT, () => {
  console.log(`CodeSync server listening on http://localhost:${PORT}`);
});

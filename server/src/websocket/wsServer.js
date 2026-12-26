import { WebSocket, WebSocketServer } from 'ws';

/**
 * Attaches a WebSocket server to the existing Node HTTP server.
 * Both Express REST routes and WebSocket upgrades share the same port.
 */
export function attachWebSocketServer(httpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    console.log(`[WS] Client connected (total: ${wss.clients.size})`);

    ws.send(
      JSON.stringify({
        type: 'system',
        message: 'Connected to CodeSync WebSocket server.',
        timestamp: new Date().toISOString(),
      })
    );

    ws.on('message', (rawData) => {
      let parsed;
      try {
        parsed = JSON.parse(rawData.toString());
      } catch {
        // Never crash on malformed client data; notify only the sender.
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: 'error',
              message: 'Invalid JSON payload.',
              timestamp: new Date().toISOString(),
            })
          );
        }
        return;
      }

      const outgoing = JSON.stringify({
        type: 'broadcast',
        payload: parsed,
        timestamp: new Date().toISOString(),
      });

      // Broadcast to every currently open client.
      for (const client of wss.clients) {
        if (client.readyState === WebSocket.OPEN) {
          client.send(outgoing);
        }
      }
    });

    ws.on('close', (code) => {
      console.log(
        `[WS] Client disconnected (code: ${code}, remaining: ${wss.clients.size})`
      );
    });

    ws.on('error', (err) => {
      console.error('[WS] Socket error:', err.message);
    });
  });

  return wss;
}

import http from 'node:http';
import { afterEach, expect, it, vi } from 'vitest';
import { WebSocket } from 'ws';
import * as Y from 'yjs';

vi.mock('../src/websocket/yjsPersistence.js', () => ({
  parseRoomName: () => ({ workspaceId: 'ws', fileId: 'file' }),
  // Slow key check, like a cold production database.
  authorizeYjsRoom: () =>
    new Promise((resolve) => setTimeout(() => resolve(true), 200)),
  loadOrInitializeYDoc: async () => new Y.Doc(),
  persistYDoc: async () => {},
}));

const { createYjsWebSocketServer } = await import(
  '../src/websocket/yjsServer.js'
);

const SYNC_STEP_1 = new Uint8Array([0, 0, 1, 0]);
let server;
let client;

afterEach(() => {
  client?.terminate();
  server?.close();
});

it('answers a sync request sent while the access key is still being checked', async () => {
  const wss = createYjsWebSocketServer();
  server = http.createServer();
  server.on('upgrade', (req, socket, head) =>
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req))
  );
  await new Promise((resolve) => server.listen(0, resolve));

  client = new WebSocket(`ws://localhost:${server.address().port}/yjs/ws:file`);
  const gotSyncStep2 = new Promise((resolve) => {
    client.on('message', (data) => {
      if (data[0] === 0 && data[1] === 1) resolve(true);
    });
  });
  client.on('open', () => client.send(SYNC_STEP_1));

  const timeout = new Promise((resolve) => setTimeout(() => resolve(false), 1500));
  expect(await Promise.race([gotSyncStep2, timeout])).toBe(true);
});

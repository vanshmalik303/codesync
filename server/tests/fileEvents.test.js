import http from 'node:http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { WebSocket } from 'ws';

const newFile = { id: 'f1', name: 'app.js', language: 'javascript', content: 'secret' };

// These tests do not need a database.
vi.mock('../src/lib/prisma.js', () => ({ default: {} }));

vi.mock('../src/middleware/requireLogin.js', () => ({
  SESSION_COOKIE: 'codesync_session',
  requireLogin: (req, res, next) => next(),
}));

vi.mock('../src/services/workspaceService.js', () => ({
  createWorkspace: async () => ({}),
  getWorkspaceById: async () => ({}),
  createFile: async () => newFile,
  updateFile: async () => newFile,
  deleteFile: async () => ({ deletedId: 'f1' }),
  ensureWorkspaceAuthorized: async (workspaceId, accessKey) => {
    if (accessKey !== 'good-key') throw new Error('Wrong key.');
  },
}));

const { createApp } = await import('../src/app.js');
const { createRawWebSocketServer } = await import(
  '../src/websocket/wsServer.js'
);

let server;
let client;

/** Joins workspace "w1" and collects every message the server sends. */
function join(accessKey) {
  const messages = [];
  client = new WebSocket(`ws://localhost:${server.address().port}/ws`);
  client.on('message', (data) => messages.push(JSON.parse(data.toString())));
  client.on('open', () => {
    const payload = { workspaceId: 'w1', accessKey };
    client.send(JSON.stringify({ type: 'join', payload }));
  });
  return messages;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Live file list', () => {
  beforeEach(async () => {
    server = http.createServer(createApp());
    const wss = createRawWebSocketServer();
    server.on('upgrade', (req, socket, head) =>
      wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req))
    );
    await new Promise((resolve) => server.listen(0, resolve));
  });

  afterEach(() => {
    client.terminate();
    server.close();
  });

  it('tells people in the workspace about new and deleted files', async () => {
    const messages = join('good-key');
    await wait(200);

    await request(server).post('/api/workspaces/w1/files').send({ name: 'app.js' });
    await request(server).delete('/api/workspaces/w1/files/f1');
    await request(server).post('/api/workspaces/other/files').send({ name: 'x.js' });
    await wait(100);

    const fileMessages = messages.filter((m) => m.type.startsWith('file-'));
    expect(fileMessages).toHaveLength(2);
    expect(fileMessages[0].type).toBe('file-created');
    expect(fileMessages[0].payload.name).toBe('app.js');
    expect(fileMessages[0].payload.content).toBeUndefined();
    expect(fileMessages[1].type).toBe('file-deleted');
  });

  it('sends nothing to someone with the wrong key', async () => {
    const messages = join('wrong-key');
    await wait(200);
    await request(server).post('/api/workspaces/w1/files').send({ name: 'app.js' });
    await wait(100);

    expect(messages.some((m) => m.type.startsWith('file-'))).toBe(false);
  });
});

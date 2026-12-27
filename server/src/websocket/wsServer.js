import { WebSocket, WebSocketServer } from 'ws';
import { ensureWorkspaceAuthorized } from '../services/workspaceService.js';
import {
  getRoomMembers,
  getRoomStats,
  isClientInRoom,
  isValidWorkspaceId,
  joinRoom,
  leaveRoom,
  removeClientFromAllRooms,
} from './roomManager.js';

function sendJson(ws, data) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

export function broadcastToRoom(workspaceId, data) {
  const serialized = JSON.stringify(data);
  const members = getRoomMembers(workspaceId);

  for (const client of members) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(serialized);
    }
  }
}

async function handleMessage(ws, rawData) {
  let message;
  try {
    message = JSON.parse(rawData.toString());
  } catch {
    sendJson(ws, {
      type: 'error',
      payload: { message: 'Invalid JSON payload.' },
    });
    return;
  }

  if (!message || typeof message !== 'object' || typeof message.type !== 'string') {
    sendJson(ws, {
      type: 'error',
      payload: { message: 'Message must include a string "type" field.' },
    });
    return;
  }

  const { type, payload = {} } = message;

  if (type === 'join') {
    if (!isValidWorkspaceId(payload?.workspaceId)) {
      sendJson(ws, {
        type: 'error',
        payload: { message: 'Valid payload.workspaceId is required to join.' },
      });
      return;
    }

    try {
      await ensureWorkspaceAuthorized(payload.workspaceId, payload.accessKey);
    } catch {
      // The browser reconnects by itself, so a short database problem fixes itself.
      ws.close(1008, 'Could not join this workspace.');
      return;
    }
    // The person may have left while we were checking their key.
    if (ws.readyState !== WebSocket.OPEN) return;

    const result = joinRoom(ws, payload.workspaceId);
    console.log(
      `[WS] Client joined room "${result.workspaceId}" (members: ${result.memberCount})`
    );
    sendJson(ws, {
      type: 'joined',
      payload: result,
    });
    return;
  }

  if (type === 'leave') {
    if (!isValidWorkspaceId(payload?.workspaceId)) {
      sendJson(ws, {
        type: 'error',
        payload: { message: 'Valid payload.workspaceId is required to leave.' },
      });
      return;
    }

    const result = leaveRoom(ws, payload.workspaceId);
    console.log(
      `[WS] Client left room "${result.workspaceId}" (members: ${result.memberCount})`
    );
    sendJson(ws, {
      type: 'left',
      payload: result,
    });
    return;
  }

  if (type === 'message') {
    const workspaceId = payload?.workspaceId;
    if (!isValidWorkspaceId(workspaceId)) {
      sendJson(ws, {
        type: 'error',
        payload: { message: 'Valid payload.workspaceId is required.' },
      });
      return;
    }

    if (!isClientInRoom(ws, workspaceId)) {
      sendJson(ws, {
        type: 'error',
        payload: {
          message: `Join room "${workspaceId}" before sending messages.`,
        },
      });
      return;
    }

    broadcastToRoom(workspaceId, {
      type: 'message',
      payload: {
        workspaceId: workspaceId.trim(),
        text: payload.text ?? '',
        timestamp: new Date().toISOString(),
      },
    });
    return;
  }

  sendJson(ws, {
    type: 'error',
    payload: { message: `Unsupported message type "${type}".` },
  });
}

/**
 * Creates the WebSocketServer that tells people about file list changes.
 */
export function createRawWebSocketServer() {
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 64 * 1024, // 64 KB cap per test message
  });

  wss.on('connection', (ws) => {
    console.log(`[WS] Client connected (total sockets: ${wss.clients.size})`);

    sendJson(ws, {
      type: 'system',
      payload: { message: 'Connected to CodeSync WebSocket server.' },
    });

    ws.on('message', (rawData) => {
      handleMessage(ws, rawData);
    });

    ws.on('close', (code) => {
      const leftRooms = removeClientFromAllRooms(ws);
      const stats = getRoomStats();
      console.log(
        `[WS] Client disconnected (code: ${code}, leftRooms: [${leftRooms.join(', ')}], activeRooms: ${stats.roomCount})`
      );
    });

    ws.on('error', (err) => {
      console.error('[WS] Socket error:', err.message);
    });
  });

  return wss;
}

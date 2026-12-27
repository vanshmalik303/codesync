import { WebSocket, WebSocketServer } from 'ws';
import * as syncProtocol from 'y-protocols/sync';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';
import {
  authorizeYjsRoom,
  loadOrInitializeYDoc,
  parseRoomName,
  persistYDoc,
} from './yjsPersistence.js';

const MESSAGE_SYNC = 0;
const MESSAGE_AWARENESS = 1;
const SAVE_DEBOUNCE_MS = 1000;

// Active rooms in memory: Map<roomName, Y.Doc>
const docs = new Map();
// In-flight DB load promises to prevent concurrent initialization races.
const loadingDocs = new Map();
// Connected sockets per doc: Map<Y.Doc, Set<WebSocket>>
const docConnections = new Map();
// Debounced persistence timers: Map<roomName, NodeJS.Timeout>
const saveTimers = new Map();

function sendBinary(ws, data) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(data, (err) => {
      if (err) console.error('[YJS] Send error:', err.message);
    });
  }
}

function schedulePersist(roomName, doc) {
  const existingTimer = saveTimers.get(roomName);
  if (existingTimer) {
    clearTimeout(existingTimer);
  }

  const timer = setTimeout(() => {
    saveTimers.delete(roomName);
    persistYDoc(roomName, doc);
  }, SAVE_DEBOUNCE_MS);

  saveTimers.set(roomName, timer);
}

async function getOrLoadDoc(roomName) {
  const existing = docs.get(roomName);
  if (existing) return existing;

  // Share a single in-flight Promise if two clients connect simultaneously.
  if (loadingDocs.has(roomName)) {
    return loadingDocs.get(roomName);
  }

  const loadPromise = (async () => {
    const doc = await loadOrInitializeYDoc(roomName);
    if (!doc) return null;

    const awareness = new awarenessProtocol.Awareness(doc);
    doc.awareness = awareness;
    docConnections.set(doc, new Set());

    doc.on('update', (update, origin) => {
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, MESSAGE_SYNC);
      syncProtocol.writeUpdate(encoder, update);
      const message = encoding.toUint8Array(encoder);

      const conns = docConnections.get(doc);
      if (conns) {
        for (const conn of conns) {
          if (conn !== origin) {
            sendBinary(conn, message);
          }
        }
      }

      // Persist changes to PostgreSQL on a debounce timer.
      schedulePersist(roomName, doc);
    });

    awareness.on('update', ({ added, updated, removed }, origin) => {
      const changedClients = added.concat(updated, removed);
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, MESSAGE_AWARENESS);
      encoding.writeVarUint8Array(
        encoder,
        awarenessProtocol.encodeAwarenessUpdate(awareness, changedClients)
      );
      const message = encoding.toUint8Array(encoder);

      const conns = docConnections.get(doc);
      if (!conns) return;
      for (const conn of conns) {
        if (conn !== origin) {
          sendBinary(conn, message);
        }
      }
    });

    docs.set(roomName, doc);
    return doc;
  })();

  loadingDocs.set(roomName, loadPromise);
  try {
    return await loadPromise;
  } finally {
    loadingDocs.delete(roomName);
  }
}

function processBinaryMessage(ws, doc, rawData) {
  try {
    const message = new Uint8Array(rawData);
    const decoder = decoding.createDecoder(message);
    const messageType = decoding.readVarUint(decoder);

    if (messageType === MESSAGE_SYNC) {
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, MESSAGE_SYNC);
      syncProtocol.readSyncMessage(decoder, encoder, doc, ws);
      if (encoding.length(encoder) > 1) {
        sendBinary(ws, encoding.toUint8Array(encoder));
      }
    } else if (messageType === MESSAGE_AWARENESS) {
      awarenessProtocol.applyAwarenessUpdate(
        doc.awareness,
        decoding.readVarUint8Array(decoder),
        ws
      );
    }
  } catch (err) {
    console.error('[YJS] Failed to process binary message:', err.message);
  }
}

async function handleYjsConnection(ws, roomName) {
  // Buffer early client messages arriving while PostgreSQL is loading the doc.
  const pendingMessages = [];
  let doc = null;
  let isClosed = false;

  const earlyMessageHandler = (rawData) => {
    if (doc) {
      processBinaryMessage(ws, doc, rawData);
    } else {
      pendingMessages.push(rawData);
    }
  };

  ws.on('message', earlyMessageHandler);
  ws.on('close', () => {
    isClosed = true;
  });
  ws.on('error', (err) => {
    console.error('[YJS] Socket error:', err.message);
  });

  try {
    doc = await getOrLoadDoc(roomName);
  } catch (err) {
    console.error(`[YJS] Error loading room "${roomName}":`, err.message);
    ws.close(1011, 'Failed to load collaborative document.');
    return;
  }

  if (!doc) {
    ws.close(1008, 'File not found in workspace.');
    return;
  }

  if (isClosed) {
    return;
  }

  const conns = docConnections.get(doc);
  conns.add(ws);

  const controlledAwarenessIds = new Set();
  const trackAwareness = ({ added, updated, removed }, origin) => {
    if (origin !== ws) return;
    for (const id of added) controlledAwarenessIds.add(id);
    for (const id of updated) controlledAwarenessIds.add(id);
    for (const id of removed) controlledAwarenessIds.delete(id);
  };
  doc.awareness.on('update', trackAwareness);

  // Send Sync Step 1 using the PostgreSQL-restored Y.Doc.
  const syncEncoder = encoding.createEncoder();
  encoding.writeVarUint(syncEncoder, MESSAGE_SYNC);
  syncProtocol.writeSyncStep1(syncEncoder, doc);
  sendBinary(ws, encoding.toUint8Array(syncEncoder));

  const awarenessStates = doc.awareness.getStates();
  if (awarenessStates.size > 0) {
    const awarenessEncoder = encoding.createEncoder();
    encoding.writeVarUint(awarenessEncoder, MESSAGE_AWARENESS);
    encoding.writeVarUint8Array(
      awarenessEncoder,
      awarenessProtocol.encodeAwarenessUpdate(
        doc.awareness,
        Array.from(awarenessStates.keys())
      )
    );
    sendBinary(ws, encoding.toUint8Array(awarenessEncoder));
  }

  // Replay any buffered messages that arrived during DB load.
  for (const buffered of pendingMessages) {
    processBinaryMessage(ws, doc, buffered);
  }
  pendingMessages.length = 0;

  ws.on('close', async () => {
    conns.delete(ws);
    doc.awareness.off('update', trackAwareness);

    if (controlledAwarenessIds.size > 0) {
      awarenessProtocol.removeAwarenessStates(
        doc.awareness,
        Array.from(controlledAwarenessIds),
        null
      );
    }

    if (conns.size === 0) {
      const pendingTimer = saveTimers.get(roomName);
      if (pendingTimer) {
        clearTimeout(pendingTimer);
        saveTimers.delete(roomName);
      }

      // Flush final Y.Doc state to PostgreSQL before destroying in-memory doc.
      await persistYDoc(roomName, doc);

      // Only destroy if no new client reconnected while persisting.
      if (conns.size === 0) {
        doc.awareness.destroy();
        doc.destroy();
        docConnections.delete(doc);
        docs.delete(roomName);
      }
    }
  });
}

/**
 * Creates a WebSocketServer in noServer mode for Yjs document synchronization.
 */
export function createYjsWebSocketServer() {
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 1024 * 1024, // 1 MB cap per WebSocket frame
  });

  wss.on('connection', async (ws, req) => {
    const parsedUrl = new URL(req.url || '/', 'http://localhost');
    const rawRoom = parsedUrl.pathname.replace(/^\/yjs\/?/, '');
    const roomName = decodeURIComponent(rawRoom || '').trim();
    const accessKey = parsedUrl.searchParams.get('key') || '';

    if (!parseRoomName(roomName)) {
      ws.close(1008, 'Invalid document room name. Expected workspaceId:fileId.');
      return;
    }

    // Hold incoming frames: the client sends its only sync request before this check ends.
    ws.pause();
    try {
      const authorized = await authorizeYjsRoom(roomName, accessKey);
      if (!authorized) {
        ws.close(1008, 'Unauthorized workspace access.');
        return;
      }
    } catch {
      ws.close(1011, 'Authorization check failed.');
      return;
    } finally {
      ws.resume();
    }

    handleYjsConnection(ws, roomName);
  });

  return wss;
}

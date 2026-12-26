import { WebSocket, WebSocketServer } from 'ws';
import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';

const MESSAGE_SYNC = 0;
const MESSAGE_AWARENESS = 1;

// In-memory Y.Doc store per room (workspaceId:fileId).
// Temporary until persistent Yjs snapshots/updates are added in a later task.
const docs = new Map();
const docConnections = new Map();

function sendBinary(ws, data) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(data, (err) => {
      if (err) console.error('[YJS] Send error:', err.message);
    });
  }
}

function getOrCreateDoc(roomName) {
  let doc = docs.get(roomName);
  if (doc) return doc;

  doc = new Y.Doc();
  const awareness = new awarenessProtocol.Awareness(doc);
  doc.awareness = awareness;

  docConnections.set(doc, new Set());

  doc.on('update', (update, origin) => {
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, MESSAGE_SYNC);
    syncProtocol.writeUpdate(encoder, update);
    const message = encoding.toUint8Array(encoder);

    const conns = docConnections.get(doc);
    if (!conns) return;
    for (const conn of conns) {
      if (conn !== origin) {
        sendBinary(conn, message);
      }
    }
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
}

function handleYjsConnection(ws, roomName) {
  const doc = getOrCreateDoc(roomName);
  const conns = docConnections.get(doc);
  conns.add(ws);

  const controlledAwarenessIds = new Set();

  doc.awareness.on('update', ({ added, updated, removed }, origin) => {
    if (origin !== ws) return;
    for (const id of added) controlledAwarenessIds.add(id);
    for (const id of updated) controlledAwarenessIds.add(id);
    for (const id of removed) controlledAwarenessIds.delete(id);
  });

  // Start initial Yjs sync handshake (Sync Step 1).
  const syncEncoder = encoding.createEncoder();
  encoding.writeVarUint(syncEncoder, MESSAGE_SYNC);
  syncProtocol.writeSyncStep1(syncEncoder, doc);
  sendBinary(ws, encoding.toUint8Array(syncEncoder));

  // Send existing awareness states (cursors/presence) if any clients are active.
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

  ws.on('message', (rawData) => {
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
  });

  ws.on('close', () => {
    conns.delete(ws);

    if (controlledAwarenessIds.size > 0) {
      awarenessProtocol.removeAwarenessStates(
        doc.awareness,
        Array.from(controlledAwarenessIds),
        null
      );
    }

    if (conns.size === 0) {
      doc.awareness.destroy();
      doc.destroy();
      docConnections.delete(doc);
      docs.delete(roomName);
    }
  });

  ws.on('error', (err) => {
    console.error('[YJS] Socket error:', err.message);
  });
}

/**
 * Creates a WebSocketServer in noServer mode for Yjs document synchronization.
 */
export function createYjsWebSocketServer() {
  const wss = new WebSocketServer({ noServer: true });

  wss.on('connection', (ws, req) => {
    const urlPath = req.url || '/';
    const rawRoom = urlPath.replace(/^\/yjs\/?/, '').split('?')[0];
    const roomName = decodeURIComponent(rawRoom || '').trim();

    if (!roomName) {
      ws.close(1008, 'Missing document room name.');
      return;
    }

    handleYjsConnection(ws, roomName);
  });

  return wss;
}

import * as Y from 'yjs';
import prisma from '../lib/prisma.js';
import { verifyAccessKey } from '../utils/accessKey.js';

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,100}$/;

/**
 * Room names follow the format "<workspaceId>:<fileId>".
 */
export function parseRoomName(roomName) {
  if (typeof roomName !== 'string') return null;
  const colonIndex = roomName.indexOf(':');
  if (colonIndex <= 0 || colonIndex === roomName.length - 1) {
    return null;
  }

  const workspaceId = roomName.slice(0, colonIndex).trim();
  const fileId = roomName.slice(colonIndex + 1).trim();
  if (!SAFE_ID_REGEX.test(workspaceId) || !SAFE_ID_REGEX.test(fileId)) {
    return null;
  }

  return { workspaceId, fileId };
}

/**
 * Verifies the provided workspace access key against the stored hash.
 */
export async function authorizeYjsRoom(roomName, accessKey) {
  const parsed = parseRoomName(roomName);
  if (!parsed) return false;

  const workspace = await prisma.workspace.findUnique({
    where: { id: parsed.workspaceId },
    select: { accessKeyHash: true },
  });

  if (!workspace) return false;
  return verifyAccessKey(accessKey, workspace.accessKeyHash);
}

/**
 * Loads an existing CollaborativeDocument from PostgreSQL, or initializes
 * one from File.content the first time a file is opened collaboratively.
 * Returns null if the file does not exist or does not belong to workspaceId.
 */
export async function loadOrInitializeYDoc(roomName) {
  const parsed = parseRoomName(roomName);
  if (!parsed) return null;

  const { workspaceId, fileId } = parsed;

  const file = await prisma.file.findFirst({
    where: { id: fileId, workspaceId },
    include: { collaborativeDocument: true },
  });

  if (!file) {
    return null;
  }

  const doc = new Y.Doc();

  if (file.collaborativeDocument?.state) {
    Y.applyUpdate(doc, new Uint8Array(file.collaborativeDocument.state));
  } else {
    // First collaborative open: seed Y.Text once from File.content on the server.
    if (file.content) {
      doc.getText('monaco').insert(0, file.content);
    }
    const initialState = Buffer.from(Y.encodeStateAsUpdate(doc));
    await prisma.collaborativeDocument.upsert({
      where: { fileId: file.id },
      create: { fileId: file.id, state: initialState },
      update: { state: initialState },
    });
  }

  return doc;
}

/**
 * Persists the full Y.Doc binary state and mirrors plain text to File.content.
 */
export async function persistYDoc(roomName, doc) {
  const parsed = parseRoomName(roomName);
  if (!parsed) return;

  const { workspaceId, fileId } = parsed;
  const encodedState = Buffer.from(Y.encodeStateAsUpdate(doc));
  const plainText = doc.getText('monaco').toString();

  try {
    await prisma.$transaction(async (tx) => {
      const file = await tx.file.findFirst({
        where: { id: fileId, workspaceId },
        select: { id: true },
      });
      if (!file) return;

      await tx.collaborativeDocument.upsert({
        where: { fileId },
        create: { fileId, state: encodedState },
        update: { state: encodedState },
      });

      await tx.file.update({
        where: { id: fileId },
        data: { content: plainText },
      });
    });
  } catch (err) {
    console.error(`[YJS] Failed to persist room "${roomName}":`, err.message);
  }
}

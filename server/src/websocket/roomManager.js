/**
 * Manages WebSocket room membership using:
 * - rooms: Map<workspaceId, Set<WebSocket>>
 * - clientRooms: Map<WebSocket, Set<workspaceId>> for fast cleanup on disconnect
 *
 * NOTE: Workspace IDs provide logical room isolation only — they are NOT
 * production authorization. Real access control requires user authentication
 * and workspace membership verification.
 */
const rooms = new Map();
const clientRooms = new Map();

export function isValidWorkspaceId(workspaceId) {
  return typeof workspaceId === 'string' && workspaceId.trim().length > 0;
}

export function joinRoom(ws, workspaceId) {
  if (!isValidWorkspaceId(workspaceId)) {
    throw new Error('Invalid workspaceId.');
  }

  const roomId = workspaceId.trim();

  if (!rooms.has(roomId)) {
    rooms.set(roomId, new Set());
  }
  // Set.add() automatically prevents duplicate membership for the same socket.
  rooms.get(roomId).add(ws);

  if (!clientRooms.has(ws)) {
    clientRooms.set(ws, new Set());
  }
  clientRooms.get(ws).add(roomId);

  return {
    workspaceId: roomId,
    memberCount: rooms.get(roomId).size,
  };
}

export function leaveRoom(ws, workspaceId) {
  if (!isValidWorkspaceId(workspaceId)) {
    return { workspaceId: null, memberCount: 0 };
  }

  const roomId = workspaceId.trim();
  const members = rooms.get(roomId);

  if (members) {
    members.delete(ws);
    // Remove empty rooms from the Map to prevent memory leaks.
    if (members.size === 0) {
      rooms.delete(roomId);
    }
  }

  const joined = clientRooms.get(ws);
  if (joined) {
    joined.delete(roomId);
    if (joined.size === 0) {
      clientRooms.delete(ws);
    }
  }

  return {
    workspaceId: roomId,
    memberCount: rooms.get(roomId)?.size ?? 0,
  };
}

export function removeClientFromAllRooms(ws) {
  const joined = clientRooms.get(ws);
  if (!joined) return [];

  const leftRooms = [];
  for (const roomId of [...joined]) {
    leaveRoom(ws, roomId);
    leftRooms.push(roomId);
  }
  return leftRooms;
}

export function isClientInRoom(ws, workspaceId) {
  if (!isValidWorkspaceId(workspaceId)) return false;
  return rooms.get(workspaceId.trim())?.has(ws) ?? false;
}

export function getRoomMembers(workspaceId) {
  if (!isValidWorkspaceId(workspaceId)) return new Set();
  return rooms.get(workspaceId.trim()) || new Set();
}

export function getRoomStats() {
  return {
    roomCount: rooms.size,
    clientCount: clientRooms.size,
  };
}

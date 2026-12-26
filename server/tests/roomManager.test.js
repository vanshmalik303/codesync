import { beforeEach, describe, expect, it } from 'vitest';
import {
  getRoomMembers,
  getRoomStats,
  isClientInRoom,
  joinRoom,
  leaveRoom,
  removeClientFromAllRooms,
} from '../src/websocket/roomManager.js';

describe('roomManager', () => {
  const socketA = { id: 'ws-a' };
  const socketB = { id: 'ws-b' };

  beforeEach(() => {
    removeClientFromAllRooms(socketA);
    removeClientFromAllRooms(socketB);
  });

  it('isolates members by workspace room ID', () => {
    joinRoom(socketA, 'ws-1');
    joinRoom(socketB, 'ws-2');

    expect(isClientInRoom(socketA, 'ws-1')).toBe(true);
    expect(isClientInRoom(socketA, 'ws-2')).toBe(false);
    expect(getRoomMembers('ws-1').size).toBe(1);
    expect(getRoomMembers('ws-2').size).toBe(1);
  });

  it('prevents duplicate membership when joining the same room twice', () => {
    joinRoom(socketA, 'ws-1');
    const result = joinRoom(socketA, 'ws-1');

    expect(result.memberCount).toBe(1);
    expect(getRoomMembers('ws-1').size).toBe(1);
  });

  it('cleans up empty rooms when the last client leaves or disconnects', () => {
    joinRoom(socketA, 'ws-temp');
    leaveRoom(socketA, 'ws-temp');

    expect(getRoomMembers('ws-temp').size).toBe(0);
    expect(getRoomStats().roomCount).toBe(0);
  });
});

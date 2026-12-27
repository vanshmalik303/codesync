import { useEffect, useRef } from 'react';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:5001/ws';
const RECONNECT_DELAY_MS = 3000;

/**
 * Listens for files that other people create, rename or delete.
 * Calls onEvent with each message from the server, for example:
 * { type: 'file-created', payload: { id, name, language } }
 */
export function useFileEvents({ workspaceId, accessKey, sessionId, onEvent }) {
  // The ref always holds the newest onEvent, so we never need to reconnect to update it.
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!workspaceId) return;

    let socket;
    let reconnectTimer;

    function connect() {
      socket = new WebSocket(`${WS_URL}?session=${sessionId}`);

      socket.onopen = () => {
        const payload = { workspaceId, accessKey };
        socket.send(JSON.stringify({ type: 'join', payload }));
      };

      socket.onmessage = (event) => {
        onEventRef.current(JSON.parse(event.data));
      };

      socket.onclose = () => {
        reconnectTimer = setTimeout(connect, RECONNECT_DELAY_MS);
      };
    }

    connect();

    return () => {
      clearTimeout(reconnectTimer);
      socket.onclose = null;
      socket.close();
    };
  }, [workspaceId, accessKey, sessionId]);
}

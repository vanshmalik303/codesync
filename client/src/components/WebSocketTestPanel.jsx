import { useEffect, useRef, useState } from 'react';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:5001/ws';

function WebSocketTestPanel({ workspaceId }) {
  const wsRef = useRef(null);
  const [status, setStatus] = useState('disconnected');
  const [roomInput, setRoomInput] = useState(workspaceId || 'room-demo');
  const [joinedRoom, setJoinedRoom] = useState(null);
  const [input, setInput] = useState('');
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    if (workspaceId) {
      setRoomInput(workspaceId);
    }
  }, [workspaceId]);

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  function appendLog(entry) {
    setLogs((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random()}`, ...entry },
    ]);
  }

  function handleConnect() {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    setStatus('connecting');
    const socket = new WebSocket(WS_URL);
    wsRef.current = socket;

    socket.addEventListener('open', () => {
      setStatus('connected');
    });

    socket.addEventListener('message', (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'joined') {
          setJoinedRoom(data.payload.workspaceId);
        } else if (data.type === 'left') {
          setJoinedRoom((prev) =>
            prev === data.payload.workspaceId ? null : prev
          );
        }
        appendLog({
          kind: data.type || 'message',
          text: JSON.stringify(data),
        });
      } catch {
        appendLog({ kind: 'raw', text: event.data });
      }
    });

    socket.addEventListener('close', () => {
      setStatus('disconnected');
      setJoinedRoom(null);
      appendLog({ kind: 'system', text: 'Disconnected from server.' });
    });

    socket.addEventListener('error', () => {
      appendLog({ kind: 'error', text: 'WebSocket connection error.' });
    });
  }

  function handleDisconnect() {
    if (wsRef.current) {
      wsRef.current.close();
    }
  }

  function handleJoinRoom() {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(
      JSON.stringify({
        type: 'join',
        payload: { workspaceId: roomInput },
      })
    );
  }

  function handleLeaveRoom() {
    if (
      !wsRef.current ||
      wsRef.current.readyState !== WebSocket.OPEN ||
      !joinedRoom
    ) {
      return;
    }
    wsRef.current.send(
      JSON.stringify({
        type: 'leave',
        payload: { workspaceId: joinedRoom },
      })
    );
  }

  function handleSend(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      appendLog({ kind: 'error', text: 'Not connected.' });
      return;
    }

    wsRef.current.send(
      JSON.stringify({
        type: 'message',
        payload: {
          workspaceId: joinedRoom || roomInput,
          text: trimmed,
        },
      })
    );
    setInput('');
  }

  return (
    <div className="ws-test-panel">
      <div className="ws-test-panel__status">
        <span>Status:</span>
        <strong className={`ws-status ws-status--${status}`}>{status}</strong>
      </div>

      <div className="ws-test-panel__actions">
        <button
          type="button"
          className="file-explorer__action-btn"
          onClick={handleConnect}
          disabled={status === 'connected' || status === 'connecting'}
        >
          Connect
        </button>
        <button
          type="button"
          className="file-explorer__action-btn"
          onClick={handleDisconnect}
          disabled={status === 'disconnected'}
        >
          Disconnect
        </button>
      </div>

      <div className="setting-group">
        <label htmlFor="ws-room-input" className="setting-label">
          Room (Workspace ID)
        </label>
        <input
          id="ws-room-input"
          type="text"
          className="file-explorer__input"
          value={roomInput}
          onChange={(e) => setRoomInput(e.target.value)}
        />
        <div className="ws-test-panel__actions">
          <button
            type="button"
            className="file-explorer__action-btn"
            onClick={handleJoinRoom}
            disabled={status !== 'connected'}
          >
            Join Room
          </button>
          <button
            type="button"
            className="file-explorer__action-btn"
            onClick={handleLeaveRoom}
            disabled={status !== 'connected' || !joinedRoom}
          >
            Leave
          </button>
        </div>
        {joinedRoom && (
          <p className="sidebar__hint">Joined: {joinedRoom}</p>
        )}
      </div>

      <form className="ws-test-panel__form" onSubmit={handleSend}>
        <input
          type="text"
          className="file-explorer__input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Message to room..."
          aria-label="WebSocket room message"
        />
        <button
          type="submit"
          className="file-explorer__action-btn"
          disabled={status !== 'connected'}
        >
          Send
        </button>
      </form>

      <div className="ws-test-panel__logs" aria-live="polite">
        {logs.length === 0 ? (
          <p className="sidebar__hint">No messages yet.</p>
        ) : (
          logs.map((log) => (
            <div key={log.id} className={`ws-log ws-log--${log.kind}`}>
              {log.text}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default WebSocketTestPanel;

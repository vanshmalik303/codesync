import { useEffect, useRef, useState } from 'react';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:5001/ws';

function WebSocketTestPanel() {
  const wsRef = useRef(null);
  const [status, setStatus] = useState('disconnected');
  const [input, setInput] = useState('');
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  function appendLog(entry) {
    setLogs((prev) => [...prev, { id: `${Date.now()}-${Math.random()}`, ...entry }]);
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
        appendLog({ kind: data.type || 'message', text: JSON.stringify(data) });
      } catch {
        appendLog({ kind: 'raw', text: event.data });
      }
    });

    socket.addEventListener('close', () => {
      setStatus('disconnected');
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

  function handleSend(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      appendLog({ kind: 'error', text: 'Not connected. Click Connect first.' });
      return;
    }

    wsRef.current.send(JSON.stringify({ text: trimmed }));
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

      <form className="ws-test-panel__form" onSubmit={handleSend}>
        <input
          type="text"
          className="file-explorer__input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message..."
          aria-label="WebSocket message"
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

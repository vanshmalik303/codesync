import { useState } from 'react';
import WebSocketTestPanel from './WebSocketTestPanel.jsx';

function CollaboratorsPanel({
  workspaceId,
  currentUser,
  collaborators,
  onUpdateUserName,
}) {
  const [nameInput, setNameInput] = useState(currentUser.name);

  function handleNameSubmit(e) {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setNameInput(currentUser.name);
      return;
    }
    onUpdateUserName(trimmed);
  }

  return (
    <div className="collaborators-panel">
      <form className="collaborators-panel__form" onSubmit={handleNameSubmit}>
        <label htmlFor="collab-name-input" className="setting-label">
          Your Display Name
        </label>
        <div className="collaborators-panel__input-row">
          <input
            id="collab-name-input"
            type="text"
            className="file-explorer__input"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            maxLength={24}
          />
          <button type="submit" className="file-explorer__action-btn">
            Save
          </button>
        </div>
      </form>

      <div className="collaborators-panel__section">
        <div className="setting-label">
          Online in Active File ({collaborators.length})
        </div>
        {collaborators.length === 0 ? (
          <p className="sidebar__hint">Open a file to see collaborators.</p>
        ) : (
          <ul className="collaborators-list">
            {collaborators.map((user) => (
              <li key={user.clientId} className="collaborators-list__item">
                <span
                  className="collaborators-list__dot"
                  style={{ backgroundColor: user.color }}
                />
                <span className="collaborators-list__name">{user.name}</span>
                {user.isLocal && (
                  <span className="collaborators-list__you">(You)</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <details className="collaborators-panel__debug">
        <summary className="setting-label">Raw WebSocket Test (/ws)</summary>
        <WebSocketTestPanel workspaceId={workspaceId} />
      </details>
    </div>
  );
}

export default CollaboratorsPanel;

import { useState } from 'react';
import Avatar from './Avatar.jsx';

function CollaboratorsPanel({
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
          Your display name
        </label>
        <div className="collaborators-panel__input-row">
          <input
            id="collab-name-input"
            type="text"
            className="input"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            maxLength={24}
          />
          <button type="submit" className="btn">
            Save
          </button>
        </div>
      </form>

      <div className="collaborators-panel__section">
        <div className="setting-label">
          In this file ({collaborators.length})
        </div>
        {collaborators.length === 0 ? (
          <p className="sidebar__hint">Open a file to see who else is in it.</p>
        ) : (
          <ul className="collaborators-list">
            {collaborators.map((user) => (
              <li key={user.clientId} className="collaborators-list__item">
                <Avatar user={user} />
                <span className="collaborators-list__name">{user.name}</span>
                {user.isLocal && (
                  <span className="collaborators-list__you">You</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default CollaboratorsPanel;

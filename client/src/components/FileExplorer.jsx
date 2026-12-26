import { useState } from 'react';

const EXTENSION_BADGES = {
  javascript: 'JS',
  python: 'PY',
  html: 'HTML',
  css: 'CSS',
  plaintext: 'TXT',
};

function FileExplorer({
  files,
  activeFileId,
  onSelectFile,
  onCreateFile,
  onRenameFile,
  onDeleteFile,
}) {
  const [isCreating, setIsCreating] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [createError, setCreateError] = useState(null);

  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  function startCreate() {
    setIsCreating(true);
    setNewFileName('');
    setCreateError(null);
    setRenamingId(null);
    setConfirmDeleteId(null);
  }

  function cancelCreate() {
    setIsCreating(false);
    setNewFileName('');
    setCreateError(null);
  }

  function submitCreate(e) {
    e.preventDefault();
    const result = onCreateFile(newFileName);
    if (!result.ok) {
      setCreateError(result.error);
      return;
    }
    cancelCreate();
  }

  function startRename(file) {
    setRenamingId(file.id);
    setRenameValue(file.name);
    setRenameError(null);
    setIsCreating(false);
    setConfirmDeleteId(null);
  }

  function cancelRename() {
    setRenamingId(null);
    setRenameValue('');
    setRenameError(null);
  }

  function submitRename(e, fileId) {
    e.preventDefault();
    const result = onRenameFile(fileId, renameValue);
    if (!result.ok) {
      setRenameError(result.error);
      return;
    }
    cancelRename();
  }

  return (
    <div className="file-explorer">
      <div className="file-explorer__toolbar">
        <span className="sidebar__folder">▾ CODESYNC-DEMO</span>
        <button
          type="button"
          className="file-explorer__new-btn"
          onClick={startCreate}
          title="New File"
          aria-label="New File"
        >
          +
        </button>
      </div>

      {isCreating && (
        <form className="file-explorer__form" onSubmit={submitCreate}>
          <input
            type="text"
            className="file-explorer__input"
            value={newFileName}
            onChange={(e) => {
              setNewFileName(e.target.value);
              if (createError) setCreateError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') cancelCreate();
            }}
            placeholder="e.g. app.py"
            autoFocus
            aria-label="New file name"
          />
          <div className="file-explorer__form-actions">
            <button type="submit" className="file-explorer__action-btn">
              Add
            </button>
            <button
              type="button"
              className="file-explorer__action-btn"
              onClick={cancelCreate}
            >
              Cancel
            </button>
          </div>
          {createError && (
            <p className="file-explorer__error" role="alert">
              {createError}
            </p>
          )}
        </form>
      )}

      {files.length === 0 ? (
        <div className="file-explorer__empty">
          No files yet. Click + to create one.
        </div>
      ) : (
        <ul className="sidebar__list">
          {files.map((file) => {
            const badge = EXTENSION_BADGES[file.language] || 'TXT';
            const isActive = file.id === activeFileId;
            const isRenaming = renamingId === file.id;
            const isConfirmingDelete = confirmDeleteId === file.id;

            if (isRenaming) {
              return (
                <li key={file.id} className="file-explorer__edit-row">
                  <form
                    className="file-explorer__form"
                    onSubmit={(e) => submitRename(e, file.id)}
                  >
                    <input
                      type="text"
                      className="file-explorer__input"
                      value={renameValue}
                      onChange={(e) => {
                        setRenameValue(e.target.value);
                        if (renameError) setRenameError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') cancelRename();
                      }}
                      autoFocus
                      aria-label={`Rename ${file.name}`}
                    />
                    <div className="file-explorer__form-actions">
                      <button
                        type="submit"
                        className="file-explorer__action-btn"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="file-explorer__action-btn"
                        onClick={cancelRename}
                      >
                        Cancel
                      </button>
                    </div>
                    {renameError && (
                      <p className="file-explorer__error" role="alert">
                        {renameError}
                      </p>
                    )}
                  </form>
                </li>
              );
            }

            if (isConfirmingDelete) {
              return (
                <li key={file.id} className="file-explorer__confirm-row">
                  <span className="file-explorer__confirm-text">
                    Delete {file.name}?
                  </span>
                  <div className="file-explorer__confirm-actions">
                    <button
                      type="button"
                      className="file-explorer__action-btn is-danger"
                      onClick={() => {
                        onDeleteFile(file.id);
                        setConfirmDeleteId(null);
                      }}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      className="file-explorer__action-btn"
                      onClick={() => setConfirmDeleteId(null)}
                    >
                      No
                    </button>
                  </div>
                </li>
              );
            }

            return (
              <li
                key={file.id}
                className={`file-explorer__row ${isActive ? 'is-active' : ''}`}
              >
                <button
                  type="button"
                  className={`sidebar__item file-explorer__btn ${
                    isActive ? 'is-active' : ''
                  }`}
                  onClick={() => onSelectFile(file.id)}
                  aria-current={isActive ? 'true' : undefined}
                >
                  <span
                    className={`file-explorer__badge file-explorer__badge--${file.language}`}
                  >
                    {badge}
                  </span>
                  <span className="file-explorer__name">{file.name}</span>
                </button>

                <div className="file-explorer__row-actions">
                  <button
                    type="button"
                    className="file-explorer__icon-btn"
                    onClick={() => startRename(file)}
                    title={`Rename ${file.name}`}
                    aria-label={`Rename ${file.name}`}
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    className="file-explorer__icon-btn"
                    onClick={() => {
                      setConfirmDeleteId(file.id);
                      setRenamingId(null);
                      setIsCreating(false);
                    }}
                    title={`Delete ${file.name}`}
                    aria-label={`Delete ${file.name}`}
                  >
                    🗑
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default FileExplorer;

import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { getTreeRows } from '../utils/fileTree.js';

const INDENT_PX = 14;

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
  newFileTrigger,
  onSelectFile,
  onCreateFile,
  onCreateFolder,
  onDeleteEmptyFolder,
  onImportFolder,
  onDownloadZip,
  onRenameFile,
  onDeleteFile,
}) {
  // What is being created, for example { type: 'file', parentPath: 'src/' }, or null.
  const [createForm, setCreateForm] = useState(null);
  const [newFileName, setNewFileName] = useState('');
  const [createError, setCreateError] = useState(null);

  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [closedFolders, setClosedFolders] = useState([]);

  const folderInputRef = useRef(null);
  const [statusMessage, setStatusMessage] = useState(null);

  useEffect(() => {
    if (newFileTrigger > 0) {
      startCreate('file');
    }
  }, [newFileTrigger]);

  function toggleFolder(path) {
    setClosedFolders((prev) =>
      prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]
    );
  }

  async function handleFolderPicked(event) {
    // Copy the list first, because clearing the input also empties it.
    const pickedFiles = [...event.target.files];
    event.target.value = '';
    if (pickedFiles.length === 0) return;

    setStatusMessage('Importing…');
    setStatusMessage(await onImportFolder(pickedFiles));
  }

  async function handleDownloadClick() {
    setStatusMessage('Preparing your download…');
    setStatusMessage(await onDownloadZip());
  }

  // parentPath is the folder to create in. An empty text means the top level.
  function startCreate(type, parentPath = '') {
    setCreateForm({ type, parentPath });
    setClosedFolders((prev) => prev.filter((path) => path !== parentPath));
    setNewFileName('');
    setCreateError(null);
    setRenamingId(null);
    setConfirmDeleteId(null);
  }

  function cancelCreate() {
    setCreateForm(null);
    setNewFileName('');
    setCreateError(null);
  }

  async function submitCreate(e) {
    e.preventDefault();
    if (isSubmitting) return;

    const typedName = newFileName.trim();
    if (!typedName) {
      setCreateError('Type a name first.');
      return;
    }

    const path = createForm.parentPath + typedName;
    setIsSubmitting(true);
    const result =
      createForm.type === 'file'
        ? await onCreateFile(path)
        : await onCreateFolder(path);
    setIsSubmitting(false);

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
    setCreateForm(null);
    setConfirmDeleteId(null);
  }

  function cancelRename() {
    setRenamingId(null);
    setRenameValue('');
    setRenameError(null);
  }

  async function submitRename(e, fileId) {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    const result = await onRenameFile(fileId, renameValue);
    setIsSubmitting(false);

    if (!result.ok) {
      setRenameError(result.error);
      return;
    }
    cancelRename();
  }

  async function handleConfirmDelete(fileId) {
    if (isSubmitting) return;
    setIsSubmitting(true);
    await onDeleteFile(fileId);
    setIsSubmitting(false);
    setConfirmDeleteId(null);
  }

  return (
    <div className="file-explorer">
      <div className="sidebar__header">
        <h2>Files</h2>
        <div>
          <button
            type="button"
            className="icon-btn"
            onClick={handleDownloadClick}
            disabled={files.length === 0}
            title="Download ZIP"
            aria-label="Download ZIP"
          >
            <Icon name="download" />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => folderInputRef.current.click()}
            title="Import folder"
            aria-label="Import folder"
          >
            <Icon name="upload" />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => startCreate('folder')}
            title="New folder"
            aria-label="New folder"
          >
            <Icon name="folderPlus" />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => startCreate('file')}
            title="New file (Alt+N)"
            aria-label="New file (Alt+N)"
          >
            <Icon name="plus" />
          </button>
        </div>
        <input
          ref={folderInputRef}
          type="file"
          webkitdirectory=""
          hidden
          onChange={handleFolderPicked}
        />
      </div>

      {statusMessage && (
        <p className="file-explorer__message" role="status">
          {statusMessage}
        </p>
      )}

      {createForm && (
        <form className="file-explorer__form" onSubmit={submitCreate}>
          <p className="setting-label">
            New {createForm.type}
            {createForm.parentPath && ` in ${createForm.parentPath}`}
          </p>
          <input
            type="text"
            className="input"
            value={newFileName}
            onChange={(e) => {
              setNewFileName(e.target.value);
              if (createError) setCreateError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') cancelCreate();
            }}
            placeholder={createForm.type === 'file' ? 'app.js' : 'components'}
            autoFocus
            disabled={isSubmitting}
            aria-label={`New ${createForm.type} name`}
          />
          <div className="file-explorer__form-actions">
            <button
              type="submit"
              className="btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Adding…' : 'Add'}
            </button>
            <button
              type="button"
              className="btn"
              onClick={cancelCreate}
              disabled={isSubmitting}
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
          No files yet. Create one to start coding.
        </div>
      ) : (
        <ul className="file-explorer__list">
          {getTreeRows(files, closedFolders).map((row) => {
            const indent = { paddingLeft: row.depth * INDENT_PX };

            if (row.type === 'folder') {
              return (
                <li
                  key={row.path}
                  className="file-explorer__row"
                  style={indent}
                >
                  <button
                    type="button"
                    className="file-explorer__btn"
                    onClick={() => toggleFolder(row.path)}
                    aria-expanded={row.isOpen}
                  >
                    <Icon name={row.isOpen ? 'folderOpen' : 'folder'} />
                    <span className="file-explorer__name">{row.name}</span>
                  </button>

                  <div className="file-explorer__row-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => startCreate('file', row.path)}
                      title={`New file in ${row.path}`}
                      aria-label={`New file in ${row.path}`}
                    >
                      <Icon name="plus" size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => startCreate('folder', row.path)}
                      title={`New folder in ${row.path}`}
                      aria-label={`New folder in ${row.path}`}
                    >
                      <Icon name="folderPlus" size={14} />
                    </button>
                    {row.isEmpty && (
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => onDeleteEmptyFolder(row.path)}
                        title={`Delete empty folder ${row.path}`}
                        aria-label={`Delete empty folder ${row.path}`}
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    )}
                  </div>
                </li>
              );
            }

            const { file } = row;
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
                      className="input"
                      value={renameValue}
                      onChange={(e) => {
                        setRenameValue(e.target.value);
                        if (renameError) setRenameError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') cancelRename();
                      }}
                      autoFocus
                      disabled={isSubmitting}
                      aria-label={`Rename ${file.name}`}
                    />
                    <div className="file-explorer__form-actions">
                      <button
                        type="submit"
                        className="btn"
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? 'Saving…' : 'Save'}
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={cancelRename}
                        disabled={isSubmitting}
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
                      className="btn btn--danger"
                      onClick={() => handleConfirmDelete(file.id)}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Deleting…' : 'Delete'}
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setConfirmDeleteId(null)}
                      disabled={isSubmitting}
                    >
                      Cancel
                    </button>
                  </div>
                </li>
              );
            }

            return (
              <li
                key={file.id}
                className={`file-explorer__row ${isActive ? 'is-active' : ''}`}
                style={indent}
              >
                <button
                  type="button"
                  className="file-explorer__btn"
                  onClick={() => onSelectFile(file.id)}
                  title={file.name}
                  aria-current={isActive ? 'true' : undefined}
                >
                  <span
                    className={`file-explorer__badge file-explorer__badge--${file.language}`}
                  >
                    {badge}
                  </span>
                  <span className="file-explorer__name">{row.name}</span>
                </button>

                <div className="file-explorer__row-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => startRename(file)}
                    title={`Rename ${file.name}`}
                    aria-label={`Rename ${file.name}`}
                  >
                    <Icon name="edit" size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => {
                      setConfirmDeleteId(file.id);
                      setRenamingId(null);
                      setCreateForm(null);
                    }}
                    title={`Delete ${file.name}`}
                    aria-label={`Delete ${file.name}`}
                  >
                    <Icon name="trash" size={14} />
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

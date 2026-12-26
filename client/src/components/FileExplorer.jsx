const EXTENSION_BADGES = {
  javascript: 'JS',
  python: 'PY',
  html: 'HTML',
  css: 'CSS',
};

function FileExplorer({ files, activeFileId, onSelectFile }) {
  if (files.length === 0) {
    return (
      <div className="file-explorer__empty">
        No files in this workspace.
      </div>
    );
  }

  return (
    <div className="file-explorer">
      <div className="sidebar__folder">▾ CODESYNC-DEMO</div>
      <ul className="sidebar__list">
        {files.map((file) => {
          const badge = EXTENSION_BADGES[file.language] || 'TXT';
          const isActive = file.id === activeFileId;

          return (
            <li key={file.id}>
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
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default FileExplorer;

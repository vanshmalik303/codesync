const PLACEHOLDER_FILES = [
  { name: 'App.jsx', type: 'file', active: true },
  { name: 'main.jsx', type: 'file', active: false },
  { name: 'App.css', type: 'file', active: false },
  { name: 'README.md', type: 'file', active: false },
];

function Sidebar({ activePanel, isOpen }) {
  if (!isOpen) {
    return null;
  }

  return (
    <aside className="sidebar" aria-label="Sidebar">
      <div className="sidebar__header">
        <span>{activePanel.toUpperCase()}</span>
      </div>

      {activePanel === 'explorer' ? (
        <div className="sidebar__section">
          <div className="sidebar__folder">▾ CODESYNC-DEMO</div>
          <ul className="sidebar__list">
            {PLACEHOLDER_FILES.map((file) => (
              <li
                key={file.name}
                className={`sidebar__item ${file.active ? 'is-active' : ''}`}
              >
                <span className="sidebar__file-icon">📄</span>
                <span>{file.name}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="sidebar__placeholder">
          <p>{activePanel} panel placeholder.</p>
          <p className="sidebar__hint">Will be wired in upcoming tasks.</p>
        </div>
      )}
    </aside>
  );
}

export default Sidebar;

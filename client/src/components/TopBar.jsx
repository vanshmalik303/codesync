function TopBar({
  workspaceName,
  collaborators,
  isSidebarOpen,
  isLoading,
  onToggleSidebar,
  onNewWorkspace,
}) {
  return (
    <header className="top-bar">
      <div className="top-bar__left">
        <button
          type="button"
          className="top-bar__menu-btn"
          onClick={onToggleSidebar}
          aria-label={isSidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          title={isSidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
        >
          ☰
        </button>
        <span className="top-bar__brand">CodeSync</span>
        <span className="top-bar__workspace">
          {isLoading ? 'Loading...' : workspaceName || 'No workspace'}
        </span>
      </div>

      <div className="top-bar__right">
        {collaborators.length > 0 && (
          <div
            className="top-bar__presence"
            title={collaborators.map((c) => c.name).join(', ')}
          >
            <div className="top-bar__dots">
              {collaborators.slice(0, 5).map((user) => (
                <span
                  key={user.clientId}
                  className="top-bar__dot"
                  style={{ backgroundColor: user.color }}
                  title={user.isLocal ? `${user.name} (You)` : user.name}
                />
              ))}
            </div>
            <span className="top-bar__presence-count">
              {collaborators.length} online
            </span>
          </div>
        )}

        <button
          type="button"
          className="top-bar__new-ws-btn"
          onClick={onNewWorkspace}
          disabled={isLoading}
        >
          + New Workspace
        </button>
      </div>
    </header>
  );
}

export default TopBar;

function TopBar({
  workspaceName,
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

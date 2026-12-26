function TopBar({ isSidebarOpen, onToggleSidebar }) {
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
        <span className="top-bar__workspace">workspace-demo</span>
      </div>

      <div className="top-bar__right">
        <span className="top-bar__badge">Shell Preview</span>
      </div>
    </header>
  );
}

export default TopBar;

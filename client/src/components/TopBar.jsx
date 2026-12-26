import { useState } from 'react';

function TopBar({
  workspaceId,
  workspaceKey,
  workspaceName,
  collaborators,
  theme,
  isSidebarOpen,
  isLoading,
  onToggleSidebar,
  onToggleTheme,
  onNewWorkspace,
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopyLink() {
    if (!workspaceId || !workspaceKey) return;
    const shareUrl = `${window.location.origin}/?workspace=${encodeURIComponent(
      workspaceId
    )}#key=${encodeURIComponent(workspaceKey)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard API is unavailable.
      window.prompt('Copy workspace link:', shareUrl);
    }
  }

  return (
    <header className="top-bar">
      <div className="top-bar__left">
        <button
          type="button"
          className="top-bar__menu-btn"
          onClick={onToggleSidebar}
          aria-label={isSidebarOpen ? 'Hide sidebar (Alt+B)' : 'Show sidebar (Alt+B)'}
          title={isSidebarOpen ? 'Hide sidebar (Alt+B)' : 'Show sidebar (Alt+B)'}
        >
          ☰
        </button>
        <span className="top-bar__brand">CodeSync</span>
        <span className="top-bar__workspace" title={workspaceName || undefined}>
          {isLoading ? 'Loading workspace...' : workspaceName || 'No workspace'}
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
          className="top-bar__action-btn"
          onClick={handleCopyLink}
          disabled={!workspaceId || isLoading}
          aria-label="Copy workspace link"
          title="Copy workspace link"
        >
          {copied ? 'Copied!' : 'Copy Link'}
        </button>

        <button
          type="button"
          className="top-bar__action-btn"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
        </button>

        <button
          type="button"
          className="top-bar__new-ws-btn"
          onClick={onNewWorkspace}
          disabled={isLoading}
          aria-label="Create new workspace"
        >
          + New Workspace
        </button>
      </div>
    </header>
  );
}

export default TopBar;

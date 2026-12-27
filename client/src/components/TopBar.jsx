import { useState } from 'react';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';

const MAX_VISIBLE_AVATARS = 4;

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

  const sidebarLabel = `${isSidebarOpen ? 'Hide' : 'Show'} sidebar (Alt+B)`;
  const themeLabel = `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`;
  const hiddenCount = collaborators.length - MAX_VISIBLE_AVATARS;

  return (
    <header className="top-bar">
      <div className="top-bar__group">
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleSidebar}
          aria-label={sidebarLabel}
          title={sidebarLabel}
        >
          <Icon name="sidebar" size={18} />
        </button>
        <span className="top-bar__brand">
          <Logo />
          CodeSync
        </span>
        <span className="top-bar__workspace" title={workspaceName}>
          {isLoading ? 'Opening workspace…' : workspaceName || 'No workspace'}
        </span>
      </div>

      <div className="top-bar__group">
        {collaborators.length > 0 && (
          <div
            className="avatar-stack"
            role="img"
            aria-label={`${collaborators.length} online: ${collaborators
              .map((user) => user.name)
              .join(', ')}`}
          >
            {collaborators.slice(0, MAX_VISIBLE_AVATARS).map((user) => (
              <Avatar key={user.clientId} user={user} />
            ))}
            {hiddenCount > 0 && (
              <span className="avatar avatar--more">+{hiddenCount}</span>
            )}
          </div>
        )}

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={themeLabel}
          title={themeLabel}
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
        </button>

        <button
          type="button"
          className="btn top-bar__new-btn"
          onClick={onNewWorkspace}
          disabled={isLoading}
        >
          New workspace
        </button>

        <button
          type="button"
          className="btn btn--primary"
          onClick={handleCopyLink}
          disabled={!workspaceId || isLoading}
          title="Anyone with this link can edit"
        >
          <Icon name={copied ? 'check' : 'link'} />
          {copied ? 'Link copied' : 'Copy link'}
        </button>
      </div>
    </header>
  );
}

export default TopBar;

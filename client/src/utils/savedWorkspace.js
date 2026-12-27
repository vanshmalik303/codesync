const ID_STORAGE_KEY = 'codesync_workspace_id';
const KEY_STORAGE_KEY = 'codesync_workspace_key';

/**
 * Finds which workspace to open. A shared link in the address bar comes first,
 * then the user's own workspace from last time.
 */
export function findSavedWorkspace() {
  const { search, hash } = window.location;
  const linkId = new URLSearchParams(search).get('workspace');
  const linkKey = new URLSearchParams(hash.replace(/^#/, '')).get('key');

  return {
    id: linkId || window.localStorage.getItem(ID_STORAGE_KEY),
    accessKey: linkKey || window.localStorage.getItem(KEY_STORAGE_KEY),
  };
}

/**
 * Remembers a workspace, so the plain website address opens it next time.
 * Only use this for the user's own workspace, never for a friend's.
 */
export function rememberWorkspace(id, accessKey) {
  window.localStorage.setItem(ID_STORAGE_KEY, id);
  window.localStorage.setItem(KEY_STORAGE_KEY, accessKey);
}

/**
 * Puts the workspace in the address bar, so the address can be shared.
 * The key goes after the "#", because browsers do not send that part to servers.
 */
export function showWorkspaceInAddress(id, accessKey) {
  const url = new URL(window.location.href);
  url.searchParams.set('workspace', id);
  url.hash = `key=${encodeURIComponent(accessKey)}`;
  window.history.replaceState(null, '', url.toString());
}

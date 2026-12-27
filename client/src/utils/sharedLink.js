const SHARED_LINK_KEY = 'codesync_shared_link';

/** Remembers the shared link in the address bar while the user is away logging in. */
export function saveSharedLink() {
  const { search, hash } = window.location;
  if (new URLSearchParams(search).has('workspace')) {
    window.sessionStorage.setItem(SHARED_LINK_KEY, `/${search}${hash}`);
  }
}

/** Puts the remembered link back in the address bar after login. */
export function restoreSharedLink() {
  const link = window.sessionStorage.getItem(SHARED_LINK_KEY);
  if (link) {
    window.sessionStorage.removeItem(SHARED_LINK_KEY);
    window.history.replaceState(null, '', link);
  }
}

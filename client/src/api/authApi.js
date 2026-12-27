import { request } from './request.js';

export function getLoginUrl(provider) {
  return `/api/auth/${provider}/login`;
}

/** Returns the logged-in account, or null if nobody is logged in. */
export async function getAccount() {
  try {
    return await request('/api/auth/me');
  } catch (err) {
    if (err.status === 401) return null;
    throw err;
  }
}

export function logInAsGuest(name) {
  return request('/api/auth/guest', { method: 'POST', body: { name } });
}

export function logOut() {
  return request('/api/auth/logout', { method: 'POST' });
}

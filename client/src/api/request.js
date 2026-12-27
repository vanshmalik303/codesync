// Render's free server can take about a minute to wake up.
const REQUEST_TIMEOUT_MS = 70000;

/**
 * Calls the backend through this site's own /api path, so the browser treats the
 * login cookie as first-party. See vite.config.js (local) and vercel.json (live).
 */
export async function request(path, options = {}) {
  const { body, headers, accessKey, ...rest } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(path, {
      ...rest,
      signal: controller.signal,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(accessKey ? { 'x-workspace-key': accessKey } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(
        'Server request timed out. Please check if the backend is responding.'
      );
    }
    throw new Error(
      'Cannot reach the CodeSync server. Check your connection and try again.'
    );
  } finally {
    clearTimeout(timeoutId);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const fallbackMessage =
      response.status === 503
        ? 'Database service is currently unavailable.'
        : `Request failed with status ${response.status}.`;
    const message = payload?.error?.message || fallbackMessage;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return payload.data;
}

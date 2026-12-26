const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';
const REQUEST_TIMEOUT_MS = 10000;

async function request(path, options = {}) {
  const { body, headers, accessKey, ...rest } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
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
      `Cannot reach the CodeSync server at ${API_BASE_URL}. Make sure the backend is running.`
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

export function createWorkspace(name) {
  return request('/api/workspaces', {
    method: 'POST',
    body: { name },
  });
}

export function getWorkspace(workspaceId, accessKey) {
  return request(`/api/workspaces/${workspaceId}`, { accessKey });
}

export function createFile(workspaceId, fileData, accessKey) {
  return request(`/api/workspaces/${workspaceId}/files`, {
    method: 'POST',
    body: fileData,
    accessKey,
  });
}

export function updateFile(workspaceId, fileId, updates, accessKey) {
  return request(`/api/workspaces/${workspaceId}/files/${fileId}`, {
    method: 'PATCH',
    body: updates,
    accessKey,
  });
}

export function deleteFile(workspaceId, fileId, accessKey) {
  return request(`/api/workspaces/${workspaceId}/files/${fileId}`, {
    method: 'DELETE',
    accessKey,
  });
}

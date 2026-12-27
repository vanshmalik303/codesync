import { request } from './request.js';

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

export function importFiles(workspaceId, files, accessKey) {
  return request(`/api/workspaces/${workspaceId}/files/import`, {
    method: 'POST',
    body: { files },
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

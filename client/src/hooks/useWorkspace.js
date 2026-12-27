import { useEffect, useState } from 'react';
import * as workspaceApi from '../api/workspaceApi.js';
import {
  findSavedWorkspace,
  rememberWorkspace,
  showWorkspaceInAddress,
} from '../utils/savedWorkspace.js';

async function createOwnWorkspace() {
  const created = await workspaceApi.createWorkspace('CodeSync Workspace');
  rememberWorkspace(created.id, created.accessKey);
  return created;
}

/**
 * Opens a workspace when the page loads, and creates new ones.
 * onOpen gets the files of the workspace. onError gets a message, or null to clear it.
 */
export function useWorkspace({ onOpen, onError }) {
  const [workspace, setWorkspace] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  /** Runs getWorkspace, then shows the workspace it returns. */
  async function openWorkspace(getWorkspace) {
    setIsLoading(true);
    onError(null);

    try {
      const { id, name, accessKey, files } = await getWorkspace();
      setWorkspace({ id, name, accessKey });
      onOpen(files || []);
      showWorkspaceInAddress(id, accessKey);
    } catch (err) {
      onError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function getSavedOrNewWorkspace() {
    const { id, accessKey } = findSavedWorkspace();
    if (!id || !accessKey) return createOwnWorkspace();

    try {
      const saved = await workspaceApi.getWorkspace(id, accessKey);
      return { ...saved, accessKey };
    } catch (err) {
      // 404 means the workspace is gone, so start a new one. Show any other error.
      if (err.status === 404) return createOwnWorkspace();
      throw err;
    }
  }

  function loadWorkspace() {
    return openWorkspace(getSavedOrNewWorkspace);
  }

  function startNewWorkspace() {
    if (isLoading) return;
    openWorkspace(createOwnWorkspace);
  }

  useEffect(() => {
    loadWorkspace();
  }, []);

  return { workspace, isLoading, loadWorkspace, startNewWorkspace };
}

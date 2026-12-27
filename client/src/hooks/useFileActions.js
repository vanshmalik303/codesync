import * as workspaceApi from '../api/workspaceApi.js';
import { downloadZip } from '../utils/downloadZip.js';
import {
  detectLanguageFromFilename,
  validateFileName,
} from '../utils/fileHelpers.js';
import { FOLDER_MARKER, isFolderMarker } from '../utils/fileTree.js';
import { readFolder } from '../utils/readFolder.js';
import { useFileEvents } from './useFileEvents.js';

const NOT_LOADED = 'Workspace is not loaded yet.';

function success() {
  return { ok: true, error: null };
}

function failure(error) {
  return { ok: false, error };
}

/**
 * Everything the user can do with files: create, rename, delete, import and download.
 * Most actions save to the server first, then update the file list on screen.
 * It also updates the list when other people change something.
 */
export function useFileActions({ workspace, sessionId, fileList, onError }) {
  const { files, setFiles, openTab, addFile, changeFile, removeFile } = fileList;

  // Loads every file again, in case we missed changes while disconnected.
  // This includes the code, so a file can be shown the moment someone clicks it.
  async function reloadFiles() {
    try {
      const latestFiles = await workspaceApi.getFilesWithCode(
        workspace.id,
        workspace.accessKey
      );
      setFiles(latestFiles);
    } catch (err) {
      onError(err.message);
    }
  }

  function handleFileEvent({ type, payload }) {
    if (type === 'joined') reloadFiles();
    if (type === 'files-imported') reloadFiles();
    if (type === 'file-created') addFile(payload);
    if (type === 'file-renamed') changeFile(payload);
    if (type === 'file-deleted') removeFile(payload.id);
  }

  useFileEvents({
    workspaceId: workspace?.id,
    accessKey: workspace?.accessKey,
    sessionId,
    onEvent: handleFileEvent,
  });

  async function createFile(rawName) {
    if (!workspace) return failure(NOT_LOADED);

    const { valid, normalizedName, error } = validateFileName(rawName, files);
    if (!valid) return failure(error);

    try {
      const createdFile = await workspaceApi.createFile(
        workspace.id,
        {
          name: normalizedName,
          language: detectLanguageFromFilename(normalizedName),
          content: '',
        },
        workspace.accessKey
      );
      addFile(createdFile);
      openTab(createdFile.id);
      return success();
    } catch (err) {
      return failure(err.message);
    }
  }

  async function createFolder(folderPath) {
    if (!workspace) return failure(NOT_LOADED);
    if (files.some((file) => file.name.startsWith(`${folderPath}/`))) {
      return failure('This folder already exists.');
    }

    const markerName = `${folderPath}/${FOLDER_MARKER}`;
    if (!validateFileName(markerName, files).valid) {
      return failure('Use a folder name like components.');
    }

    try {
      const markerFile = await workspaceApi.createFile(
        workspace.id,
        { name: markerName },
        workspace.accessKey
      );
      addFile(markerFile);
      return success();
    } catch (err) {
      return failure(err.message);
    }
  }

  async function renameFile(fileId, rawName) {
    if (!workspace) return failure(NOT_LOADED);

    const { valid, normalizedName, error } = validateFileName(
      rawName,
      files,
      fileId
    );
    if (!valid) return failure(error);

    try {
      const updatedFile = await workspaceApi.updateFile(
        workspace.id,
        fileId,
        {
          name: normalizedName,
          language: detectLanguageFromFilename(normalizedName),
        },
        workspace.accessKey
      );
      changeFile(updatedFile);
      return success();
    } catch (err) {
      return failure(err.message);
    }
  }

  // Shows the new language right away, and goes back if the server cannot save it.
  async function changeLanguage(file, language) {
    changeFile({ id: file.id, language });

    try {
      await workspaceApi.updateFile(
        workspace.id,
        file.id,
        { language },
        workspace.accessKey
      );
    } catch (err) {
      changeFile({ id: file.id, language: file.language });
      onError(err.message);
    }
  }

  async function deleteFile(fileId) {
    if (!workspace) return;

    try {
      await workspaceApi.deleteFile(workspace.id, fileId, workspace.accessKey);
      removeFile(fileId);
    } catch (err) {
      onError(err.message);
    }
  }

  // Deletes the hidden marker files, which makes an empty folder disappear.
  async function deleteEmptyFolder(folderPath) {
    const markers = files.filter(
      (file) => file.name.startsWith(folderPath) && isFolderMarker(file)
    );
    for (const marker of markers) {
      await deleteFile(marker.id);
    }
  }

  // Returns a short message for the Files panel to show.
  async function importFolder(pickedFiles) {
    if (!workspace) return NOT_LOADED;

    try {
      const { files: newFiles, skippedCount } = await readFolder(pickedFiles);
      if (newFiles.length === 0) return 'No code files found in this folder.';

      const { importedCount } = await workspaceApi.importFiles(
        workspace.id,
        newFiles,
        workspace.accessKey
      );
      await reloadFiles();

      const alreadyHereCount = newFiles.length - importedCount;
      return `Imported ${importedCount} files. Skipped ${skippedCount + alreadyHereCount}.`;
    } catch (err) {
      return err.message;
    }
  }

  // Returns a short message for the Files panel to show.
  async function downloadProject() {
    if (!workspace) return NOT_LOADED;

    try {
      const filesWithCode = await workspaceApi.getFilesWithCode(
        workspace.id,
        workspace.accessKey
      );
      await downloadZip('codesync-project.zip', filesWithCode);
      return `Downloaded ${filesWithCode.length} files.`;
    } catch (err) {
      return err.message;
    }
  }

  return {
    createFile,
    createFolder,
    renameFile,
    changeLanguage,
    deleteFile,
    deleteEmptyFolder,
    importFolder,
    downloadProject,
  };
}

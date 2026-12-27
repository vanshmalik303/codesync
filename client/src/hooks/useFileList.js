import { useState } from 'react';
import { isFolderMarker } from '../utils/fileTree.js';

/**
 * Keeps the files and open tabs that are on screen. It never talks to the server.
 */
export function useFileList() {
  const [files, setFiles] = useState([]);
  const [openFileIds, setOpenFileIds] = useState([]);
  const [activeFileId, setActiveFileId] = useState(null);

  const openFiles = openFileIds
    .map((id) => files.find((file) => file.id === id))
    .filter(Boolean);
  const activeFile = files.find((file) => file.id === activeFileId) || null;

  /** Shows the files of a workspace that was just opened, with one tab open. */
  function startWithFiles(newFiles) {
    const firstFile = newFiles.find((file) => !isFolderMarker(file));
    setFiles(newFiles);
    setOpenFileIds(firstFile ? [firstFile.id] : []);
    setActiveFileId(firstFile?.id ?? null);
  }

  function openTab(fileId) {
    setActiveFileId(fileId);
    setOpenFileIds((prev) =>
      prev.includes(fileId) ? prev : [...prev, fileId]
    );
  }

  function closeTab(fileId) {
    const closedIndex = openFileIds.indexOf(fileId);
    if (closedIndex === -1) return;

    const remainingIds = openFileIds.filter((id) => id !== fileId);
    setOpenFileIds(remainingIds);

    if (fileId === activeFileId) {
      const nextIndex = Math.min(closedIndex, remainingIds.length - 1);
      setActiveFileId(remainingIds[nextIndex] ?? null);
    }
  }

  // The next three functions run for our own changes and for changes made by
  // other people, so they are safe to run twice.
  function addFile(newFile) {
    setFiles((prevFiles) => {
      const isAlreadyListed = prevFiles.some((file) => file.id === newFile.id);
      return isAlreadyListed ? prevFiles : [...prevFiles, newFile];
    });
  }

  function changeFile(changedFile) {
    setFiles((prevFiles) =>
      prevFiles.map((file) =>
        file.id === changedFile.id ? { ...file, ...changedFile } : file
      )
    );
  }

  function removeFile(fileId) {
    setFiles((prevFiles) => prevFiles.filter((file) => file.id !== fileId));
    closeTab(fileId);
  }

  return {
    files,
    openFiles,
    activeFile,
    activeFileId,
    setFiles,
    startWithFiles,
    openTab,
    closeTab,
    addFile,
    changeFile,
    removeFile,
  };
}

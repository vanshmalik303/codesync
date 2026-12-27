import { useEffect, useState } from 'react';
import TopBar from './components/TopBar.jsx';
import ActivityBar from './components/ActivityBar.jsx';
import Sidebar from './components/Sidebar.jsx';
import EditorPanel from './components/EditorPanel.jsx';
import StatusBar from './components/StatusBar.jsx';
import {
  DEFAULT_EDITOR_SETTINGS,
  loadEditorSettings,
  saveEditorSettings,
} from './config/editorConfig.js';
import {
  detectLanguageFromFilename,
  validateFileName,
} from './utils/fileHelpers.js';
import { useFileEvents } from './hooks/useFileEvents.js';
import { loadDisplayUser, saveDisplayUser } from './utils/userIdentity.js';
import { FOLDER_MARKER, isFolderMarker } from './utils/fileTree.js';
import { downloadZip } from './utils/downloadZip.js';
import { readFolder } from './utils/readFolder.js';
import * as workspaceApi from './api/workspaceApi.js';
import './App.css';

const WORKSPACE_ID_STORAGE_KEY = 'codesync_workspace_id';
const WORKSPACE_KEY_STORAGE_KEY = 'codesync_workspace_key';

const CONNECTING = { status: 'connecting', synced: false };
const NOBODY = [];

function getKeyFromUrlHash() {
  const hash = window.location.hash.replace(/^#/, '');
  return new URLSearchParams(hash).get('key');
}

function App({ account, onLogOut }) {
  const [activePanel, setActivePanel] = useState('explorer');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const [workspace, setWorkspace] = useState(null);
  const [files, setFiles] = useState([]);
  const [openFileIds, setOpenFileIds] = useState([]);
  const [activeFileId, setActiveFileId] = useState(null);

  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [newFileTrigger, setNewFileTrigger] = useState(0);
  // Every open tab stays connected, so we remember these two things for each file:
  // { 'file-1': { status: 'connected', synced: true }, 'file-2': ... }
  const [statusByFile, setStatusByFile] = useState({});
  // { 'file-1': [the people in that file], 'file-2': ... }
  const [peopleByFile, setPeopleByFile] = useState({});
  const [currentUser, setCurrentUser] = useState(() =>
    loadDisplayUser(account.name)
  );

  // Lazy initializer reads localStorage once on initial mount, not on every render.
  const [editorSettings, setEditorSettings] = useState(() =>
    loadEditorSettings()
  );

  // Sync preferences to localStorage whenever any setting changes.
  useEffect(() => {
    saveEditorSettings(editorSettings);
  }, [editorSettings]);

  function applyLoadedWorkspace(loadedWorkspace, key) {
    const loadedFiles = loadedWorkspace.files || [];
    const firstFile = loadedFiles.find((file) => !isFolderMarker(file));
    const firstFileId = firstFile?.id ?? null;

    setWorkspace({
      id: loadedWorkspace.id,
      name: loadedWorkspace.name,
      accessKey: key,
    });
    setFiles(loadedFiles);
    setOpenFileIds(firstFileId ? [firstFileId] : []);
    setActiveFileId(firstFileId);

    // Keep workspace ID + #key fragment in URL so links can be shared securely.
    const url = new URL(window.location.href);
    url.searchParams.set('workspace', loadedWorkspace.id);
    url.hash = `key=${encodeURIComponent(key)}`;
    window.history.replaceState(null, '', url.toString());
  }

  /**
   * Creates a workspace and remembers it, so the plain website address opens it next time.
   * We never remember a friend's workspace, because it would replace the user's own.
   */
  async function createOwnWorkspace() {
    const created = await workspaceApi.createWorkspace('CodeSync Workspace');
    window.localStorage.setItem(WORKSPACE_ID_STORAGE_KEY, created.id);
    window.localStorage.setItem(WORKSPACE_KEY_STORAGE_KEY, created.accessKey);
    return created;
  }

  async function loadOrCreateWorkspace() {
    setIsLoadingWorkspace(true);
    setApiError(null);

    try {
      const urlWorkspaceId = new URLSearchParams(window.location.search).get(
        'workspace'
      );
      const urlKey = getKeyFromUrlHash();
      const savedId =
        urlWorkspaceId ||
        window.localStorage.getItem(WORKSPACE_ID_STORAGE_KEY);
      const savedKey =
        urlKey || window.localStorage.getItem(WORKSPACE_KEY_STORAGE_KEY);

      let loaded = null;
      let activeKey = savedKey;

      if (savedId && savedKey) {
        try {
          loaded = await workspaceApi.getWorkspace(savedId, savedKey);
        } catch (err) {
          // If the workspace doesn't exist (404) or key is invalid (401/403), fall through only on 404.
          if (err.status !== 404) throw err;
        }
      }

      if (!loaded) {
        loaded = await createOwnWorkspace();
        activeKey = loaded.accessKey;
      }

      applyLoadedWorkspace(loaded, activeKey);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setIsLoadingWorkspace(false);
    }
  }

  // Load workspace from URL or localStorage on initial mount.
  useEffect(() => {
    loadOrCreateWorkspace();
  }, []);

  // Sync theme attribute to <html> so CSS variables apply cleanly.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', editorSettings.theme);
  }, [editorSettings.theme]);

  // Derived state: resolve open tab objects and the active file from files + IDs.
  const openFiles = openFileIds
    .map((id) => files.find((file) => file.id === id))
    .filter(Boolean);
  const activeFile = files.find((file) => file.id === activeFileId) || null;
  const collabStatus = statusByFile[activeFileId] || CONNECTING;
  const collaborators = peopleByFile[activeFileId] || NOBODY;

  function handleCollabStatusChange(fileId, status) {
    setStatusByFile((prev) => ({ ...prev, [fileId]: status }));
  }

  function handleCollaboratorsChange(fileId, people) {
    setPeopleByFile((prev) => ({ ...prev, [fileId]: people }));
  }

  function handleSelectPanel(panelId) {
    if (isSidebarOpen && activePanel === panelId) {
      setIsSidebarOpen(false);
      return;
    }
    setActivePanel(panelId);
    setIsSidebarOpen(true);
  }

  function handleToggleSidebar() {
    setIsSidebarOpen((prev) => !prev);
  }

  async function handleNewWorkspace() {
    if (isLoadingWorkspace) return;
    setIsLoadingWorkspace(true);
    setApiError(null);
    try {
      const created = await createOwnWorkspace();
      applyLoadedWorkspace(created, created.accessKey);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setIsLoadingWorkspace(false);
    }
  }

  function handleSelectFile(fileId) {
    setActiveFileId(fileId);
    setOpenFileIds((prev) =>
      prev.includes(fileId) ? prev : [...prev, fileId]
    );
  }

  function handleCloseTab(fileId) {
    const closedIndex = openFileIds.indexOf(fileId);
    if (closedIndex === -1) return;

    const remainingOpenIds = openFileIds.filter((id) => id !== fileId);
    setOpenFileIds(remainingOpenIds);

    if (fileId === activeFileId) {
      const nextIndex = Math.min(closedIndex, remainingOpenIds.length - 1);
      setActiveFileId(remainingOpenIds[nextIndex] ?? null);
    }
  }

  // The next three functions update the file list on screen. They run for our own
  // changes and for changes made by other people, so they are safe to run twice.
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
    handleCloseTab(fileId);
  }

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
      setApiError(err.message);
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
    sessionId: account.sessionId,
    onEvent: handleFileEvent,
  });

  async function handleCreateFile(rawName) {
    if (!workspace) {
      return { ok: false, error: 'Workspace is not loaded yet.' };
    }

    const check = validateFileName(rawName, files);
    if (!check.valid) {
      return { ok: false, error: check.error };
    }

    try {
      const createdFile = await workspaceApi.createFile(
        workspace.id,
        {
          name: check.normalizedName,
          language: detectLanguageFromFilename(check.normalizedName),
          content: '',
        },
        workspace.accessKey
      );

      addFile(createdFile);
      setOpenFileIds((prevIds) => [...prevIds, createdFile.id]);
      setActiveFileId(createdFile.id);
      return { ok: true, error: null };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  async function handleCreateFolder(folderPath) {
    if (!workspace) {
      return { ok: false, error: 'Workspace is not loaded yet.' };
    }
    if (files.some((file) => file.name.startsWith(`${folderPath}/`))) {
      return { ok: false, error: 'This folder already exists.' };
    }

    const markerName = `${folderPath}/${FOLDER_MARKER}`;
    if (!validateFileName(markerName, files).valid) {
      return { ok: false, error: 'Use a folder name like components.' };
    }

    try {
      const markerFile = await workspaceApi.createFile(
        workspace.id,
        { name: markerName },
        workspace.accessKey
      );
      addFile(markerFile);
      return { ok: true, error: null };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  // Deletes the hidden marker files, which makes an empty folder disappear.
  async function handleDeleteEmptyFolder(folderPath) {
    const markers = files.filter(
      (file) => file.name.startsWith(folderPath) && isFolderMarker(file)
    );
    for (const marker of markers) {
      await handleDeleteFile(marker.id);
    }
  }

  // Returns a short message for the Files panel to show.
  async function handleImportFolder(pickedFiles) {
    if (!workspace) return 'Workspace is not loaded yet.';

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
  async function handleDownloadZip() {
    if (!workspace) return 'Workspace is not loaded yet.';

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

  async function handleRenameFile(fileId, rawNewName) {
    if (!workspace) {
      return { ok: false, error: 'Workspace is not loaded yet.' };
    }

    const check = validateFileName(rawNewName, files, fileId);
    if (!check.valid) {
      return { ok: false, error: check.error };
    }

    try {
      const updatedFile = await workspaceApi.updateFile(
        workspace.id,
        fileId,
        {
          name: check.normalizedName,
          language: detectLanguageFromFilename(check.normalizedName),
        },
        workspace.accessKey
      );

      changeFile(updatedFile);
      return { ok: true, error: null };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  async function handleDeleteFile(fileId) {
    if (!workspace) return;

    try {
      await workspaceApi.deleteFile(workspace.id, fileId, workspace.accessKey);
      removeFile(fileId);
    } catch (err) {
      setApiError(err.message);
    }
  }

  // Sync Y.Text content back to workspace state when switching files or unmounting,
  // avoiding a competing controlled React value on every keystroke.
  function handleSyncContent(fileId, content) {
    setFiles((prevFiles) =>
      prevFiles.map((file) =>
        file.id === fileId ? { ...file, content } : file
      )
    );
  }

  function handleUpdateSetting(key, value) {
    setEditorSettings((prev) => ({
      ...prev,
      [key]: value,
    }));

    if (key === 'language' && activeFileId) {
      setFiles((prevFiles) =>
        prevFiles.map((file) =>
          file.id === activeFileId ? { ...file, language: value } : file
        )
      );
    }
  }

  function handleResetSettings() {
    setEditorSettings({ ...DEFAULT_EDITOR_SETTINGS });
  }

  function handleUpdateUserName(newName) {
    setCurrentUser((prev) => {
      const next = { ...prev, name: newName };
      saveDisplayUser(next);
      return next;
    });
  }

  function handleRequestNewFile() {
    setActivePanel('explorer');
    setIsSidebarOpen(true);
    setNewFileTrigger((prev) => prev + 1);
  }

  function handleToggleTheme() {
    handleUpdateSetting(
      'theme',
      editorSettings.theme === 'dark' ? 'light' : 'dark'
    );
  }

  // Global Alt-based shortcuts avoid conflicting with Monaco's Ctrl/Cmd shortcuts.
  useEffect(() => {
    function handleKeyDown(event) {
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }

      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === 'n') {
        event.preventDefault();
        handleRequestNewFile();
      } else if (key === 'b') {
        event.preventDefault();
        handleToggleSidebar();
      } else if (key === 'w' && activeFileId) {
        event.preventDefault();
        handleCloseTab(activeFileId);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeFileId, openFileIds]);

  const effectiveSettings = activeFile
    ? { ...editorSettings, language: activeFile.language }
    : editorSettings;

  return (
    <div className={`editor-shell ${isSidebarOpen ? '' : 'is-sidebar-closed'}`}>
      <TopBar
        workspaceId={workspace?.id}
        workspaceKey={workspace?.accessKey}
        workspaceName={workspace?.name}
        collaborators={collaborators}
        theme={editorSettings.theme}
        isSidebarOpen={isSidebarOpen}
        isLoading={isLoadingWorkspace}
        onToggleSidebar={handleToggleSidebar}
        onToggleTheme={handleToggleTheme}
        onNewWorkspace={handleNewWorkspace}
      />
      <ActivityBar
        activePanel={activePanel}
        isSidebarOpen={isSidebarOpen}
        onSelectPanel={handleSelectPanel}
      />
      <Sidebar
        activePanel={activePanel}
        isOpen={isSidebarOpen}
        files={files}
        activeFileId={activeFileId}
        newFileTrigger={newFileTrigger}
        currentUser={currentUser}
        collaborators={collaborators}
        onUpdateUserName={handleUpdateUserName}
        onSelectFile={handleSelectFile}
        onCreateFile={handleCreateFile}
        onCreateFolder={handleCreateFolder}
        onDeleteEmptyFolder={handleDeleteEmptyFolder}
        onImportFolder={handleImportFolder}
        onDownloadZip={handleDownloadZip}
        onRenameFile={handleRenameFile}
        onDeleteFile={handleDeleteFile}
        settings={effectiveSettings}
        onUpdateSetting={handleUpdateSetting}
        onResetSettings={handleResetSettings}
        accountName={account.name}
        onLogOut={onLogOut}
      />
      <EditorPanel
        workspaceId={workspace?.id}
        workspaceKey={workspace?.accessKey}
        sessionId={account.sessionId}
        openFiles={openFiles}
        activeFile={activeFile}
        hasFiles={files.length > 0}
        settings={effectiveSettings}
        currentUser={currentUser}
        collabStatus={collabStatus}
        isLoading={isLoadingWorkspace}
        apiError={apiError}
        onRetryConnection={loadOrCreateWorkspace}
        onDismissError={() => setApiError(null)}
        onRequestNewFile={handleRequestNewFile}
        onSelectTab={handleSelectFile}
        onCloseTab={handleCloseTab}
        onSyncContent={handleSyncContent}
        onCollabStatusChange={handleCollabStatusChange}
        onCollaboratorsChange={handleCollaboratorsChange}
        onUpdateSetting={handleUpdateSetting}
      />
      <StatusBar
        activeFile={activeFile}
        settings={effectiveSettings}
        collabStatus={collabStatus}
        collaboratorCount={collaborators.length}
      />
    </div>
  );
}

export default App;

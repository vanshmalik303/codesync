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
import { loadTempUser, saveTempUser } from './utils/userIdentity.js';
import * as workspaceApi from './api/workspaceApi.js';
import './App.css';

const WORKSPACE_ID_STORAGE_KEY = 'codesync_workspace_id';

function App() {
  const [activePanel, setActivePanel] = useState('explorer');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const [workspace, setWorkspace] = useState(null);
  const [files, setFiles] = useState([]);
  const [openFileIds, setOpenFileIds] = useState([]);
  const [activeFileId, setActiveFileId] = useState(null);

  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [collabStatus, setCollabStatus] = useState({
    status: 'disconnected',
    synced: false,
  });
  const [currentUser, setCurrentUser] = useState(() => loadTempUser());
  const [collaborators, setCollaborators] = useState([]);

  // Lazy initializer reads localStorage once on initial mount, not on every render.
  const [editorSettings, setEditorSettings] = useState(() =>
    loadEditorSettings()
  );

  // Sync preferences to localStorage whenever any setting changes.
  useEffect(() => {
    saveEditorSettings(editorSettings);
  }, [editorSettings]);

  function applyLoadedWorkspace(loadedWorkspace) {
    const loadedFiles = loadedWorkspace.files || [];
    const firstFileId = loadedFiles[0]?.id ?? null;

    setWorkspace({ id: loadedWorkspace.id, name: loadedWorkspace.name });
    setFiles(loadedFiles);
    setOpenFileIds(firstFileId ? [firstFileId] : []);
    setActiveFileId(firstFileId);
    window.localStorage.setItem(WORKSPACE_ID_STORAGE_KEY, loadedWorkspace.id);
  }

  // Load saved workspace on mount, or create a new one if none exists yet.
  useEffect(() => {
    let ignore = false;

    async function initWorkspace() {
      setIsLoadingWorkspace(true);
      setApiError(null);

      try {
        const savedId = window.localStorage.getItem(WORKSPACE_ID_STORAGE_KEY);
        let loaded = null;

        if (savedId) {
          try {
            loaded = await workspaceApi.getWorkspace(savedId);
          } catch (err) {
            // If the saved workspace no longer exists (404), create a fresh one.
            if (err.status !== 404) throw err;
          }
        }

        if (!loaded) {
          loaded = await workspaceApi.createWorkspace('CodeSync Workspace');
        }

        if (!ignore) {
          applyLoadedWorkspace(loaded);
        }
      } catch (err) {
        if (!ignore) {
          setApiError(err.message);
        }
      } finally {
        if (!ignore) {
          setIsLoadingWorkspace(false);
        }
      }
    }

    initWorkspace();
    return () => {
      ignore = true;
    };
  }, []);

  // Derived state: resolve open tab objects and the active file from files + IDs.
  const openFiles = openFileIds
    .map((id) => files.find((file) => file.id === id))
    .filter(Boolean);
  const activeFile = files.find((file) => file.id === activeFileId) || null;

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
    setIsLoadingWorkspace(true);
    setApiError(null);
    try {
      const created = await workspaceApi.createWorkspace('CodeSync Workspace');
      applyLoadedWorkspace(created);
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

  async function handleCreateFile(rawName) {
    if (!workspace) {
      return { ok: false, error: 'Workspace is not loaded yet.' };
    }

    const check = validateFileName(rawName, files);
    if (!check.valid) {
      return { ok: false, error: check.error };
    }

    try {
      const createdFile = await workspaceApi.createFile(workspace.id, {
        name: check.normalizedName,
        language: detectLanguageFromFilename(check.normalizedName),
        content: '',
      });

      setFiles((prevFiles) => [...prevFiles, createdFile]);
      setOpenFileIds((prevIds) => [...prevIds, createdFile.id]);
      setActiveFileId(createdFile.id);
      return { ok: true, error: null };
    } catch (err) {
      return { ok: false, error: err.message };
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
      const updatedFile = await workspaceApi.updateFile(workspace.id, fileId, {
        name: check.normalizedName,
        language: detectLanguageFromFilename(check.normalizedName),
      });

      setFiles((prevFiles) =>
        prevFiles.map((file) => (file.id === fileId ? updatedFile : file))
      );
      return { ok: true, error: null };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  async function handleDeleteFile(fileId) {
    if (!workspace) return;

    try {
      await workspaceApi.deleteFile(workspace.id, fileId);

      const remainingFiles = files.filter((file) => file.id !== fileId);
      const closedTabIndex = openFileIds.indexOf(fileId);
      const remainingOpenIds = openFileIds.filter((id) => id !== fileId);

      setFiles(remainingFiles);
      setOpenFileIds(remainingOpenIds);

      if (fileId === activeFileId) {
        const nextIndex = Math.min(
          closedTabIndex === -1 ? 0 : closedTabIndex,
          remainingOpenIds.length - 1
        );
        setActiveFileId(remainingOpenIds[nextIndex] ?? null);
      }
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
      saveTempUser(next);
      return next;
    });
  }

  const effectiveSettings = activeFile
    ? { ...editorSettings, language: activeFile.language }
    : editorSettings;

  return (
    <div className={`editor-shell ${isSidebarOpen ? '' : 'is-sidebar-closed'}`}>
      <TopBar
        workspaceName={workspace?.name}
        collaborators={collaborators}
        isSidebarOpen={isSidebarOpen}
        isLoading={isLoadingWorkspace}
        onToggleSidebar={handleToggleSidebar}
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
        workspaceId={workspace?.id}
        files={files}
        activeFileId={activeFileId}
        currentUser={currentUser}
        collaborators={collaborators}
        onUpdateUserName={handleUpdateUserName}
        onSelectFile={handleSelectFile}
        onCreateFile={handleCreateFile}
        onRenameFile={handleRenameFile}
        onDeleteFile={handleDeleteFile}
        settings={effectiveSettings}
        onUpdateSetting={handleUpdateSetting}
        onResetSettings={handleResetSettings}
      />
      <EditorPanel
        workspaceId={workspace?.id}
        openFiles={openFiles}
        activeFile={activeFile}
        settings={effectiveSettings}
        currentUser={currentUser}
        isLoading={isLoadingWorkspace}
        apiError={apiError}
        onDismissError={() => setApiError(null)}
        onSelectTab={handleSelectFile}
        onCloseTab={handleCloseTab}
        onSyncContent={handleSyncContent}
        onCollabStatusChange={setCollabStatus}
        onCollaboratorsChange={setCollaborators}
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

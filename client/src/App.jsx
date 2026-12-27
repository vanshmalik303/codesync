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
import { useFileActions } from './hooks/useFileActions.js';
import { useFileList } from './hooks/useFileList.js';
import { useShortcuts } from './hooks/useShortcuts.js';
import { useWorkspace } from './hooks/useWorkspace.js';
import { loadDisplayUser, saveDisplayUser } from './utils/userIdentity.js';
import './App.css';

const CONNECTING = { status: 'connecting', synced: false };
const NOBODY = [];

function App({ account, onLogOut }) {
  const [apiError, setApiError] = useState(null);

  const fileList = useFileList();
  const { activeFile, activeFileId } = fileList;

  const { workspace, isLoading, loadWorkspace, startNewWorkspace } =
    useWorkspace({ onOpen: fileList.startWithFiles, onError: setApiError });

  const fileActions = useFileActions({
    workspace,
    sessionId: account.sessionId,
    fileList,
    onError: setApiError,
  });

  const [activePanel, setActivePanel] = useState('explorer');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [newFileTrigger, setNewFileTrigger] = useState(0);
  const [editorSettings, setEditorSettings] = useState(loadEditorSettings);
  const [currentUser, setCurrentUser] = useState(() =>
    loadDisplayUser(account.name)
  );

  // Every open tab stays connected, so we remember these two things for each file:
  // { 'file-1': { status: 'connected', synced: true }, 'file-2': ... }
  const [statusByFile, setStatusByFile] = useState({});
  // { 'file-1': [the people in that file], 'file-2': ... }
  const [peopleByFile, setPeopleByFile] = useState({});

  const collabStatus = statusByFile[activeFileId] || CONNECTING;
  const collaborators = peopleByFile[activeFileId] || NOBODY;
  const effectiveSettings = activeFile
    ? { ...editorSettings, language: activeFile.language }
    : editorSettings;

  useEffect(() => {
    saveEditorSettings(editorSettings);
  }, [editorSettings]);

  // The CSS reads this attribute to pick the dark or light colors.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', editorSettings.theme);
  }, [editorSettings.theme]);

  function handleCollabStatusChange(fileId, status) {
    setStatusByFile((prev) => ({ ...prev, [fileId]: status }));
  }

  function handleCollaboratorsChange(fileId, people) {
    setPeopleByFile((prev) => ({ ...prev, [fileId]: people }));
  }

  // The editor keeps the live code. It gives us a copy when a file is closed.
  function handleSyncContent(fileId, content) {
    fileList.changeFile({ id: fileId, content });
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

  function handleRequestNewFile() {
    setActivePanel('explorer');
    setIsSidebarOpen(true);
    setNewFileTrigger((prev) => prev + 1);
  }

  function handleUpdateSetting(key, value) {
    setEditorSettings((prev) => ({ ...prev, [key]: value }));

    if (key === 'language' && activeFileId) {
      fileList.changeFile({ id: activeFileId, language: value });
    }
  }

  function handleResetSettings() {
    setEditorSettings({ ...DEFAULT_EDITOR_SETTINGS });
  }

  function handleToggleTheme() {
    const newTheme = editorSettings.theme === 'dark' ? 'light' : 'dark';
    handleUpdateSetting('theme', newTheme);
  }

  function handleUpdateUserName(newName) {
    setCurrentUser((prev) => {
      const next = { ...prev, name: newName };
      saveDisplayUser(next);
      return next;
    });
  }

  useShortcuts({
    n: handleRequestNewFile,
    b: handleToggleSidebar,
    w: () => fileList.closeTab(activeFileId),
  });

  return (
    <div className={`editor-shell ${isSidebarOpen ? '' : 'is-sidebar-closed'}`}>
      <TopBar
        workspaceId={workspace?.id}
        workspaceKey={workspace?.accessKey}
        workspaceName={workspace?.name}
        collaborators={collaborators}
        theme={editorSettings.theme}
        isSidebarOpen={isSidebarOpen}
        isLoading={isLoading}
        onToggleSidebar={handleToggleSidebar}
        onToggleTheme={handleToggleTheme}
        onNewWorkspace={startNewWorkspace}
      />
      <ActivityBar
        activePanel={activePanel}
        isSidebarOpen={isSidebarOpen}
        onSelectPanel={handleSelectPanel}
      />
      <Sidebar
        activePanel={activePanel}
        isOpen={isSidebarOpen}
        files={fileList.files}
        activeFileId={activeFileId}
        newFileTrigger={newFileTrigger}
        currentUser={currentUser}
        collaborators={collaborators}
        onUpdateUserName={handleUpdateUserName}
        onSelectFile={fileList.openTab}
        onCreateFile={fileActions.createFile}
        onCreateFolder={fileActions.createFolder}
        onDeleteEmptyFolder={fileActions.deleteEmptyFolder}
        onImportFolder={fileActions.importFolder}
        onDownloadZip={fileActions.downloadProject}
        onRenameFile={fileActions.renameFile}
        onDeleteFile={fileActions.deleteFile}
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
        openFiles={fileList.openFiles}
        activeFile={activeFile}
        hasFiles={fileList.files.length > 0}
        settings={effectiveSettings}
        currentUser={currentUser}
        collabStatus={collabStatus}
        isLoading={isLoading}
        apiError={apiError}
        onRetryConnection={loadWorkspace}
        onDismissError={() => setApiError(null)}
        onRequestNewFile={handleRequestNewFile}
        onSelectTab={fileList.openTab}
        onCloseTab={fileList.closeTab}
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

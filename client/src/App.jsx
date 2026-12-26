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
import { INITIAL_FILES } from './data/initialFiles.js';
import {
  detectLanguageFromFilename,
  generateFileId,
  validateFileName,
} from './utils/fileHelpers.js';
import './App.css';

function App() {
  const [activePanel, setActivePanel] = useState('explorer');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [files, setFiles] = useState(INITIAL_FILES);
  const [openFileIds, setOpenFileIds] = useState(() =>
    INITIAL_FILES[0]?.id ? [INITIAL_FILES[0].id] : []
  );
  const [activeFileId, setActiveFileId] = useState(
    () => INITIAL_FILES[0]?.id ?? null
  );

  // Lazy initializer reads localStorage once on initial mount, not on every render.
  const [editorSettings, setEditorSettings] = useState(() =>
    loadEditorSettings()
  );

  // Sync preferences to localStorage whenever any setting changes.
  useEffect(() => {
    saveEditorSettings(editorSettings);
  }, [editorSettings]);

  // Derived state: resolve open tab objects and the active file from files + IDs.
  const openFiles = openFileIds
    .map((id) => files.find((file) => file.id === id))
    .filter(Boolean);
  const activeFile = files.find((file) => file.id === activeFileId) || null;

  function handleSelectPanel(panelId) {
    // Clicking the already-open panel icon collapses the sidebar, matching VS Code behavior.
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

  function handleCreateFile(rawName) {
    const check = validateFileName(rawName, files);
    if (!check.valid) {
      return { ok: false, error: check.error };
    }

    const newFile = {
      id: generateFileId(),
      name: check.normalizedName,
      language: detectLanguageFromFilename(check.normalizedName),
      content: '',
    };

    setFiles((prevFiles) => [...prevFiles, newFile]);
    setOpenFileIds((prevIds) => [...prevIds, newFile.id]);
    setActiveFileId(newFile.id);
    return { ok: true, error: null };
  }

  function handleRenameFile(fileId, rawNewName) {
    const check = validateFileName(rawNewName, files, fileId);
    if (!check.valid) {
      return { ok: false, error: check.error };
    }

    setFiles((prevFiles) =>
      prevFiles.map((file) =>
        file.id === fileId
          ? {
              ...file,
              name: check.normalizedName,
              language: detectLanguageFromFilename(check.normalizedName),
            }
          : file
      )
    );
    return { ok: true, error: null };
  }

  function handleDeleteFile(fileId) {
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
  }

  function handleCodeChange(newContent) {
    if (!activeFileId) return;
    setFiles((prevFiles) =>
      prevFiles.map((file) =>
        file.id === activeFileId ? { ...file, content: newContent } : file
      )
    );
  }

  function handleUpdateSetting(key, value) {
    setEditorSettings((prev) => ({
      ...prev,
      [key]: value,
    }));

    // If language is changed from the selector while a file is open, update that file's language too.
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

  const effectiveSettings = activeFile
    ? { ...editorSettings, language: activeFile.language }
    : editorSettings;

  return (
    <div className={`editor-shell ${isSidebarOpen ? '' : 'is-sidebar-closed'}`}>
      <TopBar
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={handleToggleSidebar}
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
        onSelectFile={handleSelectFile}
        onCreateFile={handleCreateFile}
        onRenameFile={handleRenameFile}
        onDeleteFile={handleDeleteFile}
        settings={effectiveSettings}
        onUpdateSetting={handleUpdateSetting}
        onResetSettings={handleResetSettings}
      />
      <EditorPanel
        openFiles={openFiles}
        activeFile={activeFile}
        settings={effectiveSettings}
        onSelectTab={handleSelectFile}
        onCloseTab={handleCloseTab}
        onCodeChange={handleCodeChange}
        onUpdateSetting={handleUpdateSetting}
      />
      <StatusBar activeFile={activeFile} settings={effectiveSettings} />
    </div>
  );
}

export default App;

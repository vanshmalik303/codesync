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

  // Derived state: find the active file object from the files collection.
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
    const deletedIndex = files.findIndex((file) => file.id === fileId);
    if (deletedIndex === -1) return;

    const remainingFiles = files.filter((file) => file.id !== fileId);
    setFiles(remainingFiles);

    if (fileId === activeFileId) {
      const nextIndex = Math.min(deletedIndex, remainingFiles.length - 1);
      setActiveFileId(remainingFiles[nextIndex]?.id ?? null);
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
        activeFile={activeFile}
        settings={effectiveSettings}
        onCodeChange={handleCodeChange}
        onUpdateSetting={handleUpdateSetting}
      />
      <StatusBar activeFile={activeFile} settings={effectiveSettings} />
    </div>
  );
}

export default App;

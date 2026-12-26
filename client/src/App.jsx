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
import './App.css';

const INITIAL_CODE = `// Welcome to CodeSync
function greet(name) {
  return \`Hello, \${name}! Ready to code.\`;
}

console.log(greet('Developer'));
`;

function App() {
  const [activePanel, setActivePanel] = useState('explorer');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [files] = useState(INITIAL_FILES);
  const [code, setCode] = useState(INITIAL_CODE);

  // Lazy initializer reads localStorage once on initial mount, not on every render.
  const [editorSettings, setEditorSettings] = useState(() =>
    loadEditorSettings()
  );

  // Sync preferences to localStorage whenever any setting changes.
  useEffect(() => {
    saveEditorSettings(editorSettings);
  }, [editorSettings]);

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

  function handleUpdateSetting(key, value) {
    setEditorSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  function handleResetSettings() {
    setEditorSettings({ ...DEFAULT_EDITOR_SETTINGS });
  }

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
        settings={editorSettings}
        onUpdateSetting={handleUpdateSetting}
        onResetSettings={handleResetSettings}
      />
      <EditorPanel
        code={code}
        settings={editorSettings}
        onCodeChange={setCode}
        onUpdateSetting={handleUpdateSetting}
      />
      <StatusBar settings={editorSettings} />
    </div>
  );
}

export default App;

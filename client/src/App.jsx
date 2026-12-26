import { useState } from 'react';
import TopBar from './components/TopBar.jsx';
import ActivityBar from './components/ActivityBar.jsx';
import Sidebar from './components/Sidebar.jsx';
import EditorPanel from './components/EditorPanel.jsx';
import StatusBar from './components/StatusBar.jsx';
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
  const [code, setCode] = useState(INITIAL_CODE);
  const [language, setLanguage] = useState('javascript');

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
      <Sidebar activePanel={activePanel} isOpen={isSidebarOpen} />
      <EditorPanel
        code={code}
        language={language}
        onCodeChange={setCode}
        onLanguageChange={setLanguage}
      />
      <StatusBar language={language} />
    </div>
  );
}

export default App;

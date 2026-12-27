import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { loader } from '@monaco-editor/react';
import AuthGate from './components/AuthGate.jsx';
import { loadEditorSettings } from './config/editorConfig.js';
import './App.css';

// Apply the saved theme first, so the login page uses it too.
document.documentElement.dataset.theme = loadEditorSettings().theme;

// Start downloading the code editor now, while the login check is still running.
loader.init().catch(() => {});

// Mount the React component tree into the #root div in index.html.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthGate />
  </StrictMode>
);

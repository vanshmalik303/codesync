import CodeEditor from './CodeEditor.jsx';
import { SUPPORTED_LANGUAGES } from '../config/editorConfig.js';

function EditorPanel({ activeFile, settings, onCodeChange, onUpdateSetting }) {
  if (!activeFile) {
    return (
      <section className="editor-panel" aria-label="Editor">
        <div className="editor-panel__empty">
          <h2>No file selected</h2>
          <p>Select a file from the Explorer sidebar to start editing.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="editor-panel" aria-label="Editor">
      <div className="editor-panel__header">
        <div className="editor-panel__active-file">
          <span>{activeFile.name}</span>
        </div>

        <div className="editor-panel__controls">
          <label htmlFor="language-select" className="editor-panel__lang-label">
            Language
          </label>
          <select
            id="language-select"
            className="editor-panel__lang-select"
            value={activeFile.language}
            onChange={(e) => onUpdateSetting('language', e.target.value)}
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="editor-panel__body">
        <CodeEditor
          value={activeFile.content}
          settings={{ ...settings, language: activeFile.language }}
          onChange={onCodeChange}
        />
      </div>
    </section>
  );
}

export default EditorPanel;

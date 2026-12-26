import CodeEditor from './CodeEditor.jsx';
import EditorTabs from './EditorTabs.jsx';
import { SUPPORTED_LANGUAGES } from '../config/editorConfig.js';

function EditorPanel({
  openFiles,
  activeFile,
  settings,
  onSelectTab,
  onCloseTab,
  onCodeChange,
  onUpdateSetting,
}) {
  return (
    <section className="editor-panel" aria-label="Editor">
      <div className="editor-panel__header">
        <EditorTabs
          openFiles={openFiles}
          activeFileId={activeFile?.id ?? null}
          onSelectTab={onSelectTab}
          onCloseTab={onCloseTab}
        />

        {activeFile && (
          <div className="editor-panel__controls">
            <label
              htmlFor="language-select"
              className="editor-panel__lang-label"
            >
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
        )}
      </div>

      {!activeFile ? (
        <div className="editor-panel__empty">
          <h2>No file open</h2>
          <p>Select a file from the Explorer sidebar to start editing.</p>
        </div>
      ) : (
        <div className="editor-panel__body">
          <CodeEditor
            fileId={activeFile.id}
            value={activeFile.content}
            settings={{ ...settings, language: activeFile.language }}
            onChange={onCodeChange}
          />
        </div>
      )}
    </section>
  );
}

export default EditorPanel;

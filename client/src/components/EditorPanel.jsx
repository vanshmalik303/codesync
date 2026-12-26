import CodeEditor from './CodeEditor.jsx';
import EditorTabs from './EditorTabs.jsx';
import { SUPPORTED_LANGUAGES } from '../config/editorConfig.js';

function EditorPanel({
  workspaceId,
  openFiles,
  activeFile,
  settings,
  currentUser,
  isLoading,
  apiError,
  onDismissError,
  onSelectTab,
  onCloseTab,
  onSyncContent,
  onCollabStatusChange,
  onCollaboratorsChange,
  onUpdateSetting,
}) {
  return (
    <section className="editor-panel" aria-label="Editor">
      {apiError && (
        <div className="editor-panel__error-banner" role="alert">
          <span>{apiError}</span>
          <button
            type="button"
            className="editor-panel__error-close"
            onClick={onDismissError}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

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

      {isLoading ? (
        <div className="editor-panel__empty">
          <h2>Loading workspace...</h2>
          <p>Connecting to CodeSync backend.</p>
        </div>
      ) : !activeFile ? (
        <div className="editor-panel__empty">
          <h2>No file open</h2>
          <p>Select a file from the Explorer sidebar to start editing.</p>
        </div>
      ) : (
        <div className="editor-panel__body">
          <CodeEditor
            workspaceId={workspaceId}
            fileId={activeFile.id}
            initialContent={activeFile.content}
            settings={{ ...settings, language: activeFile.language }}
            currentUser={currentUser}
            onSyncContent={onSyncContent}
            onCollabStatusChange={onCollabStatusChange}
            onCollaboratorsChange={onCollaboratorsChange}
          />
        </div>
      )}
    </section>
  );
}

export default EditorPanel;

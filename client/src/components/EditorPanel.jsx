import CodeEditor from './CodeEditor.jsx';
import EditorTabs from './EditorTabs.jsx';
import { SUPPORTED_LANGUAGES } from '../config/editorConfig.js';

function EditorPanel({
  workspaceId,
  workspaceKey,
  openFiles,
  activeFile,
  hasFiles,
  settings,
  currentUser,
  collabStatus,
  isLoading,
  apiError,
  onRetryConnection,
  onDismissError,
  onRequestNewFile,
  onSelectTab,
  onCloseTab,
  onSyncContent,
  onCollabStatusChange,
  onCollaboratorsChange,
  onUpdateSetting,
}) {
  const showCollabWarning =
    activeFile && !isLoading && collabStatus?.status === 'disconnected';

  return (
    <section className="editor-panel" aria-label="Editor">
      {apiError && (
        <div className="editor-panel__error-banner" role="alert">
          <span>{apiError}</span>
          <div className="editor-panel__banner-actions">
            {!workspaceId && (
              <button
                type="button"
                className="editor-panel__retry-btn"
                onClick={onRetryConnection}
                disabled={isLoading}
              >
                Retry
              </button>
            )}
            <button
              type="button"
              className="editor-panel__error-close"
              onClick={onDismissError}
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {showCollabWarning && (
        <div className="editor-panel__warning-banner" role="status">
          Collaboration disconnected — reconnecting automatically. Edits will sync once reconnected.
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
      ) : !hasFiles ? (
        <div className="editor-panel__empty">
          <h2>This workspace is empty</h2>
          <p>Create your first file to start coding and collaborating.</p>
          <button
            type="button"
            className="editor-panel__cta-btn"
            onClick={onRequestNewFile}
          >
            + Create First File (Alt+N)
          </button>
        </div>
      ) : !activeFile ? (
        <div className="editor-panel__empty">
          <h2>No file open</h2>
          <p>
            Select a file from the Explorer sidebar or press Alt+N to create
            one.
          </p>
        </div>
      ) : (
        <div className="editor-panel__body">
          <CodeEditor
            workspaceId={workspaceId}
            workspaceKey={workspaceKey}
            fileId={activeFile.id}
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

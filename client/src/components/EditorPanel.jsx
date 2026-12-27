import { useRef } from 'react';
import CodeEditor from './CodeEditor.jsx';
import EditorTabs from './EditorTabs.jsx';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';
import OutputPanel from './OutputPanel.jsx';
import { SUPPORTED_LANGUAGES } from '../config/editorConfig.js';
import { useCodeRunner } from '../hooks/useCodeRunner.js';

function EditorPanel({
  workspaceId,
  workspaceKey,
  sessionId,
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
  const runner = useCodeRunner();
  // The editor of every open file: { 'file-1': editor, 'file-2': editor }
  const editorsRef = useRef({});

  function handleRun() {
    runner.run(editorsRef.current[activeFile.id].getValue());
  }

  const showCollabWarning =
    activeFile && !isLoading && collabStatus?.status === 'disconnected';

  return (
    <section className="editor-panel" aria-label="Editor">
      {apiError && (
        <div className="banner banner--danger" role="alert">
          <span>{apiError}</span>
          <button
            type="button"
            className="icon-btn"
            onClick={onDismissError}
            aria-label="Dismiss error"
          >
            <Icon name="close" />
          </button>
        </div>
      )}

      {showCollabWarning && (
        <div className="banner banner--warning" role="status">
          You are offline. Keep typing: your edits will sync when the connection
          returns.
        </div>
      )}

      {openFiles.length > 0 && (
        <div className="editor-panel__header">
          <EditorTabs
            openFiles={openFiles}
            activeFileId={activeFile?.id ?? null}
            onSelectTab={onSelectTab}
            onCloseTab={onCloseTab}
          />

          {activeFile && (
            <div className="editor-panel__controls">
              {activeFile.language === 'javascript' && (
                <button type="button" className="btn" onClick={handleRun}>
                  <Icon name="play" size={14} />
                  Run
                </button>
              )}
              <select
                aria-label="File language"
                className="input"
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
      )}

      {isLoading ? (
        <div className="editor-panel__empty">
          <Logo size={40} isAnimated />
          <h2>Opening your workspace</h2>
          <p>The first visit can take up to a minute while the server starts.</p>
        </div>
      ) : !workspaceId ? (
        <div className="editor-panel__empty">
          <Logo size={40} />
          <h2>Your workspace did not open</h2>
          <p>The server may still be starting. Wait a moment, then try again.</p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={onRetryConnection}
          >
            Try again
          </button>
        </div>
      ) : !hasFiles ? (
        <div className="editor-panel__empty">
          <Logo size={40} />
          <h2>Start with a file</h2>
          <p>Create one, then copy the link to code with someone else.</p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={onRequestNewFile}
          >
            <Icon name="plus" />
            Create file
          </button>
        </div>
      ) : !activeFile ? (
        <div className="editor-panel__empty">
          <Logo size={40} />
          <h2>No file open</h2>
          <p>Pick a file from the sidebar, or press Alt+N to create one.</p>
        </div>
      ) : (
        <div className="editor-panel__body">
          {/* Every open tab keeps its own editor and connection. We only hide the
              ones you are not looking at, so switching tabs is instant. */}
          {openFiles.map((file) => {
            const isActive = file.id === activeFile.id;
            return (
              <div
                key={file.id}
                className={`editor-pane ${isActive ? '' : 'is-hidden'}`}
              >
                <CodeEditor
                  workspaceId={workspaceId}
                  workspaceKey={workspaceKey}
                  sessionId={sessionId}
                  fileId={file.id}
                  previewCode={file.content}
                  isActive={isActive}
                  settings={{ ...settings, language: file.language }}
                  currentUser={currentUser}
                  onEditorReady={(editor) => {
                    editorsRef.current[file.id] = editor;
                  }}
                  onSyncContent={onSyncContent}
                  onCollabStatusChange={(status) =>
                    onCollabStatusChange(file.id, status)
                  }
                  onCollaboratorsChange={(people) =>
                    onCollaboratorsChange(file.id, people)
                  }
                />
              </div>
            );
          })}
        </div>
      )}

      {runner.status !== 'closed' && (
        <OutputPanel
          status={runner.status}
          lines={runner.lines}
          onStop={runner.stop}
          onClose={runner.close}
        />
      )}
    </section>
  );
}

export default EditorPanel;

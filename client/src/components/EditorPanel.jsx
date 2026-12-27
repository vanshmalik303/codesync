import { useRef, useState } from 'react';
import CodeEditor from './CodeEditor.jsx';
import EditorTabs from './EditorTabs.jsx';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';
import OutputPanel from './OutputPanel.jsx';
import PreviewPanel from './PreviewPanel.jsx';
import { getFilesWithCode } from '../api/workspaceApi.js';
import { SUPPORTED_LANGUAGES } from '../config/editorConfig.js';
import { useCodeRunner } from '../hooks/useCodeRunner.js';
import { buildPreviewPage } from '../utils/previewPage.js';

const RUNNABLE_LANGUAGES = ['javascript', 'python'];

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
  // null when closed, otherwise { fileId, fileName, page, error }
  const [preview, setPreview] = useState(null);
  // The editor of every open file: { 'file-1': editor, 'file-2': editor }
  const editorsRef = useRef({});

  function handleRun() {
    setPreview(null);
    const code = editorsRef.current[activeFile.id].getValue();
    runner.run(activeFile.language, code);
  }

  /** The server saves a moment after you type, so open tabs have the newest code. */
  async function getLatestFiles() {
    const savedFiles = await getFilesWithCode(workspaceId, workspaceKey);
    return savedFiles.map((file) => {
      const isOpen = openFiles.some((openFile) => openFile.id === file.id);
      if (!isOpen) return file;

      // An editor that is still loading is empty, so use the saved code instead.
      const typedCode = editorsRef.current[file.id]?.getValue();
      return { ...file, content: typedCode || file.content };
    });
  }

  async function showPreview(fileId, fileName) {
    runner.close();
    setPreview({ fileId, fileName, page: null, error: null });

    let result;
    try {
      const files = await getLatestFiles();
      const htmlFile = files.find((file) => file.id === fileId);
      result = htmlFile
        ? { page: buildPreviewPage(htmlFile, files) }
        : { error: 'This file was deleted.' };
    } catch (err) {
      result = { error: err.message };
    }
    // Stay closed if the preview was closed while the files were loading.
    setPreview((current) => current && { ...current, ...result });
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
              {RUNNABLE_LANGUAGES.includes(activeFile.language) && (
                <button type="button" className="btn" onClick={handleRun}>
                  <Icon name="play" size={14} />
                  Run
                </button>
              )}
              {activeFile.language === 'html' && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => showPreview(activeFile.id, activeFile.name)}
                >
                  <Icon name="play" size={14} />
                  Preview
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

      {preview && (
        <PreviewPanel
          fileName={preview.fileName}
          page={preview.page}
          error={preview.error}
          onRefresh={() => showPreview(preview.fileId, preview.fileName)}
          onClose={() => setPreview(null)}
        />
      )}
    </section>
  );
}

export default EditorPanel;

import { useEffect, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { MonacoBinding } from 'y-monaco';

const YJS_WS_URL =
  import.meta.env.VITE_YJS_WS_URL || 'ws://localhost:5001/yjs';

function escapeCssContent(text) {
  return String(text).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function buildRemoteCursorCss(collaborators) {
  return collaborators
    .filter((user) => !user.isLocal)
    .map(
      (user) => `
        .yRemoteSelection-${user.clientId} {
          background-color: ${user.colorLight};
        }
        .yRemoteSelectionHead-${user.clientId} {
          border-left-color: ${user.color};
        }
        .yRemoteSelectionHead-${user.clientId}::after {
          content: "${escapeCssContent(user.name)}";
          background-color: ${user.color};
        }
      `
    )
    .join('\n');
}

function CodeEditor({
  workspaceId,
  fileId,
  initialContent,
  settings,
  currentUser,
  onSyncContent,
  onCollabStatusChange,
  onCollaboratorsChange,
}) {
  const editorRef = useRef(null);
  const providerRef = useRef(null);
  const initialContentRef = useRef(initialContent);
  const currentUserRef = useRef(currentUser);
  const onSyncContentRef = useRef(onSyncContent);
  const onStatusChangeRef = useRef(onCollabStatusChange);
  const onCollaboratorsChangeRef = useRef(onCollaboratorsChange);

  const [isEditorMounted, setIsEditorMounted] = useState(false);

  initialContentRef.current = initialContent;
  currentUserRef.current = currentUser;
  onSyncContentRef.current = onSyncContent;
  onStatusChangeRef.current = onCollabStatusChange;
  onCollaboratorsChangeRef.current = onCollaboratorsChange;

  function handleEditorMount(editor) {
    editorRef.current = editor;
    setIsEditorMounted(true);
  }

  useEffect(() => {
    const editor = editorRef.current;
    if (!isEditorMounted || !editor || !workspaceId || !fileId) return;

    const model = editor.getModel();
    if (!model) return;

    // Unique room key isolates each file inside each workspace.
    const roomName = `${workspaceId}:${fileId}`;
    const doc = new Y.Doc();
    const yText = doc.getText('monaco');
    const provider = new WebsocketProvider(YJS_WS_URL, roomName, doc);
    providerRef.current = provider;

    // Publish local user's temporary display name and color to Yjs awareness.
    provider.awareness.setLocalStateField('user', currentUserRef.current);

    // Inject dynamic CSS rules for each remote collaborator's cursor color & label.
    const styleEl = document.createElement('style');
    styleEl.setAttribute('data-yjs-cursors', roomName);
    document.head.appendChild(styleEl);

    const syncCollaborators = () => {
      const states = provider.awareness.getStates();
      const users = [];

      states.forEach((state, clientId) => {
        if (!state?.user) return;
        users.push({
          clientId,
          name: state.user.name || 'Anonymous',
          color: state.user.color || '#38bdf8',
          colorLight: state.user.colorLight || 'rgba(56, 189, 248, 0.25)',
          isLocal: clientId === provider.awareness.clientID,
        });
      });

      styleEl.textContent = buildRemoteCursorCss(users);
      onCollaboratorsChangeRef.current?.(users);
    };

    onStatusChangeRef.current?.({ status: 'connecting', synced: false });

    const handleStatus = ({ status }) => {
      onStatusChangeRef.current?.({
        status,
        synced: provider.synced,
      });
    };

    const handleSync = (isSynced) => {
      // Seed initial content ONLY after initial sync completes and if room is still empty.
      if (isSynced && yText.length === 0 && initialContentRef.current) {
        yText.insert(0, initialContentRef.current);
      }
      onStatusChangeRef.current?.({
        status: provider.wsconnected ? 'connected' : 'disconnected',
        synced: isSynced,
      });
    };

    provider.on('status', handleStatus);
    provider.on('sync', handleSync);
    provider.awareness.on('change', syncCollaborators);
    syncCollaborators();

    const binding = new MonacoBinding(
      yText,
      model,
      new Set([editor]),
      provider.awareness
    );

    return () => {
      if (onSyncContentRef.current) {
        onSyncContentRef.current(fileId, yText.toString());
      }
      provider.off('status', handleStatus);
      provider.off('sync', handleSync);
      provider.awareness.off('change', syncCollaborators);
      provider.awareness.setLocalState(null);
      binding.destroy();
      provider.destroy();
      doc.destroy();
      styleEl.remove();
      providerRef.current = null;
      onCollaboratorsChangeRef.current?.([]);
      onStatusChangeRef.current?.({ status: 'disconnected', synced: false });
    };
  }, [isEditorMounted, workspaceId, fileId]);

  // Update awareness immediately if the user edits their display name.
  useEffect(() => {
    if (providerRef.current) {
      providerRef.current.awareness.setLocalStateField('user', currentUser);
    }
  }, [currentUser]);

  return (
    <Editor
      key={`${workspaceId}:${fileId}`}
      height="100%"
      width="100%"
      theme="vs-dark"
      path={fileId}
      language={settings.language}
      onMount={handleEditorMount}
      options={{
        lineNumbers: 'on',
        autoIndent: 'full',
        matchBrackets: 'always',
        automaticLayout: true,
        fontSize: settings.fontSize,
        wordWrap: settings.wordWrap ? 'on' : 'off',
        tabSize: 2,
        minimap: { enabled: settings.minimap },
        scrollBeyondLastLine: false,
      }}
    />
  );
}

export default CodeEditor;

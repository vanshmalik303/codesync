import { useEffect, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { MonacoBinding } from 'y-monaco';

const YJS_WS_URL =
  import.meta.env.VITE_YJS_WS_URL || 'ws://localhost:5001/yjs';

function CodeEditor({
  workspaceId,
  fileId,
  initialContent,
  settings,
  onSyncContent,
  onCollabStatusChange,
}) {
  const editorRef = useRef(null);
  const initialContentRef = useRef(initialContent);
  const onSyncContentRef = useRef(onSyncContent);
  const onStatusChangeRef = useRef(onCollabStatusChange);

  const [isEditorMounted, setIsEditorMounted] = useState(false);

  initialContentRef.current = initialContent;
  onSyncContentRef.current = onSyncContent;
  onStatusChangeRef.current = onCollabStatusChange;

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
      binding.destroy();
      provider.destroy();
      doc.destroy();
      onStatusChangeRef.current?.({ status: 'disconnected', synced: false });
    };
  }, [isEditorMounted, workspaceId, fileId]);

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

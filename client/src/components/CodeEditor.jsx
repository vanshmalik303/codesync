import { useEffect, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { MonacoBinding } from 'y-monaco';
import { registerEditorThemes } from '../config/editorTheme.js';

const YJS_WS_URL =
  import.meta.env.VITE_YJS_WS_URL || 'ws://localhost:5001/yjs';

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{3,8}$/;
const RGBA_COLOR_REGEX = /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/;

function escapeCssContent(text) {
  return String(text)
    .replace(/[\r\n\u0000-\u001F]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .slice(0, 32);
}

function sanitizeColor(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (HEX_COLOR_REGEX.test(trimmed) || RGBA_COLOR_REGEX.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

function buildRemoteCursorCss(collaborators) {
  return collaborators
    .filter((user) => !user.isLocal)
    .map((user) => {
      const safeId = Number(user.clientId);
      if (!Number.isInteger(safeId)) return '';
      const safeColor = sanitizeColor(user.color, '#38bdf8');
      const safeLight = sanitizeColor(
        user.colorLight,
        'rgba(56, 189, 248, 0.25)'
      );
      return `
        .yRemoteSelection-${safeId} {
          background-color: ${safeLight};
        }
        .yRemoteSelectionHead-${safeId} {
          border-left-color: ${safeColor};
        }
        .yRemoteSelectionHead-${safeId}::after {
          content: "${escapeCssContent(user.name)}";
          background-color: ${safeColor};
        }
      `;
    })
    .join('\n');
}

function CodeEditor({
  workspaceId,
  workspaceKey,
  sessionId,
  fileId,
  previewCode,
  isActive,
  settings,
  currentUser,
  onEditorReady,
  onSyncContent,
  onCollabStatusChange,
  onCollaboratorsChange,
}) {
  const editorRef = useRef(null);
  const providerRef = useRef(null);
  const currentUserRef = useRef(currentUser);
  const onSyncContentRef = useRef(onSyncContent);
  const onStatusChangeRef = useRef(onCollabStatusChange);
  const onCollaboratorsChangeRef = useRef(onCollaboratorsChange);

  const [isEditorMounted, setIsEditorMounted] = useState(false);
  // Until the live version arrives we show previewCode, which can be read but not edited.
  const [isLive, setIsLive] = useState(false);

  currentUserRef.current = currentUser;
  onSyncContentRef.current = onSyncContent;
  onStatusChangeRef.current = onCollabStatusChange;
  onCollaboratorsChangeRef.current = onCollaboratorsChange;

  function handleEditorMount(editor) {
    editorRef.current = editor;
    onEditorReady(editor);
    setIsEditorMounted(true);
  }

  useEffect(() => {
    const editor = editorRef.current;
    if (!isEditorMounted || !editor || !workspaceId || !workspaceKey || !fileId) {
      return;
    }

    const model = editor.getModel();
    if (!model) return;

    // Unique room key isolates each file inside each workspace.
    const roomName = `${workspaceId}:${fileId}`;
    const doc = new Y.Doc();
    const yText = doc.getText('monaco');
    const provider = new WebsocketProvider(YJS_WS_URL, roomName, doc, {
      params: { key: workspaceKey, session: sessionId },
    });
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
        synced: status === 'connected' ? provider.synced : false,
      });
    };

    let binding = null;

    const handleSync = (isSynced) => {
      // The live version has arrived, so connect it to the editor and allow typing.
      if (isSynced && !binding) {
        binding = new MonacoBinding(
          yText,
          model,
          new Set([editor]),
          provider.awareness
        );
        setIsLive(true);
      }

      // Server initializes Y.Doc from PostgreSQL; client never inserts initialContent.
      onStatusChangeRef.current?.({
        status: provider.wsconnected ? 'connected' : 'disconnected',
        synced: isSynced,
      });
    };

    provider.on('status', handleStatus);
    provider.on('sync', handleSync);
    provider.awareness.on('change', syncCollaborators);
    syncCollaborators();

    return () => {
      if (binding) {
        onSyncContentRef.current?.(fileId, yText.toString());
        binding.destroy();
      }
      setIsLive(false);
      provider.off('status', handleStatus);
      provider.off('sync', handleSync);
      provider.awareness.off('change', syncCollaborators);
      provider.awareness.setLocalState(null);
      provider.destroy();
      doc.destroy();
      styleEl.remove();
      providerRef.current = null;
      onCollaboratorsChangeRef.current?.([]);
      // Not "disconnected": opening this file again should not say you are offline.
      onStatusChangeRef.current?.({ status: 'connecting', synced: false });
    };
  }, [isEditorMounted, workspaceId, workspaceKey, sessionId, fileId]);

  // Friends see your name and cursor only in the file you are looking at.
  useEffect(() => {
    const awareness = providerRef.current?.awareness;
    if (!awareness) return;

    if (isActive) {
      awareness.setLocalState({
        ...awareness.getLocalState(),
        user: currentUser,
      });
    } else {
      awareness.setLocalState(null);
    }
  }, [isActive, currentUser, isEditorMounted]);

  return (
    <Editor
      key={`${workspaceId}:${fileId}`}
      height="100%"
      width="100%"
      theme={`codesync-${settings.theme}`}
      beforeMount={registerEditorThemes}
      path={fileId}
      defaultValue={previewCode}
      language={settings.language}
      onMount={handleEditorMount}
      options={{
        readOnly: !isLive,
        lineNumbers: 'on',
        autoIndent: 'full',
        matchBrackets: 'always',
        automaticLayout: true,
        fontSize: settings.fontSize,
        wordWrap: settings.wordWrap ? 'on' : 'off',
        tabSize: 2,
        minimap: {
          enabled: settings.minimap,
          scale: 3, // The biggest size, so the code in it can be read.
          maxColumn: 60, // Shows the first 60 letters of a line, so it stays narrow.
        },
        scrollBeyondLastLine: false,
      }}
    />
  );
}

export default CodeEditor;

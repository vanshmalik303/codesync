import { useEffect, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import * as Y from 'yjs';
import { MonacoBinding } from 'y-monaco';

function CodeEditor({ fileId, initialContent, settings, onSyncContent }) {
  const editorRef = useRef(null);
  const docRef = useRef(null);
  const bindingRef = useRef(null);
  const initialContentRef = useRef(initialContent);
  const onSyncContentRef = useRef(onSyncContent);

  const [isEditorMounted, setIsEditorMounted] = useState(false);

  initialContentRef.current = initialContent;
  onSyncContentRef.current = onSyncContent;

  function handleEditorMount(editor) {
    editorRef.current = editor;
    setIsEditorMounted(true);
  }

  useEffect(() => {
    const editor = editorRef.current;
    if (!isEditorMounted || !editor || !fileId) return;

    const model = editor.getModel();
    if (!model) return;

    // Create a local Yjs document and shared Y.Text for the active file.
    const doc = new Y.Doc();
    const yText = doc.getText('monaco');

    // Seed Y.Text once before binding so MonacoBinding does not duplicate content.
    const seed = initialContentRef.current;
    if (yText.length === 0 && seed) {
      yText.insert(0, seed);
    }

    // Y.Text is now the live source of truth; MonacoBinding syncs model <-> yText.
    const binding = new MonacoBinding(yText, model, new Set([editor]));

    docRef.current = doc;
    bindingRef.current = binding;

    return () => {
      // Preserve local edits in workspace state when switching files or unmounting.
      if (onSyncContentRef.current) {
        onSyncContentRef.current(fileId, yText.toString());
      }
      binding.destroy();
      doc.destroy();
      bindingRef.current = null;
      docRef.current = null;
    };
  }, [isEditorMounted, fileId]);

  return (
    <Editor
      key={fileId}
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

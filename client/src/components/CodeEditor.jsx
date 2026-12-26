import Editor from '@monaco-editor/react';

function CodeEditor({ fileId, value, settings, onChange }) {
  function handleEditorChange(newValue) {
    // Monaco can pass undefined if the model is disposed; normalize to empty string.
    onChange(newValue ?? '');
  }

  return (
    <Editor
      height="100%"
      width="100%"
      theme="vs-dark"
      path={fileId}
      language={settings.language}
      value={value}
      onChange={handleEditorChange}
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

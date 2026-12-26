import Editor from '@monaco-editor/react';

function CodeEditor({ value, language, onChange }) {
  function handleEditorChange(newValue) {
    // Monaco can pass undefined if the model is disposed; normalize to empty string.
    onChange(newValue ?? '');
  }

  return (
    <Editor
      height="100%"
      width="100%"
      theme="vs-dark"
      language={language}
      value={value}
      onChange={handleEditorChange}
      options={{
        lineNumbers: 'on',
        autoIndent: 'full',
        matchBrackets: 'always',
        automaticLayout: true,
        fontSize: 14,
        tabSize: 2,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
      }}
    />
  );
}

export default CodeEditor;

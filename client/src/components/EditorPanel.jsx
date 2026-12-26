import CodeEditor from './CodeEditor.jsx';

const LANGUAGE_OPTIONS = [
  { id: 'javascript', label: 'JavaScript' },
  { id: 'python', label: 'Python' },
  { id: 'html', label: 'HTML' },
  { id: 'css', label: 'CSS' },
];

function EditorPanel({ code, language, onCodeChange, onLanguageChange }) {
  return (
    <section className="editor-panel" aria-label="Editor">
      <div className="editor-panel__header">
        <div className="editor-panel__tabs">
          <div className="editor-panel__tab is-active">
            <span>scratch.{language === 'javascript' ? 'js' : language === 'python' ? 'py' : language}</span>
          </div>
        </div>

        <div className="editor-panel__controls">
          <label htmlFor="language-select" className="editor-panel__lang-label">
            Language
          </label>
          <select
            id="language-select"
            className="editor-panel__lang-select"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
          >
            {LANGUAGE_OPTIONS.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="editor-panel__body">
        <CodeEditor
          value={code}
          language={language}
          onChange={onCodeChange}
        />
      </div>
    </section>
  );
}

export default EditorPanel;

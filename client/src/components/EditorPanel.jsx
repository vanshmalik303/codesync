import CodeEditor from './CodeEditor.jsx';
import { SUPPORTED_LANGUAGES } from '../config/editorConfig.js';

function EditorPanel({ code, settings, onCodeChange, onUpdateSetting }) {
  const activeLang = SUPPORTED_LANGUAGES.find(
    (lang) => lang.id === settings.language
  );
  const fileExtension = activeLang ? activeLang.extension : 'txt';

  return (
    <section className="editor-panel" aria-label="Editor">
      <div className="editor-panel__header">
        <div className="editor-panel__tabs">
          <div className="editor-panel__tab is-active">
            <span>scratch.{fileExtension}</span>
          </div>
        </div>

        <div className="editor-panel__controls">
          <label htmlFor="language-select" className="editor-panel__lang-label">
            Language
          </label>
          <select
            id="language-select"
            className="editor-panel__lang-select"
            value={settings.language}
            onChange={(e) => onUpdateSetting('language', e.target.value)}
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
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
          settings={settings}
          onChange={onCodeChange}
        />
      </div>
    </section>
  );
}

export default EditorPanel;

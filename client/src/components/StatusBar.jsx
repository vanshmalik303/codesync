import { SUPPORTED_LANGUAGES } from '../config/editorConfig.js';

function StatusBar({ activeFile, settings }) {
  const activeLanguageId = activeFile ? activeFile.language : settings.language;
  const activeLang = SUPPORTED_LANGUAGES.find(
    (lang) => lang.id === activeLanguageId
  );
  const displayLanguage = activeLang ? activeLang.label : activeLanguageId;

  return (
    <footer className="status-bar">
      <div className="status-bar__left">
        <span className="status-bar__status">● Local Editor</span>
        <span>{activeFile ? activeFile.name : 'No file'}</span>
      </div>

      <div className="status-bar__right">
        <span>{settings.fontSize}px</span>
        <span>Wrap: {settings.wordWrap ? 'On' : 'Off'}</span>
        <span>UTF-8</span>
        <span>{activeFile ? displayLanguage : 'Plain Text'}</span>
      </div>
    </footer>
  );
}

export default StatusBar;

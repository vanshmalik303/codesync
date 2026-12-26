import { SUPPORTED_LANGUAGES } from '../config/editorConfig.js';

function StatusBar({ settings }) {
  const activeLang = SUPPORTED_LANGUAGES.find(
    (lang) => lang.id === settings.language
  );
  const displayLanguage = activeLang ? activeLang.label : settings.language;

  return (
    <footer className="status-bar">
      <div className="status-bar__left">
        <span className="status-bar__status">● Local Editor</span>
        <span>main</span>
      </div>

      <div className="status-bar__right">
        <span>{settings.fontSize}px</span>
        <span>Wrap: {settings.wordWrap ? 'On' : 'Off'}</span>
        <span>UTF-8</span>
        <span>{displayLanguage}</span>
      </div>
    </footer>
  );
}

export default StatusBar;

import { SUPPORTED_LANGUAGES } from '../config/editorConfig.js';

function StatusBar({ activeFile, settings, collabStatus, collaboratorCount }) {
  const activeLanguageId = activeFile ? activeFile.language : settings.language;
  const activeLang = SUPPORTED_LANGUAGES.find(
    (lang) => lang.id === activeLanguageId
  );
  const displayLanguage = activeLang ? activeLang.label : activeLanguageId;

  const statusLabel = !activeFile
    ? '● Idle'
    : collabStatus.synced
      ? '● Synced'
      : collabStatus.status === 'connected'
        ? '● Connected (syncing...)'
        : collabStatus.status === 'connecting'
          ? '● Connecting...'
          : '● Disconnected — Reconnecting...';

  return (
    <footer className="status-bar">
      <div className="status-bar__left">
        <span className="status-bar__status">{statusLabel}</span>
        <span>{activeFile ? activeFile.name : 'No file'}</span>
        {activeFile && <span>{collaboratorCount} online</span>}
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

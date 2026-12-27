import { SUPPORTED_LANGUAGES } from '../config/editorConfig.js';

function getConnectionStatus(activeFile, collabStatus) {
  if (!activeFile) return { tone: 'idle', label: 'No file open' };
  if (collabStatus.synced) return { tone: 'success', label: 'Synced' };
  if (collabStatus.status === 'connected') {
    return { tone: 'pending', label: 'Syncing…' };
  }
  if (collabStatus.status === 'connecting') {
    return { tone: 'pending', label: 'Connecting…' };
  }
  return { tone: 'danger', label: 'Offline, reconnecting…' };
}

function StatusBar({ activeFile, settings, collabStatus, collaboratorCount }) {
  const status = getConnectionStatus(activeFile, collabStatus);
  const language = SUPPORTED_LANGUAGES.find(
    (lang) => lang.id === activeFile?.language
  );

  return (
    <footer className="status-bar">
      <div className="status-bar__group">
        <span className={`status-bar__status is-${status.tone}`}>
          {status.label}
        </span>
        {activeFile && <span>{collaboratorCount} online</span>}
      </div>

      {activeFile && (
        <div className="status-bar__group">
          <span className="status-bar__detail">{settings.fontSize}px</span>
          <span className="status-bar__detail">
            Wrap {settings.wordWrap ? 'on' : 'off'}
          </span>
          <span className="status-bar__detail">UTF-8</span>
          <span>{language?.label ?? activeFile.language}</span>
        </div>
      )}
    </footer>
  );
}

export default StatusBar;

import FileExplorer from './FileExplorer.jsx';
import CollaboratorsPanel from './CollaboratorsPanel.jsx';
import {
  FONT_SIZE_RANGE,
  SUPPORTED_LANGUAGES,
} from '../config/editorConfig.js';

// The files panel draws its own header because it includes the New file button.
const PANEL_TITLES = {
  collaborators: 'People',
  settings: 'Settings',
};

function Sidebar({
  activePanel,
  isOpen,
  files,
  activeFileId,
  newFileTrigger,
  currentUser,
  collaborators,
  onUpdateUserName,
  onSelectFile,
  onCreateFile,
  onCreateFolder,
  onDeleteEmptyFolder,
  onImportFolder,
  onDownloadZip,
  onRenameFile,
  onDeleteFile,
  settings,
  onUpdateSetting,
  onResetSettings,
  accountName,
  onLogOut,
}) {
  if (!isOpen) {
    return null;
  }

  return (
    <aside className="sidebar" aria-label="Sidebar">
      {PANEL_TITLES[activePanel] && (
        <div className="sidebar__header">
          <h2>{PANEL_TITLES[activePanel]}</h2>
        </div>
      )}

      {activePanel === 'explorer' && (
        <FileExplorer
          files={files}
          activeFileId={activeFileId}
          newFileTrigger={newFileTrigger}
          onSelectFile={onSelectFile}
          onCreateFile={onCreateFile}
          onCreateFolder={onCreateFolder}
          onDeleteEmptyFolder={onDeleteEmptyFolder}
          onImportFolder={onImportFolder}
          onDownloadZip={onDownloadZip}
          onRenameFile={onRenameFile}
          onDeleteFile={onDeleteFile}
        />
      )}

      {activePanel === 'settings' && (
        <div className="sidebar__settings">
          <div className="setting-group">
            <label htmlFor="sidebar-language" className="setting-label">
              Language
            </label>
            <select
              id="sidebar-language"
              className="input"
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

          <div className="setting-group">
            <span className="setting-label">Font size</span>
            <div className="setting-stepper">
              <button
                type="button"
                className="icon-btn"
                onClick={() =>
                  onUpdateSetting(
                    'fontSize',
                    Math.max(FONT_SIZE_RANGE.min, settings.fontSize - 1)
                  )
                }
                disabled={settings.fontSize <= FONT_SIZE_RANGE.min}
                aria-label="Decrease font size"
              >
                −
              </button>
              <span className="setting-stepper__val">{settings.fontSize}px</span>
              <button
                type="button"
                className="icon-btn"
                onClick={() =>
                  onUpdateSetting(
                    'fontSize',
                    Math.min(FONT_SIZE_RANGE.max, settings.fontSize + 1)
                  )
                }
                disabled={settings.fontSize >= FONT_SIZE_RANGE.max}
                aria-label="Increase font size"
              >
                +
              </button>
            </div>
          </div>

          <label className="setting-toggle">
            <span>Word wrap</span>
            <input
              type="checkbox"
              checked={settings.wordWrap}
              onChange={(e) => onUpdateSetting('wordWrap', e.target.checked)}
            />
          </label>

          <label className="setting-toggle">
            <span>Minimap</span>
            <input
              type="checkbox"
              checked={settings.minimap}
              onChange={(e) => onUpdateSetting('minimap', e.target.checked)}
            />
          </label>

          <button
            type="button"
            className="btn"
            onClick={onResetSettings}
          >
            Reset to defaults
          </button>

          <div className="setting-group sidebar__account">
            <span className="setting-label">Logged in as {accountName}</span>
            <button type="button" className="btn" onClick={onLogOut}>
              Log out
            </button>
          </div>
        </div>
      )}

      {activePanel === 'collaborators' && (
        <CollaboratorsPanel
          currentUser={currentUser}
          collaborators={collaborators}
          onUpdateUserName={onUpdateUserName}
        />
      )}
    </aside>
  );
}

export default Sidebar;

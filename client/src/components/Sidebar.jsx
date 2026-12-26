import FileExplorer from './FileExplorer.jsx';
import CollaboratorsPanel from './CollaboratorsPanel.jsx';
import {
  FONT_SIZE_RANGE,
  SUPPORTED_LANGUAGES,
} from '../config/editorConfig.js';

function Sidebar({
  activePanel,
  isOpen,
  workspaceId,
  files,
  activeFileId,
  newFileTrigger,
  currentUser,
  collaborators,
  onUpdateUserName,
  onSelectFile,
  onCreateFile,
  onRenameFile,
  onDeleteFile,
  settings,
  onUpdateSetting,
  onResetSettings,
}) {
  if (!isOpen) {
    return null;
  }

  return (
    <aside className="sidebar" aria-label="Sidebar">
      <div className="sidebar__header">
        <span>{activePanel.toUpperCase()}</span>
      </div>

      {activePanel === 'explorer' && (
        <FileExplorer
          files={files}
          activeFileId={activeFileId}
          newFileTrigger={newFileTrigger}
          onSelectFile={onSelectFile}
          onCreateFile={onCreateFile}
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
              className="setting-select"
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
            <span className="setting-label">
              Font Size ({settings.fontSize}px)
            </span>
            <div className="setting-stepper">
              <button
                type="button"
                className="setting-stepper__btn"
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
                className="setting-stepper__btn"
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
            <span>Word Wrap</span>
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
            className="setting-reset-btn"
            onClick={onResetSettings}
          >
            Reset to Defaults
          </button>
        </div>
      )}

      {activePanel === 'collaborators' && (
        <CollaboratorsPanel
          workspaceId={workspaceId}
          currentUser={currentUser}
          collaborators={collaborators}
          onUpdateUserName={onUpdateUserName}
        />
      )}

      {activePanel !== 'explorer' &&
        activePanel !== 'settings' &&
        activePanel !== 'collaborators' && (
          <div className="sidebar__placeholder">
            <p>{activePanel} panel placeholder.</p>
            <p className="sidebar__hint">Will be wired in upcoming tasks.</p>
          </div>
        )}
    </aside>
  );
}

export default Sidebar;

import Icon from './Icon.jsx';
import { getShortName } from '../utils/fileTree.js';

function EditorTabs({ openFiles, activeFileId, onSelectTab, onCloseTab }) {
  return (
    <div className="editor-tabs" role="tablist" aria-label="Open files">
      {openFiles.map((file) => {
        const isActive = file.id === activeFileId;
        return (
          <div
            key={file.id}
            className={`editor-tab ${isActive ? 'is-active' : ''}`}
            role="presentation"
          >
            <button
              type="button"
              role="tab"
              aria-selected={isActive}
              className="editor-tab__btn"
              onClick={() => onSelectTab(file.id)}
              title={file.name}
            >
              {getShortName(file.name)}
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => onCloseTab(file.id)}
              aria-label={`Close ${file.name}`}
              title={`Close ${file.name}`}
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default EditorTabs;

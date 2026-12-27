import Icon from './Icon.jsx';

const ACTIVITY_ITEMS = [
  { id: 'explorer', label: 'Files', icon: 'files' },
  { id: 'collaborators', label: 'People', icon: 'people' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

function ActivityBar({ activePanel, isSidebarOpen, onSelectPanel }) {
  return (
    <nav className="activity-bar" aria-label="Panels">
      {ACTIVITY_ITEMS.map((item) => {
        const isActive = isSidebarOpen && activePanel === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`activity-bar__btn ${isActive ? 'is-active' : ''}`}
            onClick={() => onSelectPanel(item.id)}
            title={item.label}
            aria-label={item.label}
            aria-pressed={isActive}
          >
            <Icon name={item.icon} size={20} />
          </button>
        );
      })}
    </nav>
  );
}

export default ActivityBar;

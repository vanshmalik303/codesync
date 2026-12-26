const ACTIVITY_ITEMS = [
  { id: 'explorer', label: 'Explorer', icon: '📁' },
  { id: 'search', label: 'Search', icon: '🔍' },
  { id: 'collaborators', label: 'Collaborators', icon: '👥' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
];

function ActivityBar({ activePanel, isSidebarOpen, onSelectPanel }) {
  return (
    <nav className="activity-bar" aria-label="Activity Bar">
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
            <span aria-hidden="true">{item.icon}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default ActivityBar;

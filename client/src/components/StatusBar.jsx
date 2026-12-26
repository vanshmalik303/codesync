const LANGUAGE_LABELS = {
  javascript: 'JavaScript',
  python: 'Python',
  html: 'HTML',
  css: 'CSS',
};

function StatusBar({ language }) {
  const displayLanguage = LANGUAGE_LABELS[language] || language;

  return (
    <footer className="status-bar">
      <div className="status-bar__left">
        <span className="status-bar__status">● Local Editor</span>
        <span>main</span>
      </div>

      <div className="status-bar__right">
        <span>Ln 1, Col 1</span>
        <span>UTF-8</span>
        <span>{displayLanguage}</span>
      </div>
    </footer>
  );
}

export default StatusBar;

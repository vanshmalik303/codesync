function StatusBar() {
  return (
    <footer className="status-bar">
      <div className="status-bar__left">
        <span className="status-bar__status">● Local Shell</span>
        <span>main</span>
      </div>

      <div className="status-bar__right">
        <span>Ln 1, Col 1</span>
        <span>UTF-8</span>
        <span>JavaScript</span>
      </div>
    </footer>
  );
}

export default StatusBar;

import Icon from './Icon.jsx';

const STATUS_LABELS = {
  running: 'Running…',
  finished: 'Finished',
  stopped: 'Stopped',
};

function OutputPanel({ status, lines, onStop, onClose }) {
  return (
    <section className="output-panel" aria-label="Output">
      <div className="output-panel__header">
        <h2>Output</h2>
        <span role="status">{STATUS_LABELS[status]}</span>

        <div className="output-panel__actions">
          {status === 'running' && (
            <button type="button" className="btn btn--danger" onClick={onStop}>
              Stop
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            title="Close output"
            aria-label="Close output"
          >
            <Icon name="close" />
          </button>
        </div>
      </div>

      <div className="output-panel__lines">
        {lines.map((line, index) => (
          <pre key={index} className={line.isError ? 'is-error' : ''}>
            {line.text}
          </pre>
        ))}
        {status === 'finished' && lines.length === 0 && (
          <p>Nothing was printed. Use console.log() or print() to see a value.</p>
        )}
      </div>
    </section>
  );
}

export default OutputPanel;

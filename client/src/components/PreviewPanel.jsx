import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';

function PreviewPanel({ fileName, page, error, onRefresh, onClose }) {
  const iframeRef = useRef(null);

  useEffect(() => {
    if (page === null) return undefined;

    const blob = new Blob([page], { type: 'text/html;charset=utf-8' });
    const pageUrl = URL.createObjectURL(blob);
    iframeRef.current.src = pageUrl;
    return () => URL.revokeObjectURL(pageUrl);
  }, [page]);

  return (
    <section className="output-panel output-panel--preview" aria-label="Preview">
      <div className="output-panel__header">
        <h2>Preview</h2>
        <span role="status">{page === null && !error ? 'Loading…' : fileName}</span>

        <div className="output-panel__actions">
          <button type="button" className="btn" onClick={onRefresh}>
            Refresh
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            title="Close preview"
            aria-label="Close preview"
          >
            <Icon name="close" />
          </button>
        </div>
      </div>

      {error ? (
        <p className="output-panel__lines" role="alert">
          {error}
        </p>
      ) : (
        /* The sandbox keeps the page away from the login and the workspace.
           Never add allow-same-origin here: it would remove that protection. */
        <iframe
          ref={iframeRef}
          title={`Preview of ${fileName}`}
          sandbox="allow-scripts allow-forms"
          referrerPolicy="no-referrer"
        />
      )}
    </section>
  );
}

export default PreviewPanel;

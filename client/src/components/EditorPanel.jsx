const PLACEHOLDER_CODE = [
  "import { useState } from 'react';",
  '',
  'function greet(name) {',
  '  return `Hello, ${name}! Welcome to CodeSync.`;',
  '}',
  '',
  "console.log(greet('Developer'));",
];

function EditorPanel() {
  return (
    <section className="editor-panel" aria-label="Editor">
      <div className="editor-panel__tabs">
        <div className="editor-panel__tab is-active">
          <span>App.jsx</span>
        </div>
        <div className="editor-panel__tab">
          <span>README.md</span>
        </div>
      </div>

      <div className="editor-panel__body">
        <div className="editor-panel__notice">
          Placeholder editor surface — Monaco Editor &amp; real-time sync will be added in later tasks.
        </div>

        <div className="editor-panel__code" role="region" aria-label="Code preview">
          {PLACEHOLDER_CODE.map((line, index) => (
            <div key={index} className="editor-panel__line">
              <span className="editor-panel__line-num">{index + 1}</span>
              <code className="editor-panel__line-text">{line || ' '}</code>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default EditorPanel;

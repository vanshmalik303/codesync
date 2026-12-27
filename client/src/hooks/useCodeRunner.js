import { useEffect, useRef, useState } from 'react';
import runnerPage from '../runner/runner.html?raw';

/**
 * Runs JavaScript or Python in a sealed iframe and collects what it prints.
 * status is 'closed', 'running', 'finished' or 'stopped'.
 */
export function useCodeRunner() {
  const [status, setStatus] = useState('closed');
  const [lines, setLines] = useState([]);
  const iframeRef = useRef(null);

  // Removing the iframe also ends the code inside it, even an endless loop.
  function removeIframe() {
    iframeRef.current?.remove();
    iframeRef.current = null;
  }

  function run(language, code) {
    removeIframe();
    setLines([]);
    setStatus('running');

    const iframe = document.createElement('iframe');
    iframe.sandbox = 'allow-scripts';
    iframe.hidden = true;
    iframe.srcdoc = runnerPage;
    iframe.onload = () => iframe.contentWindow.postMessage({ language, code }, '*');
    document.body.append(iframe);
    iframeRef.current = iframe;
  }

  function stop() {
    removeIframe();
    setStatus('stopped');
  }

  function close() {
    removeIframe();
    setStatus('closed');
  }

  useEffect(() => {
    function handleMessage(event) {
      // Ignore messages that did not come from our iframe.
      if (event.source !== iframeRef.current?.contentWindow) return;

      const { type, text } = event.data || {};
      if (type === 'finished') {
        setStatus('finished');
      } else {
        const line = { isError: type === 'error', text: String(text) };
        setLines((prev) => [...prev, line]);
      }
    }

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      removeIframe();
    };
  }, []);

  return { status, lines, run, stop, close };
}

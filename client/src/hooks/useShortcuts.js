import { useEffect } from 'react';

const TYPING_FIELDS = ['INPUT', 'TEXTAREA', 'SELECT'];

/**
 * Runs a function when someone presses Alt and a letter, for example:
 * useShortcuts({ n: createFile, b: toggleSidebar })
 * We use Alt because the code editor already uses Ctrl and Cmd.
 */
export function useShortcuts(shortcuts) {
  // No dependency list, so the listener always has the newest functions.
  useEffect(() => {
    function handleKeyDown(event) {
      const isOnlyAlt =
        event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
      if (!isOnlyAlt || TYPING_FIELDS.includes(event.target?.tagName)) return;

      // On a Mac, Option + N types a symbol, so event.key is not "n".
      // event.code is always the key itself, for example "KeyN".
      const letter = event.code.replace('Key', '').toLowerCase();
      const runShortcut = shortcuts[letter];
      if (runShortcut) {
        event.preventDefault();
        runShortcut();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });
}

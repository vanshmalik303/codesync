// y-monaco (live cursors) wants its own copy of Monaco, the code editor. The page already
// loads Monaco, so these small helpers reuse that one and save a large second download.
// vite.config.js points y-monaco to this file.

export function Range(...args) {
  return new window.monaco.Range(...args);
}

export function Selection(...args) {
  return new window.monaco.Selection(...args);
}

Selection.createWithDirection = (...args) =>
  window.monaco.Selection.createWithDirection(...args);

export const SelectionDirection = { LTR: 0, RTL: 1 };

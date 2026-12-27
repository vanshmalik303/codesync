// Folders only exist because files are inside them. To keep an empty folder, we save
// this hidden file in it. Git users know the same trick.
export const FOLDER_MARKER = '.gitkeep';

export function isFolderMarker(file) {
  return getShortName(file.name) === FOLDER_MARKER;
}

/** "src/pages/home.js" becomes "home.js". */
export function getShortName(path) {
  return path.split('/').pop();
}

/**
 * Turns the list of files into rows for the Files panel, with files inside their folders.
 * "depth" says how far to indent a row. Files inside closed folders are left out.
 *
 * getTreeRows([{ name: 'src/app.js' }], []) returns:
 * [
 *   { type: 'folder', name: 'src', path: 'src/', depth: 0, isOpen: true, ... },
 *   { type: 'file', name: 'app.js', file: { name: 'src/app.js' }, depth: 1 },
 * ]
 */
export function getTreeRows(files, closedFolders) {
  const rows = [];

  function addRowsInside(folderPath, depth) {
    const folderNames = new Set();
    const filesHere = [];

    for (const file of files) {
      if (!file.name.startsWith(folderPath)) continue;

      const parts = file.name.slice(folderPath.length).split('/');
      if (parts.length > 1) {
        folderNames.add(parts[0]);
      } else if (!isFolderMarker(file)) {
        filesHere.push(file);
      }
    }

    for (const name of [...folderNames].sort()) {
      const path = `${folderPath}${name}/`;
      const isOpen = !closedFolders.includes(path);

      // An empty folder holds nothing except its hidden marker file.
      const filesInside = files.filter((file) => file.name.startsWith(path));
      const isEmpty = filesInside.every(isFolderMarker);

      rows.push({ type: 'folder', name, path, depth, isOpen, isEmpty });
      if (isOpen) addRowsInside(path, depth + 1);
    }

    filesHere.sort((a, b) => a.name.localeCompare(b.name));
    for (const file of filesHere) {
      rows.push({ type: 'file', name: getShortName(file.name), file, depth });
    }
  }

  addRowsInside('', 0);
  return rows;
}

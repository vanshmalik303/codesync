import { isValidPath } from './fileHelpers.js';

const MAX_FILES = 200;
const MAX_FILE_BYTES = 100 * 1024;
const MAX_TOTAL_BYTES = 2 * 1024 * 1024;

// These folders hold downloaded or generated files, not code people write.
const SKIPPED_FOLDERS = [
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  'coverage',
  'venv',
  '.venv',
  '__pycache__',
];

/** Files like .env hold passwords, and everyone with the link would see them. */
function isSecretFile(fileName) {
  return (
    fileName.startsWith('.env') ||
    fileName.endsWith('.pem') ||
    fileName.endsWith('.key')
  );
}

function isInSkippedFolder(path) {
  const folders = path.split('/').slice(0, -1);
  return folders.some((folder) => SKIPPED_FOLDERS.includes(folder));
}

/** Images and other non-text files contain characters that never appear in code. */
function isText(content) {
  return !content.includes('\0') && !content.includes('\uFFFD');
}

/**
 * Reads the files from a folder the user picked.
 * Returns { files: [{ name, content }], skippedCount }.
 */
export async function readFolder(pickedFiles) {
  const candidates = pickedFiles.filter(
    (file) => !isInSkippedFolder(file.webkitRelativePath)
  );

  const files = [];
  let totalBytes = 0;

  for (const file of candidates) {
    const isAllowed =
      isValidPath(file.webkitRelativePath) &&
      !isSecretFile(file.name) &&
      file.size <= MAX_FILE_BYTES;
    if (!isAllowed) continue;

    const content = await file.text();
    if (!isText(content)) continue;

    files.push({ name: file.webkitRelativePath, content });
    totalBytes += file.size;

    if (files.length > MAX_FILES || totalBytes > MAX_TOTAL_BYTES) {
      throw new Error(
        `This folder is too big. The limit is ${MAX_FILES} files or 2 MB of code.`
      );
    }
  }

  return { files, skippedCount: candidates.length - files.length };
}

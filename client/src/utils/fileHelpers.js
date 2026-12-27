const EXTENSION_TO_LANGUAGE = {
  js: 'javascript',
  jsx: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  py: 'python',
  html: 'html',
  htm: 'html',
  css: 'css',
};

/**
 * Generates a stable unique ID for a workspace file.
 */
export function generateFileId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `file-${crypto.randomUUID()}`;
  }
  return `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Detects Monaco language ID from a file's extension.
 */
export function detectLanguageFromFilename(filename) {
  const parts = filename.trim().toLowerCase().split('.');
  if (parts.length < 2) {
    return 'plaintext';
  }
  const ext = parts[parts.length - 1];
  return EXTENSION_TO_LANGUAGE[ext] || 'plaintext';
}

const MAX_PATH_LENGTH = 200;

/** Allows "app.js" and "src/app.js", but not "/app.js", "src//app.js" or "../app.js". */
export function isValidPath(path) {
  if (path.length > MAX_PATH_LENGTH || path.includes('\\')) return false;

  return path
    .split('/')
    .every(
      (part) =>
        part !== '' && part !== '.' && part !== '..' && part === part.trim()
    );
}

/**
 * Validates a file name for emptiness, invalid characters, and duplicates.
 * Pass excludeFileId when renaming so a file does not conflict with itself.
 */
export function validateFileName(rawName, files, excludeFileId = null) {
  const trimmed = rawName.trim();

  if (!trimmed) {
    return {
      valid: false,
      normalizedName: '',
      error: 'File name cannot be empty.',
    };
  }

  if (!isValidPath(trimmed)) {
    return {
      valid: false,
      normalizedName: trimmed,
      error: 'Use a name like app.js or src/app.js.',
    };
  }

  const normalizedLower = trimmed.toLowerCase();
  const isDuplicate = files.some(
    (file) =>
      file.id !== excludeFileId && file.name.toLowerCase() === normalizedLower
  );

  if (isDuplicate) {
    return {
      valid: false,
      normalizedName: trimmed,
      error: `A file named "${trimmed}" already exists.`,
    };
  }

  return {
    valid: true,
    normalizedName: trimmed,
    error: null,
  };
}

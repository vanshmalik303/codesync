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

  if (/[\\/]/.test(trimmed)) {
    return {
      valid: false,
      normalizedName: trimmed,
      error: 'Folders are not supported yet (no slashes).',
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

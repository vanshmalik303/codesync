import { describe, expect, it } from 'vitest';
import {
  detectLanguageFromFilename,
  validateFileName,
} from './fileHelpers.js';

describe('validateFileName', () => {
  const existingFiles = [
    { id: 'file-1', name: 'index.js' },
    { id: 'file-2', name: 'app.py' },
  ];

  it('accepts a valid trimmed file name', () => {
    const result = validateFileName('  styles.css  ', existingFiles);
    expect(result).toEqual({
      valid: true,
      normalizedName: 'styles.css',
      error: null,
    });
  });

  it('rejects empty or whitespace-only names', () => {
    const result = validateFileName('   ', existingFiles);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/empty/i);
  });

  it('accepts a file inside folders', () => {
    const result = validateFileName('src/pages/index.js', existingFiles);
    expect(result.valid).toBe(true);
  });

  it('rejects broken or unsafe paths', () => {
    const badPaths = ['/a.js', 'src/', 'src//a.js', '../a.js', 'src\\a.js'];
    for (const path of badPaths) {
      expect(validateFileName(path, existingFiles).valid).toBe(false);
    }
  });

  it('prevents duplicate file names case-insensitively', () => {
    const result = validateFileName('INDEX.JS', existingFiles);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/already exists/i);
  });

  it('allows keeping the same name when renaming the same file', () => {
    const result = validateFileName('index.js', existingFiles, 'file-1');
    expect(result.valid).toBe(true);
  });
});

describe('detectLanguageFromFilename', () => {
  it('maps supported extensions and falls back to plaintext', () => {
    expect(detectLanguageFromFilename('main.js')).toBe('javascript');
    expect(detectLanguageFromFilename('script.py')).toBe('python');
    expect(detectLanguageFromFilename('page.html')).toBe('html');
    expect(detectLanguageFromFilename('theme.css')).toBe('css');
    expect(detectLanguageFromFilename('notes.md')).toBe('plaintext');
  });
});

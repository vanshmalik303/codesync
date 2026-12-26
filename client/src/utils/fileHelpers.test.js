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

  it('rejects names containing slashes', () => {
    const result = validateFileName('src/index.js', existingFiles);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/slashes/i);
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

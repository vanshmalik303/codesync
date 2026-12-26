export const EDITOR_PREFERENCES_KEY = 'codesync_editor_preferences';

export const SUPPORTED_LANGUAGES = [
  { id: 'javascript', label: 'JavaScript', extension: 'js' },
  { id: 'python', label: 'Python', extension: 'py' },
  { id: 'html', label: 'HTML', extension: 'html' },
  { id: 'css', label: 'CSS', extension: 'css' },
  { id: 'plaintext', label: 'Plain Text', extension: 'txt' },
];

export const FONT_SIZE_RANGE = {
  min: 12,
  max: 24,
};

export const DEFAULT_EDITOR_SETTINGS = {
  language: 'javascript',
  fontSize: 14,
  wordWrap: false,
  minimap: false,
  theme: 'dark',
};

const VALID_LANGUAGE_IDS = new Set(SUPPORTED_LANGUAGES.map((lang) => lang.id));
const VALID_THEMES = new Set(['dark', 'light']);

/**
 * Loads and validates editor preferences from localStorage.
 * Falls back to defaults per field if stored data is missing or corrupted.
 */
export function loadEditorSettings() {
  try {
    const raw = window.localStorage.getItem(EDITOR_PREFERENCES_KEY);
    if (!raw) {
      return { ...DEFAULT_EDITOR_SETTINGS };
    }

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...DEFAULT_EDITOR_SETTINGS };
    }

    const language = VALID_LANGUAGE_IDS.has(parsed.language)
      ? parsed.language
      : DEFAULT_EDITOR_SETTINGS.language;

    const isValidFontSize =
      typeof parsed.fontSize === 'number' &&
      Number.isInteger(parsed.fontSize) &&
      parsed.fontSize >= FONT_SIZE_RANGE.min &&
      parsed.fontSize <= FONT_SIZE_RANGE.max;

    const fontSize = isValidFontSize
      ? parsed.fontSize
      : DEFAULT_EDITOR_SETTINGS.fontSize;

    const wordWrap =
      typeof parsed.wordWrap === 'boolean'
        ? parsed.wordWrap
        : DEFAULT_EDITOR_SETTINGS.wordWrap;

    const minimap =
      typeof parsed.minimap === 'boolean'
        ? parsed.minimap
        : DEFAULT_EDITOR_SETTINGS.minimap;

    const theme = VALID_THEMES.has(parsed.theme)
      ? parsed.theme
      : DEFAULT_EDITOR_SETTINGS.theme;

    return { language, fontSize, wordWrap, minimap, theme };
  } catch {
    return { ...DEFAULT_EDITOR_SETTINGS };
  }
}

/**
 * Persists editor preferences to localStorage safely.
 */
export function saveEditorSettings(settings) {
  try {
    window.localStorage.setItem(
      EDITOR_PREFERENCES_KEY,
      JSON.stringify(settings)
    );
  } catch {
    // Ignore storage quota or privacy-mode errors so the editor keeps working.
  }
}

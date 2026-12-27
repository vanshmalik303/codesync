// Monaco cannot read CSS variables, so these colors repeat the ones in App.css.
const DARK_THEME = {
  base: 'vs-dark',
  inherit: true,
  rules: [],
  colors: {
    'editor.background': '#121212',
    'editor.lineHighlightBorder': '#222222',
    'editorLineNumber.foreground': '#636363',
    'editorLineNumber.activeForeground': '#ededed',
    'editorCursor.foreground': '#f2b84b',
  },
};

const LIGHT_THEME = {
  base: 'vs',
  inherit: true,
  rules: [],
  colors: {
    'editor.background': '#ffffff',
    'editor.lineHighlightBorder': '#e6eded',
    'editorLineNumber.foreground': '#93a5a9',
    'editorLineNumber.activeForeground': '#14262b',
    'editorCursor.foreground': '#0f766e',
  },
};

export function registerEditorThemes(monaco) {
  monaco.editor.defineTheme('codesync-dark', DARK_THEME);
  monaco.editor.defineTheme('codesync-light', LIGHT_THEME);
}

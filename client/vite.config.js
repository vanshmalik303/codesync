import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // monaco-editor 0.58+ restricts deep subpath exports; alias for y-monaco.
      'monaco-editor/esm/vs/editor/editor.api.js': fileURLToPath(
        new URL(
          './node_modules/monaco-editor/esm/vs/editor/editor.api.js',
          import.meta.url
        )
      ),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5001',
    },
  },
});

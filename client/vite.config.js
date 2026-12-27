import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Stops y-monaco from adding a second copy of the code editor.
      'monaco-editor/esm/vs/editor/editor.api.js': fileURLToPath(
        new URL('./src/utils/monacoForYjs.js', import.meta.url)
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

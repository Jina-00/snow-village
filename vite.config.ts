import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Default build: normal multi-file output for web hosting (Vercel etc).
// `vite build --mode artifact` (npm run build:artifact) bundles everything into one HTML
// file instead, for the Claude artifact runtime.
export default defineConfig(({ mode }) => ({
  plugins: mode === 'artifact' ? [viteSingleFile()] : [],
  // Preact JSX (the screen UI in src/ui/) through Vite's own esbuild: no extra plugin
  esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
}));

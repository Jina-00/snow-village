import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import pkg from './package.json';

// Three pages: the landing (/), sign-in (/login/) and the village itself (/village/).
// Inputs are relative to the project root.
// Default build: normal multi-file output for web hosting (Vercel etc).
// `vite build --mode artifact` (npm run build:artifact) bundles only the village into one HTML
// file (dist/village/index.html), for the Claude artifact runtime: window.claude signs people in there.
const PAGES: Record<string, string> = { landing: 'index.html', login: 'login/index.html', village: 'village/index.html', privacy: 'privacy/index.html' };

export default defineConfig(({ mode }) => ({
  plugins: mode === 'artifact' ? [viteSingleFile()] : [],
  // public/ holds only the landing stills: the single-file village doesn't need them
  publicDir: mode === 'artifact' ? false : 'public',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  // Preact JSX (the screen UI in src/ui/) through Vite's own esbuild: no extra plugin
  esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
  build: {
    target: 'es2022', chunkSizeWarningLimit: 2000,
    rollupOptions: {
      input: mode === 'artifact' ? { village: PAGES.village } : PAGES,
    },
  },
}));

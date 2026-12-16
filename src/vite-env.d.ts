/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_AMPLITUDE_API_KEY?: string;
}
/** package.json version (vite.config.ts define) */
declare const __APP_VERSION__: string;
interface ImportMeta {
  readonly env: ImportMetaEnv;
}

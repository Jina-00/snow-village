import { defineConfig, devices } from '@playwright/test';

/*
 * E2E: the real app in a real browser, solo mode (no Supabase, so nothing is written to the shared DB).
 * `npm run test:e2e` starts its own dev server on PORT; the same specs run on a desktop and a phone.
 */
const PORT = 5180;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: 2, // WebGL runs in software (SwiftShader) headless: more workers only slow every page down
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: { args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    // a phone the size of the Mobile design (390×844) with touch, so (pointer:coarse) matches
    { name: 'mobile', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    // empty keys force solo mode and no analytics: shell variables win over .env.local
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', VITE_AMPLITUDE_API_KEY: '' },
  },
});

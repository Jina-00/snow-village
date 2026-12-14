/*
 * The onboarding is shown once per browser: after that, / goes straight on (src/landing/main.tsx).
 * /login/ always opens, so signing in from the village still works.
 */
const SEEN = 'snowman-onboarding-v1';

export function onboardingSeen() {
  try { return localStorage.getItem(SEEN) === '1'; } catch { return false; } // storage blocked: treat as a first visit
}
export function markOnboardingSeen() {
  try { localStorage.setItem(SEEN, '1'); } catch { /* storage blocked: it shows again next time */ }
}

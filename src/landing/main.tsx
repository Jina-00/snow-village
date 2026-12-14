import '../ds/tokens.css';
import '../ds/glass.css';
import '../pages/page.css';
import { render } from 'preact';
import { Onboarding } from '../pages/Onboarding';
import { onboardingSeen } from '../pages/seen';
import { hasSession, nicknameState, PAGES } from '../backend/auth-client';

/*
 * Landing (/): "나랑 눈사람 만들래?". The button brings up the sign-in card on the same page
 * (the address becomes /login/). Signed in already → straight on to the village.
 * A browser that has seen the onboarding before skips it: into the village, or to the nickname
 * step if a first sign-up never picked one.
 */
async function skip() {
  let needNick = false;
  try { needNick = await hasSession() && (await nicknameState()).needed; } catch { /* treat as signed out */ }
  location.replace(needNick ? PAGES.login : PAGES.village);
}

// dev only: ?step= still opens the onboarding (Onboarding.tsx devStep)
const forced = import.meta.env.DEV && new URLSearchParams(location.search).has('step');
if (onboardingSeen() && !forced) skip();
else render(<Onboarding start="landing" />, document.getElementById('page')!);

import '../ds/tokens.css';
import '../ds/glass.css';
import '../pages/page.css';
import { render } from 'preact';
import { Onboarding } from '../pages/Onboarding';
import { initAnalytics } from '../track';

/*
 * Landing (/): "나랑 눈사람 만들래?". The button brings up the sign-in card on the same page
 * (the address becomes /login/). It opens every time for a signed-out visitor; a signed-in one
 * is sent on by Onboarding (village, or the nickname step for a first sign-up).
 */
initAnalytics();
render(<Onboarding start="landing" />, document.getElementById('page')!);

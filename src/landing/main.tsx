import '../ds/tokens.css';
import '../ds/glass.css';
import '../pages/page.css';
import { render } from 'preact';
import { Onboarding } from '../pages/Onboarding';
import { initAnalytics } from '../track';

/*
 * Landing (/): "나랑 눈사람 만들래?". The button brings up the sign-in card on the same page
 * (the address becomes /login/). Signed in already → straight on to the village.
 */
initAnalytics();
render(<Onboarding start="landing" />, document.getElementById('page')!);

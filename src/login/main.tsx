import '../ds/tokens.css';
import '../ds/glass.css';
import '../pages/page.css';
import { render } from 'preact';
import { Onboarding } from '../pages/Onboarding';
import { initAnalytics } from '../track';

/*
 * Sign-in (/login/): the onboarding with the card already up. Social sign-in comes back here,
 * where a first sign-up picks a nickname before the village (src/pages/Onboarding.tsx).
 */
initAnalytics();
render(<Onboarding start="login" />, document.getElementById('page')!);

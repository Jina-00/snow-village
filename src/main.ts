import './ds/tokens.css';
import './ds/bundle.css';
import './ds/glass.css';
import './style.css';
import * as THREE from 'three';
import { resize } from './scene';
import { updateTreeLights, addVillageSnowman } from './village';
import { updateGlowLights } from './glowlights';
import { initDayNight, updateSky } from './daynight';
import { renderFrame, resizePost } from './post';
import { cam, updateCamera } from './camera';
import { updateSnow } from './snowfall';
import { updateTrails } from './trails';
import { initInput } from './input';
import { initUI, updateCount, toast, closeGuide, setTool } from './ui';
import { muted } from './ui/signals';
import { state } from './state';
import { boot, updateRemote } from './net';
import { updateSnowballs } from './snowballs';
import { updatePlayer, beginRoll, endRoll, throwNow, onWalkStart } from './player';
import { updatePrints } from './footprints';
import { initPlazas } from './plazas-ui';
import { initChat, updateChat } from './chat';
import { initTags, updateTags } from './snowtags';
import { initCard } from './card';
import { initGuide } from './guide';
import { initFeedback } from './feedback';
import { takeRolled } from './tools/roll';
import { isMuted, setMuted, setRollSpeed, unlockAudio } from './audio';
import { initCapture, takePhoto } from './capture';
import { initAnalytics } from './track';
import { initVillageStats, noteFrame } from './village-stats';

initAnalytics();
initVillageStats();

addVillageSnowman();

initUI({
  rollDown: beginRoll, rollUp: endRoll, throwBall: throwNow,
  photo: () => takePhoto(),
  mute: () => { unlockAudio(); setMuted(!isMuted()); muted.value = isMuted(); toast(isMuted() ? '소리를 껐어!' : '소리를 켰어!', 1200); },
});
muted.value = isMuted();
initDayNight();
initInput();
initPlazas();
onWalkStart(closeGuide); // the usage guide folds away once you start walking
onWalkStart(() => { if (state.tool !== 'none') setTool('none'); }); // walking away ends decorating / erasing
initChat();
initTags();
initCard();
const onResize = () => { resize(); resizePost(innerWidth, innerHeight); };
addEventListener('resize', onResize); onResize();

const clock = new THREE.Clock();
function frame() {
  const raw = clock.getDelta(), dt = Math.min(raw, 0.05), t = clock.elapsedTime;
  noteFrame(raw);
  updatePlayer(dt);
  updateCamera();
  updateSky();
  updateSnow(dt, t, cam.target.x, cam.target.z);
  updateTrails(dt);
  setRollSpeed(dt > 0 ? takeRolled() / dt : 0);
  updatePrints(t);
  updateTreeLights(t);
  updateGlowLights(t, dt);
  updateRemote(dt);
  updateSnowballs(dt);
  updateChat();
  updateTags();
  renderFrame();
  requestAnimationFrame(frame);
}
updateCount(); frame(); initCapture();
boot().finally(() => { initGuide(); initFeedback(); }); // both need to know whether I'm signed in

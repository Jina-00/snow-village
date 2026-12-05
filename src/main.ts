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
import { initUI, updateCount, toast, closeGuide } from './ui';
import { boot, updateRemote } from './net';
import { renderChips } from './people-ui';
import { updatePlayer, beginRoll, endRoll, onWalkStart } from './player';
import { updatePrints } from './footprints';
import { initPlazas } from './plazas-ui';
import { initChat, updateChat } from './chat';
import { initTags, updateTags } from './snowtags';
import { initCard } from './card';
import { takeRolled } from './tools/roll';
import { isMuted, setMuted, setRollSpeed, unlockAudio } from './audio';
import { initCapture, takePhoto } from './capture';

addVillageSnowman();

function syncSoundButton() {
  const b = document.querySelector('#btn-sound')!;
  b.setAttribute('aria-pressed', String(isMuted())); b.setAttribute('aria-label', isMuted() ? '소리 켜기 (M)' : '소리 끄기 (M)');
}
initUI({
  rollDown: beginRoll, rollUp: endRoll,
  photo: () => takePhoto(),
  mute: () => { unlockAudio(); setMuted(!isMuted()); syncSoundButton(); toast(isMuted() ? '소리를 껐어요.' : '소리를 켰어요.', 1200); },
});
syncSoundButton();
initDayNight();
initInput();
initPlazas();
onWalkStart(closeGuide); // the usage guide folds away once you start walking
initChat();
initTags();
initCard();
const onResize = () => { resize(); resizePost(innerWidth, innerHeight); };
addEventListener('resize', onResize); onResize();

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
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
  updateChat();
  updateTags();
  renderFrame();
  requestAnimationFrame(frame);
}
updateCount(); renderChips(); frame(); boot(); initCapture();

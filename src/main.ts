import './ds/tokens.css';
import './ds/bundle.css';
import './ds/glass.css';
import './style.css';
import * as THREE from 'three';
import { scene, resize } from './scene';
import { updateTreeLights } from './village';
import { updateGlowLights } from './glowlights';
import { initDayNight, updateSky } from './daynight';
import { renderFrame, resizePost } from './post';
import { cam, updateCamera } from './camera';
import { build } from './items';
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
import { heightAt } from './world';
import type { ItemData } from './state';

/* a snowman that belongs to the village, by the north path */
(function () {
  const x = -8, z = -10, y0 = heightAt(x, z);
  const parts: ItemData[] = [{ kind: 'ball', x, y: y0 + 0.75, z, r: 0.85, a: 1 }, { kind: 'ball', x, y: y0 + 1.9, z, r: 0.6, a: 2 }, { kind: 'ball', x, y: y0 + 2.75, z, r: 0.42, a: 3 }];
  parts.forEach(p => scene.add(build(p)));
  const head = new THREE.Vector3(x, y0 + 2.75, z), face = new THREE.Vector3(0.55, 0, 1).normalize();
  const add = (kind: ItemData['kind'], dir: THREE.Vector3, extra: Partial<ItemData> & { c0?: THREE.Vector3; r0?: number } = {}) => {
    dir.normalize(); const c = extra.c0 || head, r = extra.r0 || 0.42;
    const A = c.clone().addScaledVector(dir, r * 0.98);
    const { c0: _c, r0: _r, ...rest } = extra;
    scene.add(build({ kind, x: A.x, y: A.y, z: A.z, nx: dir.x, ny: dir.y, nz: dir.z, ...rest }));
  };
  add('stone', face.clone().add(new THREE.Vector3(-0.35, 0.3, 0)), { s: 0.06 });
  add('stone', face.clone().add(new THREE.Vector3(0.3, 0.3, -0.15)), { s: 0.06 });
  add('carrot', face.clone());
  const mid = new THREE.Vector3(x, y0 + 1.9, z);
  add('stick', new THREE.Vector3(-0.9, 0.1, 0.4), { c0: mid, r0: 0.6, v: 0.3 });
  add('stick', new THREE.Vector3(0.9, 0.1, -0.4), { c0: mid, r0: 0.6, v: 0.75 });
  [0.25, -0.05].forEach(h => add('stone', face.clone().add(new THREE.Vector3(0, h, 0)), { c0: mid, r0: 0.6, s: 0.065 }));
  // a scarf at the neck and a hat, showing off the new decorations
  scene.add(build({ kind: 'scarf', x, y: y0 + 2.43, z, nx: face.x, ny: 0, nz: face.z, s: 0.28, c: 0 }));
  scene.add(build({ kind: 'hat', x, y: y0 + 2.75 + 0.4, z, nx: 0.05, ny: 1, nz: 0.05, s: 0.42, c: 0 }));
})();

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

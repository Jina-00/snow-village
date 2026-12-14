import * as THREE from 'three';
import { scene } from '../scene';
import { M } from '../materials';
import { ballGeo, addItem } from '../items';
import { r3 } from '../util';
import { heightAt } from '../world';
import { sendPresence } from '../net';
import { drawTrail } from '../trails';
import { sfx } from '../audio';
import { track } from '../track';
import { noteBall } from '../village-stats';

/** A snowball being pushed along the ground in front of the walker (hold Q). */
let rolling: { x: number; z: number; dist: number; r: number } | null = null;
let rollMesh: THREE.Mesh | null = null;
/** distance rolled since the audio loop last asked (drives the crunch volume) */
let rolledSinceFrame = 0;
export function takeRolled() { const d = rolledSinceFrame; rolledSinceFrame = 0; return rolling ? d : 0; }
export const rollState = () => rolling;
export const START_R = 0.25;

export function startRoll(x: number, z: number) {
  rolling = { x, z, dist: 0, r: START_R };
  rollMesh = new THREE.Mesh(ballGeo, M.snow); rollMesh.castShadow = true; rollMesh.scale.setScalar(START_R);
  rollMesh.position.set(x, heightAt(x, z) + START_R * 0.86, z); scene.add(rollMesh);
  sendRollPresence();
}
const axis = new THREE.Vector3();
/** Push the ball to a new ground point: it turns over, grows and presses a groove. */
export function rollTo(x: number, z: number) {
  if (!rolling || !rollMesh) return;
  const dx = x - rolling.x, dz = z - rolling.z, d = Math.hypot(dx, dz);
  if (d < 0.0005) return;
  const step = Math.min(d, 3), px = rolling.x, pz = rolling.z, pr = rolling.r;
  rolling.dist += step; rolledSinceFrame += step; rolling.x = x; rolling.z = z;
  rolling.r = Math.min(1.4, START_R + rolling.dist * 0.065);
  axis.set(dz, 0, -dx).normalize(); rollMesh.rotateOnWorldAxis(axis, d / rolling.r);
  rollMesh.scale.setScalar(rolling.r); rollMesh.position.set(x, heightAt(x, z) + rolling.r * 0.86, z);
  drawTrail(px, pz, x, z, pr, rolling.r);
  sendRollPresence();
}
/** Let go: the ball stays where it is (a tap without pushing leaves nothing). */
export function finishRoll() {
  if (!rolling) return;
  if (rolling.dist < 0.15) {
    track('roll_cancelled', { roll_distance: r3(rolling.dist) });
    cancelRoll(); return;
  }
  const r = r3(rolling.r), x = rolling.x, z = rolling.z;
  const id = addItem({ kind: 'ball', x: r3(x), y: r3(heightAt(x, z) + r * 0.86), z: r3(z), r, a: r3(Math.random() * 6.28) });
  if (id) noteBall(r);
  cancelRoll();
  sfx.thump(r * 0.5);
}
export function cancelRoll() {
  if (rollMesh) { scene.remove(rollMesh); rollMesh = null; }
  if (rolling) { rolling = null; sendPresence({ roll: null }); }
}
function sendRollPresence() {
  if (!rolling) return;
  sendPresence({ roll: [+rolling.x.toFixed(2), +(heightAt(rolling.x, rolling.z) + rolling.r * 0.86).toFixed(2), +rolling.z.toFixed(2), +rolling.r.toFixed(2)] });
}

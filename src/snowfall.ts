import * as THREE from 'three';
import { OFF } from './debug';
import { scene } from './scene';
import { flakeTex } from './textures';
import { isTouch, mulberry } from './util';

const N = isTouch ? 1800 : 3200, SB = { x: 70, y: 32, z: 70 };
const pos = new Float32Array(N * 3), spd = new Float32Array(N);
{ const r = mulberry(7); for (let i = 0; i < N; i++) { pos[i * 3] = (r() - 0.5) * SB.x; pos[i * 3 + 1] = r() * SB.y; pos[i * 3 + 2] = (r() - 0.5) * SB.z; spd[i] = 0.6 + r() * 1.1; } }
const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
if (!OFF.has('snow')) scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.16, map: flakeTex(), transparent: true, depthWrite: false, color: 0xffffff })));

export function updateSnow(dt: number, t: number, cx: number, cz: number) {
  if (OFF.has('snow')) return;
  const P = pos;
  for (let i = 0; i < N; i++) {
    const j = i * 3; P[j + 1] -= spd[i] * dt; P[j] += Math.sin(t * 0.8 + i) * dt * 0.25;
    if (P[j + 1] < 0) P[j + 1] += SB.y;
    if (P[j] - cx > SB.x / 2) P[j] -= SB.x; else if (P[j] - cx < -SB.x / 2) P[j] += SB.x;
    if (P[j + 2] - cz > SB.z / 2) P[j + 2] -= SB.z; else if (P[j + 2] - cz < -SB.z / 2) P[j + 2] += SB.z;
  }
  geo.attributes.position.needsUpdate = true;
}

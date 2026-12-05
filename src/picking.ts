import * as THREE from 'three';
import { camera, canvas } from './scene';
import { state } from './state';
import { heightAt, PLAY_HALF } from './world';
import type { BallHit } from './decorations';

export const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), tmp = new THREE.Vector3();
type P = { clientX: number; clientY: number };

export function setRay(e: P) {
  const r = canvas.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
export function groundHit(e: P) {
  setRay(e); let y = 0;
  for (let i = 0; i < 3; i++) { plane.constant = -y; if (!ray.ray.intersectPlane(plane, tmp)) return null; y = heightAt(tmp.x, tmp.z); }
  if (Math.abs(tmp.x) > PLAY_HALF || Math.abs(tmp.z) > PLAY_HALF) return null;
  return { x: tmp.x, y, z: tmp.z };
}
function ballMeshes() { const a: THREE.Object3D[] = []; state.items.forEach(it => { if (it.d.kind === 'ball') a.push(it.obj); }); return a; }
export function ballHit(e: P): BallHit | null {
  setRay(e); const h = ray.intersectObjects(ballMeshes(), false)[0]; if (!h) return null;
  const id = h.object.userData.id as string, it = state.items.get(id);
  return it ? { h, it, id } : null;
}
export function anyHit(e: P): string | null {
  setRay(e); const a: THREE.Object3D[] = []; state.items.forEach(it => a.push(it.obj));
  const h = ray.intersectObjects(a, true)[0]; return h ? (h.object.userData.id as string) : null;
}

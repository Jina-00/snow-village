import * as THREE from 'three';
import { camera, sun } from './scene';
import { heightAt } from './world';
import { sunOffset } from './daynight';

export const cam = { theta: 0.35, phi: 1.08, dist: 17, target: new THREE.Vector3(0, 1.2, 0), goal: new THREE.Vector3(0, 1.2, 0) };
export function updateCamera() {
  cam.phi = Math.min(1.56, Math.max(0.25, cam.phi)); cam.dist = Math.min(48, Math.max(4, cam.dist));
  cam.target.lerp(cam.goal, 0.12);
  const t = cam.target, s = Math.sin(cam.phi);
  camera.position.set(t.x + cam.dist * s * Math.sin(cam.theta), t.y + cam.dist * Math.cos(cam.phi), t.z + cam.dist * s * Math.cos(cam.theta));
  const gy = heightAt(camera.position.x, camera.position.z) + 0.6; if (camera.position.y < gy) camera.position.y = gy;
  // dragged down low, the view tilts up past the walker so you can look at the sky
  const up = Math.max(0, cam.phi - 1.25) * 28;
  camera.lookAt(t.x, t.y + up, t.z);
  // sun (or moon at night) direction comes from the time of day
  sun.position.set(t.x + sunOffset.x, t.y + sunOffset.y, t.z + sunOffset.z); sun.target.position.copy(t);
}

import * as THREE from 'three';

/** A small bundled-up villager: coat and beanie in the player's colour. Faces +z. */
const coatGeo = new THREE.CapsuleGeometry(0.27, 0.42, 4, 12);
const headGeo = new THREE.SphereGeometry(0.21, 16, 12);
const hatGeo = new THREE.SphereGeometry(0.225, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
const pomGeo = new THREE.SphereGeometry(0.075, 10, 8);
const scarfGeo = new THREE.TorusGeometry(0.2, 0.06, 8, 20); scarfGeo.rotateX(Math.PI / 2);
const limbGeo = new THREE.CapsuleGeometry(0.075, 0.26, 3, 8); limbGeo.translate(0, -0.17, 0); // pivot at the top
const eyeGeo = new THREE.SphereGeometry(0.025, 6, 6);
const skin = new THREE.MeshStandardMaterial({ color: 0xf2d5c4, roughness: 0.8 });
const dark = new THREE.MeshStandardMaterial({ color: 0x24324f, roughness: 0.9 });
const white = new THREE.MeshStandardMaterial({ color: 0xf7f9ff, roughness: 0.9 });
const mats = new Map<string, THREE.MeshStandardMaterial>();
const coatMat = (c: string) => { let m = mats.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }); mats.set(c, m); } return m; };

export interface Avatar { group: THREE.Group; body: THREE.Group; legs: THREE.Mesh[]; arms: THREE.Mesh[]; phase: number }

export function buildAvatar(color: string): Avatar {
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  const coat = new THREE.Mesh(coatGeo, coatMat(color)); coat.position.y = 0.62; body.add(coat);
  const head = new THREE.Mesh(headGeo, skin); head.position.y = 1.16; body.add(head);
  const hat = new THREE.Mesh(hatGeo, coatMat(color)); hat.position.y = 1.2; body.add(hat);
  const pom = new THREE.Mesh(pomGeo, white); pom.position.y = 1.44; body.add(pom);
  const scarf = new THREE.Mesh(scarfGeo, white); scarf.position.y = 0.97; body.add(scarf);
  for (const sx of [-0.075, 0.075]) { const e = new THREE.Mesh(eyeGeo, dark); e.position.set(sx, 1.18, 0.195); body.add(e); }
  const legs = [-0.12, 0.12].map(sx => { const l = new THREE.Mesh(limbGeo, dark); l.position.set(sx, 0.36, 0); group.add(l); return l; });
  const arms = [-0.33, 0.33].map(sx => { const a = new THREE.Mesh(limbGeo, coatMat(color)); a.position.set(sx, 0.86, 0); a.rotation.z = sx > 0 ? 0.25 : -0.25; body.add(a); return a; });
  group.traverse(o => { o.castShadow = true; });
  return { group, body, legs, arms, phase: 0 };
}

/** Walk cycle; `speed` in world units per second (0 = standing). */
export function animateAvatar(a: Avatar, speed: number, dt: number) {
  const k = Math.min(1, speed / 3);
  a.phase += dt * (4 + speed * 2.4) * (k > 0.05 ? 1 : 0);
  const s = Math.sin(a.phase) * k;
  a.legs[0].rotation.x = s * 0.7; a.legs[1].rotation.x = -s * 0.7;
  a.arms[0].rotation.x = -s * 0.6; a.arms[1].rotation.x = s * 0.6;
  a.body.position.y = Math.abs(Math.cos(a.phase)) * 0.05 * k;
  if (k <= 0.05) { // settle back to standing
    for (const l of [...a.legs, ...a.arms]) l.rotation.x *= 0.8;
  }
}

import * as THREE from 'three';
import type { ItemData } from './state';

/**
 * The village's own snowman, as items: three balls, stone eyes, a carrot nose, twig arms, stone buttons,
 * a scarf and a top hat. The village puts it by the north path (village.ts); the landing page shows the same
 * snowman, alone (src/pages/snowman3d.ts). Pure data, no scene: build each with items.ts build / decorations.ts buildDeco.
 * (x, z) is where it stands, y0 the ground height there. The first three items are the balls.
 */
export function villageSnowmanParts(x: number, y0: number, z: number): ItemData[] {
  const out: ItemData[] = [
    { kind: 'ball', x, y: y0 + 0.75, z, r: 0.85, a: 1 },
    { kind: 'ball', x, y: y0 + 1.9, z, r: 0.6, a: 2 },
    { kind: 'ball', x, y: y0 + 2.75, z, r: 0.42, a: 3 },
  ];
  const head = new THREE.Vector3(x, y0 + 2.75, z), face = new THREE.Vector3(0.55, 0, 1).normalize();
  const add = (kind: ItemData['kind'], dir: THREE.Vector3, extra: Partial<ItemData> & { c0?: THREE.Vector3; r0?: number } = {}) => {
    dir.normalize(); const c = extra.c0 || head, r = extra.r0 || 0.42;
    const A = c.clone().addScaledVector(dir, r * 0.98);
    const { c0: _c, r0: _r, ...rest } = extra;
    out.push({ kind, x: A.x, y: A.y, z: A.z, nx: dir.x, ny: dir.y, nz: dir.z, ...rest });
  };
  add('stone', face.clone().add(new THREE.Vector3(-0.35, 0.3, 0)), { s: 0.06 });
  add('stone', face.clone().add(new THREE.Vector3(0.3, 0.3, -0.15)), { s: 0.06 });
  add('carrot', face.clone());
  const mid = new THREE.Vector3(x, y0 + 1.9, z);
  add('stick', new THREE.Vector3(-0.9, 0.1, 0.4), { c0: mid, r0: 0.6, v: 0.3 });
  add('stick', new THREE.Vector3(0.9, 0.1, -0.4), { c0: mid, r0: 0.6, v: 0.75 });
  [0.25, -0.05].forEach(h => add('stone', face.clone().add(new THREE.Vector3(0, h, 0)), { c0: mid, r0: 0.6, s: 0.065 }));
  // a scarf at the neck and a hat
  out.push({ kind: 'scarf', x, y: y0 + 2.43, z, nx: face.x, ny: 0, nz: face.z, s: 0.28, c: 0 });
  out.push({ kind: 'hat', x, y: y0 + 2.75 + 0.4, z, nx: 0.05, ny: 1, nz: 0.05, s: 0.42, c: 0 });
  return out;
}

/** which way the village snowman faces (its eyes and nose point here) */
export const SNOWMAN_FACE = new THREE.Vector3(0.55, 0, 1).normalize();

import * as THREE from 'three';
import { grainTex } from './textures';
import { DECO_COLORS } from './state';

/** the snowball grain. Made here, not in scene.ts, so the landing page can build snowmen without the village scene;
 * scene.ts raises its anisotropy once the renderer exists. */
export const ballGrain = grainTex(23, 256, 3, 2, 1);

export const M: Record<string, THREE.MeshStandardMaterial> = {
  snow: new THREE.MeshStandardMaterial({ color: 0xf6f9ff, roughness: 0.85, map: ballGrain, bumpMap: ballGrain, bumpScale: 0.09 }),
  stone: new THREE.MeshStandardMaterial({ color: 0x26272c, roughness: 0.55 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: 0.95 }),
  carrot: new THREE.MeshStandardMaterial({ color: 0xf2761c, roughness: 0.6 }),
  felt: new THREE.MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.9 }),
};
DECO_COLORS.forEach((c, i) => {
  M['c' + i] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 });
  M['m' + i] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.45 }); // painted metal (bucket)
});

const ghostCache = new Map<string, THREE.MeshStandardMaterial>();
export function mat(name: string, ghost = false, tint?: string) {
  if (!ghost && !tint) return M[name];
  const k = name + '|' + (tint || '');
  let m = ghostCache.get(k);
  if (!m) {
    m = M[name].clone(); m.transparent = true; m.opacity = 0.5; m.depthWrite = false;
    if (tint) m.color.set(tint).lerp(new THREE.Color(0xffffff), 0.55);
    ghostCache.set(k, m);
  }
  return m;
}

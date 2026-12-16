import * as THREE from 'three';
import { OFF, PR_CAP } from './debug';
import { heightAt, WORLD_HALF } from './world';
import { grainTex, glintTex } from './textures';
import { applyTrailShader, TRAIL_SIZE } from './trails';
import { ballGrain } from './materials';
import { track } from './track';

export const canvas = document.querySelector('#c') as HTMLCanvasElement;

export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, PR_CAP));
renderer.shadowMap.enabled = !OFF.has('shadows'); renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;

canvas.addEventListener('webglcontextlost', () => track('webgl_context_lost'));

export const scene = new THREE.Scene();
// daylight in a blue valley: blue air, blue shadows, white snow
export const SKY = 0x5e8ace;
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.FogExp2(SKY, 0.0105);
export const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);

// the sun's shadows only cover a box around what the camera looks at: fade them out over its outer 30%
// so they don't appear and vanish along a hard line while walking. Patched into three's shader chunk, so it
// has to run before the first material compiles.
{
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment, end = 'return mix( 1.0, shadow, shadowIntensity );';
  if (chunk.includes(end)) THREE.ShaderChunk.shadowmap_pars_fragment = chunk.replace(end, // first one: getShadow (directional)
    `vec2 fromCentre = abs( shadowCoord.xy - 0.5 ) * 2.0;
    shadow = mix( shadow, 1.0, smoothstep( 0.7, 1.0, max( fromCentre.x, fromCentre.y ) ) );
    ${end}`);
  else console.warn('그림자 셰이더가 바뀌어 가장자리를 흐리게 하지 못했어');
}

// shadows are lit only by the hemisphere, so its colours set the illustration's blue shade
export const hemi = new THREE.HemisphereLight(0x73a2ea, 0x4273cc, 1.9);
scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xfffcf4, 3.4);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
{ const sc = sun.shadow.camera; sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 110; }
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun); scene.add(sun.target);

const aniso = renderer.capabilities.getMaxAnisotropy();
const groundGrain = grainTex(11, 512, 90, 90, aniso);
ballGrain.anisotropy = aniso; // made in materials.ts
export { ballGrain };
export const roofGrain = grainTex(31, 256, 1.5, 1.5, aniso);
const groundGlint = glintTex(12, 512, 90, 90);
export const roofGlint = glintTex(32, 256, 1.5, 1.5);
export { aniso };

/* ground: dense grid where tracks can be pressed (centre), coarse beyond */
function groundGeometry() {
  const half = WORLD_HALF, inner = TRAIL_SIZE / 2, fine = 0.4, coarse = 3;
  const ticks: number[] = [];
  for (let v = -half; v < -inner; v += coarse) ticks.push(v);
  for (let v = -inner; v < inner; v += fine) ticks.push(v);
  for (let v = inner; v <= half; v += coarse) ticks.push(v);
  if (ticks[ticks.length - 1] < half) ticks.push(half);
  const n = ticks.length, pos = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, x = ticks[i], z = ticks[j];
    pos.set([x, heightAt(x, z), z], k * 3);
    uv.set([(x + half) / (2 * half), 1 - (z + half) / (2 * half)], k * 2);
  }
  const idx = new Uint32Array((n - 1) * (n - 1) * 6);
  let o = 0;
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    idx[o++] = a; idx[o++] = c; idx[o++] = b; idx[o++] = b; idx[o++] = c; idx[o++] = d;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  return g;
}
const groundGeo = groundGeometry();
const groundMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 1, roughnessMap: groundGlint, map: groundGrain, bumpMap: groundGrain, bumpScale: 0.055 });
applyTrailShader(groundMat);
export const ground = new THREE.Mesh(groundGeo, groundMat);
ground.receiveShadow = true; scene.add(ground);

export function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}

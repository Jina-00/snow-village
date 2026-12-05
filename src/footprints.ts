import * as THREE from 'three';
import { OFF } from './debug';
import { scene } from './scene';
import { heightAt } from './world';
import { trailDepthAt } from './trails';

/** Boot prints pressed into the snow; each fades out as new snow settles into it. */
const MAX = 900, FADE = 75; // prints kept, seconds until a print is filled in

function printTex() {
  const W = 64, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  // sole: rounded toe, narrow waist, heel; filled with shadowed blue, darker toward the rim (the walls)
  const sole = new Path2D();
  sole.ellipse(32, 38, 22, 32, 0, 0, Math.PI * 2);
  sole.ellipse(32, 98, 17, 22, 0, 0, Math.PI * 2);
  sole.rect(18, 50, 28, 40);
  const g = x.createRadialGradient(32, 64, 6, 32, 64, 70);
  g.addColorStop(0, 'rgba(150,175,225,0.55)'); g.addColorStop(1, 'rgba(70,105,180,0.9)');
  x.fillStyle = g; x.fill(sole);
  // tread lines
  x.strokeStyle = 'rgba(60,90,160,0.45)'; x.lineWidth = 3;
  for (let y = 18; y < 116; y += 11) { x.beginPath(); x.moveTo(14, y); x.lineTo(50, y); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const geo = new THREE.PlaneGeometry(0.16, 0.3); geo.rotateX(-Math.PI / 2);
const birth = new Float32Array(MAX).fill(-1e6);
const birthAttr = new THREE.InstancedBufferAttribute(birth, 1);
geo.setAttribute('aBirth', birthAttr);
const uTime = { value: 0 };
const mat = new THREE.MeshStandardMaterial({ map: printTex(), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
mat.onBeforeCompile = (sh) => {
  sh.uniforms.uTime = uTime;
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float aBirth;\nuniform float uTime;\nvarying float vFade;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>\nvFade = 1.0 - clamp((uTime - aBirth) / ${FADE.toFixed(1)}, 0.0, 1.0);`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying float vFade;')
    .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vFade;');
};
const mesh = new THREE.InstancedMesh(geo, mat, MAX);
mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.renderOrder = 1;
const zero = new THREE.Matrix4().makeScale(0, 0, 0);
for (let i = 0; i < MAX; i++) mesh.setMatrixAt(i, zero);
if (!OFF.has('prints')) scene.add(mesh);

let next = 0;
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
/** Press one print at (x, z) facing `heading` (radians, 0 = +z). */
export function stampPrint(x: number, z: number, heading: number) {
  q.setFromAxisAngle(up, heading);
  p.set(x, heightAt(x, z) - trailDepthAt(x, z) + 0.012, z);
  mesh.setMatrixAt(next, m4.compose(p, q, one));
  birth[next] = uTime.value;
  mesh.instanceMatrix.addUpdateRange(next * 16, 16); mesh.instanceMatrix.needsUpdate = true;
  birthAttr.addUpdateRange(next, 1); birthAttr.needsUpdate = true;
  next = (next + 1) % MAX;
}
export function updatePrints(t: number) { uTime.value = t; }

/** Leaves alternating left/right prints behind something walking. */
export class Stepper {
  private dist = 0; private side = 1; private lx = NaN; private lz = NaN;
  /** returns true when a print was pressed */
  step(x: number, z: number, heading: number): boolean {
    if (isNaN(this.lx)) { this.lx = x; this.lz = z; return false; }
    const d = Math.hypot(x - this.lx, z - this.lz); this.lx = x; this.lz = z;
    if (d > 4) { this.dist = 0; return false; } // teleported
    this.dist += d;
    if (this.dist < 0.42) return false;
    this.dist = 0; this.side = -this.side;
    const rx = Math.cos(heading), rz = -Math.sin(heading); // right-hand side of the walker
    stampPrint(x + rx * this.side * 0.11, z + rz * this.side * 0.11, heading);
    return true;
  }
}

import * as THREE from 'three';
import { OFF } from './debug';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { renderer, scene, camera } from './scene';

/**
 * Printed-illustration finish: after tone mapping, a fixed paper grain that is strongest in the
 * mid-tones (stippled blue shadows) and gentle on bright snow, plus a slight colour flattening.
 */
const GrainShader = {
  uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2(1, 1) }, grain: { value: 1.6 } },
  vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform vec2 res; uniform float grain; varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 px = floor(vUv * res / grain);
      float n = hash(px) - 0.5, n2 = hash(px + 17.0) - 0.5;
      float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
      float mid = 4.0 * l * (1.0 - l);
      // stipple: mid-tones break into light and dark flecks
      c.rgb += n * 0.068 * (0.12 + mid) + n2 * 0.009; // grain strength (was 0.13 / 0.019)
      // flatten slightly toward poster-like tones
      c.rgb = mix(c.rgb, floor(c.rgb * 18.0 + 0.5) / 18.0, 0.35);
      gl_FragColor = vec4(clamp(c.rgb, 0.0, 1.0), c.a);
    }`,
};

const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new OutputPass());
const grainPass = new ShaderPass(GrainShader);
composer.addPass(grainPass);

/** printed-paper grain on/off; off renders straight to the screen (no extra full-screen passes) */
export const GRAIN = !OFF.has('grain');

export function renderFrame() { if (GRAIN) composer.render(); else renderer.render(scene, camera); }
export function resizePost(w: number, h: number) {
  if (!GRAIN) return;
  const pr = renderer.getPixelRatio();
  composer.setPixelRatio(pr); composer.setSize(w, h);
  grainPass.uniforms.res.value.set(w * pr, h * pr);
  grainPass.uniforms.grain.value = Math.max(1, pr * 0.9);
}

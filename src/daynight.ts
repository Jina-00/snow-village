import * as THREE from 'three';
import { OFF, PR_CAP } from './debug';
import { scene, renderer, hemi, sun, camera } from './scene';
import { setLamps } from './village';
import { setGlowStrength } from './glowlights';
import { mulberry } from './util';

/**
 * Day and night follow the viewer's real local clock: a blue winter day, a violet dusk/dawn with a
 * low warm sun, and a deep-blue night lit by the moon and the villagers' windows.
 * (Add ?time=21.5 to the address to preview another hour.)
 */
interface Look {
  sky: number; hemiSky: number; hemiGround: number; hemiI: number;
  sun: number; sunI: number; dir: [number, number, number];
  exposure: number; lamp: number; halo: number; night: number;
}
const DAY: Look = { sky: 0x5a8ad6, hemiSky: 0x6fa2f2, hemiGround: 0x3d74d6, hemiI: 1.9, sun: 0xfffcf4, sunI: 3.4, dir: [-30, 26, 14], exposure: 1.0, lamp: 1.5, halo: 0.42, night: 0 };
const DUSK: Look = { sky: 0x6c6fc0, hemiSky: 0x8c8ee0, hemiGround: 0x3b4a9c, hemiI: 1.5, sun: 0xffa978, sunI: 2.4, dir: [-38, 10, 16], exposure: 0.97, lamp: 2.4, halo: 0.62, night: 0.35 };
// night is only as dark as dusk, just cooler: moonlit blue rather than sunset violet
const NIGHT: Look = { sky: 0x5662b4, hemiSky: 0x7a8ade, hemiGround: 0x33449a, hemiI: 1.5, sun: 0xc8d6ff, sunI: 2.1, dir: [22, 34, -12], exposure: 0.97, lamp: 3.0, halo: 0.75, night: 1 };

/** hours (0-24) of the viewer's local time, or the ?time= override */
function hourNow() {
  const q = new URLSearchParams(location.search).get('time');
  const o = q === null ? NaN : parseFloat(q);
  if (o >= 0 && o < 24) return o;
  const d = new Date(); return d.getHours() + d.getMinutes() / 60;
}
/** which two looks to blend, and how far, for an hour of the day */
function lookAt(h: number): [Look, Look, number] {
  const seg: [number, number, Look, Look][] = [
    [5.5, 6.5, NIGHT, DUSK], [6.5, 7.5, DUSK, DAY],     // dawn
    [16.5, 17.5, DAY, DUSK], [17.5, 18.5, DUSK, NIGHT], // dusk
  ];
  for (const [a, b, from, to] of seg) if (h >= a && h < b) { const t = (h - a) / (b - a); return [from, to, t * t * (3 - 2 * t)]; }
  return h >= 7.5 && h < 16.5 ? [DAY, DAY, 0] : [NIGHT, NIGHT, 0];
}

export const sunOffset = new THREE.Vector3(...DAY.dir);
const ca = new THREE.Color(), cb = new THREE.Color();
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixC = (out: THREE.Color, a: number, b: number, t: number) => out.copy(ca.setHex(a)).lerp(cb.setHex(b), t);

/* night sky: twinkling stars (a few big bright ones) and a moon, only where the horizon shows */
const STARS = 2400;
const starGeo = new THREE.BufferGeometry();
{
  const r = mulberry(99), pos = new Float32Array(STARS * 3), size = new Float32Array(STARS), phase = new Float32Array(STARS), warm = new Float32Array(STARS);
  for (let i = 0; i < STARS; i++) {
    // denser toward the horizon, which is the part of the sky the camera usually sees
    const a = r() * Math.PI * 2, y = 0.06 + Math.pow(r(), 1.4) * 0.92, s = Math.sqrt(1 - y * y);
    pos.set([Math.cos(a) * s * 320, y * 320, Math.sin(a) * s * 320], i * 3);
    const big = r() < 0.05;
    size[i] = big ? 8 + r() * 6 : 2.2 + r() * 2.6;
    phase[i] = r() * Math.PI * 2;
    warm[i] = r() < 0.25 ? 1 : 0; // some stars a touch golden
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  starGeo.setAttribute('aWarm', new THREE.BufferAttribute(warm, 1));
}
const starMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uScale: { value: Math.min(devicePixelRatio, PR_CAP) } },
  vertexShader: /* glsl */`
    attribute float aSize; attribute float aPhase; attribute float aWarm;
    uniform float uTime; uniform float uScale;
    varying float vTw; varying float vBig; varying float vWarm;
    void main() {
      // each star breathes at its own pace; twinkle = brightness and a little size
      vTw = 0.55 + 0.45 * sin(uTime * (1.3 + fract(aPhase * 3.7) * 2.2) + aPhase);
      vBig = step(5.0, aSize); vWarm = aWarm;
      gl_PointSize = aSize * uScale * (0.8 + 0.3 * vTw);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */`
    uniform float uOpacity; varying float vTw; varying float vBig; varying float vWarm;
    void main() {
      vec2 p = gl_PointCoord - 0.5; float d = length(p);
      float core = smoothstep(0.5, 0.0, d); core = core * core * 1.4;
      // big stars get a soft halo and a faint four-point sparkle
      float spikes = vBig * (max(0.0, 1.0 - abs(p.x) * 14.0) + max(0.0, 1.0 - abs(p.y) * 14.0)) * smoothstep(0.5, 0.1, d) * 0.6;
      float a = (core + spikes) * vTw * uOpacity;
      vec3 c = mix(vec3(0.92, 0.96, 1.0), vec3(1.0, 0.9, 0.7), vWarm);
      gl_FragColor = vec4(c * a, a);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const stars = new THREE.Points(starGeo, starMat); stars.frustumCulled = false; if (!OFF.has('stars')) scene.add(stars);
const moonMat = new THREE.MeshBasicMaterial({ color: 0xf4f1e2, transparent: true, opacity: 0, fog: false });
const moon = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 16), moonMat); scene.add(moon);

function apply() {
  const [a, b, t] = lookAt(hourNow());
  const bg = scene.background as THREE.Color, fog = scene.fog as THREE.FogExp2;
  mixC(bg, a.sky, b.sky, t); fog.color.copy(bg);
  mixC(hemi.color, a.hemiSky, b.hemiSky, t); mixC(hemi.groundColor, a.hemiGround, b.hemiGround, t);
  hemi.intensity = mix(a.hemiI, b.hemiI, t);
  mixC(sun.color, a.sun, b.sun, t); sun.intensity = mix(a.sunI, b.sunI, t);
  sunOffset.set(mix(a.dir[0], b.dir[0], t), mix(a.dir[1], b.dir[1], t), mix(a.dir[2], b.dir[2], t));
  renderer.toneMappingExposure = mix(a.exposure, b.exposure, t);
  const night = mix(a.night, b.night, t);
  setLamps(mix(a.lamp, b.lamp, t), mix(a.halo, b.halo, t), 0.55 + night * 0.9); // tree lights glow more after dark
  setGlowStrength(night); // and cast light on the snow
  starMat.uniforms.uOpacity.value = Math.max(0, night * 1.3 - 0.3); moonMat.opacity = night;
  stars.visible = moon.visible = night > 0.05;
  document.documentElement.dataset.time = night > 0.6 ? 'night' : night > 0.2 ? 'dusk' : 'day';
}
/** keep the sky dome and moon around the camera so they read as infinitely far */
export function updateSky() {
  starMat.uniforms.uTime.value = performance.now() / 1000;
  stars.position.copy(camera.position);
  moon.position.set(camera.position.x + 140, camera.position.y + 120, camera.position.z - 200);
}
export function initDayNight() { apply(); setInterval(apply, 30000); }

import * as THREE from 'three';
import { ballGeo } from '../ballgeo';
import { M } from '../materials';
import { buildDeco } from '../decorations';
import { villageSnowmanParts, SNOWMAN_FACE } from '../snowman-parts';

/*
 * The landing page's snowman: the village's own snowman (src/snowman-parts.ts), built from the same balls,
 * materials and GLB decorations, lit like the village (scene.ts: blue hemisphere + warm sun, neutral tone
 * mapping) on a transparent canvas over the onboarding sky. Loaded lazily by src/pages/Onboarding.tsx, which
 * shows the still (public/landing/snowman.png) until the first frame is drawn.
 * Sways from its base like the design (±2.2°, 3.4 s); with reduced motion it stands still.
 */

const SWAY_S = 3.4, SWAY_RAD = THREE.MathUtils.degToRad(2.2);

export function mountSnowman(canvas: HTMLCanvasElement, opts: { still: boolean; onReady: () => void }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x6fa2f2, 0x3d74d6, 1.9));
  const sun = new THREE.DirectionalLight(0xfffcf4, 3.4);
  sun.position.set(-4, 7, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  { const c = sun.shadow.camera; c.left = -3; c.right = 3; c.top = 4; c.bottom = -1; c.near = 1; c.far = 20; }
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun);

  // the snowman, turned so its face looks at us (a little to our left, for depth)
  const pivot = new THREE.Group(), body = new THREE.Group();
  for (const d of villageSnowmanParts(0, 0, 0)) {
    let o: THREE.Object3D;
    if (d.kind === 'ball') {
      o = new THREE.Mesh(ballGeo, M.snow); o.scale.setScalar(d.r!);
      o.rotation.set(d.a || 0, (d.a || 0) * 1.7, 0); o.position.set(d.x, d.y, d.z);
    } else o = buildDeco(d, false);
    o.traverse(m => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    body.add(o);
  }
  body.rotation.y = -Math.atan2(SNOWMAN_FACE.x, SNOWMAN_FACE.z) - 0.18;
  pivot.add(body); scene.add(pivot);

  // a soft shadow on the snow under it, nothing else of the ground
  const catcher = new THREE.Mesh(new THREE.CircleGeometry(2.4, 40), new THREE.ShadowMaterial({ color: 0x1d3a9e, opacity: 0.28 }));
  catcher.rotation.x = -Math.PI / 2; catcher.receiveShadow = true; scene.add(catcher);

  // framed like the still: hat to base, arms inside the frame
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  const target = new THREE.Vector3(0, 1.72, 0);
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // fit 3.75 units of height (snowman ≈ 3.6 with the hat) or 4.2 of width (arms), whichever needs more room
    const halfV = THREE.MathUtils.degToRad(camera.fov / 2), needH = 3.75, needW = 4.2;
    const dist = Math.max(needH / 2 / Math.tan(halfV), needW / 2 / (Math.tan(halfV) * camera.aspect));
    camera.position.set(0, target.y + dist * 0.12, dist); camera.lookAt(target);
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();

  let raf = 0, ready = false, t0 = performance.now();
  function frame(now: number) {
    const t = (now - t0) / 1000;
    if (!opts.still) {
      // sway from the base like the design: tilt left/right, a little squash in between
      const ph = (t / SWAY_S) * Math.PI * 2, sq = 0.015 * Math.abs(Math.cos(ph));
      pivot.rotation.z = Math.sin(ph) * SWAY_RAD;
      pivot.scale.set(1 + sq, 1 - sq, 1 + sq);
    }
    renderer.render(scene, camera);
    if (!ready) { ready = true; opts.onReady(); }
    // still: keep drawing for a few seconds while the GLB decorations arrive, then stop
    if (!opts.still || t < 4) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf); ro.disconnect();
    catcher.geometry.dispose(); (catcher.material as THREE.Material).dispose();
    renderer.dispose();
  };
}

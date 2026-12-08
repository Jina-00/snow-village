import * as THREE from 'three';
import { mulberry } from './util';

/** Grainy snow: tileable speckle noise used as both colour and bump. Darker flecks lean blue, not grey. */
export function grainTex(seed: number, size: number, rx: number, ry: number, aniso: number) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d')!, img = x.createImageData(size, size), r = mulberry(seed);
  const coarse = new Float32Array((size / 4) * (size / 4)); for (let i = 0; i < coarse.length; i++) coarse[i] = r();
  const mid = new Float32Array((size / 2) * (size / 2)); for (let i = 0; i < mid.length; i++) mid[i] = r();
  for (let y = 0; y < size; y++) for (let X = 0; X < size; X++) {
    const f = r(), m = mid[(y >> 1) * (size / 2) + (X >> 1)], k = coarse[(y >> 2) * (size / 4) + (X >> 2)];
    let v = 255 - Math.pow(f, 7) * 22 - Math.pow(m, 8) * 12 - k * 4;
    if (f > 0.996) v = 255;
    v = Math.max(228, Math.min(255, v));
    const d = 255 - v, i = (y * size + X) * 4;
    img.data[i] = v - 4 - d * 0.9; img.data[i + 1] = v - 2 - d * 0.35; img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}

/** Roughness map (green channel): matte snow with sparse glossy crystals that glint in the sun. */
export function glintTex(seed: number, size: number, rx: number, ry: number) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d')!, img = x.createImageData(size, size), r = mulberry(seed);
  for (let i = 0; i < size * size; i++) {
    const g = r() > 0.99 ? 130 : 235, o = i * 4;
    img.data[o] = img.data[o + 1] = img.data[o + 2] = g; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  return t;
}

export function flakeTex() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d')!, g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

/** Frost speckle for the cedars: mid-grey with dense white flecks (multiplied by a light blue). */
export function frostTex(seed: number, aniso: number) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d')!, r = mulberry(seed);
  x.fillStyle = '#9aa6b8'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 14000; i++) {
    const v = r();
    x.fillStyle = v < 0.8 ? `rgba(255,255,255,${0.6 + r() * 0.4})` : `rgba(70,85,120,${0.25 + r() * 0.3})`;
    const s = 0.8 + r() * 1.8; x.fillRect(r() * S, r() * S, s, s);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}

/** warm lamplight filling a window pane, brighter in the middle (for emissive maps) */
function lampFill(x: CanvasRenderingContext2D, px: number, py: number, w: number, h: number) {
  const g = x.createRadialGradient(px + w / 2, py + h / 2, 1, px + w / 2, py + h / 2, Math.max(w, h) * 0.7);
  g.addColorStop(0, '#fff1d6'); g.addColorStop(1, '#ffb55e');
  x.fillStyle = g; x.fillRect(px, py, w, h);
}

/** Dark timber wall: boards, a beam and a row of pale paper windows. `glow`: just the lit panes. */
export function woodTex(aniso: number, glow = false) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d')!, r = mulberry(5);
  x.fillStyle = glow ? '#000' : '#4b2f24'; x.fillRect(0, 0, S, S);
  if (!glow) {
    for (let i = 0; i < S; i += 8) { x.fillStyle = `rgba(0,0,0,${0.12 + r() * 0.12})`; x.fillRect(0, i, S, 1); }
    x.fillStyle = '#2e1c16'; x.fillRect(0, 30, S, 5); x.fillRect(0, 100, S, 5);
  }
  if (glow) lampFill(x, 14, 48, 100, 28); else { x.fillStyle = '#d8ccb0'; x.fillRect(14, 48, 100, 28); }
  x.fillStyle = glow ? '#000' : '#3a241c'; for (let i = 14; i <= 114; i += 20) x.fillRect(i, 48, 3, 28); x.fillRect(14, 61, 100, 2);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}

/** Gable end of a steep thatched house: brown boards with tiers of small lattice windows. */
export function gableTex(aniso: number, glow = false) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d')!;
  x.fillStyle = glow ? '#000' : '#563626'; x.fillRect(0, 0, S, S);
  if (!glow) { x.fillStyle = '#2e1c16'; for (let y = 0; y < S; y += 32) x.fillRect(0, y, S, 4); }
  x.fillStyle = '#cdbf9f';
  for (let y = 10; y < S; y += 32) for (let i = 8; i < S; i += 30) { if (glow) lampFill(x, i, y, 20, 14); else x.fillRect(i, y, 20, 14); }
  x.fillStyle = glow ? '#000' : '#3a241c';
  for (let y = 10; y < S; y += 32) for (let i = 8; i < S; i += 30) { x.fillRect(i + 9, y, 2, 14); x.fillRect(i, y + 6, 20, 2); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}

/** Soft round falloff (white, alpha fading to the edge) for window halos. */
export function glowTex() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d')!, g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

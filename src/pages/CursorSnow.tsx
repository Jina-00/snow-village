import { useEffect, useRef } from 'preact/hooks';

/*
 * Snow that falls from the pointer on the onboarding (landing, sign-in, nickname): moving the mouse (or dragging a finger) sheds a few
 * flakes that drift down, sway and melt away. One 2D canvas over the scene, pointer-events off.
 * A fixed pool of particles is reused (no allocation per frame), and the loop stops when none are left.
 * Not mounted with prefers-reduced-motion (src/pages/Onboarding.tsx).
 */

const MAX = 260;          // pool size
const STEP = 9;           // px of pointer travel per flake
const LIFE = Math.fround(2.6); // seconds a flake lives (as a float32, so it compares equal to the pool's ages)

export function CursorSnow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext('2d');
    if (!ctx) return;
    // particle pool: position, velocity, size, age (≥ LIFE = free), sway phase
    const x = new Float32Array(MAX), y = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX);
    const r = new Float32Array(MAX), age = new Float32Array(MAX).fill(LIFE), ph = new Float32Array(MAX);
    let next = 0, alive = 0, raf = 0, last = 0, lx = NaN, ly = NaN, dpr = 1;

    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
    }
    const ro = new ResizeObserver(resize); ro.observe(cv); resize();

    function spawn(px: number, py: number, dx: number, dy: number) {
      const i = next; next = (next + 1) % MAX;
      if (age[i] >= LIFE) alive++;
      x[i] = px + (Math.random() - 0.5) * 10; y[i] = py + (Math.random() - 0.5) * 10;
      // a little of the pointer's own motion, then mostly falling
      vx[i] = dx * 0.6 + (Math.random() - 0.5) * 40; vy[i] = dy * 0.3 + 10 + Math.random() * 30;
      r[i] = 1.2 + Math.random() * 2.8; age[i] = Math.random() * 0.3; ph[i] = Math.random() * 6.28;
    }

    function onMove(e: PointerEvent) {
      const b = cv.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
      if (Number.isNaN(lx)) { lx = px; ly = py; return; }
      const dx = px - lx, dy = py - ly, d = Math.hypot(dx, dy);
      if (d < STEP) return;
      const n = Math.min(4, Math.floor(d / STEP));
      for (let k = 1; k <= n; k++) spawn(lx + (dx * k) / n, ly + (dy * k) / n, dx, dy);
      lx = px; ly = py;
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }
    const onLeave = () => { lx = ly = NaN; };

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.clearRect(0, 0, cv.width, cv.height);
      ctx!.fillStyle = '#ffffff';
      for (let i = 0; i < MAX; i++) {
        if (age[i] >= LIFE) continue;
        age[i] += dt;
        if (age[i] >= LIFE) { alive--; continue; }
        vx[i] *= 1 - 1.8 * dt;                                // the push from the pointer fades
        vy[i] += (38 - vy[i]) * 0.9 * dt;                     // settles to a gentle fall
        x[i] += (vx[i] + Math.sin(age[i] * 3 + ph[i]) * 18) * dt;
        y[i] += vy[i] * dt;
        const t = age[i] / LIFE;
        ctx!.globalAlpha = (t < 0.1 ? t / 0.1 : 1 - (t - 0.1) / 0.9) * 0.95;
        ctx!.beginPath(); ctx!.arc(x[i], y[i], r[i], 0, 6.2832); ctx!.fill();
      }
      ctx!.globalAlpha = 1;
      raf = alive > 0 ? requestAnimationFrame(frame) : 0;
      if (!raf) ctx!.clearRect(0, 0, cv.width, cv.height);
    }

    addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf); ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} class="ob-cursor-snow" aria-hidden="true" />;
}

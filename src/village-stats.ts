import { state } from './state';
import { nearestPlaza } from './world';
import { player } from './player';
import { currentPeers } from './net';
import { snowballCounts } from './snowballs';
import { track, addUserProp, setUserProps, setVillageContext, useBeacon, flushEvents } from './track';

/** What happens in one visit to the village: per-event counters and the village_left summary. */
let balls = 0, stacks = 0, decos = 0, maxPeers = 0, firstBallAt = 0, left = false;

/** frames per second, one bucket per whole number (fixed size: nothing is allocated per frame) */
const FPS = new Uint32Array(241);
let frames = 0;
export function noteFrame(dt: number) {
  if (dt <= 0 || dt > 1) return; // a hidden tab, not a slow frame
  FPS[Math.min(240, Math.round(1 / dt))]++; frames++;
}
function fpsAt(p: number) {
  let n = 0;
  for (let i = 0; i < FPS.length; i++) { n += FPS[i]; if (n >= frames * p) return i; }
  return 0;
}

const otherPeers = () => currentPeers().reduce((n, p) => n + (p.sameTab ? 0 : 1), 0);
export function notePeers() { maxPeers = Math.max(maxPeers, otherPeers()); }

export const villageMode = () => (state.db ? (state.uid && !state.uid.startsWith('local-') ? 'shared' : 'viewer') : 'solo');

export function noteBall(radius: number) {
  if (!firstBallAt) firstBallAt = performance.now();
  track('ball_rolled', { radius: Math.round(radius * 100) / 100, nth_in_session: ++balls });
}
export function noteStack(height: number, method: 'carry' | 'drag') {
  stacks++;
  track('snowman_stacked', {
    height, method,
    sec_since_first_ball: firstBallAt ? Math.round((performance.now() - firstBallAt) / 1000) : null,
  });
  addUserProp('snowmen_stacked_total');
}
export function noteDecoration(kind: string, color: number) {
  decos++;
  track('decoration_added', { deco_kind: kind, color_index: color });
}

export function initVillageStats() {
  setVillageContext(() => ({
    mode: villageMode(),
    plaza: nearestPlaza(player.pos.x, player.pos.z).id,
    peers_count: otherPeers(),
  }));
  setUserProps({ is_touch: matchMedia('(pointer: coarse)').matches });
  addEventListener('pagehide', () => {
    if (left) return;
    left = true;
    const { thrown, hits } = snowballCounts();
    useBeacon(true);
    track('village_left', {
      duration_s: Math.round(performance.now() / 1000),
      balls_rolled: balls, snowmen_stacked: stacks, decorations_added: decos,
      throws: thrown, hits, max_peers: maxPeers, fps_p50: fpsAt(0.5), fps_p10: fpsAt(0.1),
    });
    flushEvents();
  });
  // back from the back/forward cache: the visit goes on
  addEventListener('pageshow', e => { if (e.persisted) { left = false; useBeacon(false); } });
}

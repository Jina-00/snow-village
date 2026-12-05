import type { Plaza } from './world';
import { currentPlaza, travelTo, onWalkStart } from './player';
import { toast } from './ui';
import { plazaId, plazaOpen, plazaTick } from './ui/signals';

/** The "where am I" chip and the list for hopping to another plaza (markup: src/ui/TopBar.tsx). */
export function setPlazaOpen(v: boolean) { plazaOpen.value = v; }
export function goToPlaza(p: Plaza) { travelTo(p); setPlazaOpen(false); toast(`${p.name}으로 왔어요.`, 1600); }

export function initPlazas() {
  onWalkStart(() => { if (plazaOpen.value) setPlazaOpen(false); }); // walking away closes the list
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey && !(e.target as HTMLElement).closest('input')) setPlazaOpen(!plazaOpen.value); });
  const tick = () => {
    plazaId.value = currentPlaza().id;
    if (plazaOpen.value) plazaTick.value++; // fresh head-counts while the list is open
  };
  setInterval(tick, 500); tick();
}

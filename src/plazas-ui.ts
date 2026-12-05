import { $ } from './util';
import { PLAZAS } from './world';
import { currentPlaza, travelTo, onWalkStart } from './player';
import { plazaCounts } from './net';
import { toast } from './ui';

/** The "where am I" chip and the list for hopping to another plaza (with how many people are there). */
const btn = $('#where'), list = $('#plazas'), nameEl = $('#where-name');
let open = false, lastId = '';

function render() {
  const counts = plazaCounts(), here = currentPlaza().id;
  list.textContent = '';
  for (const p of PLAZAS) {
    const b = document.createElement('button'); b.setAttribute('role', 'menuitem');
    b.setAttribute('aria-current', String(p.id === here));
    const n = (counts.get(p.id) || 0) + (p.id === here ? 1 : 0);
    const name = document.createElement('span'); name.textContent = p.name;
    const c = document.createElement('small'); c.textContent = n ? `${n}명` : '비어 있음';
    b.append(name, c);
    b.addEventListener('click', () => { travelTo(p); setOpen(false); toast(`${p.name}으로 왔어요.`, 1600); });
    list.append(b);
  }
}
function setOpen(v: boolean) { open = v; list.hidden = !v; btn.setAttribute('aria-expanded', String(v)); if (v) render(); }

export function initPlazas() {
  btn.addEventListener('click', () => setOpen(!open));
  onWalkStart(() => { if (open) setOpen(false); }); // walking away closes the list
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey && !(e.target as HTMLElement).closest('input')) setOpen(!open); });
  setInterval(() => {
    const p = currentPlaza();
    if (p.id !== lastId) { lastId = p.id; nameEl.textContent = p.name; }
    if (open) render();
  }, 500);
}

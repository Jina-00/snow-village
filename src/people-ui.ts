import { state } from './state';
import { $ } from './util';
import { currentPeers, nameOf, myProfileName } from './net';

/** "지금 마을에" (design-system PeoplePanel) and the screen-reader line (#mode) saying how I am connected. */
/* PeoplePanel (design system): plain name pills, '나' a little brighter, the rest folded into +N */
function who(label: string, title: string, me = false) {
  const el = document.createElement('span'); el.className = 'who' + (me ? ' me' : '');
  const t = document.createElement('span'); t.textContent = label; el.append(t); // inner span so a squeezed name ends in …
  el.title = title; return el;
}
const SHOWN = () => (matchMedia('(max-width:560px)').matches ? 3 : 4);
// names were folded to fit the width at render time: fold again when the window changes size
let chipsTimer = 0;
addEventListener('resize', () => { clearTimeout(chipsTimer); chipsTimer = window.setTimeout(renderChips, 120); });
export function renderChips() {
  const box = $('#chips'); box.textContent = '';
  const seen = new Set<string>(), shown: HTMLElement[] = [], mine = myProfileName();
  const list = currentPeers().slice().sort((a, b) => Number(b.isMe && b.sameTab) - Number(a.isMe && a.sameTab));
  list.forEach(p => {
    const key = typeof p.presence?.who === 'string' ? p.presence.who : p.peer;
    if (seen.has(key)) return; seen.add(key);
    const me = p.isMe, n = me ? '나' : nameOf(p);
    shown.push(who(n.length > 8 ? n.slice(0, 8) + '…' : n, me ? (mine ? mine + ' (나)' : '나') : n, me));
  });
  if (!seen.size) { shown.push(who('나', '나', true)); seen.add('me'); }
  // alone (no live room): nobody else can come, so the people panel steps aside
  $('#people').hidden = !state.room && !(state.db && !state.uid);
  const fold = (max: number) => {
    box.textContent = '';
    box.append(...shown.slice(0, max));
    if (shown.length > max) { const more = who(`+${shown.length - max}`, `${shown.length - max}명 더`); more.classList.add('more'); box.append(more); }
  };
  let max = Math.min(SHOWN(), shown.length); fold(max);
  // the panel only gets the room the title leaves (narrow phones): fold people into +N until every name fits whole
  const cut = () => box.scrollWidth > box.clientWidth || Array.from(box.querySelectorAll<HTMLElement>('.who>span')).some(s => s.scrollWidth > s.clientWidth);
  while (max > 1 && cut()) fold(--max);
  const others = seen.size - 1;
  $('#mode').textContent = state.room && state.room.connected()
    ? (others > 0 ? `${others}명과 함께 만드는 중` : '함께 만들기 준비됨')
    : (state.db ? '저장됨 · 실시간 연결 대기' : '혼자 보는 중 · 이 브라우저에 저장');
  if (state.db && !state.uid) $('#mode').textContent += ' · 보기 전용';
}

import { state } from './state';
import { currentPeers, nameOf, myProfileName } from './net';
import { peopleTick } from './ui/signals';

/** What "지금 마을에" (design-system PeoplePanel, markup in src/ui/TopBar.tsx) and #mode show. */
export interface Chip { label: string; title: string; me: boolean }

/** something about the room changed (people, names, connection): the panel reads it again */
export function refreshPeople() { peopleTick.value++; }

/** one pill per person (several tabs of one person count once), me first */
export function chipList(): Chip[] {
  const seen = new Set<string>(), out: Chip[] = [], mine = myProfileName();
  const list = currentPeers().slice().sort((a, b) => Number(b.isMe && b.sameTab) - Number(a.isMe && a.sameTab));
  list.forEach(p => {
    const key = typeof p.presence?.who === 'string' ? p.presence.who : p.peer;
    if (seen.has(key)) return; seen.add(key);
    const me = p.isMe, n = me ? '나' : nameOf(p);
    out.push({ label: n.length > 8 ? n.slice(0, 8) + '…' : n, title: me ? (mine ? mine + ' (나)' : '나') : n, me });
  });
  if (!out.length) out.push({ label: '나', title: '나', me: true });
  return out;
}

/** alone (no live room): nobody else can come, so the people panel steps aside */
export const peopleHidden = () => !state.room && !(state.db && !state.uid);

/** the screen-reader line saying how I'm connected */
export function modeText() {
  const others = chipList().length - 1;
  let t = state.room && state.room.connected()
    ? (others > 0 ? `${others}명과 함께 만드는 중` : '함께 만들기 준비됨')
    : (state.db ? '저장됨 · 실시간 연결 대기' : '혼자 보는 중 · 이 브라우저에 저장');
  if (state.db && !state.uid) t += ' · 보기 전용';
  return t;
}

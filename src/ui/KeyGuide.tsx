import { setGuide } from '../ui';
import { tool, guideOpen, narrow, coarse } from './signals';

/* The key guide (design-system KeyGuide): what you can do right now. Each row: keys, then what they do. */
type Row = [keys: string[], what: string];
const GUIDE: Record<'desk' | 'touch' | 'eraseTouch' | 'eraseDesk', Row[]> = {
  desk: [[['←', '↑', '↓', '→'], '걷기'], [['Q'], '누른 채 걸으면 굴리기'], [['W'], '들기·놓기'], [['F'], '던지기'], [['드래그'], '내 눈덩이 옮기기']],
  touch: [[['드래그'], '걷기'], [['굴리기', '드래그'], '굴리며 걷기'], [['눈덩이 드래그'], '옮기기·쌓기'], [['두 손가락'], '시점 돌리기']],
  eraseTouch: [[[], '지울 것을 탭해줘 · 지우기를 다시 누르면 끝나']],
  eraseDesk: [[[], '지울 것을 눌러줘'], [['Esc'], '끝내기']],
};

/** hidden while decorating (the tray takes its row), and on phones once folded away */
export const keysHidden = () => tool.value === 'deco' || (narrow.value && tool.value === 'none' && !guideOpen.value);

/** Rendered in two places, shown in one: under the title on phones (`top`), above the tools elsewhere (`dock`). */
export function KeyGuide({ at }: { at: 'top' | 'dock' }) {
  if ((at === 'top') !== narrow.value) return null;
  const t = tool.value, touch = coarse.value;
  const rows = t === 'erase' ? (touch ? GUIDE.eraseTouch : GUIDE.eraseDesk) : touch ? GUIDE.touch : GUIDE.desk;
  const foldable = at === 'top' && t === 'none'; // phones: tap the walking guide to fold it
  return (
    <div id="keys" class={'sv-flat sv-keys' + (touch && t === 'none' ? ' touch' : '') + (foldable ? ' foldable' : '')} hidden={keysHidden()}
      onClick={foldable ? () => setGuide(false) : undefined}>
      {rows.map(([keys, what]) => <span class="k" key={what}>{keys.map(k => <span class="sv-kbd" key={k}>{k}</span>)}{what}</span>)}
    </div>
  );
}

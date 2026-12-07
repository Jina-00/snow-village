import { useLayoutEffect, useRef, useState, useEffect } from 'preact/hooks';
import type { DecoKind } from '../state';
import { canvas } from '../scene';
import { toggleTool, setDeco, setColor } from '../ui';
import { openChat } from '../chat';
import { tool, deco, color, toastText, toastShown, rolling, throwCooling, narrow, coarse } from './signals';
import { Icon, type IconName } from './Icon';
import { KeyGuide } from './KeyGuide';

/* The bottom dock (design-system Toolbar, DecoTray, KeyGuide): chat line → toast → key guide or
   colour box + tray → tools. Ids, aria and data attributes are what style.css and tests/e2e look for. */

/** decorations that take one of the four colours; the others hide the colour box */
const COLOURED = new Set<DecoKind>(['button', 'hat', 'bucket', 'scarf']);
const DECOS: { k: DecoKind; label: string; key: string; icon: IconName }[] = [
  { k: 'stone', label: '돌멩이', key: 'Z', icon: 'deco-stone' },
  { k: 'stick', label: '나뭇가지', key: 'X', icon: 'deco-stick' },
  { k: 'carrot', label: '당근', key: 'C', icon: 'deco-carrot' },
  { k: 'button', label: '단추', key: 'V', icon: 'deco-button' },
  { k: 'hat', label: '모자', key: 'B', icon: 'deco-hat' },
  { k: 'bucket', label: '양동이', key: 'N', icon: 'deco-bucket' },
  { k: 'scarf', label: '목도리', key: 'H', icon: 'deco-scarf' },
];
const SWATCHES = ['빨강', '코발트', '솔잎', '겨자'];

/** narrow screens: the tray edge fades on whichever side has more decorations to scroll to */
function Tray() {
  const scroller = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState({ start: false, end: false });
  const open = tool.value === 'deco';
  const measure = () => {
    const s = scroller.current; if (!s) return;
    const max = s.scrollWidth - s.clientWidth, start = s.scrollLeft > 1, end = s.scrollLeft < max - 1;
    setFade(f => (f.start === start && f.end === end ? f : { start, end }));
  };
  useLayoutEffect(measure, [open]);
  useEffect(() => { addEventListener('resize', measure); return () => removeEventListener('resize', measure); }, []);
  return (
    <div id="tray" class="sv-glass sv-tray" role="radiogroup" aria-label="장식" hidden={!open}>
      <div ref={scroller} class={'tray-scroll' + (fade.start ? ' more-start' : '') + (fade.end ? ' more-end' : '')} onScroll={measure}>
        {DECOS.map(d => (
          <button key={d.k} type="button" class="sv-tool" data-deco={d.k} aria-pressed={deco.value === d.k}
            aria-label={`${d.label} (${d.key})`} title={`${d.label} (${d.key})`} onClick={() => { setDeco(d.k); canvas.focus(); }}>
            <Icon name={d.icon} /><span>{d.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Colors() {
  return (
    <div id="colors" class="sv-flat sv-colors" role="radiogroup" aria-label="장식 색" hidden={tool.value !== 'deco' || !COLOURED.has(deco.value)}>
      {SWATCHES.map((name, i) => (
        <button key={name} type="button" class="sv-swatch" data-color={i} aria-pressed={color.value === i} aria-label={name} onClick={() => setColor(i)}>
          <span style={{ background: `var(--deco-${i})` }} />
        </button>
      ))}
    </div>
  );
}

function ToolButton({ t, label, keyName, icon }: { t: 'deco' | 'erase'; label: string; keyName: string; icon: IconName }) {
  return (
    <button type="button" class="sv-tool" data-tool={t} aria-pressed={tool.value === t} aria-label={`${label} (${keyName})`} title={`${label} (${keyName})`}
      onClick={() => { toggleTool(t); canvas.focus(); }}>
      <Icon name={icon} /><span>{label}</span>
    </button>
  );
}

export function Dock() {
  return (
    <nav id="dock" aria-label="도구">
      {/* the chat line stays imperative (chat.ts: focus, Korean IME); Preact renders it once and never changes its props */}
      <form id="chat" class="sv-glass" hidden autocomplete="off">
        <input id="chat-input" class="sv-field" maxLength={80} placeholder="하고 싶은 말을 쓰고 Enter (Esc: 닫기)" aria-label="말하기" enterKeyHint="send" />
      </form>
      <div id="toast" class="sv-flat" hidden={!toastShown.value} role="status">{toastText.value}</div>
      <KeyGuide at="dock" />
      <Colors />
      <Tray />
      <div id="tools" class="sv-glass sv-dock" role="toolbar" aria-label="도구">
        <ToolButton t="deco" label="꾸미기" keyName="3" icon="decorate" />
        <ToolButton t="erase" label="지우기" keyName="4" icon="erase" />
        <button type="button" class="sv-tool" id="btn-chat" aria-label="말하기 (Enter)" title="말하기 (Enter)" onClick={openChat}>
          <Icon name="talk" /><span>말하기</span>
        </button>
      </div>
    </nav>
  );
}

/** phones: a `bottom` that rides `extra` above the dock's top, however tall chat or a toast makes the dock
 *  ('' = leave it to style.css). Measured only when the dock resizes, never while rendering. */
function useAboveDock(extra: string) {
  const [bottom, setBottom] = useState('');
  useEffect(() => {
    const dock = document.getElementById('dock')!;
    const place = () => setBottom(narrow.value ? `calc(${innerHeight - dock.getBoundingClientRect().top}px + ${extra})` : '');
    const ro = new ResizeObserver(place); ro.observe(dock); addEventListener('resize', place); place();
    return () => { ro.disconnect(); removeEventListener('resize', place); };
  }, [narrow.value, extra]);
  return bottom;
}

/** touch devices: hold with the left thumb to roll while the other hand drags to walk */
export function RollButton({ down, up }: { down(): void; up(): void }) {
  const bottom = useAboveDock('var(--space-1)');
  return (
    <button id="btn-roll" class="sv-glass sv-roll" type="button" aria-pressed={rolling.value} aria-label="누르고 있는 동안 굴리기"
      hidden={!coarse.value || tool.value === 'deco'} style={{ bottom }}
      onPointerDown={e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); down(); }}
      onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onContextMenu={e => e.preventDefault()}>
      <Icon name="roll" size={24} />
    </button>
  );
}

/** touch devices: one tap throws a snowball, with the same left thumb, just above the roll button (68px + space-3) */
export function ThrowButton({ fire }: { fire(): void }) {
  const bottom = useAboveDock('var(--space-1) + 68px + var(--space-3)');
  const [down, setDown] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  // throw on pointerdown: a second finger's tap (while the other one walks) may never become a click
  const onDown = (e: PointerEvent) => { e.preventDefault(); setDown(true); clearTimeout(timer.current); timer.current = window.setTimeout(() => setDown(false), 120); fire(); };
  // a keyboard press (Space / Enter on a focused button) arrives as a click with detail 0
  const onKey = (e: MouseEvent) => { if (e.detail === 0) fire(); };
  return (
    <button id="btn-throw" class="sv-glass sv-roll" type="button" aria-label="눈덩이 던지기" aria-keyshortcuts="F"
      data-cooling={throwCooling.value ? 'true' : 'false'} data-down={down ? 'true' : undefined}
      hidden={!coarse.value || tool.value === 'deco'} style={{ bottom }}
      onPointerDown={onDown} onClick={onKey}
      onContextMenu={e => e.preventDefault()}>
      <Icon name="throw" size={24} />
    </button>
  );
}

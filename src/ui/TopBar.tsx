import { useLayoutEffect, useRef, useState, useEffect } from 'preact/hooks';
import { PLAZAS } from '../world';
import { plazaCounts } from '../net';
import { goToPlaza, setPlazaOpen } from '../plazas-ui';
import { chipList, modeText, peopleHidden } from '../people-ui';
import { signIn, signOut } from '../auth';
import { setTool, setGuide, openFeedback } from '../ui';
import { count, feedbackAvail, guideOpen, muted, plazaId, plazaOpen, plazaTick, peopleTick, signinShown, signoutShown, tool } from './signals';
import { Icon } from './Icon';
import { KeyGuide, keysHidden } from './KeyGuide';

/* The top bar (design-system TitlePanel, PeoplePanel): title pill (+ help on phones) | feedback·photo·sound + who is here. */

function PlazaMenu() {
  if (!plazaOpen.value) return <div id="plazas" class="sv-flat" hidden role="menu" aria-label="광장 목록" />;
  plazaTick.value; // re-read the head-counts every tick while open
  const counts = plazaCounts(), here = plazaId.value;
  return (
    <div id="plazas" class="sv-flat" role="menu" aria-label="광장 목록">
      {PLAZAS.map(p => {
        const n = (counts.get(p.id) || 0) + (p.id === here ? 1 : 0);
        return (
          <button key={p.id} role="menuitem" aria-current={p.id === here} onClick={() => goToPlaza(p)}>
            <span>{p.name}</span><small>{n ? `${n}명` : '비어 있음'}</small>
          </button>
        );
      })}
    </div>
  );
}

function TitlePanel() {
  peopleTick.value; // the connection line (#mode) follows the room
  const name = PLAZAS.find(p => p.id === plazaId.value)?.name ?? PLAZAS[0].name;
  return (
    <header id="title" class="sv-flat sv-title">
      <h1 class="sr-only">눈사람 마을</h1>
      <button id="where" class="sv-chip" type="button" aria-expanded={plazaOpen.value} aria-controls="plazas" title="다른 광장으로 가기 (G)"
        onClick={() => setPlazaOpen(!plazaOpen.value)}>
        <Icon name="pin" size={15} /><span id="where-name">{name}</span><Icon name="chevron" size={14} />
      </button>
      <span class="meta">눈사람{' '}<b id="count">{count.value}</b></span>
      <span id="mode" class="sr-only">{modeText()}</span>
      <PlazaMenu />
    </header>
  );
}

const SHOWN = () => (matchMedia('(max-width:560px)').matches ? 3 : 4);
/** plain name pills, '나' a little brighter; whoever doesn't fit the room the title leaves folds into +N */
function PeoplePanel() {
  peopleTick.value;
  const chips = chipList();
  const box = useRef<HTMLSpanElement>(null);
  // names were folded to fit the width: fold again when the window changes size
  const [width, setWidth] = useState(innerWidth);
  useEffect(() => {
    let t = 0; const on = () => { clearTimeout(t); t = window.setTimeout(() => setWidth(innerWidth), 120); };
    addEventListener('resize', on); return () => { clearTimeout(t); removeEventListener('resize', on); };
  }, []);
  const sig = chips.map(c => c.label).join('|') + '|' + width;
  const [fit, setFit] = useState({ sig: '', max: 0 });
  const max = fit.sig === sig ? fit.max : Math.min(SHOWN(), chips.length);
  useLayoutEffect(() => {
    const b = box.current; if (!b || max <= 1) return;
    const cut = b.scrollWidth > b.clientWidth || Array.from(b.querySelectorAll<HTMLElement>('.who>span')).some(s => s.scrollWidth > s.clientWidth);
    if (cut) setFit({ sig, max: max - 1 });
  });
  const more = chips.length - max;
  return (
    <aside id="people" class="sv-flat sv-people" aria-label="지금 마을에 있는 사람" hidden={peopleHidden()}>
      <span class="label">지금 마을에</span>
      <span id="chips" ref={box}>
        {chips.slice(0, max).map((c, i) => <span key={i} class={'who' + (c.me ? ' me' : '')} title={c.title}><span>{c.label}</span></span>)}
        {more > 0 && <span class="who more" title={`${more}명 더`}><span>+{more}</span></span>}
      </span>
      <button id="signin" class="sv-chip" type="button" aria-label="로그인하거나 가입하기" hidden={!signinShown.value} onClick={signIn}>
        로그인
      </button>
    </aside>
  );
}

/** phones only, and only while the guide is folded away: the guide and its button share the spot under the title */
function HelpButton() {
  return (
    <button id="btn-help" class="sv-iconbtn" type="button" hidden={!keysHidden()} aria-expanded={!keysHidden()} aria-controls="keys"
      aria-label="사용법" title="사용법"
      onClick={() => {
        // from a tool it goes back to walking and shows the guide
        if (tool.value === 'none') setGuide(!guideOpen.value); else { setTool('none'); setGuide(true); }
        document.querySelector<HTMLElement>('#c')?.focus(); // this button hides now: don't let the focus drop
      }}>
      <Icon name="help" />
    </button>
  );
}

export function TopBar({ photo, mute }: { photo(): void; mute(): void }) {
  return (
    <div id="topbar">
      <div id="hud-left">
        <TitlePanel />
        <HelpButton />
        <KeyGuide at="top" />
      </div>
      <div id="hud-right">
        <div id="hud-icons">
          {feedbackAvail.value && (
            <button id="btn-feedback" class="sv-iconbtn" type="button" aria-label="의견 보내기" title="의견 보내기" aria-haspopup="dialog"
              onClick={openFeedback}>
              <Icon name="letter" />
            </button>
          )}
          <button id="btn-photo" class="sv-iconbtn" type="button" aria-label="사진 저장 (P)" title="사진 저장 (P)" onClick={photo}>
            <Icon name="camera" />
          </button>
          <button id="btn-sound" class="sv-iconbtn" type="button" aria-pressed={muted.value} aria-label={muted.value ? '소리 켜기 (M)' : '소리 끄기 (M)'}
            title="소리 켜기/끄기 (M)" onClick={mute}>
            <Icon name="sound-on" class="on" /><Icon name="sound-off" class="off" />
          </button>
          {signoutShown.value && (
            <button id="btn-signout" class="sv-iconbtn" type="button" aria-label="로그아웃" title="로그아웃" onClick={signOut}>
              <Icon name="signout" />
            </button>
          )}
        </div>
        <PeoplePanel />
      </div>
    </div>
  );
}

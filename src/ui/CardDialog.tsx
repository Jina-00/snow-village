import { useEffect, useRef, useState } from 'preact/hooks';
import { state } from '../state';
import { NAME_MAX, MSG_MAX } from '../items';
import { closeCard, saveCard, onScrimClick } from '../card';
import { cardFor } from './signals';
import { Icon } from './Icon';

/** My snowman's card (design-system CardDialog): its name and the message shown to whoever comes near. */
function CardForm({ rootId }: { rootId: string }) {
  const d = state.items.get(rootId)?.d;
  const name = useRef<HTMLInputElement>(null), msg = useRef<HTMLTextAreaElement>(null);
  const [len, setLen] = useState((d?.msg || '').length);
  useEffect(() => { name.current?.focus(); }, []);
  return (
    <form class="card-form" onSubmit={e => { e.preventDefault(); saveCard(rootId, name.current!.value, msg.current!.value); }}>
      <div class="card-head">
        <h2 id="sc-title">내 눈사람 카드</h2>
        <button class="sv-close" type="button" title="닫기 (Esc)" aria-label="닫기 (Esc)" onClick={closeCard}><Icon name="close" /></button>
      </div>
      <div>
        <label class="sv-label" for="sc-name">이름</label>
        <input ref={name} id="sc-name" class="sv-field" maxLength={NAME_MAX} defaultValue={d?.name || ''} placeholder="예: 눈돌이" autocomplete="off" />
      </div>
      <div>
        <label class="sv-label" for="sc-msg">남길 메시지</label>
        <textarea ref={msg} id="sc-msg" class="sv-field" maxLength={MSG_MAX} defaultValue={d?.msg || ''} placeholder="다가오는 사람에게 말풍선으로 보여 줄 말"
          onInput={e => setLen(e.currentTarget.value.length)} />
        <span class="sv-count">{len}/{MSG_MAX}</span>
      </div>
      <div class="card-foot">
        <p class="sv-fine">이 눈사람에 다가오는 사람은 누구나 볼 수 있어.<br />비밀번호나 개인정보는 쓰지 말아줘.</p>
        <button class="sv-button" type="submit">저장하기</button>
      </div>
    </form>
  );
}

export function CardDialog() {
  const id = cardFor.value;
  return (
    <div id="snowcard" hidden={id == null}>
      <div class="sv-scrim" onClick={onScrimClick} />
      <div class="sv-glass sv-card" role="dialog" aria-modal="true" aria-labelledby="sc-title">
        {/* keyed by the snowman: every opening starts from its saved name and message */}
        {id != null && <CardForm key={id} rootId={id} />}
      </div>
    </div>
  );
}

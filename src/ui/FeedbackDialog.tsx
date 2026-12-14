import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { signIn } from '../auth';
import { closeFeedback, onScrimClick, pickKind, submitFeedback, draft } from '../feedback';
import { BODY_MAX, CONTACT_MAX, FEEDBACK_KINDS, type FeedbackKind } from '../backend/feedback-client';
import { feedbackOpen, feedbackAvail, feedbackKind, feedbackSending, feedbackError } from './signals';
import { Icon } from './Icon';

/** The feedback card (design-system FeedbackDialog): pick a kind, write, send. */
const KIND_NAMES: Record<FeedbackKind, string> = { bug: '불편한 점', idea: '바라는 점', note: '하고 싶은 말' };
const PLACEHOLDER: Record<FeedbackKind, string> = {
  bug: '무엇을 하다가 어떤 일이 있었는지 적어줘',
  idea: '있으면 좋겠는 걸 알려줘',
  note: '개발자에게 하고 싶은 말을 적어줘',
};

function Head() {
  return (
    <div class="card-head">
      <h2 id="fb-title">의견 보내기</h2>
      <button class="sv-close" type="button" title="닫기 (Esc)" aria-label="닫기 (Esc)" onClick={closeFeedback}><Icon name="close" /></button>
    </div>
  );
}

function SendForm() {
  const kind = feedbackKind.value, sending = feedbackSending.value;
  const body = useRef<HTMLTextAreaElement>(null), contact = useRef<HTMLInputElement>(null);
  const kinds = useRef<HTMLDivElement>(null);
  const [first] = useState(() => ({ ...draft })); // every opening starts from what was left unsent
  const [text, setText] = useState(first.body);
  const ready = !!kind && !!text.trim();
  useLayoutEffect(() => {
    // as an attribute: Preact would set the boolean DOM property, and "off" would turn it on
    contact.current!.setAttribute('autocorrect', 'off');
    kinds.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  }, []);
  return (
    <form class="fb-form" noValidate aria-busy={sending}
      onSubmit={e => { e.preventDefault(); submitFeedback(body.current!.value, contact.current!.value); }}>
      <Head />
      <div ref={kinds} class="fb-kinds" role="radiogroup" aria-label="의견 종류">
        {FEEDBACK_KINDS.map((k, i) => (
          <button key={k} type="button" class="sv-chip" role="radio" data-kind={k} aria-checked={kind === k}
            aria-disabled={sending || undefined} tabIndex={(kind ? kind === k : i === 0) ? 0 : -1} onClick={() => pickKind(k)}>
            {KIND_NAMES[k]}
          </button>
        ))}
      </div>
      <div>
        <label class="sv-label" for="fb-body">내용</label>
        <textarea ref={body} id="fb-body" name="body" class="sv-field" maxLength={BODY_MAX} autocomplete="off" readOnly={sending}
          defaultValue={first.body} placeholder={kind ? PLACEHOLDER[kind] : '하고 싶은 이야기를 적어줘'} aria-describedby="fb-count"
          onInput={e => { draft.body = e.currentTarget.value; setText(draft.body); feedbackError.value = ''; }} />
        <span id="fb-count" class="sv-count">{text.length}/{BODY_MAX}</span>
      </div>
      <div>
        <label class="sv-label" for="fb-contact">답장 받을 연락처 <span class="opt">(선택)</span></label>
        <input ref={contact} id="fb-contact" name="contact" class="sv-field" type="text" maxLength={CONTACT_MAX} readOnly={sending}
          autocomplete="email" autocapitalize="off" spellcheck={false} enterkeyhint="done"
          defaultValue={first.contact} placeholder="이메일이나 카카오톡 ID"
          onInput={e => { draft.contact = e.currentTarget.value; feedbackError.value = ''; }} />
      </div>
      <p id="fb-error" class="sv-alert" role="alert">{feedbackError.value}</p>
      <div class="card-foot">
        <a class="fb-legal" href="/privacy/" target="_blank" rel="noopener">개인정보 처리방침</a>
        {/* aria-disabled, not disabled: the button keeps the focus while sending and after a failure */}
        <button class="sv-button fb-send" type="submit" aria-disabled={!ready || sending}>
          {sending ? '보내는 중…' : '보내기'}
        </button>
      </div>
    </form>
  );
}

function SignIn() {
  const go = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => { go.current?.focus(); }, []);
  return (
    <div class="fb-signin">
      <Head />
      <p id="fb-signin-text">로그인하면 개발자에게 의견을 보낼 수 있어.</p>
      <div class="card-foot">
        <button ref={go} class="sv-button" type="button" onClick={signIn}>로그인</button>
      </div>
    </div>
  );
}

export function FeedbackDialog() {
  const open = feedbackOpen.value, signin = feedbackAvail.value === 'signin';
  return (
    <div id="fb-layer" hidden={!open}>
      <div class="sv-scrim" onClick={onScrimClick} />
      <div id="feedback" class="sv-glass sv-card fb-card" role="dialog" aria-modal="true" aria-labelledby="fb-title"
        aria-describedby={signin ? 'fb-signin-text' : undefined}>
        {open && (signin ? <SignIn /> : <SendForm />)}
      </div>
    </div>
  );
}

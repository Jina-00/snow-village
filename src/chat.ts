import * as THREE from 'three';
import { camera } from './scene';
import { $ } from './util';
import { sendPresence, myName } from './net';
import { clearKeys, endRoll, player } from './player';
import { track } from './track';

/** Speech bubbles over villagers' heads, and the little box for typing one (Enter). */
export const MAX_LEN = 80;
const SHOW_MS = (text: string) => 4000 + Math.min(6000, text.length * 120);

/** a passing chat line (design-system PlayerName: .sv-chat with a one-dot tail) */
export class Bubble {
  el = document.createElement('div');
  private text = document.createElement('span');
  private until = 0;
  constructor() {
    this.el.className = 'chat-pin'; this.el.hidden = true;
    this.text.className = 'sv-chat';
    const tail = document.createElement('span'); tail.className = 'sv-chat-tail';
    this.el.append(this.text, tail); $('#labels').append(this.el);
  }
  say(text: string) {
    this.text.textContent = text; // untrusted when it comes from someone else: text only, never markup
    this.el.hidden = false; this.el.classList.remove('fading');
    this.until = performance.now() + SHOW_MS(text);
  }
  private v = new THREE.Vector3();
  /** keep it above a point in the world (head height already added) */
  place(at: THREE.Vector3) {
    if (this.el.hidden) return;
    const left = this.until - performance.now();
    if (left <= 0) { this.el.hidden = true; return; }
    if (left < 400) this.el.classList.add('fading');
    this.v.copy(at).project(camera);
    const off = this.v.z > 1 || Math.abs(this.v.x) > 1.2 || Math.abs(this.v.y) > 1.2;
    this.el.style.visibility = off ? 'hidden' : 'visible';
    if (off) return;
    this.el.style.left = ((this.v.x + 1) / 2 * innerWidth) + 'px';
    this.el.style.top = ((1 - this.v.y) / 2 * innerHeight) + 'px';
  }
  hide() { this.el.hidden = true; }
  remove() { this.el.remove(); }
}

/** cleans what someone typed: one line, trimmed, capped */
export const cleanSay = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, MAX_LEN);

export const myBubble = new Bubble();
/* the chat line is rendered by src/ui/Dock.tsx (initUI runs first): found in initChat */
let form: HTMLFormElement, input: HTMLInputElement;
let seq = 0;

export function openChat() {
  clearKeys(); endRoll();
  form.hidden = false; input.focus();
}
function closeChat() { input.value = ''; form.hidden = true; input.blur(); ($('#c') as HTMLCanvasElement).focus(); }

export function initChat() {
  form = $<HTMLFormElement>('#chat'); input = $<HTMLInputElement>('#chat-input');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = cleanSay(input.value);
    if (text) {
      myBubble.say(text);
      sendPresence({ say: [text, Date.now(), ++seq] });
      track('chat_sent', { length: text.length });
    }
    closeChat();
  });
  input.addEventListener('keydown', e => {
    // Korean IME: the Enter that finishes composing a syllable must not send the line yet
    if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault();
    if (e.key === 'Escape') { e.preventDefault(); closeChat(); }
    e.stopPropagation(); // typing never moves the villager or triggers shortcuts
  });
  input.addEventListener('keyup', e => e.stopPropagation());
  input.addEventListener('blur', () => { if (!input.value.trim()) form.hidden = true; });
  addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing || !form.hidden) return;
    if ((e.target as HTMLElement).closest('button, input, textarea')) return;
    e.preventDefault(); openChat();
  });
}

const head = new THREE.Vector3();
/* my own PlayerName (design system): the brighter .me pill, semibold — never yellow */
const myPin = document.createElement('div'); myPin.className = 'snv-pin';
const myTag = document.createElement('span'); myTag.className = 'sv-pname me';
myPin.append(myTag); $('#labels').append(myPin);
/** each frame: keep my name and my bubble over my head (the bubble sits just above the name) */
export function updateChat() {
  const n = myName(); if (myTag.textContent !== n) myTag.textContent = n.length > 12 ? n.slice(0, 12) + '…' : n;
  head.set(player.pos.x, player.pos.y + 1.75, player.pos.z).project(camera);
  const off = head.z > 1 || Math.abs(head.x) > 1.1 || Math.abs(head.y) > 1.1;
  myPin.style.display = off ? 'none' : '';
  if (!off) { myPin.style.left = ((head.x + 1) / 2 * innerWidth) + 'px'; myPin.style.top = ((1 - head.y) / 2 * innerHeight) + 'px'; }
  myBubble.place(head.set(player.pos.x, player.pos.y + 2.05, player.pos.z));
}

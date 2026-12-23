// 音：英語の読み上げ、声の聞きとり、正解・不正解の音
import { state } from './store.js';

// ---------- 読み上げ ----------
export const canSpeak = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
let voices = [];
// 端末にある英語の声のうち、自然に聞こえるものを選ぶ
const GOOD = /natural|neural|premium|enhanced|online|siri/i, FAIR = /google|samantha|ava|allison|susan|zoe|evan|nathan|joelle|noelle|aria|jenny|guy|libby|sonia|daniel|karen|moira|tessa/i, ODD = /compact|eloquence|espeak|fred|albert|bad news|bells|boing|bubbles|cellos|zarvox|trinoids|whisper|wobble|jester|organ|superstar|ralph|junior|kathy|bahh|good news|grandma|grandpa|rocko|shelley|sandy|flo|eddy|reed/i;
const rank = v => (/^en[-_]US/i.test(v.lang) ? 3 : /^en[-_](GB|AU|CA|IE|NZ)/i.test(v.lang) ? 2 : 0) + (GOOD.test(v.name) ? 6 : 0) + (FAIR.test(v.name) ? 3 : 0) - (ODD.test(v.name) ? 10 : 0);
const findVoices = () => { voices = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)).sort((a, b) => rank(b) - rank(a)); };
if (canSpeak) { findVoices(); speechSynthesis.addEventListener?.('voiceschanged', findVoices); }
/** 英語の声があるとわかっているか（端末によっては、あとから見つかる） */
export const hasVoice = () => canSpeak && (voices.length > 0 || !speechSynthesis.getVoices().length);
export function speak(text, slow = false) {
  if (!canSpeak) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); if (voices[0]) u.voice = voices[0]; u.lang = voices[0]?.lang || 'en-US'; u.rate = slow ? .65 : .92; speechSynthesis.speak(u); } catch { /* 鳴らせなくても、文字で答えられる */ }
}
export const hush = () => { try { speechSynthesis.cancel(); } catch { /* 鳴っていない */ } };

// ---------- 声の聞きとり ----------
const Recognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
export const canListen = !!Recognition;
const SHORT = { "i'm": 'i am', "you're": 'you are', "he's": 'he is', "she's": 'she is', "it's": 'it is', "we're": 'we are', "they're": 'they are', "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "can't": 'can not', cannot: 'can not', "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not', "won't": 'will not', "wouldn't": 'would not', "couldn't": 'could not', "shouldn't": 'should not', "i'll": 'i will', "we'll": 'we will', "let's": 'let us', "that's": 'that is', "what's": 'what is', "there's": 'there is', "i've": 'i have', "we've": 'we have', "haven't": 'have not', "hasn't": 'has not', "i'd": 'i would' };
const NUM = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
export const words = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean).flatMap(w => (SHORT[w] || NUM[w] || w).split(' ')).map(w => w.replace(/^'+|'+$/g, ''));
/** お手本の単語のうち、聞きとれた順に合っているもの。返り値の ok はお手本の表記の単語ごと */
export function compare(target, heard) {
  const shown = target.split(/\s+/).filter(Boolean), T = shown.map(w => words(w)), flat = T.flat(), H = words(heard);
  const L = Array.from({ length: flat.length + 1 }, () => Array(H.length + 1).fill(0));
  for (let i = flat.length - 1; i >= 0; i--) for (let j = H.length - 1; j >= 0; j--) L[i][j] = flat[i] === H[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const hit = Array(flat.length).fill(false); let i = 0, j = 0;
  while (i < flat.length && j < H.length) if (flat[i] === H[j]) { hit[i++] = true; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  let k = 0; const ok = T.map(ws => ws.map(() => hit[k++]).every(Boolean));
  return { shown, ok, rate: flat.length ? hit.filter(Boolean).length / flat.length : 0 };
}
/** 1回だけ聞きとる @returns {Promise<{text?: string[], error?: string}>} */
export function listen() {
  return new Promise(done => {
    hush();
    try {
      const r = new Recognition(); r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 4;
      r.onresult = e => done({ text: [...e.results[0]].map(a => a.transcript) });
      r.onerror = e => done({ error: e.error }); r.onend = () => done({ error: 'no-speech' });
      r.start(); setTimeout(() => { try { r.stop(); } catch { /* もう止まっている */ } }, 10000);
    } catch { done({ error: 'start' }); }
  });
}

// ---------- 正解・不正解の音 ----------
let ctx;
function note(freq, at, len, gain) { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len); }
export function chime(kind) {
  if (!state.set.sound) return;
  try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (kind === 'ok') { note(784, 0, .16, .07); note(1175, .07, .26, .06); } else if (kind === 'ng') note(220, 0, .2, .06); else { note(523, 0, .2, .05); note(659, .1, .2, .05); note(784, .2, .36, .06); } } catch { /* 音が出せない環境 */ }
}

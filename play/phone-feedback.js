// Release 3 "Belong", package B: Say it and Buzz (plan item 5, D4, D5).
// Tap-to-say only, with the voices already on the phone. Nothing listens: no microphone, no server.
// Each call is feature-detected; where the phone cannot do it, the caller shows "Not on this phone".
// Nothing here computes a distance or a word to say: the caller passes the header's own line.

let voicesSeen = false;
let voiceCache = null;

function synth() {
  try { return globalThis.speechSynthesis ?? null; } catch { return null; }
}
function voices() {
  const s = synth();
  try { return s?.getVoices?.() || []; } catch { return []; }
}
// Voice preference: Irish English, then British English, then any English.
function pickVoice() {
  const list = voices();
  if (list.length) voicesSeen = true;
  const lang = v => String(v?.lang || '').replace('_', '-').toLowerCase();
  voiceCache = list.find(v => lang(v) === 'en-ie') || list.find(v => lang(v) === 'en-gb') ||
    list.find(v => lang(v).startsWith('en')) || null;
  return voiceCache;
}
// Voices arrive after 'voiceschanged' on most phones; listen once so canSpeak() turns true when they do.
(function watchVoices() {
  const s = synth();
  if (!s) return;
  try {
    pickVoice();
    if (typeof s.addEventListener === 'function') s.addEventListener('voiceschanged', pickVoice);
    else if ('onvoiceschanged' in s) s.onvoiceschanged = pickVoice;
  } catch { /* a phone that cannot list voices simply cannot speak */ }
})();

// True when the phone has speech synthesis and an English voice is listed.
export function canSpeak() {
  const s = synth();
  if (!s || typeof globalThis.SpeechSynthesisUtterance !== 'function') return false;
  if (!voiceCache || !voicesSeen) pickVoice();
  return !!voiceCache;
}

// Speaks `text` once, cancelling anything still being said. Returns true when it was handed to the phone.
export function say(text) {
  const words = String(text ?? '').trim();
  const s = synth();
  if (!words || !s || typeof globalThis.SpeechSynthesisUtterance !== 'function') return false;
  try {
    s.cancel();
    const u = new globalThis.SpeechSynthesisUtterance(words);
    const v = voiceCache || pickVoice();
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-IE';
    u.rate = 0.95;
    s.speak(u);
    return true;
  } catch { return false; }
}

// True when the phone has a vibration motor the page can use (not on iPhones).
export function canBuzz() {
  try { return typeof globalThis.navigator?.vibrate === 'function'; } catch { return false; }
}

// A short buzz. Returns what the phone said (false where it cannot or will not).
export function buzz(ms = 40) {
  if (!canBuzz()) return false;
  try { return !!globalThis.navigator.vibrate(Math.max(1, Math.round(Number(ms) || 40))); } catch { return false; }
}

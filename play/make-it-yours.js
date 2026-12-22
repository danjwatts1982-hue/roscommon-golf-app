// "Make it yours" (release 3, package D; frame J8-1, reached from the J11-6 profile row): text size and look for this
// phone, then four switches for the golfer, then "What the app does".
// ctx = {textSize, look, sayIt, buzz, hand, wetScreen, can:{speak, buzz, zoom}, comfort, comfortLevel, set(key, value) -> fresh ctx,
//        openComfort(), back()}
//   textSize 'standard' | 'large' | 'largest'; look 'daylight' | 'sun' | 'dusk'; hand 'left' | anything else = right;
//   comfortLevel 'score' | 'shots' | 'caddie' (comfort: its words).
// ctx.set(key, value) stores the choice (app.js: textSize and look as device keys through looks.js, the rest as prefs, off as
// an absent key). Nothing is stored here. Each switch says On or Off in words; a row the phone cannot do is text,
// "Not on this phone", not a switch.
import {esc, icon} from './ui.js?v=ux-r451268r1';
import {COMFORT_LEVELS, comfortName} from './comfort.js?v=ux-r451268r1';

const SVG = body => '<svg class="ic miy-ic" viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg>';
const ICONS = {
  text: SVG('<path d="M3 19 8.5 5h1L15 19M5.2 14h7.6"/><path d="M15.5 19 18.5 11h.6l3 8M16.6 16.2h4.6"/>'),
  sun: SVG('<g><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></g><g style="stroke: var(--icon-accent, currentColor)"><circle cx="12" cy="12" r="3.8"/></g>'),
  speaker: SVG('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  buzz: SVG('<rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M4.5 8.5v7M19.5 8.5v7M2 10.5v3M22 10.5v3"/>'),
  hand: SVG('<path d="M8.5 12.5V6a1.5 1.5 0 0 1 3 0v5.5M11.5 11V4.5a1.5 1.5 0 0 1 3 0V11M14.5 11V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 6.5-6 6.5-2.6 0-4-1.2-5.4-3.3L3.8 13.6a1.5 1.5 0 0 1 2.5-1.6l2.2 2.5"/>'),
  drop: SVG('<path d="M12 3.5c3.6 4.4 6 7.8 6 10.7a6 6 0 0 1-12 0c0-2.9 2.4-6.3 6-10.7z"/>'),
  awake: SVG('<rect x="6.5" y="3" width="11" height="18" rx="2.2"/><path d="M10.5 18h3"/><circle cx="12" cy="10" r="2.1"/><path d="M12 6.2v1M12 12.8v1M8.2 10h1M14.8 10h1"/>')
};
const SIZES = [['standard', 'Standard'], ['large', 'Large'], ['largest', 'Largest']];
const LOOKS = [['dusk', 'Night'], ['daylight', 'Daylight'], ['sun', 'Sun']];

function state(ctx) {
  return {
    textSize: SIZES.some(([k]) => k === ctx.textSize) ? ctx.textSize : 'standard',
    look: LOOKS.some(([k]) => k === ctx.look) ? ctx.look : 'dusk',
    sayIt: ctx.sayIt === true, buzz: ctx.buzz === true, hand: ctx.hand === 'left' ? 'left' : 'right', wetScreen: ctx.wetScreen === true,
    keepAwake: ctx.keepAwake !== false
  };
}
const levelWords = ctx => COMFORT_LEVELS.includes(ctx.comfortLevel) ? comfortName(ctx.comfortLevel)
  : COMFORT_LEVELS.includes(ctx.comfort) ? comfortName(ctx.comfort) : String(ctx.comfort || comfortName('caddie'));

function choice(group, list, chosen) {
  return '<div class="seg miy-seg' + (group === 'textSize' ? ' miy-sizes' : '') + '" role="radiogroup" aria-labelledby="miy-' + group + '">' + list.map(([k, words], i) =>
    '<button type="button" role="radio" data-miy="' + group + '" data-value="' + k + '" aria-checked="' + (k === chosen) + '">' +
      (group === 'textSize' ? '<span class="miy-a miy-a' + i + '" aria-hidden="true">A</span>' : '') + '<span class="miy-word">' + words + '</span></button>').join('') + '</div>';
}
function switchRow(key, ic, title, lines, on, can = true) {
  const words = '<span class="miy-sw-words"><b>' + title + '</b>' + lines.map(l => '<span>' + l + '</span>').join('') + '</span>';
  if (!can) return '<div class="miy-sw miy-sw-off" data-miy-row="' + key + '">' + ic + words + '<span class="miy-not">Not on this phone</span></div>';
  return '<button type="button" class="miy-sw" role="switch" aria-checked="' + on + '" data-miy="' + key + '">' + ic + words +
    '<span class="miy-sw-ctrl" aria-hidden="true"><span class="miy-track"><i></i></span><span class="miy-state">' + (on ? 'On' : 'Off') + '</span></span></button>';
}

export function renderMakeItYours(root, ctx = {}) {
  if (!root) return;
  const s = state(ctx), can = {speak: !!ctx.can?.speak, buzz: !!ctx.can?.buzz, zoom: ctx.can?.zoom !== false, wakeLock: !!ctx.can?.wakeLock};
  root.dataset.page = 'settings';
  const textBlock = can.zoom
    ? choice('textSize', SIZES, s.textSize)
    : '<p class="miy-note">Use your phone’s own text size setting. This browser cannot make the app’s text bigger.</p>';
  root.innerHTML = '<div class="page miy-page">' +
    '<div class="miy-top"><button type="button" class="btn btn-quiet btn-sm miy-back" data-miy-back>' + icon('left') + 'Back</button><h1 class="miy-title">Make it yours</h1></div>' +
    '<div class="miy-body">' +
      '<section class="miy-card miy-card-look" aria-label="Text size and Look">' +
        '<h2 class="miy-sec-title">Text size and Look</h2>' +
        '<div class="miy-head">' + ICONS.text + '<h3 id="miy-textSize">Text size</h3><span class="miy-scope">On this phone</span></div>' + textBlock +
        '<div class="miy-head miy-rule">' + ICONS.sun + '<h3 id="miy-look">Look</h3><span class="miy-scope">On this phone</span></div>' + choice('look', LOOKS, s.look) +
        '<div class="miy-look-preview" data-preview-look="' + esc(s.look) + '" aria-hidden="true"><span><small>Hole 1 preview · <span class="miy-look-name">' + esc(s.look === 'sun' ? 'Sun' : s.look === 'daylight' ? 'Daylight' : 'Night') + '</span></small></span><strong>' + (ctx.unit === 'yd' ? '327 yd' : '299 m') + '</strong></div>' +
      '</section>' +
      '<section class="miy-card miy-switches" aria-label="While you play">' +
        '<h2 class="miy-sec-title miy-sec-play">While you play</h2>' +
        switchRow('keepAwake', ICONS.awake, 'Keep screen awake', ['Stays lit while playing a hole'], s.keepAwake, can.wakeLock) +
        switchRow('buzz', ICONS.buzz, 'Buzz when saved', ['Feel it, no need to look'], s.buzz, can.buzz) +
        switchRow('hand', ICONS.hand, 'Left-hand layout', ['Moves buttons to your left thumb'], s.hand === 'left') +
        switchRow('wetScreen', ICONS.drop, 'Wet screen', ['Buttons only, map won’t move'], s.wetScreen) +
      '</section>' +
      '<section class="miy-card miy-level"><div class="miy-level-words" id="miy-level"><span>What the app does</span><b>' + esc(levelWords(ctx)) + '</b></div>' +
        '<button type="button" class="btn btn-quiet btn-sm" data-miy-comfort aria-describedby="miy-level">Change</button></section>' +
    '</div></div>';
  root.onclick = event => {
    const b = event.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.hasAttribute('data-miy-back')) { ctx.back?.(); return; }
    if (b.hasAttribute('data-miy-comfort')) { ctx.openComfort?.(); return; }
    const key = b.dataset.miy;
    if (!key) return;
    let value;
    if (key === 'textSize' || key === 'look') { value = b.dataset.value; if (value === s[key]) return; }
    else if (key === 'hand') value = s.hand === 'left' ? 'right' : 'left';
    else value = !s[key];
    // app.js stores at once and hands back a fresh ctx; without one, redraw from the choice just made.
    const fresh = ctx.set?.(key, value);
    const next = fresh && typeof fresh === 'object' ? fresh : {...ctx, ...s, [key]: value};
    renderMakeItYours(root, next);
    const again = key === 'textSize' || key === 'look' ? '[data-miy="' + key + '"][data-value="' + value + '"]' : '[data-miy="' + key + '"]';
    root.querySelector(again)?.focus({preventScroll:true});
  };
}

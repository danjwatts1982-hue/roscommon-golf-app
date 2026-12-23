import {icon} from './ui.js?v=ux-r451281r1';
const SIZES = [['standard', 'Standard'], ['large', 'Large'], ['largest', 'Largest']];
const LOOKS = [['dusk', 'Night'], ['daylight', 'Day'], ['sun', 'Sun']];

function state(ctx) {
  return {
    textSize: SIZES.some(([k]) => k === ctx.textSize) ? ctx.textSize : 'standard',
    look: LOOKS.some(([k]) => k === ctx.look) ? ctx.look : 'dusk',
    sayIt: ctx.sayIt === true, buzz: ctx.buzz === true, hand: ctx.hand === 'left' ? 'left' : 'right', wetScreen: ctx.wetScreen === true,
    unit:ctx.unit, defaultRangefinder:!!ctx.defaultRangefinder, keepAwake: ctx.keepAwake !== false
  };
}
function choice(group, list, chosen) {
  return '<div class="seg miy-seg" role="group" aria-labelledby="miy-' + group + '">' + list.map(([k, words]) =>
    '<button type="button" data-miy="' + group + '" data-value="' + k + '" aria-pressed="' + (k === chosen) + '">' +
      words + '</button>').join('') + '</div>';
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
    '<div class="miy-top"><button type="button" class="btn btn-quiet btn-sm miy-back" data-miy-back>' + icon('left') + 'Back</button><h1 class="miy-title">Display &amp; controls</h1></div>' +
    '<div class="miy-body">' +
      '<section class="display80">' +
        '<h2 id="miy-textSize">Text size</h2>' + textBlock +
        '<h2 id="miy-look">Theme</h2>' + choice('look', LOOKS, s.look) +
        '<h2 id="miy-unit">Distances</h2>' + choice('unit', [['m','Metres'],['yd','Yards']],s.unit) +
      '</section>' +
      '<section class="miy-card miy-switches" aria-label="While you play">' +
        switchRow('keepAwake', '', 'Keep screen awake', ['While playing a hole'], s.keepAwake, can.wakeLock) +
        switchRow('buzz', '', 'Buzz when saved', [], s.buzz, can.buzz) +
        switchRow('hand', '', 'Left-hand layout', [], s.hand === 'left') +
        switchRow('wetScreen', '', 'Wet screen', ['Stops map gestures. You can still mark your ball.'], s.wetScreen) +
        switchRow('defaultRangefinder', '', 'Big numbers', ['Open the large distance view by default'], s.defaultRangefinder) +
      '</section>' +
      '<p class="muted small">Text size and theme are shared on this phone. Other settings are yours.</p>' +
    '</div></div>';
  root.onclick = event => {
    const b = event.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.hasAttribute('data-miy-back')) { ctx.back?.(); return; }
    const key = b.dataset.miy;
    if (!key) return;
    let value;
    if (key === 'textSize' || key === 'look' || key === 'unit') { value = b.dataset.value; if (value === s[key]) return; }
    else if (key === 'hand') value = s.hand === 'left' ? 'right' : 'left';
    else value = !s[key];
    // app.js stores at once and hands back a fresh ctx; without one, redraw from the choice just made.
    const fresh = ctx.set?.(key, value);
    const next = fresh && typeof fresh === 'object' ? fresh : {...ctx, ...s, [key]: value};
    renderMakeItYours(root, next);
    const again = key === 'textSize' || key === 'look' || key === 'unit' ? '[data-miy="' + key + '"][data-value="' + value + '"]' : '[data-miy="' + key + '"]';
    root.querySelector(again)?.focus({preventScroll:true});
  };
}

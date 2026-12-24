// Small shared pieces: escaping, icons, dates, score names and the bottom sheet.
import {HOLE_NUMBERS, ordinal, parOf} from './course.js?v=ux-r451290r1';

export const $ = id => document.getElementById(id);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

const paths = {
  play: '<g><path d="M7 20.5V4"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M7 4.5 17.5 8 7 11.5"/></g>',
  rounds: '<g><rect x="5" y="3.500" width="14" height="17" rx="2.600"/><path d="M8.500 7.800h7"/><path d="M14 12.800h1.800M14 16h1.800"/></g><g style="stroke: var(--icon-accent, currentColor)"><circle cx="9.800" cy="14.400" r="2.500"/></g>',
  stats: '<rect x="2" y="13" width="4.3" height="8" rx="1.2"/><g style="stroke: var(--icon-accent, currentColor)"><rect x="9.8" y="8" width="4.3" height="13" rx="1.2"/><rect x="17.6" y="3" width="4.3" height="18" rx="1.2"/></g>',
  bag: '<g><path d="M8.5 9.5H16v9a2 2 0 0 1-2 2h-3.500a2 2 0 0 1-2-2z"/><path d="M8.5 14.2H16"/><path d="M16 11.5c2 .4 2.500 3.600 0 5"/><path d="M10.600 9.500V5.200"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M13.600 9.500V4c1.500-.5 2.800.1 3.200 1.500"/></g>',
  left: '<g><path d="m14.5 6-6 6 6 6"/></g>', right: '<g><path d="m9.5 6 6 6-6 6"/></g>', up: '<path d="m6 14.5 6-6 6 6"/>', down: '<g><path d="m6 9.5 6 6 6-6"/></g>',
  layers: '<g><path d="m4 12.5 8 4.5 8-4.5"/><path d="m4 16.2 8 4.5 8-4.5"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="m12 3.8-8 4.5 8 4.5 8-4.5z"/></g>', expand: '<g><path d="M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15"/></g>',
  exit: '<path d="M10 4H5v16h5m5-12 4 4-4 4m-6-4h10"/>',
  home: '<g><path d="M4 10.5 12 4l8 6.5"/><path d="M6 9.2V19.5h12V9.2"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M10.2 19.5v-5h3.6v5"/></g>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2"/>',
  pin: '<g><path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0c0 5 6.5 11 6.5 11z"/></g><g style="stroke: var(--icon-accent, currentColor)"><circle cx="12" cy="10" r="2.3"/></g>',
  card: '<g><rect x="4" y="5" width="16" height="14.5" rx="2.2"/><path d="M9.5 10v9.5M14.8 10v9.5"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M4 10h16"/></g>',
  lock: '<g><rect x="5.5" y="10.5" width="13" height="9.5" rx="2.2"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></g>',
  wind: '<g><path d="M3 9h10.2a2.4 2.4 0 1 0-2.4-2.4"/><path d="M3 13h14.6a2.6 2.6 0 1 1-2.6 2.6"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M3 17h6.5"/></g>',
  check: '<g><circle cx="12" cy="12" r="8.5"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="m8 12.3 2.8 2.8L16 9.6"/></g>', close: '<g><path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/></g>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  flag: '<g><path d="M7 20.5V4"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M7 4.5 17.5 8 7 11.5"/></g>', chevron: '<g><path d="m9.5 6 6 6-6 6"/></g>',
  flagstick: '<g><ellipse cx="12" cy="18" rx="8" ry="2.6"/><path d="M12 18V4.5"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M12 4.5 18 7l-6 2.5"/></g>',
  bars: '<g><path d="M3.500 13h17"/><rect x="5" y="8.200" width="3.600" height="4.800" rx="1.100"/><rect x="10.200" y="13" width="3.600" height="4.600" rx="1.100"/></g><g style="stroke: var(--icon-accent, currentColor)"><rect x="15.400" y="4.500" width="3.600" height="8.500" rx="1.100"/></g>', edit: '<g><path d="m5 19 1-4L16 5l3 3L9 18z"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="m13.8 7.2 3 3"/></g>',
  arrowDown: '<g><path d="M12 4.500V19"/><path d="M6 13l6 6 6-6"/></g>', arrowUp: '<g><path d="M12 19.500V5"/><path d="M6 11l6-6 6 6"/></g>',
  arrowLeft: '<path d="M20 12H5m6-6-6 6 6 6"/>', arrowRight: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<g><path d="m14.5 6-6 6 6 6"/></g>', caddie: '<g style="stroke: var(--icon-accent, currentColor)"><path d="M11 4c.6 4 3 6.4 7 7-4 .6-6.4 3-7 7-.6-4-3-6.4-7-7 4-.6 6.4-3 7-7z"/><path d="M18.5 3.5v3M17 5h3"/></g>', gain: '<g><circle cx="12" cy="12.500" r="8"/><circle cx="12" cy="12.500" r="4.200"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M12 12.500V5.500l3.600 1.500L12 8.500"/><circle cx="12" cy="12.500" r="1" style="fill: var(--icon-accent, currentColor); stroke: none"/></g>',
  gps: '<g><path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0c0 5 6.5 11 6.5 11z"/></g><g style="stroke: var(--icon-accent, currentColor)"><circle cx="12" cy="10" r="2.3"/></g>', green: '<g><ellipse cx="12" cy="18" rx="8" ry="2.6"/><path d="M12 18V4.5"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M12 4.5 18 7l-6 2.5"/></g>', guide: '<path d="M12 5 9 3.8 2 6.5V21l7-2.7 6.5 2.7 6.5-2.7V8l-1.6.7M9 4v14.3"/><g style="stroke: var(--icon-accent, currentColor)"><path d="M15.5 21v-6M15.5 11V2l6 2.3-6 2.4"/><circle cx="15.5" cy="11.5" r=".7"/></g>',
  handicap: '<g><path d="M5 19.5 19 5"/></g><g style="stroke: var(--icon-accent, currentColor)"><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></g>', improve: '<g><path d="M3.500 19.500h17"/><path d="M4.500 19.500C7 11.500 12 7.500 18.500 6.500"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M14.300 5.300l4.400 1-1.900 4.100"/></g>', landing: '<g><circle cx="12" cy="12" r="5.8"/><path d="M12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5"/></g><g style="stroke: var(--icon-accent, currentColor)"><circle cx="12" cy="12" r="1.2" style="fill: var(--icon-accent, currentColor); stroke: none"/></g>',
  level: '<g><path d="M7 7h10v10H7z"/></g>', longer: '<g><path d="M12 19.500V5"/><path d="M6 11l6-6 6 6"/></g>', penalty: '<g><path d="M12 4c3 4 5.5 6.6 5.5 9.5a5.5 5.5 0 0 1-11 0C6.5 10.6 9 8 12 4z"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M12 10.5v3.2"/><circle cx="12" cy="16.3" r=".9" style="fill: var(--icon-accent, currentColor); stroke: none"/></g>',
  player: '<g><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/></g><g style="stroke: var(--icon-accent, currentColor)"><circle cx="12" cy="8" r="3.5"/></g>', saved: '<g><circle cx="12" cy="12" r="8.5"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="m8 12.3 2.8 2.8L16 9.6"/></g>', shorter: '<g><path d="M12 4.500V19"/><path d="M6 13l6 6 6-6"/></g>',
  shots: '<g><circle cx="6" cy="18" r="2.2"/><path d="M7.8 16.4C10.5 13.5 13 10.8 16.2 7.6" stroke-dasharray="0.1 3.2"/></g><g style="stroke: var(--icon-accent, currentColor)"><circle cx="18" cy="6" r="2.2"/></g>', slope: '<g><path d="M3 19.500h17.500V9z"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M5.500 12.500l7-4.300"/><path d="M9.300 7.400l3.200.800-.900 3.200"/></g>', sun: '<g><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></g><g style="stroke: var(--icon-accent, currentColor)"><circle cx="12" cy="12" r="3.8"/></g>',
  tee: '<g><path d="M8.5 11.5h7"/><path d="M10 11.5c.4 1.4 1.4 2 1.4 3.6L12 20.5l.6-5.4c0-1.6 1-2.2 1.4-3.6"/></g><g style="stroke: var(--icon-accent, currentColor)"><circle cx="12" cy="6.8" r="3.3"/></g>', threed: '<g><path d="M12 3l7.5 4.3v9.4L12 21l-7.5-4.3V7.300z"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M4.500 7.300 12 11.700l7.500-4.400"/><path d="M12 11.700V21"/></g>', track: '<g><circle cx="12" cy="12" r="8"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M12 8.2v7.6M8.2 12h7.6"/></g>',
  undo: '<g><path d="M9 6 5 10l4 4"/><path d="M5 10h9a4.5 4.5 0 0 1 0 9h-3"/></g>', views: '<g><path d="m4 12.5 8 4.5 8-4.5"/><path d="m4 16.2 8 4.5 8-4.5"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="m12 3.8-8 4.5 8 4.5 8-4.5z"/></g>'
};
export const icon = (name, cls = '') => '<svg class="ic ic-' + name + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (paths[name] || '') + '</svg>';

export const yardsIn = (yd, unit) => Number.isFinite(yd) ? Math.round(unit === 'm' ? yd * .9144 : yd) : null;
export const scoreName = (gross, par) => gross === 1 ? 'Hole in one' :
  ({'-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', '0': 'Par', '1': 'Bogey', '2': 'Double bogey', '3': 'Triple bogey'})[gross - par] || (gross > par ? '+' + (gross - par) : String(gross - par));
export const toPar = v => v == null ? '' : v === 0 ? 'level' : v > 0 ? '+' + v : '−' + Math.abs(v);
export const signed = (v, digits = 1) => {
  const r = Number(Number(v).toFixed(digits));
  return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toFixed(digits);
};
export const one = v => Number(v).toFixed(1);
export function dayText(value, withYear = false) {
  const d = new Date(value);
  if (!value || Number.isNaN(d.getTime())) return 'Date not recorded';
  return new Intl.DateTimeFormat('en-IE', {weekday: 'short', day: 'numeric', month: 'short', ...(withYear ? {year: 'numeric'} : {})}).format(d).replace(',', '');
}
export const plural = (n, word, many = word + 's') => n + ' ' + (n === 1 ? word : many);
export {ordinal, parOf, HOLE_NUMBERS};

// One bottom sheet at a time. It sits above the bottom bar and does not lock the page unless asked to.
// Release 1 "Glance": no grab handle. A sheet is left with the close button in its head (or the scrim, or Escape).
let open = null;
export function closeSheet(reason) {
  if (!open) return;
  if (reason === 'dismiss' && open.beforeDismiss?.() === false) return;
  const was = open; open = null;
  was.layer.remove();
  document.body.classList.remove('sheet-open', 'sheet-full', 'sheet-page');
  was.onClose?.(reason);
  if (reason !== 'replaced' && was.trigger?.isConnected && (!document.activeElement || document.activeElement === document.body)) {
    was.trigger.focus({preventScroll:true});
  }
  document.dispatchEvent(new CustomEvent('sheetchange', {detail: reason}));
}
// Release 2: page:true shows the sheet as a page (the card, item 9): the full height above the dock, no scrim,
// square top, so the dock stays in reach. It is still the one open sheet: sheetOpen() names it and closeSheet() closes it.
// textScale (release 3, D1): a reading sheet (card page, Fix, End round, handicap) follows the phone's text size.
// Never for sheets that turn a tap into a stored position (pin, green editor, putting green).
export function openSheet({name, html, scrim = false, full = false, page = false, onClose, onClick, label, textScale = false, beforeDismiss}) {
  const trigger = document.activeElement;
  if (open) closeSheet('replaced');
  if (page) { scrim = false; full = true; }
  const layer = document.createElement('div');
  layer.className = 'sheet-layer' + (scrim ? ' scrim' : '') + (full ? ' full' : '') + (page ? ' as-page' : '');
  layer.dataset.sheet = name;
  if (textScale) layer.dataset.textScale = '';
  layer.innerHTML = '<section class="sheet" role="dialog" aria-modal="' + String(!!scrim) + '" tabindex="-1" aria-label="' + esc(label || name) + '"><div class="sheet-body"></div></section>';
  const sheetEl = layer.querySelector('.sheet');
  const body = layer.querySelector('.sheet-body');
  body.innerHTML = html;
  document.body.append(layer);
  document.body.classList.add('sheet-open');
  if (full) document.body.classList.add('sheet-full');
  if (page) document.body.classList.add('sheet-page');
  const me = {layer, body, onClose, beforeDismiss, name, trigger, set(next) { body.innerHTML = next; }, close: reason => { if (open === me) closeSheet(reason); }};
  layer.addEventListener('click', e => {
    if (e.target === layer && scrim) { closeSheet('dismiss'); return; }
    const b = e.target.closest('[data-act]');
    if (b && layer.contains(b) && !b.disabled) onClick?.(b.dataset.act, b, me);
  });
  if (scrim) {
    layer.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const focusable = Array.from(sheetEl.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')).filter(el => el.offsetParent !== null);
      if (!focusable.length) { e.preventDefault(); sheetEl.focus({preventScroll:true}); return; }
      const first = focusable[0], last = focusable.at(-1);
      if (e.shiftKey && (document.activeElement === first || !sheetEl.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !sheetEl.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    });
    queueMicrotask(() => {
      if (open !== me || sheetEl.contains(document.activeElement)) return;
      const first = sheetEl.querySelector('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],summary');
      (first || sheetEl).focus({preventScroll:true});
    });
  }
  // A page takes the place of the hole screen, so a screen reader starts at its title.
  if (page) queueMicrotask(() => { if (open === me && !sheetEl.contains(document.activeElement)) sheetEl.focus({preventScroll:true}); });
  open = me;
  document.dispatchEvent(new CustomEvent('sheetchange'));
  return me;
}
export const sheetOpen = () => open?.name || null;
export const sheetLayer = () => open?.layer || null;
globalThis.document?.addEventListener('keydown', e => { if (e.key === 'Escape' && open && !document.querySelector('dialog[open]')) { e.preventDefault(); closeSheet('dismiss'); } });

// A short question with two or three answers. Resolves with the answer's value, or null if dismissed.
export function ask(title, text, answers) {
  return new Promise(resolve => {
    let done = false;
    const finish = v => { if (!done) { done = true; resolve(v); } };
    openSheet({name: 'ask', scrim: true, label: title,
      html: '<h2 class="sheet-title">' + esc(title) + '</h2>' + (text ? '<p class="sheet-text">' + text + '</p>' : '') +
        '<div class="stack">' + answers.map((a, i) => '<button type="button" class="btn ' + (a.primary ? 'btn-main' : a.danger ? 'btn-danger' : 'btn-line') + '" data-act="a' + i + '">' + esc(a.label) + '</button>').join('') + '</div>',
      onClick: (act, _b, sheet) => { const a = answers[Number(act.slice(1))]; finish(a.value); sheet.close('answered'); },
      onClose: () => finish(null)});
  });
}
let toastTimer, toastOwner;
export function dismissToast(owner) {
  if (!owner || toastOwner !== owner) return;
  clearTimeout(toastTimer);
  toastOwner = null;
  const el = $('toast');
  if (el) el.textContent = '';
}
export function toast(message, owner = null) {
  const el = $('toast'); if (!el) return;
  clearTimeout(toastTimer); toastOwner = owner; el.textContent = message;
  toastTimer = setTimeout(() => { el.textContent = ''; toastOwner = null; }, 4500);
}

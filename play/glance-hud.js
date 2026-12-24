// Release 1 "Glance": words and small pieces of markup for the hole screen (header, gold button, banners).
// Pure helpers: nothing here reads or writes the round, storage, GPS or the page. Owner: package 2.
// Import under one URL only: './glance-hud.js?v=ux-r451290r1'.

const ORDINAL_NAMES = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth',
  'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth'];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);

// "The First" … "The Eighteenth": the name the club's card and guide use.
export function holeName(n) {
  const word = ORDINAL_NAMES[Number(n) - 1];
  return word ? 'The ' + word : 'Hole ' + n;
}

// "Par 4 · Index 10 · 307 m". Any part that is not known is left out rather than shown as a dash.
export function metaLine({par, index, length, unit} = {}) {
  const parts = [];
  if (par != null && par !== '') parts.push('Par ' + par);
  if (index != null && index !== '') parts.push('Index ' + index);
  if (length != null && length !== '' && length !== '—') parts.push(length + ' ' + (unit || 'm'));
  return parts.join(' · ');
}

// The label under the middle number: "Middle · metres" ("Pin · metres" once today's pin is set).
// Release 3 (J10-6): fromTee = the tee's name ('white') when location is off and the numbers are from that tee.
export function centreWords(pinned, unit, fromTee = '') {
  if (fromTee) return 'From the ' + fromTee + ' tee';
  return (pinned ? 'Pin' : 'Middle') + ' · ' + (unit === 'yd' ? 'yards' : 'metres');
}

// The gold button's two lines: a small caps line over the club (or the main word).
export function actionLines(top, main) {
  return '<small>' + esc(top) + '</small><strong>' + esc(main) + '</strong>';
}

// "Plays 294 · wind helping 5". Casual rounds only: the caller decides whether there is anything to say.
// effects = {wind, temperature, slope} in the golfer's unit, each the change to the number (negative = plays shorter).
export function playsWords(plays, effects) {
  if (plays == null || plays === '') return '';
  const why = [];
  const wind = effects?.wind, slope = effects?.slope, temp = effects?.temperature;
  if (Number.isFinite(wind) && wind !== 0) why.push('wind ' + (wind < 0 ? 'helping ' : 'against ') + Math.abs(wind));
  if (Number.isFinite(slope) && slope !== 0) why.push((slope < 0 ? 'downhill ' : 'uphill ') + Math.abs(slope));
  if (Number.isFinite(temp) && temp !== 0) why.push((temp < 0 ? 'warm air ' : 'cold air ') + Math.abs(temp));
  return 'Plays ' + plays + (why.length ? ' · ' + why.slice(0, 2).join(' · ') : '');
}

// One plain sentence for the amber banner under the distances. '' when the signal is fine.
// kind: the header's signal kind. mode: what the three numbers are measured from ('tee', 'card', 'three' …).
export function gpsWarning(state = {}) {
  return keepUnits(warningWords(state));
}
// A number and its unit stay on one line ("15 s", "40 m", "12 yd").
const keepUnits = s => s.replace(/(\d) (s|min|m|yd)\b/g, '$1\u00a0$2');
function warningWords({kind, hasPoint = false, ago = '', mode = '', denied = false, canUseGps = false, locationOff = false} = {}) {
  const from = mode === 'tee' ? 'Distances are from the tee.' : mode === 'card' ? 'Distances are from the card.' : '';
  // Release 3 (J10-6): turned off by the golfer or blocked for the app, in a round that tracks shots.
  if (kind === 'off' && locationOff) return 'Location is off. Distances are from the ' + (mode === 'card' ? 'card' : 'tee') + ', not from you.';
  if (kind === 'weak') {
    if (hasPoint) return 'GPS is weak. Using your last good spot' + (ago ? ', ' + ago : '') + '. Distances may be out.';
    return ('GPS is weak. ' + (from || 'Waiting for a better signal.')).trim();
  }
  if (kind === 'off') {
    const start = denied ? 'Location is blocked for this app.' : 'GPS is off.';
    return [start, from || (canUseGps ? 'Tap Use GPS to measure from where you stand.' : '')].filter(Boolean).join(' ');
  }
  return '';
}

// The warning triangle for the amber banner (ui.js has no such icon; same stroke style as its set).
export function alertIcon() {
  return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4.5"/><path d="M12 17.4v.2"/></svg>';
}

// A tee disc with its ring and letter (classes from polish-base.css). Always write the tee's name beside it.
export function teeDiscHtml(tee) {
  const t = String(tee || '').toLowerCase();
  return ['blue', 'white', 'green', 'red'].includes(t) ? '<i class="tee-disc tee-disc-' + t + '" aria-hidden="true"></i>' : '';
}

// A score with its scorecard mark: one ring birdie, two rings eagle or better, one box bogey, two boxes double or worse.
export function scoreMarkHtml(gross, par) {
  if (!Number.isFinite(gross) || !Number.isFinite(par)) return '';
  const d = gross - par, cls = d <= -2 ? 'eagle' : d === -1 ? 'birdie' : d === 0 ? 'par' : d === 1 ? 'bogey' : 'double';
  return '<i class="gm gm-' + cls + '">' + gross + '</i>';
}

// Shrink one line of text until it fits its box (the gold button on a narrow phone). Look only: sizes in px, never under `min`.
// 42.0.8 (item 6): with `wrap`, words that still do not fit on one line at `min` are never cut: the element is marked
// data-fit="wrap" and its CSS lets them run onto a second line (data-fit="line" when one line is enough).
export function fitText(el, {max, min = 17, step = 1, wrap = false} = {}) {
  if (!el || !el.isConnected) return;
  el.style.fontSize = '';
  if (wrap) el.dataset.fit = 'line';
  let size = max || parseFloat(getComputedStyle(el).fontSize);
  if (!(size > 0) || !el.clientWidth) return;
  while (size > min && el.scrollWidth > el.clientWidth + 0.5) {
    size -= step;
    el.style.fontSize = size + 'px';
  }
  if (wrap && el.scrollWidth > el.clientWidth + 0.5) {
    el.style.fontSize = '';
    el.dataset.fit = 'wrap';
  }
}

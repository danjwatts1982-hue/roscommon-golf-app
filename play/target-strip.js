// The landing-target strip: one row, the same in Plan, 3D and Ground.
//
//   shot to the target | shot to the green | clear
//
// Each leg leads with the measured distance (the same number the map's line carries), with "plays N"
// beneath when Plays-like is on. The Hole 9 trial pairs the measured and adjusted clubs on the inbound leg. When no stock club reaches the target, the club is shown dashed with how far short it
// finishes, and the next shot is measured from where it finishes.
import {esc} from './ui.js?v=ux-r451260r1';

const UNIT_WORDS = {m:'metres', yd:'yards'};
// The words a club note is shown in: in full, and the cut for a strip short of room (a 320 px phone).
const NOTE_WORDS = {
  'part swing':['part swing', 'part'],
  'check part-swing carry':['check carry', 'carry?'],
  'no clear stock shot':['no clear shot', 'no pick']
};
const NARROW_CLUBS = {driver:'Dr'};

// Banter is opt-in (Profile). The number always stays; the quip sits in front of it.
export const BANTER_LINES = ['Spinach?', 'Big ask', 'Steady on'];
// One line a hole, so it never changes while a target is dragged.
export const banterLine = hole => BANTER_LINES[(Math.max(1, Math.round(Number(hole)) || 1) - 1) % BANTER_LINES.length];
// A quip is for a target well past the longest club. Nearer than this, a good one might get there.
export const BANTER_FROM_YARDS = 10;

export const targetCrosshair = '<svg class="ts-ico ic-landing" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g><circle cx="12" cy="12" r="5.8"/><path d="M12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5"/></g><g style="stroke: var(--icon-accent, currentColor)"><circle cx="12" cy="12" r="1.2" style="fill: var(--icon-accent, currentColor); stroke: none"/></g></svg>';

const ICONS = {
  target:targetCrosshair,
  green:'<svg class="ts-ico ic-green" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g><ellipse cx="12" cy="18" rx="8" ry="2.6"/><path d="M12 18V4.5"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M12 4.5 18 7l-6 2.5"/></g></svg>'
};
const GO = '<svg class="ts-go" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g><path d="m9.5 6 6 6-6 6"/></g></svg>';
const LEAF = '<svg class="ts-leaf" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 18.5C5 10.5 10 4.5 19.5 4.5c0 9.5-6 14.5-14 14Z"/><path d="M3.5 20.5 13 11"/></svg>';
const CROSS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g><path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/></g></svg>';

const sentence = text => text ? text[0].toUpperCase() + text.slice(1) : '';
// A wide and a narrow wording share one seat; the stylesheet shows the one that fits.
const twoWidths = (wide, narrow) => wide === narrow ? esc(wide) :
  '<span class="ts-w">' + esc(wide) + '</span><span class="ts-n">' + esc(narrow) + '</span>';

function noteWords(note) {
  const key = String(note || '').trim().toLowerCase();
  return key ? NOTE_WORDS[key] || [key, key] : null;
}
// How far short the club finishes, in the golfer's unit. Under 1, the target is as good as reached.
const shortfall = leg => Number.isFinite(Number(leg.short)) && Number(leg.short) >= 1 && leg.club ? Math.round(Number(leg.short)) : null;
const playsOf = leg => leg.plays != null && String(leg.plays) !== String(leg.num) ? leg.plays : null;

// The trial requires two usable picks for the same personal target. Keep the existing shortfall or hazard explanation otherwise.
function compareClubs(leg, enabled) {
  return enabled && leg.kind === 'target' && playsOf(leg) != null && leg.measuredClub && leg.club &&
    leg.note !== 'short' && leg.measuredNote !== 'short' && shortfall(leg) == null;
}

function clubChip(name, fullName, adjusted = false, note = null) {
  if (!name) return '';
  const abbreviated = String(name);
  const title = [fullName || name, note?.[0]].filter(Boolean).join(' · ');
  return '<span class="ts-club' + (adjusted ? ' ts-adjusted-club' : '') + '" title="' + esc(title) + '">' +
    twoWidths(abbreviated, NARROW_CLUBS[abbreviated.toLowerCase()] || abbreviated) +
    (note ? ' · ' + twoWidths(note[0], note[1]) : '') + '</span>';
}

// What a screen reader hears for one leg: "Tee to target: 156 metres, plays 153. 7-iron."
export function legSentence(leg, unit = 'm', compareTargetClubs = false) {
  const words = UNIT_WORDS[unit] || unit, short = shortfall(leg), plays = playsOf(leg);
  const club = leg.clubName || leg.club, note = short == null ? noteWords(leg.note) : null;
  if (compareClubs(leg, compareTargetClubs)) {
    const measuredNote = noteWords(leg.measuredNote);
    return leg.label + ': ' + leg.num + ' ' + words + ', ' + (leg.measuredClubName || leg.measuredClub) +
      (measuredNote ? ', ' + measuredNote[0] : '') + '. Plays ' + plays + ' ' + words + ', ' + club +
      (note ? ', ' + note[0] : '') + '.' + (leg.action?.hint ? ' ' + leg.action.hint + '.' : '');
  }
  return leg.label + ': ' + leg.num + ' ' + words + (plays != null ? ', plays ' + plays : '') + '.' +
    (club ? ' ' + club + (short != null ? ' finishes ' + short + ' ' + words + ' short' : '') + '.' : '') +
    (note ? ' ' + sentence(note[0]) + '.' : '') + (leg.action?.hint ? ' ' + leg.action.hint + '.' : '');
}

function legHtml(leg, unit, compareTargetClubs, labelTarget) {
  const short = shortfall(leg), plays = playsOf(leg), note = short == null ? noteWords(leg.note) : null;
  const compared = compareClubs(leg, compareTargetClubs);
  const club = compared ? clubChip(leg.measuredClub, leg.measuredClubName, false, noteWords(leg.measuredNote)) :
    clubChip(leg.club, leg.clubName);
  const quip = short != null && leg.quip ? String(leg.quip) : '';
  const noteHtml = short != null
    ? '<span class="ts-note' + (quip ? ' is-banter' : '') + '">' + (quip === 'Spinach?' ? LEAF : '') +
      '<span>' + (quip ? '<span class="ts-quip">' + esc(quip) + ' · </span>' : '') + short + ' short</span></span>'
    : note ? '<span class="ts-note">' + twoWidths(note[0], note[1]) + '</span>' : '';
  const face = '<span class="ts-face" aria-hidden="true">' + (labelTarget && leg.kind === 'target' ? '<span class="ts-target-label">Your target</span>' : '') + (ICONS[leg.kind] || ICONS.target) +
    '<span class="ts-dist">' + esc(leg.num) + '<small>' + esc(unit) + '</small></span>' + club +
    (plays != null ? '<span class="ts-plays"><span class="ts-pw">plays </span><b>' + esc(plays) + '</b></span>' : '') +
    (compared ? clubChip(leg.club, leg.clubName, true, note) : noteHtml) + '</span>';
  const classes = 'ts-leg' + (short != null ? ' is-short' : '');
  const spoken = esc(legSentence(leg, unit, compareTargetClubs));
  if (leg.pattern && (compared || leg.pattern.independent)) {
    const name = esc(leg.clubName || leg.club), active = !!leg.pattern.visible;
    const label = (active ? 'Hide ' : 'Show ') + name + ' shot pattern';
    const main = leg.action ? '<button type="button" class="ts-leg-action" ' + leg.action.attrs +
      (leg.action.popup ? ' aria-haspopup="dialog"' : '') + ' aria-label="' + spoken + '">' + GO + '</button>' :
      '<span class="sr-only">' + spoken + '</span>';
    return '<div class="' + classes + ' ts-pattern-leg">' + face + main +
      '<button type="button" class="ts-pattern-toggle" data-map="targetpattern" aria-label="' + label +
      '" title="' + label + '" aria-pressed="' + active + '"></button></div>';
  }
  if (leg.action) {
    return '<button type="button" class="' + classes + '" ' + leg.action.attrs + (leg.action.popup ? ' aria-haspopup="dialog"' : '') +
      ' aria-label="' + spoken + '">' + face + GO + '</button>';
  }
  return '<div class="' + classes + '"><span class="sr-only">' + spoken + '</span>' + face + '</div>';
}

export function aimLineButton(on) {
  return '<button type="button" class="aim-line" data-map="aimline" aria-pressed="' + !!on + '" aria-label="Suggested line" title="' +
    (on ? 'Hide line' : 'Show line') + '">Line<small aria-hidden="true">' + (on ? 'On' : 'Off') + '</small></button>';
}

// 42.0.9 (item 5): "Allow for crosswind · from the right" beside the club, when the wind across the shot's own line is 10 mph or
// more (wind.js crosswind; the words are caddie-card.js crosswindText). Always shown, never folded into a list that can be hidden.
// An arrow shows which way the wind blows across the line (from the right: right to left). No drift yardage. Casual rounds only:
// app.js passes nothing in a round that counts (Rule 4.3a). cross: {text, side: 'left' | 'right'} or null.
export function crossNoteHtml(cross, tag = 'span') {
  if (!cross?.text) return '';
  const arrow = '<svg class="cross-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    (cross.side === 'left' ? 'M4 12h15M13 6l6 6-6 6' : 'M20 12H5M11 6l-6 6 6 6') + '"/></svg>';
  return '<' + tag + ' class="cross-note" data-side="' + esc(cross.side || '') + '">' + arrow + '<span>' + esc(cross.text) + '</span></' + tag + '>';
}

// The map and this row use a dotted ring for Caddie and a crosshair for the golfer.
// Release 2 item 4 (J3-1): the caddie line above the dock, at "Caddie as well" in casual rounds only (never in competition).
// "Caddie suggests" over "Driver, left of the bunker", and a quiet Why? (data-map="aimwhy", the existing handler).
// Release 3 (J13-8): plan = the clubs of the caddie's legs in order (['Driver', '7 iron', 'Sand wedge']); with two or more the
// line reads "Caddie's plan · Driver, 7 iron, sand wedge" and the legs are drawn on the map.
// 42.0.9 (item 5): cross ({text, side}) adds "Allow for crosswind · from the right" under the club, across the whole line.
// 42.0.9 (item 1(b)): waiting, while the plan's inputs (ground, bag, forecast) are still arriving: "Caddie" over "Working out
// the plan", with no club and no Why? (nothing is planned from half the data).
// 42.0.9 (item 4): basis, the short mark for a club whose distance rests on few confirmed shots ("2-iron · distance from 2
// shots", caddie-card.js clubBasisLabel), a quiet line under the club. Words only: it changes no club.
// 42.0.10 (items 2, 3): basis may be a list of such lines, each under the last ("Provisional · distance from 2 shots",
// "Close call: 4-iron").
export function caddieLineHtml({club, aim = '', personal = false, sample = false, aligned = false, plan = null, between = null, cross = null, waiting = false, basis = ''}) {
  const basisLines = (Array.isArray(basis) ? basis : [basis]).filter(Boolean);
  basis = basisLines.join('. ');
  if (waiting) {
    return '<div class="caddie-line" role="status" data-waiting><span class="cl-words"><small>Caddie</small><b>Working out the plan…</b></span></div>';
  }
  const crossHtml = crossNoteHtml(cross), crossSaid = cross?.text ? '. ' + cross.text : '';
  // 42.0.7 (item 10): between two of his clubs, the line says so in plain words (package B's caddie): "You're between clubs" over
  // "With 5-wood, watch the water long left. The 7-iron leaves a chip." Why? shows both with the app's estimate.
  if (between?.line && !personal) {
    const head = between.head + (sample ? ' · sample bag' : '');
    return '<div class="caddie-line" role="group" data-between aria-label="' + esc(head + '. ' + between.line + crossSaid) + '"' + (aligned ? ' data-aligned' : '') + (crossHtml ? ' data-cross' : '') + '>' +
      '<span class="cl-words"><small>' + esc(head) + '</small><b>' + esc(between.line) + '</b></span>' +
      '<button type="button" class="cl-why" data-map="aimwhy" aria-haspopup="dialog">Why?</button>' + crossHtml + '</div>';
  }
  const chain = Array.isArray(plan) && plan.length > 1 && !personal ? plan.map((c, i) => i ? String(c).replace(/^./, x => x.toLowerCase()) : String(c)).join(', ') : '';
  const lead = chain ? 'Caddie’s plan' + (sample ? ' · sample bag' : '') : personal ? 'Your choice' : sample ? 'Caddie suggests · sample bag' : 'Caddie suggests';
  const where = chain ? '' : String(aim || '').trim().replace(/^./, c => c.toLowerCase());
  const said = chain || (club + (where ? ', ' + where : ''));
  const words = esc(said);
  return '<div class="caddie-line" role="group" aria-label="' + esc(lead + ' ' + said + (basis ? '. ' + basis : '') + crossSaid) + '"' + (aligned ? ' data-aligned' : '') + (chain ? ' data-plan' : '') + (crossHtml ? ' data-cross' : '') + '>' +
    '<span class="cl-words"><small>' + esc(lead) + '</small><b>' + words + '</b>' + basisLines.map(t => '<span class="cl-basis">' + esc(t) + '</span>').join('') + '</span>' +
    '<button type="button" class="cl-why" data-map="aimwhy" aria-haspopup="dialog">Why?</button>' + crossHtml + '</div>';
}
// 42.0.9 (item 5): cross ({text, side}) adds the crosswind note under the row, across its whole width.
export function caddieAimRow({aligned, expanded, club, toggleAligned = false, compact = false, suggestedLine = false, strip = false, personal = false, sample = false, aim = '', extra = '', cross = null}) {
  const ring = '<span class="aim-symbol" aria-hidden="true"></span>';
  const why = '<button type="button" class="aim-why" data-map="aimwhy" aria-label="' + (personal ? 'Review your club choice' : 'Why this Caddie aim?') + '" aria-haspopup="dialog">Why?</button>';
  const crossHtml = crossNoteHtml(cross), crossAttr = crossHtml ? ' data-cross' : '';
  // Release 39.9.32: one strip. The club leads, Line and Spread are two toggles inside it, then Why?.
  if (strip) {
    return '<div class="aim-row" data-compact data-strip' + crossAttr + '>' + ring + '<span class="aim-main"><strong>' + esc(club) + '</strong><small>' +
      esc(sample ? 'Sample bag' : personal ? 'Your choice' + (aim ? ' · ' + aim : '') : aligned ? 'On Caddie aim' : 'Caddie' + (aim ? ' · ' + aim : ' aim')) + '</small></span>' +
      aimLineButton(expanded) + extra + why + crossHtml + '</div>';
  }
  if (aligned && !toggleAligned && !personal) return '<div class="aim-row"' + crossAttr + '><span class="aim-status">' + ring + 'On Caddie aim</span>' + why + crossHtml + '</div>';
  const clubLabel = (expanded || compact) ? '<span class="aim-club">' + esc(club) + '</span>' : '';
  return '<div class="aim-row"' + (compact ? ' data-compact' : '') + crossAttr + '><button type="button" class="aim-toggle" data-map="aimline" aria-pressed="' +
    expanded + '">' + ring + '<strong>' + (personal ? 'Your choice' : aligned ? 'On Caddie aim' : suggestedLine ? 'Suggested line' : 'Caddie aim') + '</strong>' + clubLabel + '<span class="aim-action">' +
    (expanded ? 'Hide line' : 'Show line') + '</span></button>' + why + crossHtml + '</div>';
}

// legs: one or two of {kind:'target'|'green', label, num, plays, club, clubName, note, short, quip, action}.
//   short   how far short the club finishes, in the golfer's unit (the club is then drawn dashed)
//   quip    a Banter line to put in front of "N short"
//   action  {attrs, popup, hint} makes the leg a button
// clear: the attributes of the clear button, or '' for none.
export function targetStripHtml(legs, {unit = 'm', clear = '', label = 'Landing target', compareTargetClubs = false, labelTarget = false} = {}) {
  const shown = (legs || []).filter(Boolean).slice(0, 2);
  if (!shown.length) return '';
  const active = shown.find(leg => leg.pattern?.visible && (leg.pattern.independent || compareClubs(leg, compareTargetClubs)));
  const caption = active ? '<span role="status" class="ts-pattern-caption">' + esc(active.club) + ' · ' +
    (active.pattern.estimated ? 'Estimated pattern' : 'Shot pattern') + '</span>' : '';
  return '<section class="target-strip" aria-label="' + esc(label) + '">' + shown.map(leg => legHtml(leg, unit, compareTargetClubs, labelTarget)).join('') +
    (clear ? '<button type="button" class="ts-clear" ' + clear + ' aria-label="Clear target">' + CROSS + '</button>' : '') + caption + '</section>';
}

// Keep the two legs and Green action in the same position; exceptional notes can wrap below both.
// 42.0.9 (item 5): cross ({text, side}): the crosswind note for the shot to the target, under the strip (not with a target in
// water, which names no club).
export function compactTargetHtml(legs, {unit = 'm', clear = '', warning = '', paused = '', separateSpreadControl = false, compareTargetClubs = false, labelTarget = false, cross = null} = {}) {
  const cleanLegs = (legs || []).filter(Boolean).map(leg => warning ? {...leg, club:null, clubName:null, short:null, note:'', quip:null, pattern:null} :
    (paused || separateSpreadControl) && leg.pattern ? {...leg, pattern:null, quip:null} : leg.quip ? {...leg, quip:null} : leg);
  const strip = targetStripHtml(cleanLegs, {unit, clear, labelTarget, compareTargetClubs:compareTargetClubs && !warning && !paused});
  if (!strip) return '';
  const first = cleanLegs[0], short = shortfall(first);
  const finish = short == null ? '' : (first.clubName || first.club) + ' finishes ' + short + ' ' + unit +
    ' short.' + (cleanLegs[1] ? ' Approach from that finish.' : '');
  const notes = [warning, paused, finish].filter(Boolean).map(esc);
  return strip + (!warning && first?.club ? crossNoteHtml(cross, 'p') : '') + (notes.length ? '<p class="target-panel-note">' + notes.join(' · ') + '</p>' : '');
}

// Fit. The stylesheet's widths cover the usual contents. A strip whose own contents still run past its
// edge (three-digit distances with a note on both shots, a long club name) is stepped down until it fits,
// giving up the least useful thing first. The clear button never leaves the strip.
//   fit-1  smaller distance numerals and tighter icon spacing, with both leg symbols visible
//   fit-2  the approach keeps its club and shortfall; an optional swing note can give up its space
//   fit-3  tighter gaps and the short words ("Dr", "part", "carry?", "no pick")
//   fit-4  the approach shows its numbers bare (unit and "plays" are said once, by the first shot),
//          and a Banter quip gives way to the plain number
//   fit-5, fit-6  a long club name of the golfer's own is cut shorter, then shorter again
//   fit-7  the shots are clipped: a last resort, so that nothing can push the clear button out
const FIT_STEPS = ['fit-1', 'fit-2', 'fit-3', 'fit-4', 'fit-5', 'fit-6', 'fit-7'];
const fitted = new WeakMap();
let watcher = null;
function fit(strip) {
  strip.classList.remove(...FIT_STEPS);
  for (const step of FIT_STEPS) {
    if (strip.scrollWidth <= strip.clientWidth) break;
    strip.classList.add(step);
  }
  fitted.set(strip, strip.clientWidth);
}
export function fitTargetStrip(strip) {
  if (!strip?.classList?.contains('target-strip')) return;
  fit(strip);
  // The downloaded face can be wider than the fallback even when the strip itself has not resized.
  if (typeof document !== 'undefined' && document.fonts?.status === 'loading') {
    document.fonts.ready.then(() => { if (strip.isConnected) fit(strip); });
  }
  // The phone is turned, or the window resized: fit again at the new width.
  if (typeof ResizeObserver !== 'function') return;
  watcher ??= new ResizeObserver(entries => {
    for (const {target} of entries) {
      if (!target.isConnected) { watcher.unobserve(target); fitted.delete(target); }
      else if (fitted.get(target) !== target.clientWidth) fit(target);
    }
  });
  watcher.observe(strip);
}

// Release 3 (J13-1, J13-2): the golfer's own target in the strip slot, with two plain choices.
// title: "Your target: 221 m" or "250 is past your driver."; lines: the plain sentences under it;
// actions: [{act, label}], the first ink (the main choice here; the gold stays on Track), the second quiet.
// 42.0.9 (item 5): cross ({text, side}): the crosswind note under the club's line.
export function ownTargetHtml({title, lines = [], actions = [], cross = null} = {}) {
  return '<section class="own-target" aria-label="' + esc(title) + '"><div class="ot-words"><b>' + esc(title) + '</b>' +
    lines.filter(Boolean).map((l, i) => '<span>' + esc(l) + '</span>' + (i === 0 ? crossNoteHtml(cross) : '')).join('') + '</div><div class="ot-acts">' +
    actions.map((a, i) => '<button type="button" class="btn ' + (i ? 'btn-line' : 'btn-ink') + '" data-map="' + esc(a.act) + '">' + esc(a.label) + '</button>').join('') +
    '</div></section>';
}

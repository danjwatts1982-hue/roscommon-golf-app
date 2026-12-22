// The round in play, seen whole: the round sheet, the card on one page, and the finish check.
import {esc, icon, dayText, toPar, plural, ordinal, scoreName, signed, yardsIn} from './ui.js?v=ux-r451268r1';
import {roundFacts, statsFor, pointsFor} from './facts.js?v=ux-r451268r1';
import {holeCountText, holeStatus} from './rounds-book.js?v=ux-r451268r1';
import {scoringCard} from './tee-cards.js?v=ux-r451268r1';
import {roundCardHole, roundModeLabel, teeText, handicapText} from './round-card.js?v=ux-r451268r1';
import {carryGaps} from './bag.js?v=ux-r451268r1';
import {gapModeToggle, gapLadder} from './playing-gaps.js?v=ux-r451268r1';
import {scoreAfterPuttEdit} from './round.js?v=ux-r451268r1';
import {roundChecks} from './story-facts.js?v=ux-r451268r1';
import {puttCountHtml} from './green-editor.js?v=ux-r451268r1';
export {roundChecks};

const FRONT9 = [1, 2, 3, 4, 5, 6, 7, 8, 9], BACK9 = [10, 11, 12, 13, 14, 15, 16, 17, 18], HOLES18 = [...FRONT9, ...BACK9];
// Release 2: two switches that only change what a sheet shows, never the round, so they need no app handler and carry no
// data-act (the sheet's click handler ignores them): Front nine | Back nine in "Go to a hole", and "Change the score" in
// the Fix sheet. The Fix sheet remembers an open score row for the draft it was drawn from, so a redraw keeps it open.
const CARD_LAYOUT_KEY = 'roscommon.card-layout.v1';
function cardLayout() {
  try { return localStorage.getItem(CARD_LAYOUT_KEY) === 'grid' ? 'grid' : 'list'; } catch { return 'list'; }
}
const scoreRowOpen = new WeakSet();
let fixDraftShown = null;
if (typeof document !== 'undefined') document.addEventListener('click', event => {
  const layoutBtn = event.target.closest?.('[data-card-layout]');
  if (layoutBtn && !layoutBtn.closest('[data-act]')) {
    const mode = layoutBtn.dataset.cardLayout === 'grid' ? 'grid' : 'list';
    try { localStorage.setItem(CARD_LAYOUT_KEY, mode); } catch {}
    const sheet = layoutBtn.closest('.sheet-body') || document;
    for (const b of sheet.querySelectorAll('[data-card-layout]')) b.setAttribute('aria-pressed', String(b.dataset.cardLayout === mode));
    for (const p of sheet.querySelectorAll('[data-card-panel]')) p.hidden = p.dataset.cardPanel !== mode;
    return;
  }
  const nineButton = event.target.closest?.('[data-nine]');
  if (nineButton && !nineButton.closest('[data-act]')) {
    const sheet = nineButton.closest('.sheet-body') || document;
    for (const b of sheet.querySelectorAll('[data-nine]')) b.setAttribute('aria-pressed', String(b === nineButton));
    for (const p of sheet.querySelectorAll('[data-nine-panel]')) p.hidden = p.dataset.ninePanel !== nineButton.dataset.nine;
    return;
  }
  const scores = event.target.closest?.('[data-fix-scores]');
  if (scores) {
    const panel = scores.closest('.sheet-body')?.querySelector('.fx-scores');
    if (!panel) return;
    const opening = panel.hidden;
    panel.hidden = !opening;
    scores.setAttribute('aria-expanded', String(opening));
    if (fixDraftShown) { if (opening) scoreRowOpen.add(fixDraftShown); else scoreRowOpen.delete(fixDraftShown); }
    if (opening) panel.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
  }
});

function cardDescription(state) {
  const tee = teeText(state);
  return state.card ? tee + ' · ' + scoringCard(state.card).label : tee;
}
const meta = e => dayText(e.startedAt || Date.now()) + ' · ' + cardDescription(e.state) + ' · ' + kindWord(e);
const startChip = f => f.startHole !== 1 ? '<span class="chip">' + icon('play') + ' Started on the ' + ordinal(f.startHole) + '</span>' : '';
const listed = holes => holes.map(ordinal).join(', ');
const checkText = (c, unit = 'yd') => c?.kind === 'stretch' && Number.isFinite(c.yards)
  ? (c.club || 'Shot') + ' reads ' + yardsIn(c.yards, unit) + ' ' + unit
  : c?.text || '';

// 42.0.7 (item 15): roundChecks() is the ONE list of round checks (story-facts.js; re-exported here for the app and the
// Rounds list).
// The strokes a tracked hole's shots account for (shots and their penalties), or null when there is no record to go by
// (score only, or no shots). round.js scoreAfterPuttEdit() takes it so a putt correction fills a gap on the card first.
const loggedStrokes = (state, h) => state?.tracking !== false && Array.isArray(h?.shots) && h.shots.length
  ? h.shots.length + h.shots.reduce((t, s) => t + (Number(s.penalty) || 0), 0) : null;
// "2 shots + 2 putts" (with any penalties) for a tracked hole and a putt count, else ''.
function recordWords(h, putts) {
  if (!Array.isArray(h?.shots) || !h.shots.length || !Number.isInteger(putts)) return '';
  const pen = h.shots.reduce((t, s) => t + (Number(s.penalty) || 0), 0);
  return [plural(h.shots.length, 'shot'), pen ? plural(pen, 'penalty stroke') : '', plural(putts, 'putt')].filter(Boolean).join(' + ');
}
// What the saved hole's review sheet says about its check, in plain words; the score always "stays" until he changes it.
// The hole is named first, as on Round complete ("The 9th: we have 1 shot and no putts").
function reviewWords(c, h, unit) {
  if (!c) return '';
  const at = 'The ' + ordinal(c.hole) + ': ';
  if (c.kind === 'noputts') return at + 'we have ' + plural(c.shots, 'shot') + ' and no putt count. Add the putts you took; your ' + c.gross + ' stays.';
  if (c.kind === 'mismatch') return at + (c.gross > c.tracked ? (c.gross - c.tracked) + (c.gross - c.tracked === 1 ? ' stroke unaccounted for. ' : ' strokes unaccounted for. ') : '') + 'The card says ' + c.gross + ', the shots and putts add to ' + c.tracked + '. Club distances are excluded until these match. Your score stays unless you change it.';
  if (c.kind === 'noscore') return at + 'play recorded, no score. Tap the score you took.';
  return at + checkText(c, unit) + '. Check where it finished in Edit shots.';
}

function kindWord(entry) {
  const mode = roundModeLabel(entry.state);
  if (entry.source !== 'practice') return mode;
  return mode === 'Casual' ? 'Practice' : 'Practice · ' + mode;
}
// Release 2 (J10-4) "Go to a hole": the hole before and after, then the nine as big tiles with what each hole is.
// Every tile and both neighbours carry data-act="hole:N", so the app's one handler serves all of them; the app decides
// whether N is shown in look mode or played. Front nine | Back nine only changes what is shown (data-nine, no data-act).
// playing: the hole being played (default the round's hole); shown: the hole on screen (look mode); statuses: optional
// {N: 'saved'|'playing'|'started'|'blank'} to override; looking: true once other holes open in look mode (adds the line
// that says so); nine: 'front'|'back' to open on. A preview round (holes given) keeps the release 1 grid.
export function roundSheetHtml(entry, {clubTotal, unit = 'yd', holes = null, playing = null, statuses = null, nine = null, shown = null, looking = false}) {
  if (holes) return roundSheetLegacy(entry, {clubTotal, unit, holes});
  const f = roundFacts(entry, 'h18', clubTotal), order = f.order;
  const now = HOLES18.includes(playing) ? playing : entry.state.hole, here = HOLES18.includes(shown) ? shown : now;
  const status = n => statuses?.[n] || (f.holes[n].done ? 'saved' : n === now ? 'playing' : holeStatus(entry.state.holes[n]) === 'started' ? 'started' : 'blank');
  const at = order.indexOf(here), prev = at > 0 ? order[at - 1] : null, next = at >= 0 && at < order.length - 1 ? order[at + 1] : null;
  const neighbour = (n, dir) => n ? '<button type="button" class="btn gt-step gt-' + dir + '" data-act="hole:' + n + '" aria-label="' + (dir === 'prev' ? 'Previous' : 'Next') + ' hole, the ' + ordinal(n) + '">' + (dir === 'prev' ? icon('left') : '') +
    '<span><small>' + (dir === 'prev' ? 'Previous hole' : 'Next hole') + '</small><b>The ' + ordinal(n) + '</b></span>' + (dir === 'next' ? icon('right') : '') + '</button>' : '<span class="gt-step gt-none" aria-hidden="true"></span>';
  const open = nine === 'back' || nine === 'front' ? nine : nineOf(here);
  const tile = n => {
    const h = f.holes[n], s = status(n), playingHere = n === now;
    const words = playingHere ? (s === 'saved' ? 'Playing · saved' : 'Playing') : 'Par ' + h.par + (s === 'saved' ? ' · saved' : s === 'started' ? ' · no score' : '');
    const said = n + ' · ' + words + (n === here && !playingHere ? ' · on screen' : '');
    return '<button type="button" class="gt-tile' + (playingHere ? ' is-playing' : '') + (s === 'saved' ? ' is-saved' : '') + (n === here && !playingHere ? ' is-shown' : '') +
      '" data-act="hole:' + n + '" aria-label="' + esc(said) + '"' + (playingHere ? ' aria-current="true"' : '') + '><b>' + n + '</b><small>' + esc(words) + '</small>' +
      (s === 'saved' ? '<i class="gt-tick" aria-hidden="true">' + icon('check') + '</i>' : '') + '</button>';
  };
  const grid = (which, list) => '<div class="gt-grid" data-nine-panel="' + which + '"' + (which === open ? '' : ' hidden') + '>' + list.map(tile).join('') + '</div>';
  return '<div class="sheet-head"><div><h2 class="sheet-title">Go to a hole</h2></div><button type="button" class="btn btn-line sheet-close-words" data-act="close">' + icon('close') + 'Close</button></div>' +
    '<div class="gt-steps">' + neighbour(prev, 'prev') + neighbour(next, 'next') + '</div>' +
    '<div class="seg gt-nines" role="group" aria-label="Which nine">' +
    '<button type="button" data-nine="front" aria-pressed="' + (open === 'front') + '">Front nine</button><button type="button" data-nine="back" aria-pressed="' + (open === 'back') + '">Back nine</button></div>' +
    grid('front', FRONT9) + grid('back', BACK9) +
    (looking ? '<p class="gt-note">Looking at another hole does not move your round.</p>' : '');
}
function roundSheetLegacy(entry, {clubTotal, unit = 'yd', holes = null}) {
  const f = roundFacts(entry, 'h18', clubTotal), now = entry.state.hole, need = roundChecks(entry, {facts: f}), flagged = new Map(need.map(c => [c.hole, c]));
  const tile = n => {
    const h = f.holes[n], c = flagged.get(n), cls = c?.kind === 'noscore' ? 'noscore' : c ? 'look' : h.done ? 'done' : n === now ? 'now' : '';
    const mark = cls === 'done' ? icon('check') : cls === 'look' ? '<i class="look-dot" aria-hidden="true"></i>' : '';
    const body = cls === 'noscore' ? '<span>No score</span>' : n === now && !h.done ? '<span>Now</span>' : h.gross !== null ? '<b>' + h.gross + '</b>' : h.pickedUp ? '<b>PU</b>' : '<span>Par ' + h.par + '</span>';
    const said = ordinal(n) + ' hole, ' + (cls === 'noscore' ? 'no score yet' : h.gross !== null ? 'score ' + h.gross + (c ? ', ' + checkText(c, unit) : '') : h.pickedUp ? 'picked up' : n === now ? 'now' : 'par ' + h.par);
    return '<button type="button" class="rs-tile ' + cls + '" data-act="hole:' + n + '" aria-label="' + esc(said) + '"><small>' + n + mark + '</small>' + body + '</button>';
  };
  const looks = need.length ? '<div class="look-box"><p class="look-title"><i class="look-dot" aria-hidden="true"></i>' + 'Review ' + plural(need.length, 'hole') + '</p>' +
    need.slice(0, 3).map(c => '<div class="look-line"><b>' + ordinal(c.hole) + '</b><span>' + esc(checkText(c, unit)) + '</span><button type="button" class="btn btn-white" data-act="card:' + c.hole + '">' + c.action + '</button></div>').join('') +
    (need.length > 3 ? '<p class="small">and ' + (need.length - 3) + ' more on the card</p>' : '') + '</div>' : '';
  return '<div class="sheet-head"><div><h2 class="sheet-title">Go to a hole</h2><p class="muted small">' + (f.scored ? f.total + ' strokes · ' + (f.toPar === 0 ? 'level' : toPar(f.toPar)) + ' · ' : '') + holeCountText(f) + ' · ' + kindWord(entry) + '</p></div><button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' +
    // Settings, the way home and Finish live on the Card and the bar now; this sheet only moves between holes.
    startChip(f) + looks + '<div class="rs-grid18">' + (holes ?? f.order).map(tile).join('') + '</div>';
}

export function recapTitle(holes) {
  return holes.length === 18 ? '18-hole recap' : holes[0] === 10 ? 'Back-nine recap' : 'Front-nine recap';
}
export function recapHtml(entry, holes) {
  const records = holes.map(n => entry.state.holes[n]);
  const completed = records.filter(h => Number.isInteger(h.gross) || h.pickedUp).length;
  const total = field => records.every(h => Number.isInteger(h[field]) && (Number.isInteger(h.gross) || h.pickedUp))
    ? records.reduce((sum, h) => sum + h[field], 0) : '—';
  const rows = holes.map((n, i) => {
    const h = records[i], scored = Number.isInteger(h.gross);
    const gross = h.pickedUp ? 'Picked up' : scored ? marked(h.gross, roundCardHole(entry.state, n).par) : holeStatus(h) === 'started' ? 'No score' : 'Unplayed';
    const action = scored || h.pickedUp ? 'Edit' : 'Add score';
    return '<tr><th scope="row">' + n + '</th><td>' + gross + '</td><td>' + (h.putts ?? '—') + '</td><td><button type="button" class="btn btn-line" data-act="edit" data-hole="' + n +
      '" aria-label="' + (action === 'Edit' ? 'Edit score' : action) + ' for hole ' + n + '">' + action + '</button></td></tr>';
  }).join('');
  return '<div class="sheet-head"><div><h2 class="sheet-title" tabindex="-1">' + recapTitle(holes) + '</h2><p class="muted small">' + completed +
    ' of ' + holes.length + ' completed · Holes ' + holes[0] + '–' + holes.at(-1) + '</p></div><button type="button" class="sheet-x" data-act="close" aria-label="Back to play">' + icon('close') + '</button></div>' +
    '<table class="score-recap-card" aria-label="Hole scores"><thead><tr><th scope="col">Hole</th><th scope="col">Gross</th><th scope="col">Putts</th><th scope="col"><span class="sr-only">Action</span></th></tr></thead><tbody>' +
    rows + '</tbody><tfoot><tr><th scope="row">Total</th><td>' + total('gross') + '</td><td>' + total('putts') + '</td><td></td></tr></tfoot></table>' +
    '<button type="button" class="btn btn-main wide" data-act="close">Back to play</button>';
}

// The score a hole would get if nothing were changed: what is saved, else what the shots add to, else par.
export function draftFor(entry, n) {
  const h = entry.state.holes[n], tracked = h.shots.length + h.shots.reduce((t, s) => t + (Number(s.penalty) || 0), 0);
  const putts = h.putts ?? (entry.state.tracking !== false && h.shots.length ? 2 : null);
  return {hole: n, gross: h.gross ?? (h.shots.length && putts !== null ? tracked + putts : roundCardHole(entry.state, n).par ?? 4), putts, auto: h.gross == null && h.shots.length > 0};
}
const SHORT_NAMES = {'-2': 'Eagle', '-1': 'Birdie', '0': 'Par', '1': 'Bogey', '2': 'Dbl', '3': 'Triple', '4': '+4'};
// Golf marks, as on a paper card: a ring for a birdie (two for an eagle), a square for a bogey (two for worse).
export function marked(gross, par) {
  if (!Number.isInteger(par) || par <= 0) return esc(gross);
  const difference = gross - par;
  const kind = difference <= -2 ? 'eagle' : difference === -1 ? 'birdie' :
    difference === 0 ? 'par' : difference === 1 ? 'bogey' : 'double';
  return '<i class="gm gm-' + kind + '">' + gross + '</i><span class="sr-only">, ' + esc(scoreName(gross, par)) + '</span>';
}
function strokeMark(strokes) {
  if (!strokes) return '';
  const count = Math.abs(strokes);
  const marks = count <= 3 ? '<i></i>'.repeat(count) : '<i></i>×' + count;
  return '<span class="sdots' + (strokes < 0 ? ' given-back' : '') + '" aria-hidden="true">' + marks + '</span>';
}
const strokeLabel = strokes => plural(Math.abs(strokes), 'stroke') + (strokes < 0 ? ' given back' : ' received');
const pts = p => p === 1 ? '1 pt' : p + ' pts';
const nineOf = n => n >= 10 ? 'back' : 'front';
// One tile per hole, the same states as the round sheet: blue with a tick done, sand with a dot a look, dashed sand no score, outlined now.
function holeTile(f, flagged, n, now, sel) {
  const h = f.holes[n], c = flagged.get(n), cls = c?.kind === 'noscore' ? 'noscore' : c ? 'look' : h.done ? 'done' : n === now ? 'now' : '';
  const mark = cls === 'done' ? icon('check') : cls === 'look' ? '<i class="look-dot" aria-hidden="true"></i>' : '';
  const body = cls === 'noscore' ? '<span>No score</span>' : n === now && !h.done ? '<span>Now</span>' : h.gross !== null ? '<b>' + marked(h.gross, h.par) + '</b>' + (h.points !== null ? '<span class="tile-pts">' + pts(h.points) + '</span>' : '') : h.pickedUp ? '<b>PU</b>' + (h.points !== null ? '<span class="tile-pts">0 pts</span>' : '') : '<span>Par ' + h.par + '</span>';
  const said = ordinal(n) + ' hole, ' + (cls === 'noscore' ? 'no score yet' : h.gross !== null ? 'score ' + h.gross + (h.points !== null ? ', ' + pts(h.points) : '') + (c ? ', ' + c.text : '') : h.pickedUp ? 'picked up' : n === now ? 'now' : 'par ' + h.par) + (h.strokes ? ', ' + strokeLabel(h.strokes) : '');
  return '<button type="button" class="rs-tile ' + cls + (n === sel ? ' sel' : '') + '" data-act="pick:' + n + '" aria-pressed="' + (n === sel) + '" aria-label="' + esc(said) + '"><small><span class="tile-no">' + n + strokeMark(h.strokes) + '</span>' + mark + '</small>' + body + '</button>';
}
// The Card: one nine at a time, then the hole picked. Putts first if he likes; a tap on a score saves it, last and lowest.
const relName = d => ({'-3': 'albatross', '-2': 'eagle', '-1': 'birdie', '0': 'par', '1': 'bogey', '2': 'double bogey', '3': 'triple bogey'})[d] || (d > 0 ? '+' + d : String(d));
// Release 2: draft.view 'page' draws the card page and 'fix' the Fix sheet (above); any other view is the release 1 card.
// changed: the holes to mark "Changed" on the page; playing: the hole being played (default the round's hole).
export function cardHtml(entry, {draft, clubTotal, editing, unit = 'yd', look = false, savedFirst = false, canUndoScore = false, courseRecaps = false, changed = null, playing = null}) {
  if (draft.view === 'page') return cardPageHtml(entry, {nine:draft.nine, now:playing, changed:changed || new Set(), unit, clubTotal, picking:!!draft.showGrid, look, editing});
  if (draft.view === 'fix') return fixSheetHtml(entry, {draft, clubTotal, editing, unit, look, savedFirst, playing});
  const f = roundFacts(entry, 'h18', clubTotal), checks = roundChecks(entry, {facts: f}), flagged = new Map(checks.map(c => [c.hole, c])), sel = draft.hole, now = entry.state.hole;
  const nine = draft.nine || nineOf(sel), holes = nine === 'front' ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : [10, 11, 12, 13, 14, 15, 16, 17, 18], tot = nine === 'front' ? f.out : f.in;
  const h = entry.state.holes[sel], hole = roundCardHole(entry.state, sel), fh = f.holes[sel];
  const pickupBit = f.pickedUp ? ' · ' + plural(f.pickedUp, 'pickup') : '';
  const sum = (f.scored ? f.total + ' strokes · ' + f.scored + ' scored' + pickupBit + ' · ' + (f.toPar === 0 ? 'level' : toPar(f.toPar)) : f.pickedUp ? plural(f.pickedUp, 'pickup') : 'no scores yet') + (f.points !== null ? ' · ' + plural(f.points, 'point') : '');
  const state = fh.done ? (h.pickedUp ? 'Picked up' : 'Saved · ' + fh.gross + ' · ' + scoreName(fh.gross, hole.par)) : h.shots.length ? 'In play · ' + plural(h.shots.length, 'shot') : flagged.get(sel)?.kind === 'noscore' ? 'No score yet' : 'To play';
  const putts = [0, 1, 2, 3, 4].map(k => {
    const selected = draft.putts === k || (k === 4 && draft.putts > k);
    return '<button type="button" class="cd-pick" data-act="putts:' + k + '" aria-pressed="' + selected + '">' + (k === 4 ? '4+' : k) + '</button>';
  }).join('');
  const extraPutts = draft.putts >= 4 ? '<div class="stepper cd-long-putts"><small>Putts</small><div>' +
    '<button type="button" class="step" data-act="puttstep:-1" aria-label="One fewer putt"' + (draft.putts === 4 ? ' disabled' : '') + '>' + icon('minus') + '</button><output>' + draft.putts + '</output>' +
    '<button type="button" class="step" data-act="puttstep:1" aria-label="One more putt">' + icon('plus') + '</button></div></div>' : '';
  const ptsOf = g => !f.rated || f.hcp === null ? '' : '<em>' + pts(pointsFor(hole.par, fh.strokes, g)) + '</em>';
  // 45.12.53: a tapped score or Picked up waits for the gold Save under the row.
  const tapped = Number.isInteger(draft.stagedGross) ? draft.stagedGross : null, tappedPickup = draft.stagedPickup === true;
  const stagedGross = tapped ?? (draft.greenDraft?.grossExplicit ? draft.greenDraft.gross : null);
  // 42.0.7 (item 14): the same rule as the engine's save (round.setPutts): a putt correction fills a gap on the card first.
  const projectedGross = scoreAfterPuttEdit(h.gross, h.putts, draft.putts, loggedStrokes(entry.state, h));
  const selectedGross = stagedGross !== null && draft.other ? draft.gross ?? stagedGross : stagedGross ?? projectedGross;
  const pickedUp = tappedPickup || (h.pickedUp === true && stagedGross === null);
  const scores = [-1, 0, 1, 2, 3, 4].map(d => { const g = hole.par + d, off = draft.putts !== null && g < draft.putts + 1; return '<button type="button" class="cd-score-btn" data-rel="' + d + '" data-act="score:' + g + '" aria-pressed="' + (selectedGross === g && !pickedUp) + '"' + (off ? ' disabled' : '') + '><b>' + g + '</b><small>' + SHORT_NAMES[String(d)] + '</small>' + ptsOf(g) + '</button>'; }).join('') +
    '<button type="button" class="cd-score-btn cd-score-util" data-act="pickup" aria-pressed="' + pickedUp + '" aria-label="Picked up"><b>PU</b>' + (!f.rated || f.hcp === null ? '<small>Pick-up</small>' : '<em>0 pts</em>') + '</button>' +
    // A saved score outside the row shows on Other, so it is never lost from sight (2.29.4).
    (() => { const out = selectedGross !== null && !pickedUp && (selectedGross < hole.par - 1 || selectedGross > hole.par + 4); return '<button type="button" class="cd-score-btn cd-score-util other' + (out && stagedGross === null ? ' saved' : '') + '" data-act="other" aria-pressed="' + (!!draft.other || out) + '">' + (out ? '<b>' + selectedGross + '</b><small>Other</small>' + ptsOf(selectedGross) : '<small>Other</small>') + '</button>'; })();
  const minScore = (draft.putts ?? 0) + 1;
  const other = draft.other ? '<div class="cd-other"><label for="card-gross-score">Gross score</label><div class="stepper"><div><button type="button" class="step" data-act="step:-1" aria-label="Score down"' + (draft.gross === 1 ? ' disabled' : '') + '>' + icon('minus') + '</button>' +
    '<input id="card-gross-score" type="number" inputmode="numeric" min="' + minScore + '" max="99" step="1" required value="' + (draft.gross ?? '') + '" aria-describedby="card-score-hint">' +
    '<button type="button" class="step dark" data-act="step:1" aria-label="Score up"' + (draft.gross === 99 ? ' disabled' : '') + '>' + icon('plus') + '</button></div></div>' +
    '<small id="card-score-hint">Enter a whole score from ' + minScore + ' to 99.</small><div class="pair"><button type="button" class="btn btn-main" data-act="saveother"' + (draft.gross === null || draft.gross < minScore ? ' disabled' : '') + '>Save score</button></div></div>' : '';
  const canEditShots = f.tracking && !look && (editing || savedFirst);
  const shotsCount = h.shots.length;
  const reviewShots = shotsCount > 0 || !!h.deletedShot;
  const shotLabel = shotsCount ? 'Edit shots (' + shotsCount + ')' : h.deletedShot ? 'Review deleted shots' : 'Add first shot';
  const shotEntry = canEditShots ? `<button type="button" class="btn btn-main wide cd-shot-entry" data-act="${reviewShots ? 'shots:' : 'firstshot:'}${sel}">${shotLabel}</button>` : '';
  let scoreAction = '';
  if (fh.done && !look) {
    const undo = canUndoScore && !editing && now === sel && !draft.greenDraft;
    const act = undo ? 'undo-score' : 'clear';
    const label = undo ? (h.pickedUp ? 'Undo pick-up' : 'Undo score') : draft.confirmClear ? 'Confirm clear score and putts' : 'Clear score and putts';
    scoreAction = '<div class="line-links"><button type="button" class="link" data-act="' + act + '">' + label + '</button>' + (!undo ? (draft.confirmClear ? '<button type="button" class="link" data-act="cancel-clear">Cancel</button>' : '<small>Tracked shots stay on the hole.</small>') : '') + '</div>';
  }
  const editingPutts = fh.done && !look;
  const greenChanges = !!(draft.greenDraft?.ballChanged || draft.greenDraft?.pinChanged || draft.greenDraft?.paceChanged || draft.greenDraft?.firstPuttChanged);
  const changedPutts = editingPutts && (draft.putts !== h.putts || greenChanges || draft.greenDraft?.grossChanged);
  const puttScore = stagedGross ?? projectedGross;
  const fitsScore = puttScore === null || (puttScore <= 99 && (draft.putts === null || draft.putts < puttScore));
  let savePutts = '';
  if (editingPutts && tapped === null && !tappedPickup) {
    // 42.0.7 (item 14): a new putt count that leaves the score alone says so ("Save 2 putts · Keep 4"), with the sum when the
    // shots and putts now add up to it; one that moves the score shows the new score first ("Save 5 · Bogey").
    const keeps = puttScore !== null && puttScore === h.gross && Number.isInteger(draft.putts) && draft.putts !== h.putts && !greenChanges && stagedGross === null;
    const record = recordWords(h, draft.putts), adds = record && loggedStrokes(entry.state, h) + draft.putts === puttScore;
    const caption = puttScore === null ? 'Picked up' : keeps ? (adds ? record + ' = ' + puttScore + ' · ' : '') + 'Your ' + puttScore + ' stays' : 'Hole score ' + puttScore + ' · ' + scoreName(puttScore, hole.par);
    const hint = fitsScore ? caption : puttScore > 99 ? 'Hole scores go up to 99.' : 'Choose a score of ' + (draft.putts + 1) + ' or more below.';
    savePutts = '<div class="cd-save-putts"><small>' + esc(hint) + '</small><button type="button" class="btn btn-main" data-act="saveputts"' +
      (changedPutts && fitsScore ? '' : ' disabled') + '>' + (puttScore !== null && puttScore !== h.gross ? 'Save ' + puttScore + ' · ' + scoreName(puttScore, hole.par) : keeps ? 'Save ' + plural(draft.putts, 'putt') + ' · Keep ' + puttScore : greenChanges ? 'Save changes' : changedPutts && draft.putts === null ? 'Clear putt count' : 'Save putts') + '</button></div>';
  }
  const puttTitle = '<p class="field">' + (editingPutts ? 'Edit putts' : 'Putts (optional)') + '</p>';
  const greenLink = entry.state.mode !== 'distances' && (now === sel || savedFirst) && !look && !draft.greenDraft ?
    '<button type="button" class="cd-green-pill" data-act="green">' + icon('flag') + (fh.done ? 'Review green' : 'On the green') + '</button>' : '';
  const greenEntry = greenLink ? '<div class="line-links">' + puttTitle + greenLink + '</div>' : puttTitle;
  const showPuttMark = entry.source === 'course' && f.tracking && sel === now && !fh.done &&
    !editing && !look && !draft.greenDraft && draft.putts !== 0 && h.shots.length > 0 && !h.puttStart && !h.shots.at(-1).end;
  const puttMark = showPuttMark ? '<div class="line-links"><span>' + (draft.firstPuttMark ? 'First putt marked' : 'First putt unmarked') +
    '</span><button type="button" class="link" data-act="mark-first-putt">' + (draft.firstPuttMark ? 'Undo mark' : 'Mark first putt here') + '</button></div>' : '';
  const puttControls = greenEntry + '<div class="cd-putts" role="group" aria-label="Putts">' + putts + '</div>' + extraPutts + savePutts + puttMark;
  const tapFits = tapped === null || draft.putts === null || draft.putts < tapped;
  const saveScore = tapped !== null ? '<button type="button" class="btn btn-main wide" data-act="save-score:' + tapped + '"' + (tapFits ? '' : ' disabled') + '>Save ' + tapped + ' on Hole ' + sel + '</button>'
    : tappedPickup ? '<button type="button" class="btn btn-main wide" data-act="save-pickup">Save picked up on Hole ' + sel + '</button>' : '';
  const scoreControls = '<p class="field">' + (saveScore ? 'Score chosen' : showPuttMark && !draft.firstPuttMark ? 'Choose a score. Your first putt stays unmarked.' : 'Choose a score, then Save') + '</p><div class="cd-scores" role="group" aria-label="Choose a score">' + scores + '</div>' + other + saveScore;
  const scoreOnly = entry.state.tracking === false && !look && !draft.greenDraft;
  const optionalPutts = draft.showPutts || h.putts != null || draft.putts != null ? puttControls :
    '<div class="line-links"><button type="button" class="link" data-act="add-putts">Add putts</button>' + greenLink + '</div>';
  const nextHoleNum = sel < 18 ? sel + 1 : null;
  const savedBanner = fh.done && !look && !editing && !draft.greenDraft
    ? '<div class="cd-saved-bar"><span>' + icon('check') + '<b>' + esc(h.pickedUp ? 'Saved · Picked up' : 'Saved · ' + fh.gross + ' (' + scoreName(fh.gross, hole.par) + ')') + '</b></span>' +
      (nextHoleNum ? '<button type="button" class="cd-next-btn" data-act="next-hole:' + nextHoleNum + '">Hole ' + nextHoleNum + ' ›</button>' : '') + '</div>'
    : '';
  const mapReview = !look && !editing && f.tracking && now !== sel ? '<p class="note-chip">Reviewing Hole ' + sel + ' · your round stays on Hole ' + now + '.</p><button class="btn btn-line wide" type="button" data-act="review-map:' + sel + '">Review hole and shots</button>' : '';
  const entryControls = mapReview + (scoreOnly ? savedBanner + scoreControls + optionalPutts + scoreAction : savedBanner + scoreAction + shotEntry + puttControls + scoreControls);
  if (draft.view === 'recap') {
    return '<div class="sheet-head"><div><h2 class="sheet-title">Hole ' + sel + ' score</h2><p class="muted small">Par ' + hole.par +
      '</p></div><button type="button" class="btn btn-line" data-act="close">Back to recap</button></div>' +
      puttTitle + '<div class="cd-putts" role="group" aria-label="Putts">' + putts + '</div>' + extraPutts + savePutts + scoreControls +
      (fh.done ? '<div class="line-links"><button type="button" class="link" data-act="clear">' + (draft.confirmClear ? 'Confirm clear score and putts' : 'Clear score and putts') + '</button></div>' : '');
  }
  if (draft.greenDraft) {
    return '<div class="sheet-head"><div><h2 class="sheet-title">Hole ' + sel + ' scorecard</h2><p class="muted small">Par ' + hole.par + '</p></div>' +
      '<button type="button" class="btn btn-line" data-act="close">Back to green</button></div>' + entryControls;
  }
  if (savedFirst && editing) {
    // 42.0.7 (item 15): the saved hole's review, opened by Fix on Round complete. It reads the same checks as that page and
    // opens on the control the check needs (data-review-focus: the putt count for "no putts" and "card says 4", the score
    // row for "no score", Edit shots for a long shot). Once this hole is checked, the next check is the one gold button
    // (data-act="nextcheck:N", which opens it directly); after the last, "Back to your round". Blank clubs never hold it up.
    const issue = flagged.get(sel), others = checks.filter(c => c.hole !== sel), at = f.order.indexOf(sel);
    const next = others.find(c => f.order.indexOf(c.hole) > at) || others[0] || null;
    const control = issue?.control || (scoreOnly ? 'score' : 'putts');
    const focus = '<div class="cd-putts" role="group" aria-label="Putts on the ' + ordinal(sel) + '" data-review-focus tabindex="-1">';
    const reviewPutts = greenEntry + (control === 'putts' ? focus : '<div class="cd-putts" role="group" aria-label="Putts">') + putts + '</div>' + extraPutts + savePutts;
    const reviewScores = control === 'score' ? scoreControls.replace('<div class="cd-scores" role="group"', '<div class="cd-scores" role="group" data-review-focus tabindex="-1"') : scoreControls;
    const reviewShots = control === 'shots' ? shotEntry.replace('<button type="button"', '<button type="button" data-review-focus') : shotEntry;
    const controls = scoreOnly ? reviewScores + (draft.showPutts || h.putts != null || draft.putts != null ? reviewPutts : optionalPutts) + scoreAction
      : control === 'shots' ? reviewShots + reviewPutts + reviewScores + scoreAction
        : control === 'score' ? reviewScores + reviewShots + reviewPutts + scoreAction
          : reviewPutts + reviewShots + reviewScores + scoreAction;
    const done = h.pickedUp ? 'picked up' : Number.isInteger(h.gross) ? h.gross + (Number.isInteger(h.putts) ? ', ' + plural(h.putts, 'putt') : '') : 'no score';
    const clubless = entry.source === 'course' && !scoreOnly ? Object.values(entry.state.holes || {}).reduce((t, x) => t + (x?.shots || []).filter(s => !s.club).length, 0) : 0;
    const status = issue
      ? '<p class="note-chip">' + esc(reviewWords(issue, h, unit)) + '</p>'
      : '<p class="note-chip" role="status">' + icon('check') + '<span>' + esc('The ' + ordinal(sel) + ' is checked · ' + done) + '</span></p>' +
        (next ? '<button type="button" class="btn btn-main wide" data-act="nextcheck:' + next.hole + '">Next check · the ' + ordinal(next.hole) + '</button>'
          : '<p class="muted small">' + (checks.length ? '' : 'Every hole is checked.' + (clubless ? ' Clubs can wait: add them from your round when you like.' : '')) + '</p>' +
            '<button type="button" class="btn btn-main wide" data-act="close">Back to your round</button>');
    const where = issue ? ' · ' + (checks.indexOf(issue) + 1) + ' of ' + checks.length + ' to check' : '';
    return '<div class="sheet-head"><div><h2 class="sheet-title">Review Hole ' + sel + '</h2><p class="muted small">Saved round · ' +
      esc(dayText(entry.finishedAt) + where) + '</p></div><button type="button" class="btn btn-line" data-act="close">Done</button></div>' +
      status + controls;
  }
  const head = '<div class="sheet-head cd-head"><div><h2 class="sheet-title">Card</h2>' + (look ? '' : '<div class="seg seg-mini" role="group" aria-label="Card view"><button type="button" data-act="view:holes" aria-pressed="' + (draft.view !== 'full') + '">Holes</button><button type="button" data-act="view:full" aria-pressed="' + (draft.view === 'full') + '">Full card</button></div>') +
    '</div><button type="button" class="sheet-x" data-act="close" aria-label="Close card">' + icon('close') + '</button></div><p class="muted small cd-sub">' + (look ? 'Preview · ' + cardDescription(entry.state) : esc(dayText(entry.startedAt || Date.now())) + ' · ' + cardDescription(entry.state) + ' · ' + kindWord(entry) + (f.scored ? '' : ' · ' + sum)) + '</p>' +
    // How the round stands: the one figure the old Stats button was opened for.
    (!look && f.scored ? '<p class="cd-sofar"><b>' + f.total + ' after ' + plural(f.scored, 'hole') + ' · ' + (f.toPar === 0 ? 'level' : toPar(f.toPar)) + '</b>' + (f.points !== null ? '<span>' + plural(f.points, 'point') + '</span>' : '') + '</p>' : '');
  // What the Round button held: holes that need a look, round settings and Finish.
  const lastHole = f.order.at(-1), ready = f.order.every(x => f.holes[x].done) || (now === lastHole && f.holes[lastHole].done);
  const needList = draft.view === 'full' ? checks : checks.filter(c => c.hole !== sel);
  const needs = needList.length ? '<div class="look-box"><p class="look-title"><i class="look-dot" aria-hidden="true"></i>' + 'Review ' + plural(needList.length, 'hole') + '</p>' +
    needList.slice(0, 3).map(c => '<div class="look-line"><b>' + ordinal(c.hole) + '</b><span>' + esc(checkText(c, unit)) + '</span><button type="button" class="btn btn-white" data-act="pick:' + c.hole + '">' + c.action + '</button></div>').join('') +
    (needList.length > 3 ? '<p class="small">and ' + (needList.length - 3) + ' more below</p>' : '') + '</div>' : '';
  const foot = look || editing ? '' : needs + '<div class="cd-foot"><button type="button" class="btn btn-line" data-act="settings">Round settings</button>' +
    '<button type="button" class="btn ' + (ready ? 'btn-main' : 'btn-line') + ' cd-finish" data-act="finish">' + (ready ? 'Finish round' : 'End round') + '</button></div>';
  if (draft.view === 'full' && !look) return head + fullCard(f, entry) + foot;
  if (now === sel && !look && !editing && !draft.showGrid) {
    const holeDist = unit === 'm' ? hole.metres : hole.yards;
    const holeMeta = 'Par ' + hole.par + (hole.index ? ' · SI ' + hole.index : '') + (holeDist ? ' · ' + holeDist + ' ' + (unit === 'm' ? 'm' : 'yd') : '');
    return head + '<div class="trial-score"><div class="cd-hole-head"><div class="cd-hole-title"><h3 tabindex="-1">The ' + ordinal(sel) + '</h3><span class="cd-hole-meta">' + esc(holeMeta) + '</span></div>' +
      '<button type="button" class="cd-all-holes" data-act="grid">All holes' + icon('down') + '</button></div>' + entryControls + '</div>' + foot;
  }
  const grid = '<div class="cd-nine"><b>' + (nine === 'front' ? 'Front nine' : 'Back nine') + '</b><button type="button" class="link" data-act="nine:' + (nine === 'front' ? 'back' : 'front') + '">' + (nine === 'front' ? 'Back nine ›' : '‹ Front nine') + '</button></div>' +
    '<div class="rs-grid18 cd-grid">' + holes.map(x => holeTile(f, flagged, x, now, sel)).join('') + '<div class="rs-tile total"><small>' + (nine === 'front' ? 'Out' : 'In') + '</small><b>' + (tot.scored ? tot.gross : '–') + '</b><span>' + tot.scored + ' of 9</span></div></div>';
  const detail = '<div class="cd-hole-head"><p tabindex="-1"><b>The ' + ordinal(sel) + '</b> · Par ' + hole.par + ' · SI ' + hole.index + (f.rated && f.hcp !== null ? ' · ' + (fh.strokes ? strokeMark(fh.strokes) + strokeLabel(fh.strokes) : 'no shot') : ' · ' + (unit === 'm' ? hole.metres : hole.yards) + ' ' + (unit === 'm' ? 'm' : 'yd')) + '</p><span class="pill' + (fh.done ? ' pill-done' : '') + '">' + (fh.done ? icon('check') : '') + esc(state) + '</span></div>' +
    // Previewing the course: the card is look-only, so a tap can never start a round.
    (look ? '<p class="note-chip">Looking round the course. Scores go in once you start a round.</p>' : entryControls);
  const editNote = editing ? '<p class="note-chip">A saved round. Changes are kept.</p>' : '';
  return head + editNote + (look || draft.showGrid ? grid + detail : detail + grid) + foot;
}

// PGA Tour Broadcast Scorecard helpers shared by live Card and Saved Round Full card.
function scoreKindOf(gross, par) {
  if (gross == null || par == null) return '';
  const d = gross - par;
  return d <= -2 ? 'eagle' : d === -1 ? 'birdie' : d === 0 ? 'par' : d === 1 ? 'bogey' : 'double';
}
function hcpDotsInline(strokes) {
  if (!strokes) return '';
  const n = Math.abs(strokes), given = strokes < 0 ? ' is-given' : '';
  return '<span class="sc-hcp-dots' + given + '" aria-hidden="true">' +
    '<i class="sc-hcp-dot"></i>'.repeat(Math.min(n, 2)) +
    (n > 2 ? '<small>×' + n + '</small>' : '') + '</span>';
}
function cardLayoutToggleHtml(mode) {
  return '<div class="sc-view-toggle" role="group" aria-label="Scorecard layout">' +
    '<button type="button" data-card-layout="list" aria-pressed="' + (mode === 'list') + '">List</button>' +
    '<button type="button" data-card-layout="grid" aria-pressed="' + (mode === 'grid') + '">Tour grid</button></div>';
}
function scoreLegendHtml(hasStrokes, hcpValue = null, rated = false) {
  const items = [['eagle', 'Eagle'], ['birdie', 'Birdie'], ['bogey', 'Bogey'], ['double', 'Double+']]
    .map(([k, lbl]) => '<span><i class="gm gm-' + k + ' gm-key" aria-hidden="true"></i>' + lbl + '</span>');
  if (rated && hasStrokes) {
    items.push('<span><i class="sc-hcp-dot sc-hcp-dot-key" aria-hidden="true"></i>HCP' + (hcpValue != null ? ' ' + esc(handicapText(hcpValue)) : '') + '</span>');
  }
  return '<p class="sc-legend" aria-label="Scorecard key">' + items.join('') + '</p>';
}
function scoringDistHtml(f) {
  const counts = {eagle: 0, birdie: 0, par: 0, bogey: 0, double: 0};
  let total = 0;
  for (const n of HOLES18) {
    const h = f.holes[n];
    if (h?.gross == null) continue;
    const k = scoreKindOf(h.gross, h.par);
    if (k) { counts[k]++; total++; }
  }
  if (total < 3) return '';
  const defs = [
    ['eagle', 'Eagle', 'Eagles'],
    ['birdie', 'Birdie', 'Birdies'],
    ['par', 'Par', 'Pars'],
    ['bogey', 'Bogey', 'Bogeys'],
    ['double', 'Double+', 'Doubles+']
  ].filter(([k]) => counts[k] > 0);
  const segs = defs.map(([k]) => '<i class="sc-dist-seg is-' + k + '" style="flex:' + counts[k] + '"></i>').join('');
  const labels = defs.map(([k, oneL, manyL]) => '<span><i class="sc-dist-dot is-' + k + '"></i>' + counts[k] + ' ' + (counts[k] === 1 ? oneL : manyL) + '</span>').join('');
  return '<div class="sc-dist"><div class="sc-dist-bar" aria-hidden="true">' + segs + '</div><div class="sc-dist-labels">' + labels + '</div></div>';
}
// One round, independent of the current nine, visible hole or list/grid selection.
// A pick-up is a completed Stableford hole, but leaves no whole-round stroke total.
function liveScorecardSummary(f) {
  const completed = f.scored + f.pickedUp;
  const title = completed ? 'Score thru ' + plural(completed, 'hole') : 'Scorecard';
  const handicap = !f.rated ? 'Unrated card' : f.hcp === null ? 'No handicap' : 'Playing HCP ' + handicapText(f.hcp);
  const gross = f.pickedUp ? null : f.total;
  const relative = f.pickedUp ? null : f.toPar;
  const parLabel = relative === null ? 'To par' : relative < 0 ? 'Under par' : relative > 0 ? 'Over par' : 'Even par';
  const parValue = relative === null ? null : relative === 0 ? 'E' : toPar(relative);
  const tone = relative < 0 ? 'under' : relative > 0 ? 'over' : '';
  const metric = (value, label, colour = '') =>
    '<div class="datum ' + (value === null ? 'na' : colour) + '"><strong>' + esc(value ?? '—') + '</strong><span>' + label + '</span></div>';
  const centre = f.pickedUp ? metric(f.pickedUp, f.pickedUp === 1 ? 'Pick-up' : 'Pick-ups') : metric(parValue, parLabel, tone);
  const spoken = [
    gross === null ? (completed ? 'Gross unavailable' : 'No scores yet') : 'Gross ' + gross,
    f.pickedUp ? plural(f.pickedUp, 'pick-up') : relative === null ? '' : relative === 0 ? 'Even par' : Math.abs(relative) + ' ' + parLabel.toLowerCase(),
    f.points === null ? 'Nett points unavailable' : plural(f.points, 'nett Stableford point')
  ].filter(Boolean).join('. ');
  const flag = '<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 20 22"><path d="M4 20V3M4 3c5-4 7 3 14 0v9c-7 3-9-4-14 0"/></svg>';
  return '<header class="cs"><div class="stat-heading"><h2 class="sheet-title stat-title">' + title + '</h2>' +
    '<span class="stat-type">' + flag + esc(roundModeLabel(f.state)) + '</span></div>' +
    '<div class="stat-meta">' + esc(cardDescription(f.state) + ' · ' + handicap) + '</div>' +
    '<span class="sr-only">' + esc(spoken) + '</span><div class="totals" aria-hidden="true">' +
    metric(gross, 'Gross') + centre + metric(f.points, 'Nett pts', 'nett') + '</div></header>';
}
function broadcastHeroHtml(f, {showDist = false, showNet = false, allowHcp = false, playing = null} = {}) {
  const played = f.scored + f.pickedUp;
  const grossVal = f.scored && !f.pickedUp ? f.total : f.scored ? f.total : '–';
  const grossSub = !played ? 'No scores yet'
    : f.pickedUp ? f.scored + ' scored · ' + plural(f.pickedUp, 'pick-up')
    : f.complete ? 'Gross · 18 holes'
    : 'Gross · ' + plural(f.scored, 'hole');
  let parPill = '';
  if (!played) {
    parPill = '<span class="sc-par-pill is-neutral">' + (Number.isInteger(playing) ? 'On the ' + ordinal(playing) : 'Ready to tee off') + '</span>';
  } else if (f.pickedUp) {
    parPill = '<span class="sc-par-pill is-neutral">' + plural(f.pickedUp, 'pick-up') + '</span>';
  } else if (f.toPar < 0) {
    parPill = '<span class="sc-par-pill is-under">' + esc(toPar(f.toPar)) + ' to par</span>';
  } else if (f.toPar === 0) {
    parPill = '<span class="sc-par-pill is-even">Even par</span>';
  } else {
    parPill = '<span class="sc-par-pill is-over">' + esc(toPar(f.toPar)) + ' to par</span>';
  }
  let right = '';
  if (f.rated && f.hcp !== null && f.points !== null) {
    const subBits = [];
    if (showNet && f.net !== null) subBits.push(f.net + ' net');
    if (f.putts != null && f.puttHoles > 0) subBits.push(plural(f.putts, 'putt'));
    else if (!showNet) subBits.push('Playing ' + handicapText(f.hcp));
    right = '<div class="sc-hero-right"><b class="sc-hero-pts">' + f.points + '<small>pts</small></b><span>' + esc(subBits.join(' · ')) + '</span></div>';
  } else if (allowHcp && f.rated && f.hcp === null) {
    right = '<button type="button" class="sc-hero-hcp" data-act="hcp"><b>Add handicap</b><span>For points ›</span></button>';
  } else if (f.putts != null && f.puttHoles > 0) {
    right = '<div class="sc-hero-right"><b class="sc-hero-pts">' + f.putts + '</b><span>' + (f.puttHoles < 18 ? (f.putts === 1 ? 'putt' : 'putts') + ' · ' + plural(f.puttHoles, 'hole') : 'putts') + '</span></div>';
  } else {
    const count = f.complete ? 18 : played;
    right = '<div class="sc-hero-right"><b class="sc-hero-pts">' + count + '</b><span>' + (count === 1 ? 'hole played' : 'holes played') + '</span></div>';
  }
  return '<section class="sc-hero" aria-label="Round scoreboard"><div class="sc-hero-row">' +
    '<div class="sc-hero-left"><b class="sc-hero-gross">' + grossVal + '</b><span>' + esc(grossSub) + '</span></div>' +
    '<div class="sc-hero-mid">' + parPill + '</div>' +
    right + '</div>' + (showDist ? scoringDistHtml(f) : '') + '</section>';
}
function momentumSparkHtml(f, holes, title = 'Round momentum') {
  let run = 0;
  const pts = [];
  for (let i = 0; i < holes.length; i++) {
    const n = holes[i], h = f.holes[n];
    if (h?.gross == null) continue;
    run += (h.gross - h.par);
    pts.push({i, n, run, kind: scoreKindOf(h.gross, h.par)});
  }
  if (pts.length < 2) return '';
  const W = 320, H = 76, padL = 22, padR = 26, padT = 14, padB = 16;
  const span = Math.max(1, holes.length - 1);
  const vals = [0, ...pts.map(p => p.run)];
  const minV = Math.min(...vals, -1), maxV = Math.max(...vals, 1);
  const range = Math.max(2, maxV - minV);
  // Golf convention: going under par (-1, -2, -3) dips cleanly below the dashed E line; over par rises above.
  const xOf = idx => padL + (idx / span) * (W - padL - padR);
  const yOf = v => padT + ((maxV - v) / range) * (H - padT - padB);
  const yZero = yOf(0);
  const coords = pts.map(p => ({...p, x: xOf(p.i), y: yOf(p.run)}));
  const poly = coords.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
  const area = coords[0].x.toFixed(1) + ',' + yZero.toFixed(1) + ' ' + poly + ' ' + coords.at(-1).x.toFixed(1) + ',' + yZero.toFixed(1);
  const dotColor = k => k === 'eagle' ? 'var(--sc-eagle)' : k === 'birdie' ? 'var(--sc-birdie)' : k === 'bogey' ? 'var(--sc-bogey)' : k === 'double' ? 'var(--sc-double)' : 'var(--ink2)';
  const dots = coords.map(p => '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (p.kind === 'eagle' || p.kind === 'birdie' ? '4' : '2.8') + '" fill="' + dotColor(p.kind) + '" stroke="var(--paper)" stroke-width="1.2"/>').join('');
  const last = coords.at(-1);
  const lastText = last.run === 0 ? 'E' : toPar(last.run);
  const lastColor = last.run < 0 ? 'var(--sc-birdie)' : last.run > 0 ? 'var(--sc-bogey)' : 'var(--ink)';
  const best = coords.reduce((a, b) => b.run < a.run ? b : a, coords[0]);
  const bestLabel = best.run < 0 && best !== last
    ? '<text x="' + best.x.toFixed(1) + '" y="' + Math.min(H - 3, best.y + 13).toFixed(1) + '" text-anchor="middle" class="sc-spark-val" fill="' + (best.kind === 'eagle' ? 'var(--sc-eagle)' : 'var(--sc-birdie)') + '">' + esc(toPar(best.run)) + '</text>'
    : '';
  return '<div class="sc-spark-card"><div class="sc-spark-head"><span>' + esc(title) + '</span><small>TO PAR</small></div>' +
    '<svg class="sc-spark-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(title + ', currently ' + (last.run === 0 ? 'level par' : toPar(last.run))) + '">' +
    '<defs><linearGradient id="scSparkGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--gold)" stop-opacity="0.28"/><stop offset="100%" stop-color="var(--gold)" stop-opacity="0.02"/></linearGradient></defs>' +
    '<line x1="' + padL + '" y1="' + yZero.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yZero.toFixed(1) + '" stroke="var(--edge)" stroke-dasharray="3 3" stroke-width="1"/>' +
    '<text x="8" y="' + (yZero + 4).toFixed(1) + '" class="sc-spark-e">E</text>' +
    '<polygon points="' + area + '" fill="url(#scSparkGrad)"/>' +
    '<polyline points="' + poly + '" fill="none" stroke="var(--gold)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    dots + bestLabel +
    '<text x="' + (W - 4) + '" y="' + Math.max(12, Math.min(H - 4, last.y + 4)).toFixed(1) + '" text-anchor="end" class="sc-spark-end" fill="' + lastColor + '">' + esc(lastText) + '</text>' +
    '</svg></div>';
}
function tourGridHtml(f, holes, totalLabel, nineTotals, {rated = false, showPutts = false, playing = null, editing = false, interactive = false} = {}) {
  const parSum = holes.reduce((s, n) => s + f.holes[n].par, 0);
  const headCells = holes.map(n => {
    const st = rated ? f.holes[n].strokes : 0;
    const isNow = interactive && n === playing && !f.holes[n].done && !editing;
    const inner = '<span>' + n + '</span>' + (st ? '<i class="sc-tg-dot' + (st < 0 ? ' is-given' : '') + '" aria-hidden="true"></i>' : '');
    return '<th scope="col" class="' + (isNow ? 'is-now' : '') + '">' + (interactive ? '<button type="button" class="sc-tg-btn" data-act="pick:' + n + '" aria-label="Hole ' + n + '">' + inner + '</button>' : inner) + '</th>';
  }).join('');
  const parCells = holes.map(n => '<td>' + f.holes[n].par + '</td>').join('');
  const scoreCells = holes.map(n => {
    const h = f.holes[n], isNow = interactive && n === playing && !h.done && !editing;
    const val = isNow ? '<b class="sc-tg-now">•</b>' : h.gross !== null ? marked(h.gross, h.par) : h.pickedUp ? '<span class="cp-pu">PU</span>' : '<span class="sc-tg-blank">–</span>';
    return '<td class="' + (isNow ? 'is-now' : '') + '">' + (interactive ? '<button type="button" class="sc-tg-btn" data-act="pick:' + n + '" aria-label="Hole ' + n + (h.gross !== null ? ', ' + h.gross : '') + '">' + val + '</button>' : val) + '</td>';
  }).join('');
  const ptsRow = rated
    ? '<tr class="sc-tg-pts"><th scope="row">PTS</th>' + holes.map(n => {
        const p = f.holes[n].points;
        return '<td class="' + (p != null && p >= 3 ? 'is-hi' : '') + '">' + (p ?? '–') + '</td>';
      }).join('') + '<td class="sc-tg-tot is-gold">' + (nineTotals.points ?? '–') + '</td></tr>'
    : '';
  const puttRow = showPutts
    ? '<tr class="sc-tg-putts"><th scope="row">PUTT</th>' + holes.map(n => '<td>' + (f.holes[n].putts ?? '–') + '</td>').join('') + '<td class="sc-tg-tot">' + (nineTotals.putts ?? '–') + '</td></tr>'
    : '';
  return '<div class="sc-tg-card"><table class="sc-tg-table" aria-label="' + (totalLabel === 'OUT' ? 'Front nine' : 'Back nine') + ' tour grid">' +
    '<thead><tr class="sc-tg-head"><th scope="col">HOLE</th>' + headCells + '<th scope="col" class="sc-tg-tot">' + totalLabel + '</th></tr></thead>' +
    '<tbody><tr class="sc-tg-par"><th scope="row">PAR</th>' + parCells + '<td class="sc-tg-tot">' + parSum + '</td></tr>' +
    '<tr class="sc-tg-score"><th scope="row">SCORE</th>' + scoreCells + '<td class="sc-tg-tot">' + (nineTotals.scored ? nineTotals.gross : '–') + '</td></tr>' +
    ptsRow + puttRow + '</tbody></table></div>';
}

// Release 2 item 9 (J3-6, J9-4, J5-4, J12-3) + 45.12.47 PGA Tour Heritage Scorecard & Tour Grid toggle.
export function cardPageHtml(entry, {nine = null, now = null, changed = new Set(), unit = 'yd', clubTotal, picking = false, look = false, editing = false, saved = null} = {}) {
  const f = roundFacts(entry, 'h18', clubTotal), state = entry.state;
  const playing = HOLES18.includes(now) ? now : state.hole;
  if (saved) {
    editing = true;
    if (!nine) nine = nineOf(f.order[0] || 1);
  }
  const which = nine === 'back' || nine === 'front' ? nine : nineOf(playing);
  const holes = which === 'front' ? FRONT9 : BACK9;
  const nineTotals = which === 'front' ? f.out : f.in;
  const nineLabel = which === 'front' ? 'OUT' : 'IN';
  const rated = f.rated && f.hcp !== null;
  const showPutts = f.tracking || f.puttHoles > 0;
  const layout = cardLayout();
  const marks = changed instanceof Set ? changed : new Set(changed || []);
  const anyChanged = holes.some(n => marks.has(n)), chipColumn = anyChanged && !rated && !showPutts;
  // Gold HCP dot now sits cleanly beside the hole number ("1 •"), freeing a column so Putts shows alongside SI & Points!
  const cols = ['Hole', 'Par', ...(rated ? ['SI'] : []), 'Score', ...(showPutts ? ['Putts'] : []), ...(rated ? ['Pts'] : []), ...(chipColumn ? [''] : [])];
  const colClass = rated && showPutts ? 'cp-cols-hcp-putts'
    : rated ? 'cp-cols-hcp-compact'
    : showPutts ? 'cp-cols-putts' + (chipColumn ? ' cp-with-chip' : '')
    : 'cp-cols-plain' + (chipColumn ? ' cp-with-chip' : '');
  const row = n => {
    const h = f.holes[n], isNow = n === playing && !h.done && !editing, isChanged = marks.has(n);
    const kind = h.gross !== null ? scoreKindOf(h.gross, h.par) : '';
    const score = isNow ? '<b class="cp-now">Now</b>' : h.gross !== null ? marked(h.gross, h.par) : h.pickedUp ? '<span class="cp-pu">PU</span>' : saved ? '–' : '';
    const ptsHi = rated && h.points !== null && (kind === 'eagle' || kind === 'birdie' || h.points >= 4) ? ' is-hi' : '';
    const cells = [
      '<b class="cp-hole"><span>' + n + '</span>' + (rated ? hcpDotsInline(h.strokes) : '') + '</b>',
      '<span class="cp-par">' + h.par + '</span>',
      ...(rated ? ['<span class="cp-si">' + h.index + '</span>'] : []),
      '<span class="cp-score">' + score + '</span>',
      ...(showPutts ? ['<span class="cp-putt">' + (h.putts ?? '–') + '</span>'] : []),
      ...(rated ? ['<b class="cp-pts' + ptsHi + '">' + (h.points ?? '') + '</b>'] : []),
      ...(chipColumn ? [isChanged ? '<span class="chip chip-blue cp-changed">Changed</span>' : '<span></span>'] : [])
    ].join('');
    const note = isChanged && !chipColumn ? '<span class="cp-row-note"><span class="chip chip-blue cp-changed">Changed</span></span>' : '';
    const said = n + ' · Par ' + h.par + (rated ? ' · Index ' + h.index + (h.strokes ? ' · ' + plural(Math.abs(h.strokes), 'handicap stroke') + (h.strokes < 0 ? ' given' : '') : '') : '') +
      (isNow ? ' · now' : h.gross !== null ? ' · ' + h.gross + ' ' + scoreName(h.gross, h.par) : h.pickedUp ? ' · picked up' : ' · no score') +
      (showPutts && h.putts !== null ? ' · ' + plural(h.putts, 'putt') : '') + (rated && h.points !== null ? ' · ' + plural(h.points, 'point') : '') + (isChanged ? ' · changed' : '');
    const accent = kind === 'eagle' ? ' is-eagle' : kind === 'birdie' ? ' is-birdie' : '';
    const editable = !look && !editing && (isNow || (f.counting && h.done));
    const cls = 'cp-row ' + colClass + accent + (editable ? ' cp-editable' : '') + (isNow ? ' is-now' : '') + (isChanged ? ' is-changed' : '') + (picking ? ' is-picking' : '');
    if (saved) {
      const current = (saved.editingHole ?? saved.savedHole) === n;
      return '<button type="button" class="' + cls + (current ? ' is-selected' : '') +
        '" data-act="pick:' + n + '" aria-label="Edit Hole ' + esc(said) + '">' + cells +
        '<span class="saved-edit">Edit</span></button>' + savedScoreNotice(f, n, saved.savedHole);
    }
    return look ? '<div class="' + cls + '" role="row" aria-label="' + esc(said) + '">' + cells + note + '</div>' :
      '<button type="button" class="' + cls + '" data-act="pick:' + n + '" aria-label="' + esc(said + (picking || editable ? ' · fix the ' + ordinal(n) : '')) + '">' + cells + note + '</button>';
  };
  const parSum = holes.reduce((s, n) => s + f.holes[n].par, 0);
  const nineToPar = nineTotals.scored && !nineTotals.pickedUp
    ? ' <small class="sc-sum-rel ' + (nineTotals.toPar < 0 ? 'is-under' : nineTotals.toPar > 0 ? 'is-over' : '') + '">(' + (nineTotals.toPar === 0 ? 'E' : toPar(nineTotals.toPar)) + ')</small>'
    : '';
  const summaryRow = '<div class="cp-row cp-sum-row ' + colClass + '" role="row">' +
    '<b class="cp-hole">' + nineLabel + '</b>' +
    '<span>' + parSum + '</span>' +
    (rated ? '<span class="cp-si">—</span>' : '') +
    '<b class="cp-sum-score">' + (nineTotals.scored ? nineTotals.gross : '–') + nineToPar + '</b>' +
    (showPutts ? '<span>' + (nineTotals.putts ?? '–') + '</span>' : '') +
    (rated ? '<b class="cp-pts is-hi">' + (nineTotals.points ?? '–') + '</b>' : '') +
    (chipColumn ? '<span></span>' : '') + '</div>';
  const legend = scoreLegendHtml(holes.some(n => f.holes[n].strokes), f.hcp, rated);
  const seg = '<div class="cp-controls-row"><div class="seg cp-nines" role="group" aria-label="Which nine"><button type="button" data-act="nine:front" aria-pressed="' + (which === 'front') + '">Front 9</button>' +
    '<button type="button" data-act="nine:back" aria-pressed="' + (which === 'back') + '">Back 9</button></div>' +
    '<div class="sc-view-toggle sc-view-compact" role="group" aria-label="Scorecard layout">' +
    '<button type="button" data-card-layout="list" aria-pressed="' + (layout === 'list') + '">List</button>' +
    '<button type="button" data-card-layout="grid" aria-pressed="' + (layout === 'grid') + '">Grid</button></div></div>';
  const competition = f.counting && !look;
  const listTable = '<div data-card-panel="list"' + (layout === 'list' ? '' : ' hidden') + '><div class="cp-table" role="table" aria-label="' + (which === 'front' ? 'Front nine' : 'Back nine') + '"><div class="cp-row cp-colhead ' + colClass + '" role="row">' +
    cols.map(c => '<span role="columnheader">' + c + '</span>').join('') + '</div>' + holes.map(row).join('') + summaryRow + '</div></div>';
  const gridTable = '<div data-card-panel="grid"' + (layout === 'grid' ? '' : ' hidden') + '>' +
    tourGridHtml(f, holes, nineLabel, nineTotals, {rated, showPutts, playing, editing, interactive: !look}) +
    (saved ? holes.map(n => savedScoreNotice(f, n, saved.savedHole)).join('') +
      momentumSparkHtml(f, f.order?.length ? f.order : HOLES18, 'Round momentum') : momentumSparkHtml(f, holes, (which === 'front' ? 'Front 9' : 'Back 9') + ' momentum')) + '</div>';
  if (saved) {
    const title = '<div class="sheet-head saved-head"><button type="button" class="btn btn-line" data-act="close">' +
      icon('left') + 'Saved round</button><h2 class="sheet-title">Scorecard</h2></div>';
    const meta = [dayText(entry.finishedAt), teeText(state), rated ? 'Playing ' + handicapText(f.hcp) : null].filter(Boolean).join(' · ');
    const hcp = f.rated && f.hcp === null ? '<button type="button" data-act="hcp" class="btn btn-line wide">Add handicap for points' + icon('chevron') + '</button>' : '';
    return title + '<div class="saved-scroll"' + (saved.editingHole ? ' inert' : '') + '>' +
      competitionTotals(f, true) + seg + listTable + gridTable + legend + hcp + scoringDistHtml(f) +
      '<p class="cp-record">' + esc(meta) + '</p></div>' + scoreEditor(entry, f, saved, clubTotal);
  }
  const head = look || editing
    ? '<div class="sheet-head cp-head"><div><h2 class="sheet-title">' + (look ? 'Card · preview' : 'Scorecard') + '</h2><p>' +
      esc(roundModeLabel(state) + ' · ' + cardDescription(state) + (rated ? ' · Playing ' + handicapText(f.hcp) : '')) +
      '</p></div><button type="button" class="btn btn-line sheet-close-words" data-act="close">Close</button></div>' + broadcastHeroHtml(f, {playing})
    : liveScorecardSummary(f);
  const pickNote = picking && !look ? '<p class="cp-pick-note" role="status">Which hole? Tap its row.</p>' : '';
  const exit = '<button type="button" class="btn btn-line" data-act="round-actions">Save or exit</button>';
  const ready = !look && !editing && f.allAccounted;
  const foot = look ? '' : '<div class="cp-foot' + (competition ? ' cp-comp-foot' : '') + '">' +
    (competition ? '<p class="cp-record">Personal copy only. <br>No score sent to the club.</p>' : '') +
    '<button type="button" class="btn btn-line" data-act="grid">' + icon('edit') + 'Fix a hole</button>' +
    (ready ? exit : '') + '</div>';
  const dock = look || editing ? '' : ready
    ? '<div class="cp-play-dock cp-ready">' +
      '<button type="button" class="btn btn-line" data-act="close">Back to Hole ' + playing + '</button>' +
      '<button type="button" class="btn btn-main" data-act="finish">Review &amp; finish</button></div>'
    : '<div class="cp-play-dock">' + exit +
      '<button type="button" class="btn btn-main" data-act="close">Resume Hole ' + playing + '</button></div>';
  return head + seg + pickNote + listTable + gridTable + (competition || ready ? foot + legend : legend + foot) + dock;
}

// The summary and the saved scorecard share the same scope, even for partial cards and pick-ups.
export function competitionTotals(f, compact = false) {
  const withPoints = f.points !== null && f.rated;
  const usePoints = f.pickedUp && withPoints;
  const value = usePoints ? f.points : f.total ?? '–';
  const scope = f.complete ? '18 holes' : f.scored === 9 && f.out.scored === 9 ? 'Front 9'
    : f.scored === 9 && f.in.scored === 9 ? 'Back 9' : plural(f.scored, 'hole') + ' scored';
  const what = usePoints ? 'Points' : f.complete ? 'Gross' : f.scored ? 'Strokes' : 'No gross';
  const line = [];
  if (f.complete) line.push('Out ' + f.out.gross, 'In ' + f.in.gross);
  if (!f.pickedUp && f.toPar != null) line.push(f.toPar === 0 ? 'Level par' : toPar(f.toPar) + ' to par');
  if (f.pickedUp) line.push(plural(f.pickedUp, 'pick-up'));
  if (withPoints && !usePoints) line.push(plural(f.points, 'point'));
  if (usePoints && f.scored) line.push(plural(f.total, 'stroke'));
  if (f.complete && f.net != null) line.push(f.net + ' net');
  const details = f.complete && withPoints
    ? esc(line.slice(0, 3).join(' · ')) + '<br>' + esc(line.slice(3).join(' · '))
    : esc(line.join(' · '));
  return '<div class="comp-total' + (compact ? ' compact' : '') + '"><strong>' + esc(value) +
    '</strong><div><b>' + esc(what + ' · ' + scope) + '</b>' + (line.length ? '<span>' +
    details + '</span>' : '') + '</div></div>';
}

function savedScoreNotice(f, n, savedHole) {
  const h = f.holes[n], confirmed = savedHole === n;
  const mismatch = f.tracking && h.mismatch && !h.pickedUp && h.gross !== null;
  if (!confirmed && !mismatch) return '';
  const label = 'Hole ' + n + (confirmed ? ' saved' : '') + ' · ' + h.gross;
  const shots = f.state.holes[n]?.shots?.length || 0;
  const source = shots + h.putts === h.tracked ? plural(shots, 'shot') + ' and ' + plural(h.putts, 'putt') : 'Shots, penalties and putts';
  const detail = mismatch ? '<p>' + esc(source) + ' add to ' + h.tracked + '.<br>Your score stays at ' + h.gross + '.</p>' +
    '<button type="button" class="btn btn-line" data-act="quick-review:' + n + '">Review shots' + icon('chevron') + '</button>' : '';
  return '<div class="saved-note" data-notice="' + n + '"><b tabindex="-1" role="status">' +
    (confirmed ? icon('check') : '') + esc(label) + '</b>' + detail + '</div>';
}

function scoreEditor(entry, f, {editingHole, draftGross, saveError}, clubTotal) {
  const rated = f.rated && f.hcp !== null;
  let trayHtml = '';
  if (HOLES18.includes(editingHole)) {
    const holeMeta = roundCardHole(entry.state, editingHole);
    const par = holeMeta?.par ?? f.holes[editingHole]?.par ?? null;
    const g = Number.isInteger(draftGross) ? draftGross : (f.holes[editingHole]?.gross ?? par ?? 4);
    // Compute non-mutating preview totals using roundFacts on a shallow hole copy
    const previewEntry = {
      ...entry,
      state: {
        ...entry.state,
        holes: {
          ...entry.state.holes,
          [editingHole]: {
            ...entry.state.holes[editingHole],
            gross: g,
            pickedUp: false
          }
        }
      }
    };
    const pf = roundFacts(previewEntry, 'h18', clubTotal);
    const previewParts = [];
    if (pf.complete) previewParts.push(pf.total + ' gross');
    else if (pf.scored) previewParts.push(pf.total + ' on ' + plural(pf.scored, 'hole'));
    if (pf.net != null && !pf.pickedUp) previewParts.push(pf.net + ' net');
    if (rated && pf.points != null) previewParts.push(pf.points + ' pts');
    const previewLine = previewParts.join(' · ');
    trayHtml = '<div class="quick-editor" role="region" aria-label="Edit Hole ' + editingHole + '">' +
      '<div class="quick-ed-head" tabindex="-1"><b>Edit Hole ' + editingHole + '</b>' + (par ? '<span>Par ' + par + '</span>' : '') + '</div>' +
      '<div class="quick-ed-step-row">' +
        '<span class="quick-ed-lbl">Gross score</span>' +
        '<div class="quick-ed-stepper">' +
          '<button type="button" class="quick-step" data-act="quick-step:-1" aria-label="Decrease gross score"' + (g <= 1 ? ' disabled' : '') + '>−</button>' +
          '<b class="quick-ed-val" aria-live="polite">' + g + '</b>' +
          '<button type="button" class="quick-step" data-act="quick-step:1" aria-label="Increase gross score"' + (g >= 20 ? ' disabled' : '') + '>+</button>' +
        '</div>' +
      '</div>' +
      (previewLine ? '<p class="quick-ed-preview"><span>New total</span><b>' + esc(previewLine) + '</b></p>' : '') +
      (saveError ? '<p class="quick-ed-error" tabindex="-1" role="alert">' + esc(saveError) + '</p>' : '') +
      '<div class="pair quick-ed-actions">' +
        '<button type="button" class="btn btn-line" data-act="quick-cancel">Cancel</button>' +
        '<button type="button" class="btn btn-main" data-act="quick-save">Save ' + g + ' on Hole ' + editingHole + '</button>' +
      '</div>' +
    '</div>';
  }

  return trayHtml;
}

// Release 2 items 9 and 12 (J12-1): the card's Fix sheet for one hole. The same data-acts as the release 1 card, so
// the app's handlers save it exactly as before: putts:k, puttstep:±1, saveputts, score:g, pickup, other, step:±1,
// saveother, clear, shots:N / firstshot:N, close. Putts first; the score row is behind "Change the score" (shown
// first in a score-only round); the one gold button names the hole it changes.
function fixSheetHtml(entry, {draft, clubTotal, editing, unit = 'yd', look = false, savedFirst = false, playing = null}) {
  const f = roundFacts(entry, 'h18', clubTotal), sel = draft.hole, now = HOLES18.includes(playing) ? playing : entry.state.hole;
  const h = entry.state.holes[sel], hole = roundCardHole(entry.state, sel), fh = f.holes[sel], par = hole.par;
  const done = fh.done, scoreOnly = entry.state.tracking === false;
  if (draft.confirmDiscard) {
    return '<div class="fx-discard" role="alert"><h2 class="sheet-title">Discard changes to Hole ' + sel + '?</h2>' +
      '<p class="sheet-text">Your changes have not been saved.</p><div class="stack">' +
      '<button type="button" class="btn btn-main wide" data-act="keep-editing">Keep editing</button>' +
      '<button type="button" class="btn btn-line wide" data-act="discard-edit">Discard changes</button></div></div>';
  }
  // 45.12.53: casual score-only rounds choose then Save, as competition already did.
  const effortless = scoreOnly && !done && !look && !editing && sel === now;
  const staged = !effortless && Number.isInteger(draft.stagedGross) ? draft.stagedGross : null, stagedPickup = !effortless && draft.stagedPickup === true;
  fixDraftShown = draft;
  const savedPutts = Number.isInteger(h.putts) ? h.putts : null;
  // 42.0.7 (item 14): the engine's own rule (round.setPutts): a corrected putt count fills a gap on the card first.
  const projected = done ? scoreAfterPuttEdit(h.gross, h.putts, draft.putts, loggedStrokes(entry.state, h)) : null;
  const recovering = !!draft.addApproach;
  const strokesTracked = h.shots.length + h.shots.reduce((t, s) => t + (Number(s.penalty) || 0), 0) + (recovering ? 1 : 0);
  const tracked = !done && !scoreOnly && h.shots.length && draft.putts !== null ? strokesTracked + draft.putts : null;
  const gross = stagedPickup ? null : staged ?? (done ? (h.pickedUp && draft.putts === savedPutts ? null : projected) : tracked);
  const rated = f.rated && f.hcp !== null;
  const ptsOf = g => rated && Number.isInteger(g) ? pointsFor(par, fh.strokes, g) : null;
  const earlier = done && !editing && !look && now !== sel;
  const ord = ordinal(sel), title = earlier ? 'Edit Hole ' + sel : (done ? 'Fix the ' : 'Score for the ') + ord;
  const meta = 'Par ' + par + (hole.index ? ' · Index ' + hole.index : '') + (rated && fh.strokes ? ' · ' + plural(Math.abs(fh.strokes), 'shot') + (fh.strokes < 0 ? ' given' : '') : '');
  const banner = earlier ? '<p class="fx-banner fx-earlier">Playing Hole ' + now + ' · Editing Hole ' + sel + '</p>' : editing ? '<p class="fx-banner">' + icon('lock') + '<span>A saved round, ' + esc(dayText(entry.finishedAt || entry.startedAt)) + '.<br>This changes the ' + ord + ' only.</span></p>' :
    sel !== now ? '<p class="fx-banner">' + icon('flag') + '<span>You are on the ' + ordinal(now) + '.<br>This changes the ' + ord + ' only.</span></p>' : '';
  const pickedNow = stagedPickup || (h.pickedUp === true && staged === null);
  const showLengths = !look && !pickedNow && !draft.effortlessPickup;
  const foldPutts = done && scoreOnly;
  const pickup = '<button type="button" class="btn btn-line fx-pickup" data-act="' + (effortless ? 'effortless-pickup' : 'pickup') + '" aria-pressed="' + (effortless ? !!draft.effortlessPickup : pickedNow) + '">Picked up</button>';
  const source = draft.puttDistancesFt === undefined ? h : draft;
  const putts = puttCountHtml({putts:draft.putts, firstPuttFt:source.firstPuttFt, puttDistancesFt:source.puttDistancesFt},
    {unit, optional:scoreOnly, card:true, showLengths}) + (foldPutts ? '' : '<div class="pc-pickup">' + pickup + '</div>');
  // the score: what saving would leave on this hole
  const lineFor = g => g === null ? '' : '<b class="fx-num">' + g + '</b><span class="fx-words"><b>' + esc(scoreName(g, par)) + '</b>' +
    (ptsOf(g) !== null ? '<span>' + (fh.strokes ? 'net ' + relName(g - fh.strokes - par) + ' · ' : '') + plural(ptsOf(g), 'point') + '</span>' : '') + '</span>';
  let detail = '';
  // A new putt count that keeps the saved score says so, with the sum when the shots and putts now add up to it.
  const keeps = staged === null && done && !pickedNow && Number.isInteger(draft.putts) && draft.putts !== savedPutts && gross === h.gross;
  const record = keeps ? recordWords(h, draft.putts) : '', adds = record && loggedStrokes(entry.state, h) + draft.putts === gross;
  if (keeps) detail = (adds ? record + ' = ' + gross + '. ' : '') + 'Your ' + gross + ' stays.';
  else if (done && !pickedNow && Number.isInteger(h.gross) && (staged !== null ? staged !== h.gross : draft.putts !== savedPutts)) detail = 'Was ' + h.gross + ', ' + scoreName(h.gross, par).toLowerCase();
  else if (!done && staged === null && tracked !== null) detail = plural(strokesTracked, 'shot') + ' + ' + plural(draft.putts, 'putt');
  const fits = gross === null || (gross <= 99 && (draft.putts === null || draft.putts < gross));
  const scoreLine = '<div class="fx-score"><div><p class="fx-label">' + (earlier && savedPutts !== draft.putts ? 'Updated score' : 'Score for the ' + ord) + '</p>' +
    (pickedNow && gross === null ? '<p class="fx-line"><b class="fx-num">PU</b><span class="fx-words"><b>Picked up</b>' + (rated ? '<span>0 points</span>' : '') + '</span></p>' :
      gross !== null ? '<p class="fx-line">' + lineFor(gross) + '</p>' : '<p class="fx-line fx-none">' + (done ? '' : h.shots.length ? 'Choose the putts' : 'No shots tracked · tap a score below') + '</p>') +
    (detail ? '<p class="fx-was">' + esc(detail) + '</p>' : '') + (!fits ? '<p class="fx-was fx-warn">Choose a score of ' + ((draft.putts ?? 0) + 1) + ' or more below.</p>' : '') + '</div></div>';
  // the score row: release 1's buttons, behind a switch
  const stagedOther = draft.other;
  const selectedGross = effortless ? draft.effortlessGross ?? null : stagedPickup ? null : staged ?? (done && !pickedNow ? projected : null);
  const scoreButtons = [-1, 0, 1, 2, 3, 4].map(d => {
    const g = par + d, off = draft.putts !== null && g < draft.putts + 1, pts = ptsOf(g);
    return '<button type="button" class="cd-score-btn" data-rel="' + d + '" data-act="' + (effortless ? 'effortless-score:' : 'score:') + g + '" aria-label="' + g + ' ' + SHORT_NAMES[String(d)] + (pts !== null ? ' ' + (pts === 1 ? '1 pt' : pts + ' pts') : '') + '" aria-pressed="' + (selectedGross === g) + '"' + (off ? ' disabled' : '') + '><b>' + g + '</b><small>' + SHORT_NAMES[String(d)] + '</small>' + (pts !== null ? '<em>' + (pts === 1 ? '1 pt' : pts + ' pts') + '</em>' : '') + '</button>';
  }).join('') + '<button type="button" class="cd-score-btn cd-score-util other" data-act="other" aria-pressed="' + !!stagedOther + '"><small>Other</small></button>';
  const minScore = (draft.putts ?? 0) + 1;
  const other = stagedOther ? '<div class="cd-other"><label for="card-gross-score">Gross score</label><div class="stepper"><div><button type="button" class="step" data-act="step:-1" aria-label="Score down"' + (draft.gross === 1 ? ' disabled' : '') + '>' + icon('minus') + '</button>' +
    '<input id="card-gross-score" type="number" inputmode="numeric" min="' + minScore + '" max="99" step="1" required value="' + (draft.gross ?? '') + '" aria-describedby="card-score-hint">' +
    '<button type="button" class="step dark" data-act="step:1" aria-label="Score up"' + (draft.gross === 99 ? ' disabled' : '') + '>' + icon('plus') + '</button></div></div>' +
    '<small id="card-score-hint">Enter a whole score from ' + minScore + ' to 99.</small><div class="pair"><button type="button" class="btn btn-ink" data-act="saveother"' + (draft.gross === null || draft.gross < minScore ? ' disabled' : '') + '>' + (effortless ? 'Use this score' : 'Save score') + '</button></div></div>' : '';
  const open = scoreOnly || stagedOther || !fits || draft.checkTotal || scoreRowOpen.has(draft) || (!done && !scoreOnly && !h.shots.length);
  const keepOriginal = done && !pickedNow && staged === null && Number.isInteger(h.gross) && h.gross !== gross && h.gross > draft.putts
    ? '<button type="button" class="link pc-keep" data-act="score:' + h.gross + '">Keep score of ' + h.gross + '</button>' : '';
  const toggle = scoreOnly ? '' : '<button type="button" class="link fx-toggle" data-fix-scores aria-expanded="' + open + '" aria-controls="fxScores">Change the score</button>';
  const scores = '<div class="fx-scores" id="fxScores"' + (open ? '' : ' hidden') + '><p class="fx-label">' + (effortless ? 'Choose your total score, including penalties' : 'Choose a score for the ' + ord) + '</p><div class="cd-scores" role="group" aria-label="Scores for the ' + ord + '">' + scoreButtons + '</div>' + other + '</div>';
  if (effortless) {
    const chosen = draft.effortlessGross;
    const valid = draft.effortlessPickup || (Number.isInteger(chosen) && chosen > (draft.putts ?? 0));
    const start = Number(entry.state.startHole) || 1;
    const next = ((sel % 18) + 1) === start ? null : (sel % 18) + 1;
    const label = valid ? 'Save ' + (draft.effortlessPickup ? 'picked up' : chosen) + ' on Hole ' + sel : 'Choose your score';
    // Pick up uses its existing save transaction; ordinary scores are deliberate.
    const heading = '<div class="sheet-head fx-head"><div><h2 class="sheet-title" tabindex="-1">Hole ' + sel + ' · Enter score</h2><p>' + esc(meta) + '</p></div><button type="button" class="btn btn-line sheet-close-words" data-act="close">' + icon('close') + 'Close</button></div>';
    return heading + banner + scores + putts + (chosen != null && !valid ? '<p class="fx-was fx-warn" role="status">Putts must be fewer than the total score.</p>' : '') + '<div class="fx-dock"><button type="button" class="btn btn-main wide fx-save" data-act="effortless-save"' + (valid ? '' : ' disabled') + '>' + esc(label) + '</button></div>';
  }
  // the one gold button
  const puttsChanged = done && (draft.putts !== savedPutts || !!draft.lengthsEdited), onlyLengths = puttsChanged && draft.putts === savedPutts;
  let save = '';
  if (staged !== null || stagedPickup) {
    const same = done && draft.putts === savedPutts && !draft.lengthsEdited && (stagedPickup ? h.pickedUp === true : staged === h.gross);
    save = '<button type="button" class="btn btn-main wide fx-save" data-act="' + (stagedPickup ? 'save-pickup' : 'save-score:' + staged) + '"' + (fits && !same ? '' : ' disabled') + '>' +
      esc('Save ' + (stagedPickup ? 'picked up' : staged + ' · ' + scoreName(staged, par)) + (earlier ? ' on Hole ' + sel : ' on the ' + ord)) + '</button>';
  } else if (done) {
    const label = onlyLengths ? 'Save putt lengths on the ' + ord : keeps ? 'Save ' + plural(draft.putts, 'putt') + ' · Keep ' + gross + ' on the ' + ord : gross !== null ? 'Save ' + gross + ' · ' + scoreName(gross, par) + ' on the ' + ord : pickedNow ? 'Save putts on the ' + ord : 'Save on the ' + ord;
    save = '<button type="button" class="btn btn-main wide fx-save" data-act="saveputts"' + (puttsChanged && fits ? '' : ' disabled') + '>' + esc(earlier ? label.replace('on the ' + ord, 'on Hole ' + sel) : label) + '</button>';
  } else if (!scoreOnly && h.shots.length) {
    save = gross !== null && fits ? '<button type="button" class="btn btn-main wide fx-save" data-act="save-score:' + gross + '">' + esc('Save ' + gross + ' · ' + scoreName(gross, par) + ' on the ' + ord) + '</button>'
      : '<button type="button" class="btn btn-main wide fx-save" disabled>Save the ' + ord + '</button>';
  }
  if (stagedOther) save = '';   // its own Save sits beside the number
  const canEditShots = f.tracking && !look && (editing || savedFirst);
  const shotsCount = h.shots.length, reviewShots = shotsCount > 0 || !!h.deletedShot;
  const links = [!look && !editing && f.tracking && sel !== now ? '<button type="button" class="btn btn-line wide" data-act="review-map:' + sel + '">Review hole and shots</button>' : '', canEditShots ? '<button type="button" class="link" data-act="' + (reviewShots ? 'shots:' : 'firstshot:') + sel + '">' + (shotsCount ? 'Edit shots (' + shotsCount + ')' : h.deletedShot ? 'Review deleted shots' : 'Add first shot') + '</button>' : '',
    done && !look ? '<button type="button" class="link" data-act="clear">' + (draft.confirmClear ? 'Confirm clear score and putts' : 'Clear score and putts') + '</button>' + (draft.confirmClear ? '<button type="button" class="link" data-act="cancel-clear">Cancel</button>' : shotsCount ? '<small>Tracked shots stay on the hole.</small>' : '') : ''].filter(Boolean).join('');
  const head = '<div class="sheet-head fx-head"><div><h2 class="sheet-title" tabindex="-1">' + title + '</h2><p>' + esc(meta) + '</p></div>' +
    '<button type="button" class="btn btn-line sheet-close-words" data-act="close">' + icon('close') + 'Close</button></div>';
  if (look) return head + '<p class="note-chip">Looking round the course. Scores go in once you start a round.</p>';
  const secondary = links ? '<div class="fx-links">' + links + '</div>' : '';
  const optional = foldPutts ? '<div class="fx-pair"><button type="button" class="btn btn-line fx-expand-putts" data-act="toggle-putts" aria-expanded="' + !!draft.showPutts + '">' +
    (draft.putts == null ? 'Putts (optional)' : plural(draft.putts, 'putt')) + (draft.showPutts ? ' −' : ' +') + '</button>' + pickup + '</div>' + (draft.showPutts ? putts : '') : putts;
  const needsCheck = !!draft.approachDistance && !recovering && !stagedOther && !stagedPickup && staged === null;
  if (needsCheck) {
    const check = '<div class="fx-missing"><div role="status"><b>Missing a shot?</b><p>Last ball ' + esc(draft.approachDistance) + ' from centre.</p></div>' +
      '<div class="fx-pair"><button type="button" class="btn btn-main" data-act="add-approach">Add missed shot</button><button type="button" class="btn btn-line" data-act="check-total">Check total</button></div></div>';
    return head + banner + putts + (draft.checkTotal ? '<div class="fx-missing" role="status">Choose the total you took, including putts and penalties.</div>' + scores + '<button type="button" class="link" data-act="remove-approach">Back to shot check</button>' : '<div class="fx-dock">' + check + '</div>');
  }
  const added = recovering ? '<div class="fx-added"><span role="status">Includes 1 missed shot</span><button type="button" class="link" data-act="remove-approach">Undo</button></div>' : '';
  const actions = secondary + (save ? '<div class="fx-dock">' + save + '</div>' : '');
  return head + banner + (scoreOnly ? scores + (done ? scoreLine + keepOriginal : '') + optional : putts + scoreLine + keepOriginal + added + toggle + scores) + actions;
}

// The full card: all 18 on one screen, PGA Tour Heritage list + Tour Grid toggle.
function fullCard(f, entry) {
  const rated = f.rated && f.hcp !== null;
  const showPutts = f.tracking || f.puttHoles > 0;
  const layout = cardLayout();
  const cols = ['Hole', 'Par', ...(rated ? ['SI'] : []), 'Score', ...(showPutts ? ['Putts'] : []), ...(rated ? ['Pts'] : [])];
  const colClass = rated && showPutts ? 'cp-cols-hcp-putts'
    : rated ? 'cp-cols-hcp-compact'
    : showPutts ? 'cp-cols-putts' : 'cp-cols-plain';
  const heritageNine = (holes, t, label) => {
    const parSum = holes.reduce((s, n) => s + f.holes[n].par, 0);
    const partialPutts = t.putts != null && t.puttHoles > 0 && t.puttHoles < holes.length;
    const puttTotal = t.putts == null ? '–' : partialPutts ? t.putts + '<small class="fc-putt-of">' + t.puttHoles + '/9</small>' : t.putts;
    const nineToPar = t.scored && !t.pickedUp
      ? ' <small class="sc-sum-rel ' + (t.toPar < 0 ? 'is-under' : t.toPar > 0 ? 'is-over' : '') + '">(' + (t.toPar === 0 ? 'E' : toPar(t.toPar)) + ')</small>'
      : '';
    const rows = holes.map(n => {
      const h = f.holes[n], kind = h.gross !== null ? scoreKindOf(h.gross, h.par) : '';
      const score = h.gross !== null ? marked(h.gross, h.par) : h.pickedUp ? '<span class="cp-pu">PU</span>' : '–';
      const ptsHi = rated && h.points !== null && (kind === 'eagle' || kind === 'birdie' || h.points >= 4) ? ' is-hi' : '';
      const accent = kind === 'eagle' ? ' is-eagle' : kind === 'birdie' ? ' is-birdie' : '';
      return '<div class="cp-row ' + colClass + accent + '" role="row">' +
        '<b class="cp-hole"><span>' + n + '</span>' + (rated ? hcpDotsInline(h.strokes) : '') + '</b>' +
        '<span class="cp-par">' + h.par + '</span>' +
        (rated ? '<span class="cp-si">' + h.index + '</span>' : '') +
        '<span class="cp-score">' + score + '</span>' +
        (showPutts ? '<span class="cp-putt">' + (h.putts ?? '–') + '</span>' : '') +
        (rated ? '<b class="cp-pts' + ptsHi + '">' + (h.points ?? '') + '</b>' : '') + '</div>';
    }).join('');
    const sumRow = '<div class="cp-row cp-sum-row ' + colClass + '" role="row">' +
      '<b class="cp-hole">' + label.toUpperCase() + '</b>' +
      '<span>' + parSum + '</span>' +
      (rated ? '<span class="cp-si">—</span>' : '') +
      '<b class="cp-sum-score">' + (t.scored ? t.gross : '–') + nineToPar + '</b>' +
      (showPutts ? '<span>' + puttTotal + '</span>' : '') +
      (rated ? '<b class="cp-pts is-hi">' + (t.points ?? '–') + '</b>' : '') + '</div>';
    const puttNote = partialPutts ? '<p class="fc-putt-note small">' + (label === 'Out' ? 'Front nine' : 'Back nine') + ' putts: ' + t.putts + ' from ' + plural(t.puttHoles, 'hole') + '</p>' : '';
    return '<p class="fc-nine-title">' + (label === 'Out' ? 'Front nine' : 'Back nine') + '</p>' +
      '<div class="cp-table fc-heritage-table" role="table" aria-label="' + (label === 'Out' ? 'Front nine' : 'Back nine') + '">' +
      '<div class="cp-row cp-colhead ' + colClass + '" role="row">' + cols.map(c => '<span role="columnheader">' + c + '</span>').join('') + '</div>' +
      rows + sumRow + '</div>' + puttNote;
  };
  const hero = broadcastHeroHtml(f, {showDist: true, showNet: true, allowHcp: true});
  const listView = '<div data-card-panel="list"' + (layout === 'list' ? '' : ' hidden') + '>' +
    heritageNine(FRONT9, f.out, 'Out') + heritageNine(BACK9, f.in, 'In') + '</div>';
  const gridView = '<div data-card-panel="grid"' + (layout === 'grid' ? '' : ' hidden') + '>' +
    '<p class="fc-nine-title">Front nine</p>' + tourGridHtml(f, FRONT9, 'OUT', f.out, {rated, showPutts}) +
    '<p class="fc-nine-title">Back nine</p>' + tourGridHtml(f, BACK9, 'IN', f.in, {rated, showPutts}) +
    momentumSparkHtml(f, HOLES18, '18-hole momentum') + '</div>';
  return hero + (f.complete ? '' : '<p class="small">' + holeCountText(f) + '</p>') +
    '<div class="fc-mode-bar"><span class="fc-mode-label">Scorecard view</span>' + cardLayoutToggleHtml(layout) + '</div>' +
    listView + gridView +
    scoreLegendHtml(HOLES18.some(n => f.holes[n].strokes), f.hcp, rated);
}
export function fullCardHtml(entry, {clubTotal} = {}) {
  const f = roundFacts(entry, 'h18', clubTotal);
  return '<div class="sheet-head"><div><h2 class="sheet-title">Full scorecard</h2><p class="muted small">' + esc(dayText(entry.finishedAt || entry.startedAt || Date.now())) + ' · ' + cardDescription(entry.state) + ' · ' + kindWord(entry) + (f.hcp !== null ? ' · HCP ' + handicapText(f.hcp) : '') + '</p></div><button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' + fullCard(f, entry);
}

// Release 3 (J10-5, D15): one nine played to the end and the other not started. Returns 'front' | 'back' | null.
export function stoppedAfterNine(state) {
  const status = n => holeStatus(state?.holes?.[n]);
  const finished = list => list.every(n => ['scored', 'pickedUp'].includes(status(n)));
  const untouched = list => list.every(n => status(n) === 'blank');
  return finished(FRONT9) && untouched(BACK9) ? 'front' : finished(BACK9) && untouched(FRONT9) ? 'back' : null;
}
const BRING_BACK_LINE = 'You can restore a discarded round from Home until you start another round.';
// Finish: the score, what is checked in blue, what needs a look, and Save at the thumb.
// Release 3: bringBack (D14) = a thrown-away round can be brought back from Home; only then is the line under
// "Discard round" true, so the app passes it once that is wired. The data-acts do not change: save, close, discard.
export function finishHtml(entry, {clubTotal, unit = 'yd', saveFailed = false, saveConflict = false, bringBack = false}) {
  const f = roundFacts(entry, 'h18', clubTotal), need = roundChecks(entry, {facts: f}), one = need.length === 1 && need[0].kind === 'mismatch' ? need[0] : null;
  const nine = !saveFailed && !saveConflict && stoppedAfterNine(entry.state);
  if (nine) {
    // J10-5: three plain choices, saving the nine is the gold one. Its checks wait for Round complete ("One hole to check").
    const t = nine === 'front' ? f.out : f.in;
    const score = t.pickedUp ? plural(t.scored, 'hole') + ' scored · ' + plural(t.pickedUp, 'pick-up') : t.gross + ' · ' + (t.toPar === 0 ? 'level par' : toPar(t.toPar));
    return '<div class="sheet-head fn9-head"><div><h2 class="sheet-title">Stop after 9 holes?</h2><p class="muted small">' + esc((nine === 'front' ? 'Front nine ' : 'Back nine ') + score + (t.points !== null ? ' · ' + plural(t.points, 'point') : '')) + '</p></div>' +
      '<button type="button" class="btn btn-line sheet-close-words" data-act="close">' + icon('close') + 'Close</button></div>' +
      '<p class="fn9-why">Its fairways, greens and putts count in your stats. Your average uses full rounds.</p>' +
      '<div class="fn9-actions"><button type="button" class="btn btn-main" data-act="save">Save 9 holes</button>' +
      '<button type="button" class="btn btn-line" data-act="resume-play">Keep playing</button>' +
      '<button type="button" class="btn btn-ink fn9-discard" data-act="discard">' + icon('close') + 'Discard round</button></div>' +
      (bringBack ? '<p class="fn9-note">' + BRING_BACK_LINE + '</p>' : '');
  }
  const rows = need.slice(0, 3).map(c => '<div class="look-line"><b>' + ordinal(c.hole) + '</b><span>' + esc(checkText(c, unit)) + '</span><button type="button" class="btn btn-white" data-act="fix:' + c.hole + '">' + c.action + '</button></div>').join('');
  const blanks = f.order.filter(n => holeStatus(entry.state.holes[n]) === 'blank');
  const blankActions = blanks.map(n => '<button type="button" class="btn btn-line" data-act="fix:' + n + '">Enter score for hole ' + n + '</button>').join('');
  const missing = blanks.length > 3 ? '<details class="look-box"><summary>' + plural(blanks.length, 'unplayed hole') +
    '</summary><div class="stack">' + blankActions + '</div></details>' : blankActions ? '<div class="stack">' + blankActions + '</div>' : '';
  const recovery = saveConflict
    ? '<div class="look-box" data-finish-recovery data-finish-conflict><p class="look-title" role="alert">Updated in another tab</p>' +
      '<p class="small">Download a backup of this round before reloading the latest saved scores. A backup keeps a separate copy and does not automatically combine two scorecards.</p>' +
      '<button type="button" class="btn btn-line" data-act="reload-latest">Reload latest</button></div>'
    : saveFailed
      ? '<div class="look-box" data-finish-recovery><p class="look-title" role="alert">Round could not be saved</p>' +
        '<p class="small">Keep this tab open. Download a backup before leaving (saves a separate copy), or retry the save.</p>' +
        '<button type="button" class="btn btn-line" data-act="backup">Download backup</button></div>'
      : '';
  const par = f.scored ? (f.toPar === 0 ? 'level' : toPar(f.toPar)) : '';
  const tile = (v, label) => '<div class="tile"><b>' + v + '</b><small>' + label + '</small></div>';
  return '<div class="sheet-head"><div><h2 class="sheet-title">' + (f.allAccounted ? 'Finish the round' : 'End this round') + '</h2><p class="muted small">' + esc(meta(entry)) + '</p></div><button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' +
    '<p class="finish-total"><b>' + (f.total ?? '–') + '</b><span>' + par + '</span><small>' + holeCountText(f) + '</small></p>' +
    (need.length ? '<div class="look-box"><p class="look-title"><i class="look-dot" aria-hidden="true"></i>' + 'Review ' + plural(need.length, 'hole') + '</p>' + rows + (need.length > 3 ? '<p class="small">and ' + (need.length - 3) + ' more on the card</p>' : '') + '</div>' +
      '<p class="muted small">Save now and fix ' + (need.length === 1 ? 'it' : 'them') + ' later in Rounds.' + (one ? ' Saving keeps ' + one.gross + ' on the ' + ordinal(one.hole) + '.' : '') + '</p>' : '') +
    '<div class="tiles three">' + tile(f.out.scored ? f.out.gross : '–', 'Out') + tile(f.in.scored ? f.in.gross : '–', 'In') + tile(f.putts ?? '–', f.puttHoles ? 'Putts · ' + plural(f.puttHoles, 'hole') : 'Putts') + '</div>' +
    missing + (!f.allAccounted ? '<p class="muted small">Saving ends this round. Unplayed holes stay blank.</p>' : '') + recovery +
    '<div class="finish-foot">' +
      (saveConflict
        ? '<button type="button" class="btn btn-line" data-act="resume-play">Keep open</button><button type="button" class="btn btn-main" data-act="backup">Download backup</button>'
        : '<button type="button" class="btn btn-line" data-act="resume-play">' + (f.allAccounted?'Back to Hole '+Number(entry.state.hole):'Keep playing') + '</button><button type="button" class="btn btn-main" data-act="save">' + (saveFailed ? 'Retry save' : f.allAccounted ? 'Save round' : 'Save partial round') + '</button>') +
    '</div>' +
    '<div class="finish-discard-wrap"><button type="button" class="finish-discard-btn" data-act="discard">' + icon('close') + 'Discard round</button>' +
    (bringBack ? '<p class="fn9-note">' + BRING_BACK_LINE + '</p>' : '') + '</div>';
}

function bagLadder(comparisons, unit) {
  const clubs = [comparisons[0].from, ...comparisons.map(pair => pair.to)];
  const rows = clubs.map((club, i) => {
    const pair = comparisons[i];
    const gap = pair ? '<span class="ladder-gap"><span class="sr-only">Gap to ' + esc(pair.to.name) + ' </span><b class="ladder-gap-value">' + pair.gap + ' ' + unit + '</b></span>' : '';
    return '<li><strong class="ladder-club">' + esc(club.name) + '</strong><span class="ladder-carry"><span class="sr-only">Carry </span>' + yardsIn(club.carryYd, unit) + ' ' + unit + '</span>' + gap + '</li>';
  }).join('');
  return '<div class="bag-ladder-head" aria-hidden="true"><span>Club</span><span>Carry</span><span>Gap</span></div>' +
    '<ol class="bag-ladder" role="list" aria-label="Clubs from longest to shortest carry">' + rows + '</ol>';
}

// The two views share one set of carries, including a counted round's first-tee snapshot.
export function bagSheetHtml(rows, {unit, frozen, marked = new Set(), view = 'carries', compareLayouts = false, gapLayout = 'table', gapMode = 'carry', patterns = []}) {
  const y = v => yardsIn(v, unit);
  const units = unit === 'm' ? 'Metres' : 'Yards';
  const sorted = rows.filter(r => Number.isFinite(r.carryYd)).sort((a, b) => b.carryYd - a.carryYd);
  const empty = frozen ? 'No carries were saved at the start of this round.' : 'Add a stock carry to a club to see it here.';
  const tab = (key, label) => '<button type="button" data-act="' + key + '" aria-pressed="' + (view === key) + '" aria-controls="roundBagList">' + label + '</button>';
  let content, layoutChoice = '';
  const playing = view === 'gapping' && !frozen && gapMode === 'playing';
  if (playing) {
    content = gapLadder(patterns, {unit});
  } else if (view === 'gapping') {
    const pairs = carryGaps(sorted).map(({from, to}) => ({from, to, gap: y(from.carryYd) - y(to.carryYd)}));
    if (compareLayouts && pairs.length) {
      const choice = (key, label) => '<button type="button" data-act="gap-' + key + '" aria-controls="roundBagList" aria-pressed="' + (gapLayout === key) + '">' + label + '</button>';
      layoutChoice = '<div class="bag-layout-choice" role="group" aria-label="Gapping layout"><span aria-hidden="true">Layout</span>' + choice('table', 'Table') + choice('ladder', 'Ladder') + '</div>';
    }
    const club = c => '<td><b>' + esc(c.name) + '</b><small>' + y(c.carryYd) + ' ' + unit + '</small></td>';
    if (!pairs.length) {
      content = '<p class="muted small">' + (sorted.length ? 'Two measured clubs are needed to show a carry gap.' : empty) + '</p>';
    } else if (compareLayouts && gapLayout === 'ladder') {
      content = bagLadder(pairs, unit);
    } else {
      content = '<table class="bag-gaps" aria-label="Carry gaps between adjacent clubs"><thead><tr><th scope="col">From club</th><th scope="col">To club</th><th scope="col">Carry gap</th></tr></thead><tbody>' +
        pairs.map(({from, to, gap}) => '<tr>' + club(from) + club(to) + '<td><strong>' + gap + '</strong> ' + unit + '</td></tr>').join('') + '</tbody></table>';
    }
  } else {
    const maxCarry = Math.max(1, ...sorted.map(c => c.carryYd));
    const hasTotals = sorted.some(c => Number.isFinite(c.totalSoftYd) && y(c.totalSoftYd) !== y(c.carryYd));
    const row = c => {
      const pct = Math.max(24, Math.min(100, Math.round((c.carryYd / maxCarry) * 100)));
      const soft = hasTotals && Number.isFinite(c.totalSoftYd) && y(c.totalSoftYd) !== y(c.carryYd)
        ? '<small class="bs-total" aria-label="Total ' + y(c.totalSoftYd) + '">' + y(c.totalSoftYd) + '</small>' : '';
      return '<div class="bs-bar-row' + (marked.has(c.name) ? ' is-marked' : '') + '">' +
        '<span class="bs-bar-name">' + esc(c.name) + '</span>' +
        '<span class="bs-bar-track"><span class="bs-bar-fill" style="width:' + pct + '%"><b aria-label="Carry ' + y(c.carryYd) + ' ' + unit + '">' + y(c.carryYd) + ' ' + unit + '</b></span></span>' +
        soft +
      '</div>';
    };
    content = sorted.length
      ? '<div class="bs-bars" role="list" aria-label="Club carries in ' + units.toLowerCase() + '">' +
          '<div class="bs-bars-head"><span>Club</span><span>Carry (' + unit + ')' + (hasTotals ? ' · Total' : '') + '</span></div>' +
          sorted.map(row).join('') +
        '</div>'
      : '<p class="muted small">' + empty + '</p>';
  }
  const source = frozen ? icon('lock') + 'Fixed at the first tee' : sorted.some(c => c.source === 'sample') ? 'Sample bag · estimated' : marked.size && view === 'carries' ? 'Outlined clubs match your mark' : 'Current bag';
  const more = frozen ? '' : view === 'gapping' ? '<button type="button" class="link" data-act="chart">Full gapping chart</button>' : '<button type="button" class="link" data-act="clubs">Manage clubs</button>';
  return '<div class="sheet-head"><div><h2 class="sheet-title">Your bag</h2><p class="bag-source">' + source + ' · ' + units + '</p></div><button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' +
    '<div class="seg bag-switch" role="group" aria-label="Bag view"' + (compareLayouts ? ' data-gap-layout="' + (gapLayout === 'ladder' ? 'ladder' : 'table') + '"' : '') + '>' + tab('carries', 'Carries') + tab('gapping', 'Gapping') + '</div>' + layoutChoice +
    '<div id="roundBagList" class="bag-scroll" role="region" aria-label="' + (playing ? 'Playing gaps' : view === 'gapping' ? 'Carry gaps' : 'Club carries') + '" tabindex="0">' +
    (!frozen && view === 'gapping' ? gapModeToggle(gapMode) : '') + content + more + '</div>';
}
const mean = a => a.length ? a.reduce((t, v) => t + v, 0) / a.length : null;

// Stats over the map. A casual round: this round so far, each number beside his usual over the same holes. A round that counts: his score, and averages from before today only (Rule 4.3).
export function statsSheetHtml(entry, entries, {clubTotal, fullShot}) {
  const f = roundFacts(entry, 'h18', clubTotal), st = statsFor(entries.filter(e => e.id !== entry.id), {range: '5', clubTotal, fullShot});
  const played = f.order.filter(n => f.holes[n].gross !== null), counting = entry.state.mode === 'distances';
  const par = v => v === 0 ? 'Level' : (v > 0 ? '+' : '−') + Math.abs(v);
  const close = '<button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button>';
  const all = '<button type="button" class="btn btn-line wide ss-all" data-act="allstats">All your stats ' + icon('chevron') + '</button>';
  const last = st.full.length;
  if (counting) {
    const tile = (v, label) => '<div class="tile"><b>' + v + '</b><small>' + label + '</small></div>';
    return '<div class="sheet-head"><div><h2 class="sheet-title">This round so far</h2><p class="muted small">' + kindWord(entry) + ' · ' + (played.length ? 'after ' + plural(played.length, 'hole') : 'no holes scored yet') + '</p></div>' + close + '</div>' +
      '<p class="ss-score"><b>' + (played.length ? par(f.toPar) : '–') + '</b><span>' + (played.length ? f.total + ' after ' + plural(played.length, 'hole') : 'Your score shows here as you go') + '</span></p>' +
      (last ? '<p class="field">Before today · your last ' + plural(last, 'round') + '</p><div class="tiles three">' + tile(st.avgScore != null ? st.avgScore.toFixed(1) : '–', 'Average') + tile(st.putts != null ? st.putts.toFixed(1) : '–', 'Putts') + tile(st.greens != null ? st.greens.toFixed(1) : '–', 'Greens of 18') + '</div>' : '') +
      '<p class="lock-line">' + icon('lock') + 'Today’s details show once it is saved</p>' + all;
  }
  // His usual: the same holes in each of his last full rounds.
  const same = st.full.filter(r => played.every(n => r.holes[n].gross !== null));
  const usual = (fn, digits = 1, sign = false) => { const v = mean(same.map(fn).filter(x => x !== null)); return v === null ? '–' : sign ? signed(v, digits) : v.toFixed(digits); };
  const fwHoles = played.filter(n => f.holes[n].fairway !== null), grHoles = played.filter(n => f.holes[n].green !== null);
  const puttHoles = played.filter(n => f.holes[n].putts !== null);
  const puttsOverSameHoles = r => puttHoles.length && puttHoles.every(n => r.holes[n].putts !== null)
    ? puttHoles.reduce((total, n) => total + r.holes[n].putts, 0) : null;
  const tile = (v, label, u) => '<div class="tile"><b>' + v + '</b><small>' + label + '</small><small class="usual">Usual: ' + u + '</small></div>';
  return '<div class="sheet-head"><div><h2 class="sheet-title">This round so far</h2><p class="muted small">' + (played.length ? 'After ' + plural(played.length, 'hole') + (last ? ' · usual = your last ' + plural(last, 'round') : '') : 'No holes scored yet') + '</p></div>' + close + '</div>' +
    (played.length ? '<div class="tiles two ss-tiles">' +
      tile(par(f.toPar), 'To par', usual(r => played.reduce((t, n) => t + r.holes[n].gross - r.holes[n].par, 0), 1, true)) +
      tile(puttsOverSameHoles(f) ?? '–', puttHoles.length ? 'Putts · ' + plural(puttHoles.length, 'hole') : 'Putts', usual(puttsOverSameHoles)) +
      tile(fwHoles.length ? fwHoles.filter(n => f.holes[n].fairway).length + ' of ' + fwHoles.length : '–', 'Fairways', usual(r => fwHoles.every(n => r.holes[n].fairway !== null) ? fwHoles.filter(n => r.holes[n].fairway).length : null)) +
      tile(grHoles.length ? grHoles.filter(n => f.holes[n].green).length + ' of ' + grHoles.length : '–', 'Greens', usual(r => grHoles.every(n => r.holes[n].green !== null) ? grHoles.filter(n => r.holes[n].green).length : null)) + '</div>' : '') +
    (st.avgScore != null ? '<p class="ss-last"><span>Last ' + plural(last, 'round') + '</span><span><b>' + st.avgScore.toFixed(1) + '</b> average</span></p>' : '') + all;
}

// Release 3 item 6 (J8-2, D7) + Release 45.12.47 (C3 Improved): the essentials panel in a score-only round.
// When a handicap is active (0, 1, 2, 3+ shots or plus handicap), auto-centres the 4 quick gross tiles around
// Net par (showing gross + Stableford points with 2 pts highlighted) and shows the exact shot allowance in the header.
export function quickScoreHtml({dock = false, hole, par, chosen = null, next = null, undoText = '', received = null, hcp = null} = {}) {
  const p = Number.isInteger(par) && par > 0 ? par : 4;
  const rated = Number.isInteger(received);
  let scores, tiles, metaHtml = '';
  if (rated) {
    const netPar = Math.max(2, p + received);
    const start = Math.max(1, netPar - 1);
    scores = [start, start + 1, start + 2, start + 3];
    const dots = received > 0 ? '•'.repeat(Math.min(3, received)) + ' ' : '';
    const metaText = received > 0
      ? dots + plural(received, 'shot') + ' · Net par ' + (p + received)
      : received < 0
        ? 'Give ' + plural(Math.abs(received), 'shot') + ' · Net par ' + (p + received)
        : '0 shots · Net par ' + p;
    metaHtml = '<span class="qs-shots-meta' + (received > 0 ? ' is-shots' : received < 0 ? ' is-give' : '') + '">' + esc(metaText) + '</span>';
    if (Number.isInteger(hcp)) metaHtml += '<span class="qs-shots-meta">Playing ' + esc(handicapText(hcp)) + ' · Gross</span>';
    tiles = scores.map(g => {
      const on = chosen === g;
      const pts = pointsFor(p, received, g);
      const ptsLabel = pts === 1 ? '1 pt' : pts + ' pts';
      const isNetPar = g === p + received;
      return '<button type="button" class="qs-tile' + (isNetPar ? ' is-net-par' : '') + '" data-act="qs:' + g + '" aria-pressed="' + on +
        '" aria-label="' + g + ', ' + plural(pts, 'point') + (isNetPar ? ', net par' : '') + '"><b>' + g + '</b><small>' + ptsLabel + '</small></button>';
    }).join('');
  } else {
    const words = {'-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double'};
    scores = [p - 1, p, p + 1, p + 2];
    tiles = [-1, 0, 1, 2].map(d => {
      const g = p + d, on = chosen === g;
      return '<button type="button" class="qs-tile" data-act="qs:' + g + '" aria-pressed="' + on + '" aria-label="' + g + ', ' + words[d].toLowerCase() + '"><b>' + g + '</b><small>' + words[d] + '</small></button>';
    }).join('');
  }
  const off = Number.isInteger(chosen) && !scores.includes(chosen);
  const other = '<button type="button" class="qs-tile qs-other" data-act="qs-other" aria-pressed="' + off + '">' + (off ? '<b>' + chosen + '</b><small>Other</small>' : '<span>More</span><span>+ putts</span>') + '</button>';
  const ready = Number.isInteger(chosen);
  // Use the same playing order as Save, including rounds that start away from the first tee.
  const label = ready ? 'Save ' + chosen + (next == null ? ' & review' : ' & continue') : 'Choose a score';
  const context = !ready ? ' for Hole ' + hole : ' · Hole ' + hole + (next == null ? ' · Review round' : ' · Next hole ' + next);
  const save = '<button type="button" class="btn btn-main wide qs-save" data-act="qs-save" aria-label="' + esc(label + context) + '"' +
    (ready ? '' : ' disabled') + '><span>' + esc(label) + '</span></button>';
  const receipt = undoText ? '<button type="button" class="qs-undo" data-act="qs-undo" aria-label="' + esc(undoText) + '. Undo">' + esc(undoText) + ' · <u>Undo</u></button>' : '';
  const panel = (place = '') => {
    const heading = receipt || metaHtml ? '<div class="qs-heading">' + receipt + metaHtml + '</div>' : '';
    const header = heading || place ? '<div class="qs-head">' + heading + place + '</div>' : '';
    return '<section class="qs-panel" aria-label="Your score on the ' + ordinal(hole) + '">' + header +
      '<div class="qs-tiles" role="group" aria-label="Gross score">' + tiles + other + '</div>' + (dock ? '' : save) + '</section>';
  };
  return dock ? {save, panel} : panel();
}

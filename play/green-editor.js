import {esc, icon, openSheet, plural, ordinal, scoreName} from './ui.js?v=ux-r451241r3';
import {HOLES, nudgeGreenMarker, onGreen, renderMap} from './map.js?v=ux-r451241r3';
import {isPilotHole} from './course.js?v=ux-r451241r3';
import {scoreAfterPuttEdit, cleanFirstPuttFt, cleanPuttDistancesFt, firstPuttFtFromMetres, firstPuttMetres} from './round.js?v=ux-r451241r3';
import {pointsFor} from './facts.js?v=ux-r451241r3';
import {firstPuttOf, firstPuttWords, firstPuttLength, presetPuttLength, PIN_ESTIMATE_WORDS, PIN_ESTIMATE_GLYPH} from './story-facts.js?v=ux-r451241r3';

const samePoint = (a, b) => a === b || (!!a && !!b && a.x === b.x && a.y === b.y);

// ---- 42.0.8 (item 3): the first putt's length, measured, in the golfer's unit ----
// Feet when the unit is yards (1 ft steps, 1-99 ft), metres when it is metres (0.5 m steps, 0.5-30 m); stored on the hole
// as firstPuttFt in feet (round.js converts). From blank the first "Longer" gives 10 ft or 3 m, a round number the golfer
// steps from, never the app's own estimate (a measured length is his). Holding a step button repeats it. One source at a
// time: a measured length clears paces and a pace band clears it (the editors send both sides; round.js does the same).
const MEASURE = {yd: {step: 1, min: 1, max: 99, start: 10, word: 'feet'}, m: {step: .5, min: .5, max: 30, start: 3, word: 'metres'}};
const measureOf = unit => MEASURE[unit === 'm' ? 'm' : 'yd'];
const shownLength = (feet, unit) => feet == null ? null : unit === 'm' ? firstPuttMetres(feet) : Math.round(feet);
const feetOf = (value, unit) => unit === 'm' ? firstPuttFtFromMetres(value) : cleanFirstPuttFt(value);
function steppedFirstPutt(feet, dir, unit) {
  const u = measureOf(unit), now = shownLength(feet, unit);
  if (now === null) return dir > 0 ? feetOf(u.start, unit) : null;
  const next = Math.min(u.max, Math.max(u.min, Math.round((now + dir * u.step) / u.step) * u.step));
  return feetOf(next, unit);
}
// Progressive 1-tap per-putt distance chips are estimates. Only the stepper records a measurement.
const P1_CHIPS = {
  yd: [{ft:3, label:'3 ft'}, {ft:6, label:'6 ft'}, {ft:12, label:'12 ft'}, {ft:20, label:'20 ft'}, {ft:30, label:'30+ ft'}],
  m: [{ft:firstPuttFtFromMetres(1), label:'1 m'}, {ft:firstPuttFtFromMetres(2), label:'2 m'}, {ft:firstPuttFtFromMetres(4), label:'4 m'}, {ft:firstPuttFtFromMetres(6), label:'6 m'}, {ft:firstPuttFtFromMetres(9), label:'9+ m'}]
};
const P2_CHIPS = {
  yd: [{ft:1.5, label:'Tap-in'}, {ft:3, label:'3 ft'}, {ft:6, label:'6 ft'}, {ft:10, label:'10+ ft'}],
  m: [{ft:1.5, label:'Tap-in'}, {ft:firstPuttFtFromMetres(1), label:'1 m'}, {ft:firstPuttFtFromMetres(2), label:'2 m'}, {ft:firstPuttFtFromMetres(3), label:'3+ m'}]
};
const P3_CHIPS = {
  yd: [{ft:1.5, label:'Tap-in'}, {ft:3, label:'3 ft'}, {ft:6, label:'6+ ft'}],
  m: [{ft:1.5, label:'Tap-in'}, {ft:firstPuttFtFromMetres(1), label:'1 m'}, {ft:firstPuttFtFromMetres(2), label:'2+ m'}]
};
const sameDistances = (a, b) => {
  const ca = cleanPuttDistancesFt(a), cb = cleanPuttDistancesFt(b);
  if (!ca && !cb) return true;
  if (!ca || !cb || ca.length !== cb.length) return false;
  return ca.every((v, i) => Math.abs(v - cb[i]) < 0.05);
};
function mapFirstPuttInfo(holeNumber, draft) {
  if (!draft?.ball || !onGreen(holeNumber, draft.ball)) return null;
  const info = firstPuttOf(holeNumber, {putts:1, greenPin:draft.pin || undefined, puttStart:draft.ball, shots:[]});
  return info && Number.isFinite(info.feet) ? info : null;
}
function nearestP1ChipFt(feet, unit = 'yd') {
  if (!Number.isFinite(feet)) return null;
  const list = P1_CHIPS[unit === 'm' ? 'm' : 'yd'];
  let best = list[0], bestDiff = Math.abs(feet - list[0].ft);
  for (const item of list.slice(1)) {
    const diff = Math.abs(feet - item.ft);
    if (diff < bestDiff) { best = item; bestDiff = diff; }
  }
  return best.ft;
}
function syncPuttArray(draft, putts) {
  if (!Number.isInteger(putts) || putts <= 0) return null;
  const src = Array.isArray(draft.puttDistancesFt) ? draft.puttDistancesFt.slice() : [];
  const d1 = draft.firstPuttFt ?? (Number.isFinite(src[0]) ? src[0] : null);
  src[0] = d1;
  return cleanPuttDistancesFt(src, putts);
}
function puttTrailSummary(draft, unit, mapInfo = null) {
  const arr = syncPuttArray(draft, draft.putts);
  const autoFt = arr?.[0] == null && mapInfo && Number.isFinite(mapInfo.feet) ? mapInfo.feet : null;
  if (!arr && autoFt == null) return '';
  // Show observations only. A lower bound or missing leave cannot provide a total.
  return Array.from({length:Math.min(draft.putts, 3)}, (_, i) => {
    const v = arr?.[i];
    if (v != null) return i === 0 && draft.firstPuttFt != null ? firstPuttLength(v, unit) : presetPuttLength(v, unit, i);
    if (i === 0 && autoFt != null) return (mapInfo.source === 'pin' ? '' : '≈') + firstPuttLength(autoFt, unit);
    return '—';
  }).join(' → ');
}
function puttTrailStripHtml(unit = 'yd') {
  const key = unit === 'm' ? 'm' : 'yd';
  const row = (cls, label, prefix, chips, withHint = false) =>
    '<div class="ge-pt-row ' + cls + '" hidden><div class="ge-pt-head"><span class="ge-pt-lbl">' + label + '</span>' +
    (withHint ? '<span class="ge-pt-hint" data-p1-hint hidden></span>' : '') +
    '</div><div class="ge-pt-chips" role="group" aria-label="' + label + '">' +
    chips.map(c => '<button type="button" class="ge-pt-chip" data-act="' + prefix + ':' + c.ft + '" aria-pressed="false">' + c.label + '</button>').join('') +
    '</div></div>';
  return '<div class="ge-pt-strip" hidden>' +
    row('ge-pt-r1', '1st putt', 'p1', P1_CHIPS[key], true) +
    row('ge-pt-r2', '2nd putt', 'p2', P2_CHIPS[key]) +
    row('ge-pt-r3', '3rd putt', 'p3', P3_CHIPS[key]) +
    '</div>';
}
function drawPuttTrailStrip(root, {putts, firstPuttFt, puttDistancesFt, mapInfo = null, unit = 'yd', hidden = false}) {
  const strip = root.querySelector('.ge-pt-strip');
  if (!strip) return;
  const show = !hidden && Number.isInteger(putts) && putts >= 1;
  strip.hidden = !show;
  if (!show) return;
  const r1 = strip.querySelector('.ge-pt-r1'), r2 = strip.querySelector('.ge-pt-r2'), r3 = strip.querySelector('.ge-pt-r3');
  if (r1) r1.hidden = false;
  if (r2) r2.hidden = putts < 2;
  if (r3) r3.hidden = putts < 3;
  const arr = Array.isArray(puttDistancesFt) ? puttDistancesFt : [];
  const manual1 = firstPuttFt == null ? arr[0] : null;
  const isSuggested = firstPuttFt == null && manual1 == null && mapInfo && Number.isFinite(mapInfo.feet);
  const d1 = isSuggested ? nearestP1ChipFt(mapInfo.feet, unit) : manual1;
  const d2 = arr[1];
  const d3 = arr[2];
  const hint = strip.querySelector('[data-p1-hint]');
  if (hint) {
    if (isSuggested) {
      const distTxt = (mapInfo.source === 'pin' ? '' : '≈') + firstPuttLength(mapInfo.feet, unit);
      hint.textContent = 'Suggested · ' + distTxt + (mapInfo.source === 'pin' ? ' to pin' : ' from green');
      hint.hidden = false;
    } else if (firstPuttFt != null) {
      hint.textContent = firstPuttLength(firstPuttFt, unit) + ' · measured';
      hint.hidden = false;
    } else {
      hint.textContent = '';
      hint.hidden = true;
    }
  }
  for (const b of strip.querySelectorAll('[data-act^="p1:"]')) {
    const val = Number(b.dataset.act.slice(3));
    const match = d1 != null && Math.abs(d1 - val) < 0.2;
    const suggestedChip = !!(match && isSuggested);
    b.setAttribute('aria-pressed', String(match && !isSuggested));
    b.classList.toggle('is-suggested', suggestedChip);
  }
  for (const b of strip.querySelectorAll('[data-act^="p2:"]')) {
    const val = Number(b.dataset.act.slice(3));
    b.setAttribute('aria-pressed', String(Math.abs(d2 - val) < 0.2));
  }
  for (const b of strip.querySelectorAll('[data-act^="p3:"]')) {
    const val = Number(b.dataset.act.slice(3));
    b.setAttribute('aria-pressed', String(Math.abs(d3 - val) < 0.2));
  }
}
function applyPuttChipAction(draft, action) {
  if (!/^p[123]:/.test(action)) return false;
  const idx = Number(action[1]) - 1;
  const ft = cleanFirstPuttFt(Number(action.slice(3)));
  if (ft == null) return false;
  const arr = draft.puttDistancesFt?.slice() || [];
  const selected = (idx !== 0 || draft.firstPuttFt == null) && arr[idx] === ft;
  if (idx === 0) {
    draft.firstPuttFt = null;
    draft.paces = null;
  } else if (draft.firstPuttFt != null) arr[0] = draft.firstPuttFt;
  arr[idx] = selected ? null : ft;
  draft.puttDistancesFt = cleanPuttDistancesFt(arr, draft.putts);
  return true;
}

// The control: a group "First putt length" with Shorter / Longer and the length as text, a way to clear it, and (where the
// sheet offers paces) the four pace bands beside it, all in one disclosure whose summary says what is set.
function firstPuttFieldHtml({paces = true, unit = 'yd', live = false} = {}) {
  const u = measureOf(unit);
  const paceChoices = ['1-2', '3-5', '6-10', '11+'].map(range =>
    '<button type="button" data-act="pace:' + range + '">' + range.replace('-', '–') + '</button>').join('');
  return '<details class="ge-paces ge-first-putt' + (live ? ' ge-measure-live' : '') + '"><summary>First putt length</summary>' +
    '<p class="ge-measure-head"><b>Measured</b><small>In ' + u.word + ' · hold a button to step faster</small></p>' +
    '<div class="ge-measure" role="group" aria-label="First putt length">' +
      '<button type="button" class="step" data-act="fp-less" aria-label="Shorter first putt">' + icon('minus') + '</button>' +
      '<output data-first-putt aria-live="polite"></output>' +
      '<button type="button" class="step" data-act="fp-more" aria-label="Longer first putt">' + icon('plus') + '</button></div>' +
    '<button type="button" class="link ge-measure-clear" data-act="fp-clear">Clear measured length</button>' +
    (paces ? '<p class="ge-measure-head ge-pace-head"><b>Or in paces</b><small>The app turns paces into an estimate</small></p>' +
      '<div class="ge-picks ge-pace-picks" role="group" aria-label="First putt in paces">' + paceChoices + '</div>' : '') +
    '</details>';
}
// Keep the expanded controls visible inside the scrolling sheet.
function revealFirstPutt(root) {
  const panel = root.querySelector('.ge-first-putt');
  panel?.addEventListener('toggle', () => {
    if (!panel.open) return;
    requestAnimationFrame(() => {
      if (!panel.isConnected || !panel.open || panel.hidden) return;
      panel.querySelector('.ge-measure').scrollIntoView({block:'nearest',inline:'nearest'});
    });
  });
}
function drawFirstPuttField(root, {feet, preset, paces = null, mapInfo = null, unit = 'yd', hidden = false, pacesHidden = false}) {
  const box = root.querySelector('.ge-first-putt');
  if (!box) return;
  box.hidden = hidden;
  const u = measureOf(unit), now = shownLength(feet, unit);
  const autoFeet = now === null && preset == null && mapInfo && Number.isFinite(mapInfo.feet) ? mapInfo.feet : null;
  box.querySelector('[data-first-putt]').textContent = now !== null ? firstPuttLength(feet, unit)
    : autoFeet !== null ? (mapInfo.source === 'pin' ? '' : '≈') + firstPuttLength(autoFeet, unit)
    : 'Not measured';
  box.querySelector('[data-act="fp-less"]').disabled = now === null && autoFeet === null ? true : (now ?? shownLength(autoFeet, unit)) <= u.min;
  box.querySelector('[data-act="fp-more"]').disabled = now !== null && now >= u.max;
  box.querySelector('[data-act="fp-clear"]').hidden = now === null;
  box.querySelector('summary').textContent = now !== null ? 'First putt · ' + firstPuttLength(feet, unit) + ' · measured'
    : preset != null ? 'First putt · ' + presetPuttLength(preset, unit) + ' · selected'
    : autoFeet !== null ? 'First putt · ' + (mapInfo.source === 'pin' ? '' : '≈') + firstPuttLength(autoFeet, unit) + (mapInfo.source === 'pin' ? ' · to pin' : ' · from green')
    : paces ? 'First putt · ' + paces.replace('-', '–') + ' paces' : 'First putt length';
  for (const el of box.querySelectorAll('.ge-pace-head, .ge-pace-picks')) el.hidden = pacesHidden;
  for (const choice of box.querySelectorAll('[data-act^="pace:"]')) choice.setAttribute('aria-pressed', String(paces === choice.dataset.act.slice(5)));
}
// Press and hold on Shorter / Longer repeats the step, faster as it goes. The click that ends a hold is swallowed (consume()).
function holdToStep(root, step) {
  let timer = null, fired = false, button = null;
  const stop = () => { clearTimeout(timer); timer = null; button = null; };
  root.addEventListener('pointerdown', event => {
    const b = event.target.closest?.('[data-act="fp-less"], [data-act="fp-more"]');
    if (!b || b.disabled || event.button !== 0) return;
    stop(); fired = false; button = b;
    let delay = 450;
    const tick = () => {
      if (!button || button.disabled) { stop(); return; }
      fired = true; step(button.dataset.act);
      delay = Math.max(70, delay * .78);
      timer = setTimeout(tick, delay);
    };
    timer = setTimeout(tick, delay);
  });
  for (const type of ['pointerup', 'pointercancel']) root.addEventListener(type, stop);
  root.addEventListener('pointerout', event => { if (button && !button.contains(event.relatedTarget)) stop(); });
  return {consume() { const was = fired; fired = false; return was; }};
}
// The draft's first putt in words, by holeFacts' own rule (story-facts.js firstPuttOf): "First putt 12 ft · measured".
const draftFirstPutt = (holeNumber, draft, unit) => draft.putts === 0 ? null : firstPuttWords(firstPuttOf(holeNumber,
  {putts: draft.putts, greenPin: draft.pin || undefined, puttStart: draft.ball || null, paces: draft.paces || undefined, firstPuttFt: draft.firstPuttFt ?? undefined, puttDistancesFt: draft.puttDistancesFt, shots: []}), unit);

// A flag-strip tap measures its selected leg. Both entrances compare the club
// landings of the same approach shot, including when its target is on the green.
export function pinSheetOrigins(hole, {approach, viewpoint, measuredBall, playingBall}) {
  const measurement = approach || viewpoint || measuredBall;
  const launch = viewpoint && !onGreen(hole, viewpoint.point) ? viewpoint : playingBall;
  return {measurement, carry:launch && !onGreen(hole, launch.point) ? launch : null};
}

export function openGreenEditor({
  holeNumber = 1, scoringPar = HOLES[holeNumber].par, ball = null, pin = null, putts = null, initialPutts = putts, paces = null,
  firstPuttFt = null, initialFirstPuttFt = firstPuttFt,
  puttDistancesFt = null, initialPuttDistancesFt = puttDistancesFt,
  gross = null, initialGross, scoreOnly = false, pickedUp = false,
  strokes = null, unit = 'yd', mode = 'map', initialMarker,
  initialBall = ball, initialPin = pin, initialPaces = paces,
  focusPutting = false, quickPutting = false, startedPuttingHere = false, practicePutting = false, puttingOnly = false,
  canEditPin = true, gpsBall = null, reviewTrackedScore = null, opener, onSave, onClose, onScorecard, onChip,
  saveLabel = null, onNotOnGreen = null, onPickedUp = null, onAddPenalty = null, onFixShot = null, onAddMissedShot = null, missedShotSub = null
}) {
  const title = `The ${ordinal(holeNumber)} green`;
  const compactLayout = !scoreOnly || isPilotHole(holeNumber);
  const completed = Number.isInteger(gross) || pickedUp;
  const hasStrokeCount = Number.isInteger(strokes) && strokes > 0;
  const trackedScoring = !!reviewTrackedScore && compactLayout && !scoreOnly && !completed;
  const scoreControls = scoreOnly || trackedScoring;
  const currentGpsBall = () => {
    if (completed) return null;
    const point = typeof gpsBall === 'function' ? gpsBall() : gpsBall;
    return point && onGreen(holeNumber, point) ? point : null;
  };
  const offerGpsMark = !!gpsBall && !completed && !scoreOnly;
  const storedPuttDistances = cleanPuttDistancesFt(puttDistancesFt);
  const draft = {ball:initialBall, pin:initialPin, putts:initialPutts, gross:initialGross ?? gross, paces:initialPaces,
    firstPuttFt:cleanFirstPuttFt(initialFirstPuttFt),
    puttDistancesFt:cleanPuttDistancesFt(initialPuttDistancesFt)};
  const storedFirstPutt = cleanFirstPuttFt(firstPuttFt);
  // 42.0.8 (item 4): a saved hole with no pin recorded has its flag at the middle of the green; the editor says so in words
  // (and asks the map to call that flag "Middle"). In round, before the hole is saved, nothing changes.
  const pinNote = completed ? '<p class="ge-pin-note" data-pin-note hidden>' + PIN_ESTIMATE_GLYPH + '<span>' + PIN_ESTIMATE_WORDS + '</span></p>' : '';
  let grossExplicit = scoreControls && Number.isInteger(initialGross);
  let acceptedTrackedTotal = false, showingScoreChoices = false;
  const trackedTotal = () => hasStrokeCount && draft.putts !== null ? strokes + draft.putts : null;
  const needsScoreConfirmation = () => trackedScoring && (!hasStrokeCount || reviewTrackedScore.requireConfirmation) &&
    draft.putts !== null && !Number.isInteger(proposedGross());
  // 42.0.7 (item 14): the engine's rule (round.js saveGreen): with the tracked strokes known, a corrected putt count fills a gap
  // on the card first, so this editor shows the score the save keeps (2 shots + 1 putt against a saved 4, made 2 putts: 4).
  const proposedGross = () => grossExplicit ? draft.gross : scoreAfterPuttEdit(gross, putts, draft.putts, hasStrokeCount ? strokes : null);
  const quickScores = [3,4,5,6,7,8];
  let editingOther = scoreControls && draft.gross !== null && !quickScores.includes(draft.gross);
  const clearTrackedAcceptance = () => {
    if (!acceptedTrackedTotal) return;
    acceptedTrackedTotal = false;
    grossExplicit = false;
    draft.gross = null;
  };
  let otherScoreInvalid = false;
  let marker = canEditPin && (initialMarker === 'pin' || initialPutts === 0) ? 'pin' :
    compactLayout && !initialMarker && (completed || initialBall) ? null : 'ball';
  const scoreText = score => Number.isInteger(scoringPar) ? score + ' · ' + scoreName(score, scoringPar) : String(score);
  const subtitle = pickedUp ? 'Picked up' : completed ? 'Saved · ' + scoreText(gross) :
    'Par ' + (scoringPar ?? '—') + (hasStrokeCount ? ' · ' + plural(strokes, 'stroke') : '');
  const puttChoices = [0, 1, 2, 3, 4];
  const picks = puttChoices.map(n =>
    '<button type="button" data-act="putts:' + n + '" aria-pressed="false">' + (n === 4 ? '4+' : n) + '</button>').join('');
  const scoreField = scoreControls ? `<div class="ge-gross"${trackedScoring ? ' hidden' : ''}>
    <div class="ge-gross-head"><span>Hole score</span><button type="button" class="link" data-act="other-score" aria-controls="geOtherScore">Other score</button></div>
    <div class="ge-picks ge-gross-quick" role="group" aria-label="Hole score">
    ${quickScores.map(value => '<button type="button" data-act="score:' + value + '">' + value + '</button>').join('')}</div>
    <label id="geOtherScore" class="ge-gross-custom" hidden>Strokes
    <input type="number" inputmode="numeric" step="1" min="1" max="99" data-gross-other aria-label="Hole score in strokes"></label>
    </div>` : '';
  const moreLinks = `<div class="ge-links">${onChip ? '<button type="button" class="link" data-act="chip">Track a chip</button>' : ''}
    ${onScorecard ? '<button type="button" class="link" data-act="scorecard">Edit scorecard</button>' : ''}</div>`;
  const pacesField = firstPuttFieldHtml({unit, live:quickPutting});
  const trailStrip = puttTrailStripHtml(unit);
  const stepper = `<div class="ge-more" role="group" aria-label="Number of putts"><button type="button" class="step" data-act="less" aria-label="One fewer putt">${icon('minus')}</button>
    <output data-count aria-label="Putts" aria-live="polite"></output>
    <button type="button" class="step" data-act="more" aria-label="One more putt">${icon('plus')}</button></div>`;
  const mapField = `<div class="ge-map" aria-label="Map of the ${ordinal(holeNumber)} green"></div>`;
  const countField = `<div class="ge-count"><span>Putts</span>
    <div class="ge-picks ge-quick-putts" role="group" aria-label="Set putt count">${picks}</div>${stepper}</div>`;
  const scorePreview = `<div class="ge-score-preview" aria-live="polite" aria-atomic="true"><span data-next-score-label>Score on save</span><strong data-next-score></strong></div>`;
  const scoreReview = trackedScoring ? `<div class="ge-score-review" hidden>
    <p class="ge-note" data-score-check hidden>Check the total. If a shot is missing, enter the score you actually played.</p>
    <div class="ge-links"><button type="button" class="link" data-act="change-actual-score" aria-expanded="false">Change score</button>
    <button type="button" class="btn btn-line" data-act="use-tracked-score" hidden>Confirm tracked total</button></div>
    ${scoreField}</div>` : '';
  const markerFields = `<div class="ge-markers" role="group" aria-label="Marker to move">
    <button type="button" data-act="ball" aria-describedby="geHint"><span class="ge-ball-key" aria-hidden="true"></span>Move ball</button>
    <button type="button" data-act="pin" aria-describedby="geHint">${icon('flag')}Move pin</button></div>
    <div class="ge-help"><p id="geHint"></p></div>`;
  const gpsButton = offerGpsMark ? '<button type="button" class="btn btn-line ge-locate" data-act="gps">Mark first putt here</button>' : '';
  const saveFooter = `<div class="ge-footer"><p class="ge-note" aria-live="polite" hidden></p><p class="ge-error" role="alert" hidden></p>
    <button type="button" class="btn btn-main wide" data-act="save"></button></div>`;
  // Release 2 (item 3, J3-4): the putting panel of a tracked hole wears the putts sheet's face: "How many putts?",
  // big putt choices, "4 or more", "Picked up", the score, "Fix a shot", "Add a penalty" and saveLabel on the gold
  // button. The release 2 options behave as in openPuttingGreen (below).
  const quickLeave = onNotOnGreen ? '<button type="button" class="btn btn-line pt-leave" data-act="not-on-green">Not on the green yet</button>' :
    '<button type="button" class="btn btn-line sheet-close-words" data-act="close">' + icon('close') + 'Close</button>';
  const quickCount = `<div class="fx-putts" role="group" aria-label="Putts">${[0, 1, 2, 3].map(n =>
      '<button type="button" class="fx-putt" data-act="putts:' + n + '" aria-pressed="false"' + (n === 0 ? ' aria-label="0 Holed it"' : '') + '><b>' + n + '</b>' + (n === 0 ? '<small>Holed it</small>' : '') + '</button>').join('')}</div>
    <div class="fx-pair"><button type="button" class="btn btn-line fx-four" data-act="putts:4" aria-pressed="false">4 or more</button>
    ${onPickedUp ? '<button type="button" class="btn btn-line fx-pickup" data-act="picked-up" aria-pressed="false">Picked up</button>' : ''}</div>
    <div class="ge-count fx-more-wrap">${stepper}</div>`;
  const quickLinks = (onFixShot ? '<button type="button" class="link" data-act="fix-shot">Fix a shot</button>' : '') +
    (onAddPenalty ? '<button type="button" class="link" data-act="penalty">Add a penalty</button>' : '');
  const quickMissed = onAddMissedShot
    ? '<button type="button" class="ge-missed-btn" data-act="add-missed-shot"><span class="ge-missed-copy"><b>Add missed shot</b><small>' + esc(missedShotSub || 'Place the missing approach') + '</small></span><span class="ge-missed-chev" aria-hidden="true">›</span></button>'
    : '';
  const quickGreen = `<div class="ge-first-head pt-head"><h2 class="sheet-title">How many putts?</h2>${quickLeave}</div>
    <div class="ge-scroll"><div class="ge-first-body">${quickCount}${scorePreview}${scoreReview}${quickMissed}${trailStrip}${quickLinks ? '<div class="pt-links">' + quickLinks + '</div>' : ''}
      <div class="ge-mark-status"><small data-mark-status aria-live="polite"></small>
        ${practicePutting && !puttingOnly ? '<button type="button" class="link" data-act="edit-practice">Edit position</button>' : ''}
        <button type="button" class="link" data-act="undo-mark">Undo mark</button></div>
      ${pacesField}</div></div>${saveFooter}`;
  const compactGreen = `<div class="ge-first-head"><h2 class="sheet-title">Hole ${holeNumber} · Green</h2>
    <button type="button" class="btn btn-line" data-act="close">Whole hole</button></div>
    <div class="ge-scroll">
      ${mapField}
      <div class="ge-first-body">
        ${pinNote}
        <div class="ge-first-heading"><h3>On the green</h3><p class="ge-distance" aria-live="polite"><strong data-distance></strong><span data-distance-name></span></p></div>
        ${gpsButton}
        ${countField}${trailStrip}${scoreOnly ? scoreField : ''}${scorePreview}${scoreReview}${markerFields}${pacesField}
        <details class="ge-details"><summary>More green options</summary>
          ${scoreOnly ? '<button type="button" class="link" data-act="clear-putts">Clear putt count</button>' : ''}${moreLinks}</details>
      </div>
    </div>
    ${saveFooter}`;
  const html = quickPutting ? quickGreen : compactLayout ? compactGreen : `<div class="ge-scroll">
    <div class="sheet-head"><div><h2 class="sheet-title">${title}</h2><p class="ge-subtitle">${subtitle}</p></div>
    <button type="button" class="sheet-x" data-act="close" aria-label="Close green editor">${icon('close')}</button></div>
    <div class="ge-map" aria-label="Map of the ${ordinal(holeNumber)} green"></div>
    ${pinNote}
    <div class="ge-markers" role="group" aria-label="Marker to move">
      <button type="button" data-act="ball" aria-describedby="geHint"><span class="ge-ball-key" aria-hidden="true"></span>Move ball</button>
      <button type="button" data-act="pin" aria-describedby="geHint">${icon('flag')}Move flag</button>
    </div>
    <div class="ge-help"><p id="geHint"></p>${offerGpsMark ? '<button type="button" class="link" data-act="gps">Use my location</button>' : ''}</div>
    <div class="ge-distance" aria-live="polite" aria-atomic="true"><span data-distance-name>First putt</span><strong data-distance></strong></div>
    ${scoreField}
    <div class="ge-count"><span>Putts${scoreOnly ? '<small>Optional</small>' : ''}</span><div class="ge-picks" role="group" aria-label="Number of putts">${picks}</div></div>
    <div class="ge-more" hidden><button type="button" class="step" data-act="less" aria-label="One fewer putt">${icon('minus')}</button>
      <output aria-live="polite" data-count></output><button type="button" class="step" data-act="more" aria-label="One more putt">${icon('plus')}</button></div>
    ${pacesField}
    </div>
    <div class="ge-footer"><p class="ge-note" aria-live="polite" hidden></p><p class="ge-error" role="alert" hidden></p>
    <button type="button" class="btn btn-main wide" data-act="save"></button>
    ${moreLinks}</div>`;

  function changes() {
    const paceChanged = draft.putts !== 0 && draft.paces !== paces;
    // 42.0.8 (item 3): the measured length rides with the putts, as paces do (app.js commitFirstGreenDraft, round.saveGreen).
    const firstPuttChanged = draft.putts !== 0 && draft.firstPuttFt !== storedFirstPutt;
    const syncedDistances = syncPuttArray(draft, draft.putts);
    const puttDistancesChanged = !sameDistances(syncedDistances, storedPuttDistances);
    return {ball:draft.putts === 0 ? null : draft.ball, pin:draft.pin, putts:draft.putts,
      gross:draft.gross, grossExplicit, grossChanged:grossExplicit && draft.gross !== null && gross !== draft.gross,
      paceChanged, ...(paceChanged ? {paces:draft.paces} : {}),
      firstPuttChanged, ...(firstPuttChanged ? {firstPuttFt:draft.firstPuttFt} : {}),
      puttDistancesChanged, ...(puttDistancesChanged ? {puttDistancesFt:syncedDistances} : {}),
      ballChanged:draft.putts !== 0 && !samePoint(ball, draft.ball),
      pinChanged:canEditPin && !samePoint(pin, draft.pin), puttsChanged:putts !== draft.putts};
  }

  const nestedDraft = () => ({...changes(), ball:draft.ball, paces:draft.paces, firstPuttFt:draft.firstPuttFt, puttDistancesFt:draft.puttDistancesFt, marker, startedPuttingHere, practicePutting});
  let quickPickedUp = false, quickLeaving = null;
  const sheet = openSheet({name:'green-editor', label:quickPutting ? 'How many putts?' : title, scrim:true, html,
    onClick(action) {
      if (action === 'close') { sheet.close('dismiss'); return; }
      if (action === 'not-on-green' || action === 'fix-shot' || action === 'penalty' || action === 'add-missed-shot') {
        quickLeaving = action;
        sheet.close(action);
        if (action === 'not-on-green') onNotOnGreen?.();
        else if (action === 'fix-shot') onFixShot?.(nestedDraft());
        else if (action === 'add-missed-shot') onAddMissedShot?.(nestedDraft());
        else onAddPenalty?.({putts:quickPickedUp ? null : draft.putts});
        return;
      }
      if (action === 'save' && quickPickedUp && onPickedUp) {
        const result = onPickedUp({putts:null});
        if (result === false || typeof result === 'string') {
          error.textContent = typeof result === 'string' ? result : 'Changes could not be saved. Try again.';
          error.hidden = false;
        } else sheet.close('saved');
        return;
      }
      if (action === 'picked-up') {
        quickPickedUp = !quickPickedUp;
        if (quickPickedUp) { draft.putts = null; clearTrackedAcceptance(); }
        draw();
        return;
      }
      if (action.startsWith('putts:') || action === 'less' || action === 'more') quickPickedUp = false;
      if (action === 'scorecard') { const fields = nestedDraft(); sheet.close('scorecard'); onScorecard?.(fields); return; }
      if (action === 'chip') { const fields = nestedDraft(); sheet.close('chip'); onChip?.(fields); return; }
      if (action === 'save') {
        if (save.disabled) return;
        const fields = changes();
        if (completed && !fields.grossChanged && !fields.puttsChanged && !fields.ballChanged && !fields.pinChanged && !fields.paceChanged && !fields.firstPuttChanged && !fields.puttDistancesChanged) { sheet.close('dismiss'); return; }
        if (!trackedScoring && !scoreOnly && !completed && !hasStrokeCount && draft.putts !== null) {
          const next = nestedDraft(); sheet.close('scorecard'); onScorecard?.(next); return;
        }
        const result = onSave(fields);
        if (result === false || typeof result === 'string') {
          error.textContent = typeof result === 'string' ? result : 'Changes could not be saved. Try again.';
          error.hidden = false;
          return;
        }
        sheet.close('saved'); return;
      }
      error.hidden = true;
      if (action === 'ball' || action === 'pin') marker = compactLayout && marker === action ? null : action;
      else if (action === 'edit-practice' && practicePutting && !puttingOnly && draft.putts !== 0) {
        marker = 'ball';
        find('.ge-details').open = true;
        draw();
        buttons('ball').focus({preventScroll:true});
        map?.scrollIntoView({block:'nearest'});
        return;
      } else if (action === 'undo-mark' && quickPutting) {
        draft.ball = ball;
        marker = null;
      } else if (action === 'gps' && offerGpsMark && draft.putts !== 0) {
        const position = currentGpsBall();
        if (position) {
          draft.ball = {...position};
          marker = 'ball';
        } else {
          marker = 'ball';
          error.textContent = 'A fresh GPS fix on this green is needed. Tap the map to mark the first putt or save just the score.';
          error.hidden = false;
        }
      } else if (applyPuttChipAction(draft, action)) {
        draw();
        return;
      } else if (action.startsWith('pace:')) {
        const value = action.slice(5);
        draft.paces = draft.paces === value ? null : value;
        if (draft.paces) { draft.firstPuttFt = null; draft.puttDistancesFt = null; }
      } else if (action === 'fp-less' || action === 'fp-more') {
        if (hold.consume()) return;
        stepMeasured(action);
        return;
      } else if (action === 'fp-clear') {
        draft.firstPuttFt = null;
        draft.puttDistancesFt = null;
        draw();
        find('[data-act="fp-more"]')?.focus({preventScroll:true});
        return;
      } else if (trackedScoring && action === 'change-actual-score') {
        showingScoreChoices = !showingScoreChoices;
      } else if (trackedScoring && action === 'use-tracked-score') {
        const tracked = trackedTotal();
        if (!Number.isInteger(tracked) || tracked > 99) return;
        draft.gross = tracked;
        grossExplicit = acceptedTrackedTotal = true;
        otherScoreInvalid = showingScoreChoices = false;
      } else if (scoreControls && action.startsWith('score:')) {
        draft.gross = Number(action.slice(6));
        grossExplicit = true;
        acceptedTrackedTotal = false;
        otherScoreInvalid = false;
      } else if (scoreControls && action === 'other-score') {
        editingOther = !editingOther;
        otherScoreInvalid = false;
        if (!editingOther && draft.gross === null) draft.gross = gross;
        draw();
        if (editingOther) {
          const input = find('[data-gross-other]');
          input.focus({preventScroll:true});
          input.select();
        }
        return;
      }
      else if (action.startsWith('putts:')) {
        const count = Number(action.slice(6));
        const alreadySelected = draft.putts !== null && Math.min(draft.putts, 4) === count;
        draft.putts = !compactLayout && scoreOnly && alreadySelected && count < 4
          ? null
          : count === 4 ? (draft.putts !== null && draft.putts >= 4 ? Math.min(99, draft.putts + 1) : 4) : count;
        clearTrackedAcceptance();
        if (draft.putts === 0 && canEditPin) marker = 'pin';
      } else if (action === 'less' || action === 'more') {
        const minimum = 4;
        draft.putts = Math.max(minimum, Math.min(99, (draft.putts ?? 4) + (action === 'more' ? 1 : -1)));
        clearTrackedAcceptance();
        if (compactLayout && draft.putts === 0 && marker === 'ball') marker = null;
      } else if (action === 'clear-putts' && scoreOnly && compactLayout) {
        draft.putts = null;
      }
      draw();
    },
    onClose(reason) {
      if (reason !== 'replaced' && reason !== 'scorecard' && reason !== 'chip' && !quickLeaving && opener?.isConnected) opener.focus({preventScroll:true});
      onClose?.(reason);
    }
  });
  if (compactLayout) sheet.layer.classList.add('ge-first');
  if (quickPutting) sheet.layer.classList.add('ge-quick');
  if (focusPutting) sheet.layer.classList.add('focus-putting');
  const find = selector => sheet.body.querySelector(selector);
  revealFirstPutt(sheet.body);
  const buttons = name => find('[data-act="' + name + '"]');
  const map = find('.ge-map'), save = buttons('save'), error = find('.ge-error');
  const dialog = sheet.layer.querySelector('[role="dialog"]');
  const stepMeasured = act => {
    const autoFt = mapFirstPuttInfo(holeNumber, draft)?.feet ?? null;
    const next = steppedFirstPutt(draft.firstPuttFt ?? draft.puttDistancesFt?.[0] ?? autoFt, act === 'fp-more' ? 1 : -1, unit);
    if (next === null || next === draft.firstPuttFt) return;
    draft.firstPuttFt = next;
    draft.paces = null;
    if (Array.isArray(draft.puttDistancesFt)) draft.puttDistancesFt = [next, ...draft.puttDistancesFt.slice(1)];
    error.hidden = true;
    draw();
  };
  const hold = holdToStep(sheet.body, stepMeasured);
  dialog.setAttribute('aria-modal', 'true');
  if (scoreOnly) sheet.layer.classList.add('ge-score-only');
  if (scoreControls) {
    find('[data-gross-other]').addEventListener('input', event => {
      const input = event.target;
      const value = input.valueAsNumber;
      const valid = Number.isSafeInteger(value) && value >= 1 && value <= 99;
      otherScoreInvalid = !valid && (input.value !== '' || input.validity.badInput || Number.isInteger(gross));
      draft.gross = valid ? value : null;
      grossExplicit = true;
      acceptedTrackedTotal = false;
      error.hidden = true;
      draw();
    });
  }
  function draw() {
    const isZero = draft.putts === 0;
    if (quickPutting) {
      const hasFirstDist = draft.firstPuttFt != null || draft.puttDistancesFt?.[0] != null || !!draft.paces;
      const markedText = practicePutting ? 'First putt · Practice ball' : 'First putt marked';
      const statusEl = find('[data-mark-status]');
      const undoBtn = buttons('undo-mark');
      const pracBtn = buttons('edit-practice');
      const hideUnmarked = !isZero && !draft.ball && hasFirstDist;
      statusEl.textContent = isZero ? 'Holed out without a putt' : draft.ball ? markedText : hideUnmarked ? '' : 'First putt unmarked';
      statusEl.hidden = hideUnmarked;
      undoBtn.hidden = isZero || !draft.ball || samePoint(draft.ball, ball);
      if (practicePutting && !puttingOnly && pracBtn) pracBtn.hidden = isZero || !undoBtn.hidden;
      const statusWrap = find('.ge-mark-status');
      if (statusWrap) statusWrap.hidden = statusEl.hidden && undoBtn.hidden && (!pracBtn || pracBtn.hidden);
    }
    const active = isZero && marker === 'ball' ? null : marker;
    const ballBtn = buttons('ball'), pinBtn = buttons('pin'), hintEl = find('#geHint');
    if (ballBtn) { ballBtn.disabled = isZero; ballBtn.setAttribute('aria-pressed', String(active === 'ball')); }
    if (pinBtn) { pinBtn.disabled = !canEditPin; pinBtn.setAttribute('aria-pressed', String(active === 'pin')); }
    if (hintEl) hintEl.textContent = active === 'pin' ?
      (draft.pin ? 'Tap the cup or drag the flag.' : 'Flag at centre. Tap the cup to set it.') :
      active === 'ball' ? (draft.ball ? 'Tap or drag to adjust the ball.' : 'Tap where the ball finished, or leave it unmarked.') : isZero ? 'Holed out.' : '';
    if (compactLayout && find('.ge-help')) find('.ge-help').hidden = !active;
    if (offerGpsMark && buttons('gps')) {
      buttons('gps').hidden = isZero || (!compactLayout && active !== 'ball');
      buttons('gps').textContent = draft.ball ? 'Update first putt here' : 'Mark first putt here';
    }
    const mapInfo = isZero ? null : mapFirstPuttInfo(holeNumber, draft);
    const first = draftFirstPutt(holeNumber, draft, unit);
    if (find('[data-distance-name]')) find('[data-distance-name]').textContent = isZero ? '' : first ? (compactLayout ? '· ' + first.label : 'First putt') : compactLayout ? '' : 'First putt';
    if (find('[data-distance]')) find('[data-distance]').textContent = isZero ? 'Holed out' : first ? (compactLayout ? 'First putt ' + first.length : first.length + ' · ' + first.label) :
      draft.ball ? '' : compactLayout ? 'Ball unmarked' : 'Unmarked';
    drawFirstPuttField(sheet.body, {feet:draft.firstPuttFt, preset:draft.puttDistancesFt?.[0], paces:draft.paces, mapInfo, unit, hidden:isZero, pacesHidden:!!draft.pin && !!draft.ball && !draft.paces});
    drawPuttTrailStrip(sheet.body, {putts:draft.putts, firstPuttFt:draft.firstPuttFt, puttDistancesFt:draft.puttDistancesFt, mapInfo, unit, hidden:isZero || quickPickedUp});
    const pinNoteEl = find('[data-pin-note]');
    if (pinNoteEl) pinNoteEl.hidden = !!draft.pin;
    for (const count of puttChoices) {
      buttons('putts:' + count).setAttribute('aria-pressed', String(draft.putts !== null && count === Math.min(draft.putts, 4)));
    }
    const total = proposedGross();
    if (trackedScoring) {
      const expected = trackedTotal(), check = needsScoreConfirmation();
      const panel = find('.ge-score-review'), correction = buttons('change-actual-score'), confirm = buttons('use-tracked-score');
      panel.hidden = draft.putts === null;
      find('[data-score-check]').hidden = !check;
      find('[data-score-check]').textContent = hasStrokeCount
        ? 'Check the total. If a shot is missing, enter the score you actually played.'
        : 'No shots were tracked. Enter the score you actually played.';
      confirm.hidden = !check || !hasStrokeCount || showingScoreChoices || expected > 99;
      confirm.textContent = 'Confirm ' + expected;
      correction.textContent = showingScoreChoices ? 'Hide scores' : hasStrokeCount ? 'Change score' : 'Enter score';
      correction.setAttribute('aria-expanded', String(showingScoreChoices));
      find('.ge-gross').hidden = !showingScoreChoices;
      find('[data-next-score-label]').textContent = Number.isInteger(total) ? 'Score on save' : 'Tracked total';
    }
    if (scoreControls) {
      for (const value of quickScores) buttons('score:' + value).setAttribute('aria-pressed', String(total === value));
      find('.ge-gross-quick').hidden = editingOther;
      find('.ge-gross-custom').hidden = !editingOther;
      const trigger = buttons('other-score'), other = find('[data-gross-other]');
      trigger.setAttribute('aria-expanded', String(editingOther));
      trigger.textContent = editingOther ? 'Quick scores' : (total !== null && !quickScores.includes(total) ? 'Other score · ' + total : 'Other score');
      if (document.activeElement !== other) other.value = total === null ? '' : String(total);
      other.setAttribute('aria-invalid', String(otherScoreInvalid));
    }
    find('.ge-more').hidden = draft.putts < 4 || draft.putts === null;
    find('[data-count]').textContent = draft.putts === null ? '' : plural(draft.putts, 'putt');
    buttons('less').disabled = draft.putts <= 4;
    buttons('more').disabled = draft.putts >= 99;
    if (compactLayout) {
      const preview = Number.isInteger(total) ? total : !completed && hasStrokeCount && draft.putts !== null ? strokes + draft.putts : null;
      const summary = find('.ge-score-preview');
      summary.hidden = !Number.isInteger(preview) && !pickedUp;
      find('[data-next-score]').textContent = pickedUp ? 'Picked up' : preview === null ? '' : scoreText(preview);
      if (scoreOnly) buttons('clear-putts').disabled = draft.putts === null;
    }
    const fields = changes();
    const dirty = fields.grossChanged || fields.ballChanged || fields.pinChanged || fields.puttsChanged || fields.paceChanged || fields.firstPuttChanged || fields.puttDistancesChanged;
    const exceedsGross = Number.isInteger(total) && draft.putts !== null && draft.putts >= total &&
      (fields.grossChanged || fields.puttsChanged);
    const tooManyStrokes = total > 99 || (!scoreOnly && !completed && hasStrokeCount && draft.putts !== null && strokes + draft.putts > 99);
    const note = find('.ge-footer .ge-note');
    const mismatch = !scoreOnly && Number.isInteger(total) && hasStrokeCount && fields.puttsChanged &&
      draft.putts !== null && total !== strokes + draft.putts && !exceedsGross;
    note.hidden = !mismatch;
    if (mismatch) note.textContent = plural(strokes, 'tracked stroke') + ' + ' + plural(draft.putts, 'putt') + ' = ' +
      (strokes + draft.putts) + '. Hole score ' + total + '.' +
      (trackedScoring ? ' The first-putt mark won’t replace a shot finish.' : '');
    if (otherScoreInvalid || exceedsGross || tooManyStrokes) {
      error.textContent = otherScoreInvalid ? 'Enter a whole score from 1 to 99.' : exceedsGross ? (scoreOnly ? 'Choose a score of ' + (draft.putts + 1) + ' or more, or change the putts.' :
        'To record this many putts, change the score on the card.') : 'Review the stroke count on the scorecard.';
      error.hidden = false;
    }
    const needsScore = scoreOnly && !completed && draft.gross === null && draft.putts !== null || needsScoreConfirmation();
    save.disabled = needsScore || otherScoreInvalid || exceedsGross || tooManyStrokes || (!completed && draft.putts === null && !dirty) ||
      (!scoreOnly && !completed && !hasStrokeCount && draft.putts !== null && !onScorecard);
    if (fields.grossChanged || (Number.isInteger(total) && total !== gross)) save.textContent = 'Save ' + scoreText(total);
    else if (completed) save.textContent = dirty ? 'Save changes' + (pickedUp ? ' · Picked up' : ' · score stays ' + gross) : 'Done';
    else if (needsScore) save.textContent = 'Choose a score';
    else if (draft.putts === null) save.textContent = fields.paceChanged || fields.firstPuttChanged ? 'Save first putt' : dirty ? 'Save position' : 'Save hole';
    else save.textContent = hasStrokeCount ? 'Save ' + scoreText(strokes + draft.putts) : 'Choose score on card';
    if (!quickPutting && compactLayout && !scoreOnly && !completed && hasStrokeCount && draft.putts > 0 && !draft.ball && !Number.isInteger(total)) {
      save.textContent = 'Save score only · ' + scoreText(strokes + draft.putts);
    }
    if (needsScoreConfirmation()) save.textContent = 'Check score first';
    if (compactLayout && completed && dirty && !save.disabled) save.textContent = 'Save changes';
    save.hidden = compactLayout && completed && !dirty;
    if (quickPutting) {
      // release 2: "Score for the hole", the saveLabel once a score is ready, and Picked up
      const label = find('[data-next-score-label]');
      if (label) label.textContent = 'Score for the hole';
      buttons('picked-up')?.setAttribute('aria-pressed', String(quickPickedUp));
      if (quickPickedUp) {
        find('.ge-score-preview').hidden = false;
        find('[data-next-score]').textContent = 'Picked up';
        save.disabled = false; save.hidden = false;
        save.textContent = saveLabel ? saveLabel.replace('SCORE', 'pick-up') : 'Save hole · picked up';
        note.hidden = true; error.hidden = true;
      } else if (saveLabel && !save.disabled && /^Save (\d|score only)/.test(save.textContent)) save.textContent = saveLabel.replace('SCORE', String(Number.isInteger(total) ? total : strokes + draft.putts));
    }
    if (quickPutting || !map) return;
    renderMap(map, {hole:holeNumber, mode:mode.includes('satellite') ? 'satellite' : 'map', unit, greenView:true, pin:draft.pin,
      greenEditor:{storyboard:compactLayout, ball:isZero ? null : draft.ball, active, putts:draft.putts, firstPuttFt:draft.firstPuttFt, puttDistancesFt:syncPuttArray(draft, draft.putts), presetPuttLength, ...(completed && !draft.pin ? {pinWord:'Middle'} : {}), onMove(which, point) {
        if (which !== active || !point) return;
        draft[which] = point; error.hidden = true; draw();
      }}
    });
  }
  dialog.addEventListener('keydown', event => {
    const target = event.target.closest('[data-act]')?.dataset.act;
    if (map && (target === 'ball' || target === 'pin') && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) {
      event.preventDefault();
      if (marker !== target) { marker = target; draw(); }
      nudgeGreenMarker(map, event.key);
    }
    if (event.key !== 'Tab') return;
    const controls = [...dialog.querySelectorAll('button:enabled,input:enabled,a[href],summary')].filter(el => el.getClientRects().length);
    if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls.at(-1)?.focus(); }
    else if (!event.shiftKey && document.activeElement === controls.at(-1)) { event.preventDefault(); controls[0]?.focus(); }
  });
  if (quickPutting) find('.ge-details')?.addEventListener('toggle', draw);
  draw();
  const control = quickPutting ? buttons('putts:2') : marker && buttons(marker);
  const firstControl = control && !control.disabled ? control : buttons('close');
  firstControl.focus({preventScroll:true});
  return sheet;
}

// An active tracked hole stages the two positions and the score together.
// A null gross in onSave means the golfer only committed a position correction.
// Release 2 (item 3, J3-4, J9-5): the sheet that rises on the green asks one thing, "How many putts?", with the putt
// count as big choices, "4 or more" and "Picked up", the hole's score as it would be saved, "Fix a shot" and "Add a
// penalty", and one gold button (saveLabel, "Save hole · go to the 2nd"). The ball and flag on the green stay one tap
// away under "Ball and flag". Options added in release 2, all optional (without them the sheet behaves as in 40.0.0):
//   saveLabel     the gold button's words once a putt count is chosen
//   onNotOnGreen  the head button "Not on the green yet": the sheet closes (reason 'not-on-green'), then it is called
//   onPickedUp    shows "Picked up"; the gold button then calls onPickedUp({putts:null}) instead of onSave; false or a
//                 string keeps the sheet open with that error, anything else closes it (reason 'saved')
//   onAddPenalty  shows "Add a penalty": the sheet closes (reason 'penalty'), then onAddPenalty({putts}) is called with
//                 the count chosen so far, so the app can add the penalty and open the sheet again with it
//   onFixShot     shows "Fix a shot": the sheet closes (reason 'fix-shot'), then onFixShot() is called
//   received      handicap shots received on this hole (an integer) when the round has a handicap: the score line
//                 then reads "5 · Bogey · net par · 2 points"
export function openPuttingGreen({
  holeNumber, scoringPar, ball, pin = null, strokes, swings = null, putts = null, unit = 'yd', firstPuttFt = null, puttDistancesFt = null,
  opener, pinForThird, requireScoreCheck = false, focusPutting = false, onSave, onClose, resumeDraft = null,
  saveLabel = null, onNotOnGreen = null, onPickedUp = null, onAddPenalty = null, onFixShot = null, onAddMissedShot = null, missedShotSub = null, received = null
}) {
  const title = 'How many putts?';
  const scoreCheck = requireScoreCheck || !strokes;
  const beforePutts = Number.isInteger(swings) && strokes > swings
    ? plural(swings,'swing') + ' + ' + plural(strokes-swings,'penalty','penalties')
    : plural(strokes,'shot');
  // 42.0.8 (item 3): the measured first putt rides with the save (onSave gets firstPuttFt and firstPuttChanged).
  const storedFirstPutt = cleanFirstPuttFt(firstPuttFt);
  const storedPuttDistances = cleanPuttDistancesFt(puttDistancesFt);
  const draft = {ball, pin, putts, firstPuttFt:storedFirstPutt, puttDistancesFt:storedPuttDistances, ...resumeDraft};
  let active = 'ball', pickedUp = false;
  const countButtons = [0, 1, 2, 3].map(count =>
    '<button type="button" class="fx-putt" data-act="putts:' + count + '" aria-pressed="false"' + (count === 0 ? ' aria-label="0 Holed it"' : '') + '><b>' + count + '</b>' +
    (count === 0 ? '<small>Holed it</small>' : '') + '</button>').join('');
  const thirds = pinForThird ? '<div class="pin-thirds">' +
    [['front', 'Front'], ['middle', 'Middle'], ['back', 'Back']].map(([value, name]) =>
      '<button type="button" data-act="third:' + value + '">' + name + '</button>').join('') + '</div>' : '';
  const review = scoreCheck ? `<div class="pg-review" hidden>
    <p class="fx-label" data-check-why></p>
    <div class="pg-review-row"><label>Hole score<input data-actual type="number" inputmode="numeric" min="1" max="99" step="1"></label>
    <button type="button" class="link" data-act="tracked"></button></div>
  </div>` : '';
  const leave = onNotOnGreen ? '<button type="button" class="btn btn-line pt-leave" data-act="not-on-green">Not on the green yet</button>' :
    '<button type="button" class="btn btn-line sheet-close-words" data-act="close">' + icon('close') + 'Close</button>';
  const links = (onFixShot ? '<button type="button" class="link" data-act="fix-shot">Fix a shot</button>' : '') +
    (onAddPenalty ? '<button type="button" class="link" data-act="penalty">Add a penalty</button>' : '');
  const missedBtn = onAddMissedShot
    ? '<button type="button" class="ge-missed-btn" data-act="add-missed-shot"><span class="ge-missed-copy"><b>Add missed shot</b><small>' + esc(missedShotSub || 'Place the missing approach') + '</small></span><span class="ge-missed-chev" aria-hidden="true">›</span></button>'
    : '';
  const html = `<div class="pg-scroll">
    <div class="sheet-head pt-head"><div><h2 class="sheet-title" tabindex="-1">${title}</h2><p>The ${ordinal(holeNumber)} green</p></div>${leave}</div>
    <div class="pg-scoring">
      <div class="fx-putts" role="group" aria-label="Putts">${countButtons}</div>
      <div class="fx-pair"><button type="button" class="btn btn-line fx-four" data-act="putts:4" aria-pressed="false">4 or more</button>
        ${onPickedUp ? '<button type="button" class="btn btn-line fx-pickup" data-act="picked-up" aria-pressed="false">Picked up</button>' : ''}</div>
      <div class="ge-more fx-more" role="group" aria-label="Number of putts" hidden>
        <button type="button" class="step" data-act="less" aria-label="One fewer putt">${icon('minus')}</button>
        <output data-count aria-live="polite"></output>
        <button type="button" class="step" data-act="more" aria-label="One more putt">${icon('plus')}</button>
      </div>
      <div class="fx-score pt-score"><div><p class="fx-label">Score for the hole</p><p class="fx-line" data-score aria-live="polite"></p><p class="fx-was" data-score-how></p></div>
        ${links ? '<div class="pt-links">' + links + '</div>' : ''}</div>
      ${review}
      ${missedBtn}
      ${puttTrailStripHtml(unit)}</div>
    ${firstPuttFieldHtml({paces:false, unit, live:true})}
    </div>
    <div class="ge-footer"><p class="ge-error" role="alert" hidden></p>
      <button type="button" class="btn btn-main wide" data-act="save"></button>
    </div>`;
  let leaving = null;
  const sheet = openSheet({name:'putting-green', label:title, scrim:true, html,
    onClick(action) {
      if (action === 'close') { sheet.close('dismiss'); return; }
      if (action === 'not-on-green' || action === 'fix-shot' || action === 'penalty' || action === 'add-missed-shot') {
        leaving = action;
        sheet.close(action);
        if (action === 'not-on-green') onNotOnGreen?.();
        else if (action === 'fix-shot') onFixShot?.({...draft});
        else if (action === 'add-missed-shot') onAddMissedShot?.({...draft});
        else onAddPenalty?.({putts:pickedUp ? null : draft.putts});
        return;
      }
      if (action === 'save' && pickedUp && onPickedUp) {
        const result = onPickedUp({putts:null});
        if (result === false || typeof result === 'string') {
          error.textContent = typeof result === 'string' ? result : 'Could not save this hole. Please try again.';
          error.hidden = false;
        } else sheet.close('saved');
        return;
      }
      if (action === 'save' || action === 'position') {
        const gross = action === 'save' && onGreen(holeNumber, draft.ball) ? proposedScore() : null;
        const firstPuttChanged = draft.putts !== 0 && draft.firstPuttFt !== storedFirstPutt;
        const syncedDistances = syncPuttArray(draft, draft.putts);
        const puttDistancesChanged = !sameDistances(syncedDistances, storedPuttDistances);
        const result = onSave({ball:draft.ball, pin:draft.pin, ballChanged:!samePoint(ball, draft.ball),
          pinChanged:!samePoint(pin, draft.pin), putts:gross === null ? null : draft.putts, gross,
          firstPuttChanged, ...(firstPuttChanged ? {firstPuttFt:draft.firstPuttFt} : {}),
          puttDistancesChanged, ...(puttDistancesChanged ? {puttDistancesFt:syncedDistances} : {})});
        if (result === false || typeof result === 'string') {
          error.textContent = typeof result === 'string' ? result : 'Could not save this hole. Please try again.';
          error.hidden = false;
        } else sheet.close('saved');
        return;
      }
      error.hidden = true;
      if (applyPuttChipAction(draft, action)) {
        draw();
        return;
      }
      if (action === 'fp-less' || action === 'fp-more') {
        if (!hold.consume()) stepMeasured(action);
        return;
      }
      if (action === 'fp-clear') {
        draft.firstPuttFt = null;
        draft.puttDistancesFt = null;
        draw();
        control('fp-more')?.focus({preventScroll:true});
        return;
      }
      if (action === 'ball' || action === 'pin') active = action;
      else if (action === 'centre') draft.pin = null;
      else if (action.startsWith('third:') && pinForThird) draft.pin = pinForThird(action.slice(6));
      else if (action === 'tracked') actual.value = String(strokes + draft.putts);
      else if (action === 'picked-up') {
        pickedUp = !pickedUp;
        if (pickedUp) draft.putts = null;
      } else {
        const previous = draft.putts;
        if (action.startsWith('putts:')) {
          const count = Number(action.slice(6));
          draft.putts = count === 4 ? (previous !== null && previous >= 4 ? Math.min(98, previous + 1) : 4) : count;
        } else if (action === 'more') draft.putts = Math.min(98, (previous ?? 4) + 1);
        else if (action === 'less') draft.putts = Math.max(0, (previous ?? 4) - 1);
        if (draft.putts !== null) pickedUp = false;
        if (previous !== draft.putts && actual) actual.value = '';
      }
      draw();
    },
    onClose(reason) {
      if (reason !== 'replaced' && !leaving && opener?.isConnected) opener.focus({preventScroll:true});
      onClose?.(reason);
    }
  });
  sheet.layer.classList.add('pt-sheet');
  if (focusPutting) sheet.layer.classList.add('focus-putting');
  const find = selector => sheet.body.querySelector(selector);
  revealFirstPutt(sheet.body);
  const control = action => find('[data-act="' + action + '"]');
  const map = find('.ge-map'), actual = find('[data-actual]'), error = find('.ge-error'), more = find('.pt-more');
  const stepMeasured = act => {
    const autoFt = mapFirstPuttInfo(holeNumber, draft)?.feet ?? null;
    const next = steppedFirstPutt(draft.firstPuttFt ?? draft.puttDistancesFt?.[0] ?? autoFt, act === 'fp-more' ? 1 : -1, unit);
    if (next === null || next === draft.firstPuttFt) return;
    draft.firstPuttFt = next;
    if (Array.isArray(draft.puttDistancesFt)) draft.puttDistancesFt = [next, ...draft.puttDistancesFt.slice(1)];
    error.hidden = true;
    draw();
  };
  const hold = holdToStep(sheet.body, stepMeasured);
  function proposedScore() {
    if (draft.putts === null) return null;
    const gross = scoreCheck ? actual.valueAsNumber : strokes + draft.putts;
    return Number.isInteger(gross) && gross > draft.putts && gross <= 99 ? gross : null;
  }
  const words = gross => {
    if (!Number.isInteger(gross)) return '';
    const name = Number.isInteger(scoringPar) ? scoreName(gross, scoringPar) : '';
    const net = Number.isInteger(received) && Number.isInteger(scoringPar)
      ? (received ? 'net ' + relative(gross - received - scoringPar) + ' · ' : '') + plural(pointsFor(scoringPar, received, gross), 'point') : '';
    return '<b class="fx-num">' + gross + '</b><span class="fx-words"><b>' + (name || 'Strokes') + '</b>' + (net ? '<span>' + net + '</span>' : '') + '</span>';
  };
  function draw() {
    const onSurface = onGreen(holeNumber, draft.ball);
    const ballChanged = !samePoint(ball, draft.ball), pinChanged = !samePoint(pin, draft.pin);
    const positionsChanged = ballChanged || pinChanged;
    const mapInfo = onSurface && draft.putts !== 0 ? mapFirstPuttInfo(holeNumber, draft) : null;
    const first = onSurface ? draftFirstPutt(holeNumber, draft, unit) : null;
    if (find('.pg-lie')) find('.pg-lie').textContent = onSurface ? (draft.putts === 0 ? 'Holed out' : first ? first.text : 'On the green') :
      'Off the green · Save the landing to keep tracking.';
    drawFirstPuttField(sheet.body, {feet:draft.firstPuttFt, preset:draft.puttDistancesFt?.[0], mapInfo, unit, hidden:!onSurface || draft.putts === 0 || pickedUp});
    drawPuttTrailStrip(sheet.body, {putts:draft.putts, firstPuttFt:draft.firstPuttFt, puttDistancesFt:draft.puttDistancesFt, mapInfo, unit, hidden:!onSurface || draft.putts === 0 || pickedUp});
    for (const kind of ['ball', 'pin']) control(kind)?.setAttribute('aria-pressed', String(kind === active));
    if (find('.pg-pin')) find('.pg-pin').hidden = active !== 'pin';
    find('.pg-scoring').hidden = !onSurface;
    for (const button of sheet.body.querySelectorAll('[data-act^="putts:"]')) {
      const chosen = draft.putts !== null && Math.min(draft.putts, 4) === Number(button.dataset.act.slice(6));
      button.setAttribute('aria-pressed', String(chosen));
    }
    control('picked-up')?.setAttribute('aria-pressed', String(pickedUp));
    find('.ge-more').hidden = draft.putts < 4 || draft.putts === null;
    find('[data-count]').textContent = draft.putts === null ? '' : plural(draft.putts, 'putt');
    control('less').disabled = draft.putts <= 4;
    control('more').disabled = draft.putts >= 98;
    if (scoreCheck) {
      find('.pg-review').hidden = draft.putts === null;
      const tracked = strokes + (draft.putts ?? 0);
      find('[data-check-why]').textContent = strokes ? 'Check the score: ' + beforePutts + ' tracked before the green.' : 'No shots were tracked. Enter the score you played.';
      control('tracked').hidden = !strokes || tracked > 99;
      control('tracked').textContent = 'Use ' + tracked;
      actual.min = String((draft.putts ?? 0) + 1);
    }
    const gross = onSurface ? proposedScore() : null;
    const scoring = onSurface && draft.putts !== null;
    // the score line: what saving would leave on this hole
    const line = find('[data-score]'), how = find('[data-score-how]');
    if (pickedUp) {
      line.innerHTML = '<b class="fx-num">PU</b><span class="fx-words"><b>Picked up</b>' + (Number.isInteger(received) ? '<span>0 points</span>' : '') + '</span>';
      how.textContent = strokes ? beforePutts + ' kept on the hole' : '';
    } else if (Number.isInteger(gross)) {
      line.innerHTML = words(gross);
      const trailTxt = puttTrailSummary(draft, unit, mapInfo);
      const baseHow = !scoreCheck || gross === strokes + draft.putts ? beforePutts + ' + ' + plural(draft.putts, 'putt') : '';
      how.textContent = baseHow && trailTxt ? baseHow + ' · ' + trailTxt : baseHow || trailTxt;
    } else {
      line.innerHTML = '<span class="fx-none">' + (draft.putts === null ? 'Choose the putts' : 'Enter the hole score') + '</span>';
      how.textContent = strokes ? beforePutts + ' so far' : '';
    }
    line.classList.toggle('fx-none', !pickedUp && !Number.isInteger(gross));
    const save = control('save');
    if (pickedUp && onPickedUp) {
      save.disabled = false;
      save.textContent = saveLabel ? saveLabel.replace('SCORE', 'pick-up') : 'Save hole · picked up';
    } else {
      // The measured length rides with the putts (or a position): on its own it is not the next thing to save here, so the
      // gold button still waits for the putt count.
      save.disabled = scoring ? gross === null : !positionsChanged;
      save.textContent = scoring ? (gross === null ? 'Check hole score' : (saveLabel && saveLabel.replace('SCORE', String(gross))) || 'Save ' + gross +
        (Number.isInteger(scoringPar) ? ' · ' + scoreName(gross, scoringPar) : '')) :
        ballChanged ? (pinChanged ? 'Save landing and pin' : 'Save landing') : pinChanged ? 'Set pin' : 'Save hole';
    }
    if (control('position')) control('position').hidden = !scoring || !positionsChanged;
    if (more && map && (more.open || !onSurface)) {
      if (!onSurface) more.open = true;
      renderMap(map, {hole:holeNumber, mode:'map', unit, greenView:true, pin:draft.pin,
        greenEditor:{storyboard:true, ball:draft.ball, active, allowFringe:true, putts:draft.putts, firstPuttFt:draft.firstPuttFt, puttDistancesFt:syncPuttArray(draft, draft.putts), presetPuttLength, onMove(which, point) {
          if (!point) return;
          draft[which] = point;
          active = which;
          error.hidden = true;
          draw();
        }}
      });
    }
  }
  if (actual) actual.addEventListener('input', draw);
  more?.addEventListener('toggle', () => { if (more.open) draw(); });
  sheet.body.addEventListener('keydown', event => {
    const kind = event.target.closest('[data-act]')?.dataset.act;
    if (!map || !['ball', 'pin'].includes(kind) || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    if (active !== kind) { active = kind; draw(); }
    nudgeGreenMarker(map, event.key);
  });
  draw();
  // focus the question, not a count: a focus ring round "0" reads as a count already chosen
  const chosen = draft.putts !== null ? find('.pg-scoring:not([hidden]) [data-act="putts:' + Math.min(draft.putts, 4) + '"]') : null;
  (chosen || find('.sheet-title')).focus({preventScroll:true});
  return sheet;
}
const relative = d => ({'-3': 'albatross', '-2': 'eagle', '-1': 'birdie', '0': 'par', '1': 'bogey', '2': 'double bogey', '3': 'triple bogey'})[d] || (d > 0 ? '+' + d : String(d));

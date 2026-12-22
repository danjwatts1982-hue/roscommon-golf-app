import {esc, icon, openSheet, plural, ordinal, scoreName} from './ui.js?v=ux-r451260r1';
import {HOLES, nudgeGreenMarker, onGreen, renderMap} from './map.js?v=ux-r451260r1';
import {scoreAfterPuttEdit, cleanFirstPuttFt, cleanPuttDistancesFt, firstPuttFtFromMetres, firstPuttMetres} from './round.js?v=ux-r451260r1';
import {pointsFor} from './facts.js?v=ux-r451260r1';
import {firstPuttOf, firstPuttLength, presetPuttLength, isPuttBound, PIN_ESTIMATE_WORDS, PIN_ESTIMATE_GLYPH} from './story-facts.js?v=ux-r451260r1';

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
const sameDistances = (a, b) => {
  const ca = cleanPuttDistancesFt(a), cb = cleanPuttDistancesFt(b);
  if (!ca && !cb) return true;
  if (!ca || !cb || ca.length !== cb.length) return false;
  return ca.every((v, i) => Math.abs(v - cb[i]) < 0.05);
};
function syncPuttArray(draft, putts) {
  if (!Number.isInteger(putts) || putts <= 0) return null;
  const src = Array.isArray(draft.puttDistancesFt) ? draft.puttDistancesFt.slice() : [];
  const d1 = draft.firstPuttFt ?? (Number.isFinite(src[0]) ? src[0] : null);
  src[0] = d1;
  return cleanPuttDistancesFt(src, putts);
}
// Press and hold on − / + repeats the step, faster as it goes. The click that ends a hold is swallowed (consume()).
function holdToStep(root, step) {
  let timer = null, fired = false, button = null;
  const stop = () => { clearTimeout(timer); timer = null; button = null; };
  root.addEventListener('pointerdown', event => {
    const b = event.target.closest?.('[data-act="pf-less"], [data-act="pf-more"]');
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
// ---- 45.12.59: one tap for each putt ----
// The sheet asks one question, "Where did it finish?", and the answer is the next putt. The count is never asked for: it is the
// number of answers. The first putt starts at the length the app already has (pin, paces or map) and the ruler corrects it; a
// slide of the ruler is the golfer's own length, so it is saved as measured. Every later putt keeps its length too, up to six.
// The lengths a card keeps with a putt count: nothing for a holed chip or a count he took back.
export const puttLengths = draft => draft.putts > 0 ? {firstPuttFt: draft.firstPuttFt ?? null, puttDistancesFt: syncPuttArray(draft, draft.putts)} : {};
const PUTT_ORDER = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];
const PUTT_LEAVES = {yd: [3, 4, 6, 10, 15], m: [1, 1.5, 2, 3, 5]};
const TAP_IN_FT = 1.5;
// Older rounds stored "3+ m" and "10+ ft" as exactly 9.8 and 10 ft. A chosen 3 m is kept 3 cm longer so it never reads as "3+ m".
const laterFeet = (value, unit, index) => {
  if (value <= (unit === 'm' ? .5 : 2)) return TAP_IN_FT;
  const feet = unit === 'm' ? firstPuttFtFromMetres(value) : value;
  return isPuttBound(feet, index) ? Math.round(feet * 10 + 1) / 10 : feet;
};
const puttWord = (feet, unit, index) => feet == null ? '' : presetPuttLength(feet, unit, index).replace('≈', '');
const paceWords = feet => plural(Math.max(1, Math.round(feet / 3)), 'pace');
export function puttFlowHtml({unit = 'yd', side = ''} = {}) {
  const u = measureOf(unit), ticks = [];
  for (let v = u.min; v <= u.max; v += u.step) ticks.push('<i' + (v % (unit === 'm' ? 1 : 5) === 0 ? ' data-n="' + v + '"' : '') + '></i>');
  return `<div class="pf" data-pf>
    <div class="pf-top"><div class="pf-now" data-pf-now></div><div class="pf-trail" data-pf-trail role="group" aria-label="Your putts" hidden></div>${side}</div>
    <div class="pf-len"><button type="button" class="pf-step" data-act="pf-less" aria-label="Shorter">${icon('minus')}</button>
      <div class="pf-ruler"><div class="pf-tape" data-pf-tape tabindex="0" role="slider" aria-valuemin="${u.min}" aria-valuemax="${u.max}">${ticks.join('')}</div></div>
      <button type="button" class="pf-step" data-act="pf-more" aria-label="Longer">${icon('plus')}</button></div>
    <p class="pf-q" data-pf-q></p>
    <div class="pf-ends" role="group" aria-label="Where the putt finished"><button type="button" class="pf-pick" data-act="pf-in" aria-pressed="false">In the hole</button>
      <button type="button" class="pf-pick" data-act="pf-to:${TAP_IN_FT}" aria-pressed="false">Tap-in</button>
      ${PUTT_LEAVES[unit === 'm' ? 'm' : 'yd'].map(v => '<button type="button" class="pf-pick pf-leave" data-act="pf-to:' + laterFeet(v, unit, 9) + '" aria-pressed="false" aria-label="' + v + (unit === 'm' ? ' metres' : ' feet') + ' left">' + v + '<small>' + (unit === 'm' ? 'm' : 'ft') + '</small></button>').join('')}</div>
  </div>`;
}
// What takes the place of the questions once the hole ended without a putt or was picked up.
const puttEndHtml = '<div class="pf-end" data-pf-end hidden><b></b><span></span><button type="button" class="link" data-act="undo-end">Undo</button></div>';
function drawPuttEnd(root, title, words) {
  const box = root.querySelector('[data-pf-end]');
  box.hidden = !title;
  if (title) { box.children[0].textContent = title; box.children[1].textContent = words; }
}
// draft: {putts, firstPuttFt, puttDistancesFt, paces}. info() gives the first putt's length and where it comes from, by holeFacts' rule.
export function puttFlow(root, {draft, unit, info, changed}) {
  const box = root.querySelector('[data-pf]'), find = s => box.querySelector(s);
  const tape = find('[data-pf-tape]'), u = measureOf(unit), steps = Math.round((u.max - u.min) / u.step);
  let driving = false, timer = null;
  const last = () => Math.max(0, (draft.putts ?? 1) - 1);
  const lengthOf = i => i === 0 ? info()?.feet ?? null : draft.puttDistancesFt?.[i] ?? null;
  // A hole saved with a count alone starts at its first missing answer, and each answer leads to the next one missing.
  const gap = () => { for (let i = 0; i < Math.min(last(), 5); i++) if (lengthOf(i + 1) === null) return i; return null; };
  let at = gap();
  const active = () => at === null ? last() : Math.min(at, last());
  const setLength = (i, value) => {
    const list = draft.puttDistancesFt?.slice() || [];
    if (i === 0) {
      draft.firstPuttFt = feetOf(value, unit); draft.paces = null;
      if (list.length) list[0] = draft.firstPuttFt;
    } else list[i] = laterFeet(value, unit, i);
    draft.puttDistancesFt = cleanPuttDistancesFt(Array.from(list, v => v ?? null), 6);
  };
  const tapeIndex = () => {
    const feet = lengthOf(active());
    return Math.round(((feet === null ? u.start : shownLength(feet, unit)) - u.min) / u.step);
  };
  const sync = () => {
    const room = tape.scrollWidth - tape.clientWidth;
    if (room <= 0) return;
    driving = false;
    const to = Math.min(steps, Math.max(0, tapeIndex())) / steps * room;
    if (Math.abs(tape.scrollLeft - to) > .5) tape.scrollLeft = to;
  };
  const step = dir => {
    const i = active(), feet = lengthOf(i), now = feet === null ? null : shownLength(feet, unit);
    const next = now === null ? u.start : Math.min(u.max, Math.max(u.min, Math.round((now + dir * u.step) / u.step) * u.step));
    if (next === now && !(i === 0 && draft.firstPuttFt == null)) return;
    setLength(i, next); sync(); changed(true);
  };
  for (const type of ['pointerdown', 'touchstart', 'wheel']) tape.addEventListener(type, () => { driving = true; }, {passive:true});
  tape.addEventListener('scroll', () => {
    clearTimeout(timer);
    if (!driving) { timer = setTimeout(sync, 160); return; }
    const room = tape.scrollWidth - tape.clientWidth;
    if (room <= 0) return;
    const index = Math.min(steps, Math.max(0, Math.round(tape.scrollLeft / room * steps)));
    if (index === tapeIndex() && lengthOf(active()) !== null) return;
    setLength(active(), u.min + index * u.step);
    changed(true);
  }, {passive:true});
  tape.addEventListener('keydown', event => {
    const dir = {ArrowRight:1, ArrowUp:1, PageUp:4, ArrowLeft:-1, ArrowDown:-1, PageDown:-4}[event.key];
    if (!dir) return;
    event.preventDefault(); event.stopPropagation(); step(dir);
  });
  new ResizeObserver(sync).observe(tape);
  const hold = holdToStep(box, act => step(act === 'pf-more' ? 1 : -1));
  function act(action) {
    if (action === 'pf-less' || action === 'pf-more') { if (!hold.consume()) step(action === 'pf-more' ? 1 : -1); return true; }
    if (action === 'pf-ok') setLength(0, shownLength(info().feet, unit));
    else if (action.startsWith('pf-at:')) { const i = Number(action.slice(6)); at = i === last() ? null : i; }
    else if (action === 'pf-in') {
      const i = active();
      draft.putts = i + 1;
      draft.puttDistancesFt = cleanPuttDistancesFt(draft.puttDistancesFt, draft.putts);
      at = gap();
    } else if (action.startsWith('pf-to:')) {
      const i = active(), feet = Number(action.slice(6)), list = draft.puttDistancesFt?.slice() || [];
      if (i + 1 < 6) {
        while (list.length <= i) list.push(null);
        if (i === 0 && draft.firstPuttFt != null) list[0] = draft.firstPuttFt;
        list[i + 1] = isPuttBound(feet, i + 1) ? Math.round(feet * 10 + 1) / 10 : feet;
        draft.puttDistancesFt = cleanPuttDistancesFt(list, 6);
      }
      draft.putts = Math.min(98, Math.max(draft.putts ?? 0, i + 2)); at = gap();
    } else return false;
    sync(); changed(!action.startsWith('pf-at:'));
    return true;
  }
  function draw(hidden = false) {
    box.hidden = hidden;
    if (hidden) return;
    const i = active(), first = info(), putts = draft.putts, many = putts >= 2;
    const words = n => n === 0 ? (first ? (first.source === 'preset' ? puttWord(first.feet, unit, 0) : (many && first.source === 'middle' ? '≈' : '') + firstPuttLength(first.feet, unit)) : '') : puttWord(lengthOf(n), unit, n);
    find('[data-pf-now]').hidden = many;
    find('[data-pf-trail]').hidden = !many;
    if (!many) {
      const source = !first ? 'Slide to its length' : first.source === 'measured' ? paceWords(first.feet) + ', set by you'
        : first.source === 'pin' ? paceWords(first.feet) + ' to the pin' : first.source === 'middle' ? 'About right?' : paceWords(first.feet);
      // A length worked out to the middle of the green is a guess until he agrees with it or slides it.
      find('[data-pf-now]').innerHTML = (first ? '<b>' + esc(words(0)) + '</b>' : '') + '<span><strong>First putt</strong><small>' + source + '</small></span>' +
        (first?.source === 'middle' ? '<button type="button" class="pf-ok" data-act="pf-ok" aria-label="Yes, ' + esc(words(0)) + ' is right">Yes</button>' : '');
    } else {
      find('[data-pf-trail]').innerHTML = Array.from({length:putts}, (_, n) =>
        '<button type="button" data-act="pf-at:' + n + '" aria-pressed="' + (n === i) + '" aria-label="' + (PUTT_ORDER[n] || 'Putt ' + (n + 1)) + ' putt, ' + (words(n) || 'length not set') + '"><small>' + (n + 1) + '</small>' + (words(n) || '—') + '</button>').join('') +
        '<span class="pf-holed" aria-label="Holed">' + icon('flag') + '</span>';
      const trail = find('[data-pf-trail]'), on = trail.children[i];
      trail.scrollLeft = i === last() ? trail.scrollWidth : Math.max(0, on.offsetLeft - trail.offsetLeft - 40);
    }
    find('[data-pf-q]').textContent = (many ? (PUTT_ORDER[i] || 'This') + ' putt: where' : 'Where') + ' did it finish?';
    const holed = putts !== null && i === last(), left = holed ? null : lengthOf(i + 1);
    find('[data-act="pf-in"]').setAttribute('aria-pressed', String(holed));
    for (const b of box.querySelectorAll('[data-act^="pf-to:"]')) b.setAttribute('aria-pressed', String(left !== null && Math.abs(left - Number(b.dataset.act.slice(6))) < .2));
    const feet = lengthOf(i), value = feet === null ? null : shownLength(feet, unit), spoken = value === null ? 'Not set' : i && feet === TAP_IN_FT ? 'Tap-in' : value + ' ' + u.word;
    find('.pf-len').style.visibility = i > 5 ? 'hidden' : '';   // the round keeps six lengths
    tape.classList.toggle('is-blank', value === null);
    tape.setAttribute('aria-label', (PUTT_ORDER[i] || 'This') + ' putt length');
    tape.setAttribute('aria-valuenow', String(value ?? u.start)); tape.setAttribute('aria-valuetext', spoken);
    find('[data-act="pf-less"]').disabled = value !== null && value <= u.min;
    find('[data-act="pf-more"]').disabled = value !== null && value >= u.max;
  }
  return {draw, act, sync};
}
// The draft's first putt in words, by holeFacts' own rule (story-facts.js firstPuttOf): "First putt 12 ft · measured".
const draftFirst = (holeNumber, draft) => draft.putts === 0 ? null : firstPuttOf(holeNumber,
  {putts: draft.putts, greenPin: draft.pin || undefined, puttStart: draft.ball || null, paces: draft.paces || undefined, firstPuttFt: draft.firstPuttFt ?? undefined, puttDistancesFt: draft.puttDistancesFt || undefined, shots: []});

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
  const completed = Number.isInteger(gross) || pickedUp;
  const hasStrokeCount = Number.isInteger(strokes) && strokes > 0;
  const trackedScoring = !!reviewTrackedScore && !scoreOnly && !completed;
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
    !initialMarker && (completed || initialBall) ? null : 'ball';
  const scoreText = score => Number.isInteger(scoringPar) ? score + ' · ' + scoreName(score, scoringPar) : String(score);
  const scoreField = scoreControls ? `<div class="ge-gross"${trackedScoring ? ' hidden' : ''}>
    <div class="ge-gross-head"><span>Hole score</span><button type="button" class="link" data-act="other-score" aria-controls="geOtherScore">Other score</button></div>
    <div class="ge-picks ge-gross-quick" role="group" aria-label="Hole score">
    ${quickScores.map(value => '<button type="button" data-act="score:' + value + '">' + value + '</button>').join('')}</div>
    <label id="geOtherScore" class="ge-gross-custom" hidden>Strokes
    <input type="number" inputmode="numeric" step="1" min="1" max="99" data-gross-other aria-label="Hole score in strokes"></label>
    </div>` : '';
  const moreLinks = `${onChip ? '<button type="button" class="link" data-act="chip">Track a chip</button>' : ''}
    ${onScorecard ? '<button type="button" class="link" data-act="scorecard">Edit scorecard</button>' : ''}`;
  const mapField = `<div class="ge-map" aria-label="Map of the ${ordinal(holeNumber)} green"></div>`;
  const puttField = puttEndHtml + puttFlowHtml({unit});
  const noPutt = '<button type="button" class="link" data-act="putts:0">Holed it, no putt</button>';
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
  // 45.12.59: the same questions as the sheet on the green, for a ball with no known position. The release 2 options behave as there.
  const quickLeave = onNotOnGreen ? '<button type="button" class="btn btn-line pt-leave" data-act="not-on-green">Not on the green yet</button>' :
    '<button type="button" class="btn btn-line sheet-close-words" data-act="close">' + icon('close') + 'Close</button>';
  const quickLinks = noPutt + (onPickedUp ? '<button type="button" class="link" data-act="picked-up">Picked up</button>' : '') + (onFixShot ? '<button type="button" class="link" data-act="fix-shot">Fix a shot</button>' : '') +
    (onAddPenalty ? '<button type="button" class="link" data-act="penalty">Add a penalty</button>' : '');
  const quickMissed = onAddMissedShot
    ? '<button type="button" class="ge-missed-btn" data-act="add-missed-shot"><span class="ge-missed-copy"><b>Add missed shot</b><small>' + esc(missedShotSub || 'Place the missing approach') + '</small></span><span class="ge-missed-chev" aria-hidden="true">›</span></button>'
    : '';
  const quickGreen = `<div class="ge-first-head pt-head"><h2 class="sheet-title">Putts on the ${ordinal(holeNumber)}</h2>${quickLeave}</div>
    <div class="ge-scroll"><div class="ge-first-body">${puttField}${scorePreview}${scoreReview}${quickMissed}<div class="pt-links pf-links">${quickLinks}</div>
      <div class="ge-mark-status"><small data-mark-status aria-live="polite"></small>
        ${practicePutting && !puttingOnly ? '<button type="button" class="link" data-act="edit-practice">Edit position</button>' : ''}
        <button type="button" class="link" data-act="undo-mark">Undo mark</button></div></div></div>${saveFooter}`;
  const compactGreen = `<div class="ge-first-head"><h2 class="sheet-title">Hole ${holeNumber} · Green</h2>
    <button type="button" class="btn btn-line" data-act="close">Whole hole</button></div>
    <div class="ge-scroll">
      ${mapField}
      <div class="ge-first-body">
        ${pinNote}
        ${gpsButton}
        ${puttField}${scoreOnly ? scoreField : ''}${scorePreview}${scoreReview}${markerFields}
        <details class="ge-details"><summary>More green options</summary>
          <div class="pf-links">${noPutt}${scoreOnly ? '<button type="button" class="link" data-act="clear-putts">Clear putt count</button>' : ''}${moreLinks}</div></details>
      </div>
    </div>
    ${saveFooter}`;
  const html = quickPutting ? quickGreen : compactGreen;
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
  let quickPickedUp = false, quickLeaving = null, beforeEnd = null;
  const sheet = openSheet({name:'green-editor', label:quickPutting ? 'Putts on the ' + ordinal(holeNumber) : title, scrim:true, html,
    onClick(action) {
      if (action === 'close') { sheet.close('dismiss'); return; }
      if (action === 'not-on-green' || action === 'fix-shot' || action === 'penalty' || action === 'add-missed-shot') {
        quickLeaving = action;
        sheet.close(action);
        if (action === 'not-on-green') onNotOnGreen?.();
        else if (action === 'fix-shot') onFixShot?.(nestedDraft());
        else if (action === 'add-missed-shot') onAddMissedShot?.(nestedDraft());
        else onAddPenalty?.({putts:quickPickedUp ? null : draft.putts, firstPuttFt:draft.firstPuttFt, puttDistancesFt:draft.puttDistancesFt});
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
        if (quickPickedUp) { beforeEnd = draft.putts; draft.putts = null; clearTrackedAcceptance(); }
        draw();
        return;
      }
      if (action.startsWith('putts:') || action.startsWith('pf-')) quickPickedUp = false;
      const before = draft.putts;
      if (flow.act(action)) {
        if (before !== draft.putts) { clearTrackedAcceptance(); draw(); }
        return;
      }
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
      if (action === 'ball' || action === 'pin') {
        marker = marker === action ? null : action;
        draw();
        if (marker) find('.ge-scroll').scrollTop = 0;   // the green he is about to tap
        return;
      }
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
      else if (action === 'putts:0') {
        beforeEnd = draft.putts;
        draft.putts = 0;
        clearTrackedAcceptance();
        if (canEditPin) marker = 'pin';
      } else if (action === 'undo-end') {
        draft.putts = beforeEnd || (completed && !pickedUp ? 1 : null);
        quickPickedUp = false;
        clearTrackedAcceptance();
      } else if (action === 'clear-putts' && scoreOnly) {
        draft.putts = null;
      }
      draw();
    },
    onClose(reason) {
      if (reason !== 'replaced' && reason !== 'scorecard' && reason !== 'chip' && !quickLeaving && opener?.isConnected) opener.focus({preventScroll:true});
      onClose?.(reason);
    }
  });
  sheet.layer.classList.add('ge-first');
  if (quickPutting) sheet.layer.classList.add('ge-quick');
  if (focusPutting) sheet.layer.classList.add('focus-putting');
  const find = selector => sheet.body.querySelector(selector);
  const buttons = name => find('[data-act="' + name + '"]');
  const map = find('.ge-map'), save = buttons('save'), error = find('.ge-error');
  const dialog = sheet.layer.querySelector('[role="dialog"]');
  const flow = puttFlow(sheet.body, {draft, unit, info:() => draftFirst(holeNumber, draft), changed:() => { error.hidden = true; draw(); }});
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
      const markedText = practicePutting ? 'First putt · Practice ball' : 'First putt marked';
      const statusEl = find('[data-mark-status]');
      const undoBtn = buttons('undo-mark');
      const pracBtn = buttons('edit-practice');
      const hideUnmarked = !isZero && !draft.ball;
      statusEl.textContent = isZero ? 'Holed out without a putt' : draft.ball ? markedText : '';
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
    if (!quickPutting) sheet.layer.classList.toggle('ge-moving', !!active);
    if (hintEl) hintEl.textContent = active === 'pin' ?
      (draft.pin ? 'Tap the cup or drag the flag.' : 'Flag at centre. Tap the cup to set it.') :
      active === 'ball' ? (draft.ball ? 'Tap or drag to adjust the ball.' : 'Tap where the ball finished, or leave it unmarked.') : isZero ? 'Holed out.' : '';
    if (find('.ge-help')) find('.ge-help').hidden = !active;
    if (offerGpsMark && buttons('gps')) {
      buttons('gps').hidden = isZero;
      buttons('gps').textContent = draft.ball ? 'Update first putt here' : 'Mark first putt here';
    }
    const ended = isZero || quickPickedUp;
    drawPuttEnd(sheet.body, quickPickedUp ? 'Picked up' : isZero ? 'Holed it, no putt' : '', '');
    flow.draw(ended);
    for (const el of sheet.body.querySelectorAll('[data-act="putts:0"]')) el.hidden = ended;
    const pinNoteEl = find('[data-pin-note]');
    if (pinNoteEl) pinNoteEl.hidden = !!draft.pin;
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
    {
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
    if (!quickPutting && !scoreOnly && !completed && hasStrokeCount && draft.putts > 0 && !draft.ball && !Number.isInteger(total)) {
      save.textContent = 'Save score only · ' + scoreText(strokes + draft.putts);
    }
    if (needsScoreConfirmation()) save.textContent = 'Check score first';
    if (completed && dirty && !save.disabled) save.textContent = 'Save changes';
    save.hidden = completed && !dirty;
    if (quickPutting) {
      // release 2: "Score for the hole", the saveLabel once a score is ready, and Picked up
      const label = find('[data-next-score-label]');
      if (label) label.textContent = 'Score for the hole';
      if (buttons('picked-up')) buttons('picked-up').hidden = ended;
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
      greenEditor:{storyboard:true, ball:isZero ? null : draft.ball, active, putts:draft.putts, firstPuttFt:draft.firstPuttFt, puttDistancesFt:syncPuttArray(draft, draft.putts), presetPuttLength, ...(completed && !draft.pin ? {pinWord:'Middle'} : {}), onMove(which, point) {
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
  const control = quickPutting ? buttons('pf-in') : marker && buttons(marker);
  const firstControl = control && !control.disabled ? control : buttons('close');
  firstControl.focus({preventScroll:true});
  return sheet;
}

// An active tracked hole stages the two positions and the score together.
// 45.12.59: one question, "Where did it finish?". Each answer is the next putt, so the count, the lengths and the score all come
// from the same taps. Save stays a separate gold tap, and every way out of a wrong turn is under More.
export function openPuttingGreen({
  holeNumber, scoringPar, ball, pin = null, strokes, swings = null, putts = null, unit = 'yd', firstPuttFt = null, puttDistancesFt = null,
  opener, onTrail = null, pinForThird, requireScoreCheck = false, focusPutting = false, onSave, onClose, resumeDraft = null,
  saveLabel = null, nextLabel = null, onNotOnGreen = null, onPickedUp = null, onAddPenalty = null, onFixShot = null, onAddMissedShot = null, missedShotSub = null, received = null
}) {
  const title = 'Putts on the ' + ordinal(holeNumber);
  const scoreCheck = requireScoreCheck || !strokes;
  const beforePutts = Number.isInteger(swings) && strokes > swings
    ? plural(swings,'swing') + ' + ' + plural(strokes-swings,'penalty','penalties')
    : plural(strokes,'shot');
  const storedFirstPutt = cleanFirstPuttFt(firstPuttFt);
  const storedPuttDistances = cleanPuttDistancesFt(puttDistancesFt);
  const draft = {ball, pin, putts, firstPuttFt:storedFirstPutt, puttDistancesFt:storedPuttDistances, ...resumeDraft};
  let pickedUp = false, moreOpen = false, beforeEnd = null;
  const review = scoreCheck ? `<div class="pg-review" hidden>
    <p class="fx-label" data-check-why></p>
    <div class="pg-review-row"><label>Hole score<input data-actual type="number" inputmode="numeric" min="1" max="99" step="1"></label>
    <button type="button" class="link" data-act="tracked"></button></div>
  </div>` : '';
  const more = (act, words, extra = '') => '<button type="button" class="pt-more-item" data-act="' + act + '"' + extra + '>' + words + '</button>';
  const moreItems = [
    onAddMissedShot ? more('add-missed-shot', 'Add a missed shot') : '',
    onFixShot ? more('fix-shot', 'Fix a shot') : '',
    onAddPenalty ? more('penalty', 'Add a penalty') : '',
    onPickedUp ? more('picked-up', 'Picked up', ' aria-pressed="false"') : '',
    more('putts:0', 'Holed it, no putt', ' aria-pressed="false"'),
    onNotOnGreen ? more('not-on-green', 'Not on the green yet') : more('close', 'Close')
  ].join('');
  const html = `<div class="pg-scroll pt-strip-body">
    <h2 class="sheet-title pf-hide" tabindex="-1">${title}</h2>
    <div class="pt-more-tray" id="ptMoreTray" hidden>${moreItems}</div>
    ${puttEndHtml}
    <div class="pg-scoring">
      ${review}
      ${puttFlowHtml({unit, side:'<button type="button" class="pt-head-more" data-act="toggle-more" aria-expanded="false" aria-controls="ptMoreTray">More</button>'})}
    </div>
    </div>
    <div class="ge-footer pt-strip-footer"><p class="ge-error" role="alert" hidden></p>
      <div class="pt-save-row">
        <p class="pt-live-score" data-score aria-live="polite" hidden></p>
        <button type="button" class="btn btn-main wide" data-act="save"></button>
      </div>
    </div>`;
  let leaving = null;
  const sheet = openSheet({name:'putting-green', label:title, scrim:false, html,
    onClick(action) {
      if (action === 'close') { sheet.close('dismiss'); return; }
      if (action === 'toggle-more') {
        moreOpen = !moreOpen;
        draw();
        return;
      }
      if (action === 'not-on-green' || action === 'fix-shot' || action === 'penalty' || action === 'add-missed-shot') {
        leaving = action;
        sheet.close(action);
        if (action === 'not-on-green') onNotOnGreen?.();
        else if (action === 'fix-shot') onFixShot?.({...draft});
        else if (action === 'add-missed-shot') onAddMissedShot?.({...draft});
        else onAddPenalty?.({putts:pickedUp ? null : draft.putts, firstPuttFt:draft.firstPuttFt, puttDistancesFt:draft.puttDistancesFt});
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
      const before = draft.putts;
      if (flow.act(action)) {
        pickedUp = false; moreOpen = false;
        if (before !== draft.putts && actual) { actual.value = ''; draw(); }
        return;
      }
      if (action === 'tracked') actual.value = String(strokes + draft.putts);
      else if (action === 'picked-up') {
        pickedUp = !pickedUp;
        if (pickedUp) { beforeEnd = draft.putts; draft.putts = null; moreOpen = false; }
      } else if (action === 'putts:0') {
        pickedUp = false; moreOpen = false;
        if (draft.putts !== 0) beforeEnd = draft.putts;
        draft.putts = draft.putts === 0 ? null : 0;
        if (actual) actual.value = '';
      } else if (action === 'undo-end') {
        pickedUp = false; draft.putts = beforeEnd || null;
      }
      draw();
    },
    onClose(reason) {
      if (reason !== 'replaced' && !leaving && opener?.isConnected) opener.focus({preventScroll:true});
      onClose?.(reason);
    }
  });
  sheet.layer.classList.add('pt-sheet', 'pt-strip-sheet');
  if (focusPutting) sheet.layer.classList.add('focus-putting');
  const find = selector => sheet.body.querySelector(selector);
  const control = action => find('[data-act="' + action + '"]');
  const actual = find('[data-actual]'), error = find('.ge-error');
  const flow = puttFlow(sheet.body, {draft, unit, info:() => draftFirst(holeNumber, draft), changed:() => { error.hidden = true; draw(); }});
  function proposedScore() {
    if (draft.putts === null) return null;
    const gross = scoreCheck ? actual.valueAsNumber : strokes + draft.putts;
    return Number.isInteger(gross) && gross > draft.putts && gross <= 99 ? gross : null;
  }
  function draw() {
    const onSurface = onGreen(holeNumber, draft.ball);
    const ballChanged = !samePoint(ball, draft.ball), pinChanged = !samePoint(pin, draft.pin);
    const positionsChanged = ballChanged || pinChanged;
    const moreTray = find('#ptMoreTray');
    const moreBtn = control('toggle-more');
    if (moreTray) moreTray.hidden = !moreOpen;
    if (moreBtn) moreBtn.setAttribute('aria-expanded', String(moreOpen));
    const ended = pickedUp || draft.putts === 0;
    drawPuttEnd(sheet.body, pickedUp ? 'Picked up' : ended ? 'Holed it, no putt' : '', pickedUp ? (Number.isInteger(received) ? '0 points' : 'No score') : plural(strokes, 'shot') + ' in all');
    find('.pg-scoring').hidden = !onSurface;
    flow.draw(ended);
    control('picked-up')?.setAttribute('aria-pressed', String(pickedUp));
    control('putts:0')?.setAttribute('aria-pressed', String(draft.putts === 0));
    // The rings on the painted green follow the answers.
    onTrail?.(ended ? [] : (draft.puttDistancesFt || []).slice(1, draft.putts || 1).filter(Number.isFinite));
    if (scoreCheck) {
      find('.pg-review').hidden = pickedUp || draft.putts === null;
      const tracked = strokes + (draft.putts ?? 0);
      find('[data-check-why]').textContent = strokes ? 'Check the score: ' + beforePutts + ' tracked before the green.' : 'No shots were tracked. Enter the score you played.';
      control('tracked').hidden = !strokes || tracked > 99;
      control('tracked').textContent = 'Use ' + tracked;
      actual.min = String((draft.putts ?? 0) + 1);
    }
    const gross = onSurface ? proposedScore() : null;
    const scoring = onSurface && !pickedUp && draft.putts !== null;
    const liveScore = find('[data-score]');
    if (liveScore) {
      const name = Number.isInteger(gross) ? Number.isInteger(scoringPar) ? scoreName(gross, scoringPar) : 'Gross ' + gross : '';
      const pts = name && Number.isInteger(received) && Number.isInteger(scoringPar) ? pointsFor(scoringPar, received, gross) : null;
      liveScore.innerHTML = pickedUp ? '<b>PU</b>' : name ? '<b>' + esc(name) + (pts === null ? '' : ' · ' + plural(pts, 'pt')) + '</b>' + (strokes && draft.putts && gross === strokes + draft.putts ? '<small>' + strokes + ' + ' + plural(draft.putts, 'putt') + '</small>' : '') : '';
      liveScore.hidden = !pickedUp && !name;
    }
    const save = control('save');
    if (pickedUp && onPickedUp) {
      save.disabled = false;
      save.textContent = saveLabel ? saveLabel.replace('SCORE', 'pick-up') : 'Save hole · picked up';
    } else {
      save.disabled = scoring ? gross === null : !positionsChanged;
      save.textContent = scoring ? (gross === null ? 'Check hole score' : (saveLabel && saveLabel.replace('SCORE', String(gross))) || 'Save ' + gross +
        (Number.isInteger(scoringPar) ? ' · ' + scoreName(gross, scoringPar) : '')) :
        ballChanged ? (pinChanged ? 'Save landing and pin' : 'Save landing') : pinChanged ? 'Set pin' : 'Choose where it finished';
    }
    if (nextLabel && !save.disabled && (pickedUp || (scoring && gross != null))) {
      const cue = document.createElement('small');
      cue.textContent = nextLabel;
      save.append(cue);
    }
  }
  if (actual) actual.addEventListener('input', draw);
  draw();
  find('.sheet-title').focus({preventScroll:true});
  return sheet;
}

import {esc, icon, openSheet, plural, ordinal, scoreName} from './ui.js?v=ux-r451317r1';
import {HOLES, nudgeGreenMarker, onGreen, renderMap} from './map.js?v=ux-r451317r1';
import {scoreAfterPuttEdit, cleanFirstPuttFt, cleanPuttDistancesFt, firstPuttMetres} from './round.js?v=ux-r451317r1';
import {openPuttLengths} from './putt-lengths.js?v=ux-r451317r1';
import {pointsFor} from './facts.js?v=ux-r451317r1';
import {presetPuttLength, isPuttBound, PIN_ESTIMATE_WORDS, PIN_ESTIMATE_GLYPH} from './story-facts.js?v=ux-r451317r1';

const samePoint = (a, b) => a === b || (!!a && !!b && a.x === b.x && a.y === b.y);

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
// The total is always chosen by the golfer. A distance edit cannot create another putt.
// Keep a draft of the lengths through corrections. Saving trims them to the final count.
export const puttLengths = draft => draft.putts > 0
  ? {firstPuttFt: draft.firstPuttFt ?? null, puttDistancesFt: syncPuttArray(draft, draft.putts)}
  : {};

const countSide = (draft, unit) => {
  const values = syncPuttArray(draft, draft.putts) || [];
  const n = values.filter(Number.isFinite).length;
  if (!n) return 'Optional';
  if (n !== draft.putts) return n + ' of ' + draft.putts + ' added';
  if (n > 2) return n + ' added';
  return values.map((feet, i) => {
    if ((i !== 0 || draft.firstPuttFt == null) && isPuttBound(feet, i)) return presetPuttLength(feet, unit, i);
    return unit === 'm' ? Math.max(.5, firstPuttMetres(feet)) + ' m' : Math.max(1, Math.round(feet)) + ' ft';
  }).join(' · ');
};
const ruler = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 15 15 3l6 6L9 21zM12 6l3 3m-6 0 2 2m-5 1 3 3"/></svg>';
const tick = '<svg class="pc-tick" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10"/><path d="m5 10 3 3 7-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function puttLengthsButton(draft, unit) {
  const side = countSide(draft, unit);
  return '<button type="button" class="pc-lengths" data-act="putt-lengths" aria-haspopup="dialog">' +
    '<span>' + ruler + (side === 'Optional' ? 'Add putt lengths' : 'Putt lengths') + '</span>' +
    '<small>' + esc(side) + icon('right') + '</small></button>';
}
const lengthsAfterScore = '<div class="pc" data-after-score></div>';

// Shared by the tracked green, manual editor and the hole details on the live card.
export function puttCountHtml(draft, {unit, optional = false, card = false, showLengths = true, keepHint = false} = {}) {
  const count = draft.putts, many = count >= 4;
  const number = n => {
    const on = n === 4 ? many : count === n;
    const label = n === 4 ? (many ? plural(count, 'putt') : '4 or more putts') : n === 0 ? '0 putts, holed off the green' : plural(n, 'putt');
    return '<button type="button" class="pc-number" data-act="putts:' + n + '" aria-pressed="' + on +
      '" aria-label="' + label + '"><span>' + (n === 4 ? (many ? count : '4+') : n) + '</span>' + (on ? tick : '') + '</button>';
  };
  const adjust = many ? '<div class="pc-adjust" role="group" aria-label="Adjust putts"><strong>Adjust putts</strong>' +
    '<button type="button" data-act="puttstep:-1" aria-label="One fewer putt">' + icon('minus') + '</button>' +
    '<output class="pf-hide">' + plural(count,'putt') + '</output>' +
    '<button type="button" data-act="puttstep:1" aria-label="One more putt"' + (count >= 98 ? ' disabled' : '') + '>' + icon('plus') + '</button></div>' : '';
  const optionalLabel = optional ? ' <small>(optional)</small>' : '';
  const hint = count === 0 ? 'Holed out without a putt' : 'Choose 0 if you holed out off the green.';
  const lengths = count > 0 && showLengths ? puttLengthsButton(draft, unit) : '';
  const help = (showLengths || card) && (!lengths || keepHint)
    ? '<p class="pc-help' + (count === 0 ? ' pc-holed' : '') + '">' + (showLengths ? hint : '') + '</p>' : '';
  return '<div class="pc' + (card ? ' pc-card' : '') + '">' +
    '<h3 class="pc-label">How many putts?' + optionalLabel + '</h3>' + adjust +
    '<div class="pc-numbers" role="group" aria-label="How many putts?">' + [0,1,2,3,4].map(number).join('') + '</div>' + help + lengths + '</div>';
}

function puttPicker(root, {draft, unit, optional = false, keepHint = false, changed, saveDetails}) {
  const host = root.querySelector('[data-pc]');
  const afterScore = root.querySelector('[data-after-score]');
  function draw(hidden) {
    host.hidden = hidden;
    if (hidden) return;
    const active = host.contains(document.activeElement) && document.activeElement.dataset.act;
    const html = puttCountHtml(draft, {unit, optional, keepHint, showLengths:!afterScore || draft.putts === null});
    if (html !== host.innerHTML) {
      host.innerHTML = html;
      if (active) {
        const previous = host.querySelector('[data-act="' + active + '"]:enabled');
        (previous || host.querySelector('.pc-number[aria-pressed=true]'))?.focus({preventScroll:true});
      }
    }
  }
  function act(action) {
    if (action === 'putt-lengths' && draft.putts > 0) {
      // Only a valid tracked total gets the one-step hole save. The scorecard and
      // incomplete totals must still go through their own confirmation and checks.
      const details = saveDetails?.();
      const save = details?.saveButton;
      const direct = save?.isConnected && !save.disabled && !save.hidden && save.classList.contains('pt-ready');
      openPuttLengths({root, draft, unit,
        ...(direct ? {...details, onSave() {
          if (root.isConnected && root.contains(save) && !save.disabled && !save.hidden && save.classList.contains('pt-ready')) save.click();
        }} : {}),
        onDone() {
          if (!root.isConnected) return;
          changed(false);
          root.querySelector('[data-act="putt-lengths"]')?.focus({preventScroll:true});
        }
      });
      return true;
    }
    const before = draft.putts;
    if (action.startsWith('putts:')) {
      const n = Number(action.slice(6));
      draft.putts = n === 4 && before >= 4 ? before : n;
    } else if (action.startsWith('puttstep:') && before >= 4) {
      draft.putts = Math.max(3, Math.min(98, before + Number(action.split(':')[1])));
    } else return false;
    changed(draft.putts !== before);
    return true;
  }
  function showMeasurements(ready) {
    if (!afterScore) return;
    const html = ready && draft.putts > 0 ? puttLengthsButton(draft, unit) : '';
    if (afterScore.innerHTML !== html) afterScore.innerHTML = html;
  }
  return {act, draw, showMeasurements};
}

// What takes the place of the questions once the hole ended without a putt or was picked up.
const puttEndHtml = '<div class="pf-end" data-pf-end hidden><b></b><span></span><button type="button" class="link" data-act="undo-end">Undo</button></div>';
function drawPuttEnd(root, title, words) {
  const box = root.querySelector('[data-pf-end]');
  box.hidden = !title;
  if (title) { box.children[0].textContent = title; box.children[1].textContent = words; }
}
// A second Back on the count screen must not silently erase the current hole.
// Keep this inside the existing sheet so the marker and all draft fields survive.
function confirmPuttDiscard(sheet, holeNumber) {
  if (sheet.body.querySelector('dialog.pt-discard[open]')) return false;
  const dialog = document.createElement('dialog');
  dialog.className = 'pt-discard';
  dialog.setAttribute('aria-labelledby', 'pt-discard-title');
  dialog.setAttribute('aria-describedby', 'pt-discard-body');
  dialog.innerHTML = '<h2 id="pt-discard-title">Discard this entry?</h2>' +
    '<p id="pt-discard-body">Your tracked shots on Hole ' + holeNumber + ' will stay. These changes haven’t been saved.</p>' +
    '<button type="button" class="btn btn-main wide" autofocus data-keep-putts>Keep editing</button>' +
    '<button type="button" class="btn btn-line wide" data-discard-putts>Discard entry</button>';
  dialog.addEventListener('keydown', e => e.stopPropagation());
  dialog.querySelector('[data-keep-putts]').onclick = () => dialog.close();
  dialog.querySelector('[data-discard-putts]').onclick = () => {
    dialog.close();
    sheet.close('discard');
  };
  dialog.addEventListener('close', () => dialog.remove(), {once:true});
  sheet.body.append(dialog);
  dialog.showModal();
  return false;
}

function puttSaveMarkup(gross, par, received, nextLabel, pickedUp = false) {
  const name = Number.isInteger(par) && !pickedUp ? scoreName(gross, par).replace(/^(Double|Triple) bogey$/, '$1') : '';
  const pts = name && Number.isInteger(received) ? pointsFor(par, received, gross) : null;
  const label = pickedUp ? 'Save pick-up' : 'Save ' + gross + (name ? ' · ' + name : '');
  const next = nextLabel?.replace(/^Next · /, '');
  return '<span class="pt-value">' + esc(label) +
    (pts === null ? '' : '<small>' + plural(pts, 'pt') + '</small>') + '</span>' +
    (next ? '<span class="pt-next">' + esc(next) + icon('arrowRight') + '</span>' : '');
}

// 45.12.88: "Did you miss a shot?", the same question on both putting screens. forgot: {club, clubs:[{name, label}], why}.
// 45.13.07: gold always means "save what you played", so while this is open there is none: two equal buttons, neither the habit.
function missedAskHtml(forgot) {
  return '<div class="pg-missed" hidden><p class="pg-missed-q"><b>Did you miss a shot?</b><span data-missed-why></span></p>' +
    (forgot.clubs?.length ? '<div class="pg-missed-row"><button type="button" class="btn btn-line" data-act="missed-clubs" aria-expanded="false" aria-controls="pgMissedClubs"></button></div>' : '') +
    '<div class="pg-missed-clubs" id="pgMissedClubs" role="group" aria-label="Which club?" hidden></div>' +
    '<button type="button" class="link" data-act="missed-other">Enter a different score</button></div>';
}
const missedPairHtml = '<div class="pg-missed-pair" role="group" aria-label="Did you miss a shot?" hidden><button type="button" class="btn btn-line" data-act="missed-save"></button><button type="button" class="btn btn-line" data-act="missed-add"></button></div>';
function drawMissedAsk(sheet, save, {show, forgot, before, putts, tracked, club, open, par}) {
  const ask = sheet.body.querySelector('.pg-missed'), pair = sheet.body.querySelector('.pg-missed-pair');
  ask.hidden = pair.hidden = !show;
  save.closest('.ge-footer').classList.toggle('missed-asking', show);
  if (!show) return;
  save.hidden = true;
  const part = selector => ask.querySelector(selector), toggle = part('[data-act="missed-clubs"]'), list = part('.pg-missed-clubs');
  part('[data-missed-why]').textContent = before.replace(/^./, c => c.toUpperCase()) + (putts ? ' and ' + plural(putts, 'putt') : '') +
    ' ' + (tracked === 1 ? 'is' : 'makes') + ' ' + tracked + '. ' + forgot.why;
  const word = gross => Number.isInteger(par) ? scoreName(gross, par).replace(/^(Double|Triple) bogey$/, '$1') : '';
  const button = (act, main, small) => { pair.querySelector('[data-act="' + act + '"]').innerHTML = '<b>' + esc(main) + '</b><small>' + esc(small) + '</small>'; };
  button('missed-save', 'Save ' + tracked, word(tracked) || 'No missed shot');
  button('missed-add', 'Add a shot', 'Save ' + (tracked + 1) + (word(tracked + 1) ? ' · ' + word(tracked + 1) : ''));
  if (toggle) {
    toggle.textContent = 'If I missed one: ' + (forgot.clubs.find(c => c.name === club)?.label || 'choose the club');
    toggle.setAttribute('aria-expanded', String(open));
  }
  list.hidden = !open;
  list.innerHTML = open ? forgot.clubs.map(c => '<button type="button" data-act="missed-club:' + esc(c.name) + '" aria-pressed="' + (c.name === club) + '">' + esc(c.label) + '</button>').join('') : '';
}

// A stale save becomes one review action, in the same thumb position. Keep the
// golfer's answers in memory, and never retry a write with an obsolete total.
function greenSaveBlocked(sheet, result, error, save) {
  if (typeof result?.reviewChanges === 'function') {
    sheet.reviewChanges = result.reviewChanges;
    for (const section of sheet.body.querySelectorAll('.pg-scroll, .ge-scroll')) section.inert = true;
    const leave = sheet.body.querySelector('.ge-first-head [data-act="not-on-green"]');
    if (leave) leave.disabled = true;
    const note = sheet.body.querySelector('.ge-footer .ge-note');
    if (note) note.hidden = true;
    error.textContent = 'The round changed. Check the latest score.';
    error.hidden = false;
    error.id = 'greenChangesAlert';
    save.setAttribute('aria-describedby', error.id);
    save.classList.remove('pt-ready');
    save.dataset.act = 'review-changes';
    save.textContent = 'Review changes';
    save.focus({preventScroll:true});
    return true;
  }
  if (result !== false && typeof result !== 'string') return false;
  error.textContent = typeof result === 'string' ? result : 'Could not save this hole. Please try again.';
  error.hidden = false;
  return true;
}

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
  saveLabel = null, nextLabel = null, received = null, onNotOnGreen = null, onPickedUp = null, onAddPenalty = null, onFixShot = null, onAddMissedShot = null, forgot = null, missedShotSub = null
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
  const requiresScore = trackedScoring && (!hasStrokeCount || reviewTrackedScore.requireConfirmation);
  let missed = requiresScore && quickPutting && forgot && strokes ? 'ask' : null, missedClub = forgot?.club || null, clubsOpen = false;
  const asking = () => missed === 'ask' && draft.putts !== null && !grossExplicit && !quickPickedUp;
  const needsScoreConfirmation = () => requiresScore && draft.putts !== null && !asking() && !Number.isInteger(proposedGross());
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
  const puttField = puttEndHtml + '<div data-pc></div>';
  const scorePreview = `<div class="ge-score-preview" aria-live="polite" aria-atomic="true"><span data-next-score-label>Score on save</span><strong data-next-score></strong></div>`;
  const scoreReview = trackedScoring ? `<div class="ge-score-review" hidden>
    <p class="ge-note" data-score-check role="status" hidden></p>
    <div class="ge-links"><button type="button" class="link" data-act="change-actual-score" aria-expanded="false">Change score</button>
    <button type="button" class="btn btn-line" data-act="use-tracked-score" hidden>Confirm tracked total</button></div>
    ${scoreField}</div>` : '';
  // Keep the score picker in the tab order straight after the count. Only
  // optional corrections use the disclosure, never a required confirmation.
  const scoringFields = requiresScore
    ? scoreReview + lengthsAfterScore + scorePreview
    : scorePreview + scoreReview;
  const markerFields = `<div class="ge-markers" role="group" aria-label="Marker to move">
    <button type="button" data-act="ball" aria-describedby="geHint"><span class="ge-ball-key" aria-hidden="true"></span>Move ball</button>
    <button type="button" data-act="pin" aria-describedby="geHint">${icon('flag')}Move pin</button></div>
    <div class="ge-help"><p id="geHint"></p></div>`;
  const gpsButton = offerGpsMark ? '<button type="button" class="btn btn-line ge-locate" data-act="gps">Mark first putt here</button>' : '';
  const saveFooter = `<div class="ge-footer"><p class="ge-note" aria-live="polite" hidden></p><p class="ge-error" role="alert" hidden></p>${requiresScore && quickPutting && forgot && strokes ? missedPairHtml : ''}
    <button type="button" class="btn btn-main wide" data-act="save"></button></div>`;
  // Without a known landing the same picker works without a map or GPS estimate.
  const quickLeave = onNotOnGreen ? '<button type="button" class="btn btn-line pt-leave" data-act="not-on-green">Not on the green yet</button>' :
    '<button type="button" class="btn btn-line sheet-close-words" data-act="close">' + icon('close') + 'Close</button>';
  const quickLinks = (onPickedUp ? '<button type="button" class="link" data-act="picked-up">Picked up</button>' : '') + (onFixShot ? '<button type="button" class="link" data-act="fix-shot">Fix a shot</button>' : '') +
    (onAddPenalty ? '<button type="button" class="link" data-act="penalty">Add a penalty</button>' : '');
  const quickMissed = onAddMissedShot
    ? '<button type="button" class="ge-missed-btn" data-act="add-missed-shot"><span class="ge-missed-copy"><b>Add missed shot</b><small>' + esc(missedShotSub || 'Place the missing approach') + '</small></span><span class="ge-missed-chev" aria-hidden="true">›</span></button>'
    : '';
  const quickGreen = `<div class="ge-first-head pt-head"><h2 class="sheet-title">Putts on the ${ordinal(holeNumber)}</h2>${quickLeave}</div>
    <div class="ge-scroll"><div class="ge-first-body">${puttField}${missed ? missedAskHtml(forgot) : ''}${scoringFields}${quickMissed}<div class="pt-links pf-links">${quickLinks}</div>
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
        ${puttField}${scoreOnly ? scoreField : ''}${scoringFields}${markerFields}
        <details class="ge-details"><summary>More green options</summary>
          <div class="pf-links">${scoreOnly ? '<button type="button" class="link" data-act="clear-putts">Clear putt count</button>' : ''}${moreLinks}</div></details>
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
    beforeDismiss() {
      if (!quickPutting || !nextLabel) return true;
      if (showingScoreChoices && !sheet.reviewChanges) {
        showingScoreChoices = false;
        draw();
        buttons('change-actual-score')?.focus({preventScroll:true});
        return false;
      }
      return (draft.putts !== null || quickPickedUp || grossExplicit) ? confirmPuttDiscard(sheet, holeNumber) : true;
    },
    onClick(action) {
      if (action === 'close') { sheet.close('dismiss'); return; }
      if (sheet.reviewChanges) {
        if (action === 'review-changes') sheet.reviewChanges({...nestedDraft(), putts:quickPickedUp ? beforeEnd : draft.putts});
        return;
      }
      if (action === 'not-on-green' || action === 'fix-shot' || action === 'penalty' || action === 'add-missed-shot') {
        quickLeaving = action;
        sheet.close(action);
        if (action === 'not-on-green') onNotOnGreen?.();
        else if (action === 'fix-shot') onFixShot?.(nestedDraft());
        else if (action === 'add-missed-shot') onAddMissedShot?.(nestedDraft());
        else onAddPenalty?.(nestedDraft());
        return;
      }
      if (action === 'save' && quickPickedUp && onPickedUp) {
        const result = onPickedUp({putts:null});
        if (!greenSaveBlocked(sheet, result, error, save)) sheet.close('saved');
        return;
      }
      if (action === 'picked-up') {
        quickPickedUp = !quickPickedUp;
        if (quickPickedUp) { beforeEnd = draft.putts; draft.putts = null; clearTrackedAcceptance(); }
        draw();
        return;
      }
      if (action === 'missed-clubs') { clubsOpen = !clubsOpen; draw(); return; }
      if (action.startsWith('missed-club:')) { missedClub = action.slice(12); clubsOpen = false; draw(); buttons('missed-clubs')?.focus({preventScroll:true}); return; }
      if (action === 'missed-add') { save.click(); return; }
      if (action === 'missed-save' || action === 'missed-other') {
        missed = 'answered';
        if (action === 'missed-save') { draft.gross = trackedTotal(); grossExplicit = acceptedTrackedTotal = true; }
        draw();
        if (action === 'missed-save') { save.focus({preventScroll:true}); save.click(); } else buttons('other-score')?.focus({preventScroll:true});
        return;
      }
      if (flow.act(action)) return;
      if (action === 'scorecard') { const fields = nestedDraft(); sheet.close('scorecard'); onScorecard?.(fields); return; }
      if (action === 'chip') { const fields = nestedDraft(); sheet.close('chip'); onChip?.(fields); return; }
      if (action === 'save') {
        if (save.disabled) return;
        const fields = changes();
        if (asking()) Object.assign(fields, {gross:strokes + 1 + draft.putts, grossExplicit:true, grossChanged:true, forgot:{club:missedClub}});
        if (completed && !fields.grossChanged && !fields.puttsChanged && !fields.ballChanged && !fields.pinChanged && !fields.paceChanged && !fields.firstPuttChanged && !fields.puttDistancesChanged) { sheet.close('dismiss'); return; }
        if (!trackedScoring && !scoreOnly && !completed && !hasStrokeCount && draft.putts !== null) {
          const next = nestedDraft(); sheet.close('scorecard'); onScorecard?.(next); return;
        }
        const result = onSave(fields);
        if (greenSaveBlocked(sheet, result, error, save)) return;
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
        if (find('.ge-details')) find('.ge-details').open = true;
        draw();
        buttons('ball')?.focus({preventScroll:true});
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
      else if (action === 'undo-end') {
        draft.putts = beforeEnd;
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
  if (requiresScore) sheet.layer.classList.add('ge-confirm-score');
  if (focusPutting) sheet.layer.classList.add('focus-putting');
  const find = selector => sheet.body.querySelector(selector);
  const buttons = name => find('[data-act="' + name + '"]');
  const map = find('.ge-map'), save = buttons('save'), error = find('.ge-error');
  const dialog = sheet.layer.querySelector('[role="dialog"]');
  const flow = puttPicker(sheet.body, {draft, unit, optional:scoreOnly,
    saveDetails:() => quickPutting && nextLabel ? {
      saveButton:save,
      breakdown:(hasStrokeCount ? plural(strokes, 'tracked stroke') + ' + ' : '') + plural(draft.putts, 'putt')
    } : null,
    changed(countChanged) {
    if (countChanged) {
      clearTrackedAcceptance();
      if (missed) missed = 'ask';
      if (draft.putts === 0 && canEditPin) marker = 'pin';
    }
    error.hidden = true;
    draw();
  }});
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
    if (sheet.reviewChanges) return;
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
    const ended = quickPickedUp;
    drawPuttEnd(sheet.body, quickPickedUp ? 'Picked up' : '', '');
    flow.draw(ended);
    const pinNoteEl = find('[data-pin-note]');
    if (pinNoteEl) pinNoteEl.hidden = !!draft.pin;
    const total = proposedGross();
    if (trackedScoring) {
      const expected = trackedTotal(), check = needsScoreConfirmation();
      const panel = find('.ge-score-review'), correction = buttons('change-actual-score'), confirm = buttons('use-tracked-score');
      panel.hidden = draft.putts === null;
      find('[data-score-check]').hidden = !check;
      find('[data-score-check]').textContent = hasStrokeCount
        ? plural(strokes, 'tracked stroke') + ' + ' + plural(draft.putts, 'putt')
        : 'No shots tracked. Include your putts.';
      confirm.hidden = !check || !hasStrokeCount || showingScoreChoices || expected > 99;
      confirm.textContent = 'Confirm ' + expected;
      correction.hidden = requiresScore;
      correction.textContent = showingScoreChoices ? 'Hide scores' : 'Change score';
      correction.setAttribute('aria-expanded', String(requiresScore || showingScoreChoices));
      find('.ge-gross').hidden = !(requiresScore || showingScoreChoices);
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
      error.textContent = otherScoreInvalid ? 'Enter a whole score from 1 to 99.' : exceedsGross ? (scoreControls ? 'Choose a score of ' + (draft.putts + 1) + ' or more, or change the putts.' :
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
    if (needsScoreConfirmation()) save.textContent = 'Choose a hole score';
    flow.showMeasurements(!save.disabled);
    if (completed && dirty && !save.disabled) save.textContent = 'Save changes';
    save.hidden = completed && !dirty;
    if (quickPutting) {
      // release 2: "Score for the hole", the saveLabel once a score is ready, and Picked up
      const label = find('[data-next-score-label]');
      if (label) label.textContent = 'Score for the hole';
      if (buttons('picked-up')) buttons('picked-up').hidden = ended;
      const readyGross = Number.isInteger(total) ? total : trackedTotal();
      const direct = !!nextLabel && !save.disabled && !quickPickedUp && draft.putts !== null && Number.isInteger(readyGross);
      save.classList.toggle('pt-ready', direct);
      if (quickPickedUp) {
        find('.ge-score-preview').hidden = false;
        find('[data-next-score]').textContent = 'Picked up';
        save.disabled = false; save.hidden = false;
        save.textContent = saveLabel ? saveLabel.replace('SCORE', 'pick-up') : 'Save hole · picked up';
        note.hidden = true; error.hidden = true;
      } else if (direct) save.innerHTML = puttSaveMarkup(readyGross, scoringPar, received, nextLabel);
      else if (saveLabel && !save.disabled && /^Save (\d|score only)/.test(save.textContent)) save.textContent = saveLabel.replace('SCORE', String(Number.isInteger(total) ? total : strokes + draft.putts));
    }
    if (missed) {
      const ask = asking();
      
      if (find('.ge-missed-btn')) find('.ge-missed-btn').hidden = ask;
      if (ask) {
        find('.ge-score-review').hidden = find('.ge-score-preview').hidden = true;
        note.hidden = error.hidden = true;
        save.disabled = false;
      }
      drawMissedAsk(sheet, save, {show:ask, forgot, before:plural(strokes, 'shot'), putts:draft.putts, tracked:trackedTotal(), club:missedClub, open:clubsOpen, par:scoringPar});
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
    if (event.key !== 'Tab' || event.target.closest('dialog[open]')) return;
    const controls = [...dialog.querySelectorAll('button:enabled,input:enabled,a[href],summary')].filter(el => !el.closest('[inert]') && el.getClientRects().length);
    if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls.at(-1)?.focus(); }
    else if (!event.shiftKey && document.activeElement === controls.at(-1)) { event.preventDefault(); controls[0]?.focus(); }
  });
  if (quickPutting) find('.ge-details')?.addEventListener('toggle', draw);
  draw();
  const control = quickPutting ? find('.sheet-title') : marker && buttons(marker);
  if (quickPutting) control.tabIndex = -1;
  const firstControl = control && !control.disabled ? control : buttons('close');
  firstControl.focus({preventScroll:true});
  return sheet;
}

// An active tracked hole stages the two positions and the score together.
// The count, optional distances and the destination stay together until one explicit Save.
export function openPuttingGreen({
  holeNumber, scoringPar, ball, pin = null, strokes, swings = null, putts = null, unit = 'yd', firstPuttFt = null, puttDistancesFt = null,
  opener, onTrail = null, onExpand = null, pinForThird, requireScoreCheck = false, focusPutting = false, onSave, onClose, resumeDraft = null,
  saveLabel = null, nextLabel = null, onNotOnGreen = null, onPickedUp = null, onAddPenalty = null, onFixShot = null, onAddMissedShot = null, missedShotSub = null, received = null, forgot = null
}) {
  const title = 'Putts on the ' + ordinal(holeNumber);
  const scoreCheck = requireScoreCheck || !strokes;
  // 45.12.88: the count looks one short. Ask, with a best guess, instead of asking for a number. 'ask' until he answers.
  let missed = scoreCheck && forgot && strokes ? 'ask' : null, missedClub = forgot?.club || null, clubsOpen = false;
  const beforePutts = Number.isInteger(swings) && strokes > swings
    ? plural(swings,'swing') + ' + ' + plural(strokes-swings,'penalty','penalties')
    : plural(strokes,'shot');
  const storedFirstPutt = cleanFirstPuttFt(firstPuttFt);
  const storedPuttDistances = cleanPuttDistancesFt(puttDistancesFt);
  const draft = {ball, pin, putts, firstPuttFt:storedFirstPutt, puttDistancesFt:storedPuttDistances, ...resumeDraft};
  let pickedUp = false, moreOpen = false, expanded = false, beforeEnd = null;
  const askHtml = missed ? missedAskHtml(forgot) : '';
  const review = scoreCheck ? askHtml + `<div class="pg-review" hidden>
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
    onNotOnGreen ? more('not-on-green', 'Not on the green yet') : more('close', 'Close')
  ].join('');
  // 45.12.93: the screen opens by itself as he walks over the green, so the way out is in sight until a count is chosen.
  const offGreen = onNotOnGreen ? '<button type="button" class="pt-off-green" data-act="not-on-green">Not on the green yet</button>' : '';
  const html = `<div class="pg-scroll pt-strip-body">
    <h2 class="sheet-title pf-hide" tabindex="-1">${title}</h2>
    <div class="pt-summary">
      <div class="pt-breakdown">${icon('tee')}<span data-breakdown aria-live="polite"></span></div>
      <button type="button" class="pt-edit" data-act="toggle-more" aria-expanded="false" aria-controls="ptMoreTray">${icon('edit')}Edit shots</button>
      <button type="button" class="pt-map-size" data-act="toggle-green" aria-expanded="false" aria-label="Expand green">${icon('expand')}</button>
    </div>
    <div class="pt-more-tray" id="ptMoreTray" hidden>${moreItems}</div>
    ${puttEndHtml}
    <div class="pg-scoring">${review}<div data-pc></div>${scoreCheck ? lengthsAfterScore : ''}</div>
    ${offGreen}
  </div>
  <div class="ge-footer pt-strip-footer"><p class="ge-error" role="alert" hidden></p>${missed ? missedPairHtml : ''}
    <div class="pt-save-row"><button type="button" class="btn btn-main wide" data-act="save"></button></div>
  </div>`;
  let leaving = null;
  let releaseMapSpace;
  function setExpanded(value) {
    expanded = value;
    sheet.layer.classList.toggle('pt-expanded', expanded);
    onExpand?.(expanded);
    const toggle = control('toggle-green');
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Back to putts' : 'Expand green');
    toggle.innerHTML = expanded ? icon('up') + 'Back to putts' : icon('expand');
  }
  const sheet = openSheet({name:'putting-green', label:title, scrim:false, html,
    beforeDismiss() {
      if (expanded && !sheet.reviewChanges) {
        setExpanded(false);
        control('toggle-green').focus({preventScroll:true});
        return false;
      }
      if (moreOpen && !sheet.reviewChanges) {
        moreOpen = false;
        draw();
        control('toggle-more').focus({preventScroll:true});
        return false;
      }
      return nextLabel && (draft.putts !== null || pickedUp) ? confirmPuttDiscard(sheet, holeNumber) : true;
    },
    onClick(action) {
      if (action === 'close') { sheet.close('dismiss'); return; }
      if (sheet.reviewChanges) {
        if (action === 'review-changes') sheet.reviewChanges({...draft, putts:pickedUp ? beforeEnd : draft.putts});
        return;
      }
      if (action === 'toggle-green') {
        setExpanded(!expanded);
        return;
      }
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
        else onAddPenalty?.({...draft});
        return;
      }
      if (action === 'save' && pickedUp && onPickedUp) {
        const result = onPickedUp({putts:null});
        if (!greenSaveBlocked(sheet, result, error, control('save'))) sheet.close('saved');
        return;
      }
      if (action === 'save' || action === 'position') {
        const gross = action === 'save' && onGreen(holeNumber, draft.ball) ? proposedScore() : null;
        const firstPuttChanged = draft.putts !== 0 && draft.firstPuttFt !== storedFirstPutt;
        const syncedDistances = syncPuttArray(draft, draft.putts);
        const puttDistancesChanged = !sameDistances(syncedDistances, storedPuttDistances);
        const result = onSave({ball:draft.ball, pin:draft.pin, ballChanged:!samePoint(ball, draft.ball),
          pinChanged:!samePoint(pin, draft.pin), putts:gross === null ? null : draft.putts, gross,
          ...(gross !== null && asking() ? {forgot:{club:missedClub}} : {}),
          firstPuttChanged, ...(firstPuttChanged ? {firstPuttFt:draft.firstPuttFt} : {}),
          puttDistancesChanged, ...(puttDistancesChanged ? {puttDistancesFt:syncedDistances} : {})});
        if (!greenSaveBlocked(sheet, result, error, control('save'))) sheet.close('saved');
        return;
      }
      error.hidden = true;
      if (action === 'missed-clubs') { clubsOpen = !clubsOpen; draw(); return; }
      if (action.startsWith('missed-club:')) { missedClub = action.slice(12); clubsOpen = false; draw(); control('missed-clubs')?.focus({preventScroll:true}); return; }
      if (action === 'missed-add') { control('save').click(); return; }
      if (action === 'missed-save' || action === 'missed-other') {
        missed = 'answered';
        if (action === 'missed-save') actual.value = String(strokes + draft.putts);
        draw();
        if (action === 'missed-save') { control('save').focus({preventScroll:true}); control('save').click(); } else actual.focus({preventScroll:true});
        return;
      }
      if (flow.act(action)) return;
      if (action === 'tracked') actual.value = String(strokes + draft.putts);
      else if (action === 'picked-up') {
        beforeEnd = draft.putts;
        pickedUp = true;
        draft.putts = null;
        moreOpen = false;
      } else if (action === 'undo-end') {
        pickedUp = false;
        draft.putts = beforeEnd;
      }
      draw();
    },
    onClose(reason) {
      releaseMapSpace?.();
      if (expanded) onExpand?.(false);
      if (reason !== 'replaced' && !leaving && opener?.isConnected) opener.focus({preventScroll:true});
      onClose?.(reason);
    }
  });
  sheet.layer.classList.add('pt-sheet', 'pt-strip-sheet');
  // On a tracked green the exit and optional lengths can share a row.
  // A missed-shot or score check still needs its separate confirmation.
  const keepHint = !!onNotOnGreen && !scoreCheck;
  if (keepHint) sheet.layer.classList.add('pt-steady');
  if (focusPutting) sheet.layer.classList.add('focus-putting');
  // The phone map and the sheet live in separate trees. Reserve just their
  // overlap, including the safe-area inset and any changes to the putt form.
  const map = document.getElementById('first43');
  const frame = map?.shadowRoot?.getElementById('box');
  if (frame) {
    const panel = sheet.body.parentElement;
    const observer = new ResizeObserver(() => {
      const cover = Math.max(0, Math.ceil(frame.getBoundingClientRect().bottom - panel.getBoundingClientRect().top));
      map.style.setProperty('--putting-cover', cover + 'px');
    });
    observer.observe(panel, {box:'border-box'});
    observer.observe(sheet.layer);
    releaseMapSpace = () => {
      observer.disconnect();
      map.style.removeProperty('--putting-cover');
    };
  }
  const find = selector => sheet.body.querySelector(selector);
  const control = action => find('[data-act="' + action + '"]');
  const actual = find('[data-actual]'), error = find('.ge-error');
  const flow = puttPicker(sheet.body, {draft, unit, keepHint,
    saveDetails:() => nextLabel ? {saveButton:control('save'), breakdown:find('[data-breakdown]').textContent} : null,
    changed(countChanged) {
    if (countChanged && actual) actual.value = '';
    if (countChanged && missed) missed = 'ask';
    error.hidden = true;
    moreOpen = false;
    draw();
  }});
  const asking = () => missed === 'ask' && draft.putts !== null && !pickedUp;
  function proposedScore() {
    if (draft.putts === null) return null;
    if (asking()) return strokes + 1 + draft.putts;
    const gross = scoreCheck ? actual.valueAsNumber : strokes + draft.putts;
    return Number.isInteger(gross) && gross > draft.putts && gross <= 99 ? gross : null;
  }
  function draw() {
    if (sheet.reviewChanges) return;
    const onSurface = onGreen(holeNumber, draft.ball);
    const ballChanged = !samePoint(ball, draft.ball), pinChanged = !samePoint(pin, draft.pin);
    const positionsChanged = ballChanged || pinChanged;
    const moreTray = find('#ptMoreTray');
    const moreBtn = control('toggle-more');
    if (moreTray) moreTray.hidden = !moreOpen;
    if (moreBtn) moreBtn.setAttribute('aria-expanded', String(moreOpen));
    const ended = pickedUp || draft.putts === 0;
    drawPuttEnd(sheet.body, pickedUp ? 'Picked up' : '', Number.isInteger(received) ? '0 points' : 'No score');
    find('.pg-scoring').hidden = !onSurface || pickedUp;
    flow.draw(pickedUp);
    const offGreenBtn = find('.pt-off-green');
    if (offGreenBtn) offGreenBtn.hidden = moreOpen || pickedUp || draft.putts !== null;
    control('picked-up')?.setAttribute('aria-pressed', String(pickedUp));
    const status = find('[data-breakdown]');
    status.textContent = draft.putts === null ? beforePutts + ' tracked' :
      plural(strokes, strokes > swings && Number.isInteger(swings) ? 'stroke' : 'shot') + ' + ' + plural(draft.putts, 'putt');
    // The rings on the painted green follow the answers.
    onTrail?.(ended ? [] : (draft.puttDistancesFt || []).slice(1, draft.putts || 1).filter(Number.isFinite));
    if (scoreCheck) {
      find('.pg-review').hidden = pickedUp || draft.putts === null || asking();
      const tracked = strokes + (draft.putts ?? 0);
      const ask = find('.pg-missed');
      if (ask) {
        control('save').hidden = false;
        drawMissedAsk(sheet, control('save'), {show:asking(), forgot, before:beforePutts, putts:draft.putts, tracked, club:missedClub, open:clubsOpen, par:scoringPar});
      }
      find('[data-check-why]').textContent = strokes ? 'Check the score. You tracked ' + beforePutts + ' before the green.' : 'No shots were tracked. Enter the score you played.';
      control('tracked').hidden = !strokes || tracked > 99;
      control('tracked').textContent = 'Use ' + tracked;
      actual.min = String((draft.putts ?? 0) + 1);
    }
    const gross = onSurface ? proposedScore() : null;
    const scoring = onSurface && !pickedUp && draft.putts !== null;
    const save = control('save');
    const ready = (pickedUp && onPickedUp) || (scoring && gross !== null);
    flow.showMeasurements(ready);
    save.classList.toggle('pt-ready', !!ready);
    save.disabled = !ready && (scoring || !positionsChanged);
    if (!ready) {
      save.textContent = scoring ? 'Check hole score' : ballChanged ? (pinChanged ? 'Save landing and pin' : 'Save landing') :
        pinChanged ? 'Set pin' : 'Choose your putts';
      return;
    }
    if (asking()) return;
    save.innerHTML = puttSaveMarkup(gross, scoringPar, received, nextLabel, pickedUp);
  }
  if (actual) actual.addEventListener('input', draw);
  draw();
  find('.sheet-title').focus({preventScroll:true});
  return sheet;
}

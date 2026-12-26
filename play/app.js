import {openReview20} from './shot-review.js?v=ux-r451317r1';
let pendingReview20=null;
import {plannerHazard} from './planner-hazard.js?v=ux-r451317r1';
import {loadGreenSlope, drawGreenSlice3D, drawElevationSlice, computeApproachZones} from './green-slope.js?v=ux-r451317r1';
import {createShotTracer} from './shot-tracer.js?v=ux-r451317r1';
import {computeDecadeTee, computeDecadeApproach} from './decade-tee.js?v=ux-r451317r1';
import './guide/terrain/hole-ranges.js?v=ux-r451317r1';
import {calculateHandicap, formatIndex, teeRating, validAllowance, validIndex} from './whs.js?v=ux-r451317r1';
import {openHomeSetup, setupTracking} from './home-setup.js?v=ux-r451317r1';
import {courseDefaults, TEE_COLORS, teeName, defaultCardForTee, resolveRoundCard, scoringCard, teeChoices, teeOffCardNote} from './tee-cards.js?v=ux-r451317r1';
import {handicapText, roundCardHole} from './round-card.js?v=ux-r451317r1';
import {openTeeEditor} from './tee-editor.js?v=ux-r451317r1';
import {openPuttLengths} from './putt-lengths.js?v=ux-r451317r1';
import {openGreenEditor, openPuttingGreen, pinSheetOrigins, puttLengths} from './green-editor.js?v=ux-r451317r1';
import {showShotAids, holeFeatures, featureName, viewName, showMapTools} from './trial-view.js?v=ux-r451317r1';
import {HOLES, closestBoundaryPoint, renderMap, redrawMap, leavePlayMaps, clearSatelliteCache, distanceYards, greenDistanceArcs, lieAt, onGreen, greenEdgesOnLine, recordedPuttStart, zoomLevel, terrainRotated, resetTerrainOrbit, setTerrainFlyoverPose, resetZoom, zoomBy, frameView, screenOf, terrainViewFrame} from './map.js?v=ux-r451317r1';
import {getSatelliteStatus, getGoogleTilesKey, clearGoogleTilesKey, testGoogleKey} from './satellite-provider.js?v=ux-r451317r1';
import {createRoundBook, roundProgress, playOrder, holeDone, holeStatus, competitionInPlay} from './rounds-book.js?v=ux-r451317r1';
import {createBag} from './bag.js?v=ux-r451317r1';
import {createTeeDetector, createGolfLocation, createStopWatch, createTeeLocationHandoff, fixAwayFromHole, positionOnHole, awayFromCourse, farWords} from './golf-location.js?v=ux-r451317r1';
import {createSheets, undoDeleteLabel} from './sheets.js?v=ux-r451317r1';
import {HOLE_NUMBERS, FRONT_NINE, BACK_NINE, isFrontNine, hasPlayViews, isPar3Trial, hasClubPatterns, isPilotHole, yardageHazards, ordinal, activeTee, setActiveTee, teeReference, teeTrusted, teeAssumed, teeTag, teeMark, markTee, removeTeeMark, restoreTeeMark, metresBetween, onHoleMap, marksText, unmarkedTees} from './course.js?v=ux-r451317r1';
import {$, esc, icon, openSheet, closeSheet, sheetOpen, sheetLayer, ask, toast, dismissToast, scoreName, plural, yardsIn, dayText} from './ui.js?v=ux-r451317r1';
import {renderHome, updateHomeWeather, previewHtml, VERSION} from './home.js?v=ux-r451317r1';
import {renderRoundSetup} from './round-setup.js?v=ux-r451317r1';
import {renderImprove, jobNow, jobOfRound} from './improve.js?v=ux-r451317r1';
import {testCase,deviceStorage, phoneTrialHole, memoryStorage, clubhouseTrial, approachTrial, studioTrial} from './device-storage.js?v=ux-r451317r1';
import {activePlayer, guestSession, BACKUP_KEYS, BAG_KEY, BOOK_KEY, COURSE_KEYS, ELITE_PRACTICE_KEY, MEMBER_KEY, PREFS_KEY, playerStorage, PROFILE_KEY, updatePlayer, withProfileChange} from './player-store.js?v=ux-r451317r1';
import {earlierRoundRecovery} from './earlier-rounds.js?v=ux-r451317r1';
import {backupDrills, backupFileName, readPlayerBackup, restorePlayerBackup, reviewBackup, reviewContents} from './player-backup.js?v=ux-r451317r1';
import {createPreviewLocation} from './preview-location.js?v=ux-r451317r1';
import {renderHoleReplay} from './hole-replay.js?v=ux-r451317r1';
import {reviewPrompt} from './evidence16.js?v=ux-r451317r1';
import {renderBagTrial,showFinishComparison} from './bag-trial.js?v=ux-r451317r1';
import {quickEntry, latestTaggedRound, nextCarryPrompt, offerSavedClubs} from './bag-journey.js?v=ux-r451317r1';
import {chooseBag, renderBag, renderClub, bagSeed, primeSeed} from './bagview.js?v=ux-r451317r1';
import {renderRounds, renderRound, renderStats, renderGained, renderHow, renderApproach, renderSampleGaps} from './lookback.js?v=ux-r451317r1';
import {holeMiniSvg, renderRoundStory} from './round-story.js?v=ux-r451317r1';
import {renderCalmDistances} from './calm-distances.js?v=ux-r451317r1';
import {teeGainZone, jobArea, MIN_GAIN_ZONE_SHOTS, renderGainZonePage, gainBarHtml, GAIN_AREA_NAME, holeTeeHistory, teeShotAims, teeShotEvidence, ON_AIM_YD} from './gain-zone.js?v=ux-r451317r1';
import {createCourseProfile, personalClubReferences} from './course-profile.js?v=ux-r451317r1';
import {clubPatterns} from './iron-pattern-data.js?v=ux-r451317r1';
import {renderClubPattern} from './iron-pattern-view.js?v=ux-r451317r1';
import {roundSheetHtml, recapHtml, recapTitle, cardHtml, cardPageHtml, fullCardHtml, finishHtml, draftFor, bagSheetHtml, statsSheetHtml} from './roundviews.js?v=ux-r451317r1';
import {approachBands, roundFacts, holeFacts, statsFor, setHandicapSource, handicapFor, strokesOn as shotsReceived, validTarget, targetRef} from './facts.js?v=ux-r451317r1';
import {fetchWind, WEATHER_STEP, windText, playsLike, bearingDeg, compass, REFERENCE_TEMP_C, groundComplete, groundState, whenGroundComplete, crosswind} from './wind.js?v=ux-r451317r1';
import {estimatedTee, teeEstimateLabel} from './round.js?v=ux-r451317r1';
import {ensureSurveyGround} from './survey-ground.js?v=ux-r451317r1';
import {weatherAppearance, windIcon, temperatureIcon, elevationIcon, changeMark} from './weather-icons.js?v=ux-r451317r1';
import {teePlanSheetHtml} from './tee-plan-sheet.js?v=ux-r451317r1';
import {teePlan, boundaries, moveBoundary, plannedTotalYd, hazardOnRoll, classify as planLie} from './teeplan.js?v=ux-r451317r1';
import {groundLegAction, groundPlanRows} from './ground-legs.js?v=ux-r451317r1';
import {targetCrosshair, targetStripHtml, compactTargetHtml, caddieAimRow, caddieLineHtml, aimLineButton, fitTargetStrip, banterLine, BANTER_FROM_YARDS, ownTargetHtml, crossNoteHtml} from './target-strip.js?v=ux-r451317r1';
import {caddieCardHtml, conditionsLine, clubWords, betweenClubsHtml, crosswindText, planBasisHtml, clubBasisLabel, distanceBasisText, closeCallText, planModelText, holePlanWords} from './caddie-card.js?v=ux-r451317r1';
import {holeName, metaLine, centreWords, actionLines, playsWords, gpsWarning, alertIcon, fitText} from './glance-hud.js?v=ux-r451317r1';
import {firstScreenEngine, firstScreenLib, caddie, caddieOrigin, groundMeasurementAim, asPlayed, playsFactor, nextLegs, nextClub, scoreAt, greenZones, targetShotPattern, caddieShotPattern, chipOut, treeOnLine, greenChance} from './caddie.js?v=ux-r451317r1';
// Release 2 "Thumb": new behaviour lives in modules owned by other packages; app.js only calls them (release2-plan 5a).
import {createStrip, familyWord} from './strip.js?v=ux-r451317r1';
import {openViewSheet} from './view-sheet.js?v=ux-r451317r1';
import {openFixShot, openForgotShot} from './fix-sheet.js?v=ux-r451317r1';
import {liveAdvice, nextAdvice, scoringControls} from './comfort.js?v=ux-r451317r1';
import {renderFirstRun} from './first-run.js?v=ux-r451317r1';
import {honoursFor} from './honours.js?v=ux-r451317r1';
import {estimateForgottenStart} from './shot-estimate.js?v=ux-r451317r1';
// Release 3 "Belong": new behaviour lives in modules owned by packages B, C and D; app.js only calls them (release3-plan 5a).
import {readTextSize, setTextSize, readLook, setLook, zoomSupported, applyLooks} from './looks.js?v=ux-r451317r1';
import {canSpeak, say, canBuzz, buzz} from './phone-feedback.js?v=ux-r451317r1';
import {makeShareCard, shareCard} from './share-card.js?v=ux-r451317r1';
import {renderClubsLater} from './clubs-later.js?v=ux-r451317r1';
import {renderMakeItYours} from './make-it-yours.js?v=ux-r451317r1';
import {renderCourse, renderYardagePage} from './course-pages.js?v=ux-r451317r1';
// Modules that already exist and gain exports in release 3 are also read through a namespace (the same module instance),
// so a missing export is undefined, not a load error, while its owner is still writing it. Called with ?.() below.
import * as honoursR3 from './honours.js?v=ux-r451317r1';
import * as viewsR3 from './roundviews.js?v=ux-r451317r1';
import * as storyFactsR3 from './story-facts.js?v=ux-r451317r1';

// Release 2: the strip (play/strip.js) draws the bar. No timers: it stays until the golfer's next action (plan item 2).
// Created first, so render() can ask what it shows however early it runs. The hooks only run when a strip is shown or hidden.
const strip = createStrip(() => $('undoBar'), {
  beforeShow() {
    const bar = $('undoBar'), host = document.querySelector('dialog[open]') || document.body;
    if (bar.parentElement !== host) host.append(bar);
    bar.classList.toggle('in-sheet', host !== document.body);
  },
  afterShow(spec) {
    // Release 3 (J12-2, D18): the running score on the map goes with the "changed" strip only.
    if (spec?.kind !== 'changed') hideRunningScore();
    $('undoBar').hidden = false; barStamp = round.changes; barHole = n();
    // One card at a time: an offer already on the map makes way for the bar.
    if (route === 'play' && document.querySelector('#mapCards .tee-bar')) $('mapCards').innerHTML = '';
    placeBar();
  },
  afterHide() { setBarHeight('0px'); hideRunningScore(); },
  leave() { hideBar(); }
});

const all = q => Array.from(document.querySelectorAll(q));
for (const el of all('[data-icon]')) el.innerHTML = icon(el.dataset.icon);
// Release 2 boot: ids the robot contract names stay in the DOM, hidden (plan 1.7). The rail's View opens a sheet now,
// and the first-hole tip names it. The arrow beside the gold button and the Caddie rail button are gone (items 1, 4).
{
  $('focusViews')?.removeAttribute('aria-controls');
  const tip = $('hole1Tip')?.querySelector('span');
  if (tip) tip.innerHTML = tip.innerHTML.replace('Open <b>Plan</b> for 3D &amp; Flyover', 'Open <b>View</b> for 3D and Fly over');
  if ($('focusCaddie')) $('focusCaddie').hidden = true;
  $('trackClubBtn').hidden = true;
}
// Release 3 boot: the phone's text size and look (play/looks.js; the shells' head line has already set them before first
// paint, this keeps them in step), and the rail's "Say it" button, hidden until the golfer turns "Say the distance" on.
applyLooks();
{
  // J12-2 (D18): "After 2 holes · 9 · +1", top left on the map, only beside the "The 2nd changed" strip.
  const plate = document.createElement('div');
  plate.id = 'runningScore'; plate.className = 'running-score'; plate.hidden = true;
  plate.setAttribute('role', 'status');
  $('mapWrap').append(plate);
}
// Say it removed; Buzz (D5) only when turned on and the phone can.
const sayItOn = () => false;
function buzzIfOn() { if (prefs.buzz === true && canBuzz()) buzz(40); }
function sayLine() {
  const mode = $('hudNums').dataset.mode, centre = $('centre').textContent.trim();
  if (!['three', 'tee', 'card'].includes(mode) || !/^\d+$/.test(centre)) return '';
  const tee = teeName((lookingAround() ? book.active?.state.tee : round.state.tee) || 'white').toLowerCase();
  const from = lookingAround() || mode === 'tee' ? ', from the ' + tee + ' tee' : mode === 'card' ? ', from the card' : '';
  return centre + ' ' + (unit === 'm' ? 'metres' : 'yards') + ' ' + (pinAt() ? 'to the pin' : 'to the middle') + from;
}
let sayNoteTimer = 0;
function sayDistance() {
  const line = sayLine(), btn = $('focusSay');
  if (!line || !sayItOn()) return;
  say(line);
  let note = $('sayNote');
  if (!note) { note = document.createElement('div'); note.id = 'sayNote'; note.className = 'say-note'; note.setAttribute('aria-hidden', 'true'); $('mapWrap').append(note); }
  note.textContent = '“' + line + '”';
  const box = $('mapWrap').getBoundingClientRect(), r = btn.getBoundingClientRect();
  note.style.setProperty('--say-note-b', Math.max(8, Math.round(box.bottom - r.bottom + 6)) + 'px');
  note.hidden = false; btn.setAttribute('aria-pressed', 'true');
  clearTimeout(sayNoteTimer);
  sayNoteTimer = setTimeout(() => { note.hidden = true; btn.setAttribute('aria-pressed', 'false'); }, 3500);
}
function hideRunningScore() { const plate = $('runningScore'); if (plate && !plate.hidden) { plate.hidden = true; plate.innerHTML = ''; } }
function showRunningScore() {
  const plate = $('runningScore');
  if (!plate || route !== 'play' || book.isEditing || preview()) return;
  const pg = roundProgress(round.state);
  if (!pg.scored) { hideRunningScore(); return; }
  const par = pg.toPar == null ? '' : pg.toPar === 0 ? 'Level' : pg.toPar > 0 ? '+' + pg.toPar : '−' + Math.abs(pg.toPar);
  const head = 'After ' + plural(pg.scored, 'hole') + (pg.pickedUp ? ' · ' + pg.pickedUp + ' picked up' : '');
  plate.innerHTML = '<span>' + esc(head) + '</span><b>' + esc([pg.gross, par].filter(v => v !== '').join(' · ')) + '</b>';
  plate.setAttribute('aria-label', head + ': ' + pg.gross + (par ? ', ' + (par === 'Level' ? 'level par' : par) : ''));
  plate.hidden = false;
}
// Release 1 "Glance": the header parts the shell does not carry are made here, once, and four nodes are put in
// reading order (band, tile, name, meta line, distances, status row, warning). Look only: no id or handler changes.
{
  const hudEl = document.getElementById('hud'), numsEl = document.getElementById('hudNums'), row = hudEl.querySelector('.hud-row');
  const name = document.createElement('b');
  name.id = 'hudName'; name.className = 'hud-name';
  numsEl.before(name, document.getElementById('hudPar'));
  const plays = document.createElement('p');
  plays.id = 'hudPlays'; plays.className = 'hud-plays'; plays.hidden = true;
  row.append(plays);
  const warn = document.createElement('p');
  warn.id = 'hudWarn'; warn.className = 'warn hud-warn'; warn.hidden = true;
  row.after(warn);
  // The competition band: the same button, first in the header, with the words spelled out.
  const band = document.getElementById('countChip');
  band.innerHTML = '<span>' + icon('lock') + '<b>Competition</b><em> · distances and score only</em></span><u>Rules</u>';
  hudEl.prepend(band);
  // The header now changes height with its state (band, plays pill, amber banner): sheets placed under it read --hud-h,
  // so it follows the header at once rather than only when a sheet opens. 0 when the hole screen is hidden, as before.
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => document.body.style.setProperty('--hud-h', hudEl.offsetHeight + 'px')).observe(hudEl);
  // The shell's view-menu titles start with "▶", which the app's face does not have: the words alone (display text only).
  for (const b of document.querySelectorAll('#liveViewTools .vt-copy b')) if (b.textContent.startsWith('▶')) b.textContent = b.textContent.replace(/^▶\s*/, '');
}

let roundSaveStatusQueued = false, leaveWarningOn = false;
let lastBookWrite = null; // Release 2 item 8 (D16): the time of the last successful write of the round book in this session.
const phonePreview = phoneTrialHole();
const entryParams = new URLSearchParams(location.search);
let previewMapFocus = entryParams.get('layout') !== 'standard';
let focusViewsOpen = false;
let provisionalAsked = ''; // Release 2 (D4): the provisional the strip has already asked about.
let shownSurface = ''; // 42.0.1: the map surface render() last drew ('map', 'satellite', 'lidar', ...), for the View sheet.
let liveHeight = null; // 42.0.1: the live 3D view's "Height 1×" button on the map (made on first use by syncLiveHeight).
const puttsLatch = new Set(); // Release 2 (D7): putts sheets already raised, by round:hole:shot count.
let ringsAuto = true; // Release 2 item 5: today's automatic distance-rings rule, as render() last worked it out.
let rangefinderOpen = null;
let mapTask91=null;
const mapTaskTitles91={numbers:'Big numbers',tracer:'Shot tracer',flyover:'Flyover'};
// Tracking the next stroke can finish the previous one in the same tap.
// Only replay a recorded line, never a pending shot or the current GPS fix.
function lastTracerShot11(){
 if(!round.state.tracking)return null;
 return round.hole().shots.findLast(s=>s.pos&&s.end&&!isSame(s.pos,s.end))||null;
}
function closeMapTask91(redraw=true){
 const task=mapTask91;
 if(!task)return;
 mapTask91=null;
 $('playPage').removeAttribute('data-task91');
 $('taskHead91')?.remove();
 stopHole1Flyover(true);
 activeTracer=null;gainZoneOn=task.zone;rangefinderOpen=task.numbers;
 view=task.view;
 if(redraw){render();queueMicrotask(()=>{$('first43')?.focus({preventScroll:true})})}
}
function openMapTask91(kind,identity,aim){
 if(!Object.hasOwn(mapTaskTitles91,kind)||mapTask91||pending||sheetOpen()||firstShotPanel||planOpen||book.isEditing||previewSession)return;
 if(kind!=='numbers'&&(roundCounts()||simpleViewOn()||!hasPlayViews(n())))return;
 const recorded=kind==='tracer'?lastTracerShot11():null;
 const title=recorded?'Replay last shot':mapTaskTitles91[kind];
 mapTask91={identity,kind,view,zone:gainZoneOn,numbers:rangefinderOpen};
 const header=document.createElement('header');
 header.id='taskHead91';
 const back=kind==='numbers'
  ? '<button type="button" aria-label="Back">'+rfIcon('back')+'</button>'
  : '<button type="button">'+icon('left')+' Back</button>';
 header.innerHTML=back+'<div><strong>'+title+'</strong><small>Hole '+n()+' · Par '+cardHole().par+'</small></div>'+
  (kind==='numbers'?'<span id="rfMode"></span>':'');
 header.firstElementChild.onclick=()=>closeMapTask91();
 const page=$('playPage');
 page.prepend(header);page.dataset.task91=kind;
 rangefinderOpen=kind==='numbers';gainZoneOn=false;
 if(kind==='tracer'||kind==='flyover'){
  const play=()=>kind==='tracer'?launchHole1Tracer(aim,recorded):startHole1Flyover();
  const replay=document.createElement('button');replay.type='button';replay.textContent='Replay';
  replay.onclick=()=>{
   if(kind==='flyover'&&hole1Flyover?.state==='playing')stopHole1Flyover(true,true);
   else play()
  };header.append(replay);
  view='map';
  play()
 }else render();
 queueMicrotask(()=>header.firstElementChild.focus({preventScroll:true}))
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&mapTask91&&!sheetOpen()&&!document.querySelector('dialog[open]')){e.preventDefault();closeMapTask91()}
});
const simpleViewOn = () => prefs.simpleView === true;
let gainZoneOn = false, gainZoneCache = null;
function holeGainZone(holeNum = n()) {
  const entries = book.entries();
  const ref = ['tour', 'scratch', 'h18'].includes(prefs.ref) ? prefs.ref : 'h18';
  // 42.0.8 (item 1; B's request A7): a tee shot's value is holeFacts' value, which reads the next shot's lie and drop, the penalty,
  // and with no next shot the putts, putt start, pin, paces and measured first putt. The cache key is the whole hole row (and the
  // round's tee and source, which the tee filter reads), so a correction in a saved hole's review is seen at once.
  const sig = entries.filter(e => e.finishedAt).map(e => {
    const row = e.state?.holes?.[holeNum];
    return e.id + ':' + e.finishedAt + ':' + (e.state?.tracking !== false ? 1 : 0) + ':' + (e.source || '') + ':' + (e.state?.tee || '') + ':' + JSON.stringify(row ?? null);
  }).join(',');
  const carries = bag.carries();
  const topCarry = carries[0]?.carryYd ?? 0;
  const longestClubs = carries.filter(c => topCarry > 0 && c.carryYd >= topCarry - 3).flatMap(c => [c.name, c.label, ...(c.aliases || [])]).filter(Boolean);
  // 42.0.7 (item 11; C's request A3): the dots are every tee's, the gain area, counts and tip come from the measured tee shots of
  // the tee being played (gain-zone.js teeGainZone; computeGainZone itself unchanged).
  const tee = round.state.tee || 'white';
  // 42.0.9 (item 2; D's DA4): the grid reads the hole's ground heights (trees between a finish and the green), so no area is
  // shown or kept from half-loaded ground: none until the ground is complete, and the ground's state is part of the key.
  if (!groundComplete(holeNum)) { renderWhenSettled('ground:' + holeNum, whenGroundComplete(holeNum)); return null; }
  const key = holeNum + ':' + tee + ':' + ref + ':' + longestClubs.join('|') + ':' + groundState(holeNum) + ':' + sig;
  if (gainZoneCache?.key === key) return gainZoneCache.value;
  const value = teeGainZone(entries, holeNum, tee, {ref, longestClubs});
  gainZoneCache = {key, value};
  return value;
}
const realDevice = deviceStorage();
const guestId = !phonePreview && !testCase && entryParams.get('guest');
const guest = guestId ? guestSession(realDevice,deviceStorage('sessionStorage'),guestId,memoryStorage()) : null;
const device = guestId ? (guest?.device || memoryStorage()) : realDevice;
function exitGuest() {
  if (guest?.pending) { clearStartDraft(); guest.cancel(); }
  location.replace('../#welcome');
}
const playerId = phonePreview ? null : activePlayer(device).id;
const playerProfile = () => phonePreview ? {} : activePlayer(device);
const restoreCurrentPlayer = () => {
  if (guestId && (!guest || (guest.pending && !guest.valid()))) {
    location.replace('../#welcome');
    return false;
  }
  if (phonePreview || (playerId && playerProfile().id === playerId)) return true;
  location.replace(playerProfile().id ? './#home' : '../#player');
  return false;
};
restoreCurrentPlayer();
const storage = phonePreview ? device : playerStorage(device,playerId) || memoryStorage();
const session = phonePreview ? deviceStorage('sessionStorage') : playerStorage(deviceStorage('sessionStorage'),playerId);
// 42.0.2 (review 02): the golfer's accepted aim, kept on this phone outside the round data (see acceptedAimFor()).
const ACCEPTED_AIM_KEY = 'roscommon.accepted-aim.v1';
let acceptedAim; // undefined until read from the phone, then null or {roundId, hole, stroke, club, aim:{x, y}, noClub}
let targetsRound = null; // 42.0.2: the round in play whose targets the map keeps (session only; see pruneAcceptedAim())
// Art and layout previews have an isolated round and always start on their own tee.
const previewLocation = phonePreview ? createPreviewLocation(HOLES[phonePreview], () => {
  const shot = round.hole(phonePreview).shots.findLast(shot => validPos(shot.end));
  return shot?.end || round.teeStart(phonePreview) || HOLES[phonePreview].tee;
}) : null;
let exploringPilot = false;
const book = createRoundBook({storage, sessionStorage:session, yardsBetween: distanceYards, lieAt, onStorageStatus: queueRoundSaveStatus, holdSync: () => !!(sheetOpen() || document.querySelector('dialog[open]'))});
function queueRoundSaveStatus(problem) {
  if (problem === false) lastBookWrite = Date.now();
  // Initialization can write the default round before the book is assigned.
  if (roundSaveStatusQueued) return;
  roundSaveStatusQueued = true;
  queueMicrotask(() => { roundSaveStatusQueued = false; refreshRoundSaveStatus(); });
}
function warnBeforeLeaving(e) { e.preventDefault(); e.returnValue = ''; }
// The enhanced map is a fixed frame. Reserve the actual height of the live
// warning, including wrapped text and the safe area, before laying out the map.
let savePanelObserver;
function sizeSavePanel() {
  const panel = $('roundStorageWarning');
  document.body.style.setProperty('--save-panel-height', (panel?.offsetHeight || 0) + 'px');
}
async function confirmReloadLatest() {
  const ok = await ask(
    'Keep your unsaved scores?',
    'Reloading will discard your unsaved changes. Download a backup first to keep a separate copy — backups do not automatically combine two scorecards.',
    [
      {label:'Keep open', value:false, primary:true},
      {label:'Reload latest', value:true}
    ]
  );
  if (ok === true) {
    window.removeEventListener('beforeunload', warnBeforeLeaving);
    leaveWarningOn = false;
    location.reload();
  }
}
function refreshRoundSaveStatus() {
  const panel = $('roundStorageWarning');
  if (!panel) return;
  const corrupt = book.corruptData;
  const unsaved = book.hasUnsavedChanges || bag.hasUnsavedChanges;
  const show = (!!corrupt || unsaved) && !document.querySelector('[data-finish-recovery]');
  const recovered = leaveWarningOn && !unsaved && !corrupt;
  if (!savePanelObserver && typeof ResizeObserver !== 'undefined') {
    savePanelObserver = new ResizeObserver(sizeSavePanel);
    savePanelObserver.observe(panel);
  }
  panel.hidden = !show;
  panel.toggleAttribute('data-damaged', !!corrupt);
  if (!show) delete panel.dataset.retry;
  sizeSavePanel();
  const titleEl = panel.querySelector('strong'), subEl = panel.querySelector('small');
  const exportBtn = $('roundStorageExport'), retryBtn = $('roundStorageRetry');
  if (corrupt) {
    if (titleEl) titleEl.textContent = 'Saved rounds data looks damaged';
    if (subEl) subEl.textContent = book.corruptBackupSaved
      ? 'A copy was kept safe on this phone. Download a backup before continuing.'
      : 'Phone storage is full — download a backup file first, then free space to continue.';
    if (exportBtn) exportBtn.textContent = 'Download backup';
    if (retryBtn) retryBtn.textContent = 'Continue anyway';
    exportBtn.onclick = () => {
      if (!window.confirm('Download the damaged rounds archive? It may contain private scores and shot locations.')) return;
      const payload = JSON.stringify({app:'roscommon-shot-tracker', recoveredCorrupt:true, made:new Date().toISOString(), raw:corrupt});
      saveBackupFile(payload, 'roscommon-damaged-rounds-backup.json');
    };
    retryBtn.onclick = () => {
      const res = book.acknowledgeCorrupt();
      if (!res?.ok) {
        toast('Storage is full — download a backup first, then free space to continue.');
        return;
      }
      refreshRoundSaveStatus();
      if (res.adopted) { displayPage(); toast('Loaded your updated scorebook from another tab'); }
      else toast('Original damaged copy kept in storage backup');
    };
    return;
  }
  const conflict = book.hasUnsavedChanges && book.saveFailureReason === 'conflict';
  const warning = conflict ? 'Updated in another tab' : book.hasUnsavedChanges ? 'Round unsaved' : 'Bag edits unsaved';
  const heading = !conflict && panel.dataset.retry ? 'Still unsaved' : warning;
  if (titleEl && titleEl.textContent !== heading) titleEl.textContent = heading;
  const prompt = conflict
    ? 'Keep this tab open. Download a backup to keep a separate copy (backups do not merge two scorecards), then reload.'
    : panel.dataset.retry
      ? 'Keep this tab open. Download a backup before leaving, or free space and retry.'
      : 'Keep this tab open. Download a backup before leaving.';
  if (subEl && subEl.textContent !== prompt) subEl.textContent = prompt;
  if (recovered) {
    for (const id of ['shotLandingStatus','savedScoreStatus']) {
      const area = $(id);
      if (area && /not (?:be )?saved to this device/i.test(area.textContent)) area.textContent = '';
    }
    window.roscommonFirst?.retryPlans?.();
    window.roscommonFirst?.saveRecovered?.();
    toast('Changes saved to this device');
  }
  if (exportBtn && exportBtn.textContent !== 'Download backup') exportBtn.textContent = 'Download backup';
  const secondaryLabel = conflict ? 'Reload latest' : 'Retry save';
  if (retryBtn && retryBtn.textContent !== secondaryLabel) retryBtn.textContent = secondaryLabel;
  if (unsaved !== leaveWarningOn) {
    leaveWarningOn = unsaved;
    if (unsaved) window.addEventListener('beforeunload', warnBeforeLeaving);
    else window.removeEventListener('beforeunload', warnBeforeLeaving);
  }
  exportBtn.onclick = () => downloadRecoveryBackup79();
  retryBtn.onclick = async () => {
    if (book.hasUnsavedChanges && book.saveFailureReason === 'conflict') {
      await confirmReloadLatest();
      return;
    }
    const okBook = !book.hasUnsavedChanges || book.retrySave();
    const okBag = !bag.hasUnsavedChanges || bag.retrySave();
    if (!okBook || !okBag) panel.dataset.retry = '1';
    refreshRoundSaveStatus();
    // Refresh in place. Retain the ball, camera and the active landing.
    if (okBook && okBag && !window.roscommonFirst?.active()) displayPage();
  };
}
const round = book.round, bag = createBag({storage});
const recovery = playerId ? earlierRoundRecovery(device,storage,playerId,book) : null;
const learnedProfile = createCourseProfile(book, bag, bagSeed);
// 45.12.99: a club's calm-day distance goes with a plays-like number. With plays-like off, or no wind and temperature for today, the
// Caddie plans with the distances as he usually hits them. The Bag always shows the calm-day ones.
const knowsToday = () => { const w = wind(); return playsEnabled() && Number.isFinite(w?.mph) && Number.isFinite(w?.tempC); };
let usualProfile = null;
function courseProfile() {
  const p = learnedProfile();
  if (knowsToday()) return p;
  if (usualProfile?.of !== p) usualProfile = {of:p, profile:{...p, carries:p.usual}};
  return usualProfile.profile;
}
// A partial bag can still list a single distance. It cannot rank alternatives.
function adviceCarries() {
  const profile = courseProfile();
  return profile.adviceReady ? profile.carries : [];
}
// No saved selection yet: let the golfer name a club without requiring a carry.
// Once a bag exists every picker uses just those clubs, in bag order.
const trackingNames = () => bag.trackingNames();
const trackableClub = name => name && trackingNames().includes(name) ? name : null;
function addRoundCarries() {
  if (route !== 'play' || counting() || previewSession || book.isEditing) return;
  openFirstBag(null, {start:false, after:() => render()});
}
// 45.12.61: whether he has stopped walking, and when a usable fix last came in (see gps.still and gps.lost in snapshot).
const stopWatch = createStopWatch();
let lastGoodFix = 0;
const gps = createGolfLocation({onUpdate: s => {
  if (['ready', 'outside'].includes(s.status) && s.accuracy <= GOOD_M) {
    lastGoodFix = s.timestamp; stopWatch.add({lat:s.lat, lon:s.lon, accuracy:s.accuracy, speed:s.speed, time:s.timestamp});
  }
  onGps();
}, geolocation:previewLocation?.geolocation});
const walkKey = () => round.state.tracking && !round.hole().shots.at(-1)?.end ? stopWatch.still() + '|' + (Date.now() - lastGoodFix > 5000) : '';
const KEY = 'roscommon.shot-tracker.practice-controls.v1';
// The front-end sign-in: a named profile kept on this phone, written by the welcome page.
let prefs = {};
try { prefs = JSON.parse(storage.getItem(KEY)) || {}; } catch {}
// The front nine uses the released layout. Private design previews can compare layouts.
function openingLayoutHole() { return isPilotHole(n()) && casual(); }
function isUxPilotHole(hole = n()) { return hasPlayViews(hole); }
function mapFocusSelected() { return !phonePreview || previewMapFocus; }
function setMapFocus(selected) {
  if (!phonePreview) return;
  previewMapFocus = selected;
  render();
}
// Earlier rounds can still read their dated manual playing handicap.
const forecastRequests = new Map(), forecastAttempts = new Map();
let forecastController = null;
// 42.0.9 (item 1(b)): what the plan still waits for (planInputsReady, below): the TrackMan file, and one render per pending input.
let bagSeedSettled = false;
const planWaits = new Set();
setHandicapSource(() => prefs.handicaps ?? prefs.handicap);
let unit = ['m','yd'].includes(prefs.unit) ? prefs.unit : courseDefaults().unit, view = savedMapSurface(prefs);
let firstCamera = 'overview', returnCamera = 'overview', modelTicket = 0, model = null, modelPreset = '';
let route = '', routeArg = [], selectedId, positions, manual, pending = null, editingId = null;
const placedUsed = new Set(), manualHeld = new Set();
let previewSession = null, landingOverride = null, unconfirmedBalls = {};
let practiceStartIds = {}, practiceMapView = 'map';
let groundView = null;
let shotReview = null, firstShotPanel = null;
let mountedGround = null;
// Keep an unfinished setup through a refresh in this tab, for the same local player.
const DRAFT_KEY = 'roscommon.round-setup-draft.v1';
const draftStorage = session;
const draftOwner = profile => profile.id || '';
function readStartDraft(owner) {
  try {
    const saved = JSON.parse(draftStorage?.getItem(DRAFT_KEY) || 'null');
    if (saved && saved.owner === owner) return saved;
    if (saved) draftStorage.removeItem(DRAFT_KEY);
  } catch { /* The current visit still works without session storage. */ }
  return {owner, startHole:1};
}
let startDraft = readStartDraft(draftOwner(playerProfile()));
function syncDraftOwner(profile) {
  const owner = draftOwner(profile);
  if (startDraft.owner !== owner) startDraft = readStartDraft(owner);
}
function persistStartDraft() {
  try { draftStorage?.setItem(DRAFT_KEY, JSON.stringify(startDraft)); } catch {}
}
function clearStartDraft() {
  startDraft = {owner:draftOwner(playerProfile()), startHole:1};
  try { draftStorage?.removeItem(DRAFT_KEY); } catch {}
}
let homeWeather = null, homeForecastAttempt = 0;
function defaultHandicap() {
  if (prefs.defaultPlayingHandicap) return prefs.defaultPlayingHandicap;
  return {value: handicapFor({startedAt: new Date().toISOString()}), tee: 'white'};
}
function homeSetup() {
  const profile = playerProfile();
  syncDraftOwner(profile);
  const defaultTee = courseDefaults(profile.preferredCard).tee;
  const tee = startDraft.tee ?? (TEE_COLORS.includes(prefs.tee) ? prefs.tee : defaultTee);
  const type = ['casual','competition'].includes(startDraft.type) ? startDraft.type : prefs.start?.counts === true ? 'competition' : 'casual';
  const handicap = startDraft.handicap || defaultHandicap();
  const preferredCard = ['men','women'].includes(profile.preferredCard) ? profile.preferredCard : null;
  const cardOverride = startDraft.card ?? (prefs.start?.cardTee === tee ? prefs.start.card : null);
  const card = resolveRoundCard(tee, preferredCard, cardOverride);
  const handicapCard = resolveRoundCard(handicap.tee, handicap.card);
  const hasIndex = handicap.handicapMethod === 'index' && validIndex(handicap.handicapIndex);
  const auto = handicap.handicapAllowanceAuto !== false || !validAllowance(handicap.handicapAllowance);
  const allowance = auto ? (type === 'competition' ? 95 : 100) : handicap.handicapAllowance;
  const rating = teeRating(tee,card);
  const playing = hasIndex ? calculateHandicap(handicap.handicapIndex,rating,allowance)?.playing ?? null : handicap.value;
  return {tee, card, preferredCard, cardOverride, type, typeChosen:type,
    tracking:setupTracking(type, prefs.start?.tracking ?? book.active?.state?.tracking), trackingChoice:prefs.start?.tracking ?? book.active?.state?.tracking, startHole:startDraft.startHole,
    handicap:playing, handicapIndex:hasIndex ? handicap.handicapIndex : null,
    handicapMethod:hasIndex || handicap.value == null ? 'index' : 'manual',
    handicapRating:rating, handicapAllowance:allowance, handicapAllowanceAuto:auto,
    handicapTee:hasIndex ? tee : handicap.tee, handicapCard:hasIndex ? card : handicapCard,
    handicapScope:startDraft.handicap ? 'round' : 'default',
    needsHandicapConfirm:!hasIndex && !!tee && handicap.value != null && (tee !== handicap.tee || card !== handicapCard)};
}
function handicapPreference(patch) {
  // A manual playing handicap belongs to the tee and scorecard for which it was allocated.
  if (patch.handicapMethod === 'index' && validIndex(patch.handicapIndex)) {
    return {handicapMethod:'index', handicapIndex:patch.handicapIndex, handicapAllowance:patch.handicapAllowance,
      handicapAllowanceAuto:patch.handicapAllowanceAuto !== false};
  }
  const setup = homeSetup();
  return {value:patch.handicap, tee:patch.handicapTee || setup.tee || 'white', card:patch.handicapCard || setup.card};
}
function saveHomeChoice(patch) {
  syncDraftOwner(playerProfile());
  if (patch.tee) startDraft.tee = patch.tee;
  if ('card' in patch) {
    if (['men','women'].includes(patch.card)) startDraft.card = patch.card;
    else delete startDraft.card;
  }
  if (patch.startHole) startDraft.startHole = patch.startHole;
  if (patch.type || typeof patch.tracking === 'boolean') {
    const start = {...prefs.start};
    if (patch.type) {
      startDraft.type = patch.type;
      if (patch.type !== 'practice') start.counts = patch.type === 'competition';
    }
    if (typeof patch.tracking === 'boolean') start.tracking = patch.tracking;
    savePrefs({start});
  }
  if ('handicap' in patch) {
    const value = handicapPreference(patch);
    if (patch.handicapScope === 'default') {
      delete startDraft.handicap;
      savePrefs({defaultPlayingHandicap:value});
    } else startDraft.handicap = value;
  }
  persistStartDraft();
}
function homePicker(kind, starting = false) {
  const owner = draftOwner(playerProfile());
  openHomeSetup(kind, {setup:homeSetup(), unit, firstRun:starting, onSave:patch => {
    if (owner !== draftOwner(playerProfile())) { displayPage(); return; }
    saveHomeChoice(patch);
    if (kind === 'tees' && patch.tee && !phonePreview) savePrefs({tee:patch.tee});
    if (kind === 'handicap') rememberCard(patch.card);
    if (route === 'home' || route === 'round-setup' || route === 'setup') displayPage();
    else if (starting) go('home');
    if (starting) $('pageRoot').querySelector('[data-home="start"]')?.focus();
  }});
}
// 45.12.94: no weather anywhere while a Competition round is in play, Home included.
const shownWeather = () => competitionInPlay(book.active) ? null : homeWeather;
function refreshHomeWeather() {
  if (route !== 'home' || document.hidden) return;
  const now = Date.now();
  // Refresh only the background and conditions, never rebuild the in-play
  // controls or steal keyboard focus while someone is on the home screen.
  updateHomeWeather($('pageRoot'), shownWeather(), now);
  if (navigator.onLine === false || now - homeForecastAttempt < 15 * 60000) return;
  homeForecastAttempt = now;
  fetchWind().then(forecast => {
    if (!forecast) return;
    homeWeather = {...forecast, windMph:forecast.mph, direction:Number.isFinite(forecast.deg) ? compass(forecast.deg) : ''};
    if (route === 'home' && !document.hidden) updateHomeWeather($('pageRoot'), shownWeather());
  });
}
const validPos = onHoleMap;

function savePrefs(extra = {}) {
  if (previewSession) { prefs = {...prefs, ...extra}; return; }
  try {
    const latest = JSON.parse(storage.getItem(KEY) || '{}');
    prefs = {...latest, ...prefs, ...extra, unit, byRound: {...latest.byRound, ...(selectedId ? {[selectedId]: {positions, manual, explicitPlacements:true, usedPlacements:[...placedUsed], heldManualPlacements:[...manualHeld], allHolePlacementUsage:true, unconfirmedBalls, landingOverride, practiceStartIds, practiceMapView}} : {})}};
    storage.setItem(KEY, JSON.stringify(prefs));
  } catch {}
}
function loadPositions() {
  if (!book.current) { selectedId = null; return; }
  const id = book.current.id;
  setActiveTee(book.current.state.tee || 'white');
  if (selectedId === id) return;
  if (!previewSession) {
    try { prefs = JSON.parse(storage.getItem(KEY)) || prefs; } catch {}
  }
  const prior = prefs.byRound?.[id] || {}, previous = prior.positions || {};
  landingOverride = prior.landingOverride || null;
  unconfirmedBalls = {...prior.unconfirmedBalls};
  positions = Object.fromEntries(HOLE_NUMBERS.map(no => [no, validPos(previous[no]) ? previous[no] : HOLES[no].tee]));
  manual = Object.fromEntries(HOLE_NUMBERS.map(no => [no, !!prior.manual?.[no]]));
  practiceMapView = viewName(prior.practiceMapView) ? prior.practiceMapView : 'map';
  practiceStartIds = {...prior.practiceStartIds};
  if (book.current.source === 'practice' && !Object.hasOwn(prior, 'practiceStartIds')) {
    if (prior.practiceStartId) practiceStartIds[1] = prior.practiceStartId;
    for (const hole of HOLE_NUMBERS.filter(isPilotHole)) {
      if (hole === 1 && Object.hasOwn(prior, 'practiceStartId')) continue;
      // Older rounds copied the start into the ball preference. Its recorded
      // join identifies that copy even after correcting the previous landing.
      const shots = round.hole(hole).shots, open = shots.at(-1), previousShot = shots.at(-2);
      if (open?.end === null && open.fix?.src === 'practice' && !open.drop && previousShot &&
          previousShot.separateFrom !== open.id && open.priorLanding?.id === previousShot.id &&
          isSame(open.pos, previousShot.end) && isSame(positions[hole], open.priorLanding.at)) {
        practiceStartIds[hole] = open.id;
      }
    }
  }
  // Build 49 could turn a recorded landing into a manual ball after tracking a shot from it.
  if (book.current.source === 'course' && !prior.explicitPlacements) {
    for (const no of HOLE_NUMBERS.filter(isPilotHole)) {
      if (!manual[no]) continue;
      const shots = round.hole(no).shots, last = shots.at(-1), previousShot = shots.at(-2);
      if (last?.fix?.src !== 'placed' || !isSame(last.pos, positions[no]) || !isSame(previousShot?.end, last.pos)) continue;
      const override = landingOverride?.[no] ?? (no === 1 ? landingOverride : null);
      // Identical coordinates can also result from placing the ball deliberately offline.
      // A matching override proves that the recorded landing was explicitly bypassed.
      manual[no] = override?.id === previousShot.id && isSame(override.end, previousShot.end);
      unconfirmedBalls[no] = last.id;
    }
  }
  placedUsed.clear();
  manualHeld.clear();
  if (book.current.source === 'course') {
    for (const hole of Array.isArray(prior.heldManualPlacements) ? prior.heldManualPlacements : []) {
      if (manual[hole]) manualHeld.add(hole);
    }
    for (const no of HOLE_NUMBERS) {
      if (!manual[no]) continue;
      const last = round.hole(no).shots.at(-1);
      // Before all-hole usage was stored, only holes 1–3 had an authoritative list.
      const wasUsed = Array.isArray(prior.usedPlacements) && (prior.allHolePlacementUsage || no <= 3)
        ? prior.usedPlacements.includes(no)
        : last?.fix?.src === 'placed' && isSame(last.pos, positions[no]);
      if (wasUsed) placedUsed.add(no);
    }
  }
  const switched = selectedId != null;
  selectedId = id;
  if (switched) {
    if (!previewSession) { firstCamera = returnCamera = 'overview'; groundView = null; }
    // A read-only look at another hole is still the same live round. Leave
    // the watch projected on the playing hole, never on the planner.
    if (!(previewSession && book.active?.source==='course')) gps.stop();
    lastGood = null;
  }
}
const n = () => Number(round.state.hole);
function roundTeeStart(hole = n()) {
  return !previewSession && isCourse() ? round.teeStart(hole) : null;
}
function data() {
  const hole = n(), courseHole = HOLES[hole], tee = roundTeeStart(hole);
  return tee ? {...courseHole, tee, yards:Math.round(distanceYards(hole, tee, courseHole.green)),
    spots:{...courseHole.spots, tee}} : courseHole;
}
const isCourse = () => book.current?.source === 'course';
const isCourseEntry = entry => entry?.source === 'course';
// Release 38: holes 1 to 3 have one map. The stripped-down "fairway view" is retired: Plan, 3D and Ground are tabs on
// the one screen, so there is no second plan map to go back to. The two names stay so the rest of the file reads as before.
const canUseFairway = () => false;
const fairwayView = () => false;
// The light skin is a look, not a mode: every hole of a course round wears it, whatever the round type or the tab.
// Release 2 (D11): look mode wears the same light skin as the hole in play.
const lightSkin = () => route === 'play' && ((isCourse() && !book.isEditing && !preview()) || (!!previewSession && inPlay()));
// Release 3 item 4 (J8-1, D6): wet screen. The map neither pans nor zooms and a tap sets no target; taps the app asks for
// (Place ball, Move where it finished) still reach it. Only on a round's hole screen (not the planner).
const wetScreen = () => prefs.wetScreen === true && !previewSession;
const leftHand = () => prefs.hand === 'left';
function refreshPlayMode() {
  // Release 3 item 4 (J8-5): the left-hand layout mirrors the hole screen by CSS (glance-round.css); wet screen is read by
  // render(). Absent prefs mean today's right-hand, dry screen: no attribute at all, so 41.0.0's rules apply untouched.
  if (prefs.hand === 'left') document.body.dataset.hand = 'left'; else delete document.body.dataset.hand;
  if (prefs.wetScreen === true) document.body.dataset.wet = 'true'; else delete document.body.dataset.wet;
  const toggle = $('fairwayToggle');
  if (toggle && $('fairwaySwitch')) {
    $('fairwaySwitch').hidden = !canUseFairway();
    $('hud').dataset.layoutPilot = String(canUseFairway() || lightSkin());
    $('fairwayTitle').textContent = fairwayView() ? 'Fairway view' : 'Explore view';
    toggle.textContent = fairwayView() ? 'Explore' : 'Back to map';
    toggle.disabled = !!pending;
  }
  const plays = $('fairwayPlays');
  plays.hidden = !fairwayView() || !playsAvailable();
  plays.setAttribute('aria-pressed', String(!plays.hidden && playsEnabled()));
}
$('fairwayToggle').onclick = () => {
  if(!canUseFairway() || pending) return;
  exploringPilot=!exploringPilot;
  if(!exploringPilot){
    firstCamera=returnCamera='overview';
    groundView=planOpen=null;
    clearTarget();
    wholeHole();
  }
  render();
};
$('fairwayPlays').onclick = () => { if (fairwayView()) setPlays(!playsEnabled()); };
const inPlay = () => { const a = book.active; return !!a && (a.startedExplicitly || roundProgress(a.state).hasProgress); };
const preview = () => !book.isEditing && (!book.current || !(book.current.startedExplicitly || roundProgress(round.state).hasProgress));
const counting = () => round.state.mode === 'distances';
const cardHole = (hole = n()) => roundCardHole(round.state, hole);
// ---- Release 3 item 6 (J8-2, D7): essentials. A score-only course round in play. ----
let quickPick = null; // {key:'roundId:hole', gross}: the tile tapped, not yet saved
// The receipt belongs to one score and expires on the next change of hole or score.
let quickReceipt = null, quickTimeout, lastQuickSave = 0;
// 45.12.53: every saved hole gets one, from the score tiles, the score sheet or the putts, so the next tee can say it.
function noteScoreReceipt(hole, changed) {
  quickPick = quickReceipt = null;
  clearTimeout(quickTimeout);
  const next = nextInOrder(hole);
  if (changed === false || !next || !isCourse() || book.isEditing || phonePreview || previewSession || book.hasUnsavedChanges || n() !== hole || !holeDone(round.hole(hole))) return;
  quickReceipt = {roundId:book.current.id, hole, gross:round.hole(hole).gross ?? null, next, saved:JSON.stringify(round.hole(hole)), expires:Date.now() + 10000};
  quickTimeout = setTimeout(() => {
    quickReceipt = null;
    if (essentialsOn()) { render(); window.roscommonFirst?.refreshScore?.(); }
  }, 10020);
}
const receiptText = u => 'Hole ' + u.hole + ': ' + (u.gross === null ? 'picked up' : u.gross + ' saved');
function undoScoreReceipt() {
  if (!quickUndoAvailable()) return;
  const u = quickReceipt;
  quickReceipt = quickPick = null;
  clearTimeout(quickTimeout);
  if (!withHole(u.hole, () => round.undo())) { toast('Use the card to change your score.'); return; }
  if (!round.state.tracking && u.gross !== null) quickPick = {key:u.roundId + ':' + u.hole, gross:u.gross};
  selectHole(u.hole);
  displayPage();
  $('savedScoreStatus').textContent = 'Score removed on Hole ' + u.hole + '. Choose a score to save.';
}
function quickUndoAvailable() {
  const u = quickReceipt;
  return !!u && book.current?.id === u.roundId && u.next === n() && u.saved === JSON.stringify(round.hole(u.hole)) &&
    u.expires > Date.now() && (round.hole(u.hole).gross ?? null) === u.gross && !book.hasUnsavedChanges;
}
function essentialsOn() {
  return route === 'play' && !!book.current && round.state.tracking === false && isCourse() && !preview() && !book.isEditing && !previewSession && !phonePreview;
}
// Green and its footer share More + putts. Its score is already the total,
// and the current round/hole key keeps an unsaved tile on the right hole.
function openScoreOnlyGreen79() {
  if (!essentialsOn() || holeDone(round.hole())) return false;
  quickScoreAction('qs-other');
  return true;
}
function quickScorePanel(dock = false) {
  const hole = n();
  if (holeDone(round.hole(hole))) return '';
  const key = book.current.id + ':' + hole, chosen = quickPick?.key === key ? quickPick.gross : null, next = nextInOrder(hole);
  const undoText = quickUndoAvailable() ? receiptText(quickReceipt) : '';
  const hcp = handicapFor(book.current);
  const received = Number.isInteger(hcp) ? shotsReceived(hcp, cardHole(hole).index) : null;
  return viewsR3.quickScoreHtml?.({dock, hole, par:cardHole(hole).par, chosen, next, undoText, received, hcp}) || '';
}
// qs:G picks a score (no gold until then); qs-save saves it exactly as the card does (saveScore with the hole's putts as
// they stand) and moves on as in release 2; qs-other opens "Score for the 12th" (the Fix sheet with the whole score row).
function quickScoreAction(act) {
  if (!essentialsOn()) return;
  const hole = n(), key = book.current.id + ':' + hole;
  if (act === 'qs-undo') { undoScoreReceipt(); return; }
  if (act.startsWith('qs:')) {
    const gross = Number(act.slice(3));
    if (Number.isInteger(gross) && gross > 0) { quickPick = {key, gross}; render(); }
    $('mapCards').querySelector('[data-act="' + act + '"]')?.focus({preventScroll:true});
    return;
  }
  // 45.12.53: the score already picked goes with him to the sheet.
  if (act === 'qs-other') { const gross = quickPick?.key === key ? quickPick.gross : null; openCard(hole, $('cardBtn'), null, {view:'fix', gross}); return; }
  if (act !== 'qs-save' || quickPick?.key !== key || Date.now() - lastQuickSave < 280 || holeDone(round.hole(hole))) return;
  const gross = quickPick.gross, h = round.hole(hole), before = round.changes;
  const putts = Number.isInteger(h.putts) ? h.putts : null;
  const ok = withHole(hole, () => round.batch(() => round.saveScore({gross, putts})));
  if (!ok && round.hole(hole).gross !== gross) { toast('That score could not be saved. Try again, or use the card.'); return; }
  lastQuickSave = Date.now();
  holeSaved(hole, round.changes !== before);
  render();
}
const teeLabel = (tee = activeTee()) => teeName(tee) + ' tee';
function mapTeeLabel(hole = n()) {
  if (roundTeeStart(hole)) return 'Today’s ' + teeLabel().toLowerCase();
  const {referenceTee} = teeReference(hole);
  if (referenceTee !== activeTee()) return teeLabel(referenceTee) + ' reference';
  return teeAssumed(hole) ? 'Estimated ' + teeLabel().toLowerCase() : teeLabel();
}
function canMoveRoundTee() {
  return isCourse() && (!phonePreview || (isPilotHole(n()) && mapFocusSelected())) && !book.isEditing && !previewSession && !preview() && round.canSetTeeStart();
}
function usingOtherTeeRef(hole = n()) {
  if (roundTeeStart(hole)) return false;
  const ref = teeReference(hole);
  return !!ref && ref.referenceTee !== activeTee();
}
function roundTeeLabel() {
  if (usingOtherTeeRef(n())) return mapTeeLabel();
  return !roundTeeStart() && teeAssumed(n()) ? 'Estimated ' + teeLabel().toLowerCase() : mapTeeLabel();
}
function openRoundTeeEditor(opener, dropped) {
  if (!canMoveRoundTee() || pending || sheetOpen() || planOpen) return;
  const hole = n(), id = book.current.id, tee = activeTee();
  if (dropped && offFrame(dropped)) { toast('Choose a tee position inside the hole map.'); return; }
  openTeeEditor({hole, tee, point:dropped || data().tee, mode:flatSurface(firstView()), unit, opener,
    geolocation:previewLocation?.geolocation,
    onSave(point) {
      if (book.current.id !== id || n() !== hole || (round.state.tee || 'white') !== tee || !canMoveRoundTee() || !round.setTeeStart(point)) return false;
      resetBallRecovery70(id,hole);
      manual[hole] = false;
      manualHeld.delete(hole);
      placedUsed.delete(hole);
      delete unconfirmedBalls[hole];
      gpsRequest = null;
      teeLocation.confirm(teeLocationKey(), round.state.tracking ? null : gps.state.point);
      previewLocation?.emit();
      caddieMemo = {key:'', a:null};
      savePrefs();
      render();
      return true;
    }});
}
function scoredAs(gross, par) {
  return Number.isInteger(par) ? gross + ' · ' + scoreName(gross, par) : String(gross);
}
const casual = () => !counting() && !book.isEditing && !preview();
const practiceTracking = () => !isCourse() && casual() && round.state.tracking;
const quickTrack = () => round.state.tracking && !book.isEditing && !preview();
const order = () => phonePreview ? [phonePreview] : playOrder(round.state);
const nextInOrder = (from = n()) => { const o = order(); return o[o.indexOf(from) + 1] ?? null; };
const num = y => Number.isFinite(y) ? String(Math.round(unit === 'm' ? y * .9144 : y)) : '—';
const fmt = y => num(y) + ' ' + unit;
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const clubTotal = name => {
  const c = bag.find(name);
  if (!c) return null;
  if (c.totalFirmYd != null) return c.totalFirmYd;
  if (c.totalSoftYd != null) return c.totalSoftYd;
  if (c.carryYd == null) return null;
  const roll = c.group === 'Woods' || /^driver$|^1w$/i.test(String(c.name || '').trim()) ? 1.12 : 1.05;
  return Math.round(c.carryYd * roll);
};
// Fallback screen for short shots on legacy stats cards.
const fullShot = (name, yards) => { const c = bag.find(name); return !c?.carryYd || yards >= c.carryYd * .8; };
const meta = () => dayText(book.current.startedAt || Date.now());

// ---- One bar for "what just happened", with Undo. It undoes what it names, and goes when anything else changes. ----
let barStamp = null, barHole = null, lastSigKey = '', lastWalkKey = '', swiped = 0;
let barLayoutQueued = false;
function setBarHeight(height) {
  if (document.body.style.getPropertyValue('--undo-h') === height) return;
  document.body.style.setProperty('--undo-h', height);
  if (barLayoutQueued || route !== 'play' || sheetOpen()) return;
  // Moving the receipt also moves the floating controls over the map.
  // Place the shot tags against their new positions before another pointer event.
  barLayoutQueued = true;
  queueMicrotask(() => {
    barLayoutQueued = false;
    if (route !== 'play' || sheetOpen()) return;
    render();
    model?.refreshShotLabels();
  });
}
function hideBar() { barStamp = null; strip.hide(); }
// Release 1's callers keep their words. ms is ignored: nothing leaves on a timer any more.
function showBar({title, sub = '', buttons = [], link = null, second = null, kind = 'note'}) {
  return strip.show({kind, title, sub, buttons, link, second});
}
function placeBar() {
  const bar = $('undoBar'), sheet = sheetLayer()?.querySelector('.sheet');
  bar.style.bottom = bar.classList.contains('in-sheet') ? '' : sheet ? (window.innerHeight - sheet.getBoundingClientRect().top + 8) + 'px' : '';
  const height = (bar.hidden || bar.classList.contains('in-sheet') ? 0 : bar.offsetHeight + 8) + 'px';
  setBarHeight(height);
}
function syncManualBallAfterRemoval(hole = n()) {
  if (!isCourse()) return;
  const remaining = round.hole().shots;
  if (!remaining.length) {
    manual[hole] = false;
    delete positions[hole];
    manualHeld.delete(hole);
    placedUsed.delete(hole);
    delete unconfirmedBalls[hole];
    savePrefs();
    wholeHole();
    return;
  }
  const prev = remaining.at(-1);
  if (manual[hole] && prev) {
    const anchor = validPos(prev.end) ? prev.end : prev.pos;
    if (validPos(anchor)) {
      positions[hole] = {x: anchor.x, y: anchor.y};
      if (validPos(prev.end)) placedUsed.delete(hole);
      else placedUsed.add(hole);
      savePrefs();
    }
  }
}
const undoHole = () => {
  $('savedScoreStatus').textContent = '';
  const flag = greenPinUndo;
  const restoreDaily = flag && flag.id === book.current.id && flag.hole === n() && flag.stamp === round.changes && flag.day === dayKey();
  const hadShots = round.hole().shots.length;
  if (round.undo() && restoreDaily) writeDailyPin(flag.hole, flag.previous);
  if (hadShots > round.hole().shots.length) syncManualBallAfterRemoval(n());
  previewLocation?.emit();
  render(); sheets.refresh();
};
// Undo shot takes the whole shot back, and the end it gave the shot before, not just the last club change.
function undoShot(shotId, {quiet = false} = {}) {
  if (lastTrack && lastTrack.roundId === book.current.id && lastTrack.shotId === shotId && lastTrack.hole === n() && round.hole().shots.some(s => s.id === shotId)) { round.restoreHole(lastTrack.before); lastTrack = null; }
  else round.remove(shotId);
  syncManualBallAfterRemoval(n());
  render(); sheets.refresh();
  if (!quiet) toast('Shot taken back');
}
const undoable = (message, label = 'Undo') => showBar({title: message, buttons: [{label, fn: undoHole}]});

// ---- The top bar says what its numbers are. A distance is live only from a fix taken now. ----
const GOOD_M = 10, WEAK_AFTER_MS = 60000, FRESH_MS = 5000, SOLID = ['good', 'fair', 'placed', 'practice'];
let playerSuspended = document.hidden, wakeGeneration = 0, suspendedGPS = null;
let lastGood = null, resumeAt = 0, geoPermission = 'unknown', gpsStoppedByGolfer = false;
let gpsRequest = null;
const teeLocation = createTeeLocationHandoff();
const teeLocationKey = () => book.current.id + ':' + n() + ':' + activeTee();
function lastFinishedStroke() {
  if (!round.state.tracking) return null;
  const hole = round.hole(), last = hole.shots.at(-1);
  return last?.end && !holeDone(hole) ? last : null;
}
// Away from GPS, a confirmed ordinary landing is the playing position. A
// penalty/drop, a design preview and a usable live fix keep their own positions.
function manualJourneyLanding() {
  if (!isCourse() || phonePreview) return null;
  const shot = lastFinishedStroke();
  if (manualHeld.has(n()) && !placedUsed.has(n()) && !isSame(positions[n()], shot?.end)) return null;
  return shot && !shot.penalty && validPos(shot.end) ? shot : null;
}
// The practice ball advances to a saved landing until the golfer moves it.
function practiceLanding() {
  if (isCourse()) return null;
  const last = lastFinishedStroke();
  const override = landingOverride?.[n()] ?? (n() === 1 ? landingOverride : null);
  if (!last || (override?.id === last.id && (n() === 1 || isSame(override.end, last.end)))) return null;
  return last.end;
}
function practiceBallPosition() {
  const hole = n();
  if (practiceStartIds[hole]) {
    const shot = round.hole().shots.at(-1);
    if (shot?.id === practiceStartIds[hole] && shot.end === null) return shot.pos;
  }
  return positions[hole];
}
function leaveRecordedLanding() {
  if (isCourse()) return;
  const last = lastFinishedStroke();
  if (!last) return;
  // Earlier rounds stored only Hole 1's override.
  const previous = landingOverride?.id ? {1:landingOverride} : landingOverride;
  landingOverride = {...previous, [n()]:{id:last.id, end:{...last.end}}};
}
function needsCatchUp(point) {
  const last = lastFinishedStroke();
  if (!last || !point) return false;
  const placedBall = manual[n()] && isSame(point,positions[n()]);
  if (isCourse() && !last.penalty && !placedBall) return false;
  return distanceYards(n(), last.end, point) > 3 && !(onGreen(n(), last.end) && onGreen(n(), point));
}
function canConfirmPreviousBall(sig) {
  if (!isCourse() || book.isEditing || preview() || shotReview?.otherHole || holeDone(round.hole())) return false;
  const shotId = unconfirmedBalls[n()];
  return !!shotId && shotId === round.hole().shots.at(-1)?.id && validPos(positions[n()]) && !SOLID.includes(sig.kind);
}
function signal(fresh = false) {
  const raw = strokeSignal78(fresh);
  if (route !== 'play' || !isCourse() || book.isEditing || previewSession || preview() || phonePreview ||
      testCase || shotReview?.otherHole || holeDone(round.hole()) || raw.recordedLanding) return raw;
  const hole = n(), h = round.hole();
  const location = courseFix78(book.current.id,hole,round.state,h,roundTeeStart() || h.shots[0]?.pos || data().tee);
  // Neither a shot start nor today's tee is a second GPS fix. An explicitly
  // placed ball remains usable, and a recent fix is for display only.
  if (raw.kind === 'placed' && !raw.roundTee && !placedUsed.has(hole)) return raw;
  if (location.lastScoreFix) return {kind:'weak',point:location.lastScoreFix,lastFix:true,age:Date.now()-location.recent.time};
  if (location.expired || (!location.fresh && location.following && location.last)) {
    return {kind:raw.kind === 'off' ? 'off' : 'weak',point:null,paused:true,denied:raw.denied};
  }
  return raw;
}
function strokeSignal78(fresh) {
  if (!protectsMarkedLanding() || pending || shotReview?.otherHole) return positionSignal(fresh);
  const shot = lastFinishedStroke();
  if (!shot || shot.penalty || round.hole().puttStart) return positionSignal(fresh);
  const fix = positionSignal(fresh, shot.end);
  if (fix.kind === 'saved' || fix.kind === 'preview') return fix;
  // A saved landing remains the playing position. Retain the phone position
  // separately so the golfer can explicitly choose it when it disagrees.
  return {kind:'placed', point:shot.end, recordedLanding:true,
    landingNumber:shotStrokeNumber(round.hole().shots,round.hole().shots.length-1), observed:fix};
}
function positionSignal(fresh = false, markedLanding = null) {
  if (shotReview?.otherHole) return {kind:'review', point:null};
  const now = Date.now();
  if (book.isEditing) return {kind: 'saved', point: null};
  if (preview()) return {kind: 'preview', point: null};
  if (!isCourse()) {
    const landing = practiceLanding();
    return {kind:'practice', point:landing || practiceBallPosition(), recordedLanding:!!landing};
  }
  const s = fresh ? gps.read() : gps.state;
  const live = (s.status === 'ready' || s.status === 'outside') && s.point;
  const previousGreen = live ? previousGreenForFix(s) : null;
  const tee = roundTeeStart();
  // Today's tee stands in for the ball only at the hole. A fix that puts the phone far away (home, the car
  // park, another hole) keeps the far rule below: no club, no shot filed from there (39.8.1, carried into 39.8.2).
  if (tee && !manual[n()] && !awayFromHole(s)) {
    const fix = live && !previousGreen && !farOff(s) ? s.point : null;
    const origin = teeLocation.signalFor({key:teeLocationKey(), round, tee, fix, within});
    if (origin) return origin;
  }
  const manualLanding = manual[n()] ? manualJourneyLanding() : null;
  // A ball placed and played from gives way as soon as a good fix comes back.
  if (manual[n()] && !manualHeld.has(n()) && live && !previousGreen && s.accuracy <= GOOD_M && !farOff(s)) {
    if (manualLanding || placedUsed.has(n()) || unconfirmedBalls[n()]) {
      manual[n()] = false;
      delete unconfirmedBalls[n()];
      placedUsed.delete(n());
      savePrefs();
    }
  }
  const checkingGps = markedLanding && live && !previousGreen && !farOff(s) && isSame(positions[n()], markedLanding);
  if (manual[n()] && !checkingGps) return manualLanding
    ? {kind:'placed', point:manualLanding.end, recordedLanding:true, landingNumber:shotStrokeNumber(round.hole().shots,round.hole().shots.length-1)}
    : {kind:'placed', point:positions[n()]};
  if (previousGreen) return {kind:'previous-green', point:null, previousGreen};
  const remembered = lastGood && lastGood.hole === n() && lastGood.roundId === book.current.id ? lastGood : null;
  if (resumeAt) {
    // After the phone wakes, old numbers stay dimmed until a fix under five seconds old arrives.
    if (live && s.timestamp >= resumeAt - FRESH_MS) resumeAt = 0;
    else if (now - resumeAt < 15000 && s.status !== 'denied') return {kind: 'updating', point: remembered && now - remembered.time < WEAK_AFTER_MS * 5 ? remembered.point : null};
    else resumeAt = 0;
  }
  // Far from this hole (the car park, another hole): no 4-digit numbers, no club, no shot filed from there (2.29.4).
  if (live && farOff(s)) return {kind: 'far', point: null, accuracy: s.accuracy};
  if (live) {
    if (unconfirmedBalls[n()]) { delete unconfirmedBalls[n()]; savePrefs(); }
    lastGood = {hole: n(), roundId: book.current.id, point: s.point, time: s.timestamp || now};
    return {kind: s.accuracy <= GOOD_M ? 'good' : 'fair', point: s.point, accuracy: s.accuracy, outside: s.status === 'outside'};
  }
  // A signal lost while GPS is on is never dressed as tee numbers: the last fix dims, then gives way to dashes.
  if (s.watching && ['inaccurate', 'stale', 'unavailable'].includes(s.status)) {
    const age = remembered ? now - remembered.time : null;
    return {kind: 'weak', point: remembered && age < WEAK_AFTER_MS ? remembered.point : null, age};
  }
  if (s.status === 'waiting') return {kind: 'finding', point: null};
  return {kind: 'off', point: null, denied: s.status === 'denied' || geoPermission === 'denied'};
}
function farOff(s) { return s.status === 'outside' && s.point && distanceYards(n(), s.point, data().green) > (data().yards || 400) + 150; }
const awayFromHole = s => fixAwayFromHole(n(), s, p => distanceYards(n(), p, data().green), (data().yards || 400) + 150);
// A no-break space keeps the number with its unit when a line wraps ("15 s ago" never breaks after the 15). Display only.
const agoText = ms => ms < 60000 ? Math.max(1, Math.round(ms / 1000)) + '\u00a0s ago' : Math.round(ms / 60000) + '\u00a0min ago';
const isSame = (a, b) => a && b && Math.abs(a.x - b.x) < .00001 && Math.abs(a.y - b.y) < .00001;
const spotName = p => Object.entries(data().spots).find(([, s]) => isSame(s, p))?.[0];
function nearestLie(point) { const spot = spotName(point); return spot === 'green' ? 'green' : spot === 'fringe' ? 'fringe' : spot === 'tee' ? 'tee' : (lieAt(n(), point) || 'unknown').toLowerCase(); }
function ballOnGreen(sig) { return !!sig.point && SOLID.includes(sig.kind) && nearestLie(sig.point) === 'green'; }
function puttingBall(sig) {
  const h = round.hole();
  if (previewSession || book.isEditing || preview() || holeDone(h) || pending) return null;
  const known = h.puttStart || h.shots.at(-1)?.end;
  const recorded = validPos(known) && onGreen(n(), known) ? known : null;
  if (!sig.point || !SOLID.includes(sig.kind)) return recorded;
  if (!onGreen(n(), sig.point)) return null;
  return recorded && (sig.kind === 'good' || sig.kind === 'fair') ? recorded : sig.point;
}
// A spot off the hole's own map has no distance on it, so it is never 'near' anything.
const within = (p, target, m) => { const d = metresBetween(n(), p, target); return d !== null && d <= m; };
const inFrame = p => ({x: Math.min(1, Math.max(0, p.x)), y: Math.min(1, Math.max(0, p.y))});
const offFrame = p => !!p && !onHoleMap(p);
const onTee = p => !round.hole().shots.length && within(p, data().tee, 40);
function previousGreenForFix(fix) {
  if (!isCourse() || round.hole().shots.length || !Number.isFinite(fix.lat) || !Number.isFinite(fix.lon)) return null;
  const sequence = order(), index = sequence.indexOf(n()), previous = index > 0 ? sequence[index - 1] : null;
  if (!previous) return null;
  const point = positionOnHole(previous, fix.lat, fix.lon);
  return validPos(point) && onGreen(previous, point) ? previous : null;
}
function wind() {
  return counting() ? null : round.state.wind || null;
}
// ---- Today's pin: set by eye on a close view of the green. It holds for that hole the rest of the day, on this phone only. ----
const dayKey = (date = Date.now()) => { const d = new Date(date); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
let pinDraft = null, refreshPinSheet = null;
let greenPinUndo = null;
function dailyPin(hole) {
  const p = prefs.pins;
  return p?.day === dayKey() && validPos(p.holes?.[hole]) ? p.holes[hole] : null;
}
function usesTodaysPin() {
  return isCourse() && !counting() && !book.isEditing && book.current?.startedAt && dayKey(book.current.startedAt) === dayKey();
}
function savedPin(hole = n()) {
  const h = round.hole(hole);
  if (Object.hasOwn(h, 'greenPin')) return h.greenPin;
  if (!isCourse() || counting() || book.isEditing || (holeDone(h) && !usesTodaysPin())) return null;
  return dailyPin(hole);
}
// While the pin sheet is open the top bar follows the thumb.
function pinAt(hole = n()) { return pinDraft && pinDraft.hole === hole ? pinDraft.point : savedPin(hole); }
// What the big number, plays-like, Track's club and the mark's second leg measure to.
const goal = () => pinAt() || data().green;
// Release 2 item 11: "middle", the word the header uses ("Middle · metres").
const goalWord = () => pinAt() ? 'pin' : 'middle';
function writeDailyPin(hole, point) {
  const day = dayKey(), holes = prefs.pins?.day === day ? {...prefs.pins.holes} : {};
  if (point) holes[hole] = {...point}; else delete holes[hole];
  savePrefs({pins:{day, holes}, pinHint:1});
}
function setPin(hole, point) {
  if (n() === hole && !preview()) {
    round.saveGreen({pin:point});
    if (!usesTodaysPin()) return;
  }
  if (isCourse() && !counting()) writeDailyPin(hole, point);
}
function playsAvailable() {
  return !previewSession && !counting() && !simpleViewOn() && !book.isEditing && (hasPlayViews(n()) || casual());
}
function playsEnabled() {
  const oldPilot = prefs.pilotPlays ?? prefs.hole1Plays;
  const previous = oldPilot === true || prefs.pro === true || (oldPilot == null && prefs.pro == null);
  return playsAvailable() && (prefs.playsLike ?? previous);
}
function setPlays(on) {
  if (!playsAvailable()) return;
  savePrefs({playsLike:on});
  if (on) refreshRoundWeather();
  render();
}
function strokeReference(sig) {
  if (sig.paused || sig.lastFix) return null;
  if (!casual() || !round.state.tracking || !['off', 'far', 'placed', 'practice', 'weak', 'finding', 'updating'].includes(sig.kind)) return null;
  // On 12 the remembered fix drives both rows until it expires, then both clear.
  if (hasPlayViews(n()) && sig.kind === 'weak') return null;
  const shots = round.hole().shots, last = shots.at(-1);
  if (!last || last.penalty) return null;
  const point = validPos(last.end) ? last.end : last.pos;
  if (!validPos(point) || (SOLID.includes(sig.kind) && !isSame(sig.point, point))) return null;
  return {point, label:'Shot ' + shotStrokeNumber(shots,shots.length-1) + (validPos(last.end) ? ' landing' : ' start')};
}
function playsOrigin(sig) {
  if (sig.paused || sig.lastFix) return null;
  if (sig.point && (SOLID.includes(sig.kind) || sig.kind === 'viewpoint')) return sig.point;
  // Hole 12 (Daniel, 39.9): a weak fix keeps the last good one, dashed with its age, never the shot's start.
  if (hasPlayViews(n()) && casual() && sig.kind === 'weak' && sig.point) return sig.point;
  const recorded = strokeReference(sig);
  if (recorded) return recorded.point;
  if (teeTrusted(n()) && ['off', 'far', 'preview', 'previous-green'].includes(sig.kind)) return data().tee;
  return null;
}
function savedShotWeatherOrigin() {
  if (!round.state.tracking) return null;
  const shots = round.recap(n()).shots, last = shots.at(-1);
  if (!last) return null;
  if (validPos(last.finish) && !onGreen(n(), last.finish)) {
    return {point:last.finish, label:'Shot ' + shotStrokeNumber(shots,shots.length-1) + ' landing', landingId:last.id};
  }
  // A shot already on the green has no further carry. Review the approach from its recorded start.
  for (let i = shots.length - 1; i >= 0; i--) {
    if (validPos(shots[i].pos) && !onGreen(n(), shots[i].pos)) {
      return {point:shots[i].pos, label:'Shot ' + (i + 1) + ' start'};
    }
  }
  return null;
}
function weatherOriginForHud(mode, sig) {
  if (mode === 'saved') return !counting() && !book.isEditing ? savedShotWeatherOrigin() : null;
  if (!['three', 'tee', 'mark', 'ask'].includes(mode)) return null;
  const recorded = strokeReference(sig);
  if (recorded) return recorded;
  const point = playsOrigin(sig);
  if (!point) return null;
  const label = sig.kind === 'viewpoint' ? measurementView()?.label || 'Viewpoint' :
    sig.recordedLanding ? 'Last landing' : sig.roundTee || !sig.point ? mapTeeLabel() : 'Ball position';
  return {point, label};
}
function windLine(mode, sig, basis = weatherOriginForHud(mode, sig)) {
  const target = goal();
  const origin = basis || (mode === 'saved' ? savedShotWeatherOrigin() : null);
  const hasShotLine = origin && distanceYards(n(), origin.point, target) >= 1;
  const base = bearingDeg(n(), hasShotLine ? origin.point : data().tee, target);
  const from = !hasShotLine ? 'the tee' : sig.kind === 'viewpoint' ? 'this viewpoint' :
    origin.label === 'Ball position' ? 'your ball' : origin.label.toLowerCase();
  return {base, heading:hasShotLine || mode === 'tee' ? base : null, from,
    destination:pinAt() ? 'the pin' : 'the middle of the green'};
}
function windDirectionArrow(w, {heading, destination}) {
  if (!(w?.mph > 0) || !Number.isFinite(w.deg) || heading == null) return '';
  // Forecast bearings describe where wind comes from. The arrow follows where it blows.
  const angle = (Math.round(w.deg + 180 - heading) + 360) % 360;
  const directions = ['toward the green', 'ahead and right', 'left to right', 'back and right',
    'toward you', 'back and left', 'right to left', 'ahead and left'];
  const label = 'Wind blowing ' + directions[Math.round(angle / 45) % 8] + ' as you face ' + destination;
  return '<i class="wind-arrow" style="transform:rotate(' + angle + 'deg)" role="img" aria-label="' + label + '" title="' + label + '">' + icon('arrowUp') + '</i>';
}
const signedDistance = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
function weatherSteps(measured, result) {
  // Each effect moves the displayed distance. Endpoints use the same rounding as the HUD.
  let yards = measured;
  function step(change) {
    if (!Number.isFinite(change)) return null;
    const before = Number(num(Math.max(0, yards)));
    yards += change;
    return Number(num(Math.max(0, yards))) - before;
  }
  return {wind:step(result.windYd), temperature:step(result.tempYd), slope:step(result.heightYd), rise:result.dz};
}
function renderCourseWeather(w, arrow, effects, editable) {
  const host = $('hudWind');
  // Keep the same button focused when GPS or a distance changes while the golfer is using it.
  const tag = editable ? 'button' : 'span';
  let strip = host.querySelector(tag + '.course-weather');
  if (!strip) {
    strip = document.createElement(tag);
    strip.className = 'course-weather';
    if (editable) {
      strip.type = 'button';
      strip.setAttribute('aria-haspopup', 'dialog');
      strip.onclick = () => openWind();
    }
    host.replaceChildren(strip);
  }
  const {label, svg} = weatherAppearance(w?.weatherCode, w?.isDay);
  const temp = Number.isFinite(w?.tempC) ? w.tempC + '°C' : '';
  const hasWind = Number.isFinite(w?.mph);
  const extra = [];
  if (effects?.temperature) extra.push('temp ' + signedDistance(effects.temperature));
  if (effects?.slope) extra.push('slope ' + signedDistance(effects.slope));
  let markup = '<span class="sr-only">Weather. </span>';
  if (temp || hasWind || Number.isInteger(w?.weatherCode)) {
    const wind = hasWind ? (w.mph === 0 ? 'Calm' : effects?.wind != null ? 'wind ' + signedDistance(effects.wind) : previewSession ? windText(w) : w.mph + ' mph') : 'Wind —';
    const temperature = temp || '<span aria-hidden="true">—°C</span><span class="sr-only">Temperature unavailable</span>';
    const windMarkup = hasWind ? wind : '<span aria-hidden="true">' + wind + '</span><span class="sr-only">Wind unavailable</span>';
    markup += '<span class="course-weather-temp">' + svg + '<span class="sr-only">' + label + '. </span>' + temperature + '</span>' +
      '<span class="course-weather-wind">' + (arrow || '') + windMarkup + '</span>';
    if (extra.length) markup += '<span class="course-weather-effects">' + extra.join(' · ') + '</span>';
  } else {
    markup += svg + (forecastRequests.has(book.current.id) ? 'Loading…' : editable ? 'Set weather' : 'Unavailable');
    if (effects?.slope) markup += '<span class="course-weather-fallback">slope ' + signedDistance(effects.slope) + '</span>';
  }
  strip.title = [label, temp, hasWind ? 'Wind ' + w.mph + ' mph' : '', ...extra].filter(Boolean).join(' · ');
  strip.innerHTML = markup;
}
// Release 38. On the light round screen the conditions are one row under the numbers: the temperature, the wind and the
// slope, each with what it adds or takes off when plays-like is on. The row opens the same weather sheet as before.
function renderConditions(w, arrow, effects, editable) {
  const host = $('hudConditions'), show = lightSkin() && !counting() && editable;
  host.hidden = !show;
  if (!show) return;
  let row = host.querySelector('button.conditions');
  if (!row) {
    row = document.createElement('button');
    row.type = 'button'; row.className = 'conditions';
    row.setAttribute('aria-haspopup', 'dialog');
    row.onclick = () => openWind();
    host.replaceChildren(row);
  }
  const hasWind = Number.isFinite(w?.mph), hasTemp = Number.isFinite(w?.tempC);
  const fx = v => v == null ? '' : '<b class="cond-fx">' + (v === 0 ? '0' : signedDistance(v)) + '</b>';
  const say = v => v == null ? '' : v === 0 ? ', no change' : ', ' + (v > 0 ? 'adds ' : 'takes off ') + Math.abs(v);
  const appearance = weatherAppearance(w?.weatherCode, w?.isDay);
  if (isPilotHole(n())) {
    const glyph = $('focusWeatherIcon');
    const sky = [w?.weatherCode, w?.isDay].join('/');
    if (glyph.dataset.condition !== sky) {
      glyph.innerHTML = appearance.svg;
      glyph.dataset.condition = sky;
    }
    const windReading = hasWind ? (w.mph === 0 ? 'calm' : w.mph + ' mph wind') : '';
    $('focusWeatherReading').textContent = ['Weather', appearance.label, windReading].filter(Boolean).join(', ');
  }
  const parts = [], spoken = [];
  if (hasTemp || hasWind) {
    const {label, svg} = appearance;
    const tempShown = hasTemp ? Math.round(w.tempC) : null;
    parts.push('<span class="cond">' + svg + '<span>' + (hasTemp ? tempShown + '°C' : '—°C') + '</span>' + (hasTemp ? fx(effects?.temperature) : '') + '</span>');
    spoken.push(label + (hasTemp ? ', ' + tempShown + ' degrees' + say(effects?.temperature) : ', temperature not set'));
  }
  if (hasWind) {
    const windShown = w.mph === 0 ? 'Calm' : windText(w);
    parts.push('<span class="cond">' + (w.mph > 0 ? arrow || '' : '') + '<span>' + windShown + '</span>' + fx(effects?.wind) + '</span>');
    spoken.push((w.mph === 0 ? 'calm' : 'wind ' + windShown) + say(effects?.wind));
  } else {
    parts.push('<span class="cond cond-set">' + (forecastRequests.has(book.current.id) ? 'Loading…' : hasTemp ? 'Set wind' : 'Set weather') + '</span>');
    spoken.push(forecastRequests.has(book.current.id) ? 'loading the forecast' : 'wind unavailable');
  }
  if (effects?.slope != null) {
    const s = effects.slope, rise = effects.rise, word = rise < 0 ? 'Downhill' : rise > 0 ? 'Uphill' : 'Level';
    parts.push('<span class="cond"><i class="cond-slope" data-slope="' + (rise < 0 ? 'down' : rise > 0 ? 'up' : 'level') + '" aria-hidden="true">' + icon('arrowUp') + '</i><span class="cond-word">' + word + '</span><span class="cond-slope-label">Slope</span>' + fx(s) + '</span>');
    spoken.push(word.toLowerCase() + say(s));
  } else if (effects) {
    parts.push('<span class="cond">Slope —</span>');
    spoken.push('slope unavailable');
  }
  const markup = parts.join('') + '<i class="cond-go" aria-hidden="true">' + icon('chevron') + '</i>';
  if (row.dataset.markup !== markup) { row.innerHTML = markup; row.dataset.markup = markup; }
  row.setAttribute('aria-label', 'Conditions: ' + spoken.join('; ') + '. Open the weather for this hole');
}
function adjustment(from, to) {
  if (!from || !to || !playsEnabled()) return null;
  // 42.0.9 (item 1(b)): a plays-like distance only from the hole's complete ground heights (no slope-less number first).
  if (!groundComplete(n())) { renderWhenSettled('ground:' + n(), whenGroundComplete(n())); return null; }
  const delta = playsLike(n(), from, wind(), to);
  return delta.known ? delta : null;
}
function playsDistance(from, to) {
  const delta = adjustment(from, to);
  return delta ? fmt(Math.max(0, distanceYards(n(), from, to) + delta.total)) : null;
}

function measurementView() {
  if (counting() || route !== 'play' || !hasPlayViews(n()) || pending || planOpen || sheetOpen() === 'putts') return null;
  if (!groundView || groundView.context !== planKey()) return null;
  if (firstCamera === 'model-ground') return groundView;
  return !firstCamera.startsWith('model-') && groundView?.inspectingFeatures ? groundView : null;
}
function activeGroundView() {
  return firstCamera === 'model-ground' ? measurementView() : null;
}
function playMapBall(sig, {savedHole, viewpoint, puttFrom, fromTee, tee}) {
  // A scored hole shows the shot record, not the last live or practice fix.
  // Deliberate viewpoints and first-putt edits still have a position.
  const position = puttFrom || (savedHole && !viewpoint ? null : sig.point || (fromTee ? tee : null));
  const ball = !position || (sig.kind === 'placed' && sig.recordedLanding && !puttFrom) ? 'none' :
    fromTee ? 'hollow' : sig.kind === 'fair' ? 'amber' : sig.kind === 'weak' || sig.kind === 'updating' ? 'hollow' : 'solid';
  return {position, ball};
}
function hudDestination(mode) {
  if (previewSession || pending || planOpen === 'drag' || mode === 'mark') return null;
  if (sheetOpen() === 'putting-green') return 'putting-green';
  if (sheetOpen() === 'pin') return 'pin';
  if (mode === 'green' && !book.isEditing && !preview() && !cardDraft?.greenDraft) return openingLayoutHole() ? 'pin' : 'putting-green';
  if (mode === 'saved' || (counting() && (mode === 'ask' || book.isEditing))) return 'card';
  if (mode === 'ask') return null;
  if (!counting() && mode === 'green' && !preview()) return 'green-editor';
  if (book.isEditing) return 'card';
  if (preview() || (sheetOpen() === 'card' && cardDraft?.greenDraft)) return null;
  return 'pin';
}
// Hole 12 (Daniel, 39.9): inside 30 m the front and back are where his own line to the flag crosses the green.
function twelfthEdges(p, pin = goal()) {
  if (!hasPlayViews(n()) || !casual() || !validPos(p) || onGreen(n(), p)) return null;
  if (metresBetween(n(), p, pin) > 30) return null;
  return greenEdgesOnLine(HOLES[n()].rings.green, p, pin);
}
function renderHud(liveSignal = signal()) {
  const viewpoint = measurementView();
  const reviewingGround = !!(previewSession && viewpoint && firstCamera === 'model-ground');
  const sig = viewpoint ? {kind:'viewpoint', point:viewpoint.point} : liveSignal;
  const d = data(), hud = $('hud'), nums = $('hudNums'), live = !book.isEditing && !preview(), h = round.hole();
  const set = (f, c, b) => { $('front').textContent = f; $('centre').textContent = c; $('back').textContent = b; };
  let edges = d;
  const from = p => {
    edges = twelfthEdges(p) || d;
    set(num(distanceYards(n(), p, edges.front)), num(distanceYards(n(), p, goal())), num(distanceYards(n(), p, edges.back)));
  };
  const green = ballOnGreen(sig) || !!puttingBall(sig);
  const recorded = strokeReference(sig);
  let mode = 'three', text = '', word = '';
  const markNow = dragging && !fairwayView() && currentTarget() ? targetInfo(sig) : null;
  const viewpointOnGreen = !!(viewpoint && !reviewingGround && onGreen(n(), viewpoint.point));
  if (viewpoint && !viewpointOnGreen) from(viewpoint.point);
  else if (viewpointOnGreen) { mode = 'green'; word = 'On the green'; }
  else if (markNow?.length) mode = 'mark';
  else if (live && askNextTee()) { mode = 'ask'; word = 'Check nearby tee'; }
  else if (holeDone(h) && !preview()) { mode = 'saved'; word = 'Saved · ' + (h.pickedUp ? 'picked up' : scoredAs(h.gross, cardHole().par)); }
  else if (green) { mode = 'green'; word = 'On the green'; }
  else if (sig.paused) set('—', '—', '—');
  else if (recorded) from(recorded.point);
  else if (sig.point) from(sig.point);
  else if (['weak', 'updating', 'finding'].includes(sig.kind)) {
    if (!h.shots.length && teeTrusted(n()) && validPos(d.tee)) { from(d.tee); mode = 'tee'; }
    else set('—', '—', '—');
  }
  else if (previewSession || teeTrusted(n())) { from(d.tee); mode = 'tee'; }
  else { set('', num(cardHole().yards), ''); mode = 'card'; }
  const compactSaved = mode === 'saved' && isPilotHole(n()) && lightSkin() && mapFocusSelected();
  const weatherOrigin = compactSaved ? null : weatherOriginForHud(mode, sig), origin = weatherOrigin?.point;
  const pl = adjustment(origin, goal()), on = !!pl;
  const savedYards = mode === 'saved' && pl ? distanceYards(n(), origin, goal()) : null;
  const savedDistance = savedYards == null ? '' : fmt(savedYards) + ' to ' + goalWord() +
    ' · plays ' + fmt(Math.max(0, savedYards + pl.total));
  // A good fix is its dot alone (O17): "±4 m" is detail. Anything less always says its word.
  const fromMapTee = mode === 'tee' || (sig.kind === 'practice' && !sig.recordedLanding && isSame(sig.point, d.tee));
  const approximateTee = fromMapTee && teeAssumed(n());
  const otherTeeRef = usingOtherTeeRef(n());
  if (weatherOrigin && (recorded || mode === 'saved' || (mode === 'mark' && !sig.point))) text = weatherOrigin.label;
  else if (viewpoint) text = reviewingGround ? '' :
    (viewpoint.label === 'Ball position' && liveSignal.recordedLanding
      ? (liveSignal.landingNumber ? 'Shot ' + liveSignal.landingNumber + ' landing' : 'Last landing')
      : viewpoint.label);
  else if (sig.recordedLanding) text = sig.landingNumber ? 'Shot ' + sig.landingNumber + ' landing' : 'Last landing';
  else if (locationOff(sig)) text = 'Location off';
  else if (sig.kind === 'previous-green') text = 'From the tee · still on ' + ordinal(sig.previousGreen) + ' green';
  else if (sig.roundTee || approximateTee || (fromMapTee && otherTeeRef)) text = ['finding', 'updating', 'weak'].includes(sig.kind) ? mapTeeLabel() + ' · GPS…' : mapTeeLabel();
  else if (sig.kind === 'good') text = sig.outside ? 'Off this hole' : '';
  else if (sig.kind === 'fair') text = 'GPS ±' + Math.ceil(sig.accuracy) + ' m';
  else if (sig.kind === 'weak') text = sig.paused ? 'Waiting for GPS' : sig.lastFix ? 'Last fix' : 'Weak';
  else if (sig.kind === 'far') text = mode === 'tee' ? (otherTeeRef ? 'Away · ' + mapTeeLabel().toLowerCase() : 'Away · from the tee') : 'Away from this hole';
  else if (sig.kind === 'off' && mode === 'tee') text = otherTeeRef ? mapTeeLabel() : 'From ' + teeLabel().toLowerCase();
  else if (sig.kind === 'off' && mode === 'card') text = unit === 'm' ? 'Card metres' : 'Card yards';
  else text = ({updating: 'Updating…', finding: 'Finding you…', off: 'GPS off', placed: 'Placed', practice: 'Practice', preview: 'Preview', saved: 'Saved round', review: 'Review · from the tee'})[sig.kind];
  hud.dataset.signal = sig.kind; hud.dataset.mode = mode;
  hud.dataset.slim = String(headerSlim(liveSignal));
  nums.dataset.mode = mode;
  const editSaved = mode === 'saved';
  const destination = hudDestination(mode);
  const distances = ['three', 'tee', 'card'].includes(mode)
    ? [mode !== 'card' && 'Front ' + $('front').textContent, (pinAt() ? 'Pin ' : 'Middle ') + $('centre').textContent, mode !== 'card' && 'Back ' + $('back').textContent, unit === 'm' ? 'metres' : 'yards'].filter(Boolean).join(', ')
    : word;
  const showsGreen = destination === 'pin' || destination === 'putting-green';
  const pinOpen = showsGreen && sheetOpen() === destination;
  const actionLabel = showsGreen ? (pinOpen ? 'Close' : 'View') + ' Hole ' + n() + ' green' : destination === 'green-editor' ? 'Edit the ball, flag and putts' : destination === 'card' ? (editSaved ? 'Edit Hole ' + n() + ' score' : 'Open Hole ' + n() + ' scorecard') : '';
  const savedPuttsText = mode === 'saved' && Number.isInteger(h.putts)
    ? (h.putts === 0 ? '0 putts (chip-in)' : plural(h.putts, 'putt'))
    : '';
  const compactSavedSub = savedPuttsText ? savedPuttsText + ' · Edit score ›' : 'Edit score ›';
  const savedSubLine = [savedPuttsText, savedDistance].filter(Boolean).join(' · ');
  nums.setAttribute('aria-label', [distances, savedPuttsText, savedDistance, actionLabel].filter(Boolean).join('. ') || 'Green distances');
  $('hudGreenCue').hidden = !showsGreen;
  $('hudGreenCue').textContent = pinOpen ? 'Close green' : 'View green ›';
  nums.dataset.dim = String(!!sig.point && (sig.kind === 'weak' || sig.kind === 'updating'));
  const wordHtml = (mode === 'saved' && !editSaved ? icon('check') : '') + esc(word) + (editSaved ? icon('edit') : '');
  $('hudWord').hidden = !word;
  $('hudWord').innerHTML = compactSaved
    ? '<span class="saved-score-line">' + esc(word) + '</span><small>' + esc(compactSavedSub) + '</small>'
    : savedSubLine
      ? '<span class="saved-score-line">' + wordHtml + '</span><small>' + esc(savedSubLine) + '</small>'
      : wordHtml;
  $('hudWord').classList.toggle('with-shot-distance', compactSaved || !!savedSubLine);
  $('hudMark').hidden = mode !== 'mark';
  if (mode === 'mark') $('hudMark').innerHTML = markNow.map(m => '<div class="mk"><p><b>' + m.num + '</b>' + (m.club ? '<span class="pill-club' + (m.short != null ? ' is-short' : '') + '">' + esc(m.club) + '</span>' : '') + '</p><small>' + esc(m.tag || m.sub) + '</small></div>').join('');
  const gpsStatus = sig.kind === 'good' && !(mode === 'saved' && weatherOrigin);
  // The status dot carries words on every light-skin hole, not only on holes 1 to 3.
  const rawSignalLabel = lightSkin() ?
    (sig.kind === 'good' && !sig.outside && gpsStatus ? 'GPS good' : sig.kind === 'weak' && !recorded && !sig.paused && !sig.lastFix ? 'GPS weak' :
      sig.kind === 'placed' && !sig.roundTee && !sig.recordedLanding && !recorded ? 'Ball placed' : text) : text;
  $('hudSignalText').textContent = String(rawSignalLabel || '').replace(/^Estimated /i, 'Est. ');
  const signalBadge = $('hudSignalText').parentElement;
  const offerLocation = !phonePreview && live && isCourse() && !viewpoint && !pending && !planOpen &&
    !holeDone(h) && !h.shots.length && !gps.state.watching && (sig.kind === 'off' || sig.roundTee) &&
    // J10-6: with location off the pill says so and "Turn location on" sits with "Place me on the map" in the strip slot.
    !locationOff(sig);
  const offerPlaceTee = offerLocation && otherTeeRef && canMoveRoundTee();
  $('hudLocation').hidden = !offerLocation;
  if (offerLocation) {
    $('hudLocation').dataset.action = offerPlaceTee ? 'placetee' : 'gps';
    const rawSource = offerPlaceTee
      ? teeLabel(teeReference(n()).referenceTee) + ' ref'
      : (text || mapTeeLabel());
    $('hudLocationSource').textContent = rawSource.replace(/^Estimated /i, 'Est. ');
    const strong = $('hudLocation').querySelector('strong');
    if (strong) strong.textContent = offerPlaceTee ? 'Place ' + teeLabel().toLowerCase() : 'Use GPS';
  }
  signalBadge.hidden = reviewingGround || offerLocation;
  const tappableSignal = isUxPilotHole() && isCourse() && !book.isEditing && !preview() && !signalBadge.hidden;
  signalBadge.classList.toggle('is-tappable', tappableSignal);
  if (tappableSignal) {
    signalBadge.setAttribute('role', 'button');
    signalBadge.setAttribute('tabindex', '0');
    signalBadge.setAttribute('aria-haspopup', 'dialog');
    signalBadge.setAttribute('aria-label', (gpsStatus ? 'GPS good, within ' + Math.ceil(sig.accuracy) + ' metres' : text || 'GPS status') + '. Tap for GPS and distance options');
  } else {
    signalBadge.setAttribute('role', 'status');
    signalBadge.removeAttribute('tabindex');
    signalBadge.removeAttribute('aria-haspopup');
    signalBadge.setAttribute('aria-label', gpsStatus ? 'GPS good, within ' + Math.ceil(sig.accuracy) + ' metres' : text || '');
  }
  signalBadge.title = gpsStatus ? '±' + Math.ceil(sig.accuracy) + ' m' : '';
  hud.dataset.plays = String(on);
  let centrePlaysNumber = '';
  for (const [id, target] of [['frontPlays', edges.front], ['centrePlays', goal()], ['backPlays', edges.back]]) {
    const delta = id === 'centrePlays' ? pl : adjustment(origin, target);
    const adjusted = delta ? num(Math.max(0, distanceYards(n(), origin, target) + delta.total)) : '';
    $(id).textContent = delta ? (id === 'centrePlays' ? 'plays ' : '') + adjusted : '';
    if (id === 'centrePlays') centrePlaysNumber = delta ? adjusted : '';
    if (delta) {
      const edge = id === 'frontPlays' ? 'Front' : id === 'backPlays' ? 'Back' : pinAt() ? 'Pin' : 'Middle';
      $(id).setAttribute('aria-label', edge + ' plays like ' + adjusted + ' ' + unit);
    }
    else $(id).removeAttribute('aria-label');
  }
  if (isPilotHole(n())) syncFocusYardageDescription();
  if (n() === 3) syncFocusDistanceDock();
  const w = wind();
  const {par, index} = cardHole();
  $('hudName').textContent = holeName(n());
  // Release 2 item 12 (J9-5): with a handicap, a hole where a shot is received reads "Par 4 · Index 2 · ● 1 shot".
  const hcpNow = !preview() && !previewSession ? handicapFor(book.current) : null;
  const received = Number.isInteger(hcpNow) && Number.isInteger(index) ? shotsReceived(hcpNow, index) : 0;
  if (received > 0) $('hudPar').innerHTML = esc(metaLine({par: par ?? '—', index})) + ' · <span class="hud-shots"><i aria-hidden="true"></i>' + plural(received, 'shot') + '</span>';
  else $('hudPar').textContent = metaLine({par: par ?? '—', index: index ?? '—', length: num(cardHole().yards), unit});
  // The par line names a score-only round (the gold button now names the action). CSS drops it where the row is too tight.
  if (!round.state.tracking && !preview() && !book.isEditing) $('hudPar').dataset.mode = 'Score only'; else delete $('hudPar').dataset.mode;
  // Centre says the numbers can be tapped for the pin; once set, the box says Pin.
  const pinned = !!pinAt();
  nums.dataset.pin = String(pinned);
  // Release 1: plain words under the middle number; the pencil and flag marks are gone (the numbers are still the button).
  // Release 2 (J10-7): in look mode during a round the numbers are from the tee.
  // Release 3 (J10-6): with location off, the numbers are from the round's tee and say so.
  $('centreLabel').textContent = lookingAround() ? 'From the ' + teeName(book.active.state.tee || 'white').toLowerCase() + ' tee' :
    centreWords(pinned, unit, locationOff(sig) && mode === 'tee' ? teeName(round.state.tee || 'white').toLowerCase() : '');
  const arrow = previewSession ? '' : windDirectionArrow(w, windLine(mode, sig, weatherOrigin));
  const effects = origin && playsEnabled() ? weatherSteps(distanceYards(n(), origin, goal()), pl || {}) : null;
  hud.classList.toggle('has-course-weather', !counting());
  $('hudWind').hidden = counting();
  if (!counting()) renderCourseWeather(w, arrow, effects, live);
  renderConditions(w, arrow, effects, live && !previewSession);
  // The plays pill (casual only: `on` is false in competition and Simple view) and the amber GPS banner.
  const playsText = on && !counting() && ['three', 'tee'].includes(mode) ? playsWords(centrePlaysNumber, effects) : '';
  $('hudPlays').hidden = !playsText;
  $('hudPlays').innerHTML = playsText ? icon('wind') + '<span>' + esc(playsText) + '</span>' : '';
  const warnText = lightSkin() && !viewpoint ? gpsWarning({kind: sig.kind, hasPoint: !!sig.point, ago: sig.age != null ? agoText(sig.age) : '', mode, denied: !!sig.denied, canUseGps: offerLocation && !offerPlaceTee, locationOff: locationOff(sig)}) : '';
  $('hudWarn').hidden = !warnText;
  if (warnText && $('hudWarn').dataset.text !== warnText) { $('hudWarn').dataset.text = warnText; $('hudWarn').innerHTML = alertIcon() + '<span>' + esc(warnText) + '</span>'; }
  $('countChip').hidden = !live || !counting();
  if (route === 'play') document.title = ('Hole ' + n() + (previewSession ? ' planner' : '')) + ' · Roscommon';
  $('holeNumber').textContent = String(n());
  const o = previewSession ? HOLE_NUMBERS : order(), behind = o.slice(0, o.indexOf(n())).some(x => !holeDone(round.hole(x)));
  $('holeBtn').setAttribute('aria-label', 'Go to a hole' + (live && behind ? '. A hole behind you has no score' : ''));
  const i = o.indexOf(n());
  // Release 2: the arrows are hidden (item 6) and may leave the shells; nothing below needs them.
  if ($('dockPrev')) { $('dockPrev').disabled = o[i - 1] == null; $('dockPrev').setAttribute('aria-label', o[i - 1] == null ? 'Previous hole' : 'Previous hole, the ' + ordinal(o[i - 1])); }
  if ($('dockNext')) { $('dockNext').disabled = o[i + 1] == null; $('dockNext').setAttribute('aria-label', o[i + 1] == null ? 'Next hole' : 'Next hole, the ' + ordinal(o[i + 1])); }
  $('editBanner').hidden = !book.isEditing;

  return liveSignal;
}

// ---- Clubs: what Track names, and the arcs on the map. Casual rounds only. ----
const planChoice = new Map(), planKey = () => book.current.id + ':' + n();
let planOpen = null, dragTemp = 0, planFromWhy = false;
let planMemo = {key: '', plan: null};
// ---- 42.0.9 (item 1(b)): a plan only from complete inputs ----
// A club and an aim are worked out only once everything the plan stands on has arrived: the hole's ground heights (wind.js
// groundComplete: its own grid, its survey, or 'flat' when the survey cannot be read), the bag's TrackMan file (read once at
// start: the driver's pattern and the carries) and any forecast for this round that is still on its way. Until then nothing is
// planned or shown, and the render after the last of them plans from complete data. So the same inputs give the same plan
// before and after a reload, whatever order they arrive in.
function renderWhenSettled(key, promise) {
  if (planWaits.has(key)) return;
  planWaits.add(key);
  Promise.resolve(promise).catch(() => null).finally(() => { planWaits.delete(key); if (route === 'play') render(); });
}
function planInputsReady(hole = n()) {
  let ready = true;
  if (!groundComplete(hole)) { ready = false; renderWhenSettled('ground:' + hole, whenGroundComplete(hole)); }
  // The TrackMan file's own read renders the hole screen when it lands (trackManReady, below).
  if (!bagSeedSettled) ready = false;
  const forecast = !counting() && !wind() && book.current ? forecastRequests.get(book.current.id) : null;
  if (forecast) { ready = false; renderWhenSettled('forecast', forecast); }
  return ready;
}
// What a plan stands on, for the memo keys: the ground it was worked out on and the driver pattern from the TrackMan file.
const planBasisKey = hole => [groundState(hole), bagSeed()?.driverOval8in10 ?? null];
function currentPlan(from, source = 'good') {
  if (!from) return null;
  if (!planInputsReady()) return null;
  if (isPilotHole(n()) && caddieOn() && onTee(from)) {
    const advice = caddieAdvice();
    if (advice?.teePlan && distanceYards(n(), from, advice.from) < 6) return advice.teePlan;
  }
  const carries = casual() && caddieOn() ? adviceCarries() : []; if (!carries.length) return null;
  const pick = planChoice.get(planKey()) || {};
  const gps = source === 'good' || source === 'fair';
  const key = [planKey(), activeTee(), source, gps ? Math.round(from.x * 150) : from.x, gps ? Math.round(from.y * 250) : from.y,
    pick.club, pick.aim, JSON.stringify(carries), JSON.stringify(boundaries(n()).map(b => b.movedM)), !!bagSeed(), caddieModel(), ...planBasisKey(n())].join('|');
  if (planMemo.key !== key) planMemo = {key, plan: teePlan({hole: n(), from, carries, club: pick.club, aim: pick.aim, oval: bagSeed()?.driverOval8in10, ref:caddieModel()})};
  return planMemo.plan;
}
// ---- Caddie (O14): where to aim and which club. Casual rounds only; a round that counts never works it out. ----
const caddiePick = new Map();
let caddieMemo = {key: '', a: null}, flightUntil = 0;
const caddieAvailable = () => casual() && !simpleViewOn() && route === 'play' && !previewSession;
// Release 2 item 4: the comfort level (play/comfort.js) is read from the prefs the app already keeps (D8).
const caddieOn = () => caddieAvailable() && liveAdvice(prefs);
function toggleCaddie() {
  if (!caddieAvailable()) return;
  const next = !caddieOn();
  savePrefs({caddie: next});
  if (!next) caddieDrawerOpen = false;
  render();
}
function renderToolbarAids(ready) {
  const caddie = $('toolbarCaddie'), plays = $('toolbarPlays');
  const lineBtn = $('toolbarLine'), spreadBtn = $('toolbarSpread');
  caddie.hidden = !caddieAvailable();
  plays.hidden = !playsAvailable();
  if (lineBtn) {
    lineBtn.hidden = !caddieAvailable() || !caddieOn();
    lineBtn.setAttribute('aria-checked', String(!aimLineHidden()));
    lineBtn.disabled = !ready;
  }
  if (spreadBtn) {
    spreadBtn.hidden = !caddieAvailable() || !caddieOn();
    spreadBtn.setAttribute('aria-checked', String(openingDispersionShown()));
    spreadBtn.disabled = !ready;
  }
  $('toolbarAids').hidden = caddie.hidden && plays.hidden;
  caddie.setAttribute('aria-checked', String(caddieOn()));
  plays.setAttribute('aria-checked', String(playsEnabled()));
  caddie.disabled = plays.disabled = $('moreAids').disabled = !ready;
}
$('toolbarCaddie').onclick = toggleCaddie;
$('toolbarPlays').onclick = () => setPlays(!playsEnabled());
if ($('toolbarLine')) $('toolbarLine').onclick = () => toggleTwelfthAim();
if ($('toolbarSpread')) $('toolbarSpread').onclick = () => { savePrefs({openingDispersion:!openingDispersionShown()}); render(); };
function visibleCaddieControl() {
  return $('moreAids').offsetWidth ? $('moreAids') : $('toolbarCaddie');
}
$('moreAids').onclick = () => showShotAids({
  caddie:caddieAvailable() ? caddieOn() : null, plays:playsAvailable() ? playsEnabled() : null,
  trigger:visibleCaddieControl,
  apply(aid, enabled) {
    if (aid === 'caddie' && enabled !== caddieOn()) toggleCaddie();
    if (aid === 'plays') setPlays(enabled);
  }
});
const pickKey = () => planKey() + ':' + round.hole().shots.length;
function planningOrigin(sig) {
  if (sig.paused || sig.lastFix) return null;
  const hadFix = lastGood?.roundId === book.current.id && lastGood.hole === n();
  const mayEstimate = !sig.point && !hadFix && !pending && canMoveRoundTee() && !roundTeeStart();
  return caddieOrigin(sig, mayEstimate ? data().tee : null);
}
function teePlanOrigin(sig) {
  if (sig.kind === 'fair' && sig.point) return {point:sig.point, source:sig.kind};
  return caddieOn() ? planningOrigin(sig) : caddieOrigin(sig);
}
// 45.12.52: every plan is scored on the app's Handicap 18 model, whoever is playing (Daniel, 21 Dec 2026).
function caddieModel() { return 'h18'; }
function planCaddieShot(from, lie, carries, pin, w, pl, pick = {}) {
  const ref = caddieModel();
  const tee = lie === 'tee' && cardHole().par >= 4;
  const plan = tee ? teePlan({hole:n(), from, carries:asPlayed(carries, playsFactor(n(), from, w, pl, true)), club:pick.club, aim:pick.aim, oval:bagSeed()?.driverOval8in10, ref}) : null;
  const advice = caddie({hole:n(), from, lie, carries, pin, wind:w, plays:pl, club:pick.club || null, plan, prefer:pick.prefer || null, unit, ref});
  if (advice.club && carries.some(c => c.name === advice.club.name && c.source === 'sample')) {
    advice.club = {...advice.club,source:'sample'};
  }
  return plan ? {...advice, teePlan:plan} : advice;
}
// Hole 12 first: the answer shown for a shot is kept while it is still as good, across views and a reload.
const steadyKey = () => 'roscommon.h' + n() + '-caddie-pick.v2';
function steadyPick(conditions) {
  if (!hasPlayViews(n())) return null;
  try { const v = JSON.parse(session?.getItem(steadyKey()) || 'null'); return v?.shot === aimShotKey() && (conditions == null || v.conditions === conditions) ? v : null; } catch { return null; }
}
function keepSteadyPick(a, conditions) {
  if (!hasPlayViews(n()) || !a || a.silent || !a.club?.name || !a.centre) return;
  const v = {shot:aimShotKey(), conditions, club:a.club.name, centre:{x:a.centre.x, y:a.centre.y}};
  try { if (session?.getItem(steadyKey()) !== JSON.stringify(v)) session?.setItem(steadyKey(), JSON.stringify(v)); } catch {}
}
function snapHalfMetre(p) {
  const h = HOLES[n()];
  if (!p || !h?.widthM || !h?.heightM) return p;
  return {...p, x:Math.round(p.x * h.widthM * 2) / (h.widthM * 2), y:Math.round(p.y * h.heightM * 2) / (h.heightM * 2)};
}
function caddieAdvice(sig = signal()) {
  if (!caddieOn() || (hasPlayViews(n()) && holeDone(round.hole()))) return null;
  if (Date.now() < flightUntil) return {silent: 'flight'};
  const origin = planningOrigin(sig);
  if (!origin) return {silent: 'fix'};
  const p = origin.point;
  const carries = adviceCarries();
  if (!carries.length) return {silent: 'carries'};
  // 42.0.9 (item 1(b)): nothing is planned or kept from half-loaded ground, bag or weather ("Working out the plan").
  if (!planInputsReady()) return {silent: 'ground'};
  const lie = onTee(p) ? 'tee' : nearestLie(p), tee = lie === 'tee' && cardHole().par >= 4, pick = tee ? planChoice.get(planKey()) || {} : {club: caddiePick.get(pickKey())};
  const pin = savedPin(n()), w = wind(), pl = playsEnabled();
  // Smooth GPS jitter only within the same shot. A confirmed or moved tee takes effect immediately.
  const originKey = [pickKey(), activeTee(), origin.source].join('|');
  const near = origin.source === 'good' && caddieMemo.originKey === originKey && distanceYards(n(), caddieMemo.at, p) < 5 ? caddieMemo.at : p;
  // Hole 12: the plan is worked out from the nearest half-metre, so the same spot always gets the same answer.
  const at = hasPlayViews(n()) ? snapHalfMetre(near) : near;
  // 42.0.9 (item 1(b)): the ground the plan stands on and the TrackMan driver pattern are part of what it was worked out from.
  const conditions = JSON.stringify([activeTee(), lie, pl, w, pin, carries, unit, caddieModel(), boundaries(n()).map(b => b.movedM), ...planBasisKey(n())]);
  const context = [originKey, Math.round(at.x * 1e5), Math.round(at.y * 1e5), conditions].join('|');
  const key = [context, pick.club, pick.aim].join('|');
  if (caddieMemo.key === key) return caddieMemo.a;
  const shotLie = lie === 'green' || (lie === 'fringe' && onGreen(n(), p)) ? 'green' : lie === 'tee' ? 'tee' : 'fairway';
  const args = {hole:n(), carries, pin, wind:w, plays:pl, lie:tee ? 'tee' : 'fairway', unit, ref:caddieModel()};
  const advise = (withPlays, choice) => planCaddieShot(at, shotLie, carries, pin, w, withPlays, choice);
  const withNext = a => {
    const legs = a && !a.silent ? nextLegs(args, a) : [];
    return {a, legs, next:nextClub(a, legs[0], carries)};
  };
  let recommended = caddieMemo.recommended;
  if (caddieMemo.context !== context) {
    recommended = withNext(advise(pl, {prefer:steadyPick(conditions)}));
    keepSteadyPick(recommended.a, conditions);
  }
  let active = recommended;
  if (recommended.a?.club && pick.club) {
    if (pick.club === recommended.a.club.name && !pick.aim) {
      active = {...recommended, a:{...recommended.a, personal:true}};
    } else {
      const chosen = advise(pl, pick);
      if (chosen?.club?.name === pick.club) active = withNext({...chosen, personal:true});
    }
  }
  caddieMemo = {key, context, at, originKey, args, recommended, ...active,
    advise:withPlays => withPlays === pl ? active.a : advise(withPlays, active === recommended ? {} : pick)};
  return active.a;
}
// ---- 45.12.54: the shot after the tee ----
// Greens hit from a distance, counted exactly as Stats "Approach shots" counts them: every saved course round, by band.
let bandMemo = {key:'', bands:[]};
function approachRecord(yards) {
  const entries = book.entries().filter(e => e.finishedAt && e.source === 'course');
  const key = entries.length + '|' + entries.map(e => e.id + (e.editedAt || e.finishedAt)).join();
  if (bandMemo.key !== key) bandMemo = {key, bands:approachBands(entries.map(e => roundFacts(e, 'h18', clubTotal)))};
  const at = Math.round(yards), b = bandMemo.bands.find(x => at >= x.lo && at <= x.hi);
  if (!b) return null;
  const u = y => unit === 'm' ? Math.round(y * .9144) : y, name = unit === 'm' ? 'metres' : 'yards';
  return {shots:b.shots, greens:b.greens, words:b.hi === Infinity ? 'over ' + u(b.lo - 1) + ' ' + name : b.lo <= 0 ? 'inside ' + u(b.hi) + ' ' + name : u(b.lo) + ' to ' + u(b.hi) + ' ' + name};
}
// What the hole screen needs for the next shot, from the Caddie's own answer (result): the aim, the honest chance of the green,
// the other clubs, and the way out when trees block the line (3 balls in 10 or more, or a lie marked Recovery).
const BLOCKED = .3;
function nextShot(from, lie, result, carries) {
  const hole = n(), yards = distanceYards(hole, from, data().green), record = approachRecord(yards), shares = result.shares || null, plansOf = result.clubPlans || [];
  const most = Math.max(.01, ...plansOf.map(p => p.shares.green || 0)), lies = ['rough', 'sand'].includes(lie) ? lie : lie === 'recovery' ? 'rough' : 'fairway';
  const chanceOf = s => s ? greenChance({yards, lie:lies, shares:s, record}) * Math.min(1, (s.green || 0) / most) : null;
  const out = {point:result.centre, club:result.club?.name, part:!!result.part, short:result.kind === 'short', synthetic:!!result.club?.synthetic,
    kind:result.kind, aimText:result.aimText, score:result.score ?? null, shares, leavesYd:result.leaves ?? null, sample:result.club?.source === 'sample' || carries.some(c => c.name === result.club?.name && c.source === 'sample'),
    record, yards, reasons:result.reasons || [],
    chance:result.kind === 'short' ? (record?.shots >= 5 ? greenChance({yards, lie:lies, record}) : null) : result.kind === 'strip' || result.kind === 'layup' ? null : chanceOf(shares)};
  // The best plan that reaches the green, where one does, and the tree that stops it.
  // A green plan that mostly finishes short of it is a lay-up, as the Caddie calls its own (caddie.js describe).
  const modeOf = p => p.mode === 'green' && /^Short of/.test(p.aimText || '') && (p.shares.green || 0) < BLOCKED && (p.shares.trees || 0) < BLOCKED ? 'strip' : p.mode;
  // Among the plans for the green, one that is aimed on it comes first: a longer club through the back is not "going for it".
  const greens = plansOf.filter(p => modeOf(p) === 'green' && (!p.basis?.few || p === plansOf[0]));
  const middle = savedPin() || data().green, go = greens.filter(p => onGreen(hole, p.centre)).sort((a, b) => distanceYards(hole, a.centre, middle) - distanceYards(hole, b.centre, middle))[0] || greens[0], stopped = (go?.shares.trees ?? shares?.trees ?? 0) >= BLOCKED;
  if (go) out.go = {name:go.name, point:go.centre, aimText:go.aimText, score:go.score, shares:go.shares, chance:chanceOf(go.shares)};
  if (stopped && result.kind !== 'short') {
    const line = go || {name:result.club?.name, centre:result.centre};
    out.tree = treeOnLine({hole, from, to:line.centre, club:carries.find(c => c.name === line.name)});
  }
  if (plansOf.length > 1) {
    const [pick, ...rest] = plansOf, known = rest.filter(p => !p.basis?.few);
    out.clubs = [pick, ...(known.length ? known : rest).slice(0, 2)].sort((a, b) => b.centreM - a.centreM)
      .map(p => ({name:p.name, point:p.centre, aimText:p.aimText, mode:modeOf(p), score:p.score, shares:p.shares, chance:modeOf(p) === 'green' ? chanceOf(p.shares) : null, pick:p === pick}));
  }
  if (result.kind !== 'short' && (lie === 'recovery' || (shares?.trees || 0) >= BLOCKED)) {
    const way = chipOut({hole, from, pin:savedPin(), ref:caddieModel()});
    out.blocked = true;
    if (way) { out.chip = way; out.chipFirst = !Number.isFinite(result.score) || way.score <= result.score + .05; }
  }
  return JSON.parse(JSON.stringify(out));
}
const caddieLegs = () => caddieMemo.a && !caddieMemo.a.silent ? {legs: caddieMemo.legs || [], next: caddieMemo.next} : {legs: [], next: null};
// What his own mark costs against the plan: its club, its pattern stopping on the mark, scored the same way.
let markMemo = {key: '', v: null};
function markPrice(adv, currentLeg) {
  if (adv?.personal) adv = caddieMemo.recommended.a;
  const t = currentTarget();
  if (!adv || adv.silent || !t || dragging || markOnAim(adv)) return null;
  const leg = currentLeg || targetInfo(signal())[0], club = leg?.club, from = caddieMemo.at;
  if (isPilotHole(n()) && leg?.note === 'short') return null;
  // Priced only as a full swing: a part swing has no pattern of its own yet.
  if (!club || !from || leg.note === 'part swing' || distanceYards(n(), from, t) < 50) return null;
  const key = caddieMemo.key + '|' + Math.round(t.x * 1e5) + ',' + Math.round(t.y * 1e5) + '|' + club;
  if (markMemo.key !== key) {
    const args = {...caddieMemo.args, from}, mine = scoreAt({...args, club, point: t}), plan = scoreAt({...args, club: adv.club.name, point: adv.centre});
    markMemo = {key, v: mine == null || plan == null ? null : mine - plan};
  }
  return markMemo.v;
}
const targetName = () => isPilotHole(n()) ? 'Your target' : 'Your mark';
const priceText = d => targetName().toLowerCase() + (Math.abs(d) < .05 ? ': as good as the plan' : ': ' + (d > 0 ? '+' : '−') + Math.abs(d).toFixed(1) + ' shots');
// What a plan costs against Caddie's, as a golfer would say it.
const costWords = difference => {
  const size = Math.abs(difference);
  if (!Number.isFinite(size)) return '';
  if (size < .05) return 'Same on average';
  if (size >= .67) return (difference > 0 ? '+' : '−') + size.toFixed(1) + ' shots a hole';
  return '1 ' + (difference > 0 ? 'extra' : 'fewer') + ' shot every ' + Math.max(1, Math.round(1 / size)) + ' holes';
};
// ---- The Caddie card (Hole 12 first) ----
// Where the Caddie aims, in two or three words: "left half", "middle", "front right".
const aimWords = a => String(a?.aimText || '').replace(/ of the (green|fairway)$/i, '').replace(/^./, c => c.toLowerCase()) || 'aim';
// The card, target and approach strip ask for the same flat plan. Keep it
// on the current shot's advice so it expires with the pick or conditions.
function flatAdvice() {
  return caddieMemo.neutral ??= caddieMemo.advise(false);
}
function conditionsWords(adv) {
  if (!adv || adv.silent || !playsEnabled() || !adv.plays || typeof caddieMemo.advise !== 'function') return '';
  const flat = flatAdvice(), club = !flat?.silent && flat?.club?.name;
  if (!club || club === adv.club.name) return '';
  const order = courseProfile().carries.slice().sort((a, b) => (a.carryYd || 0) - (b.carryYd || 0)).map(c => c.name);
  const was = order.indexOf(club), now = order.indexOf(adv.club.name);
  if (was < 0 || now < 0) return '';
  const pl = playsLike(n(), caddieMemo.at || adv.from, wind(), adv.aim || adv.centre);
  const inUnit = y => Number.isFinite(y) ? (unit === 'm' ? y * .9144 : y) : null;
  return conditionsLine(now - was, {wind: inUnit(pl.windYd), height: inUnit(pl.heightYd), temp: inUnit(pl.tempYd)});
}
// What his own target costs against the Caddie aim, in plain words for the card.
function targetCostWords(adv) {
  if (adv?.personal) adv = caddieMemo.recommended.a;
  if (markOnAim(adv)) return 'On the Caddie aim';
  const m = markPrice(adv);
  if (m == null) return '';
  if (Math.abs(m) < .05) return 'As good as the Caddie aim';
  const every = Math.max(2, Math.round(1 / Math.abs(m)));
  return Math.abs(m) >= .95 ? (m > 0 ? '+' : '−') + Math.abs(m).toFixed(1) + ' shots vs Caddie aim' :
    (m > 0 ? 'Costs' : 'Saves') + ' a shot about 1 time in ' + every + ' vs Caddie aim';
}
// The last card shown for this shot: a weak fix pauses it rather than taking it away.
let lastTwelfthCard = null;
function twelfthCard(sig, adv, info, withTarget) {
  const weak = sig.kind === 'weak';
  const mark = withTarget ? currentTarget() : null;
  const clear = mark ? 'data-map="cleartarget"' : '';
  if (weak && !sig.point) return {message:'Finding GPS signal…', weak:true, clear};
  if (sig.kind === 'placed' && sig.point && lieAt(n(), sig.point) === 'water') return {message:'Ball position is in mapped water.', clear};
  const fixWarn = sig.point && ['good', 'fair'].includes(sig.kind) ? (lieAt(n(), sig.point) === 'water' ? 'Your GPS fix is in water. Place your ball.' :
    !round.hole().shots.length && onGreen(n(), sig.point) ? 'Your GPS fix is on the green, not the tee. Place your ball.' : '') : '';
  if (fixWarn) return {message:fixWarn, clear};
  if (mark && info?.[0]) {
    const [leg, green] = stripLegs(info);
    const inWater = lieAt(n(), mark) === 'water';
    const cost = !inWater && !weak && leg.short == null && adv ? targetCostWords(adv) : '';
    const short = inWater ? null : leg.short;
    return {num: leg.num, unit, where: 'to your target', plays: playsEnabled() ? leg.plays : null, club: inWater ? null : leg.club,
      short, clubDashed: short != null || !!leg.note, target:true, inWater, clear,
      // 42.0.9 (item 5): the wind across his own line to the target.
      cross: inWater || !leg.club ? '' : targetCross(mark, playsOrigin(sig) || sig.point || data().tee)?.text || '',
      side: green ? {text: green.num + ' ' + unit + ' to ' + goalWord(),
        origin:short != null ? 'From club finish' : '', label:green.label + ', ' + green.num + ' ' + unit + '. View green',
        attrs:'data-map="targetgreen" aria-haspopup="dialog"'} : null,
      line3: inWater ? 'Target is in the water. Drag it onto dry land.' : weak && sig.age != null ? 'Paused: GPS weak · from your last fix ' + agoText(sig.age) : '',
      line3Kind: inWater ? 'warn' : weak ? 'pause' : '', weak: weak && !inWater,
      foot: cost ? {text: cost, attrs: 'data-map="aimwhy" aria-haspopup="dialog"'} : null};
  }
  if (adv && !adv.silent && !weak) {
    const card = {num: num(adv.realYd), unit, where: (adv.personal ? 'Your choice · ' : 'to aim · ') + aimWords(adv), plays: playsEnabled() && adv.plays ? num(adv.stopsYd) : null,
      club: adv.club.name, clubDashed: !!adv.part, why: 'data-map="aimwhy"', line3:conditionsWords(adv),
      cross: adviceCross(adv)?.text || ''};
    // 42.0.9 (item 5): the shot's line is kept with it, so a paused card says the crosswind of today's wind, not the wind it was drawn in.
    lastTwelfthCard = {key: aimShotKey(), card, from: caddieMemo.at || adv.from, aim: adv.aim || adv.centre};
    return card;
  }
  if (weak && lastTwelfthCard?.key === aimShotKey()) {
    const last = lastTwelfthCard;
    return {...last.card, weak: true, line3Kind: 'pause', cross: crossNote(crosswind(n(), last.from, last.aim, wind()))?.text || '',
      line3: 'Paused: GPS weak' + (sig.age != null ? ' · from your last fix ' + agoText(sig.age) : '')};
  }
  return null;
}
function dryFrontNineAim(advice) {
  return isPilotHole(n()) && !!advice?.centre && lieAt(n(), advice.centre) !== 'water';
}
// Safe and avoid near the green: only for a shot meant to reach it, shown above Why and in Green view.
let zoneMemo = {key: '', z: null};
function caddieZones() {
  const a = caddieMemo.a;
  if (!caddieOn() || !a || a.silent || a.kind !== 'green') return null;
  if (zoneMemo.key !== caddieMemo.key) zoneMemo = {key: caddieMemo.key, z: greenZones({...caddieMemo.args, from: caddieMemo.at, club: a.club.name})};
  return zoneMemo.z;
}
// His mark within 5 yards of the aim is the aim: one club for one spot.
const markOnAim = a => { const t = currentTarget(); return !!(t && a && !a.silent && distanceYards(n(), t, a.aim) <= 5); };
// 42.0.9 (item 5): "Allow for crosswind · from the right" beside the club, when the wind across the shot's own line is 10 mph or
// more: the Caddie's line for its answer (advice.crosswind), the golfer's line for his own target. Words only, no drift yardage,
// and nothing moves: a target he placed stays where he put it. Casual only; nothing at all in a round that counts (Rule 4.3a).
function crossNote(c) {
  if (!casual() || counting() || !c?.allow) return null;
  const text = crosswindText(c);
  return text ? {text, side: c.side} : null;
}
const capFirst = t => t ? t[0].toUpperCase() + t.slice(1) : '';
const adviceCross = adv => adv && !adv.silent ? crossNote(adv.crosswind) : null;
function targetCross(target, from = playsOrigin(signal())) {
  if (!target || !from || !casual() || counting()) return null;
  return crossNote(crosswind(n(), from, target, wind()));
}
function arcsFor(p, lie, club) {
  const list = (casual() ? courseProfile().carries : bag.carries()).slice().sort((a,b) => plannedTotalYd(b) - plannedTotalYd(a));
  if (!club || !list.length) return [];
  const y = distanceYards(n(), p, goal()), i = list.findIndex(c => c.name === club), main = list[i];
  if (!main || plannedTotalYd(main) > y - 25) return [];
  return [main, ...list.slice(i + 1).filter(c => plannedTotalYd(main) - plannedTotalYd(c) >= 8)].slice(0, 3).map((c, k) => ({yards: plannedTotalYd(c), label: (c.label || c.name) + ' ' + num(plannedTotalYd(c)), ticked: k === 0}));
}
function usesTrackingHandoff() {
  return isPilotHole(n()) && isCourse() && !book.isEditing && !preview();
}
function frontNineTracking() {
  return usesTrackingHandoff() && round.state.tracking;
}
function protectsMarkedLanding() {
  return isPilotHole(n()) && isCourse() && round.state.tracking;
}
function mappedWaterBall(sig) {
  return protectsMarkedLanding() && ['good','fair','placed'].includes(sig.kind) && !!sig.point && lieAt(n(), sig.point) === 'water';
}
function holdRadius(shot, sig) {
  const accuracy = Math.max(shot.fix?.accuracyM || 0, sig.accuracy || 0);
  if (!frontNineTracking()) return Math.max(3, accuracy);
  // Release 2 (D1): the receipt turns gold 20 m (and at least 3 x GPS accuracy) from the tee; 8 m (2 x accuracy) elsewhere.
  return shot.lie === 'tee' ? Math.max(20, 3 * accuracy) : Math.max(8, 2 * accuracy);
}
function landingConflict(sig) {
  const fix = sig.observed;
  return !!(fix?.point && ['placed','good','fair'].includes(fix.kind) &&
    !within(sig.point, fix.point, Math.max(15, fix.accuracy || 0)));
}
// Release 2 (items 1, 11, D23): the gold button counts strokes. "Track shot 4" after a +1; a shot's own number counts the
// penalties before it. Labels only: nothing stored or scored changes.
const strokeCount = shots => shots.length + shots.reduce((t, s) => t + (Number(s.penalty) || 0), 0);
const STROKE_WORDS = ['Tee shot', 'Second shot', 'Third shot', 'Fourth shot', 'Fifth shot', 'Sixth shot', 'Seventh shot', 'Eighth shot', 'Ninth shot', 'Tenth shot'];
const strokeWord = k => STROKE_WORDS[k - 1] || 'Shot ' + k;
// Release 3 item 16 (J10-6, D19): location turned off by the golfer, or blocked for the app, on a tracked course round in play.
// Not while a fix is still being looked for (that is 'finding' or 'updating', not 'off').
function locationOffCardHtml() {
  return '<div class="map-card white loc-off-card"><div class="pair"><button type="button" class="btn btn-main" data-map="gps">Turn location on</button><button type="button" class="btn btn-line" data-map="place">Place me on the map</button></div><p>You can still keep score.</p></div>';
}
function locationOff(sig) {
  return !!sig && sig.kind === 'off' && (!!sig.denied || gpsStoppedByGolfer) && !!round.state.tracking && isCourse() &&
    !preview() && !book.isEditing && !previewSession && !phonePreview;
}
function trackState(sig) {
  if (book.isEditing) return round.state.tracking ? {kind:'shots', label:'Edit shots'} : {kind:'score', label:'Edit score'};
  if (preview()) return {kind: 'start', label: 'Start round'};
  const h = round.hole(), o = order(), done = holeDone(h);
  if (phonePreview && done) return {kind:'finish', label:'Finish preview'};
  if (done && (n() === o.at(-1) || o.every(x => holeDone(round.hole(x))))) return {kind: 'finish', label: 'Finish round'};
  if (done) return {kind: 'next', label: 'Next hole · ' + ordinal(nextInOrder())};
  if (!round.state.tracking) return {kind: 'score', label: 'Enter score'};
  // J10-6: with location off the main button is a quiet "The 1st · Enter score"; "Place me on the map" is the way to track.
  if (!pending && locationOff(sig)) return {kind: 'score', label: 'Enter score', top: 'The ' + ordinal(n()), quiet: true};
  const latest = h.shots.at(-1);
  if (!pending && mappedWaterBall(sig)) {
    if (!latest || latest.waterRelief) return {kind:'place', label:latest ? 'Place drop' : 'Move ball', badFix:'water'};
    return {kind:'water', label:'Ball in water?', shot:latest, badge:h.shots.length};
  }
  if (protectsMarkedLanding() && !pending && latest && landingConflict(sig) && !onGreen(n(), sig.point)) {
    const nearStart = frontNineTracking() && within(latest.pos, sig.observed.point, holdRadius(latest, sig.observed));
    const stroke = shotStrokeNumber(h.shots, h.shots.length - 1);
    return {kind:nearStart ? 'recorded' : 'check-landing', label:nearStart ? 'Shot ' + stroke + ' tracked' : 'Check position',
      status:'Shot ' + h.shots.length + ' saved', shot:latest, number:h.shots.length, stroke, point:sig.point, badge:h.shots.length};
  }
  if (frontNineTracking() && !pending && sig.outside && !validPos(sig.point)) {
    return {kind:'place', label:'Place ball', badge:h.shots.length};
  }
  const greenBall = puttingBall(sig);
  // A golfer who first opens Track at the green can still record the tee shot to here.
  // Card and the green close-up remain available for entering the score directly.
  const catchUpOnGreen = (!h.shots.length || needsCatchUp(sig.point)) && !h.puttStart;
  if (greenBall && !catchUpOnGreen) return {kind:'putts', label:'Putts', badge:h.shots.length || null, point:greenBall, puttingGreen:true};
  const badge = h.shots.length || null;
  const teePt = !sig.paused && !sig.lastFix && !pending && !h.shots.length && isCourse() && ['off', 'finding', 'updating', 'weak'].includes(sig.kind) && typeof data === 'function' ? data()?.tee : null;
  const teeOrigin = teePt && Number.isFinite(teePt.x) && Number.isFinite(teePt.y) ? teePt : null;
  const p = sig.point && SOLID.includes(sig.kind) ? sig.point : teeOrigin;
  if (sig.kind === 'practice') {
    const landing = firstPracticeLanding();
    if (landing) return {kind:'landing', label:landing.label, landing};
  }
  // Editing historical strokes must not make an already-used live ball available again.
  const usedSpot = sig.kind === 'placed' && !sig.recordedLanding && placedUsed.has(n()) && !!badge;
  // On the front nine, the golfer stays with the stroke they just played while the
  // phone is still at its start. Normal weak-fix, penalty and putting flows win.
  const handoffTrial = usesTrackingHandoff();
  const recent = h.shots.at(-1);
  if (handoffTrial && recent && !recent.penalty && !pending && !sig.recordedLanding &&
      p && (sig.kind === 'placed' ? usedSpot : ['good','fair'].includes(sig.kind)) &&
      within(p, recent.pos, holdRadius(recent, sig)) &&
      (sig.kind === 'placed' || (!onGreen(n(), p) && lieAt(n(), p) !== 'water'))) {
    const number = h.shots.length, suggested = recent.clubSource === 'suggested', stroke = shotStrokeNumber(h.shots, number - 1);
    const status = 'Shot ' + number + (suggested ? '' : ' recorded') +
      (recent.club ? ' · ' + recent.club + (suggested ? ' suggested' : '') : '');
    // Release 2 item 1: a blue receipt, "Shot 1 tracked" over the club. Tapping it does nothing.
    return {kind:'recorded', label:'Shot ' + stroke + ' tracked',
      status, shot:recent, number, stroke, point:p, badge};
  }
  const pendingRep = !pending && pendingReplay();
  if (pendingRep) {
    const stroke = strokeCount(h.shots) + 1, at = h.shots.findIndex(s => s.id === pendingRep.shotId);
    const where = pendingRep.isTee ? 'Re-tee' : at >= 0 ? 'Shot ' + shotStrokeNumber(h.shots, at) + '\'s spot' : '';
    return {kind:'track', label:'Track shot ' + stroke, club:null, stroke, where,
      teeRecommendation:false, chooseClub:false, badge, point:p || pendingRep.pos, lie:pendingRep.lie || 'tee', pendingReplay:true};
  }
  if (!pending && usedSpot) return {kind:'place', label:'Place next ball', badge};
  if (pending?.type === 'place' || (!teeOrigin && (sig.kind === 'weak' || sig.kind === 'previous-green' || (isCourse() && !p)))) {
    const next = badge && pending?.type !== 'place';
    return {kind:'place', label:next ? 'Place next ball' : 'Place ball', badge};
  }
  if (sig.kind === 'practice' && sig.recordedLanding && onGreen(n(), p)) {
    return {kind:'putts', label:'Putts', badge, point:p, practicePutting:true};
  }
  if (hasPlayViews(n()) && !book.isEditing && !preview() && p && ['good', 'fair'].includes(sig.kind) && (lieAt(n(), p) === 'water' || (!h.shots.length && onGreen(n(), p)))) {
    return {kind:'place', label:badge ? 'Place next ball' : 'Place ball', badge, badFix:lieAt(n(), p) === 'water' ? 'water' : 'green'};
  }
  if (p && h.shots.length && !needsCatchUp(p) && nearestLie(p) === 'green') {
    const puttingOrigin = sig.kind === 'good' && !sig.outside ? 'gps' : sig.kind === 'placed' && !counting() ? 'placed' : null;
    const startPutting = puttingOrigin &&
      !recordedPuttStart(n(), h.puttStart || h.shots.at(-1)?.end) && onGreen(n(), p);
    return {kind:'putts', label:startPutting ? 'Putts · start here' : 'Putts', badge, point:p, startPutting, puttingOrigin};
  }
  // Plans and measurements are not evidence of which club was played. A
  // deliberate selection from a club picker applies to this shot only.
  const lie = p ? (onTee(p) ? 'tee' : nearestLie(p)) : null;
  const catchUp = p && (!h.shots.length ? !onTee(p) : needsCatchUp(p) || (isCourse() && recent?.end === null && !!recent.penalty));
  const pick = !h.shots.length && lie === 'tee' ? planChoice.get(planKey())?.chosen : caddiePick.get(pickKey());
  const named = !catchUp && caddieOn() && pick ? trackableClub(pick) : null;
  // 42.0.7 (item 5): with a provisional pending the next stroke number depends on his answer (First ball, It's lost, Keep
  // playing), so the button carries no number: "Track shot · choose ball". The question that follows says each choice's number.
  const choosing = isCourse() && !pending && round.provisional?.()?.status === 'pending';
  const stroke = strokeCount(h.shots) + 1, action = choosing ? 'Track shot · choose ball' : 'Track shot ' + stroke;
  return {kind:'track', label:action + (named && !choosing ? ' · ' + named : ''), club:named, stroke, chooseBall:choosing,
    teeRecommendation:false, chooseClub:!catchUp && !!p, badge, point:p, lie, estimatedTee:!!teeOrigin};
}

// ---- Mark this tee: one tap, standing on the tee, with a good signal. ----
function teeOffer(sig) {
  if (book.isEditing || preview() || sig.kind !== 'good' || sig.outside || !validPos(sig.point)) return false;
  if (roundTeeStart() || teeTag(n()) !== 'estimated' || round.hole().shots.length) return false;
  // Unmapped tee colours can be well away from their white-tee reference.
  const forwardOffset = Math.abs((data().card?.metres?.white ?? 0) - (cardHole().metres ?? 0));
  const distance = teeReference(n()).referenceTee === activeTee() ? 40 : Math.max(90, forwardOffset + 40);
  return within(sig.point, teeReference(n()).point, distance);
}
function canMarkCourseTee(sig, fix) {
  return sig.kind === 'good' || (sig.roundTee && fix.status === 'ready' && fix.accuracy <= GOOD_M && validPos(fix.point));
}
async function markThisTee() {
  const sig = signal(true), s = gps.state, hole = n(), tee = activeTee();
  if (!canMarkCourseTee(sig, s) || !s.point) { toast('Needs a good signal'); return; }
  const metres = metresBetween(hole, s.point, teeReference(hole, tee).point);
  if (metres === null) { toast('You are off the map of this hole. Walk to its tee first.'); return; }
  if (metres > 60 && await ask('Mark this tee?', 'This is ' + fmt(metres / .9144) + ' from where the map puts the tee.', [{label: 'Mark it', value: true, primary: true}, {label: 'Cancel', value: false}]) !== true) return;
  const result = markTee(hole, s.point, {lat: s.lat, lon: s.lon, accuracyM: s.accuracy}, tee);
  if (!result) { toast('This tee spot could not be saved on this device.'); return; }
  render();
  showBar({title: teeLabel(tee) + ' marked on the ' + ordinal(hole), buttons: [{label: 'Undo', fn: () => { restoreTeeMark(hole, result.previous, tee); render(); }}]});
}

function steps() { return data().steps; }
function nextStep() {
  const list = steps(), here = practiceLanding() || practiceBallPosition(), current = list.findIndex(p => isSame(p, here));
  if (current === list.length - 1) return null;
  if (current >= 0) return list[current + 1];
  const yds = distanceYards(n(), here, data().green);
  return list.slice(1).find(p => distanceYards(n(), p, data().green) < yds - 1) || list.at(-1);
}
function setPos(p, confirmPrevious = false, holdManual = false) {
  if (!validPos(p)) return;
  if (!confirmPrevious) delete unconfirmedBalls[n()];
  if (isCourse()) {
    placedUsed.delete(n());
    if (holdManual) manualHeld.add(n()); else manualHeld.delete(n());
  }
  if (practiceTracking()) delete practiceStartIds[n()];
  leaveRecordedLanding(); positions[n()] = {x: p.x, y: p.y}; savePrefs();
  pending = null; wholeHole(); render();
}
function selectHole(v) {
  const destination = Number(v);
  if (previewSession || !HOLES[destination] || (phonePreview && destination !== phonePreview)) return;
  if (destination !== n()) {
    $('savedScoreStatus').textContent = '';
    if (quickReceipt && quickReceipt.next !== destination) quickReceipt = null;
  }
  pending = null; planOpen = null;
  if (destination !== n()) {
    // 42.0.2 (review 02): leaving a hole takes its target with it (a measurement or the accepted aim, which render()'s
    // pruneAcceptedAim() removes from the phone), so coming back to the hole shows neither.
    clearTarget();
    cardBeforePin = null;
    if (shotReview) endShotReview();
    firstShotPanel = null;
    firstCamera = returnCamera = 'overview';
    groundView = null;
    dragging = placeZoomed = false;
    flightUntil = 0;
    activeTracer = null;
    decadeClub = null;
    decadeApproachMode = 'decade';
    caddieDrawerOpen = false;
    stopHole1Flyover(false);
  }
  round.configure({hole:destination});
  gps.setHole(destination);
  sheets.close(); render();
  refreshRoundWeather();
}
function activePoint(fresh = false) {
  const sig = signal(fresh);
  return SOLID.includes(sig.kind) ? sig.point : null;
}
// Once a shot is saved from a hand-placed ball, the hole goes back to live GPS.
// After a shot, a placed ball gives way to live GPS. With no live fix the ball stays where he placed it, where the next shot starts (2.29.4).
function releasePlaced() {
  if (!isCourse() || !manual[n()]) return;
  manualHeld.delete(n());
  const s = gps.state;
  if (['ready', 'outside'].includes(s.status) && s.point && s.accuracy <= GOOD_M && !farOff(s)) {
    manual[n()] = false;
    placedUsed.delete(n());
  } else {
    placedUsed.add(n());
    if (!s.watching) autoStartGPS();
  }
  savePrefs();
}
function beginPlace() {
  if (book.isEditing || preview()) return;
  const current = signal(), landing = !['good','fair'].includes(current.kind) ? manualJourneyLanding() : null;
  pending = {type:'place', ...(landing ? {landingId:landing.id, landingNumber:shotStrokeNumber(round.hole().shots,round.hole().shots.length-1),
    roundId:book.current.id, hole:n(), revision:round.changes} : {})};
  closeSheet(); hideBar(); render(); zoomToBall();
}
function canUseRecoveredGps(fix = gps.state) {
  return pending?.type === 'place' && isCourse() && !book.isEditing && !preview() &&
    (fix.status === 'ready' || fix.status === 'outside') && validPos(fix.point) && !farOff(fix) && !previousGreenForFix(fix) &&
    !(round.hole().shots.at(-1)?.waterRelief && nearestLie(fix.point) === 'water') &&
    (!resumeAt || fix.timestamp >= resumeAt - FRESH_MS);
}
function useRecoveredGps() {
  if (pending?.type !== 'place' || !canUseRecoveredGps(gps.read())) return false;
  // No stroke is recorded here: switch the origin, then let Track record it.
  pending = null;
  manual[n()] = false;
  manualHeld.delete(n());
  delete unconfirmedBalls[n()];
  placedUsed.delete(n());
  savePrefs();
  endPlaceZoom();
  render();
  $('trackBtn').focus({preventScroll:true});
  return true;
}
$('useRecoveredGps').onclick = () => {
  if (!useRecoveredGps()) { render(); toast('GPS weakened again. Tap the map to place your ball.'); }
};

// O17: Place ball opens 2x round where the last shot should have finished, so one tap places it, with no pinch.
let placeZoomed = false;
function zoomToBall() {
  const host = $('courseMap'), d = data(), last = round.hole().shots.at(-1), from = last?.pos || d.tee;
  if (!last) {
    // A player enabling location at the tee needs the tee itself in view.
    resetZoom(host);
    render();
    return;
  }
  const c = last?.club ? bag.carries().find(x => x.name === last.club) : null, all = Math.max(1, distanceYards(n(), from, d.green));
  const yards = c ? (c.totalSoftYd || c.carryYd) : all * .55, f = Math.min(1, yards / all);
  const guess = {x: from.x + (d.green.x - from.x) * f, y: from.y + (d.green.y - from.y) * f};
  requestAnimationFrame(() => { if (pending?.type !== 'place') return; const at = screenOf(host, guess); if (!at || zoomLevel(host) > 1.05) return; zoomBy(host, 2, at); placeZoomed = true; render(); });
}
function endPlaceZoom() { if (!placeZoomed) return; placeZoomed = false; resetZoom($('courseMap'), 200); setTimeout(() => route === 'play' && render(), 230); }
function setPending(op) { pending = op; sheets.close(); closeSheet(); render(); }

// ---- One tap at the ball: it ends the last shot here and starts the next. ----
let lastTrack = null;
function shotContext() {
  const shots = round.hole().shots;
  return JSON.stringify([book.current.id, n(), shots.at(-1)?.id ?? null]);
}
// A choice belongs to the stroke the golfer saw. A GPS redraw can change a recommendation.
let practiceDockLanding = null;
function recordedClubCaption(state) {
  const shot = state.shot, number = 'Shot ' + state.number;
  if (!shot?.club) return number + ' saved';
  return number + ' · ' + clubWords(shot.club) + (shot.clubSource === 'suggested' ? ' suggested' : '');
}
function renderTrackingChoice(state, available) {
  const button = $('trackBtn'), enabled = quickTrack() && state.kind === 'track';
  practiceDockLanding = state.landing || null;
  if (practiceDockLanding?.kind === 'carry') {
    $('trackText').innerHTML = '<span class="carry-action">Use <span class="carry-club">' + esc(practiceDockLanding.shortClub) +
      '</span> carry</span> <span class="carry-distance">' + esc(practiceDockLanding.distance) + '</span>';
  }
  const pilot = frontNineTracking();
  $('roundBar').classList.toggle('front-nine-tracking', pilot);
  const editingLanding = !isCourse() && firstShotPanel?.mode === 'move';
  button.disabled = editingLanding || !!firstShotPanel?.handoffCamera;
  const recorded = state.kind === 'recorded';
  // The gold button names only a club the player picked for this stroke.
  // After a shot it is a blue receipt, "Shot 1 tracked" over the club.
  if (recorded) {
    const shot = state.shot, named = shot?.club && (!counting() || shot.clubSource === 'confirmed') ? clubWords(shot.club) : strokeWord(state.stroke);
    $('trackText').innerHTML = actionLines(state.label, named);
  } else if (state.kind === 'track' && state.chooseBall && !practiceDockLanding) {
    // "Track shot" over "Choose ball": no stroke number until he says which ball (item 5); the club is filed as before.
    $('trackText').innerHTML = actionLines('Track shot', 'Choose ball');
  } else if (state.kind === 'track' && state.pendingReplay && !practiceDockLanding) {
    // 42.0.7 (item 1): where the replay is played from, as Shots says it: "Track shot 4" over "Shot 2's spot" (or "Re-tee").
    $('trackText').innerHTML = actionLines(state.label, state.where || strokeWord(state.stroke));
  } else if (state.kind === 'track' && !practiceDockLanding) {
    $('trackText').innerHTML = actionLines(state.label.split(' · ')[0], state.club ? clubWords(state.club) : strokeWord(state.stroke));
  } else if (pilot && state.kind === 'check-landing') {
    $('trackText').innerHTML = actionLines(recordedClubCaption(state), state.label);
  } else if (state.quiet && state.top) {
    $('trackText').innerHTML = actionLines(state.top, state.label);
  }
  // Release 3 (J10-6, D19): a quiet main button, not gold, when there is nothing to track from.
  button.toggleAttribute('data-quiet', !!state.quiet);
  $('practiceLandingMap').hidden = !practiceDockLanding || practiceDockLanding.kind === 'map' || editingLanding || !!pending || !!firstShotPanel;

  button.dataset.club = enabled ? state.club || '' : '';
  button.dataset.shotContext = enabled ? shotContext() : '';
  button.dataset.teeRecommendation = enabled && state.teeRecommendation ? 'true' : 'false';
  const more = $('trackClubBtn');
  // Release 2 (D2): no arrow beside the gold button. The id stays for the robot contract; clubs change from the strip.
  more.hidden = true;
  const previous = enabled && usesTrackingHandoff() && round.hole().shots.length;
  more.setAttribute('aria-label', recorded ? 'Options for shot ' + state.number :
    previous ? 'Edit last shot or track with another club' : 'Track with another club');
}
// Your carry under each club in the pickers, now that the bag is off the bar.
// A competition round shows the carries as they stood on the first tee.
// 45.12.53: outside competition it is the distance the Caddie plans with, as on the Bag page.
function carryRows() {
  if (counting()) {
    const active = new Set(bag.names());
    return (round.state.frozenBag || []).filter(c => active.has(c.name));
  }
  const planned = new Map(courseProfile().carries.map(c => [c.name, plannedTotalYd(c)]));
  return bag.carries().map(c => ({name:c.name, carryYd:Number.isFinite(planned.get(c.name)) ? planned.get(c.name) : c.carryYd}));
}
function carryNote(name) {
  const yards = carryRows().find(r => r.name === name)?.carryYd;
  return Number.isFinite(yards) ? '<small>' + yardsIn(yards, unit) + '</small>' : '';
}
function carryKey() { return carryRows().length ? '<p class="club-carry-note">Your ' + (counting() ? 'carry' : 'distance') + ' in ' + (unit === 'm' ? 'metres' : 'yards') + ' under each club.</p>' : ''; }
// A club change or marked landing can follow Track. Remove only this shot when
// the original Undo snapshot would also roll back a later edit.
// 42.0.6 (fix 1): undo strips, not questions. Undo takes back exactly the last action in one tap, and the choice that goes with
// it is offered on the strip afterwards, on its quiet second row (42.0.5 asked first, in the "Undo replay?" and "Undo shot from
// water drop" sheets).
// Replaying (+1 and the replay ball in one tap) goes back whole (undoAnotherBall): "Replay removed · shot 2 again", with "Keep
// the +1" for a ball that was lost after all. A ball tracked from a drop or from the replay spot after an earlier +1 (It went in
// water, Lost or out of bounds, Keep the +1) is its own action: Undo removes only that shot, then "Remove the +1 too" for a +1
// added by mistake. Each follow-up has its own Undo. Nothing new is stored: the +1 and strokeAndDistance are 42.0.5's.
function penaltyKeptBy(id) {
  const h = round.hole(), shots = h?.shots || [], idx = shots.findIndex(s => s.id === id);
  if (idx < 1 || idx !== shots.length - 1 || holeDone(h)) return null;
  const shot = shots[idx], prev = shots[idx - 1];
  if (!shot?.drop || !(Number(prev?.penalty) > 0)) return null;
  return {prevId:prev.id, stroke:shotStrokeNumber(shots, idx), droppedAt:validPos(shot.pos) ? {...shot.pos} : null, placed:isCourse() && !!manual[n()]};
}
// 42.0.7 (item 1): where a stroke-and-distance replay of shots[i] is played from, read from stored data (round.replayStart,
// package B): the teeing area (a re-tee) only when shot i was played from it; otherwise shot i's own spot, with that spot's lie
// (a drop within one club-length in the general area: the golfer confirms the lie afterwards). A tee-lie shot that is not
// itself a replay counts as played from the tee (rounds from before 42.0.5 have no stroke-and-distance marker).
function replaySpot(shots, i, hole = n()) {
  const s = shots[i];
  if (!s) return null;
  const rs = round.replayStart?.(s.id, hole) || null;
  const fromTee = !!rs?.fromTee || (s.lie === 'tee' && !round.replayOf?.(s.id, hole));
  const pos = validPos(rs?.pos) ? {...rs.pos} : validPos(s.pos) ? {...s.pos} : null;
  return {pos, lie:fromTee ? 'tee' : rs?.lie || (s.lie && s.lie !== 'tee' ? s.lie : 'unknown'), fromTee};
}
// Where the next ball is played after a +1 on shots[i]: the drop (water), or the spot it was played from (stroke and distance).
function replaySpotWords(shots, i, hole = n()) {
  return replaySpot(shots, i, hole)?.fromTee ? 'the tee' : 'shot ' + shotStrokeNumber(shots, i) + '\'s spot';
}
function penaltyNextWords(shots, i) {
  const s = shots[i];
  return s.waterRelief ? 'the drop' : s.strokeAndDistance ? replaySpotWords(shots, i) : 'the drop';
}
function showPenaltyKept(kept) {
  const h = round.hole(), i = h.shots.findIndex(s => s.id === kept.prevId), prev = h.shots[i];
  if (!prev || i !== h.shots.length - 1 || !(Number(prev.penalty) > 0) || route !== 'play' || book.isEditing) return;
  const revision = round.changes;
  strip.show({kind:'penalty-kept', title:'Shot ' + kept.stroke + ' taken back · ' + (prev.waterRelief ? 'water +1 kept' : '+1 kept'),
    sub:'Next is still shot ' + (strokeCount(h.shots) + 1) + ', from ' + penaltyNextWords(h.shots, i) + '.',
    rows:[{type:'wide', label:'Remove the +1 too', fn:() => removePenaltyToo(kept, revision)}]});
}
function removePenaltyToo(kept, revision) {
  const h = round.hole(), i = h.shots.findIndex(s => s.id === kept.prevId), prev = h.shots[i];
  if (revision !== round.changes || !prev || i !== h.shots.length - 1 || !(Number(prev.penalty) > 0) || book.isEditing || holeDone(h)) { render(); return; }
  const water = !!prev.waterRelief;
  // round.edit drops waterRelief and strokeAndDistance with the last +1.
  round.edit(prev.id, {penalty:Number(prev.penalty) - 1});
  if (replayFrom?.shotId === prev.id && !(Number(round.hole().shots[i]?.penalty) > 0)) replayFrom = null;
  render();
  const after = round.changes;
  strip.show({kind:'penalty-removed', title:(water ? 'Water +1' : '+1') + ' removed · shot ' + (strokeCount(round.hole().shots) + 1) + ' next',
    buttons:[{label:'Undo', fn:() => {
      if (after !== round.changes || !round.undo()) { render(); return; }
      render(); showPenaltyKept(kept);
    }}]});
}
function showReplayRemoved(shotId) {
  const h = round.hole(), i = h.shots.findIndex(s => s.id === shotId), shot = h.shots[i];
  if (!shot || i !== h.shots.length - 1 || Number(shot.penalty) > 0 || route !== 'play' || book.isEditing || holeDone(h)) return false;
  const next = strokeCount(h.shots) + 1, revision = round.changes;
  strip.show({kind:'replay-removed', title:'Replay removed · shot ' + next + ' again',
    sub:'Lost or out after all? Keep the +1 and play shot ' + (next + 1) + ' from ' + replaySpotWords(h.shots, i) + '.',
    rows:[{type:'wide', label:'Keep the +1', fn:() => keepReplayPenalty(shotId, revision)}]});
  return true;
}
// "Keep the +1" = 42.0.5's "Replay logged too early": the +1 goes back on the shot with its replay origin (strokeAndDistance),
// so the next Track is the replay from that spot, even after a reload.
function keepReplayPenalty(shotId, revision) {
  const h = round.hole(), i = h.shots.findIndex(s => s.id === shotId), shot = h.shots[i];
  if (revision !== round.changes || !shot || i !== h.shots.length - 1 || Number(shot.penalty) > 0 || book.isEditing || holeDone(h)) { render(); return; }
  round.edit(shot.id, {penalty:1, strokeAndDistance:true});
  replayFrom = replayOrigin(round.hole().shots, i);
  render();
  const shots = round.hole().shots, after = round.changes;
  strip.showOutcome({kind:'lost-shot', text:'Shot ' + shotStrokeNumber(shots, i) + ' lost · +1 kept', sub:'You\'re playing ' + (strokeCount(shots) + 1) + ' from ' + replaySpotWords(shots, i) + '.',
    action:'undo', on:() => {
      if (after !== round.changes || !round.undo()) { render(); return; }
      replayFrom = null;
      render(); showReplayRemoved(shotId);
    }});
}
function undoRecordedShot(id, {silent = false} = {}) {
  // 42.0.1 (review 01): the ball of a "Track another" choice goes back whole: Replaying's ball with its +1 (42.0.6 fix 1),
  // Play my ball from here.
  if (undoAnotherBall(id)) return;
  // 42.0.7 (item 2): a replay of a lost or out-of-bounds shot goes back the same way after a reload as straight after Replaying.
  if (undoReplayBall(id)) return;
  const kept = penaltyKeptBy(id);
  if (lastTrack?.shotId === id && lastTrack.revision === round.changes) undoShot(id, {quiet:silent||!!kept});
  else { removeRecordedShot(id); render(); sheets.refresh(); if (!kept && !silent) toast('Shot taken back'); }
  if (!kept || round.hole().shots.some(s => s.id === id)) return;
  anotherBalls.delete(id);
  // A ball placed by hand at the drop is placed there again, ready for Track from the drop (as 42.0.5's sheet did).
  if (kept.placed && kept.droppedAt && round.hole().shots.at(-1)?.id === kept.prevId) {
    manual[n()] = true;
    positions[n()] = kept.droppedAt;
    placedUsed.delete(n());
    savePrefs();
    render();
  }
  showPenaltyKept(kept);
}
// 42.0.7 (items 2 and 3): "this ball replays a lost or out-of-bounds shot" is read from the stored shots (round.replayOf: a drop
// after a shot with a +1 and the stroke-and-distance marker, not water), not only from this session's anotherBalls, so Undo does
// the same before and after reopening the app: the replay ball, its +1 and the marker go (stroke N again), then the strip says
// "Replay removed · shot N again" with "Keep the +1". round.takeBackBall removes just those, never a copy of the whole hole, so
// an edit made since (Driver to 3-wood on the lost shot) stays. The same for a replay tracked after "Lost or out of bounds" or
// added from Shots: the +1 and its replay belong together, and "Keep the +1" is one tap away.
function undoReplayBall(id) {
  const h = round.hole(), rep = round.replayOf?.(id);
  if (!rep || book.isEditing || preview() || holeDone(h) || h.shots.at(-1)?.id !== id) return false;
  if (!round.takeBackBall?.(id, 'replaying')) return false;
  anotherBalls.delete(id);
  if (lastTrack?.shotId === id) lastTrack = null;
  if (replayFrom?.shotId === rep.lostId) replayFrom = null;
  $('savedScoreStatus').textContent = '';
  syncManualBallAfterRemoval(n());
  previewLocation?.emit();
  render(); sheets.refresh();
  if (firstShotPanel && round.hole().shots.some(s => s.id === rep.lostId)) openFirstShotPanel(rep.lostId);
  if (!showReplayRemoved(rep.lostId)) toast('Replay taken back');
  return true;
}
// "Shot 4 added" (from Shots): Undo as for any replay; where the hole already has a score (a saved round being edited) the
// replay ball alone goes, as the shot editor's own Undo did.
function undoAddedReplay(id) {
  if (undoReplayBall(id)) return;
  const h = round.hole();
  if (h.shots.at(-1)?.id === id && removeRecordedShot(id)) { render(); sheets.refresh(); if (firstShotPanel) openFirstShotPanel(null); toast('Shot taken back'); return; }
  render();
}
function recordedOptions(state) {
  const shot = state.shot, context = shotContext(), revision = round.changes;
  const fresh = lastTrack?.shotId === shot.id && lastTrack.revision === revision;
  const canReplayOb = !shot.penalty && !book.isEditing;
  const isTeeShot = !!replaySpot(round.hole().shots, round.hole().shots.findIndex(s => s.id === shot.id))?.fromTee;
  const obLabel = isTeeShot ? 'Out of bounds / re-tee (+1 penalty)' : 'Out of bounds / replay here (+1 penalty)';
  openSheet({name:'recorded-options', label:'Options for shot ' + state.number, scrim:true,
    html:'<div class="sheet-head"><h2 class="sheet-title">' + esc(state.status) + '</h2><button type="button" class="sheet-x" data-act="cancel" aria-label="Close">' + icon('close') + '</button></div>' +
      '<div class="stack"><button type="button" class="btn btn-line" data-act="club">' +
      (shot.clubSource === 'suggested' ? 'Confirm or change club' : shot.club ? 'Change club' : 'Add club') + '</button>' +
      (canReplayOb ? '<button type="button" class="btn btn-line" data-act="retee">' + obLabel + '</button>' : '') +
      '<button type="button" class="btn btn-line" data-act="another">Track another shot here</button>' +
      ((fresh || frontNineTracking()) ? '<button type="button" class="btn btn-line" data-act="undo">Undo shot ' + state.number + '</button>' : '') + '</div>',
    onClick(action, _button, sheet) {
      sheet.close();
      if (action === 'cancel' || context !== shotContext() || revision !== round.changes) return;
      if (action === 'club') editRecordedShot(shot.id, true);
      if (action === 'retee' && canReplayOb) {
        round.edit(shot.id, {penalty: (Number(shot.penalty) || 0) + 1, strokeAndDistance: true});
        render();
        // 42.0.7 (item 1): the replay starts at this shot's spot with that spot's lie; a re-tee only from the tee.
        const shots = round.hole().shots, spot = replaySpot(shots, shots.findIndex(s => s.id === shot.id));
        toast((spot?.fromTee ? 'OB / lost ball (+1) added. Track your re-tee.' : 'OB / lost ball (+1) added. Track your replay shot.'));
        chooseTrackingClub(shot.id, {retee: true, replayFrom: spot?.pos || shot.pos || null, replayLie: spot?.lie || null, isTeeReplay: !!spot?.fromTee});
      }
      if (action === 'undo' && (fresh || frontNineTracking())) undoRecordedShot(shot.id);
      if (action === 'another' && trackState(signal(true)).kind === 'recorded') chooseTrackingClub(shot.id);
    }});
}
function chooseTrackingClub(repeatId = null, {retee = false, replayFrom = null, replayLie = null, isTeeReplay = false} = {}) {
  const state = trackState(signal(true)), context = shotContext();
  if (!quickTrack() || askNextTee()) return;
  if (state.kind === 'recorded' && !repeatId) { recordedOptions(state); return; }
  const repeat = !!repeatId && (retee || (state.kind === 'recorded' && state.shot.id === repeatId));
  if (!repeat && (repeatId || !state.chooseClub)) return;
  const hShots = round.hole().shots;
  const penTotal = hShots.reduce((sum, s) => sum + (Number(s.penalty) || 0), 0);
  const strokeNumber = hShots.length + penTotal + 1;
  const number = hShots.length + 1, names = trackingNames();
  const tee = number === 1 && onTee(state.point) && (practiceTracking() || usesTrackingHandoff());
  const title = retee
    ? ('Track stroke ' + strokeNumber + (isTeeReplay ? ' · Re-tee' : ' · Replay'))
    : 'Track shot ' + strokeNumber;
  const previous = !repeat && usesTrackingHandoff() ? hShots.at(-1) : null;
  const revision = round.changes;
  const lastLabel = previous?.club ? ' · ' + esc(clubWords(previous.club)) : '';
  const previousActions = previous ? '<div class="stack"><p class="field">Shot ' + (number - 1) + '</p>' +
    '<button type="button" class="btn btn-line" data-act="previous-club">Edit last shot' + lastLabel + '</button>' +
    '<button type="button" class="link" data-act="previous-undo">Undo shot ' + (number - 1) + '</button></div>' : '';
  const instruction = '<p class="muted small">Tap the club you hit to record this shot.</p>';
  openSheet({name:usesTrackingHandoff() ? 'handoff-club' : 'track-club', label:previous ? 'Shot options' : 'Track with a club', scrim:true,
    html:'<div class="sheet-head"><div><h2 class="sheet-title">' + (previous ? 'Shot options' : title) + '</h2>' + (previous ? '' : instruction) +
      '</div><button type="button" class="sheet-x" data-act="cancel" aria-label="Close">' + icon('close') + '</button></div>' +
      previousActions + (previous ? '<h3 class="field">' + title + '</h3>' + instruction : '') +
      '<div class="club-grid">' + names.map(c => '<button type="button" class="club-chip" data-act="club:' + esc(c) + '">' + esc(c) + carryNote(c) + '</button>').join('') + '</div>' + carryKey() +
      '<button type="button" class="btn btn-line" data-act="unknown">Track without a club</button>',
    onClick(action, _button, sheet) {
      sheet.close();
      if (action === 'cancel' || context !== shotContext()) return;
      if (previous && action.startsWith('previous-')) {
        if (revision !== round.changes || round.hole().shots.at(-1)?.id !== previous.id) return;
        if (action === 'previous-club') editRecordedShot(previous.id, true);
        if (action === 'previous-undo') undoRecordedShot(previous.id);
        return;
      }
      const sig = signal(true), current = trackState(sig);
      const club = action.startsWith('club:') ? action.slice(5) : null;
      if (!(club ? names.includes(club) : action === 'unknown')) return;
      if (repeat && retee) {
        const origin = validPos(replayFrom) ? replayFrom : (sig.point || data().tee);
        recordShot(origin, sig, club, {drop:true, direct:true, allowNearby:true, lie:validPos(replayFrom) ? replayLie : null});
        return;
      }
      if (repeat && frontNineTracking()) {
        if (current.kind !== 'recorded' || current.shot.id !== repeatId) return;
        if (landingConflict(sig)) resolveMarkedStart(sig, club, true);
        else recordCheckedStart(sig, club, {direct:true, allowNearby:true});
        return;
      }
      if (repeat) {
        if (current.kind !== 'recorded' || current.shot.id !== repeatId) return;
        if (current.shot.end) confirmNearbyStroke(current.shot, current.point, club, true);
        else confirmNearbyOpenStroke(current.shot, current.point, Math.max(sig.accuracy || 0, current.shot.fix?.accuracyM || 0), club, true, true);
      } else if (current.chooseClub) track(false, {club, context});
    }});
}
function followPreviewLanding(id) {
  if (!phonePreview || round.hole().shots.at(-1)?.id !== id) return;
  manual[n()] = false;
  placedUsed.delete(n());
  manualHeld.delete(n());
  delete unconfirmedBalls[n()];
  previewLocation.emit();
}
async function resolveMarkedStart(sig, club = null, direct = false) {
  const observed = sig.observed, last = lastFinishedStroke();
  if (!last || !landingConflict(sig)) { render(); return; }
  const context = shotContext(), revision = round.changes, number = round.hole().shots.length + 1;
  const choices = [{label:'Use marked ball', value:'mark', primary:true}];
  if (validPos(observed.point)) choices.push({label:observed.kind === 'placed' ? 'Use placed ball' : 'Use GPS instead', value:'here'});
  choices.push({label:'Keep walking', value:'cancel'});
  const choice = await ask('Where are you playing shot ' + number + '?',
    'Your position is ' + fmt(distanceYards(n(), sig.point, observed.point)) +
    ' from the marked landing. Choose where to record the next stroke.', choices);
  if (!['mark','here'].includes(choice) || context !== shotContext() || revision !== round.changes) return;
  const fresh = signal(true);
  if (!isSame(fresh.point, sig.point)) { render(); return; }
  if (choice === 'here' && (!fresh.observed?.point || !['placed','good','fair'].includes(fresh.observed.kind) ||
      !within(observed.point, fresh.observed.point, Math.max(5, fresh.observed.accuracy || 0)))) {
    toast('Your position changed. Check it again.'); return;
  }
  const origin = choice === 'mark' ? fresh : fresh.observed;
  if (mappedWaterBall(origin)) { reviewWaterBall(origin); return; }
  recordCheckedStart(origin, club, {direct, allowNearby:true});
}

function doubtfulPosition(sig, last) {
  if (!['good','fair'].includes(sig.kind)) return '';
  if (sig.outside) return 'Your phone puts you off the ' + ordinal(n()) + ' hole.';
  if (!last || last.penalty || last.end) return '';
  const tee = round.hole().shots[0].pos;
  const previous = distanceYards(n(), tee, last.pos), current = distanceYards(n(), tee, sig.point);
  if ((previous - current) * .9144 > 30) return 'Your phone puts you back towards the tee.';
  const length = distanceYards(n(), last.pos, sig.point), total = clubTotal(last.club);
  if (length > (total ? 1.2 * total + 10 : 330)) {
    return 'That would make your ' + (last.club ? clubWords(last.club) + ' shot ' : 'last shot ') + fmt(length) + '.';
  }
  return '';
}
async function recordCheckedStart(sig, club, options) {
  const last = round.hole().shots.at(-1), reason = doubtfulPosition(sig, last);
  if (reason) {
    const context = shotContext(), revision = round.changes;
    const choice = await ask('Is your ball here?', reason + ' Shot ' + (round.hole().shots.length + 1) + ' would start here.', [
      {label:'Place my ball', value:'place', primary:true},
      {label:'Yes, track from here', value:'track'},
      {label:'Cancel', value:'cancel'}
    ]);
    if (context !== shotContext() || revision !== round.changes) return;
    if (choice === 'place') { beginPlace(); return; }
    if (choice !== 'track') return;
    const fresh = positionSignal(true);
    if (!['good','fair'].includes(fresh.kind) || !validPos(fresh.point) ||
        !within(fresh.point, sig.point, Math.max(5, fresh.accuracy || 0))) {
      toast('Your position changed. Tap Track again at your ball.'); return;
    }
  }
  recordShot(sig.point, sig, club, {...options, checkPrevious:false,
    checkStart:false, preserveLanding:true});
}
// 42.0.6 (fix 3): plain words first, the rule number last and small. "Replay from where you played shot 2? You're 72 m away."
function confirmPendingReplay(replay, sig, tapped) {
  const h = round.hole(), shots = h.shots, idx = shots.findIndex(s => s.id === replay.shotId);
  const prevStroke = idx >= 0 ? shotStrokeNumber(shots, idx) : shots.length;
  const nextStroke = strokeCount(shots) + 1;
  const context = shotContext(), revision = round.changes;
  const dist = validPos(sig.point) ? fmt(distanceYards(n(), sig.point, replay.pos)) : '';
  const where = replay.isTee ? 'the tee' : 'shot ' + prevStroke + '\'s spot';
  openSheet({name:'confirm-replay-origin', label:'Replay from ' + where, scrim:true,
    html:'<div class="sheet-head"><div><h2 class="sheet-title">' + (replay.isTee ? 'Replay from the tee?' : 'Replay from where you played shot ' + prevStroke + '?') + '</h2>' +
      '<p class="muted small">' + (dist ? 'You\'re ' + esc(dist) + (replay.isTee ? ' from the tee. ' : ' away. ') : '') +
      'After a lost or out-of-bounds ball you play again from ' + (replay.isTee ? 'the tee' : 'that spot') + ' · Rule 18.2b</p></div>' +
      '<button type="button" class="sheet-x" data-act="cancel" aria-label="Close">' + icon('close') + '</button></div>' +
      '<div class="stack">' +
        '<button type="button" class="btn btn-main" data-act="origin">Record shot ' + nextStroke + ' from ' + esc(where) + '</button>' +
        '<button type="button" class="btn btn-line" data-act="cancel">Not yet</button>' +
      '</div>',
    onClick(action, _btn, sheet) {
      sheet.close();
      if (action !== 'origin' || context !== shotContext() || revision !== round.changes) return;
      replayFrom = null;
      recordShot({...replay.pos}, sig, tapped?.club || null, {drop:true, direct:quickTrack() && tapped !== null && !!tapped?.club, allowNearby:true, lie:replay.lie || null});
    }});
}
// 42.0.6 (fix 2): Track while a provisional is pending asks on the strip, not in a blocking sheet: "Which ball is this?"
// First ball · It's lost · Keep playing provisional, and Cancel, with the stroke each gives in words. Each answer records the
// shot from where Track was tapped exactly as 42.0.5's sheet did (Rule 18.3c), as one Undo: First ball = the next shot, the
// provisional (and any strokes played with it) not counted; It's lost = +1, the provisional strokes count, then this shot;
// Keep playing provisional = one more provisional stroke, not counted yet. Cancel records nothing.
// 44.1 (lead): the aim 42.0.x files for a shot tracked without a plan from the screen: his target, the Caddie's aim, else the pin.
function filedAim(sig) {
  const target = plannedTarget(sig), adv = !validPos(target) && casual() ? caddieAdvice(sig) : null;
  const aim = validPos(target) ? {...target} : validPos(adv?.aim) ? {...adv.aim} : validPos(pinAt()) ? {...pinAt()} : validPos(data()?.green) ? {...data().green} : null;
  return {aim, source: aim ? (validPos(target) ? 'chosen' : validPos(adv?.aim) ? 'accepted' : 'default') : null};
}
// frame: asked from the new hole screen (44.1): the answers record as here, but the frame draws the receipt (firstPlan).
function askPendingProvisionalTrack(p, sig, tapped, {frame = false} = {}) {
  const h = round.hole(), prov = h.provisional;
  if (!prov || prov.status !== 'pending') return;
  const at = {...p};
  const context = shotContext(), revision = round.changes;
  const provCount = 1 + (prov.extraShots?.length || 0);
  const direct = quickTrack() && tapped !== null && !!tapped?.club;
  const club = tapped?.club || null;
  // The strip stays while he decides (it does not block): answered after a walk, it would record the wrong spot. GPS drift
  // while he stands at the ball is allowed for.
  const moved = () => {
    const now = signal(true);
    return SOLID.includes(now.kind) && validPos(now.point) && !within(now.point, at, Math.max(10, 2 * (Number(now.accuracy) || 0)));
  };
  provisionalAsked = provisionalKey();
  strip.showProvisionalQuestion({stage:'which', strokes:{found:strokeCount(h.shots) + 1, lost:strokeCount(h.shots) + 1 + provCount + 1, provisional:provCount + 1, provStrokes:provCount},
    on:action => {
      if (action === 'cancel') { render(); return; }
      if (context !== shotContext() || revision !== round.changes || round.provisional?.()?.status !== 'pending') { render(); return; }
      if (moved()) { toast('Your position changed. Tap Track again at your ball.'); render(); return; }
      if (action === 'continue') { continueProvisionalBall(at, sig, club, {direct}); return; }
      const plan = frame ? {firstPlan: filedAim(sig)} : {};
      if (action === 'found') { recordShot(at, sig, club, {direct, resolvePending:'found', ...plan}); return; }
      if (action === 'lost') {
        const before = JSON.stringify(round.hole());
        const known = new Set([...round.hole().shots.map(s => s.id), prov.shot?.id, ...(prov.extraShots || []).map(s => s.id)]);
        round.batch(() => {
          round.resolveProvisional('lost');
          provisionalAsked = provisionalKey();
          recordShot(at, sig, club, {direct, undoTo:before, ...plan});
        });
        // Nothing tracked here (recordShot refused the spot): the answer goes too, so the hole is as it was.
        if (known.has(round.hole().shots.at(-1)?.id) && JSON.stringify(round.hole()) !== before) { round.undo(); render(); }
      }
    }});
}
function track(forceShot = false, tapped = null) {
  if (tapped?.context && tapped.context !== shotContext()) return;
  if (askNextTee()) { toast('First say which hole this is: the card above the buttons.'); return; }
  const sig = signal(true), st = trackState(sig);
  // D22 / Rule 18.2b: after "Lost or out of bounds" (or "Replay logged too early") the next ball is played
  // from where the lost stroke was played (stroke and distance), never silently from a fairway drop.
  const replay = !forceShot && pendingReplay();
  if (replay) {
    const farFromOrigin = SOLID.includes(sig.kind) && validPos(sig.point) &&
      !within(sig.point, replay.pos, Math.max(25, Number(sig.accuracy) || 0)) &&
      !(replay.isTee && onTee(sig.point));
    if (farFromOrigin) {
      confirmPendingReplay(replay, sig, tapped);
      return;
    }
    replayFrom = null;
    recordShot({...replay.pos}, sig, tapped?.club || null, {drop:true, direct:quickTrack() && tapped !== null && !!tapped?.club, allowNearby:true, lie:replay.lie || null});
    return;
  }
  if (mappedWaterBall(sig)) {
    if (st.kind === 'water') reviewWaterBall(sig);
    else beginPlace();
    return;
  }
  if (st.kind === 'place' && !forceShot) { beginPlace(); return; }
  // Other tracking flows can start at the mapped tee if there's no indication the golfer has moved on.
  const awayFromTee = sig.paused || sig.lastFix || (sig.kind === 'weak' && sig.point && !onTee(sig.point));
  const p = SOLID.includes(sig.kind) ? sig.point : !round.hole().shots.length && !awayFromTee ? {...data().tee} : null;
  if (!p) { beginPlace(); return; }
  // Rule 18.3c: do not silently resolve a pending provisional as "found" when the golfer tracks from a short provisional.
  if (isCourse() && !forceShot && round.provisional?.()?.status === 'pending') {
    askPendingProvisionalTrack(p, sig, tapped);
    return;
  }
  const lastTracked = round.hole().shots.at(-1);
  if (lastTracked?.waterRelief && validPos(sig.point) && SOLID.includes(sig.kind) && !forceShot) {
    recordShot(p, sig, tapped?.club || null, {drop:true, direct:quickTrack() && tapped !== null, allowNearby:true});
    return;
  }
  if (st.kind === 'check-landing') { resolveMarkedStart(sig, tapped?.club, !!tapped); return; }
  if (frontNineTracking() && !forceShot) {
    if (st.kind !== 'track') return;
    if (sig.outside && !validPos(p)) { beginPlace(); return; }
    // Before the first shot, keep the existing missed tee shot and drop choices.
    const catchingUp = !lastTracked ? !onTee(p) : needsCatchUp(p);
    if (!lastTracked?.penalty && (!catchingUp || sig.outside)) {
      const direct = quickTrack() && tapped !== null;
      const originSig = sig.point ? sig : {...sig, point: p, estimatedTee: !!st.estimatedTee};
      // Release 2 (D3): competition records the shot first, with no club. The golfer adds the club from the strip's four
      // families in bag order, or after the round. round.mark() keeps no suggestion in competition.
      if (counting() && !direct && st.chooseClub) {
        recordCheckedStart(originSig, null, {direct:false});
        return;
      }
      recordCheckedStart(originSig, direct ? tapped.club : st.club, {
        direct, teeRecommendation:!!(direct && tapped.teeRecommendation && onTee(p) && !phonePreview)
      });
      return;
    }
  }
  if (phonePreview && lastTracked && within(p,lastTracked.pos,1)) {
    toast('Move to the next ball before tracking again. Mark the landing first.');
    return;
  }
  const last = lastFinishedStroke();
  const catchingUp = !round.hole().shots.length ? !onTee(p) : needsCatchUp(p);
  if (!forceShot && validPos(p) && catchingUp) {
    const roundId = book.current.id, hole = n(), start = last?.end || data().tee, number = round.hole().shots.length + 1;
    const title = last ? 'Track shot ' + number : 'Track your first shot';
    const distance = fmt(distanceYards(n(), start, p));
    openSheet({name:'first-shot-origin', label:title, scrim:true,
      html:'<div class="sheet-head"><div><h2 class="sheet-title">' + title + '</h2><p class="muted small">Your ball is ' + distance + (last ? ' from the last landing.' : ' from the ' + mapTeeLabel().toLowerCase() + '.') + '</p></div><button class="sheet-x" type="button" data-act="cancel" aria-label="Close">' + icon('close') + '</button></div>' +
        '<div class="stack"><button type="button" class="btn btn-main" data-act="tee">' + (last ? 'Log shot ' + number + ' to here' : 'Log tee shot to here') +
        '</button><button type="button" class="btn btn-line" data-act="here">' + (last ? 'Start here after a drop' : 'Start a shot here') + '</button></div>',
      onClick(action, _button, sheet) {
        sheet.close();
        if (book.current.id !== roundId || n() !== hole || number !== round.hole().shots.length + 1 ||
            (last && (!lastFinishedStroke() || !isSame(lastFinishedStroke().end, start)))) return;
        if (action === 'tee') recordShot(start, sig, null, {landedAt:p});
        else if (action === 'here') recordShot(p, sig, st.club, {drop:!!last});
      }
    });
    return;
  }
  if (!forceShot && st.kind === 'landing') return;
  if (!forceShot && st.kind === 'putts') { openPutts(p); return; }
  const direct = quickTrack() && !forceShot && tapped !== null;
  const club = direct ? tapped.club : forceShot ? null : st.club;
  if (!forceShot && isCourse() && !!lastTracked?.penalty && lastTracked.end == null && validPos(p)) {
    confirmOpenPenaltyStroke(lastTracked,p,club,direct);
    return;
  }
  const nearbyAccuracy = Math.max(Number(sig.accuracy)||0, Number(lastTracked?.fix?.accuracyM)||0);
  if (!forceShot && isCourse() && lastTracked?.end === null &&
      ['good','fair'].includes(sig.kind) && within(p,lastTracked.pos,Math.max(3,nearbyAccuracy))) {
    confirmNearbyOpenStroke(lastTracked, p, nearbyAccuracy, club, direct);
    return;
  }
  if (isCourse() && last && !last.penalty && within(p, last.pos, Math.max(15, sig.accuracy || 0))) {
    confirmNearbyStroke(last, p, club, direct);
    return;
  }
  const teeRecommendation = !!(tapped?.teeRecommendation && direct && club && onTee(p) && isCourse() && !phonePreview);
  const originSig = sig.point ? sig : {...sig, point: p, estimatedTee: !!st.estimatedTee};
  recordShot(p, originSig, club, {direct, teeRecommendation});
}
async function confirmNearbyStroke(last, point, club, direct) {
  const roundId = book.current.id, hole = n(), revision = round.changes;
  const choice = await ask('Track another shot here?',
    'You’re close to where you played your last shot. Its saved landing is ' +
    fmt(distanceYards(hole, point, last.end)) + ' from here.', [
      {label:'Keep walking', value:'cancel', primary:true},
      {label:'Last shot finished here', value:'finish'},
      {label:'Replay or drop here', value:'replay'}
    ]);
  if (choice !== 'finish' && choice !== 'replay') return;
  if (book.current.id !== roundId || n() !== hole || round.changes !== revision ||
      lastFinishedStroke()?.id !== last.id) return;
  const sig = signal(true);
  if (!SOLID.includes(sig.kind) || !sig.point || !within(point, sig.point, Math.max(5, sig.accuracy || 0))) {
    toast('Your position changed. Tap Track again at your ball.');
    return;
  }
  recordShot(sig.point, sig, club, {drop:choice === 'replay', direct});
}
async function confirmOpenPenaltyStroke(last, point, club, direct) {
  const roundId=book.current.id, hole=n(), revision=round.changes;
  const choice=await ask('Are you playing from a drop?',
    'The last shot has a penalty and no saved landing. Tracking from a drop leaves that landing unmeasured.',[
      {label:'Not yet',value:'cancel',primary:true},
      {label:'Track from this drop',value:'drop'},
      {label:'Use this as the previous landing',value:'landing'}
    ]);
  if (!['drop','landing'].includes(choice) || book.current.id!==roundId || n()!==hole || round.changes!==revision ||
      round.hole().shots.at(-1)?.id!==last.id) return;
  const current=signal(true);
  if (!SOLID.includes(current.kind) || !current.point || !within(point,current.point,Math.max(5,current.accuracy || 0))) {
    toast('Your position changed. Tap Track again at your ball.');
    return;
  }
  recordShot(current.point,current,club,{drop:choice==='drop',direct,allowNearby:true});
}
async function confirmNearbyOpenStroke(last, point, accuracy, club, direct, fromRecordedOptions = false) {
  const roundId = book.current.id, hole = n(), revision = round.changes;
  const distance = fmt(distanceYards(hole,last.pos,point));
  const choice = await ask('Track a short shot here?',
    'You’re only ' + distance + ' from the last shot’s start' +
    (accuracy ? ' (GPS ±' + Math.ceil(accuracy) + ' m)' : '') +
    '. If you haven’t played another shot yet, keep walking.', [
      {label:'Keep walking', value:'cancel', primary:true},
      {label:'Track another shot', value:'track'}
    ]);
  if (choice !== 'track' || book.current.id !== roundId || n() !== hole || round.changes !== revision ||
      round.hole().shots.at(-1)?.id !== last.id || round.hole().shots.at(-1)?.end !== null) return;
  const sig = signal(true);
  const eligible = ['good','fair'].includes(sig.kind) || (fromRecordedOptions && sig.kind === 'placed' && trackState(sig).kind === 'recorded');
  if (!eligible || !sig.point || !within(point,sig.point,Math.max(5,accuracy))) {
    toast('Your position changed. Tap Track again at your ball.');
    return;
  }
  recordShot(sig.point, sig, club, {direct, allowNearby:true});
}
function recordShot(p, sig, club, {firstPlan = null, landedAt = null, drop = false, direct = false, allowNearby = false, teeRecommendation = false, preserveLanding = false, checkPrevious = false, checkStart = false, undoTo = null, resolvePending = null, lie:startLie = null} = {}) {
  // 42.0.1: Undo of this shot goes back to before the whole tap. undoTo is the hole as it was before a caller's own change
  // in the same step (Replaying's +1), so one Undo takes back both.
  const before = undoTo ?? JSON.stringify(round.hole());
  // Rule 18.3c: only resolve a pending provisional as 'found' when explicitly chosen (track() prompts first).
  const shouldResolveFound = resolvePending === 'found' && isCourse() && round.provisional?.()?.status === 'pending';
  const shots = round.hole().shots, latest=shots.at(-1);
  // A separately confirmed next start can never replace a saved front-nine landing.
  if (protectsMarkedLanding() && latest?.end) preserveLanding = true;
  const open = latest?.end === null && !drop ? latest : null;
  if (!allowNearby && open && distanceYards(n(), open.pos, p) <= 3) { toast(sig.kind === 'practice' ? 'Shot already marked. Move the practice ball, then tap Track.' : 'Already marked here. Walk to your ball, then tap Track.'); return; }
  // A replay starts at the original position, even when GPS is now available elsewhere.
  const replayEstimate = drop && latest?.strokeAndDistance && isSame(latest.pos,p) && estimatedTee(latest);
  const live = !replayEstimate && !landedAt && (sig.kind === 'good' || sig.kind === 'fair');
  const fromMap = !live && !shots.length && !roundTeeStart() &&
    (sig.estimatedTee || (landedAt && isSame(p,data().tee)));
  const reference = replayEstimate || (fromMap && teeReference(n(),round.state.tee).referenceTee);
  const fix = !isCourse() ? {src:'practice'} : live ? {src:'gps', accuracyM:sig.accuracy} :
    reference ? {src:'placed',estimatedTee:reference} : {src:'placed'};
  // 42.0.7 (item 1): a replay is saved with the lie of the spot it is played from (startLie), not the map's guess.
  const lie = startLie || (onTee(p) ? 'tee' : nearestLie(p)), approx = live && (sig.kind === 'fair' || offFrame(p));
  // Capture the golfer's accepted aim BEFORE closing the previous open shot (which changes targetStroke).
  const activeTarget = firstPlan ? null : plannedTarget(sig);
  const activeAdvice = !firstPlan && !activeTarget && casual() ? caddieAdvice(sig) : null;
  const intendedAim = firstPlan ? firstPlan.aim : validPos(activeTarget)
    ? {...activeTarget}
    : validPos(activeAdvice?.aim)
      ? {...activeAdvice.aim}
      : validPos(pinAt()) ? {...pinAt()} : validPos(data()?.green) ? {...data().green} : null;
  // 42.0.9 (item 3): where that aim came from, stored beside it: his own target, the Caddie's aim he played to, or nothing chosen.
  const aimSource = firstPlan ? firstPlan.source : validPos(activeTarget) ? 'chosen' : validPos(activeAdvice?.aim) ? 'accepted' : 'default';
  let shot = null;
  round.batch(() => {
    if (shouldResolveFound) { round.resolveProvisional('found'); provisionalAsked = provisionalKey(); }
    if (round.hole().puttStart) round.movePuttStart(null);
    if (open) round.edit(open.id, {end:p, ...(checkPrevious ? {reviewDistance:true} : {})});
    // A bare Track tap has no club. A player-picked club must still be in the
    // current list at commit (a redraw or another tab can change that list).
    shot = round.mark({pos: p, lie, club: trackableClub(club), aim: intendedAim, aimSource, forecast:firstPlan?.forecast, drop, trackFinish: true, preserveLanding, reviewDistance:checkStart, allowDuplicate: true, time: Date.now(), fix, approx, weather: wind()});
    if (shot && landedAt) round.edit(shot.id, {end:landedAt});
  });
  if (!shot) { toast('That spot could not be marked. Tap Card to enter the score.'); return; }
  lastTrack = {roundId: book.current.id, hole: n(), shotId: shot.id, before, revision:round.changes, closedShotId: open?.id, point: {...shot.pos}};
  // Release 3 item 5 (D5): a short buzz for a tracked course shot, only when the golfer turned it on.
  if (isCourse()) buzzIfOn();
  planOpen = null; closeSheet();
  clearTarget();
  if (!isCourse() && isSame(p, sig.point) && (practiceTracking() || !isSame(p, positions[n()]))) {
    if (practiceTracking()) {
      if (shot.end === null) practiceStartIds[n()] = shot.id;
      else delete practiceStartIds[n()];
    }
    positions[n()] = {...p};
    savePrefs();
  } else {
    if (sig.roundTee || sig.estimatedTee) manual[n()] = true;
    if (sig.roundTee || sig.estimatedTee || (sig.recordedLanding && sig.kind === 'placed')) positions[n()] = {...p};
    releasePlaced();
  }
  render();
  if (usesTrackingHandoff()) {
    // Release 2 item 1: on the course every tracked shot gets the strip: "Shot 1 tracked", Track another, Undo, and the club.
    // 42.0.7 (item 5): the screen reader hears the same stroke number as the receipt and the strip (it said the ball count).
    const now = round.hole().shots, at = now.findIndex(s => s.id === shot.id);
    $('shotLandingStatus').textContent = 'Shot ' + (at >= 0 ? shotStrokeNumber(now, at) : strokeCount(now)) + ' started' + (shot.club ? ' · ' + shot.club : '') +
      (shot.clubSource === 'suggested' ? ' suggested' : '') + (book.hasUnsavedChanges ? '. Changes could not be saved to this device.' : '.');
    // 42.0.7 (item 1): a replay from shot N's spot in the general area asks the lie after the drop first.
    if (firstPlan) return shot; // The enhanced map draws the receipt.
    if (!showReplayLie(shot.id)) showTrackedStrip(shot.id);
  } else if (firstPlan) return shot;
  else if (direct) shotCard(shot.id, false, true);
  else clubSheet(shot.id, true);
}
// 42.0.9 (item 4) and 42.0.10 (items 2, 3): the quiet line under the Caddie's club on the hole screen. A club on few confirmed
// shots: "Distance from 2 shots", or "Provisional · distance from 2 shots" when it is the Caddie's own pick (B's basis.provisional).
// 42.0.10 (item 2): a close call (the other club within the 0.05 tie margin, B's advice.close) adds the other club,
// "Close call: 4-iron" on its own line; the gap in strokes and why the club was kept are in Why? and the tee plan (caddie-card.js
// closeCallText). Not for the golfer's own choice. Words only: no club or aim changes.
// 44.1 (item 2): named=false for a line under one club (the new hole screen's tray, window.roscommonFirst.caddieWords).
function caddieBasisLine(advice, named = caddieLegs().legs.length >= 2) {
  const thin = distanceBasisText(advice?.club?.basis);
  const own = !thin ? '' : named && !advice.personal
    ? clubBasisLabel(advice.club.label || advice.club.name, advice.club.basis) : capFirst(thin);
  // The nearest other club within the margin (B's advice.close, thin or not), marked when thin: "Close call: 4-iron · distance
  // from 3 shots".
  const close = !advice?.personal && advice?.close && Number.isFinite(advice.close.gap) ? 'close call: ' + clubBasisLabel(advice.close.label || advice.close.name, advice.close.basis) : '';
  // Each its own quiet line under the club (target-strip.js caddieLineHtml takes a list), so a club name never breaks.
  return [own, capFirst(close)].filter(Boolean);
}
// ---- Release 2 item 1: the tracked-shot strip (play/strip.js) ----
// Competition: the club families in bag order, never sorted or chosen by distance (Rule 4.3a).
const FAMILIES = ['Woods', 'Hybrids', 'Irons', 'Wedges', 'Putters', 'Other'];
function familyClubs(family) { return trackingNames().filter(name => bag.find(name)?.group === family); }
function bagFamilies() { return FAMILIES.filter(f => familyClubs(f).length); }
function showTrackedStrip(shotId) {
  const h = round.hole(), i = h.shots.findIndex(s => s.id === shotId), shot = h.shots[i];
  if (!shot || route !== 'play') return;
  // 42.0.10 (item 1): straight after a club change that set the Caddie's aim aside, that strip (Keep aim, Undo) comes first.
  if (showAimAside(shotId)) return;
  const comp = counting();
  strip.showTracked({number:shotStrokeNumber(h.shots, i), club:shot.club ? clubWords(shot.club) : null, competition:comp, sub:replayWords(h.shots, i),
    families:comp ? bagFamilies() : [], family:comp && shot.club && shot.clubSource === 'confirmed' ? bag.find(shot.club)?.group || null : null,
    shotId, on:(action, value) => trackedStripAction(shotId, action, value)});
}
// 42.0.7 (item 1): a replay of a lost or out-of-bounds shot that was not played from the tee is dropped within one club-length of
// that shot's spot (Rule 14.6), in the general area, so its lie can differ from the spot's. It is saved with the spot's lie; the
// strip ("Shot 4 tracked · From shot 2's spot") lets him confirm or change it: "Lie:" Rough | Fairway, the saved one pressed,
// with Undo (the ball) and, in casual, the club row. An answer keeps the strip with the new choice pressed until his next action
// (it does not leave when the receipt turns gold: he drops, then looks). Track another stays on the blue receipt inside the hold.
// added: the ball was added from Shots ("Replay from shot 2's spot"), not tracked ("Shot 4 added").
const GENERAL_LIES = ['fairway', 'rough', 'fringe', 'recovery', 'unknown'];
// The spot's own lie first, then the other of rough / fairway (a fringe or recovery spot offers both): a stable order, so the
// choices do not move under his finger when he answers. The lie saved now is always among them.
function replayLieChoices(spotLie, now) {
  const pair = spotLie === 'fairway' ? ['fairway', 'rough'] : ['rough', 'fairway'];
  const own = l => GENERAL_LIES.includes(l) && l !== 'unknown' ? [l] : [];
  return [...new Set([...own(spotLie), ...pair, ...own(now)])].slice(0, 3);
}
function replayWords(shots, i) {
  const rep = i > 0 ? round.replayOf?.(shots[i].id) : null;
  if (!rep || rep.fromTee) return '';
  return 'From shot ' + shotStrokeNumber(shots, i - 1) + '\'s spot · ' + (shots[i].lie && shots[i].lie !== 'unknown' ? cap(shots[i].lie) : 'lie not known');
}
function showReplayLie(shotId, {added = false} = {}) {
  const h = round.hole(), i = h.shots.findIndex(s => s.id === shotId), shot = h.shots[i];
  if (!shot || i < 1 || route !== 'play' || book.isEditing || preview() || holeDone(h)) return false;
  const rep = round.replayOf?.(shotId);
  if (!rep || rep.fromTee || !GENERAL_LIES.includes(shot.lie || 'unknown')) return false;
  const stroke = shotStrokeNumber(h.shots, i), from = shotStrokeNumber(h.shots, i - 1);
  const undo = () => added ? undoAddedReplay(shotId) : undoRecordedShot(shotId);
  // Casual: the club row as on the tracked strip. Competition: the four families would make it more than six choices; the club
  // is added after the round or from Shots, as the tracked strip's note says.
  const clubRow = !added && !counting() ? [{type:'wide', html:shot.club ? '<span><b>' + esc(clubWords(shot.club)) + '</b> · Change club</span>' : '<span>Add the club</span>',
    fn:() => trackedStripAction(shotId, 'change-club')}] : [];
  strip.show({kind:added ? 'replay-added' : 'replay-lie', title:'Shot ' + stroke + (added ? ' added' : ' tracked'), sub:'From shot ' + from + '\'s spot',
    buttons:[{label:'Undo', fn:undo}],
    rows:[...clubRow,
      {type:'choices', lead:'Lie:', aria:'Lie after the drop for shot ' + stroke, items:replayLieChoices(replaySpot(h.shots, i - 1)?.lie, shot.lie).map(lie => ({label:cap(lie), pressed:shot.lie === lie,
        stay:true, fn:() => setReplayLie(shotId, lie, added)}))},
      {type:'note', text:'You drop within one club-length of that spot, no nearer the hole · Rule 14.6'}]});
  return true;
}
function setReplayLie(shotId, lie, added) {
  const shot = round.hole().shots.find(s => s.id === shotId);
  if (!shot || route !== 'play' || book.isEditing) { render(); return; }
  // The lie he chose is his (lieSource 'golfer'): the map never changes it afterwards.
  if (shot.lie !== lie) round.edit(shotId, {lie});
  render();
  const now = round.hole(), i = now.shots.findIndex(s => s.id === shotId);
  $('shotLandingStatus').textContent = 'Shot ' + shotStrokeNumber(now.shots, i) + ' · lie ' + cap(lie).toLowerCase() + '.';
  // The same strip again with his answer pressed: the other choice changes it back, Undo still takes back the ball.
  if (added && firstShotPanel) openFirstShotPanel(shotId);
  showReplayLie(shotId, {added});
}
// 42.0.2 (review 01): Track another stays in reach inside the hold. After the club is named or changed from the tracked strip
// (casual "Change club", competition Wood | Hybrid | Iron | Wedge > club), or that choice is closed, the strip comes back while
// the shot is still the last one and the button is still its blue receipt. Outside the hold the receipt is gold and the
// strip stays gone (D5).
function shotInHold(shotId, st = null) {
  if (shotId == null || route !== 'play' || book.isEditing || preview() || previewSession || !isCourse() || holeDone(round.hole())) return null;
  // A provisional already in the air has its own strip and question (D4): no second "Track another" over it.
  if (round.provisional?.()?.status === 'pending') return null;
  st ??= trackState(signal());
  return st.kind === 'recorded' && st.shot?.id === shotId && round.hole().shots.at(-1)?.id === shotId ? st : null;
}
function backToTrackedStrip(shotId) {
  if (sheetOpen() || firstShotPanel || !shotInHold(shotId)) return;
  showTrackedStrip(shotId);
}
function trackedStripAction(shotId, action, value) {
  const h = round.hole(), shot = h.shots.find(s => s.id === shotId);
  if (!shot || route !== 'play') { render(); return; }
  if (action === 'undo') undoRecordedShot(shotId);
  else if (action === 'change-club') { editRecordedShot(shotId, true); if (firstShotPanel?.quickClub) firstShotPanel.fromStrip = true; }
  else if (action === 'family' && counting()) openFamilySheet(shotId, value);
  else if (action === 'another') askAnotherBall(shotId);
}
// 42.0.10 (item 1; review p2 #01): a shot tracked on the Caddie's aim ('accepted') whose club the golfer then changes keeps that
// aim stored, but it no longer counts as his aim (round.js: 'superseded'): it was the plan for the other club. Right after the
// change the strip says so, with "Keep aim" (he did play to that spot) and Undo (takes back the club change exactly: club,
// clubSource and aim source as they were). An undo strip, not a question: his next action closes it and the aim stays set
// aside. A chosen aim, a default aim and a shot from before 42.0.9 are not touched, so no strip. Every club change on a
// recorded shot (tracked strip, Shots editor, club sheet, review) goes through changeShotClub().
let aimAside = null; // {shotId, hole, before, after, oldClub}: the club change that set the aim aside, while it can be undone
function changeShotClub(shotId, club) {
  if (club && !trackableClub(club)) return false;
  const shot = round.hole().shots.find(s => s.id === shotId);
  const before = JSON.stringify(round.hole()), wasSource = shot?.aimSource, oldClub = shot?.club || null;
  const result = round.edit(shotId, {club});
  noteAimAside(shotId, before, wasSource, oldClub);
  return result;
}
// 44.1 (item 2): also called by the new hole screen's Shots editor after a saved draft whose club changed (round.edit inside
// the frame's own batch): `before` is the hole as it was before that save, so Undo takes back exactly that save.
function noteAimAside(shotId, before, wasSource, oldClub) {
  const now = round.hole().shots.find(s => s.id === shotId);
  aimAside = wasSource === 'accepted' && now?.aimSource === 'superseded'
    ? {shotId, hole:n(), before, after:JSON.stringify(round.hole()), oldClub} : null;
  return !!aimAside;
}
// The club change can still be undone exactly: same hole, nothing changed since (Keep aim and its Undo leave it as it was).
function aimAsideLive(shotId) {
  return !!aimAside && aimAside.shotId === shotId && aimAside.hole === n() && route === 'play' && aimAside.after === JSON.stringify(round.hole());
}
function asideWords(oldClub) { return 'Caddie’s ' + (oldClub ? clubWords(oldClub) + ' ' : '') + 'aim'; }
// Shows the strip for a club change that set the aim aside. Returns false (nothing shown) when there is none to show.
function showAimAside(shotId, {kept = false} = {}) {
  const h = round.hole(), i = h.shots.findIndex(s => s.id === shotId), shot = h.shots[i];
  // Competition never has a Caddie aim ('accepted' needs casual()), and never says "Caddie" (Rule 4.3a): no strip there.
  if (!shot || !aimAside || aimAside.shotId !== shotId || aimAside.hole !== n() || route !== 'play' || counting()) return false;
  if (!kept && !aimAsideLive(shotId)) return false;
  if (kept && shot.aimSource !== 'accepted') return false;
  const stroke = shotStrokeNumber(h.shots, i), title = 'Shot ' + stroke + ' · ' + (shot.club ? clubWords(shot.club) : 'club changed');
  const another = shotInHold(shotId) ? [{type:'wide', label:'Track another', fn:() => trackedStripAction(shotId, 'another')}] : [];
  if (kept) {
    strip.show({kind:'aim-kept', title, sub:asideWords(aimAside.oldClub) + ' kept as your aim',
      buttons:[{label:'Undo', fn:() => undoKeepAim(shotId)}], rows:another});
  } else {
    strip.show({kind:'aim-aside', title, sub:asideWords(aimAside.oldClub) + ' no longer counts',
      buttons:[{label:'Keep aim', fn:() => keepShotAim(shotId)}, {label:'Undo', fn:() => undoClubChange(shotId)}], rows:another});
  }
  return true;
}
function keepShotAim(shotId) {
  if (!aimAsideLive(shotId) || !round.keepAim(shotId, true)) { render(); return; }
  render(); if (firstShotPanel) openFirstShotPanel(shotId);
  $('shotLandingStatus').textContent = asideWords(aimAside.oldClub) + ' kept as your aim.';
  showAimAside(shotId, {kept:true});
}
function undoKeepAim(shotId) {
  if (!aimAside || aimAside.shotId !== shotId || aimAside.hole !== n() || !round.keepAim(shotId, false)) { render(); return; }
  render(); if (firstShotPanel) openFirstShotPanel(shotId);
  $('shotLandingStatus').textContent = asideWords(aimAside.oldClub) + ' no longer counts as your aim.';
  showAimAside(shotId);
}
function undoClubChange(shotId) {
  if (!aimAsideLive(shotId)) { render(); return; }
  const {before, oldClub} = aimAside;
  aimAside = null;
  round.restoreHole(before);
  render(); sheets.refresh();
  const h = round.hole(), i = h.shots.findIndex(s => s.id === shotId);
  if (firstShotPanel) openFirstShotPanel(shotId);
  $('shotLandingStatus').textContent = 'Club change taken back' + (oldClub ? ' · ' + clubWords(oldClub) : '') + '.';
  if (i >= 0 && shotInHold(shotId)) showTrackedStrip(shotId);
  else toast('Club change taken back');
}
function openFamilySheet(shotId, family) {
  const h = round.hole(), i = h.shots.findIndex(s => s.id === shotId), shot = h.shots[i], names = familyClubs(family);
  if (!shot || !names.length) return;
  const context = shotContext(), stroke = shotStrokeNumber(h.shots, i), word = familyWord(family);
  openSheet({name:'club-family', label:word + ' for shot ' + stroke, scrim:true,
    // 42.0.2 (review 01): however the list closes (a club, Close, the scrim, Escape), the tracked strip comes back inside the hold.
    onClose(reason) { if (reason !== 'replaced') queueMicrotask(() => backToTrackedStrip(shotId)); },
    html:'<div class="sheet-head"><div><h2 class="sheet-title">' + esc(word) + ' for shot ' + stroke + '</h2><p class="muted small">Your clubs in bag order.</p></div>' +
      '<button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' +
      '<div class="club-grid family-grid">' + names.map(c => '<button type="button" class="club-chip" data-act="club:' + esc(c) + '" aria-pressed="' +
        (shot.club === c && shot.clubSource === 'confirmed') + '">' + esc(clubWords(c)) + '</button>').join('') + '</div>',
    onClick(act, _b, sheet) {
      if (act === 'close') { sheet.close('dismiss'); return; }
      if (!act.startsWith('club:') || context !== shotContext()) { sheet.close(); return; }
      const club = act.slice(5);
      if (!names.includes(club)) return;
      changeShotClub(shotId, club);
      sheet.close();
      render();
      $('shotLandingStatus').textContent = 'Shot ' + stroke + ' · ' + clubWords(club) + '.';
    }});
  syncSheet();
}
// 42.0.2 (review 01): "Restored from this phone · Nothing lost", with Track another while the last shot is inside its hold.
// The offer follows the receipt: render() redraws the strip when the GPS fix puts the golfer inside or outside the hold.
function restoredOffer(st = trackState(signal())) {
  return st.kind === 'recorded' && !!st.shot && !!shotInHold(st.shot.id, st);
}
function showRestoredStrip(st) {
  strip.showRestored({another:restoredOffer(st), on:action => {
    if (action !== 'another') { openCard(n(), $('cardBtn'), null, {view:'page'}); return; }
    const now = trackState(signal(true));
    if (restoredOffer(now)) askAnotherBall(now.shot.id); else render();
  }});
}
function syncRestoredStrip(st) {
  if (strip.kind !== 'restored' || sheetOpen()) return;
  if (!!strip.current?.another !== restoredOffer(st)) showRestoredStrip(st);
}
// Item 10 (J12-4): Track another asks first: Provisional | Replaying | (42.0.1) Play my ball from here. Undo here takes back
// the question, not the shot.
function askAnotherBall(shotId) {
  const shot = round.hole().shots.find(s => s.id === shotId);
  if (!shot) return;
  strip.showProvisionalQuestion({stage:'another', on:action => {
    const still = round.hole().shots.at(-1)?.id === shotId;
    if (!still) { render(); return; }
    if (action === 'undo') showTrackedStrip(shotId);
    else if (action === 'replaying') replayFromShot(shotId);
    else if (action === 'provisional') trackProvisionalBall(shotId);
    else if (action === 'play-here') playBallFromHere(shotId);
  }});
}
// 42.0.1 (review 01): every "Track another" outcome is one undo step. Each remembers the hole exactly as it was before the
// choice; Undo puts it back (the engine's own undo when nothing has changed since, else that copy) and shows shot N's strip
// again, so the gold button offers the same stroke as before. Session only, nothing stored.
const anotherBalls = new Map(); // ballId -> {roundId, hole, kind, firstId, before, revision, firstTrack}
function rememberAnotherBall(kind, firstId, ballId, before, firstTrack) {
  if (!ballId) return null;
  const entry = {roundId:book.current.id, hole:n(), kind, firstId, before, revision:round.changes, firstTrack};
  anotherBalls.set(ballId, entry);
  return entry;
}
function anotherBallFor(ballId) {
  const a = anotherBalls.get(ballId);
  return a && a.roundId === book.current.id && a.hole === n() ? a : null;
}
function undoAnotherBall(ballId) {
  const a = anotherBallFor(ballId), h = round.hole();
  if (!a || book.isEditing) return false;
  const live = a.kind === 'provisional' ? h.provisional?.status === 'pending' && h.provisional.shot?.id === ballId && !(h.provisional.extraShots?.length)
    : a.kind === 'provisional-continue' ? h.provisional?.status === 'pending' && h.provisional.extraShots?.at(-1)?.id === ballId
    : h.shots.at(-1)?.id === ballId && !holeDone(h);
  if (!live) return false;
  // 42.0.7 (item 3): take back that ball only (round.takeBackBall), never a copy of the whole hole: a club or other edit made
  // since stays. The engine's own undo only where it cannot (nothing has changed since, so nothing is lost).
  if (!round.takeBackBall?.(ballId, a.kind)) {
    if (a.revision !== round.changes || !round.undo()) return false;
  }
  $('savedScoreStatus').textContent = '';
  anotherBalls.delete(ballId);
  if (lastTrack?.shotId === ballId) lastTrack = null;
  // Shot N is again the shot just tracked: its own Undo still takes it back whole.
  if (a.firstTrack && round.hole().shots.at(-1)?.id === a.firstTrack.shotId && JSON.stringify(round.hole()) === a.before) lastTrack = {...a.firstTrack, revision:round.changes};
  syncManualBallAfterRemoval(n());
  previewLocation?.emit();
  render(); sheets.refresh();
  if (a.kind === 'provisional-continue') {
    provisionalAsked = '';
    const st = trackState(signal());
    maybeAskProvisional(st);
    toast('Provisional stroke taken back');
    return true;
  }
  // 42.0.6 (fix 1): the strip says what Undo did and offers the choice that goes with it.
  if (a.kind === 'replaying' && showReplayRemoved(a.firstId)) return true;
  if (round.hole().shots.some(s => s.id === a.firstId)) showTrackedStrip(a.firstId);
  toast(a.kind === 'provisional' ? 'Provisional taken back' : 'Shot taken back');
  return true;
}
// The tracked strip's state before the choice: lastTrack still belongs to shot N only if nothing changed since Track.
const freshTrackOf = shotId => lastTrack?.shotId === shotId && lastTrack.revision === round.changes && lastTrack.roundId === book.current.id && lastTrack.hole === n() ? lastTrack : null;
// Replaying = today's re-tee: +1 on the shot, and the next ball is tracked at once from the same spot (no club sheet).
// 42.0.1: the +1 and the re-tee are one round.batch, so one Undo takes back both.
function replayFromShot(shotId, embedded = false) {
  const shot = round.hole().shots.find(s => s.id === shotId);
  if (!shot || shot.penalty || book.isEditing) return;
  const sig = signal(true), before = JSON.stringify(round.hole()), count = round.hole().shots.length, firstTrack = freshTrackOf(shotId);
  round.batch(() => {
    round.edit(shot.id, {penalty:(Number(shot.penalty) || 0) + 1, strokeAndDistance:true});
    // 42.0.7 (item 1): from this shot's spot with that spot's lie ('tee' only for a re-tee).
    const shots = round.hole().shots, spot = replaySpot(shots, shots.findIndex(s => s.id === shot.id));
    const plan = embedded ? {aim:counting()?null:shot.aim||null,source:counting()?null:shot.aimSource||null} : null;
    // 44.1 (lead, d.same-as-baseline): from the new screen too the replay files his live GPS fix, as 42.0.10's Replaying did
    // (the position stays the spot's); only without a live fix is it a placed ball.
    const origin = embedded && !['good', 'fair'].includes(sig.kind) ? {kind:'placed',point:spot.pos,recordedLanding:true} : sig;
    recordShot(validPos(spot?.pos) ? spot.pos : (sig.point || data().tee), origin, null, {drop:true, direct:true, allowNearby:true, undoTo:before, lie:validPos(spot?.pos) ? spot.lie : null,firstPlan:plan});
  });
  const ball = round.hole().shots.length > count ? round.hole().shots.at(-1) : null;
  if (!ball) {
    // Nothing was tracked: the +1 goes too.
    if (JSON.stringify(round.hole()) !== before) round.undo();
    render();
    return;
  }
  rememberAnotherBall('replaying', shotId, ball.id, before, firstTrack);
  if(embedded)return ball;
}
// 42.0.1 (review 01): a topped shot. "Play my ball from here" records an ordinary next shot from where the golfer stands, with
// no penalty, even inside the tee's 20 m hold. No club is filed: the strip offers "Add the club".
function playBallFromHere(shotId) {
  const h = round.hole(), shot = h.shots.find(s => s.id === shotId);
  if (!shot || book.isEditing || h.shots.at(-1)?.id !== shotId) return;
  const sig = signal(true);
  // "Here" is a live fix, or a ball the golfer has placed somewhere new (not the spot shot N was played from).
  const here = validPos(sig.point) && (['good', 'fair'].includes(sig.kind) || (sig.kind === 'placed' && !isSame(sig.point, shot.pos)));
  if (!here) {
    toast('Your position is not known here. Place your ball on the map, then tap Track.');
    beginPlace();
    return;
  }
  const before = JSON.stringify(h), count = h.shots.length, firstTrack = freshTrackOf(shotId);
  recordShot({...sig.point}, sig, null, {allowNearby:true});
  const ball = round.hole().shots.length > count ? round.hole().shots.at(-1) : null;
  if (ball) rememberAnotherBall('play-here', shotId, ball.id, before, firstTrack);
}
// Provisional: a second ball from the same spot, stored beside the hole and not counted (round.trackProvisional, package B).
function trackProvisionalBall(shotId, embedded = false) {
  const shot = round.hole().shots.find(s => s.id === shotId);
  if (!shot) return;
  const before = JSON.stringify(round.hole()), firstTrack = freshTrackOf(shotId);
  const ball = round.trackProvisional({pos:shot.pos, lie:shot.lie, club:null, aim:shot.aim || null, aimSource:shot.aimSource || null, time:Date.now(), fix:shot.fix, weather:wind()});
  render();
  if (!ball) { toast('The provisional could not be added here.'); return; }
  rememberAnotherBall('provisional', shotId, ball.id, before, firstTrack);
  $('shotLandingStatus').textContent = 'Provisional ball tracked. It is not counted.';
  if (embedded) return ball;
  strip.show({kind:'provisional', title:'Provisional tracked', sub:'Not counted · shot ' + shotStrokeNumber(round.hole().shots, round.hole().shots.length - 1) + ' may be found',
    buttons:[{label:'Undo', fn:() => takeBackProvisional(ball.id, 'provisional')}]});
}
// 42.0.7 (item 3): the strip of a provisional still in the air, again (the receipt's tap, after an edit or a reload). Its Undo takes
// back the last provisional stroke only (round.takeBackBall, read from stored data), never a copy of the hole: a club edit made
// since on the first ball stays.
function showPendingProvisional(shotId) {
  const h = round.hole(), p = h.provisional;
  if (!p || p.status !== 'pending' || p.after !== shotId || h.shots.at(-1)?.id !== shotId || book.isEditing || route !== 'play') return false;
  const count = 1 + (p.extraShots?.length || 0), last = p.extraShots?.at(-1) || p.shot;
  const kind = p.extraShots?.length ? 'provisional-continue' : 'provisional';
  const at = h.shots.findIndex(s => s.id === p.after), first = shotStrokeNumber(h.shots, at);
  strip.show({kind:'provisional', title:count === 1 ? 'Provisional tracked' : 'Provisional · ' + count + ' strokes tracked',
    sub:'Not counted · shot ' + first + ' may be found', buttons:[{label:'Undo', fn:() => takeBackProvisional(last.id, kind)}]});
  return true;
}
function takeBackProvisional(id, kind) {
  if (undoAnotherBall(id)) return;
  if (book.isEditing || !round.takeBackBall?.(id, kind)) { render(); return; }
  anotherBalls.delete(id);
  provisionalAsked = '';
  render(); sheets.refresh();
  toast(kind === 'provisional' ? 'Provisional taken back' : 'Provisional stroke taken back');
}
// Rule 18.3c: continue playing a pending provisional ball from level with or farther from the hole than the original.
function continueProvisionalBall(p, sig, club = null, {direct = false} = {}) {
  const h = round.hole(), prov = h.provisional;
  if (!prov || prov.status !== 'pending' || !validPos(p)) return;
  const lastProv = prov.extraShots?.at(-1) || prov.shot;
  if (lastProv && distanceYards(n(), lastProv.pos, p) <= 3) {
    toast('Already marked here. Walk to your provisional ball, then tap Track.');
    return;
  }
  const live = sig.kind === 'good' || sig.kind === 'fair';
  const fix = !isCourse() ? {src:'practice'} : live ? {src:'gps', accuracyM:sig.accuracy} : {src:'placed'};
  const lie = onTee(p) ? 'tee' : nearestLie(p);
  const activeTarget = plannedTarget(sig);
  const activeAdvice = !activeTarget && casual() ? caddieAdvice(sig) : null;
  const intendedAim = validPos(activeTarget)
    ? {...activeTarget}
    : validPos(activeAdvice?.aim)
      ? {...activeAdvice.aim}
      : validPos(pinAt()) ? {...pinAt()} : validPos(data()?.green) ? {...data().green} : null;
  // 42.0.9 (item 3): where that aim came from, stored beside it: his own target, the Caddie's aim he played to, or nothing chosen.
  const aimSource = validPos(activeTarget) ? 'chosen' : validPos(activeAdvice?.aim) ? 'accepted' : 'default';
  const before = JSON.stringify(h);
  const ball = round.continueProvisional({
    pos:p, lie, club:direct ? trackableClub(club) : null,
    aim:intendedAim, aimSource, time:Date.now(), fix, weather:wind()
  });
  if (!ball) { toast('The provisional stroke could not be added here.'); return; }
  if (isCourse()) buzzIfOn();
  planOpen = null; closeSheet();
  clearTarget();
  releasePlaced();
  provisionalAsked = provisionalKey();
  rememberAnotherBall('provisional-continue', prov.after, ball.id, before, null);
  render();
  const nextProv = round.provisional?.();
  const provCount = 1 + (nextProv?.extraShots?.length || 0);
  const origIdx = round.hole().shots.findIndex(s => s.id === prov.after);
  const origStroke = origIdx >= 0 ? shotStrokeNumber(round.hole().shots, origIdx) : strokeCount(round.hole().shots);
  $('shotLandingStatus').textContent = 'Provisional stroke ' + provCount + ' tracked. It is not counted yet.';
  strip.show({
    kind:'provisional',
    title:'Provisional · ' + provCount + ' strokes tracked',
    sub:'Not counted · still looking for shot ' + origStroke,
    buttons:[{label:'Undo', fn:() => takeBackProvisional(ball.id, 'provisional-continue')}],
    rows:[{type:'choices', aria:'Found your first ball?', items:[
      {label:'First ball', fn:() => resolveProvisionalAs('found')},
      {label:"It's lost", fn:() => resolveProvisionalAs('lost')}
    ]}]
  });
}
// D4 / Rule 18.3c: when the receipt turns gold with a provisional pending, the strip asks without blocking,
// and lets the golfer continue playing the provisional while still searching for the original ball.
function provisionalKey() {
  const p = round.provisional?.();
  return p ? book.current.id + ':' + n() + ':' + p.shot.id + ':' + (p.extraShots?.length || 0) : '';
}
function maybeAskProvisional(st) {
  if (!isCourse() || book.isEditing || previewSession || !['track', 'putts'].includes(st.kind) || sheetOpen()) return;
  const p = round.provisional?.();
  if (!p || p.status !== 'pending' || provisionalAsked === provisionalKey()) return;
  provisionalAsked = provisionalKey();
  strip.showProvisionalQuestion({stage:'found', canContinue: st.kind === 'track', on:answer => {
    if (answer === 'continue') {
      const sig = signal(true);
      const pt = sig.point && SOLID.includes(sig.kind) ? sig.point : null;
      if (!pt) { toast('Walk to your provisional ball (or place it on the map), then tap Track.'); beginPlace(); return; }
      continueProvisionalBall(pt, sig, null);
      return;
    }
    resolveProvisionalAs(answer);
  }});
}
function resolveProvisionalAs(answer) {
  if (!['found', 'lost'].includes(answer) || !round.resolveProvisional(answer)) { render(); return; }
  render();
  showProvisionalOutcome(answer);
}
function showProvisionalOutcome(answer) {
  const shots = round.hole().shots, next = strokeCount(shots) + 1;
  const change = round.canChangeProvisional?.();
  const revision = round.changes;
  strip.showOutcome({kind:answer, text:answer === 'found' ? 'Playing your first ball' : 'First ball lost · +1', sub:'Shot ' + next + ' next',
    action:change ? 'change' : 'undo', on:() => {
      if (change && round.canChangeProvisional?.() === change && round.resolveProvisional(change)) { render(); showProvisionalOutcome(change); }
      // 42.0.1: where the answer cannot change, the strip's Undo takes the answer back (one step), as it says.
      else if (!change && revision === round.changes) undoHole();
      else render();
    }});
}
// After Track: the club it filed, its two neighbours either side, More and Undo. A wrong club is one tap. After five seconds it shrinks to one line.
function shotCard(shotId, open = true, compact = false) {
  const h = round.hole(), i = h.shots.findIndex(s => s.id === shotId), shot = h.shots[i];
  if (!shot) return;
  if (usesTrackingHandoff()) {
    hideBar();
    $('shotLandingStatus').textContent = book.hasUnsavedChanges ? 'Changes could not be saved to this device.' :
      'Shot ' + (i + 1) + ' saved' + (shot.club ? ' · ' + shot.club : '') + '.';
    return;
  }
  const prev = i > 0 ? round.recap().shots.find(s => s.id === h.shots[i - 1].id) : null;
  const landing = firstPracticeLanding();
  const awaitingLanding = landing?.shot.id === shotId;
  let nextStep = isCourse() ? (placedUsed.has(n()) ? 'At your ball, tap Place next ball' : 'At your ball, tap Track for the next shot') : practiceTracking() ? 'Choose where this shot landed' : 'Move the practice ball, then tap Track';
  if (awaitingLanding) {
    nextStep = firstCamera === 'model-ground' ? 'Choose a landing on the map' : 'Drag ball ' + (i + 1) + ' to its landing';
    nextStep += landing.kind === 'carry' ? ', or use estimated carry.' : '.';
  }
  const went = awaitingLanding || prev?.yards == null ? nextStep : (prev.club || 'Last shot') + ' went ' + fmt(prev.yards);
  // Its neighbours in carry order: one club longer, one shorter.
  const byCarry = bag.carries().map(c => c.name), names = byCarry.includes(shot.club) ? byCarry : trackingNames(), at = names.indexOf(shot.club);
  const near = at < 0 ? [] : [names[at], names[at - 1], names[at + 1]].filter(Boolean);
  const bar = $('undoBar');
  if (bar.parentElement !== document.body) { document.body.append(bar); bar.classList.remove('in-sheet'); }
  const unconfirmed = shot.clubSource === 'suggested';
  const clubTag = shot.club ? ' · ' + esc(shot.club) + (unconfirmed ? ' (unconfirmed)' : '') : '';
  const head = '<b>Shot ' + (i + 1) + clubTag + '</b><small>' + esc(went) + '</small>';
  const editButton = '<button type="button" class="bar-btn2" data-sc="edit">Edit</button>';
  const deleteButton = '<button type="button" class="bar-btn2 sc-delete" data-sc="delete" aria-label="Delete shot ' + (i + 1) + '">Delete</button>';
  const receiptTitle = '<p class="sc-head">' + head + '</p>';
  const receiptHead = '<div class="sc-receipt-head">' + receiptTitle + editButton + deleteButton + '</div>';
  const folded = '<div class="bar-line shot-line"><button type="button" class="sc-summary" data-sc="open"><b>Shot ' + (i+1) + clubTag + '</b><small>' + (!shot.end && shot.club ? nextStep : shot.club ? 'Change club' : 'Add club') + '</small></button>' + editButton + deleteButton + '</div>';
  if (compact) {
    const quickClub = quickTrack();
    bar.innerHTML = '<div class="bar-line shot-line"><div><b>Shot ' + (i + 1) + (book.hasUnsavedChanges ? ' · not saved' : ' saved') + clubTag + '</b><small>' + esc(went) +
      '</small></div><button type="button" class="bar-btn2" data-sc="' + (quickClub ? 'quick-club' : 'edit') + '" aria-label="' +
      (quickClub ? 'Change club for shot ' : 'Edit shot ') + (i+1) + '">' + (quickClub ? 'Club' : 'Edit') + '</button>' +
      '<button type="button" class="bar-btn2" data-sc="undo" aria-label="Undo shot ' + (i+1) + '">Undo</button></div>';
  } else bar.innerHTML = open
    ? '<div class="shot-card">' + receiptHead + '<div class="sc-chips">' + near.map(c => '<button type="button" class="sc-chip" data-sc="club:' + esc(c) + '" aria-pressed="' + (c === shot.club && !unconfirmed) + '">' + (c === shot.club ? (unconfirmed ? 'Confirm ' : icon('check')) : '') + esc(c) + '</button>').join('') +
      '<button type="button" class="sc-chip" data-sc="more">More</button>' + '</div></div>'
    : folded;
  bar.onclick = e => {
    const b = e.target.closest('[data-sc]'); if (!b) return;
    const a = b.dataset.sc;
    if (a === 'open' && !shot.club) { hideBar(); clubSheet(shotId); }
    else if (a === 'open') shotCard(shotId, true);
    else if (a === 'quick-club' && quickTrack()) editRecordedShot(shotId, true);
    else if (a === 'edit') editRecordedShot(shotId);
    else if (a === 'delete') confirmRecordedShot(shotId);
    else if (a === 'more') { hideBar(); clubSheet(shotId); }
    else if (a === 'undo') { hideBar(); undoShot(shotId); }
    else if (a.startsWith('club:')) { changeShotClub(shotId, a.slice(5)); render(); if (!showAimAside(shotId)) shotCard(shotId, false); }
  };
  bar.dataset.strip = 'shot-card';
  bar.hidden = false; barStamp = round.changes; barHole = n();
  placeBar();
  // Release 2: no timer. The card stays until the golfer's next action (plan item 2).
}
async function reviewWaterBall(sig) {
  const shot = round.hole().shots.at(-1);
  if (!shot || shot.waterRelief || !mappedWaterBall(sig)) return;
  const context = shotContext(), revision = round.changes;
  const choice = await ask('Last shot in the water?', 'This position is inside the mapped pond. Move the ball if the map or GPS has it wrong.', [
    {label:'Move ball', value:'move', primary:true},
    {label:'Record penalty (+1)', value:'penalty'},
    {label:'Cancel', value:'cancel'}
  ]);
  if (context !== shotContext() || revision !== round.changes || !['move','penalty'].includes(choice)) return;
  if (choice === 'move') {
    beginPlace();
    return;
  }
  // Recording relief charges the previous stroke once. Its known finish is
  // kept; an unknown finish stays unmeasured when the golfer tracks the drop.
  round.edit(shot.id, {penalty:shot.penalty + 1, waterRelief:true});
  beginPlace();
}
function water(shotId, embedded = false) {
  const h = round.hole(), i = h.shots.findIndex(s => s.id === shotId), prev = h.shots[i - 1];
  if (i < 1 || !prev) return;
  const trackedHere = lastTrack?.roundId === book.current.id && lastTrack.hole === n() ? lastTrack : null;
  round.batch(() => {
    round.edit(shotId, {drop:true}, trackedHere);
    round.edit(prev.id, {penalty:(prev.penalty || 0) + 1, waterRelief:true});
  });
  closeSheet(); render();
  if (embedded) return true;
  showBar({title: 'Penalty added: +1', sub: (prev.club || 'The last shot') + ' is out of your club distances', buttons: [{label: 'Undo', fn: undoHole}]});
}
function editRecordedShot(shotId, quickClub = false) {
  // The ground-level camera hides the shot panel.
  if (firstCamera.startsWith('model-')) firstCamera = returnCamera;
  openFirstShotPanel(shotId, {quickClub});
}
function confirmRecordedShot(shotId) {
  hideBar();
  $('trackBtn').focus({preventScroll:true});
  sheets.confirmDelete(shotId, 'map');
}
function removeRecordedShot(id) {
  const fresh = lastTrack?.shotId === id && lastTrack.roundId === book.current.id && lastTrack.hole === n();
  const removed = round.remove(id, fresh ? lastTrack : undefined);
  if (removed) syncManualBallAfterRemoval(n());
  return removed;
}
function clubSheet(shotId, fresh = false, afterConfirm = null) {
  const h = round.hole(), i = h.shots.findIndex(s => s.id === shotId), shot = h.shots[i];
  if (!shot) return;
  const names = trackingNames(), left = distanceYards(n(), shot.pos, goal());
  const title = i === 0 && shot.lie === 'tee' ? 'Club for your tee shot' : 'Club for shot ' + (i + 1);
  const suggestion = !counting() && shot.clubSource === 'suggested' && names.includes(shot.club) ? shot.club : null;
  openSheet({name: 'club', label: title,
    html: '<div class="sheet-head"><div><h2 class="sheet-title">' + title + '</h2><p class="muted small">Shot ' + (i + 1) + ' · ' + num(left) + ' to the ' + goalWord() + (shot.approx ? ' · saved as approximate' : '') + '</p>' +
      '<button type="button" class="link" data-act="edit">Edit shot</button> ' +
      '<button type="button" class="link club-delete" data-act="delete">Delete shot</button>' + '</div><button type="button" class="sheet-x" data-act="later" aria-label="Close: club later">' + icon('close') + '</button></div>' +
      (suggestion ? '<button type="button" class="btn btn-main" data-act="club:' + esc(suggestion) + '">Confirm ' + esc(suggestion) + '</button>' : '') +
      '<div class="club-grid">' + names.filter(c => c !== suggestion).map(c => '<button type="button" class="club-chip" data-act="club:' + esc(c) + '" aria-pressed="' + (shot.club === c && shot.clubSource === 'confirmed') + '">' + esc(c) + carryNote(c) + '</button>').join('') + '</div>' + carryKey() +
      '<div class="sheet-foot">' + (i > 0 && !shot.drop ? '<button type="button" class="link" data-act="water">Last shot in the water?</button>' : '<span></span>') + '<button type="button" class="btn btn-line" data-act="later">Club later</button></div>',
    onClick: (act, _b, s) => {
      if (act === 'later') {
        s.close();
        shotCard(shotId, false);
      }
      else if (act === 'edit') { s.close(); editRecordedShot(shotId); }
      else if (act === 'delete') { s.close(); confirmRecordedShot(shotId); }
      else if (act === 'water') water(shotId);
      else if (act.startsWith('club:')) {
        changeShotClub(shotId, act.slice(5));
        s.close(); render();
        if (afterConfirm) afterConfirm();
        else if (!showAimAside(shotId)) shotCard(shotId, false);
      }
    }});
  syncSheet();
}

// ---- Putts: GPS cannot measure a putt. The first putt can be given in paces; one tap on the number of putts saves the hole. ----
// Only an explicitly marked ball or recorded finish can seed the first putt.
// A fresh GPS fix is available as a separate choice while standing at the ball.
function greenBallLocation() {
  if (book.isEditing || holeDone(round.hole()) || !isCourse()) return null;
  const fix = gps.read();
  return fix.status === 'ready' && fix.accuracy <= GOOD_M && onGreen(n(), fix.point) ? fix.point : null;
}
function trackedGreenStrokes(hole) {
  return round.state.tracking && hole.shots.length ? hole.shots.reduce((sum,s) => sum + 1 + s.penalty, 0) : null;
}
function needsGreenScoreCheck(hole, number) {
  const last = hole.shots.at(-1);
  if (!last || !round.state.tracking) return false;
  const finish = last.end;
  // A known miss or one unconfirmed tee shot on a longer hole warrants checking
  // the total. A genuinely drivable par four can still use the tracked score.
  return validPos(finish) ? !onGreen(number, finish) :
    hole.shots.length === 1 && cardHole(number).par >= 4;
}
// The weather timeline can attach an observation to an existing shot (including
// provisional balls) while a draft is open. Leave that observation on the shot.
// Compare all other fields, including position, penalties and the shot ID.
function greenRecord(h, omitPin = false) {
  return JSON.stringify(h, function(key, value) {
    if (omitPin && key === 'greenPin' && this === h) return;
    if ((key === 'wx' || key === 'weather') && this.pos && this.id) return;
    return value;
  });
}
function sameGreenRecord(original, current) {
  if (!original || !current) return false;
  if (original === JSON.stringify(current)) return true;
  return greenRecord(JSON.parse(original)) === greenRecord(current);
}
function greenDraftCurrent(hole, roundId, original) {
  return !book.hasExternalChanges && book.current?.id === roundId && n() === hole &&
    sameGreenRecord(original, round.hole(hole));
}
function greenAnswersUnchanged(before, latest) {
  return ['gross','pickedUp','putts','puttDistancesFt','firstPuttFt','paces'].every(
    key => JSON.stringify(before[key]) === JSON.stringify(latest[key]));
}
// Only an explicit review releases the frozen sheet. Load the latest record
// first, then carry forward the golfer's putt answers if those fields are still
// uncontested. Never replay a score, pick-up, old landing, or pin automatically.
function greenReview(hole, roundId, original, opener, {editor = false, startedLocalReview = false, after, returnToStory = false} = {}) {
  const wasEditing = book.isEditing;
  return {reviewChanges(draft) {
    closeSheet('replaced');
    if (startedLocalReview) round.endHoleReview();
    if (route !== 'play') return;
    if (book.current?.id !== roundId || book.isEditing !== wasEditing ||
        (!wasEditing && book.active?.id !== roundId) || (!startedLocalReview && n() !== hole)) {
      go('home', {replace:true});
      toast('This round moved on. Check the latest card.');
      return;
    }
    if (book.hasExternalChanges || book.corruptData) {
      refreshRoundSaveStatus();
      toast('Keep this tab open. Check the round save warning.');
      return;
    }
    const latest = round.hole(hole), before = JSON.parse(original);
    if (holeDone(latest)) {
      openCard(hole, opener, null, {view:'page'});
      toast('Check the saved score for Hole ' + hole + '.');
      return;
    }
    const safe = greenAnswersUnchanged(before, latest);
    const answers = safe ? {
      putts:draft.putts, firstPuttFt:draft.firstPuttFt, puttDistancesFt:draft.puttDistancesFt?.slice() ?? null,
      ...(!round.state.tracking && draft.grossExplicit ? {gross:draft.gross} : {})
    } : {};
    const landing = latest.puttStart || latest.shots.at(-1)?.end;
    render();
    if (!editor && round.state.tracking && validPos(landing) && onGreen(hole, landing)) {
      showPuttingGreen(opener, landing, {resumeDraft:answers});
    } else openFirstGreen(opener, {hole, roundId, ...answers, after}, returnToStory);
    toast(safe && Number.isInteger(draft.putts) ? 'Putts kept. Check the new total.' : 'Check the latest hole before saving.');
  }};
}
function directMissedShotFromGreen(hole, h) {
  if (!canInsertFromShotPanel() || !h || holeDone(h)) return null;
  // The missing stroke can be a chip after any number of swings.
  const last = h.shots.at(-1);
  return {afterId:last?.id ?? null, sub:last ? 'Place the missed shot before putting' : 'Place the missing tee shot'};
}
// 45.12.88: where a shot is most likely missing on a hole, and what it probably was. A shot known to have stopped short of the
// next one is certain; otherwise it is the stretch that goes furthest past what its club usually does. In competition no club is
// named (Rule 4.3a). ball: the ball on the green while the hole is still being played.
// Never infer the reach of a club from sample data.
function usualTotal(name) {
  const own = clubTotal(name);
  if (Number.isFinite(own)) return own;
  const c = courseProfile().carries.find(c => c.carryYd > 0 && c.name === name);
  return c ? c.totalSoftYd > 0 ? c.totalSoftYd : c.carryYd : null;
}
function missedShotGuess(hole, h, ball = null) {
  if (!isCourse() || !round.state.tracking || !h?.shots?.length) return null;
  const comp = counting(), names = trackingNames();
  const flag = h.greenPin || HOLES[hole].green, list = [];
  h.shots.forEach((s, i) => {
    const next = h.shots[i + 1], to = next ? next.pos : ball || h.puttStart || flag;
    if (!validPos(s.pos) || !validPos(to) || s.penalty || next?.drop) return;
    const span = distanceYards(hole, s.pos, to), usual = s.club && s.clubSource !== 'suggested' ? usualTotal(s.club) : null;
    if (!(span > 12)) return;
    const known = validPos(s.end) && distanceYards(hole, s.end, to) > 12 ? s.end : null;
    const point = known || estimateForgottenStart({hole, before:{pos:s.pos}, after:{pos:to}, totalYd:usual});
    if (validPos(point)) list.push({shot:s, to, point, known:!!known, usual:Number.isFinite(usual), over:known ? Infinity : span - (Number.isFinite(usual) ? usual : span * .55), left:distanceYards(hole, point, to)});
  });
  if (!list.length) return null;
  const pick = list.reduce((m, g) => g.over > m.over ? g : m), number = h.shots.indexOf(pick.shot) + 1;
  // Confirming that a stroke was missed does not identify the club.
  const club = null;
  return {...pick, afterId:pick.shot.id, number, club, clubs:comp ? [] : names.map(name => ({name, label:clubWords(name)}))};
}
// The words both putting screens ask with.
function missedShotAsk(guess, atBall) {
  return guess && {club:guess.club, clubs:guess.clubs, why:guess.known ? 'Shot ' + guess.number + ' finished ' + fmt(guess.left) + (atBall ? ' short of here.' : ' from the flag.')
    : !counting() && guess.usual ? 'Your ' + clubWords(guess.shot.club).replace(/^Driver$/, 'driver') + ' usually leaves about ' + fmt(guess.left) + '.' : 'There may be one before the green.'};
}
// Puts the guessed shot on the hole now open for editing. Its spot is an estimate, so it and the shot before it stay out of club distances.
function addGuessedShot(guess, club) {
  const added = round.mark({pos:guess.point, afterId:guess.afterId, club:trackableClub(club), approx:true, fix:{src:'placed'}, allowDuplicate:true, time:Date.now()});
  if (!added) return null;
  round.edit(guess.afterId, {reviewDistance:true, ...(guess.known ? {} : {end:guess.point})});
  return added;
}
// The last club could not have reached the green from there, whatever the count says.
function lastShotTooLong(hole, h, ball) {
  const last = h.shots.at(-1);
  // 45.13.01: a finish he marked himself on the green counts as well; one tap on the map made a drive and two putts a birdie. Not
  // on a par 3, where one shot to the green is the usual thing and his distances may only be typical ones.
  if (!isCourse() || !last || last.penalty || validPos(last.end) && cardHole(hole).par < 4 || !validPos(last.pos) || !validPos(ball)) return false;
  const totals = bag.names().map(usualTotal).filter(Number.isFinite), usual = last.club && last.clubSource !== 'suggested' ? usualTotal(last.club) : null;
  const limit = Number.isFinite(usual) ? usual : totals.length >= 2 ? Math.max(...totals) : null;
  return limit !== null && distanceYards(hole, last.pos, ball) > limit * 1.2 + 10;
}
// 45.12.93: an earlier shot went further than any club he has, so one is missing in between. Measured from shot to shot, against
// the longest club only: the club on a shot may be the one suggested, not the one he hit. Typical distances get more room.
function earlierShotTooLong(hole, h) {
  if (!isCourse() || !round.state.tracking || h.shots.length < 2) return false;
  const totals = bag.names().map(usualTotal).filter(Number.isFinite);
  if (totals.length < 2) return false;
  const own = courseProfile().carries.some(c => c.carryYd > 0 && c.source !== 'sample');
  const limit = Math.max(Math.max(...totals) * 1.2 + 10, own ? 0 : 320);
  return h.shots.some((s, i) => {
    const next = h.shots[i + 1];
    return next && !s.penalty && !next.drop && validPos(s.pos) && validPos(next.pos) && distanceYards(hole, s.pos, next.pos) > limit;
  });
}
function returnToPuttingGreen(back) {
  if (!back || shotReview || route !== 'play' || back.hole !== n() || back.roundId !== book.current?.id) return false;
  const h = round.hole();
  if (holeDone(h)) return false;
  const before = JSON.parse(back.original), safe = greenAnswersUnchanged(before, h);
  const d = safe ? back.draft || {} : {};
  // An inserted chip may not yet have a landing. Keep the golfer's original
  // green mark in that case, but honour a corrected landing from Edit shots.
  const previous = before.puttStart || before.shots.at(-1)?.end;
  const latest = h.puttStart || h.shots.at(-1)?.end;
  const useLatest = !safe || (validPos(latest) && !isSame(previous, latest));
  const rawBall = useLatest ? latest : back.ball || d.ball || latest;
  const ball = validPos(rawBall) && onGreen(n(), rawBall) ? rawBall : null;
  const preserved = {
    ball,
    pin: JSON.stringify(before.greenPin) === JSON.stringify(h.greenPin) ? d.pin ?? savedPin() : savedPin(),
    putts: Number.isInteger(d.putts) ? d.putts : null,
    firstPuttFt: d.firstPuttFt ?? null,
    puttDistancesFt: Array.isArray(d.puttDistancesFt) ? d.puttDistancesFt.slice() : null,
    paces: d.paces ?? null,
    startedPuttingHere: !!d.startedPuttingHere
  };
  hideBar();
  render();
  if (back.editor || !ball) openFirstGreen(back.opener, {...(safe ? preserved : {}), hole:n(), roundId:back.roundId, original:JSON.stringify(h)});
  else showPuttingGreen(back.opener, ball, {resumeDraft:safe ? preserved : null});
  if (!safe) toast('Check the latest putts before saving.');
  return true;
}
function showPuttingGreen(opener, ball, {initialPutts = null, resumeDraft = null} = {}) {
  if (sheetOpen() === 'putting-green') { closeSheet('dismiss'); return; }
  if (!ball || route !== 'play') return;
  hideBar();
  const hole = n(), roundId = book.current.id, h = round.hole(), original = JSON.stringify(h);
  const last = h.shots.at(-1), strokes = trackedGreenStrokes(h) ?? 0;
  const fromCard = sheetOpen() === 'card' && cardDraft?.hole === hole ? cardDraft : null;
  if (fromCard) cardBeforePin = {roundId, draft:fromCard, record:cardRecord(hole)};
  firstShotPanel = null;
  let scored = false;
  // Release 45.12.47: show the score and destination ("Save 4 · Hole 2" / "Save 4 · Finish round") in both Casual and Competition.
  const next = nextInOrder(hole), live = isCourse() && !book.isEditing && !phonePreview;
  const missed = live ? directMissedShotFromGreen(hole, h) : null;
  const hcp = handicapFor(book.current), received = Number.isInteger(hcp) ? shotsReceived(hcp, cardHole(hole).index) : null;
  const short = needsGreenScoreCheck(h, hole) || lastShotTooLong(hole, h, ball) || earlierShotTooLong(hole, h), guess = live && short ? missedShotGuess(hole, h, ball) : null;
  openPuttingGreen({
    forgot:missedShotAsk(guess, true),
    onExpand:expanded => $('first43')?.toggleAttribute('data-putting-expanded', expanded),
    focusPutting:isPilotHole(hole) && casual() && mapFocusSelected(),
    swings:enhancedHole43(hole) && document.body.hasAttribute('data-first43') ? h.shots.length : null,
    holeNumber:hole, scoringPar:cardHole().par, ball, pin:savedPin(), strokes, putts:initialPutts ?? (fromCard ? fromCard.putts : h.putts),
    firstPuttFt:h.firstPuttFt ?? null, puttDistancesFt:h.puttDistancesFt ?? null, resumeDraft,
    unit, opener, onTrail:leaves => window.roscommonFirst?.showPutting?.(ball, leaves), pinForThird:which => thirdPoint(hole, which), requireScoreCheck:short,
    ...(live ? {
      saveLabel: 'Save SCORE on Hole ' + hole, nextLabel: next ? 'Next · Hole ' + next : 'Next · Review round',
      received,
      onNotOnGreen() {
        puttsLatch.add(puttsLatchKey());
        if (enhancedHole43(hole) && n()===hole && book.current.id===roundId && document.body.hasAttribute('data-first43') &&
          window.roscommonFirst?.active() && last?.end && onGreen(hole,last.end) && greenDraftCurrent(hole, roundId, original))
          window.roscommonFirst.correctGreen?.(last.id);
        render();
      },
      onPickedUp({putts = null} = {}) {
        if (!greenDraftCurrent(hole, roundId, original)) return greenReview(hole, roundId, original, opener);
        if (!round.pickUp({putts})) return 'Could not save this hole. Please try again.';
        scored = true;
        return true;
      },
      onAddPenalty(draft) { addPenaltyFromGreen({hole, roundId, original, draft, ball, opener}); },
      onFixShot(draft) {
        if (n()!==hole || book.current.id!==roundId) return;
        openFirstShotPanel(null, {greenReturn:{hole, roundId, original, draft, ball, opener}});
      },
      ...(missed ? {
        missedShotSub: missed.sub,
        onAddMissedShot(draft) {
          if (n()!==hole || book.current.id!==roundId) return;
          chooseShotPlacement({type:'insert', origin:'fairway', afterId:missed.afterId, roundId, hole,
            originalHole:original,
            greenReturn:{hole, roundId, original, draft, ball, opener},
            fromGreen:true});
        }
      } : {})
    } : {}),
    onSave(draft) {
      if (!greenDraftCurrent(hole, roundId, original)) return greenReview(hole, roundId, original, opener);
      const scoring = Number.isInteger(draft.gross);
      const update = {shotId:last?.id ?? null};
      if (draft.ballChanged || scoring) {
        update.landing = draft.ball;
        // A known miss with a separately placed ball need not be the approach.
        update.linkBallToLastShot = !!last && round.state.tracking && last.separateFrom !== 'first-putt' &&
          (!last.end || (onGreen(hole, last.end) && (draft.ballChanged || isSame(last.end, draft.ball))));
        if (scoring) { update.putts = draft.putts; update.gross = draft.gross; }
      }
      if (draft.pinChanged || (scoring && !Object.hasOwn(h, 'greenPin'))) update.pin = draft.pin;
      // 42.0.8 (item 3; D's A3): the measured first putt goes in the same save as the putts (a length alone is saved too).
      if (draft.firstPuttChanged) update.firstPuttFt = draft.firstPuttFt;
      if (draft.puttDistancesChanged) update.puttDistancesFt = draft.puttDistancesFt;
      const previousPin = dailyPin(hole), before = round.changes;
      if (scoring && draft.forgot && guess) {
        const start = JSON.stringify(round.hole());
        let done = false;
        round.batch(() => {
          const added = addGuessedShot(guess, draft.forgot.club);
          if (added) done = round.saveTrackedGreen({...update, shotId:round.hole().shots.at(-1).id, linkBallToLastShot:true});
        });
        if (!done) { round.restoreHole(start); return 'That shot could not be added. Use Edit shots, or enter the score.'; }
      } else if (!round.saveTrackedGreen(update)) return 'Check the ball position and score before saving.';
      if (draft.pinChanged && usesTodaysPin()) {
        writeDailyPin(hole, draft.pin);
        if (round.changes !== before) greenPinUndo = {hole, id:roundId, stamp:round.changes, previous:previousPin, day:dayKey()};
      }
      if (draft.ballChanged && !scoring) {
        if (isCourse()) manual[hole] = true;
        setPos(draft.ball, false, true);
      }
      scored = scoring;
      return true;
    },
    onClose(reason) {
      if (reason !== 'saved' || n() !== hole || book.current.id !== roundId) return;
      if (scored) { releasePlaced(); render(); holeSaved(hole, true); }
      else render();
    }
  });
  window.roscommonFirst?.showPutting?.(ball, (resumeDraft?.puttDistancesFt || h.puttDistancesFt || []).slice(1).filter(Number.isFinite));
  syncSheet();
  render();
}
// D7: the putts sheet rises by itself once per hole per shot count. "Not on the green yet" holds it back until the next shot.
function puttsLatchKey() { return book.current.id + ':' + n() + ':' + round.hole().shots.length; }
function maybeOpenPutts(st) {
  if (st.kind !== 'putts' || !st.puttingGreen || route !== 'play' || !isCourse() || book.isEditing || previewSession || phonePreview) return;
  if (sheetOpen() || pending || firstShotPanel || document.querySelector('dialog[open]') || askNextTee()) return;
  const key = puttsLatchKey();
  if (puttsLatch.has(key)) return;
  puttsLatch.add(key);
  const point = {...st.point};
  queueMicrotask(() => {
    if (route !== 'play' || sheetOpen() || puttsLatchKey() !== key) return;
    const now = trackState(signal());
    if (now.kind === 'putts' && now.puttingGreen) showPuttingGreen($('trackBtn'), now.point || point);
  });
}
// D20: "Add a penalty" goes on the last shot; with more than one shot the golfer says which (the shots list).
function addPenaltyFromGreen(back) {
  const {hole, roundId} = back;
  if (n() !== hole || book.current.id !== roundId) return;
  const shots = round.hole().shots;
  // Return to the draft's original ball even if GPS changed during the penalty.
  const reopen = () => returnToPuttingGreen(back);
  if (!shots.length) { reopen(); return; }
  const penalise = id => {
    if (!greenDraftCurrent(hole, roundId, back.original)) {
      reopen();
      toast('Shots changed. Check them before adding a penalty.');
      return;
    }
    const shot = round.hole().shots.find(s => s.id === id);
    if (!shot) return;
    round.edit(id, {penalty:(Number(shot.penalty) || 0) + 1});
    render();
    reopen();
  };
  if (shots.length === 1) { penalise(shots[0].id); return; }
  const recap = round.recap().shots;
  openSheet({name:'penalty-which', label:'Which shot?', scrim:true,
    html:'<div class="sheet-head"><div><h2 class="sheet-title">Which shot?</h2><p class="muted small">The penalty goes on the shot that caused it.</p></div>' +
      '<button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' +
      '<div class="stack">' + recap.map((s, i) => '<button type="button" class="btn btn-line" data-act="shot:' + esc(s.id) + '">Shot ' + shotStrokeNumber(recap, i) +
        (s.club ? ' · ' + esc(clubWords(s.club)) : '') + (Number.isFinite(s.legYards) ? ' · ' + shotDistance85(s,s.legYards) : '') + '</button>').slice(-6).join('') + '</div>',
    onClose(reason) { if (reason === 'dismiss') reopen(); },
    onClick(act, _b, sheet) {
      if (act === 'close') { sheet.close('dismiss'); return; }
      if (!act.startsWith('shot:')) return;
      sheet.close();
      penalise(act.slice(5));
    }});
}
function commitFirstGreenDraft(draft, score = {}) {
  const hole = draft.hole, h = round.hole(hole);
  if (!greenDraftCurrent(hole, draft.roundId, draft.original)) {
    toast('Hole ' + hole + ' changed. Check the latest card.');
    return false;
  }
  const update = {...score};
  // Freeze the pin used by this round, even when the golfer accepts the centre.
  if (draft.pinChanged || !Object.hasOwn(h, 'greenPin')) update.pin = draft.pin;
  if (draft.ballChanged || (score.gross != null && !holeDone(h) && score.putts > 0 && draft.ball)) {
    update.ball = draft.ball;
    const putts = Object.hasOwn(score, 'putts') ? score.putts : h.putts;
    const gross = score.gross ?? h.gross;
    const strokes = trackedGreenStrokes(h);
    // Keep an independently marked first putt, but never invent the missing
    // approach by stretching a recorded stroke across untracked play.
    if (strokes != null && (Number.isInteger(putts) && Number.isInteger(gross)
      ? gross !== strokes + putts : needsGreenScoreCheck(h, hole))) update.linkBallToLastShot = false;
  }
  if (draft.paceChanged) update.paces = draft.paces;
  // 42.0.8 (item 3; D's A2): the measured first putt (feet, or null to clear it) rides in the same save as the putts and paces,
  // so one Undo takes the green back with it. Paces and a measured length are one source: the editor sends both sides.
  if (draft.firstPuttChanged) update.firstPuttFt = draft.firstPuttFt;
  if (draft.puttDistancesChanged) update.puttDistancesFt = draft.puttDistancesFt;
  const before = round.changes, previous = dailyPin(hole);
  round.saveGreen(update);
  const after = round.hole(hole);
  if ((score.gross != null && after.gross !== score.gross) ||
      (Object.hasOwn(score, 'putts') && after.putts !== score.putts) ||
      (score.pickedUp && !after.pickedUp)) {
    toast('Check the putt count and hole score.');
    return false;
  }
  if (draft.pinChanged && usesTodaysPin() && before !== round.changes) {
    greenPinUndo = {hole, id:book.current.id, stamp:round.changes, previous, day:dayKey()};
    writeDailyPin(hole, draft.pin);
  }
  return true;
}
function openFirstGreen(opener = $('hudNums'), initial = {}, returnToStory = false) {
  if (route !== 'play' || preview() || pending) return;
  const roundId = book.current.id, after = initial.after;
  if (initial.roundId && initial.roundId !== roundId) return;
  const requestedHole = HOLE_NUMBERS.includes(Number(initial.hole)) ? Number(initial.hole) : null;
  const startedLocalReview = !!(requestedHole && requestedHole !== n());
  if (startedLocalReview && !round.beginHoleReview(requestedHole)) return;
  const hole = requestedHole ?? n();
  if (sheetOpen() === 'green-editor') {
    if (startedLocalReview) round.endHoleReview();
    closeSheet('dismiss');
    return;
  }
  // The saved-round header remains visible above Green Studio when opened from Shot Review.
  if (startedLocalReview && after && book.isEditing) syncReviewShell91();
  firstShotPanel = null;
  const h = round.hole(hole), original = JSON.stringify(h);
  if (initial.original && (initial.hole !== hole || !sameGreenRecord(initial.original, h) || roundId !== initial.roundId)) {
    initial = {};
    toast('Hole ' + hole + ' changed. Showing its latest positions.');
  }
  const completed = holeDone(h), last = h.shots.at(-1);
  const marked = recordedPuttStart(hole, h.puttStart || last?.end);
  const strokes = trackedGreenStrokes(h);
  const reviewTrackedScore = round.state.tracking && !completed && !book.isEditing
    ? {requireConfirmation:needsGreenScoreCheck(h, hole) || lastShotTooLong(hole, h, marked) || earlierShotTooLong(hole, h)} : null;
  const quickPutting = round.state.tracking && !completed && !book.isEditing;
  const practicePutting = quickPutting && !isCourse() && initial.practicePutting && !!recordedPuttStart(hole, practiceLanding());
  const livePutting = quickPutting && isCourse() && initial.startedPuttingHere;
  let justScored = false, changed = false;
  const wrap = draft => ({...draft, hole, roundId, original});
  const review = () => greenReview(hole, roundId, original, opener, {editor:true, startedLocalReview, after, returnToStory});
  // Release 45.12.47: unified score-on-save label and contextual direct missed-shot placement.
  const nextHole = nextInOrder(hole), puttingPanel = quickPutting && isCourse() && hole === n() && !startedLocalReview && !phonePreview && !practicePutting;
  const missedEditor = puttingPanel ? directMissedShotFromGreen(hole, h) : null;
  const guess = puttingPanel && reviewTrackedScore?.requireConfirmation ? missedShotGuess(hole, h, marked) : null;
  const handicap = puttingPanel ? handicapFor(book.current) : null;
  const putting = puttingPanel ? {
    nextLabel: nextHole ? 'Hole ' + nextHole : 'Review round',
    received: Number.isInteger(handicap) ? shotsReceived(handicap, cardHole(hole).index) : null,
    saveLabel: 'Save SCORE on Hole ' + hole + (nextHole ? ' · Next ' + nextHole : ' · Review round'),
    onNotOnGreen() { puttsLatch.add(puttsLatchKey()); render(); },
    onPickedUp({putts = null} = {}) {
      if (!greenDraftCurrent(hole, roundId, original)) return review();
      if (!round.pickUp({putts})) return 'Could not save this hole. Please try again.';
      justScored = true; changed = true;
      return true;
    },
    onAddPenalty(draft) { addPenaltyFromGreen({hole, roundId, original, draft, opener, editor:true}); },
    onFixShot(draft) {
      if (n() !== hole || book.current.id !== roundId) return;
      openFirstShotPanel(null, {greenReturn:{hole, roundId, original, draft, opener, editor:true}});
    },
    ...(missedEditor ? {
      missedShotSub: missedEditor.sub,
      onAddMissedShot(draft) {
        if (n() !== hole || book.current.id !== roundId) return;
        chooseShotPlacement({type:'insert', origin:'fairway', afterId:missedEditor.afterId, roundId, hole,
          originalHole:original,
          greenReturn:{hole, roundId, original, draft, opener, editor:true},
          fromGreen:true});
      }
    } : {})
  } : {};
  openGreenEditor({
    ...putting,
    forgot:missedShotAsk(guess, !!marked),
    focusPutting:isPilotHole(hole) && casual() && mapFocusSelected(),
    quickPutting, startedPuttingHere:!!livePutting, practicePutting:!!practicePutting, puttingOnly:false,
    holeNumber:hole, scoringPar:cardHole(hole).par, opener, ball:marked, pin:savedPin(hole), putts:h.putts, initialPutts:initial.putts, paces:h.paces || null, gross:h.gross,
    // 42.0.8 (item 3; D's A1): the stored measured first putt; a nested draft (Card, chip) brings back the golfer's own.
    firstPuttFt:h.firstPuttFt ?? null, initialFirstPuttFt:initial.firstPuttFt,
    puttDistancesFt:h.puttDistancesFt ?? null, initialPuttDistancesFt:initial.puttDistancesFt,
    scoreOnly:!round.state.tracking, initialGross:!initial.original || initial.grossExplicit ? initial.gross : undefined,
    initialBall:initial.ball, initialPin:initial.pin, initialPaces:initial.paces, initialMarker:initial.marker,
    pickedUp:h.pickedUp === true, strokes, reviewTrackedScore, gpsBall:isCourse() && !book.isEditing ? greenBallLocation : null,
    unit, mode:firstView().includes('satellite') ? 'satellite' : 'map',
    onChip:!counting() && !completed && !book.isEditing && round.state.tracking ? draft => {
      const previousCamera = firstCamera;
      firstCamera = 'green';
      setPending({type:'green-chip', hole, roundId, previousCamera, opener, greenDraft:wrap(draft)});
    } : null,
    onScorecard:draft => openCard(hole, opener, wrap(draft)),
    onSave(draft) {
      if (!greenDraftCurrent(hole, roundId, original)) return review();
      const score = {};
      if (draft.puttsChanged || (!completed && draft.putts != null)) score.putts = draft.putts;
      if (!round.state.tracking && draft.grossExplicit && Number.isInteger(draft.gross)) {
        score.gross = draft.gross;
      } else if (!completed && draft.putts != null) {
        if (!round.state.tracking) return 'Choose your hole score.';
        if (draft.grossExplicit && Number.isInteger(draft.gross)) {
          score.gross = draft.gross;
        } else if (strokes === null || reviewTrackedScore?.requireConfirmation) {
          return 'Confirm or correct your hole score before saving.';
        } else score.gross = strokes + draft.putts;
      }
      const stamp = round.changes;
      if (draft.forgot && guess) {
        const start = JSON.stringify(round.hole());
        let done = false;
        round.batch(() => {
          if (addGuessedShot(guess, draft.forgot.club)) done = commitFirstGreenDraft({...wrap(draft), original:JSON.stringify(round.hole(hole))}, score);
        });
        if (!done) { round.restoreHole(start); return 'That shot could not be added. Use Add missed shot, or choose a score.'; }
      } else if (!commitFirstGreenDraft(wrap(draft), score)) return 'Check the putt count and score.';
      changed = round.changes !== stamp;
      justScored = !completed && !book.isEditing && score.gross != null;
      return true;
    },
    onClose(reason) {
      settle(reason);
      // Opened from a putt in Shot Review: go back to that putt.
      if (after && ['saved', 'dismiss'].includes(reason) && route === 'play' && book.current?.id === roundId && !sheetOpen()) after();
    }
  });
  function settle(reason) {
      if (reason === 'saved') {
        if (n() !== hole || book.current.id !== roundId) {
          if (startedLocalReview) round.endHoleReview();
          return;
        }
        if (justScored) {
          if (startedLocalReview) round.endHoleReview();
          releasePlaced();
          holeSaved(hole, changed);
          if (n() === hole) render();
        } else if (returnToStory && route === 'play') {
          openFirstShotPanel(); focusShotPanel('putts');
        } else {
          if (startedLocalReview) round.endHoleReview();
          render();
          backToSavedReview(hole);
        }
        return;
      }
      if (reason !== 'replaced' && reason !== 'scorecard' && reason !== 'chip') {
        if (returnToStory && shotReview && route === 'play' && book.current.id === roundId && n() === hole) {
          openFirstShotPanel();
        } else if (startedLocalReview) {
          round.endHoleReview();
          render();
        } else backToSavedReview(hole);
      }
  }
}
function backToFirstGreen() {
  if (sheetOpen() === 'card' && cardDraft?.greenDraft) {
    closeSheet('dismiss');
    return true;
  }
  if (pending?.type !== 'green-chip') return false;
  const {greenDraft, opener, previousCamera} = pending;
  pending = null;
  firstCamera = previousCamera;
  render();
  openFirstGreen(opener, greenDraft);
  return true;
}
function openPutts(at) {
  if (at && onGreen(n(), at)) showPuttingGreen($('trackBtn'), at);
  else openFirstGreen($('trackBtn'));
}

// Release 2 item 2: "The 1st saved · 4, par" / "The 13th saved · picked up".
const scoreWords = (gross, par) => Number.isInteger(par) ? gross + ', ' + scoreName(gross, par).toLowerCase() : String(gross);
const savedText = hole => { const h = round.hole(hole); return 'The ' + ordinal(hole) + (book.hasUnsavedChanges ? ' entered · ' : ' saved · ') + (h.pickedUp ? 'picked up' : scoreWords(h.gross, cardHole(hole).par)); };
// GPS may offer a different hole, but only the golfer can select it.
const teeDetector = createTeeDetector(h => roundTeeStart(h) || teeReference(h, round.state.tee)?.point, GOOD_M);
let detectedTeeOffer = null;
function askNextTee() { return sheetOpen() === 'tee-detected'; }
function nearbyTee() {
  if (route !== 'play' || document.hidden || playerSuspended || previewSession || testCase ||
      phonePreview || gpsStoppedByGolfer || !isCourse() || book.isEditing || preview() ||
      book.active?.id !== book.current.id || book.hasUnsavedChanges || pending || shotReview ||
      firstShotPanel || planOpen || dragging || (sheetOpen() && !askNextTee()) ||
      document.querySelector('dialog[open]') || window.roscommonFirst?.canSuggestTee?.() === false)
    return teeDetector.clear();
  const key = book.current.id + ':' + n(), fix = gps.state;
  if (quickPick?.key === key || (resumeAt && fix.timestamp < resumeAt)) return teeDetector.clear();
  const hole = teeDetector.check(fix, key, n());
  // Mid-hole, another tee nearby is just the course layout. Only the next hole may be offered.
  const here = round.hole();
  if (hole && here.shots.length && !holeDone(here) && hole !== nextInOrder()) return teeDetector.clear();
  return hole && !holeDone(round.hole(hole)) ? {hole,key} : null;
}
function sameTee(a,b) { return !!a && !!b && a.key === b.key && a.hole === b.hole; }
function checkTeeDetection() {
  if (!detectedTeeOffer && (route !== 'play' || !gps.state.watching)) return;
  const target = nearbyTee();
  if (detectedTeeOffer) {
    if (!sameTee(target,detectedTeeOffer) && askNextTee()) closeSheet('signal-change');
    return;
  }
  if (!target) return;
  detectedTeeOffer = target;
  const from = n(), to = target.hole, title = 'Switch to Hole ' + to + '?';
  const note = holeDone(round.hole()) ? 'Your score on Hole ' + from + ' stays saved.' :
    (round.hole().shots.length ? 'Your shots stay on Hole ' + from + '. ' : '') +
    'You can score Hole ' + from + ' later.';
  openSheet({name:'tee-detected', label:title, scrim:true, textScale:true,
    html:'<div class="stack"><h2 class="sheet-title">' + title + '</h2>' +
      '<p class="muted">GPS puts you near the ' + ordinal(to) + ' tee. ' + note + '</p>' +
      '<button type="button" class="btn btn-line" data-act="switch">Switch to Hole ' + to + '</button>' +
      '<button type="button" class="btn btn-main" data-act="stay">Stay on Hole ' + from + '</button></div>',
    onClose(reason) {
      detectedTeeOffer = null;
      if (reason === 'signal-change' || reason === 'confirmed') teeDetector.clear();
      else teeDetector.stay();
    },
    onClick(act, button, sheet) {
      if (act !== 'switch') { sheet.close('dismiss'); return; }
      if (!sameTee(target,detectedTeeOffer) || !sameTee(target,nearbyTee())) { sheet.close('signal-change'); return; }
      sheet.close('confirmed');
      selectHole(to);
    }
  });
}
function turnLine(from) {
  const o = order(), i = o.indexOf(from);
  if (i !== 8) return null;
  const nine = o.slice(0, 9), scored = nine.filter(x => Number.isInteger(round.hole(x).gross)), total = scored.reduce((t, x) => t + round.hole(x).gross, 0), blank = nine.find(x => !holeDone(round.hole(x)));
  if (from === 9 && nine[0] === 1 && isCourse()) {
    return {title:'Front nine · ' + total + (scored.length < 9 ? ' after ' + plural(scored.length, 'hole') : ' strokes'),
      sub:blank ? 'The ' + ordinal(blank) + ' has no score' : 'Front nine complete',
      label:'Review scores', fn:() => openScoreRecap(FRONT_NINE)};
  }
  if (from === 18 && nine[0] === 10 && isCourse()) {
    return {title:'Back nine · ' + total + (scored.length < 9 ? ' after ' + plural(scored.length, 'hole') : ' strokes'),
      sub:blank ? 'The ' + ordinal(blank) + ' has no score' : 'Back nine complete',
      label:'Review scores', fn:() => openScoreRecap(BACK_NINE)};
  }
  const name = nine[0] === 1 ? 'Front nine' : 'Back nine';
  return {title: name + ': ' + total + (scored.length < 9 ? ' after ' + plural(scored.length, 'hole') : ''), sub: blank ? 'The ' + ordinal(blank) + ' has no score' : scored.length < 9 ? 'Nine holes done: ' + plural(9 - scored.length, 'pick-up') : 'All nine holes scored', label: blank ? 'Add' : null, fn: () => openCard(blank)};
}
function advance(from) {
  if (phonePreview) return;
  const next = nextInOrder(from);
  if (!next) return;
  const done = holeDone(round.hole(from)), line = done ? savedText(from) : 'The ' + ordinal(from) + ' has no score yet', second = turnLine(from);
  selectHole(next);
  const saved = lastScoreSave;
  const canUndo = done && scoreUndoAvailable(from);
  lastScoreSave = null;
  const backButton = {
    label: canUndo ? saved.label : 'Back to Hole ' + from,
    fn: () => {
      const undo = canUndo && saved.roundId === book.current.id && saved.changes === round.changes;
      selectHole(from);
      if (undo) { undoHole(); toast('Score taken back on the ' + ordinal(from)); }
    }
  };
  showBar({title: 'Now on the ' + ordinal(next), sub: line, buttons: [...(done ? [] : [{label: 'Add', fn: () => openCard(from)}]), backButton], second, ms: 14000});
}
let lastScoreSave = null;
function scoreUndoAvailable(hole) {
  return lastScoreSave?.hole === hole && lastScoreSave.roundId === book.current.id &&
    lastScoreSave.changes === round.changes;
}
function holeSaved(hole, changed) {
  // Release 3 item 5 (D5): and one when a hole is saved.
  if (changed !== false) buzzIfOn();
  noteScoreReceipt(hole, changed);
  hideBar();
  wholeHole();
  $('shotLandingStatus').textContent = '';
  $('savedScoreStatus').textContent = book.hasUnsavedChanges ? 'Score entered but not saved to this device.' : savedText(hole);
  // Release 2 item 2: saving the playing hole moves straight to the next tee ("Undo score" is replaced by Change).
  if (n() === hole && isCourse() && !book.isEditing && !phonePreview && !previewSession && holeDone(round.hole(hole))) moveOnAfterSave(hole);
  $('trackBtn').focus({preventScroll:true});
}
// The next hole in order, with "The 1st saved · 4, par [Change]" on its tee. Change opens "Fix the 1st" (item 9).
// After the last hole in order, End round opens (D6): nothing finishes without the golfer's tap there.
function moveOnAfterSave(hole) {
  const next = nextInOrder(hole);
  if (!next) { openFinish(); return; }
  if ($('first43') || $('first43Old')) {
    unmountHoleHost($('first43'));
    unmountHoleHost($('first43Old'));
    delete window.roscommonFirst;
    $('playPage').inert = false;
    document.body.removeAttribute('data-first43');
    firstScreen.identity = '';
    showFirstTransition(next, false);
  }
  // 45.13.02 (Daniel): no message over the next tee. The button he has just pressed named the score, and it is on the card.
  // Screen readers still hear it.
  const receipt = savedText(hole);
  selectHole(next);
  $('savedScoreStatus').textContent = receipt;
}
function showSavedStrip(hole, turn = null) {
  // Release 3 item 8 (J8-7, D13): a new longest drive on this phone takes the second line, with Share.
  const honour = longestDriveLine(hole);
  strip.showSaved({hole, text:savedText(hole), second:honour || (turn ? {title:turn.title, sub:turn.sub, label:turn.label, fn:turn.fn} : null),
    on:() => openCard(hole, $('cardBtn'), null, {view:'fix'})});
}
// The saved hole's drive is the longest of every drive kept on this phone (honours.js, B: the board's own filters; a first
// drive with nothing to beat is not an honour). The picture is made on the phone when the strip shows, so Share runs inside
// the tap (iOS needs that); nothing is uploaded. The same in casual and competition: it is a record, not advice.
function longestDriveLine(hole) {
  if (!isCourse() || book.isEditing || previewSession || phonePreview || typeof honoursR3.isLongestDrive !== 'function') return null;
  try {
    const facts = roundFacts(book.current, 'h18', clubTotal).holes[hole];
    const drive = honoursR3.isLongestDrive(facts, book.entries(), {clubTotal, fullShot, round:book.current});
    if (!drive) return null;
    const value = unit === 'm' ? Math.round(drive.metres) : Math.round(drive.yards);
    let picture = null;
    const spec = storyFactsR3.driveShareSpec?.(book.current, drive, book.entries(), {name:playerProfile().name || '', unit});
    if (spec) makeShareCard(spec).then(blob => { picture = blob; }, () => {});
    return {title:'Longest drive on this phone · ' + value + ' ' + (unit === 'm' ? 'm' : 'yd'), label:'Share',
      fn:() => { if (picture) shareCard(picture, 'longest-drive.png').catch(() => {}); else toast('The picture is still being made. Try Share again in a moment.'); }};
  } catch { return null; }
}

function changeNote(before, after) {
  const parts = [];
  after.shots.forEach((s, i) => { const old = before.shots.find(o => o.id === s.id); if (old && s.yards != null && old.yards !== s.yards) parts.push((s.club || 'Shot ' + (i + 1)) + ' now ' + shotDistance85(s,s.yards)); });
  return parts.slice(0, 2).join(' · ');
}
// A tap on the map sets a mark: the map then shows how far it is to the mark and how far the mark leaves to the centre.
const targets = new Map();
let dragging = false;
// Each trial hole starts a new shot with the line shown. A choice lasts across camera and target changes, and a reload.
const hiddenAimByHole = new Map();
const aimHiddenKey = hole => 'roscommon.h' + hole + '-aim-hidden.v1';
function aimLineHidden() {
  const hole = n();
  if (!hiddenAimByHole.has(hole)) {
    let saved = null;
    try { saved = session?.getItem(aimHiddenKey(hole)); } catch {}
    hiddenAimByHole.set(hole, saved);
  }
  return hiddenAimByHole.get(hole) === aimShotKey();
}
function aimShotKey() {
  const shot = round.hole().shots.at(-1);
  return planKey() + '/' + (shot?.id || 'tee');
}
function toggleTwelfthAim() {
  const hole = n(), storageKey = aimHiddenKey(hole);
  const hidden = aimLineHidden() ? null : aimShotKey();
  hiddenAimByHole.set(hole, hidden);
  try { if (hidden) session?.setItem(storageKey, hidden); else session?.removeItem(storageKey); } catch {}
  render();
}
function targetStroke(liveSignal) {
  if (counting() && !canMoveRoundTee()) return null;
  const hole = round.hole();
  if (book.isEditing || holeDone(hole) || recordedPuttStart(n(), hole.puttStart) || ballOnGreen(liveSignal ?? signal())) return null;
  const last = hole.shots.at(-1);
  return planKey() + '/' + (last ? last.id + (last.end ? '/landed' : '/open') : 'tee');
}
function clearTarget() {
  const key = planKey();
  targets.delete(key);
  dragging = false;
  if (groundView?.context === key && ['Landing target', 'Shot finish'].includes(groundView.label)) {
    groundView = {...groundView, mark:null, label:'Dropped viewpoint'};
  }
}
function currentTarget(liveSignal) {
  const mark = targets.get(planKey());
  if (mark) {
    if (mark.stroke === targetStroke(liveSignal)) return mark.point;
    clearTarget();
  }
  // 42.0.2 (review 02): with no newer target on the map (after a reload or reopening, or a measurement cleared), the
  // accepted aim is the target shown.
  return acceptedAimFor(liveSignal)?.aim || null;
}
function setTarget(point, moving = false) {
  const stroke = targetStroke();
  if (stroke === null) return;
  targets.set(planKey(), {stroke, point:{x:point.x, y:point.y}});
  dragging = moving;
  render();
}
function automaticCaddieSpread(advice) {
  if (!isPilotHole(n()) || !casual() || !advice?.club) return null;
  const club = courseProfile().carries.find(c => c.name === advice.club.name);
  const seed = club?.seedCarryYd != null && bagSeed()?.clubs?.find(c => c.name === club.name || club.aliases?.includes(c.name));
  return caddieShotPattern(n(), advice, club, !!phonePreview || advice.sample || seed?.side8in10Own === false || seed?.carry8in10Own === false);
}
function spreadControl(pattern) {
  if (!pattern) return '';
  // Reuse the saved switch from the original hole 4 trial.
  const shown = prefs.hole4CaddieSpread !== false;
  const source = pattern.estimated ? 'Estimated spread' : 'Your shot spread';
  return '<button type="button" class="caddie-spread" data-map="caddiespread" aria-pressed="' + shown +
    '" aria-label="' + source + '" title="' + (shown ? 'Hide' : 'Show') + ' Caddie spread"><span>' +
    (shown ? source : 'Show spread') + '</span></button>';
}
function openingDispersionShown() {
  // An earlier decision to hide either ellipse also opts out of the unified switch.
  return prefs.openingDispersion ?? ((prefs.shotPatternVisible ?? prefs.hole9ShotPattern) !== false && prefs.hole4CaddieSpread !== false);
}
function dispersionSwitch(pattern, club, shown, compact = false, owner = 'Caddie aim', shortClub = club) {
  if (!pattern) return '';
  const detail = (pattern.estimated ? 'Estimated' : 'Measured') + ' · ' + club + ' · ' + owner;
  const caption = compact ? 'Spread<small aria-hidden="true">' + (shown ? 'On' : 'Off') + ' · ' + esc(shortClub) +
    '</small><span class="sr-only" id="mapDispersionDetail">' + esc(detail) + '</span>' :
    '<span class="dispersion-pill">Dispersion <b>' + (shown ? 'On' : 'Off') + '</b><small id="mapDispersionDetail">' + esc(detail) + '</small></span>';
  return '<button type="button" class="caddie-spread" data-map="dispersion" role="switch" aria-label="Dispersion" aria-checked="' + shown +
    '" aria-describedby="mapDispersionDetail" title="' + esc(detail) +
    '">' + caption + '</button>';
}
function toggleCaddieSpread() {
  if (!isPilotHole(n()) || !casual()) return;
  savePrefs({hole4CaddieSpread:prefs.hole4CaddieSpread === false});
  render();
}
function toggleTargetPattern(standaloneSpread = false) {
  const pattern = targetInfo(signal(), standaloneSpread)[0]?.pattern;
  if (!pattern) return;
  savePrefs({shotPatternVisible:!pattern.visible});
  render();
}
function isShotPlacement() {
  return pending?.type === 'shot-point' || (pending?.type === 'insert' && ['shotLog','fairway'].includes(pending.origin));
}
function shotPlacementHint(op) {
  const moveStart = op.field === 'pos' || op.type === 'insert';
  const prompt = moveStart ? 'Tap where the shot started' : 'Tap where the ball finished';
  if (!op.original || !op.candidate) return prompt;
  const start = moveStart ? op.candidate : op.start;
  const finish = moveStart ? op.finish : op.candidate;
  if (!start || !finish) return 'Finish unmarked · Tap again to adjust';
  const original = op.original.end ? fmt(distanceYards(n(), op.original.pos, op.original.end)) : 'Unmarked';
  return 'Original ' + original + ' · New ' + fmt(distanceYards(n(), start, finish));
}
function chooseShotPlacement(operation) {
  hideBar();
  pending = {...operation, previousCamera:firstCamera};
  if (operation.original) {
    const initial = operation.field === 'pos' ? operation.start : operation.finish;
    pending.candidate = initial && !isSame(initial, operation.original[operation.field]) ? initial : null;
  }
  closeSheet();
  render();
  if (operation.type === 'shot-point' && operation.field === 'end') {
    frameLandingEditor(operation.finish || operation.start);
  }
  $('cancelShotPoint').focus({preventScroll:true});
}
function finishShotPlacement(point) {
  const op = pending;
  if (point && !validPos(point)) return;
  pending = null;
  firstCamera = op.previousCamera;
  render();
  if (op.type === 'shot-point') op.complete(point);
  else if (op.origin === 'fairway') {
    if (op.hole !== n() || op.roundId !== book.current.id) return;
    if (point && sameGreenRecord(op.originalHole, round.hole())) {
      const afterDraft = id => {
        if (op.fromGreen && op.greenReturn && returnToPuttingGreen(op.greenReturn)) return;
        openFirstShotPanel(id || null, {greenReturn: op.greenReturn});
      };
      sheets.draftNewShot({pos:point, lie:nearestLie(point), afterId:op.afterId, drop:!!op.drop, silent:!!op.fromGreen, onReturn:afterDraft});
    } else if (op.fromGreen && op.greenReturn && returnToPuttingGreen(op.greenReturn)) {
      if (point) toast('The shot list changed. Choose where to add the shot again.');
    } else {
      openFirstShotPanel(null, {greenReturn: op.greenReturn});
      if (point) toast('The shot list changed. Choose where to add the shot again.');
    }
  } else if (point) sheets.draftNewShot({pos:point, lie:nearestLie(point), afterId:op.afterId, drop:!!op.drop});
  else sheets.shotLog();
}
function storyPuttLabel(hole) {
  return Number.isInteger(hole.putts) ? plural(hole.putts, 'putt') : '';
}

function hasShotStory(hole) {
  return !!hole.shots.length || !!hole.deletedShot || Number.isInteger(hole.putts) || holeDone(hole);
}

function openFirstShotPanel(id = null, {quickClub = false, greenReturn = firstShotPanel?.greenReturn} = {}) {
  if (route !== 'play' || preview() || pending || !round.state.tracking) return;
  if (sheetOpen()) closeSheet();
  if (firstCamera.startsWith('model-')) firstCamera = returnCamera;
  hideBar();
  const hole = round.hole(), shots = hole.shots;
  const latest = shots.at(-1);
  const selected = shots.find(s => s.id === id) || (!hole.deletedShot ? latest : null);
  const direct = !!selected && quickClub;
  firstShotPanel = {roundId:book.current.id, hole:n(), id:selected?.id || null, mode:direct ? 'club' : 'shots',
    original:JSON.stringify(hole), greenReturn, ...(direct ? {quickClub:true} : {})};
  render();
  if (direct) focusShotPanel('set-club', selected.club || null);
  else focusShotPanel(selected ? 'select' : 'close', selected?.id);
}

function focusShotPanel(action, value) {
  const button = Array.from($('mapCards').querySelectorAll('[data-shot-action]')).find(b =>
    b.dataset.shotAction === action && (value == null || b.dataset.value === value));
  button?.focus({preventScroll:true});
}

function closeFirstShotPanel() {
  const back = firstShotPanel?.greenReturn;
  firstShotPanel = null;
  if (returnToPuttingGreen(back)) return;
  if (shotReview) endShotReview();
  else if (savedFirstReview && history.state?.bagCorrection) returnToSavedSummary();
  else if (savedFirstReview) { render(); backToSavedReview(n()); }
  else { render(); ($('shotsBtn').hidden ? $('trackBtn') : $('shotsBtn')).focus({preventScroll:true}); }
}

function shotReviewBack() {
  if (!firstShotPanel || sheetOpen() || document.querySelector('dialog[open]')) return false;
  if (firstShotPanel.handoffCamera) { closeRecordedLanding(); } else if (firstShotPanel.practiceCamera) {
    firstCamera = firstShotPanel.practiceCamera;
    firstShotPanel = null;
    render();
    $('trackBtn').focus({preventScroll:true});
  } else if (firstShotPanel.mode === 'shots' || firstShotPanel.quickClub) {
    const back = firstShotPanel.quickClub && firstShotPanel.fromStrip ? firstShotPanel.id : null;
    closeFirstShotPanel();
    // The live hole already has the club picker and Undo. Restoring the
    // old receipt here would place a second hit target over the landing map.
    if (!firstScreen.mapUnavailable && firstScreenState().eligible) {
      hideBar();
      return true;
    }
    // 42.0.2 (review 01): Change club closed without a club: the tracked strip comes back inside the hold.
    // 42.0.7: so does closing Shots with Done while the last shot is still the blue receipt: Track another and Undo stay in reach.
    const last = round.hole().shots.at(-1);
    if (back) backToTrackedStrip(back);
    else if (last && $('undoBar').hidden) backToTrackedStrip(last.id);
  }
  else { firstShotPanel.mode = 'shots'; delete firstShotPanel.candidate; render(); focusShotPanel('select', firstShotPanel.id); }
  return true;
}

function closeRecordedLanding() {
  firstCamera = firstShotPanel.handoffCamera;
  firstShotPanel = null;
  render();
  $('trackBtn').focus({preventScroll:true});
}
function startLandingDraft(id, point = null, practiceCamera = null, handoffCamera = null) {
  const shot = round.hole().shots.find(s => s.id === id);
  if (!shot) return;
  hideBar();
  const panel = firstShotPanel;
  if (panel?.mode === 'move' && id !== panel.id) return;
  const position = validPos(point) ? {...point} : null;
  firstShotPanel = {roundId:book.current.id, hole:n(), id, mode:'move', practiceCamera:practiceCamera || panel?.practiceCamera,
    handoffCamera:handoffCamera || panel?.handoffCamera,
    original:panel?.mode === 'move' ? panel.original : JSON.stringify(round.hole()), candidate:position};
  render();
  if (panel?.mode !== 'move') frameLandingEditor(position || shot.end || shot.pos, shot.pos);
}

function startStartDraft(id, point = null, isDrop = false) {
  const shot = round.hole().shots.find(s => s.id === id);
  if (!shot) return;
  hideBar();
  const panel = firstShotPanel;
  if (panel?.mode === 'move-start' && id !== panel.id) return;
  const position = validPos(point) ? {...point} : null;
  const dropMode = isDrop || !!(panel?.mode === 'move-start' && panel.isDrop);
  firstShotPanel = {roundId:book.current.id, hole:n(), id, mode:'move-start', isDrop:dropMode,
    original:panel?.mode === 'move-start' ? panel.original : JSON.stringify(round.hole()), candidate:position};
  render();
  if (panel?.mode !== 'move-start') frameLandingEditor(position || shot.pos, shot.end || shot.pos);
}

function strokeNumbersFor(shots) {
  let stroke = 1;
  return shots.map(s => {
    const num = stroke;
    stroke += 1 + (Number(s.penalty) || 0);
    return num;
  });
}

function reviewShotRecords(shots) {
  const panel = firstShotPanel;
  if (!panel?.candidate || (panel.mode !== 'move' && panel.mode !== 'move-start')) return shots;
  const index = shots.findIndex(s => s.id === panel.id);
  if (index < 0) return shots;
  const at = panel.candidate;
  if (panel.mode === 'move-start') {
    return shots.map((shot, i) => {
      if (i === index) return {...shot, pos:at, legYards:validPos(shot.finish) ? distanceYards(panel.hole, at, shot.finish) : null};
      return shot;
    });
  }
  return shots.map((shot, i) => {
    if (i === index) return {...shot, end:at, finish:at, legYards:distanceYards(panel.hole, shot.pos, at)};
    if (i === index + 1 && shots[index].separateFrom !== shot.id && !shot.drop && shot.fix?.src !== 'gps') return {...shot, pos:at, legYards:validPos(shot.finish) ? distanceYards(panel.hole, at, shot.finish) : null};
    return shot;
  });
}

// Continuing is a deliberate map entry, not a live GPS mark or a missed-shot insert.
function canInsertFromShotPanel() {
  return route === 'play' && round.state.tracking && !preview() && !shotReview?.otherHole;
}
function canAddFromLanding(hole, shot) {
  return route === 'play' && round.state.tracking &&
    !preview() && !book.isEditing && !shotReview?.otherHole &&
    !holeDone(hole) && !Number.isInteger(hole.putts) && !hole.puttStart &&
    !!shot && hole.shots.at(-1)?.id === shot.id && validPos(shot.end) &&
    !shot.penalty && !onGreen(n(), shot.end) && nearestLie(shot.end) !== 'water';
}
function addFromLanding(panel, shot) {
  const sameHole = () => route === 'play' && n() === panel.hole && book.current.id === panel.roundId;
  const valid = () => sameHole() && sameGreenRecord(panel.original, round.hole()) &&
    canAddFromLanding(round.hole(), shot);
  const onReturn = id => { if (sameHole()) openFirstShotPanel(id || shot.id); };
  if (!valid()) { onReturn(); toast('The shot list changed. Check the last landing and try again.'); return; }
  firstShotPanel = null;
  render();
  sheets.draftNewShot({pos:{...shot.end}, lie:nearestLie(shot.end), afterId:shot.id, onReturn,
    fromLanding:{valid, onSave(id) {
      clearTarget();
      if (phonePreview) followPreviewLanding(id);
      else if (isCourse() && !['good','fair'].includes(signal().kind)) {
        // With no usable GPS, let the new saved finish drive the yardage.
        manual[n()] = true;
        positions[n()] = {...(round.hole().shots.find(s => s.id === id)?.end || shot.end)};
        delete unconfirmedBalls[n()];
        placedUsed.add(n());
        savePrefs();
      }
    }, onStale() { toast('The shot list changed. Check the last landing and try again.'); }}});
}

// 42.0.7 (item 4): the answer about a provisional, from stored data (round.ballDecision, package B), so it reads and changes the
// same after a reload. Shots shows it under the shots, "Provisional · You said: First ball", with "Change ball decision" while
// the hole is in play; the strip then offers the other answer(s), each with the stroke he plays next, and Cancel. One change,
// one Undo.
function ballDecisionRowHtml(panel, button) {
  if (panel.hole !== n() || shotReview?.otherHole || !round.state.tracking) return '';
  const d = round.ballDecision?.();
  if (!d) return '';
  const strokes = d.strokes === 1 ? 'the provisional\'s stroke' : 'the provisional\'s ' + d.strokes + ' strokes';
  const shots = round.hole().shots, at = shots.findIndex(s => s.id === d.after), first = at >= 0 ? shotStrokeNumber(shots, at) : null;
  const said = d.outcome === 'found' ? 'First ball' : 'It\'s lost';
  const sub = d.outcome === 'found' ? 'Shot ' + first + '\'s ball counts · ' + strokes + (d.strokes === 1 ? ' does not' : ' do not')
    : '+1 on shot ' + first + ' · ' + strokes + (d.strokes === 1 ? ' counts' : ' count');
  const can = d.choices.length && canInsertFromShotPanel();
  return '<div class="sr-drop-row sr-ball-row">' +
    '<span class="sr-drop-num" aria-hidden="true">P</span>' +
    '<span class="sr-drop-copy"><b>Provisional · You said: ' + esc(said) + '</b><small>' + esc(sub) + '</small></span>' +
    (can ? button('ball-decision', 'Change ball decision', 'sr-drop-btn') : '') +
  '</div>';
}
function askBallDecision(panel) {
  const d = round.ballDecision?.();
  if (!d || !d.choices.length || panel.hole !== n()) { render(); return; }
  const context = shotContext(), revision = round.changes;
  const said = d.outcome === 'found' ? 'First ball' : 'It\'s lost';
  const words = {found:'First ball', lost:'It\'s lost', pending:'Not decided yet'};
  const line = to => to === 'pending' ? 'Ask again when I track' : 'Next is shot ' + d.next[to];
  strip.show({kind:'ball-decision', tick:false, title:'Change ball decision?', sub:'You said: ' + said + '.',
    buttons:[{label:'Cancel', fn:() => render()}],
    rows:[{type:'choices', aria:'Change ball decision', items:d.choices.map(to => ({label:words[to], cls:'has-sub',
      html:'<span>' + esc(words[to]) + '</span><span class="sr-only"> · </span><small>' + esc(line(to)) + '</small>',
      fn:() => changeBallDecisionTo(to, context, revision)}))}]});
}
function changeBallDecisionTo(to, context, revision) {
  if (context !== shotContext() || revision !== round.changes || !round.changeBallDecision?.(to)) { render(); toast('The hole changed. Open Shots and try again.'); return; }
  provisionalAsked = to === 'pending' ? provisionalKey() : provisionalAsked;
  anotherBalls.clear();
  lastTrack = null;
  render();
  if (route === 'play' && round.state.tracking) openFirstShotPanel(null);
  const after = round.changes, next = strokeCount(round.hole().shots) + 1;
  const text = to === 'found' ? 'Ball decision: First ball' : to === 'lost' ? 'Ball decision: It\'s lost' : 'Ball decision: not decided yet';
  const sub = to === 'pending' ? 'Track asks which ball when you play on.' : 'Shot ' + next + ' next.';
  $('shotLandingStatus').textContent = text + '. ' + sub;
  strip.show({kind:'ball-decision-changed', title:text, sub, buttons:[{label:'Undo', fn:() => {
    if (after !== round.changes || !round.undo()) { render(); return; }
    render();
    if (route === 'play' && round.state.tracking) openFirstShotPanel(null);
    toast('Ball decision changed back');
  }}]});
}
// 42.0.7 (item 1): Shots' "Re-tee (stroke M)" / "Replay from shot N's spot (stroke M)" adds the replay at once, as the main
// button records it: a drop at that shot's spot with that spot's lie ('tee' only for a re-tee), no club yet (Change club is on
// the row). 42.0.6 opened the full-log draft "Add shot 3" (a ball count, not the stroke) with the lie 'tee'. The strip says
// "Shot 4 added · from shot 2's spot" with the lie choice and Undo; the row stays selected for its club and landing.
function addReplayFromPanel(panel, anchorId) {
  const h = round.hole(), i = h.shots.findIndex(s => s.id === anchorId), anchor = h.shots[i];
  if (!anchor || i !== h.shots.length - 1 || !(Number(anchor.penalty) > 0) || anchor.waterRelief || n() !== panel.hole) return;
  const spot = replaySpot(h.shots, i), pos = validPos(spot?.pos) ? spot.pos : spot?.fromTee ? {...data().tee} : null;
  if (!validPos(pos)) { toast('Shot ' + shotStrokeNumber(h.shots, i) + ' has no start on the map. Use Add from drop.'); return; }
  // A saved score is not changed by adding the replay (item 14): "Update to N" under the shots is his choice.
  const shot = round.mark({pos, lie:spot.lie, afterId:anchor.id, drop:true, allowDuplicate:true, time:Date.now(), fix:{src:'placed'}});
  if (!shot) { toast('That replay could not be added here.'); render(); return; }
  replayFrom = null;
  openFirstShotPanel(shot.id);
  const now = round.hole().shots, at = now.findIndex(s => s.id === shot.id), stroke = shotStrokeNumber(now, at);
  $('shotLandingStatus').textContent = 'Shot ' + stroke + ' added' + (spot.fromTee ? ', re-teed.' : ' from shot ' + shotStrokeNumber(now, at - 1) + '\'s spot.');
  if (showReplayLie(shot.id, {added:true})) return;
  strip.show({kind:'replay-added', title:'Shot ' + stroke + ' added', sub:spot.fromTee ? 'Re-teed' : 'From shot ' + shotStrokeNumber(now, at - 1) + '\'s spot',
    buttons:[{label:'Undo', fn:() => undoAddedReplay(shot.id)}]});
}
function shotReviewHtml(recap, puttsLabel) {
  const {shots, penalties, gross, pickedUp, deletedShot} = recap;
  const panel = firstShotPanel;
  const shotIndex = shots.findIndex(s => s.id === panel.id), shot = shots[shotIndex];
  const button = (action, label, style='', value=null, extra='') =>
    '<button type="button" class="sr-action ' + style + '" data-shot-action="' + action + '"' + (value == null ? '' : ' data-value="' + esc(value) + '"') + ' ' + extra + '>' + label + '</button>';
  // 42.0.7 (item 5): Shots names a shot by its stroke number, as its row, the map, the receipt and the screen reader do.
  const shotNo = shot ? shotStrokeNumber(shots, shotIndex) : null;
  const title = shot ? 'Shot ' + shotNo + ' · ' + (shot.club || 'Club unrecorded') : 'Shots';
  const canContinue = panel.mode === 'shots' && canAddFromLanding(recap, shot);
  const canInsert = canInsertFromShotPanel();
  let heading = 'Shots', body = '';
  if (panel.mode === 'insert') {
    heading = 'Where does the shot go?';
    body = '<div class="sr-insert-list">' +
      shots.map((s,i) => button('insert', 'After shot ' + (i+1) + (s.club ? ' · ' + esc(s.club) : ''), '', s.id)).reverse().join('') +
      button('insert', 'Before shot 1') + '</div>';
  } else if (panel.mode === 'move-start' && shot) {
    const strokeNums = strokeNumbersFor(shots);
    const sNo = strokeNums[shotIndex] ?? (shotIndex + 1);
    heading = (panel.isDrop ? 'Mark drop spot · ' : 'Move start · ') + (shot.club || 'Stroke ' + sNo);
    const before = Number.isFinite(shot.legYards) ? shotDistance85(shot,shot.legYards) : 'Unmarked';
    const after = panel.candidate && validPos(shot.finish) ? fmt(distanceYards(panel.hole, panel.candidate, shot.finish)) : null;
    body = '<p class="sr-hint">' + (panel.candidate ? (after ? 'Was ' + before + ' · Now <b>' + after + '</b>' : (panel.isDrop ? 'Drop spot chosen on the map.' : 'New start chosen on the map.')) : (panel.isDrop ? 'Tap the map where you dropped before playing stroke ' + sNo + '.' : 'Tap the map where stroke ' + sNo + ' started.')) + '</p>' +
      '<div class="sr-controls">' + button('cancel','Cancel') + button('save-start', panel.isDrop ? 'Save drop' : 'Save start', 'primary', null, panel.candidate ? '' : 'disabled') + '</div>';
  } else if (panel.mode === 'move' && shot) {
    heading = (panel.handoffCamera && !shot.end ? 'Mark landing · ' : 'Move landing · ') + (shot.club || 'Shot ' + shotNo);
    const before = Number.isFinite(shot.legYards) ? shotDistance85(shot,shot.legYards) : 'Unmarked';
    const after = panel.candidate ? fmt(distanceYards(panel.hole, shot.pos, panel.candidate)) : null;
    const confirmClubBtn = shot.clubSource === 'suggested' && trackableClub(shot.club)
      ? '<div class="sr-confirm-row">' + button('confirm-club', 'Confirm ' + esc(shot.club), 'sr-confirm-btn', shot.club) + '</div>'
      : '';
    body = '<p class="sr-hint">' + (after ? 'Was ' + before + ' · Now <b>' + after + '</b>' : 'Tap where the ball landed or drag its marker.') + '</p>' +
      confirmClubBtn +
      '<div class="sr-controls">' + button('cancel','Cancel') + button('save','Save landing','primary',null,after ? '' : 'disabled') + '</div>';
  } else if (panel.mode === 'club' && shot) {
    heading = 'Club for shot ' + shotNo;
    // Release 39.9.33: bag order with the carry under each club, as in the picker used when tracking.
    const inBag = trackingNames();
    const clubs = inBag;
    body = '<div class="sr-clubs">' + clubs.map(c => button('set-club',(c === shot.club && shot.clubSource === 'suggested' ? 'Confirm ' : '') + esc(c) + carryNote(c),'',c,'aria-pressed="' + (c === shot.club && shot.clubSource === 'confirmed') + '"')).join('') + '</div>' +
      (panel.quickClub ? '<div class="sr-controls">' + button('move','Tap to place landing') +
        (canUndoLanding(shot.id) ? button('undo-landing','Undo landing','sr-undo') : '') + '</div>' : '');
  } else if (panel.mode === 'delete' && shot) {
    heading = 'Delete shot ' + shotNo + '?';
    body = '<p class="sr-hint">' + esc(shot.club || 'Club unrecorded') + (Number.isFinite(shot.legYards) ? ' · ' + shotDistance85(shot,shot.legYards) : '') + '</p>' +
      '<div class="sr-controls">' + button('cancel','Keep shot') + button('confirm-delete','Delete shot','destructive') + '</div>';
  } else {
    const strokeNums = strokeNumbersFor(shots);
    // 42.0.8 (item 1; D's A4): a shot holeFacts flags (the next shot starts in water with no drop, or a penalty shot whose next
    // shot is not a drop) says so on its row: "No drop recorded · valued from where it was played". Its value stands.
    const noDrop = new Set(holeFacts(panel.hole, round.hole(panel.hole)).shots.filter(f => f.dropMissing).map(f => f.id));
    body = '<div class="sr-rows" aria-label="Recorded shots">' + shots.map((s, i) => {
      const sNo = strokeNums[i];
      const prevShot = i > 0 ? shots[i - 1] : null;
      const penCount = Number(s.penalty) || 0;
      const isWaterShot = !!s.waterRelief;
      // 42.0.7 (item 1): a replay is a re-tee only when the lost shot was played from the tee (stored data, round.replayOf),
      // whatever lie an earlier build saved on it; otherwise it is "Replayed" from that shot's spot.
      const rep = s.drop && !prevShot?.waterRelief ? round.replayOf?.(s.id, panel.hole) : null;
      const isReteeShot = !!(s.drop && !prevShot?.waterRelief && (rep ? rep.fromTee : s.lie === 'tee'));
      const isSameSpotReplay = !!(s.drop && !isReteeShot && !prevShot?.waterRelief && (rep || (prevShot && validPos(prevShot.pos) && validPos(s.pos) && distanceYards(panel.hole, prevShot.pos, s.pos) <= 5)));
      const location = isWaterShot ? 'Water hazard' : s.strokeAndDistance ? 'OB / lost ball' :
        validPos(s.finish) ? cap(s.finishLie || nearestLie(s.finish)) : 'Landing unmarked';
      const unconfirmed = s.clubSource === 'suggested';
      const penBadge = penCount ? '<span class="sr-pen-pill">+' + penCount +
        (isWaterShot?' water':s.strokeAndDistance?' OB / lost':' pen') + '</span>' : '';
      const dropBadge = isReteeShot ? '<span class="sr-drop-pill">Re-tee</span>'
        : isSameSpotReplay ? '<span class="sr-drop-pill">Replayed</span>'
        : s.drop ? '<span class="sr-drop-pill">From drop</span>' : '';
      const club = '<span class="sr-club-name">' + esc(s.club || 'Add club') + '</span>' + (unconfirmed ? '<span class="sr-status-pill">Unconfirmed</span>' : '') + penBadge + dropBadge;
      // Release 2 item 10 (J4-1): each shot has its own Fix, which opens the Fix sheet (six choices).
      const fixable = !book.isEditing && !preview() && isCourse();
      const rowHtml = (fixable ? '<div class="sr-row-line">' : '') + button('select', '<span class="sr-num">' + sNo + '</span><span class="sr-meta"><b>' + club + '</b><small class="sr-lie">' + esc(location) + (estimatedTee(s) ? ' · ' + esc(teeEstimateLabel(s)) : '') +
        (noDrop.has(s.id) ? ' · <span data-drop-missing>' + esc(storyFactsR3.DROP_MISSING_WORDS) + '</span>' : '') + '</small></span><strong>' + (Number.isFinite(s.legYards) ? fmt(s.legYards) : '—') + '</strong>', 'sr-row', s.id, 'aria-pressed="' + (s.id === panel.id) + '"') +
        (fixable ? button('fix', icon('edit') + 'Fix', 'sr-fix', s.id, 'aria-label="Fix shot ' + sNo + '"') + '</div>' : '');
      if (!penCount) return rowHtml;
      const penStroke = penCount === 1 ? String(sNo + 1) : (sNo + 1) + '–' + (sNo + penCount);
      const nextShot = shots[i + 1];
      // 42.0.7 (item 1): stroke and distance from shot N's spot is "Replay from shot N's spot (stroke M)", saved there with that
      // spot's lie; only a shot played from the tee says "Re-tee". The main button, this list, the map and the saved lie agree.
      const nextRep = nextShot?.drop && !isWaterShot ? round.replayOf?.(nextShot.id, panel.hole) : null;
      const nextIsRetee = !!(nextShot?.drop && !isWaterShot && (nextRep ? nextRep.fromTee : nextShot.lie === 'tee'));
      const nextIsSameSpot = !!(nextShot?.drop && !nextIsRetee && !isWaterShot && (nextRep || (validPos(s.pos) && validPos(nextShot.pos) && distanceYards(panel.hole, s.pos, nextShot.pos) <= 5)));
      const spot = !nextShot && !isWaterShot ? replaySpot(shots, i, panel.hole) : null;
      const offerReplay = !nextShot && !isWaterShot && (!!s.strokeAndDistance || !!spot?.fromTee) && canInsert;
      const reteeOffer = offerReplay && !!spot?.fromTee;
      const nextStroke = sNo + penCount + 1;
      const dropTitle = isWaterShot ? '+' + penCount + ' Penalty · Water drop'
        : nextIsRetee || (s.strokeAndDistance && reteeOffer) ? '+' + penCount + ' Penalty · OB / Re-tee'
        : nextIsSameSpot || s.strokeAndDistance ? '+' + penCount + ' Penalty · OB / Replay'
        : '+' + penCount + (nextShot?.drop ? ' Penalty · Drop' : ' Penalty');
      const dropAction = nextShot
        ? button('set-drop', nextShot.drop ? (nextIsRetee ? 'Move re-tee' : 'Move drop') : 'Set drop spot', 'sr-drop-btn', nextShot.id)
        : offerReplay
          ? (reteeOffer ? button('retee-from-panel', 'Re-tee (stroke ' + nextStroke + ')', 'sr-drop-btn', s.id)
            : button('replay-from-panel', 'Replay from shot ' + sNo + '\'s spot (stroke ' + nextStroke + ')', 'sr-drop-btn', s.id))
          : (canInsert ? button('add-from-drop', 'Add from drop', 'sr-drop-btn', s.id) : '');
      const startLie = shotLie => shotLie && shotLie !== 'unknown' ? ' · ' + cap(shotLie) : '';
      const dropSub = nextShot
        ? (isWaterShot ? (nextShot.drop ? 'Dropped for stroke ' + strokeNums[i + 1] : 'Tap to mark where you dropped')
          : nextIsRetee ? 'Re-teed from the ' + ordinal(panel.hole) + ' tee for stroke ' + strokeNums[i + 1]
          : nextIsSameSpot ? 'Replayed from shot ' + sNo + '\'s spot for stroke ' + strokeNums[i + 1] + startLie(nextShot.lie)
          : nextShot.drop ? 'Drop spot marked for stroke ' + strokeNums[i + 1] : 'Tap to mark where you dropped')
        : isWaterShot ? 'Track next shot from the drop'
        : reteeOffer && !s.strokeAndDistance ? 'Re-tee only if you replayed the shot'
        : reteeOffer ? 'Stroke & distance back to the ' + ordinal(panel.hole) + ' tee'
        : offerReplay ? 'Stroke & distance: play again from where you played shot ' + sNo + startLie(spot?.lie)
        : 'Mark drop and add next shot';
      return rowHtml + '<div class="sr-drop-row">' +
        '<span class="sr-drop-num">' + penStroke + '</span>' +
        '<span class="sr-drop-copy"><b>' + dropTitle + '</b><small>' + esc(dropSub) + '</small></span>' +
        dropAction +
      '</div>';
    }).join('') + '</div>';
    if (shots.length && openingLayoutHole() && mapFocusSelected() && holeDone(recap)) {
      const approach = savedShotWeatherOrigin();
      if (approach) {
        const yards = distanceYards(n(), approach.point, goal());
        const delta = adjustment(approach.point, goal());
        const detail = fmt(yards) + ' to ' + goalWord() + (delta ? ' · plays ' + fmt(Math.max(0, yards + delta.total)) : '');
        body += '<p class="sr-score-note">' + (approach.landingId ? 'Last landing' : 'Last approach') + ' · ' + esc(detail) + '</p>';
      }
    }
    // 42.0.8 (item 4; D's A5): reviewing a saved round, a finished hole with no recorded pin says the flag is the middle of the green
    // (the note above already measures "to middle"). In round nothing changes.
    if (book.isEditing && holeDone(recap) && !round.hole(panel.hole).greenPin) body += '<p class="sr-score-note" data-pin-note>' + esc(storyFactsR3.PIN_ESTIMATE_WORDS) + '</p>';
    body += ballDecisionRowHtml(panel, button);
    if (!shots.length) body += '<p class="sr-score-note">No shots recorded yet.</p>';
    if (deletedShot) {
      body += button('restore', esc(undoDeleteLabel(deletedShot)), 'sr-restore', deletedShot.shot.id);
    }
    if (shot?.reviewDistance && Number.isFinite(shot.legYards)) {
      body += '<p class="sr-hint">This distance is excluded from your club stats.</p>' +
        button('keep-distance','Use this distance for my club','',shot.id);
    }
    if (penalties) body += '<p class="sr-score-note">' + plural(penalties, 'penalty stroke') + '</p>';
    if (puttsLabel || holeDone(recap) || (shots.length && validPos(recap.puttStart))) {
      heading = 'Hole story';
      const puttCount = Number.isInteger(recap.putts) ? recap.putts : null;
      const countText = puttCount == null ? '—' : String(puttCount);
      const canMinus = puttCount != null && puttCount > 0;
      // 42.0.7 (item 14): with a saved score, putts stop one below it (the score itself only changes when he chooses).
      const puttCap = Number.isInteger(gross) ? Math.min(10, gross - 1) : 10;
      const canPlus = (puttCount ?? 0) < puttCap;
      body += '<div class="sr-putts-bar" role="group" aria-label="Putts on hole ' + panel.hole + '">' +
        '<span class="sr-putts-lbl">' + icon('flag') + '<b>Putts</b></span>' +
        '<div class="sr-putts-stepper">' +
          button('putt-step', '−', 'sr-step-btn', '-1', (canMinus ? '' : 'disabled ') + 'aria-label="Fewer putts"') +
          '<output class="sr-putts-val" aria-live="polite">' + countText + '</output>' +
          button('putt-step', '+', 'sr-step-btn', '1', (canPlus ? '' : 'disabled ') + 'aria-label="More putts"') +
        '</div>' +
        button('putts', 'Green ›', 'sr-putts-green', null, 'aria-label="Open green view"') +
      '</div>';
    }
    if (pickedUp) {
      body += '<p class="sr-score-note">Picked up</p>';
    } else if (Number.isInteger(gross)) {
      const recorded = shots.length + penalties + (recap.putts ?? 0);
      const difference = gross - recorded;
      if (difference !== 0 && Number.isInteger(recap.putts) && recorded > (recap.putts ?? 0)) {
        const label = 'Card says <b>' + gross + '</b> · shots &amp; putts add to <b>' + recorded + '</b>';
        const scoreWord = scoreName(recorded, cardHole(panel.hole).par);
        body += '<div class="sr-sync-card"><span>' + label + '</span>' +
          button('sync-score', 'Update to ' + recorded + (scoreWord ? ' · ' + esc(scoreWord) : ''), 'sr-sync-btn', String(recorded)) +
        '</div>';
      } else if (difference > 0 && Number.isInteger(recap.putts)) {
        const missing = plural(difference, 'untracked stroke') + ' in the saved score of ' + gross;
        const add = !deletedShot || difference > 1 + deletedShot.shot.penalty;
        body += '<div class="sr-missing"><p class="sr-score-note">' + missing + '</p>' +
          (add && !canInsert ? button('add-missed', 'Add missed shot', 'sr-more') : '') + '</div>';
      }
    }
    const hasConfirm = !!(shot && shot.club && shot.clubSource === 'suggested');
    if (canContinue || hasConfirm) {
      body += '<div class="sr-primary-stack' + (canContinue && hasConfirm ? ' has-pair' : '') + '">' +
        (canContinue ? button('add-next', icon('plus') + 'Add shot ' + (shots.length + 1) + ' from here', 'sr-next', shot.id) : '') +
        (hasConfirm ? button('confirm-club', icon('check') + 'Confirm ' + esc(shot.club), 'sr-confirm-btn', shot.club) : '') +
      '</div>';
    }
    if (shot) {
      const curPen = Number(shot.penalty) || 0;
      body += '<div class="sr-controls stroke-actions stroke-actions-4" aria-label="' + esc(title) + '">' +
        button('move', '<i class="sr-ic" aria-hidden="true">' + icon('pin') + '</i><span>Move landing</span>', 'sr-tool') +
        button('move-start', '<i class="sr-ic" aria-hidden="true">' + icon('pin') + '</i><span>Move start</span>', 'sr-tool') +
        button('club', '<i class="sr-ic" aria-hidden="true">' + icon('bag') + '</i><span>Change club</span>', 'sr-tool') +
        button('delete', '<i class="sr-ic" aria-hidden="true">' + icon('close') + '</i><span>Delete</span>', 'sr-tool danger') +
      '</div>' +
      '<div class="sr-penalty-row" role="group" aria-label="Penalty strokes on shot ' + shotNo + '">' +
        '<span class="sr-pen-lbl">Penalty</span>' +
        '<div class="sr-pen-pills">' +
          [0, 1, 2].map(p => button('set-penalty', p === 0 ? 'None' : '+' + p, 'sr-pen-btn' + (p > 0 ? ' is-pen' : ''), String(p), 'aria-pressed="' + (curPen === p) + '"')).join('') +
        '</div>' +
      '</div>';
    }
    const footerActions = [];
    if (shot && canUndoLanding(shot.id)) footerActions.push(button('undo-landing', 'Undo landing', 'sr-foot-link'));
    if (shot && shotIndex > 0 && shotIndex === shots.length - 1 && !shot.drop && !book.isEditing && !holeDone(recap) && !(validPos(shot.finish) && onGreen(panel.hole, shot.finish))) {
      footerActions.push(button('water', 'In water?', 'sr-foot-link'));
    }
    if (isUxPilotHole(panel.hole) && !book.isEditing && !preview() && (shots.length || holeDone(recap) || manual[panel.hole])) {
      footerActions.push(button('restart-hole', 'Restart hole', 'sr-foot-link sr-foot-danger'));
    }
    if (footerActions.length) {
      body += '<div class="sr-footer-bar">' + footerActions.join('') + '</div>';
    }
  }
  const forgot = panel.mode === 'shots' && canForgetShot(shots) ? button('forgot', 'Add a shot I forgot', 'sr-add sr-forgot') : '';
  const more = panel.mode === 'shots' ? (forgot || (canInsert ? button('add-missed', shots.length ? 'Insert shot' : '+ Add shot', 'sr-add') : '')) +
    (shots.length ? button('more','Full log','sr-more sr-log') : '') :
    panel.quickClub ? button('details','Shot details','sr-more') : '';
  return '<section class="shot-review-panel" aria-label="Hole ' + panel.hole + ' shot review" data-mode="' + panel.mode + '"><header><h2>' + esc(heading) + '</h2>' + more +
    button(panel.mode === 'shots' ? 'close' : 'cancel',panel.mode === 'shots' ? 'Done' : icon('close'),panel.mode === 'shots' ? 'sr-done' : 'sr-close',null,'aria-label="' + (panel.mode === 'shots' ? 'Done with shots' : 'Cancel') + '"') + '</header>' + body + '</section>';
}

// Release 2 item 10: the shot panel's Fix opens the Fix sheet (play/fix-sheet.js, package C). Each choice runs the shot
// panel's own action for that shot, so nothing new decides a distance, a penalty or a position.
function shotStrokeNumber(shots, i) { return i + 1 + shots.slice(0, i).reduce((t, s) => t + (Number(s.penalty) || 0), 0); }
function openFixFor(shotId) {
  const panel = firstShotPanel;
  if (!panel || panel.hole !== n() || panel.roundId !== book.current.id) return;
  const shots = round.recap().shots, i = shots.findIndex(s => s.id === shotId), shot = shots[i];
  if (!shot) return;
  openFixShot({shot, number:shotStrokeNumber(shots, i), isLast:i === shots.length - 1, competition:counting(), unit,
    on:(action, value) => fixShotAction(shotId, action, value)});
  syncSheet();
}
function fixShotAction(shotId, action, value) {
  const act = String(action || '');
  if (!act || act === 'close') return;
  if (sheetOpen()) closeSheet();
  if (!firstShotPanel || firstShotPanel.id !== shotId) openFirstShotPanel(shotId);
  if (!firstShotPanel || firstShotPanel.id !== shotId) return;
  const shots = round.recap().shots, shot = shots.find(s => s.id === shotId);
  if (!shot) return;
  const run = (shotAction, v = shotId) => actOnShotPanel({dataset:{shotAction, value:v}});
  if (act === 'club') run('club');
  else if (act === 'move') run('move');
  else if (act === 'penalty') run('set-penalty', String(Math.min(3, (Number(shot.penalty) || 0) + 1)));
  else if (act === 'delete') run('delete');
  else if (act === 'water') fixWater(shotId);
  else if (act === 'lost') fixLost(shotId);
}
// "+1 shot · It went in water": a later shot is the drop (today's water()); for the last shot the penalty goes on now and the
// next Track records the drop where the golfer stands (track(), waterRelief).
function fixWater(shotId, embedded = false) {
  const shots = round.hole().shots, i = shots.findIndex(s => s.id === shotId), shot = shots[i], next = shots[i + 1];
  if (!shot) return;
  firstShotPanel = null;
  if (next) return water(next.id,embedded);
  round.edit(shot.id, {penalty:(Number(shot.penalty) || 0) + 1, waterRelief:true});
  render();
  if (embedded) return true;
  const n2 = shotStrokeNumber(round.hole().shots, i);
  strip.showOutcome({kind:'water', text:'Shot ' + n2 + ' in water · +1 added', sub:'Track your next shot from the drop', action:'undo', on:() => undoHole()});
}
// D22: "+1 shot · Lost or out of bounds", last shot only. The penalty goes on now; the next Track records the ball from that
// shot's start (stroke and distance), which needs no GPS. The same as today's re-tee.
let replayFrom = null;
function fixLost(shotId, embedded = false) {
  const shots = round.hole().shots, i = shots.findIndex(s => s.id === shotId), shot = shots[i];
  if (!shot || i !== shots.length - 1 || book.isEditing || holeDone(round.hole())) return;
  firstShotPanel = null;
  round.edit(shot.id, {penalty:(Number(shot.penalty) || 0) + 1, strokeAndDistance:true});
  replayFrom = replayOrigin(round.hole().shots, i);
  render();
  const stroke = shotStrokeNumber(round.hole().shots, i), next = strokeCount(round.hole().shots) + 1;
  if (embedded) return true;
  // 42.0.6 (fix 3): the replay is from where shot N was played ("from here" was wrong once he had walked on).
  strip.showOutcome({kind:'lost-shot', text:'Shot ' + stroke + ' lost · +1 added', sub:'You\'re playing ' + next + ' from ' + replaySpotWords(round.hole().shots, i) + '.', action:'undo', on:() => { replayFrom = null; undoHole(); }});
}
function pendingReplay() {
  if (!book.current || book.isEditing || holeDone(round.hole())) { replayFrom = null; return null; }
  const h = round.hole(), last = h.shots.at(-1);
  const r = replayFrom;
  if (r) {
    if (r.roundId === book.current.id && r.hole === n() && last?.id === r.shotId && Number(last.penalty) > 0 && !last.waterRelief) {
      return r;
    }
    replayFrom = null;
  }
  // Persist stroke-and-distance origin across reload and "Replay logged too early" undo (Rule 18.2b).
  if (last?.strokeAndDistance && Number(last.penalty) > 0 && last.end == null && validPos(last.pos)) {
    return replayOrigin(h.shots, h.shots.length - 1);
  }
  return null;
}
// 42.0.7 (item 1): the replay of shots[i], as the main button records it: that shot's spot, and that spot's lie (the tee only
// for a re-tee). The same answer as Shots' "Replay from shot N's spot" and the saved lie.
function replayOrigin(shots, i) {
  const s = shots[i], spot = replaySpot(shots, i);
  if (!s || !validPos(spot?.pos)) return null;
  return {roundId:book.current.id, hole:n(), shotId:s.id, pos:spot.pos, lie:spot.lie, isTee:spot.fromTee, stamp:round.changes};
}
// J4-4: "Add a shot I forgot" goes between two tracked shots (or after the last, up to the first putt), estimated (D21).
function forgotGaps(shots) {
  const gaps = [];
  for (let i = 0; i < shots.length - 1; i++) if (validPos(shots[i].pos) && validPos(shots[i + 1].pos)) gaps.push({after:i + 1, before:i + 2});
  const h = round.hole(), last = shots.at(-1);
  if (last && validPos(last.pos) && validPos(h.puttStart)) gaps.push({after:shots.length, before:null, label:'Goes after shot ' + shots.length + ', before the first putt'});
  return gaps;
}
function canForgetShot(shots) { return isCourse() && !book.isEditing && !preview() && round.state.tracking && forgotGaps(shots).length > 0; }
function openForgotFor() {
  const panel = firstShotPanel;
  if (!panel || panel.hole !== n() || panel.roundId !== book.current.id) return;
  const shots = round.hole().shots, gaps = forgotGaps(shots);
  if (!gaps.length) return;
  const comp = counting(), names = trackingNames();
  const context = shotContext(), revision = round.changes;
  openForgotShot({gaps, competition:comp, clubs:comp ? [] : names, suggested:comp ? null : forgotSuggestions(shots, gaps[0], names),
    families:comp ? bagFamilies().map(f => ({name:familyWord(f), clubs:familyClubs(f)})) : [],
    on:(action, value) => {
      if (action !== 'add' || context !== shotContext() || revision !== round.changes) { render(); return; }
      addForgottenShot(value.gap, value.club || null);
    }});
  syncSheet();
}
// Casual only (never in competition, Rule 4.3a): four clubs in bag order around the club that would cover what the earlier
// shot usually leaves of the gap. Without carries, the first four in the bag.
function forgotSuggestions(shots, gap, names) {
  const before = shots[gap.after - 1], next = Number.isInteger(gap.before) ? shots[gap.before - 1]?.pos : round.hole().puttStart;
  const span = before && validPos(before.pos) && validPos(next) ? distanceYards(n(), before.pos, next) : null;
  const first = before?.club ? clubTotal(before.club) : null;
  const want = Number.isFinite(span) ? Math.max(20, span - (Number.isFinite(first) ? Math.min(first, span * .85) : span / 2)) : null;
  const totals = names.map(c => ({c, t:clubTotal(c)})).filter(x => Number.isFinite(x.t));
  if (!Number.isFinite(want) || !totals.length) return names.slice(0, 4);
  const best = totals.reduce((a, b) => Math.abs(b.t - want) < Math.abs(a.t - want) ? b : a).c, at = names.indexOf(best);
  const from = Math.max(0, Math.min(at - 1, names.length - 4));
  return names.slice(from, from + 4);
}
function addForgottenShot(gap, club) {
  const h = round.hole(), shots = h.shots, before = shots[gap.after - 1];
  if (!before) return;
  const next = Number.isInteger(gap.before) ? shots[gap.before - 1]?.pos : h.puttStart;
  const point = estimateForgottenStart({hole:n(), before:{pos:before.pos}, after:{pos:next}, totalYd:before.club ? clubTotal(before.club) : null});
  if (!validPos(point)) { toast('That gap could not be measured. Use Insert shot instead.'); return; }
  let added = null;
  round.batch(() => {
    added = round.mark({pos:point, afterId:before.id, club, approx:true, fix:{src:'placed'}, allowDuplicate:true, time:Date.now()});
    if (added) round.edit(before.id, {reviewDistance:true});
  });
  if (!added) { toast('The shot could not be added there.'); render(); return; }
  firstShotPanel = null;
  render();
  const i = round.hole().shots.findIndex(s => s.id === added.id);
  strip.showOutcome({kind:'forgot', text:'Shot ' + shotStrokeNumber(round.hole().shots, i) + ' added · estimated', sub:'Estimated shots stay out of club distances',
    action:'undo', on:() => undoHole()});
}

function actOnShotPanel(button) {
  const panel = firstShotPanel;
  if (!panel || panel.hole !== n() || panel.roundId !== book.current.id) return;
  const shots = round.recap().shots, index = shots.findIndex(s => s.id === panel.id), shot = shots[index];
  const action = button.dataset.shotAction, value = button.dataset.value;
  if (action === 'close' || action === 'cancel') { shotReviewBack(); return; }
  if (action === 'select') { openFirstShotPanel(value); return; }
  if (action === 'fix' && value) { openFixFor(value); return; }
  if (action === 'forgot') { openForgotFor(); return; }
  if (action === 'confirm-club' && trackableClub(shot?.club)) {
    round.edit(shot.id, {club: shot.club});
    if (panel.mode === 'move') {
      panel.original = JSON.stringify(round.hole());
      render();
    } else {
      openFirstShotPanel(shot.id);
    }
    toast(shot.club + ' confirmed.');
    return;
  }
  if (action === 'keep-distance' && isPilotHole(n()) && shot?.reviewDistance && shot.id === value) {
    round.edit(shot.id, {reviewDistance:false});
    openFirstShotPanel(shot.id); return;
  }
  if (action === 'add-next' && panel.mode === 'shots' && shot?.id === value) { addFromLanding(panel, shot); return; }
  if (action === 'details' && panel.quickClub) { openFirstShotPanel(panel.id); return; }
  if (action === 'putts') { openFirstGreen($('shotsBtn').hidden ? $('trackBtn') : $('shotsBtn'), {hole: panel.hole, roundId: book.current.id}, true); return; }
  if (action === 'putt-step') {
    const delta = Number(value) || 0;
    const hNow = round.hole();
    const curPutts = Number.isInteger(hNow.putts) ? hNow.putts : null;
    const nextPutts = curPutts == null ? (delta > 0 ? 1 : 0) : Math.max(0, Math.min(98, curPutts + delta));
    if (nextPutts === curPutts) return;
    if (Number.isInteger(hNow.gross)) {
      // 42.0.7 (item 14): a saved score is the golfer's own. Adding the missing putt (or any detail) in Shots changes the putts,
      // never the score: the card's 4 stays 4 (42.0.6 moved it to 5). Where the shots and putts then add up to something else,
      // "Card says 4 · shots & putts add to 5" offers "Update to 5 · Bogey", his choice, with the effect shown first.
      if (nextPutts >= hNow.gross) { toast(plural(nextPutts, 'putt') + ' would need a score above ' + hNow.gross + '. Change the score first.'); return; }
      round.saveScore({gross: hNow.gross, putts: nextPutts});
    } else {
      round.setPutts(nextPutts);
    }
    $('shotLandingStatus').textContent = nextPutts + (nextPutts === 1 ? ' putt saved.' : ' putts saved.');
    openFirstShotPanel(shot?.id || null);
    return;
  }
  if (action === 'restart-hole') { restartCurrentHole().then(done => { if (done) firstShotPanel = null; render(); }); return; }
  if (action === 'restore') {
    if (round.restoreDeletedShot(value)) {
      const number = round.hole().shots.findIndex(s => s.id === value) + 1;
      $('shotLandingStatus').textContent = 'Shot ' + number + ' restored.';
      const next = round.hole().deletedShot;
      openFirstShotPanel(next ? null : value);
      if (next) focusShotPanel('restore', next.shot.id);
    } else {
      openFirstShotPanel();
      toast('The shot sequence changed. Check the hole story.');
    }
    return;
  }
  if (canInsertFromShotPanel() && (action === 'add-missed' || action === 'insert')) {
    if (!sameGreenRecord(panel.original, round.hole())) { openFirstShotPanel(); toast('The shot list changed. Try again.'); return; }
    if (action === 'add-missed' && shots.length) {
      panel.mode = 'insert';
      render(); focusShotPanel('insert',shots.at(-1).id); return;
    }
    const afterId = value || null;
    if (afterId !== null && !shots.some(s => s.id === afterId)) return;
    const greenReturn = panel.greenReturn;
    firstShotPanel = null;
    chooseShotPlacement({type:'insert',origin:'fairway',afterId,roundId:panel.roundId,hole:panel.hole,originalHole:panel.original,greenReturn});
    return;
  }
  if (action === 'add-missed') {
    firstShotPanel = null;
    if (shotReview) { render(); sheets.addFirstShot(); }
    else openFirstShotReview(true, 'shotsBtn', panel.hole);
    return;
  }
  if (action === 'more') {
    firstShotPanel = null;
    if (shotReview) { render(); sheets.shotLog(); }
    else openFirstShotReview(false, 'shotsBtn', panel.hole, true);
    return;
  }
  if (action === 'sync-score') {
    const nextGross = Number(value);
    const prevGross = round.hole().gross;
    if (!Number.isInteger(nextGross) || nextGross === prevGross) return;
    const holeNum = panel.hole;
    if (round.saveScore({gross: nextGross})) {
      openFirstShotPanel(shot?.id || null);
      showBar({
        title: 'Score updated to ' + nextGross,
        buttons: [{label: 'Undo', fn: () => {
          if (n() === holeNum && Number.isInteger(prevGross)) {
            round.saveScore({gross: prevGross});
            if (firstShotPanel?.hole === holeNum) openFirstShotPanel(shot?.id || null);
            else render();
            toast('Score restored to ' + prevGross);
          }
        }}]
      });
    }
    return;
  }
  if (action === 'set-drop') {
    const target = shots.find(s => s.id === value);
    if (!target) return;
    if (!target.drop) round.edit(target.id, {drop: true});
    startStartDraft(target.id, null, true);
    focusShotPanel('cancel');
    return;
  }
  if (action === 'ball-decision' && canInsertFromShotPanel()) { askBallDecision(panel); return; }
  if ((action === 'retee-from-panel' || action === 'replay-from-panel') && canInsertFromShotPanel()) {
    addReplayFromPanel(panel, value);
    return;
  }
  if (action === 'add-from-drop' && canInsertFromShotPanel()) {
    const afterId = value || null;
    if (afterId && !shots.some(s => s.id === afterId)) return;
    firstShotPanel = null;
    chooseShotPlacement({type:'insert', origin:'fairway', afterId, drop:true, roundId:panel.roundId, hole:panel.hole, originalHole:panel.original});
    return;
  }
  if (!shot) return;
  if (action === 'undo-landing') { if (undoLanding(shot.id)) closeFirstShotPanel(); return; }
  if (action === 'water' && index > 0 && index === shots.length - 1 && !shot.drop && !book.isEditing && !holeDone(round.hole())) {
    firstShotPanel = null;
    water(shot.id);
    return;
  }
  if (action === 'move') { startLandingDraft(shot.id); focusShotPanel('cancel'); return; }
  if (action === 'move-start') { startStartDraft(shot.id); focusShotPanel('cancel'); return; }
  if (action === 'set-penalty') {
    const nextPen = Math.max(0, Math.min(3, Number(value) || 0));
    const prevPen = Number(shot.penalty) || 0;
    const prevType = {waterRelief:!!shot.waterRelief, strokeAndDistance:!!shot.strokeAndDistance};
    if (nextPen === prevPen) return;
    const prevGross = round.recap().gross;
    // 42.0.7 (item 14): a penalty edit never changes a saved score by itself; "Update to N" under the shots is his choice.
    const updatedGross = null;
    round.edit(shot.id, {penalty: nextPen});
    const holeNum = panel.hole, shotId = shot.id, shotNum = shotStrokeNumber(shots, index);
    openFirstShotPanel(shotId);
    const titleTxt = (nextPen ? '+' + nextPen + ' penalty on shot ' + shotNum : 'Penalty cleared on shot ' + shotNum) +
      (updatedGross != null ? ' · Score ' + updatedGross : '');
    showBar({
      title: titleTxt,
      buttons: [{label: 'Undo', fn: () => {
        if (n() === holeNum && round.hole().shots.some(s => s.id === shotId)) {
          round.batch(() => {
            round.edit(shotId, {penalty: prevPen, ...prevType});
            if (updatedGross != null && Number.isInteger(prevGross)) round.saveScore({gross: prevGross});
          });
          if (firstShotPanel?.hole === holeNum) openFirstShotPanel(shotId);
          else render();
          toast('Penalty change undone');
        }
      }}]
    });
    return;
  }
  if (action === 'save-start' && validPos(panel.candidate)) {
    if (!sameGreenRecord(panel.original, round.hole())) {
      openFirstShotPanel(shot.id);
      toast('Hole ' + panel.hole + ' changed. Check this shot before editing it again.');
      return;
    }
    const prevPos = shot.pos ? {...shot.pos} : null, prevDrop = !!shot.drop, shotId = shot.id, shotNum = shotStrokeNumber(shots, index), holeNum = panel.hole, wasDrop = !!panel.isDrop;
    const patch = wasDrop ? {pos: panel.candidate, drop: true} : {pos: panel.candidate};
    if (round.edit(shotId, patch)) {
      openFirstShotPanel(shotId);
      showBar({
        title: wasDrop ? 'Drop spot saved' : 'Shot ' + shotNum + ' start moved',
        buttons: [{label: 'Undo', fn: () => {
          if (n() === holeNum && prevPos && round.hole().shots.some(s => s.id === shotId)) {
            round.edit(shotId, {pos: prevPos, drop: prevDrop});
            if (firstShotPanel?.hole === holeNum) openFirstShotPanel(shotId);
            else render();
            toast(wasDrop ? 'Drop spot restored' : 'Shot start restored');
          }
        }}]
      });
    }
    return;
  }
  if (action === 'ground' && hasPlayViews(n()) && !counting() && validPos(shot.finish)) {
    firstShotPanel = null;
    openGroundAt(shot.finish, 'Shot ' + shotStrokeNumber(shots, index) + ' landing', shot.id);
    $('quickGround').focus({preventScroll:true});
    return;
  }
  if (action === 'save' || action === 'confirm-delete' || action === 'set-club') {
    if (action === 'save' && panel.practiceCamera) {
      if (!sameGreenRecord(panel.original, round.hole())) {
        shotReviewBack();
        toast('This shot changed. Choose its landing again.');
      } else if (finishPracticeLanding(shot.id, panel.candidate)) $('trackBtn').focus({preventScroll:true});
      return;
    }
    if (!sameGreenRecord(panel.original, round.hole())) {
      openFirstShotPanel(shot.id);
      toast('Hole ' + panel.hole + ' changed. Check this shot before editing it again.');
      return;
    }
    if (action === 'save' && validPos(panel.candidate)) {
      if (correctLanding(shot.id, panel.candidate)) {
        followPreviewLanding(shot.id);
        announceLanding(shot,panel.candidate);
        if (panel.handoffCamera) { closeRecordedLanding(); return; }
      }
    } else if (action === 'set-club') changeShotClub(shot.id, value);
    else if (action === 'confirm-delete') {
      const deletedId = shot.id, deletedNum = shotStrokeNumber(shots, index), deletedClub = shot.club, deletedHole = panel.hole;
      const prevGross = round.recap().gross;
      // 42.0.7 (item 14): deleting a shot never changes a saved score by itself; "Update to N" under the shots is his choice.
      const updatedGross = null;
      removeRecordedShot(deletedId);
      const label = 'Shot ' + deletedNum + (deletedClub ? ' · ' + deletedClub : '') + ' deleted' + (updatedGross != null ? ' · Score ' + updatedGross : '');
      const restoreBtn = () => showBar({
        title: label,
        buttons: [{label: 'Undo', fn: () => {
          if (n() === deletedHole && round.restoreDeletedShot(deletedId)) {
            if (updatedGross != null && Number.isInteger(prevGross)) round.saveScore({gross: prevGross});
            render();
            toast('Shot ' + deletedNum + ' restored');
          }
        }}]
      });
      if (!hasShotStory(round.hole())) {
        closeFirstShotPanel();
        restoreBtn();
      } else {
        openFirstShotPanel(null);
        $('shotLandingStatus').textContent = 'Shot ' + deletedNum + ' deleted.';
        restoreBtn();
        focusShotPanel('restore', deletedId);
      }
      return;
    }
    if (action === 'set-club' && panel.quickClub) {
      $('shotLandingStatus').textContent = book.hasUnsavedChanges ? 'Club changed, but not saved to this device.' : 'Shot ' + shotStrokeNumber(shots, index) + ' club: ' + value + '.';
      closeFirstShotPanel();
      // 42.0.10 (item 1): a change that set the Caddie's aim aside shows Keep aim and Undo first (inside the hold it carries
      // Track another too).
      if (showAimAside(shot.id)) return;
      // 42.0.2 (review 01): back to "Shot 1 tracked" with Track another and Undo while the ball is still inside the hold.
      if (panel.fromStrip) backToTrackedStrip(shot.id);
      return;
    }
    if (!hasShotStory(round.hole())) closeFirstShotPanel();
    else {
      openFirstShotPanel(action === 'confirm-delete' ? null : shot.id);
      if (action === 'confirm-delete') {
        $('shotLandingStatus').textContent = 'Shot ' + shotStrokeNumber(shots, index) + ' deleted.';
        focusShotPanel('restore', shot.id);
      }
    }
    // 42.0.10 (item 1): in Shots (and the review) the strip with Keep aim and Undo shows over the editor, as Delete's Undo does.
    if (action === 'set-club') showAimAside(shot.id);
    return;
  }
  if (action === 'delete' || action === 'club') {
    Object.assign(panel,{mode:action,original:JSON.stringify(round.hole())});
    render(); focusShotPanel(action === 'club' ? 'set-club' : 'cancel', action === 'club' ? shot.club : null);
  }
}

function openFirstShotReview(empty, opener = 'cardBtn', hole = n(), full = false) {
  if (hole === n() && !empty && !full) { openFirstShotPanel(); return; }
  const otherHole = n() !== hole;
  if (!round.beginHoleReview(hole)) return;
  shotReview = {otherHole, firstCamera, returnCamera, groundView, opener};
  if (shotReview.otherHole) {
    firstCamera = returnCamera = 'overview';
    groundView = null;
  }
  render();
  if (empty) sheets.addFirstShot();
  else if (!full) openFirstShotPanel();
  else sheets.shotLog();
}
function endShotReview() {
  firstShotPanel = null;
  if (!shotReview) return;
  const previous = shotReview;
  shotReview = null;
  round.endHoleReview();
  if (savedFirstReview && location.hash.slice(1) === savedFirstReview.path) round.beginHoleReview(savedFirstReview.hole);
  firstCamera = previous.firstCamera;
  returnCamera = previous.returnCamera;
  groundView = previous.groundView;
  if (route === 'play') {
    hideBar();
    render();
    ($(previous.opener).hidden ? $('trackBtn') : $(previous.opener)).focus({preventScroll:true});
    previous.returnToFinish?.();
  }
}
function landingTags(shots) {
  return shots.map(shot => ({
    ...shot, landingLabel:Number.isFinite(shot.legYards) ? (estimatedTee(shot)?'Est. ':'') + fmt(shot.legYards) : '',
    draggableLanding:!!validPos(shot.pos)
  }));
}
// A landing correction does not cover the map with a timed receipt. Keep
// its Undo on the shot, and only while this is still the latest round edit.
let landingUndo = null;
function correctLanding(id, point) {
  const number = n(), hole = round.hole(), latest = round.recap().shots.at(-1);
  const old = positions[number], used = placedUsed.has(number);
  const otherPlacement = manualHeld.has(number) && !used && !isSame(old, latest?.finish);
  const follow = isCourse() && manual[number] && !book.isEditing && !holeDone(hole) &&
    latest?.id === id && !latest.penalty && !otherPlacement;
  if (!round.edit(id, {end:point})) return false;
  const firstPutt = round.hole().puttStart;
  const movedBall = follow && (!firstPutt || isSame(firstPutt, point));
  if (movedBall) {
    positions[number] = {...point};
    placedUsed.delete(number);
    savePrefs();
  }
  rememberLandingUndo(id, movedBall ? () => {
    positions[number] = old;
    if (used) placedUsed.add(number); else placedUsed.delete(number);
    savePrefs();
  } : null);
  return true;
}
function rememberLandingUndo(id, undo) {
  landingUndo = {id, undo, roundId:book.current.id, hole:n(), revision:round.changes, state:round.hole()};
}
function canUndoLanding(id) {
  return !!landingUndo && landingUndo.id === id && landingUndo.roundId === book.current.id &&
    landingUndo.hole === n() && landingUndo.revision === round.changes && landingUndo.state === round.hole();
}
function undoLanding(id) {
  if (!canUndoLanding(id)) return false;
  const {undo} = landingUndo;
  landingUndo = null;
  if (!round.undo()) return false;
  undo?.();
  $('shotLandingStatus').textContent = 'Landing restored.';
  previewLocation?.emit();
  render();
  return true;
}
function shotDistance85(shot, yards) {
  const basis = teeEstimateLabel(shot);
  return fmt(yards) + (basis ? ' · ' + basis : '');
}
function announceLanding(shot, point) {
  $('shotLandingStatus').textContent = book.hasUnsavedChanges ? 'Landing changed, but not saved to this device.' :
    (shot.club || 'Shot') + ' landing saved, ' + shotDistance85(shot,distanceYards(n(), shot.pos, point)) + '.';
}
function landingEditAllowed() {
  return route === 'play' && round.state.tracking && !preview() &&
    !pending && !planOpen && !sheetOpen() && !document.querySelector('dialog[open]') &&
    (!firstShotPanel || firstShotPanel.mode === 'shots' || firstShotPanel.mode === 'move');
}
function mapLandingAction(shots = round.recap().shots) {
  if (!landingEditAllowed()) return null;
  const direct = firstShotPanel?.mode !== 'move';
  if (direct && !shots.length) return null;
  const hole = n(), roundId = book.current.id, revision = round.changes, holeState = round.hole();
  const panel = firstShotPanel, mode = panel?.mode;
  return (id, point) => {
    if (!validPos(point) || !landingEditAllowed() || panel !== firstShotPanel || mode !== firstShotPanel?.mode ||
        n() !== hole || book.current.id !== roundId || round.changes !== revision || round.hole() !== holeState) return;
    const index = shots.findIndex(s => s.id === id), shot = shots[index];
    if (mode === 'move' && panel.id === id && panel.candidate && isSame(shot?.finish, point)) {
      startLandingDraft(id);
      return;
    }
    if (!shot || isSame(shot.finish, point)) return;
    if (!direct) { startLandingDraft(id, point); return; }
    if (!validPos(shot.finish)) {
      if (isSame(shot.pos, point)) return;
      if (openPracticeStroke()?.id === id) {
        finishPracticeLanding(id, point, {keepView:true});
        return;
      }
    }
    if (!correctLanding(id, point)) return;
    followPreviewLanding(id);
    announceLanding(shot,point);
    hideBar();
    render();
  };
}
function pickMapShots(ids, source) {
  const recorded = round.hole().shots;
  const candidates = recorded.filter(shot => ids.includes(shot.id));
  if (!candidates.length || firstShotPanel?.mode === 'move' || firstShotPanel?.mode === 'move-start') return;
  const single = candidates.length === 1;
  openFirstShotPanel(single ? candidates[0].id : null);
}
function mapPoint(p) {
  if (firstShotPanel && !pending) {
    if (firstShotPanel.mode === 'move' && validPos(p)) startLandingDraft(firstShotPanel.id, p);
    else if (firstShotPanel.mode === 'move-start' && validPos(p)) startStartDraft(firstShotPanel.id, p);
    return;
  }
  if (isShotPlacement()) {
    if (!validPos(p)) return;
    if (pending.original) {
      pending.candidate = {x:p.x, y:p.y};
      render();
    } else finishShotPlacement(p);
    return;
  }
  if (pending?.type === 'viewpoint') {
    if (!validPos(p)) return;
    const fromTerrain = pending.fromTerrain;
    openGroundAt(p, 'Dropped viewpoint', null, fromTerrain);
    $(fromTerrain ? 'quickOrigin' : 'quickGround').focus({preventScroll:true});
    return;
  }
  if (!pending) {
    // During manual tracking, a tap on the open stroke has the same
    // meaning after the handover. Preserve the walking GPS ruler and
    // all explicit target, penalty, provisional and correction tools.
    const live=round.hole().shots.at(-1);
    if(isCourse() && round.state.tracking && !planOpen && !wetScreen() && !firstShotPanel &&
       !shotReview && !book.isEditing && !holeDone(round.hole()) && !gps.state?.watching &&
       live?.end===null && !live.penalty && !currentTarget() && round.provisional()?.status!=='pending' &&
       validPos(p) && distanceYards(n(),live.pos,p)>.75 && freshTrackOf(live.id)){
      const land=mapLandingAction();
      if(land){land(live.id,p);return}
    }
    if (!planOpen && !wetScreen()) setTarget(p);
    return;
  }
  if (pending.type === 'putt' && !onGreen(n(), p)) {
    toast('Tap the green where your first putt started.');
    return;
  }
  if (pending.type === 'place' && !validPos(p)) return;
  if (pending.type === 'place' && round.hole().shots.at(-1)?.waterRelief && nearestLie(p) === 'water') {
    toast('Tap where you will play after the drop.'); return;
  }
  const op = pending, before = round.recap(), raw = JSON.stringify(round.hole());
  // An explicit map choice owns the next stroke, even if GPS returns just
  // after the tap or the golfer reloads before recording it.
  const holdManual = op.type === 'place' && isCourse() && !phonePreview;
  if (holdManual) gpsRequest = null;
  pending = null;
  if (op.type === 'place' && op.landingId) {
    const landing = manualJourneyLanding();
    if (n() !== op.hole || book.current.id !== op.roundId || round.changes !== op.revision || landing?.id !== op.landingId) {
      endPlaceZoom(); render(); toast('The shot changed. Open its landing to try again.'); return;
    }
    const hole = n(), oldPos = positions[hole], oldManual = manual[hole], wasUsed = placedUsed.has(hole),
      wasHeld = manualHeld.has(hole);
    const changed = !isSame(p, landing.end) && !!round.edit(landing.id, {end:p});
    manual[hole] = true;
    setPos(p, false, holdManual);
    if (changed) {
      rememberLandingUndo(landing.id, () => {
        positions[hole] = oldPos;
        manual[hole] = oldManual;
        if (wasUsed) placedUsed.add(hole); else placedUsed.delete(hole);
        if (wasHeld) manualHeld.add(hole); else manualHeld.delete(hole);
        savePrefs();
      });
      announceLanding(landing,p);
    }
    endPlaceZoom();
    return;
  }
  if (op.type === 'green-chip') {
    if (op.roundId === book.current.id && op.hole === n() && !holeDone(round.hole()) && validPos(p)) {
      recordShot(p, {kind:isCourse() ? 'placed' : 'practice', point:p}, null);
    }
    render();
    return;
  }
  // The bar only says a thing moved when it did.
  const said = (fallback, open) => { render(); if (JSON.stringify(round.hole()) === raw) return; open?.(); showBar({title: changeNote(before, round.recap()) || fallback, buttons: [{label: 'Undo', fn: undoHole}]}); };
  if (op.type === 'move') { const shot = round.edit(op.id, {pos: p}); said('Shot moved', () => shot && sheets.edit(shot.id, 'map')); }
  else if (op.type === 'finish') { const shot = round.edit(op.id, {end: p}); said('Finish moved', () => shot && sheets.edit(shot.id, 'card')); }
  else if (op.type === 'insert') { const shot = round.mark({pos: p, lie: nearestLie(p), afterId: op.afterId, allowDuplicate: true, time: Date.now(), fix: {src: 'placed'}}); said('Shot added', () => shot && sheets.edit(shot.id, 'card')); }
  else if (op.type === 'putt') { round.movePuttStart(p); said('First putt moved', () => sheets.card()); }
  else if (op.type === 'place' && isCourse() && !phonePreview && round.state.tracking && !round.hole().shots.length && validPos(data().tee) && !onTee(p)) {
    const hole = n(), oldPos = positions[hole], oldManual = manual[hole], wasHeld = manualHeld.has(hole);
    const tee = data().tee;
    recordShot(tee, {kind:'placed', point:tee}, null, {
      landedAt: p, direct: true, allowNearby: true
    });
    const logged = round.hole().shots.at(-1);
    manual[hole] = true;
    positions[hole] = {x: p.x, y: p.y};
    manualHeld.add(hole);
    placedUsed.delete(hole);
    savePrefs();
    if (!prefs.placeHint) savePrefs({placeHint: 1});
    endPlaceZoom();
    render();
    if (logged) {
      const dist = fmt(distanceYards(hole, tee, p));
      if (counting() && !logged.club) {
        clubSheet(logged.id, true);
      } else {
        showBar({
          title: 'Tee shot logged · ' + dist,
          sub: (logged.club ? clubWords(logged.club) + ' from ' : 'From ') + mapTeeLabel(hole).toLowerCase(),
          buttons: [
            {label: 'Club', fn: () => { hideBar(); editRecordedShot(logged.id, true); }},
            {label: 'Undo', fn: () => {
              positions[hole] = oldPos;
              manual[hole] = oldManual;
              if (wasHeld) manualHeld.add(hole); else manualHeld.delete(hole);
              savePrefs();
              undoHole();
            }}
          ]
        });
      }
    }
  }
  else {
    // 42.0.7 (item 7): a score-only round records no shot from a placed ball (42.0.6 tried to log a tee shot there, failed, and
    // said "That spot could not be marked" beside "Ball placed"). The ball moves; one strip says so with the new distance, and
    // Undo puts the ball back where it was.
    const scoreOnly = op.type === 'place' && isCourse() && !phonePreview && !round.state.tracking && !openPracticeStroke();
    const hole = n(), was = scoreOnly ? {pos:positions[hole] ? {...positions[hole]} : undefined, manual:manual[hole], held:manualHeld.has(hole),
      used:placedUsed.has(hole), unconfirmed:unconfirmedBalls[hole]} : null;
    if (openPracticeStroke()) movePracticeBall(p);
    else { if (isCourse()) manual[n()] = true; setPos(p, false, holdManual); }
    if (op.type === 'place') { if (!prefs.placeHint) savePrefs({placeHint: 1}); endPlaceZoom(); }
    if (scoreOnly) showBallPlaced(hole, p, was);
  }
}
// 42.0.7 (item 7): the one confirmation after placing the ball by hand in a score-only round: "Ball placed · 133 m to the middle",
// with Undo (the ball goes back to where it was, or to the tee). Nothing about the score or the card changes.
function showBallPlaced(hole, p, was) {
  if (n() !== hole || route !== 'play') return;
  const placedAt = {...p}, roundId = book.current.id;
  strip.show({kind:'ball-placed', title:'Ball placed · ' + fmt(distanceYards(hole, p, goal())) + ' to the ' + goalWord(),
    sub:'Distances are from your ball now.',
    buttons:[{label:'Undo', fn:() => {
      if (book.current?.id !== roundId || n() !== hole || !manual[hole] || !isSame(positions[hole], placedAt)) { render(); return; }
      if (was.pos) positions[hole] = was.pos; else delete positions[hole];
      manual[hole] = was.manual;
      if (was.held) manualHeld.add(hole); else manualHeld.delete(hole);
      if (was.used) placedUsed.add(hole); else placedUsed.delete(hole);
      if (was.unconfirmed) unconfirmedBalls[hole] = was.unconfirmed; else delete unconfirmedBalls[hole];
      savePrefs(); wholeHole(); render();
      $('shotLandingStatus').textContent = 'Ball placement taken back.';
    }}]});
  $('shotLandingStatus').textContent = 'Ball placed. ' + fmt(distanceYards(hole, p, goal())) + ' to the ' + goalWord() + '.';
}
const sheets = createSheets({round, removeRecordedShot, requestRecording: () => false, formatDistance: fmt, getPosition: () => activePoint(true), getClubs: trackingNames, isEditing: () => book.isEditing,
  getRoundLabel: () => phonePreview ? 'Hole ' + phonePreview + ' preview' : isCourse() ? 'On-course round' : 'Practice round', getRoundId: () => book.current.id, onFinish: () => openFinish(), onBackToRounds: () => go('rounds'),
  onMoveFirstPutt: () => setPending({type: 'putt'}), onEditPutts: ({hole, roundId} = {}) => openFirstGreen($('shotsBtn').hidden ? $('trackBtn') : $('shotsBtn'), {hole, roundId}, true), getUnit: () => prefs.unit, onChange: () => render(), onHole: selectHole, onAdvance: selectHole, onTrackChip: () => track(true),
  onShotReviewExit:() => {
    endShotReview();
    if (savedFirstReview && location.hash.slice(1) === savedFirstReview.path) {
      openCard(savedFirstReview.hole);
    }
  }, chooseShotPoint:spec => chooseShotPlacement({...spec,type:'shot-point'}),
  moveShot: id => setPending({type: 'move', id}), moveFinish: id => setPending({type: 'finish', id}), addShot: (afterId,origin) => origin === 'shotLog' ? chooseShotPlacement({type:'insert', afterId, origin}) : setPending({type:'insert',afterId}), undoable});

// ---- The play screen ----
function mapCard(sig, st, inlineTerrain, advice) {
  if (pending || sig.roundTee) return '';
  if (previewSession) return modelPreset || currentTarget() || inPlay() ? '' : '<div class="map-card dark planner-hint"><p><b>Tap the map to set a target.</b> Drag it to explore the hole.</p></div>';
  if (book.isEditing) return '';
  // The main answer sits on the right, at the thumb.
  if (holeDone(round.hole())) return '';
  if (sig.kind === 'placed' && (ballOnGreen(sig) || !!puttingBall(sig))) return '';
  if (canConfirmPreviousBall(sig)) {
    const remaining = fmt(distanceYards(n(), positions[n()], goal()));
    return '<div class="map-card white"><b>Confirm your ball position</b><p>The previous spot was ' + remaining +
      ' from the ' + goalWord() + '.</p><div class="pair"><button type="button" class="btn btn-main" data-map="confirm-ball">Use this spot</button><button type="button" class="btn btn-line" data-map="place">Place elsewhere</button></div></div>';
  }
  if (sig.kind === 'previous-green' && st.kind === 'place') {
    return '<div class="map-card dark"><p>Still on the ' + ordinal(sig.previousGreen) +
      ' green. Walk to the ' + ordinal(n()) + ' tee or place your ball.</p></div>';
  }
  // Release 3 (J10-6): location off. Turn it on, or place the ball by hand; the score can always be kept.
  if (st.quiet && locationOff(sig)) return locationOffCardHtml();
  if (round.state.tracking && sig.kind === 'off' && st.kind === 'place') {
    const reason = locationBarrier();
    return '<div class="map-card dark fairway-gps-card"><p>' +
      (reason === 'denied' ? 'GPS is blocked' : reason ? 'GPS is unavailable' : 'GPS is off') +
      ' · Use <b>' + esc(st.label) + '</b> below.</p><button type="button" class="btn btn-ghost" data-map="' +
      (reason ? 'gpshelp">Location help' : 'gps">Turn on GPS') + '</button></div>';
  }
  if (sig.kind === 'off') {
    const reason = locationBarrier();
    if (reason) return '<div class="map-card white"><b>' + (reason === 'denied' ? 'Location access is blocked' : 'GPS unavailable in this view') +
      '</b><p>Distances are from the ' + mapTeeLabel().toLowerCase() + '. Allow live location or place your ball on the map.</p><div class="pair"><button type="button" class="btn btn-line" data-map="place">Place ball</button><button type="button" class="btn btn-main" data-map="gpshelp">Location help</button></div></div>';
  }
  if (sig.kind === 'off') {
    if (usingOtherTeeRef(n()) && canMoveRoundTee()) {
      const refName = teeLabel(teeReference(n()).referenceTee).toLowerCase();
      return '<div class="map-card white"><b>' + esc(mapTeeLabel()) + '</b><p>' +
        (sig.denied ? 'Location is blocked for this site. ' : '') +
        esc(teeLabel()) + ' is not mapped here (card ' + esc(fmt(cardHole().yards)) + '). Distances are from the ' + esc(refName) + ' until you place it or turn on GPS.</p><div class="pair"><button type="button" class="btn btn-line" data-map="placetee">Place ' + esc(teeLabel().toLowerCase()) + '</button><button type="button" class="btn btn-main" data-map="gps">Turn on GPS</button></div></div>';
    }
    if ($('playPage').classList.contains('map-focus') && !sig.denied && teeTrusted(n())) {
      if (!$('undoBar').hidden) return '';
      return '<div class="map-card dark gps-off-slim"><span class="gps-off-lbl">GPS off</span><div class="gps-off-acts"><button type="button" class="btn btn-ghost" data-map="place">Place ball</button><button type="button" class="btn btn-gps-go" data-map="gps">Turn on GPS</button></div></div>';
    }
    return '<div class="map-card white"><b>GPS is off</b><p>' + (sig.denied ? 'Location is blocked for this site. Allow it in your browser, or place your ball. ' : '') + (teeTrusted(n()) ? 'Numbers are from the ' + mapTeeLabel().toLowerCase() + '.' : 'This is the card distance, not from you. This tee is not marked.') + '</p><div class="pair"><button type="button" class="btn btn-line" data-map="place">Place ball</button><button type="button" class="btn btn-main" data-map="gps">Turn on GPS</button></div></div>';
  }
  if (sig.kind === 'finding') return '<div class="map-card dark"><i class="dot amber"></i><p>Finding you… Numbers show when the first fix arrives.</p></div>';
  if (sig.kind === 'fair' && st.kind === 'track') return '<div class="map-card dark"><i class="dot amber"></i><p><b>Saved as approximate</b> if you track here. You can move the shot later.</p></div>';
  if (sig.kind === 'placed' && sig.recordedLanding) {
    return '<div class="map-card dark fairway-gps-card"><p>Yardage from shot ' + sig.landingNumber +
      '’s landing.</p><button type="button" class="btn btn-ghost" data-map="gps">Use GPS now</button></div>';
  }
  if (sig.kind === 'placed') {
    if (st.kind === 'recorded') return '';
    // The shot bar already says the shot is saved and what comes next: one card at a time.
    if (st.kind === 'place' && !$('undoBar').hidden && $('playPage').classList.contains('map-focus')) return '';
    const message = st.kind === 'place' ? 'Shot saved here. Place your next ball when you reach it.' :
      st.kind === 'putts' ? 'Ball placed by hand. Enter putts when you finish.' :
      'Ball placed by hand. Tap Track when you play from here.';
    return '<div class="map-card dark"><p>' + message + '</p><button type="button" class="btn btn-ghost" data-map="gps">Use GPS now</button></div>';
  }
  // In the mapped views, the pin edit cue and Caddie’s Why button explain their own controls.
  if (hasPlayViews(n())) return '';
  if (inlineTerrain && !sheetOpen() && $('undoBar').hidden) {
    if (advice && !prefs.caddieSeen) return '<div class="map-card dark"><p>Tap <b>Why</b> for the club and aim.</p><button class="btn btn-ghost" data-map="caddieok">Got it</button></div>';
    if (!prefs.pinHint && ['good','practice'].includes(sig.kind) && zoomLevel($('courseMap'))<=1) return '<div class="map-card dark"><p>Tap the yardages to set the pin.</p><button class="btn btn-ghost" data-map="pinhint">Got it</button></div>';
    return '';
  }
  // Told once, the first time Caddie is on: what it is, and what it is not.
  if (advice && !prefs.caddieSeen && $('undoBar').hidden && !sheetOpen()) return '<div class="map-card dark caddie-hint"><p><b>Caddie works out an aim and a club on this phone</b><small>From your carries and spread, today’s pin and the course map. It plans for 8 shots in 10. It is not a promise.</small></p><button type="button" class="btn btn-ghost" data-map="caddieok">Got it</button></div>';
  // Told once, at the thumb: the numbers at the top set today's pin.
  // Zoomed in, it waits for the whole hole, so the slot holds the chips and Whole hole only (O13 review).
  if (!prefs.pinHint && ['good', 'practice'].includes(sig.kind) && $('undoBar').hidden && !sheetOpen() && zoomLevel($('courseMap')) <= 1) return '<div class="map-card dark pin-hint"><p><b>New: pins move every day</b><small>Tap the numbers at the top to set it</small></p><button type="button" class="btn btn-ghost" data-map="pinhint">Got it</button></div>';
  return '';
}
function clubDisplayName(club) { return club.label || club.aliases?.[0] || club.name; }

// A mark is a desired finish. Where the golfer has a course history, compare
// expected finishes and check the ground each ball crosses after first contact.
function clubFor(yards, driverToo, from, to, carries) {
  if (!casual()) return null;
  const list = carries || adviceCarries();
  if (!caddieOn() || list.length < 2) return null;
  const pool = driverToo ? list : list.filter(c => !/^driver$/i.test(c.name)), use = pool.length ? pool : list;
  // A landing target can use the rollout recorded in a stock tee club's total.
  // Route long opening-hole targets through the same finish and hazard checks as learned totals.
  const pastStockCarry = isPilotHole(n()) && driverToo && use.every(c => c.carryYd < yards);
  if (pastStockCarry || use.some(c => c.courseShotCount > 0)) {
    const hole = n(), distance = distanceYards(hole, from, to);
    if (distance <= 0 || yards <= 0) return null;
    const along = length => ({x: from.x + (to.x - from.x) * length / distance, y: from.y + (to.y - from.y) * length / distance});
    const played = [...asPlayed(use, yards / distance - 1)].sort((a, b) => plannedTotalYd(a) - plannedTotalYd(b));
    const shortest = played[0];
    if (distance < plannedTotalYd(shortest) - 15) {
      // A shorter swing has no observed carry. A stock swing cannot establish
      // clearance for a partial shot over a mapped hazard.
      return hazardOnRoll(hole, from, to) ? {club:null, note:'Check part-swing carry'} : {club:shortest.name, note:'part swing'};
    }
    let best, closest = Infinity;
    for (const club of played) {
      const finish = plannedTotalYd(club), contact = Math.min(club.carryYd, finish);
      if (hazardOnRoll(hole, along(contact), along(finish))) continue;
      const difference = Math.abs(finish - distance);
      if (difference < closest) {
        closest = difference;
        best = club;
      }
    }
    if (!best) return {club:null, note:'No clear stock shot'};
    const finish = plannedTotalYd(best);
    // Beyond the longest club, or held short of trouble: either way the ball stops before the mark.
    const beyond = distance > plannedTotalYd(played.at(-1));
    const short = finish < distance && (beyond || hazardOnRoll(hole, along(finish), to));
    return short ? {club:best.name, note:'short', shortYd:distance - finish, finish:along(finish), beyond} : {club:best.name, note:''};
  }
  const reach = use.filter(c => c.carryYd >= yards);
  if (!reach.length) {
    // No club carries it. Where the longest one comes down on this line, in the same conditions.
    const distance = from && to ? distanceYards(n(), from, to) : 0;
    const carry = distance > 0 && yards > 0 ? use[0].carryYd * distance / yards : 0;
    if (!(carry > 0 && carry < distance)) return {club: use[0].name, note: 'short'};
    return {club: use[0].name, note: 'short', shortYd: distance - carry, beyond: true,
      finish: {x: from.x + (to.x - from.x) * carry / distance, y: from.y + (to.y - from.y) * carry / distance}};
  }
  return {club: reach.at(-1).name, note: yards < use.at(-1).carryYd - 15 ? 'part swing' : ''};
}
// Each leg has its own bearing, change in elevation and expected club.
function targetInfo(sig, standaloneSpread = false) {
  const target = currentTarget();
  if (!target || sig.paused || sig.lastFix) return [];
  if (hasPlayViews(n()) && casual() && sig.kind === 'weak' && !sig.point && (round.hole().shots.length || !validPos(data()?.tee))) return [];
  const measuredFrom = playsOrigin(sig);
  const from = measuredFrom || sig.point || data().tee, finish = goal();
  const first = distanceYards(n(), from, target);
  const fromTee = !round.hole().shots.length && (isSame(from, data().tee) || lieAt(n(), from) === 'tee');
  const firstLabel = fromTee ? 'Tee to target' : 'Ball to target';
  if (previewSession) return [{num:num(first), sub:firstLabel}, {num:num(distanceYards(n(), target, finish)), sub:'Target to ' + goalWord(), from:target}];

  const firstDelta = adjustment(measuredFrom, target);
  const firstPlays = Math.max(0, first + (firstDelta?.total ?? 0));
  const wetTarget = hasPlayViews(n()) && lieAt(n(), target) === 'water';
  const carries = caddieOn() && !wetTarget ? adviceCarries() : [];
  let partialAim = false;
  let firstMeasured = null, nextMeasured = null, firstClub = null, nextClub = null;
  // Set once the first club is known: where the next shot is really played from.
  let nextFrom = target, remaining = distanceYards(n(), target, finish), nextDelta = adjustment(target, finish);
  let nextPlays = Math.max(0, remaining + (nextDelta?.total ?? 0)), reach = null;
  if (carries.length) {
    const advice = caddieAdvice(sig);
    const teeShot = cardHole().par >= 4 && onTee(from);
    // Both clubs describe this exact mark. A Caddie strategy overrides the distance
    // pick only if that strategy's own aim matches it, in the same conditions.
    const neutral = advice && !advice.silent && caddieMemo.args.plays
      ? flatAdvice() : advice;
    const onNeutral = markOnAim(neutral);
    firstMeasured = onNeutral ? {club:neutral.club.name, synthetic:!!neutral.club.synthetic} : clubFor(first, teeShot, from, target, carries);
    if (markOnAim(advice)) {
      partialAim = !!advice.part;
      firstClub = {club:advice.club.name, synthetic:!!advice.club.synthetic};
    }
    else firstClub = !onNeutral && firstPlays === first ? firstMeasured : clubFor(firstPlays, teeShot, from, target, carries);
    // No stock club reaches the mark: the ball stops short of it, and the next shot is played from there.
    // Measuring it from the mark would describe a shot nobody hits.
    if (firstClub?.finish && shortBy(firstClub) != null) {
      reach = firstClub;
      nextFrom = reach.finish; remaining = distanceYards(n(), nextFrom, finish); nextDelta = adjustment(nextFrom, finish);
      nextPlays = Math.max(0, remaining + (nextDelta?.total ?? 0));
    }
    if (remaining >= 12) {
      nextMeasured = clubFor(remaining, false, nextFrom, finish, carries);
      nextClub = nextPlays === remaining ? nextMeasured : clubFor(nextPlays, false, nextFrom, finish, carries);
    }
  }
  const nextLabel = (reach ? 'From where ' + (fullNameOf(carries, reach) || reach.club) + ' finishes' : 'Target') + ' to ' + goalWord();
  const fullName = pick => fullNameOf(carries, pick);
  // short: how far short of its mark the club finishes, in the golfer's unit. Under 1, it is as good as there.
  const row = (yards, delta, adjusted, measured, active, sub) => ({
    num:num(yards), plays:delta ? num(adjusted) : null, sub,
    measuredClub:measured?.club || null, measuredClubName:fullName(measured), measuredNote:measured?.note || '',
    club:active?.club || null, synthetic:!!active?.synthetic, clubName:fullName(active), note:active?.note || '', short:shortBy(active)
  });
  const firstRow = row(first, firstDelta, firstPlays, firstMeasured, firstClub, firstLabel);
  const adjustedDistanceDiffers = playsEnabled() && firstRow.plays != null && firstRow.num !== firstRow.plays;
  if (hasClubPatterns(n()) && measuredFrom && casual() && sig.kind !== 'weak' && (standaloneSpread || adjustedDistanceDiffers) &&
      firstRow.club && firstRow.measuredClub &&
      !firstRow.note && firstRow.measuredNote !== 'short' && first >= 50 && !partialAim) {
    const club = carries.find(c => c.name === firstRow.club);
    // Older saved bags may have a borrowed lateral range even when the carry range was measured.
    const seedRow = club?.seedCarryYd != null && bagSeed()?.clubs?.find(c => c.name === club.name || club.aliases?.includes(c.name));
    const estimate = !!phonePreview || seedRow?.side8in10Own === false || seedRow?.carry8in10Own === false;
    const pattern = targetShotPattern(n(), measuredFrom, target, club, firstPlays, estimate);
    if (pattern) firstRow.pattern = {...pattern, independent:standaloneSpread, visible:(prefs.shotPatternVisible ?? prefs.hole9ShotPattern) !== false};
  }
  // reach: the ring the map draws where the first shot stops.
  if (reach) {
    const finishYd = first - reach.shortYd;
    if (isPilotHole(n())) firstRow.short = Number(firstRow.num) - Number(num(finishYd));
    Object.assign(firstRow, {shortYd:reach.shortYd, beyond:!!reach.beyond,
      reach:{point:reach.finish, distanceYd:finishYd, label:(firstRow.clubName || reach.club) + ' ' + fmt(finishYd)}});
  }
  // tag: the few words the header has room for while the target is dragged.
  return [firstRow, {...row(remaining, nextDelta, nextPlays, nextMeasured, nextClub, nextLabel), from:nextFrom,
    tag:(reach ? 'Finish' : 'Target') + ' to ' + goalWord()}];
}
// How far short of its mark a picked club finishes, in the golfer's unit; null when it gets there.
const shortBy = pick => pick?.note === 'short' && Number(num(pick.shortYd)) >= 1 ? Number(num(pick.shortYd)) : null;
function fullNameOf(carries, pick) {
  const club = pick?.club && carries.find(c => c.name === pick.club);
  return club ? clubDisplayName(club) : null;
}
const markText = info => info.map(m => [m.sub + ' ' + m.num + ' ' + unit, m.plays != null && 'plays ' + m.plays + ' ' + unit, m.club, m.short != null ? m.short + ' ' + unit + ' short' : m.note].filter(Boolean).join(' · ')).join(', then ');
// Banter is opt-in (Profile). A quip only for a target well past the longest club, never for one held short of trouble.
const banterFor = lead => prefs.banter && lead?.beyond && lead.shortYd >= BANTER_FROM_YARDS ? banterLine(n()) : null;
// The strip reads the same measured and adjusted picks as the map and the Track action.
function stripLegs(info) {
  const quip = banterFor(info[0]);
  return info.map((leg, i) => ({kind:i ? 'green' : 'target', label:leg.sub, num:leg.num, plays:leg.plays,
    club:leg.club, clubName:leg.clubName, measuredClub:leg.measuredClub, measuredClubName:leg.measuredClubName,
    pattern:leg.pattern?.independent ? null : leg.pattern, measuredNote:leg.measuredNote, note:leg.note, short:leg.short ?? null, quip:i ? null : quip,
    action:i && !previewSession && !book.isEditing ? {attrs:'data-map="targetgreen"', popup:true, hint:'View green'} : null}));
}
function openWaterDistance(detail, opener) {
  if (!detail || pending || sheetOpen() || route !== 'play') return;
  const {ring, from, distance} = detail;
  const source = measurementView()?.label || (distanceYards(n(),from,data().tee)<2 ? mapTeeLabel() : 'Ball position');
  let rows;
  if (detail.lineLabel) {
    rows = '<div><dt>Carry to the far bank</dt><dd>' + esc(distance) + '</dd></div>';
  } else {
    const far = plannerHazard({water:[ring]}, from, goal());
    const bank = far && !far.inside ? '<div><dt>Far bank on line to ' + (pinAt() ? 'pin' : 'green centre') +
      '</dt><dd>' + esc(fmt(distanceYards(n(),from,far.point))) + '</dd></div>' : '';
    rows = '<div><dt>Nearest bank</dt><dd>' + esc(distance) + '</dd></div>' + bank;
  }
  const label = (detail.lineLabel ? 'Water carry' : 'Water') + ' · Hole ' + n();
  const line = detail.lineLabel ? ' on the line to ' + detail.lineLabel : '';
  const sheet = openSheet({name:'water-distances', label, scrim:true,
    html:'<div class="sheet-head"><h2 class="sheet-title">'+label+'</h2><button type="button" class="sheet-x" data-act="close" aria-label="Close water distances">'+icon('close')+'</button></div>'+
      '<p class="trial-origin">Measured from '+esc(source.toLowerCase()+line)+'.</p><dl class="water-distances">'+rows+'</dl>',
    onClick:(action,_button,dialog)=>{ if (action==='close') dialog.close(); },
    onClose:reason=>{ if (reason!=='replaced') requestAnimationFrame(()=>(opener.isConnected ? opener : $('hudNums')).focus({preventScroll:true})); }});
  sheet.layer.querySelector('[role=dialog]').setAttribute('aria-modal','true');
  const close = sheet.body.querySelector('button');
  close.addEventListener('keydown', event => { if (event.key==='Tab') event.preventDefault(); });
  close.focus({preventScroll:true});
}
function plannerHazardLabel(target) {
  const d = data(), hit = plannerHazard(yardageHazards(d), d.tee, target);
  if (!hit || (isPar3Trial(n()) && hit.label === 'water' && !hit.inside)) return null;
  const name = hit.label === 'water' ? 'Water' : 'Bunker';
  const text = hit.inside ? ('Target in ' + name.toLowerCase()) :
    ('Carry ' + name.toLowerCase() + ' ' + fmt(distanceYards(n(), d.tee, hit.point)));
  return {point:hit.point, style:hit.label === 'water' ? 'water' : 'sand', text};
}
function practiceStrokeInPlay() {
  return !isCourse() && !book.isEditing && round.state.tracking && round.hole().shots.length > 0;
}
function plannerHazardText(target) {
  const d = data(), hit = plannerHazard(yardageHazards(d), d.tee, target);
  if (!hit) return '';
  const label = hit.inside ? 'Target is in ' + (hit.label === 'water' ? 'water' : 'a bunker') :
    'Carry over ' + hit.label + ' on this line: ' + fmt(distanceYards(n(), d.tee, hit.point));
  return '<p class="planner-hazard">' + esc(label) + '</p>';
}
function greenFlagAction() {
  if (openingLayoutHole() && !book.isEditing) {
    return !preview() && !pending && !planOpen && !sheetOpen() ? openPin : null;
  }
  if (!planOpen && !sheetOpen() && puttingBall(signal())) return opener => showPuttingGreen(opener || $('hudNums'), puttingBall(signal()));
  if (!book.isEditing && !preview() && !pending && !planOpen && !sheetOpen()) return openPin;
  return !preview() && !pending && !planOpen && !sheetOpen()
    ? opener => openFirstGreen(opener || $('hudNums'))
    : null;
}
function syncFocusDistanceDock() {
  const panel = $('hudNums'), dock = $('focusDistanceDock'), page = $('playPage');
  const numeric = ['tee', 'three', 'card'].includes(panel.dataset.mode);
  const docked = false && numeric;
  if (docked) {
    if (panel.parentElement !== dock) dock.append(panel);
    // The card labels the whole adjusted column. Keep the inline label for the standard header.
    const adjusted = $('centrePlays');
    if (!adjusted.firstElementChild && adjusted.textContent.startsWith('plays ')) {
      const prefix = document.createElement('span');
      prefix.className = 'focus-plays-prefix';
      prefix.textContent = 'plays ';
      adjusted.replaceChildren(prefix, adjusted.textContent.slice(prefix.textContent.length));
    }
  } else if (panel.parentElement === dock) {
    $('hud').querySelector('.hud-main').append(panel);
  }
  dock.hidden = !docked;
}
function syncFocusYardageDescription() {
  const panel = $('hudNums');
  if ($('playPage').classList.contains('map-focus') && $('hud').dataset.plays === 'true' &&
      ['tee', 'three'].includes(panel.dataset.mode)) {
    panel.setAttribute('aria-describedby', 'frontPlays centrePlays backPlays');
  } else panel.removeAttribute('aria-describedby');
}
// Keep the same green, weather and map-tools controls in both layouts, including their
// native actions, accessible names and live readings. Only move them on a layout change.
function updateMapFocus(active) {
  const page = $('playPage'), nav = $('focusNav');
  if (active) page.dataset.focusHole = String(n());
  else delete page.dataset.focusHole;
  if (page.classList.contains('map-focus') !== active) {
    focusViewsOpen = false;
    page.classList.toggle('map-focus', active);
    nav.hidden = $('focusWeather').hidden = !active;
    if (active) {
      $('focusWeather').append($('hudConditions'));
      nav.append($('trialFeatures'));
      // 39.9.27: Green, view and Map tools sit in a thumb rail at the lower right of the map.
      $('mapWrap').append(nav);
    } else {
      $('focusWeather').open = false;
      $('hud').insertBefore($('hudConditions'), $('fairwaySwitch'));
      $('hud').insertBefore(nav, $('hudConditions'));
      nav.style.bottom = '';
      $('mapWrap').insertBefore($('trialFeatures'), $('planMarkStrategy'));
    }
    syncFocusYardageDescription();
  }
  syncFocusDistanceDock();
  $('focusViews').setAttribute('aria-expanded', String(focusViewsOpen));
  page.classList.toggle('focus-views-open', active && focusViewsOpen);
}
// A tap on the course still reaches the map when it folds the weather panel.
document.addEventListener('pointerdown', event => {
  const weather = $('focusWeather');
  if (weather.open && !weather.contains(event.target) && !sheetOpen()) weather.open = false;
}, true);
$('focusWeather').querySelector('summary')?.addEventListener('click', event => {
  event.preventDefault();
  $('focusWeather').open = false;
  openWind();
});
$('focusWeather').addEventListener('toggle', () => {
  if ($('playPage').classList.contains('map-focus')) redrawMap($('courseMap'));
});
$('focusWeather').addEventListener('keydown', event => {
  if (event.key === 'Escape' && event.currentTarget.open) {
    event.currentTarget.open = false;
    event.currentTarget.querySelector('summary').focus();
    event.preventDefault();
  }
});
// Release 2 item 5: the rail's View opens the View sheet (play/view-sheet.js, package C) in place of the 15-control menu.
// The old controls stay in the DOM, hidden, and their handlers do the work.
const ringsChoice = () => typeof prefs.rings === 'boolean' ? prefs.rings : ringsAuto;
// 42.0.1 (review, map views): what is on screen. With the 3D renderer up the sheet says '3d' (no Map chip selected, 3D
// selected), so Plan and Photo are real changes that leave 3D. shownSurface (declared at the top) is what render() last drew.
function viewSurface() {
  if (activeGroundView()) return 'tee';
  if (!roundCounts() && /^(lidar|3d)/.test(shownSurface)) return '3d';
  return firstView().includes('satellite') ? 'photo' : 'plan';
}
// A competition in play keeps its lockout in look mode too (D11: distances only).
const roundCounts = () => counting() || (lookingAround() && book.active?.state.mode === 'distances');
function viewSheetCtx() {
  const comp = roundCounts(), shown = id => !!$(id) && !$(id).hidden && !$(id).disabled;
  return {
    surface: viewSurface(),
    rings: ringsChoice(),
    hazards: prefs.hazards !== false,
    shotsFinish: !comp && caddieOn() ? openingDispersionShown() : null,
    can: {tee: !comp && shown('quickGround'), threeD: !comp && shown('quick3d'),
      flyover: !comp && shown('quickFlyover'), shotsFinish: !comp && caddieOn()},
    on: viewAction
  };
}
// on(action, value). Accepts 'surface' with 'plan' | 'photo' | 'tee', or 'plan' | 'photo' | 'tee' alone; 'rings' / 'hazards' /
// 'shotsFinish' with true | false (no value = flip); '3d'; 'flyover'; 'close'.
function viewAction(action, value) {
  const [name, part] = String(action || '').split(':');
  const flag = (v, now) => v === undefined || v === null ? !now : v === true || v === 'on' || v === 'true';
  const pick = name === 'surface' ? (value ?? part) : name;
  if (['plan', 'photo', 'map', 'satellite'].includes(pick)) {
    rangefinderOpen = false;
    stopHole1Flyover(false);
    if (activeGroundView()) groundView = null;
    chooseMap('flat', pick === 'photo' || pick === 'satellite');
  }
  else if (pick === 'tee' && !roundCounts()) $('quickGround').onclick();
  else if ((name === '3d' || name === 'threeD') && !roundCounts()) $('quick3d').onclick();
  else if (name === 'flyover' && !roundCounts() && $('quickFlyover')) $('quickFlyover').onclick();
  else if (name === 'rings') { savePrefs({rings: flag(value ?? part, ringsChoice())}); render(); }
  else if (name === 'hazards') { savePrefs({hazards: flag(value ?? part, prefs.hazards !== false) ? undefined : false}); render(); }
  else if ((name === 'shotsFinish' || name === 'spread') && !roundCounts() && caddieOn()) { savePrefs({openingDispersion: flag(value ?? part, openingDispersionShown())}); render(); }
}
function openView() {
  focusViewsOpen = false;
  if (sheetOpen() === 'view') { closeSheet(); return; }
  updateMapFocus(true);
  openViewSheet(viewSheetCtx());
  syncSheet();
}
$('focusViews').onclick = openView;
$('liveViewTools').addEventListener('keydown', event => {
  if (event.key === 'Escape' && focusViewsOpen) {
    event.preventDefault();
    focusViewsOpen = false;
    updateMapFocus(true);
    $('focusViews').focus({preventScroll:true});
  }
});
// Choosing a view folds the menu before that view is drawn. The two switches keep it open.
$('liveViewTools').addEventListener('click', event => {
  if (event.target.closest('.trial-modes button')) focusViewsOpen = false;
}, true);
document.addEventListener('pointerdown', event => {
  if (!focusViewsOpen || event.target.closest('#liveViewTools, #focusViews')) return;
  focusViewsOpen = false;
  if ($('playPage').classList.contains('map-focus')) updateMapFocus(true);
}, true);
// The rail rides just above whatever sits at the foot of the map: the aim row, a target strip or the Ground card.
let focusRailPending = false;
function positionFocusRail() {
  // The live hole owns a separate rail. Measure the fallback when it returns.
  if (document.body.hasAttribute('data-first43')) { focusRailPending = true; return; }
  focusRailPending = false;
  const nav = $('focusNav'), wrap = $('mapWrap');
  if (nav.hidden || nav.parentElement !== wrap) return;
  const box = wrap.getBoundingClientRect(), mid = box.top + box.height / 2;
  const tops = [...$('mapCards').children, ...$('mapCards').querySelectorAll('.caddie-spread, .ts-pattern-caption'), $('groundCaption'), $('wholeBtn'),
    ...(!$('mapPrompt').hidden && $('mapPrompt').classList.contains('at-thumb') ? [$('mapPrompt')] : []),
    ...(!$('undoBar').hidden ? [$('undoBar')] : [])]
    // Release 3 (J8-2): the essentials score panel is tall and may start above the middle of a short map: it always counts.
    .map(el => el.getBoundingClientRect()).filter(r => r.height > 0 && (r.top > mid || $('playPage').hasAttribute('data-qs')));
  // 42.0.1: the 3D height pill rides at the edge away from the rail, above what sits there (Fit hole included).
  const heightPill = $('liveHeight');
  if (heightPill && !heightPill.hidden) {
    const away = r => leftHand() ? r.right > box.right - 170 : r.left < box.left + 170;
    // Fit hole is placed by its own style.bottom (its rect can still be sliding in), so it is read from that.
    const fitEl = $('wholeBtn'), fit = !fitEl.hidden ? fitEl.getBoundingClientRect() : null;
    const fitTop = fit && fit.height > 0 && away(fit) ? box.bottom - (parseFloat(fitEl.style.bottom) || 12) - fitEl.offsetHeight : null;
    const under = [...tops.filter(away).map(r => r.top), ...(fitTop != null ? [fitTop] : [])];
    heightPill.style.bottom = Math.round((under.length ? box.bottom - Math.min(...under) : 2) + 8) + 'px';
  }
  const aids = $('toolbarAids');
  if (aids.parentElement === wrap && !aids.hidden) {
    // Leave room for the aim strip even when Caddie is switched off. The dispersion
    // badge at the opposite edge does not need to lift the switches.
    const right = aids.getBoundingClientRect().right;
    const clearance = tops.filter(r => r.left < right).map(r => box.bottom - r.top + 8);
    aids.style.bottom = Math.ceil(Math.max(60, ...clearance)) + 'px';
    document.body.style.setProperty('--shot-aids-menu-right', Math.round(innerWidth - box.right + 70) + 'px');
  }
  // Release 3 item 4: in the left-hand layout the rail rides above what sits at the left edge.
  const railTops = tops.filter(r => leftHand() ? r.left < box.left + 74 : r.right > box.right - 74);
  const bottom = Math.round((railTops.length ? box.bottom - Math.min(...railTops.map(r => r.top)) : 2) + 8);
  nav.style.bottom = bottom + 'px';
  // Release 1, look only: under the taller header a short phone can lift the rail into the weather plate (top right, 10 px
  // down). Then the plate steps left of the rail (CSS: #mapWrap[data-rail-high]). Measured against the plate's usual place,
  // so moving it cannot change the answer.
  const weather = $('focusWeather'), plateH = weather.querySelector('summary')?.offsetHeight || 48;
  // Release 2: a tall strip (two rows) lifts the rail further, and the plate sits lower under a caddie message: measure where
  // the plate really is (its top does not change when it steps left).
  // Measured from where the plate sits before it steps aside (10 px down, 80 px under a caddie message), so the answer is stable.
  const plateTop = box.top + ($('caddieStrip') && !$('caddieStrip').hidden ? 80 : 10);
  // The plate is top right: a rail on the left never reaches it.
  wrap.toggleAttribute('data-rail-high', !leftHand() && !weather.hidden && box.bottom - bottom - nav.offsetHeight < plateTop + plateH + 8);
  document.body.style.setProperty('--ground-reset-b', bottom + 'px');
  document.body.style.setProperty('--focus-rail-b', Math.round(innerHeight - box.bottom + bottom) + 'px');
  document.body.style.setProperty('--focus-rail-r', Math.max(68, Math.round(innerWidth - box.right + 68)) + 'px');
  document.body.style.setProperty('--focus-rail-l', Math.max(68, Math.round(box.left + 68)) + 'px');
  const selected = ['quickGround','quick3d','quickPlan'].find(id => $(id)?.getAttribute('aria-pressed') === 'true') || 'quickPlan';
  // Release 2 item 5: the rail button is "View" and opens the View sheet.
  const label = 'View', views = $('focusViews');
  if (views.firstChild.nodeType === 3) views.firstChild.nodeValue = label; else views.prepend(label);
  views.setAttribute('aria-label', 'View: map, distance rings and hazards');
  views.setAttribute('aria-haspopup', 'dialog');
}

function rangefinderActive() {
  return route === 'play' && !pending && !planOpen && !firstShotPanel && !modelPreset && !activeGroundView() &&
    (rangefinderOpen ?? (prefs.defaultRangefinder === true));
}
function rangefinderPinPoint(holeNum, zone) {
  if (zone === 'middle') return null;
  const d = HOLES[holeNum];
  if (!d?.green) return null;
  const edge = zone === 'front' ? d.front : d.back;
  if (!edge) return null;
  for (const t of [0.62, 0.45, 0.3, 0.18]) {
    const pt = {x: d.green.x + (edge.x - d.green.x) * t, y: d.green.y + (edge.y - d.green.y) * t};
    if (onGreen(holeNum, pt)) return pt;
  }
  return null;
}
function rangefinderPinZone(holeNum) {
  const pin = pinAt(holeNum), d = HOLES[holeNum];
  if (!pin || !d?.front || !d?.back || !d?.green) return 'middle';
  const vx = d.back.x - d.front.x, vy = d.back.y - d.front.y;
  const len2 = vx * vx + vy * vy;
  if (len2 < 1e-9) return 'middle';
  const proj = ((pin.x - d.front.x) * vx + (pin.y - d.front.y) * vy) / len2;
  if (proj < 0.36) return 'front';
  if (proj > 0.64) return 'back';
  return 'middle';
}
// Clubhouse icons are decorative. Keep the existing labels and controls as the source of meaning.
const rfPaths = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  map: '<path d="M3 5l6-2 6 2.5L21 3v16l-6 2-6-2.5L3 21V5zm6-2v15.5m6-13V21"/>',
  numbers: '<path d="M2.5 15.5l13-13 6 6-13 13zM6.5 11.5l2.4 2.4M10 8l2.4 2.4M13.5 4.5l2.4 2.4"/>',
  green: '<path d="M9 15V3l9 3-9 3M5 11c-2 1-3.5 2.8-3 5.5C2.5 20 7 21 12 21c7.6 0 11.6-2.7 9.5-6.1C20.3 13 17 13.7 15 11"/>',
  flag: '<path d="M7.5 20V3"/><path d="M7.5 3c5-3 7 3.8 13 1v8c-6 2.5-8-4-13-1.2z" stroke="none" fill="currentColor"/><path d="M4.6 17.5C-.5 19.8 6.2 23 14 21.3c5.9-1.2 3.8-3.4-1.2-4" stroke-width="1.35"/>',
  pin: '<path d="M6.5 21V3c4.5-3 6.8 3.5 12 1v8c-5.8 2.3-7.5-4-12-1.1"/>',
  lock: '<rect x="4.8" y="10.6" width="14.4" height="10.7" rx="2.6"/><path d="M7.5 10V7.3a4.5 4.5 0 0 1 9 0V10M12 15v2"/>',
  edge: '<path d="M12 4v16" opacity=".6"/><circle cx="12" cy="5" r="3.1" fill="currentColor" stroke="none"/>'
};
function rfIcon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + rfPaths[name] + '</svg>';
}
function renderRangefinderStage(sig) {
  const stage = $('rangefinderStage'), page = $('playPage');
  if (!stage) return;
  const active = rangefinderActive();
  page.classList.toggle('rangefinder-open', active);
  page.classList.toggle('simple-view', simpleViewOn());
  stage.hidden = !active;
  if (!active) return;

  const isComp = counting();
  const isSimple = simpleViewOn();
  const holeNum = n();
  const d = data();
  const mode = $('hudNums').dataset.mode || 'three';
  const isNumeric = ['three', 'tee', 'card'].includes(mode);
  const frontTxt = $('front').textContent || '—';
  const centreTxt = $('centre').textContent || '—';
  const backTxt = $('back').textContent || '—';
  const frontPl = !isComp && !isSimple ? $('frontPlays').textContent : '';
  const centrePl = !isComp && !isSimple ? $('centrePlays').textContent : '';
  const backPl = !isComp && !isSimple ? $('backPlays').textContent : '';
  const wordTxt = !$('hudWord').hidden ? ($('hudWord').querySelector('.saved-score-line')?.textContent || $('hudWord').textContent) : '';
  const unitName = unit === 'm' ? 'Metres' : 'Yards';
  const zone = rangefinderPinZone(holeNum);
  const pinned = !!pinAt(holeNum);
  const paused = isNumeric && sig.paused;
  const source = mode === 'tee' ? (usingOtherTeeRef(holeNum) ? 'White tee ref' : 'Est. tee')
    : mode === 'card' ? 'Scorecard' : sig.lastFix ? 'Last fix' : sig.roundTee ? 'Set tee'
    : sig.recordedLanding ? 'Last landing' : sig.kind === 'placed' ? 'Placed ball' : '';
  const heroLabel = !isNumeric ? (mode === 'saved' ? 'Hole ' + holeNum + ' saved' : 'Hole ' + holeNum + ' green')
    : paused ? (sig.kind === 'off' ? 'GPS off' : 'Waiting for GPS')
    : pinned ? (zone === 'front' ? 'Front pin' : zone === 'back' ? 'Back pin' : 'Pin')
    : 'Centre';

  const savedHolePutts = mode === 'saved' && Number.isInteger(round.hole(holeNum).putts)
    ? (round.hole(holeNum).putts === 0 ? '0 putts (chip-in)' : plural(round.hole(holeNum).putts, 'putt'))
    : '';
  const playsLabel = centrePl ? centrePl.replace(/^plays\s+/i, 'Plays ') + ' ' + unit : '';
  const heroSub = !isNumeric
    ? (mode === 'saved'
        ? (savedHolePutts ? savedHolePutts + ' · Tap below to edit' : 'Tap below to adjust score or putts')
        : 'Tap below to enter putts and score')
    : paused ? 'Distances paused' : source ? source + (playsLabel ? ' · ' + playsLabel : '')
    : isComp ? 'Flat GPS distance'
    : isSimple ? 'Simple view · flat distance'
    : playsLabel ? playsLabel
    : 'Measured GPS distance';

  // Target yardage for Casual club strip highlight (Rule 4.3a: NEVER highlight in Competition)
  const origin = paused || sig.lastFix || !caddieOn() ? null :
    weatherOriginForHud(mode, sig)?.point || sig?.point || (mode === 'tee' ? d.tee : null);
  const flatYd = isNumeric && validPos(origin) ? distanceYards(holeNum, origin, goal()) : null;
  const plDelta = !isComp && !isSimple && validPos(origin) ? adjustment(origin, goal()) : null;
  const targetYd = flatYd != null ? Math.max(0, flatYd + (plDelta?.total || 0)) : null;

  const rawClubs = isComp
    ? carryRows()
    : bag.clubs().filter(c => c.enabled !== false);
  // 45.12.53: one distance per club here too, the one the Caddie plans with. Competition keeps the carries fixed on the first tee.
  const planned = isComp ? null : new Map(courseProfile().carries.map(c => [c.name, plannedTotalYd(c)]));
  const carryClubs = rawClubs
    .filter(c => c.group !== 'Putters' && Number.isFinite(c.carryYd))
    .map(c => { const total = planned?.get(c.name); return Number.isFinite(total) ? {...c, carryYd: total} : c; });
  if (isComp) carryClubs.sort((a, b) => b.carryYd - a.carryYd);
  let bestClub = null, outOfReach = false;
  if (!isComp && !isSimple && targetYd != null && targetYd >= 20 && carryClubs.length > 1) {
    // A club seen for fewer than five shots is listed, never picked, as with the Caddie.
    const seen = new Map(courseProfile().carries.map(c => [c.name, c.courseShotCount || 0]));
    const sure = carryClubs.filter(c => !(c.source === 'trackman' && c.shots > 0 && c.shots < 5 && (seen.get(c.name) || 0) < 5));
    const pool = sure.length ? sure : carryClubs, longest = Math.max(...pool.map(c => c.carryYd));
    outOfReach = targetYd > longest + 10;
    if (!outOfReach) bestClub = pool.reduce((best, c) =>
      Math.abs(c.carryYd - targetYd) < Math.abs(best.carryYd - targetYd) ? c : best
    , pool[0]);
  }
  const shortClubLabel = name => String(name || '')
    .replace(/^Driver$/i, 'Driver')
    .replace(/^Pitching wedge$/i, 'PW')
    .replace(/^Gap wedge$/i, 'GW')
    .replace(/^Sand wedge$/i, 'SW')
    .replace(/^Lob wedge$/i, 'LW')
    .replace(/^(\d+)\s*degree wedge$/i, '$1°')
    .replace(/^(\d+)\s*iron$/i, '$1i')
    .replace(/^(\d+)\s*wood$/i, '$1W')
    .replace(/^(\d+)\s*hybrid$/i, '$1H');

  const canPin = !book.isEditing && !preview();
  const modePill = isComp
    ? '<span class="rf-badge is-comp">' + rfIcon('lock') + 'Competition</span>'
    : '<span class="rf-badge">' + (isSimple ? 'Simple view' : 'Casual') + '</span>';
  // When opened from Views, the header is fixed outside the scrolling distance sheet.
  const modeSlot = $('rfMode');
  if (modeSlot) modeSlot.innerHTML = modePill;
  stage.classList.toggle('rf-competition', isComp);
  stage.classList.toggle('rf-roomy', isComp && !carryClubs.length);

  const stripHtml = carryClubs.length
    ? '<div class="rf-strip-head"><span>' + (isComp ? 'Pre-round bag carries (' + unit + ')' : 'Your club distances (' + unit + ')') + '</span>' +
        '<small' + (bestClub ? ' class="rf-best"' : '') + '>' +
        (isComp ? 'Static · Rule 4.3a' : outOfReach ? 'Out of reach in one' : bestClub ? 'Closest · ' + esc(shortClubLabel(bestClub.name)) + ' · ' + num(bestClub.carryYd) + ' ' + unit : (isSimple ? '' : carryClubs.length === 1 ? '<button type="button" class="rf-link" data-rf="bag">Add carries ›</button>' : '')) + '</small></div>' +
      '<div class="rf-clubs" role="list" aria-label="Club carry distances">' +
        carryClubs.map(c => {
          const isBest = !isComp && !isSimple && bestClub && c.name === bestClub.name;
          return '<div class="rf-club' + (isBest ? ' is-match' : '') + '" role="listitem"' + (isBest ? ' data-rf-match="1"' : '') + '>' +
            '<b>' + esc(shortClubLabel(c.name)) + '</b>' +
            '<span>' + num(c.carryYd) + '</span>' +
          '</div>';
        }).join('') +
      '</div>'
    : isComp
      ? '<div class="rf-lock">' + rfIcon('lock') + 'Advice off for competition</div>'
      : '<div class="rf-strip-head"><span>No personal yardages yet</span><button type="button" class="rf-link" data-rf="bag">Add carries ›</button></div>';

  const nonNumericAction = !isNumeric
    ? (mode === 'saved'
        ? '<button type="button" class="rf-hero-cta" data-rf="card">Edit score on Card ›</button>'
        : '<button type="button" class="rf-hero-cta" data-rf="putts">Putts &amp; score ›</button>')
    : '';
  const pinControls = canPin && isNumeric
    ? '<div class="rf-pin-wrap"><span class="rf-pin-cap">' + rfIcon('pin') + 'Pin position</span>' +
        '<div class="rf-pin-seg" role="group" aria-label="Pin depth on green">' +
          [['front', 'Front'], ['middle', 'Centre'], ['back', 'Back']].map(([k, lbl]) =>
            '<button type="button" data-rf="pin:' + k + '" aria-pressed="' + (zone === k) + '">' + lbl + '</button>'
          ).join('') +
        '</div></div>'
    : nonNumericAction;

  const edge = (key, label, value, plays) => {
    if (!isNumeric || mode === 'card') return '';
    const detail = plays ? 'Plays <b>' + esc(plays) + '</b>' : unit;
    return '<div class="rf-edge rf-' + key + '">' +
      '<span class="rf-edge-lbl">' + rfIcon('edge') + label + '</span>' +
      '<span class="rf-edge-nums"><b>' + esc(value) + '</b><small>' + detail + '</small></span></div>';
  };
  const displayLabel = isNumeric && !paused
    ? rfIcon('flag') + esc(heroLabel) + '<span class="rf-unit"> · ' + unitName + '</span>'
    : esc(heroLabel);
  const number = isNumeric ? centreTxt : String(wordTxt || 'On green').replace(/^Saved\s*·\s*/i, '');
  const playsOnly = isNumeric && playsLabel && heroSub === playsLabel;
  const sub = playsOnly ? 'Plays <b>' + esc(centrePl.replace(/^plays\s+/i, '')) + '</b> <span>' + unit + '</span>' : esc(heroSub);
  stage.innerHTML =
    '<div class="rf-top">' +
      (modeSlot ? '' : modePill) +
      '<div class="rf-switcher" role="group" aria-label="Hole view">' +
        '<button type="button" data-rf="map" aria-pressed="false">' + rfIcon('map') + 'Map</button>' +
        '<button type="button" data-rf="numbers" aria-pressed="true">' + rfIcon('numbers') + 'Numbers</button>' +
        '<button type="button" data-rf="green" aria-pressed="false">' + rfIcon('green') + 'Green</button>' +
      '</div>' +
    '</div>' +
    '<div class="rf-body">' +
      '<div class="rf-readings">' +
        edge('back', 'Back', backTxt, backPl) +
        '<div class="rf-hero">' +
          '<div class="rf-hero-lbl">' + displayLabel + '</div>' +
          '<div class="rf-hero-num' + (isNumeric && number.length <= 3 ? '' : ' rf-word') + '">' + esc(number) + '</div>' +
          '<div class="rf-hero-sub' + (playsOnly ? ' rf-adjusted' : '') + '">' + sub + '</div>' +
        '</div>' +
        edge('front', 'Front', frontTxt, frontPl) +
      '</div>' +
      pinControls +
      '<div class="rf-strip">' + stripHtml + '</div>' +
    '</div>';

}
if ($('rangefinderStage')) {
  $('rangefinderStage').addEventListener('click', e => {
    const btn = e.target.closest('[data-rf]');
    if (!btn) return;
    const act = btn.dataset.rf;
    if (act === 'map') {
      if(mapTask91)return closeMapTask91();
      rangefinderOpen = false;
      render();
    } else if (act === 'green') {
      $('focusGreen')?.click();
    } else if (act === 'putts') {
      openPutts(signal().point);
    } else if (act === 'card') {
      openCard(n());
    } else if (act === 'bag') {
      addRoundCarries();
    } else if (act.startsWith('pin:')) {
      const zone = act.slice(4);
      const pt = rangefinderPinPoint(n(), zone);
      setPin(n(), pt);
      render();
      // The selected pin and target distance confirm the change. Restore focus
      // to the new pressed button and leave the club distances unobstructed.
      e.currentTarget.querySelector('.rf-pin-seg [aria-pressed="true"]')?.focus({preventScroll: true});
    }
  });
}

// Keep corrections on the round selected for editing. A different round may
// still be in progress; the live map adapter always owns that other round.
function syncReviewShell91() {
  const page = $('playPage'), saved = book.isEditing;
  const reviewing = route === 'play' && (saved || !!firstShotPanel || !!shotReview || isShotPlacement());
  page.classList.toggle('review91', reviewing);
  page.classList.toggle('reviewPanel91', reviewing && !!firstShotPanel);
  const title = reviewing ? 'Hole ' + n() + ' review' : 'The hole in play';
  page.setAttribute('aria-label', title);
  let head = $('reviewHead91');
  if (!reviewing) {
    if (head) head.hidden = true;
    return;
  }
  if (!head) {
    head = document.createElement('div');
    head.id = 'reviewHead91';
    head.innerHTML = '<button type="button" class="reviewBack91">'+icon('left')+'<span></span></button>'+
      '<div class="reviewHole91"><strong></strong><small></small></div>'+
      '<button type="button" class="reviewScore91"><span></span>'+icon('edit')+'</button>';
    $('hud').append(head);
    head.querySelector('.reviewHole91').append($('review20'));
    head.firstElementChild.onclick = () => {
      if (pending) { $(isShotPlacement() ? 'cancelShotPoint' : 'cancelPoint').click(); return; }
      if (firstShotPanel) { shotReviewBack(); return; }
      if (shotReview) { endShotReview(); backToSavedReview(n()); return; }
      if (savedFirstReview) { returnToSavedSummary(); return; }
      if (book.isEditing) go('round/'+book.current.id, {replace:true});
    };
    head.lastElementChild.onclick = () => { if (!pending && !firstShotPanel && !shotReview) openCard(n(), head.lastElementChild); };
  }
  head.hidden = false;
  const h = round.hole(), card = cardHole();
  const back = pending ? 'Cancel' : firstShotPanel && firstShotPanel.mode !== 'shots' ? 'Back' :
    firstShotPanel || shotReview ? (savedFirstReview ? 'Review' : saved ? 'Back' : 'Back to play') : 'Round';
  head.firstElementChild.querySelector('span').textContent = back;
  head.firstElementChild.hidden = isShotPlacement() || !!(firstShotPanel && !pending && saved && !savedFirstReview && firstShotPanel.mode === 'shots');
  head.querySelector('strong').textContent = 'Hole '+n()+' · Par '+card.par;
  head.querySelector('small').textContent = (saved ? 'Saved round' : 'Shot review') + (card.index ? ' · SI '+card.index : '');
  const score = h.pickedUp ? 'Picked up' : Number.isInteger(h.gross) ? 'Score '+h.gross : 'Card';
  head.lastElementChild.querySelector('span').textContent = score;
  head.lastElementChild.setAttribute('aria-label','Open scorecard for Hole '+n()+'. '+score);
  head.lastElementChild.hidden = !!(pending || firstShotPanel || shotReview);
  $('review20').hidden = !saved || !round.state.tracking || book.current?.source!=='course' || !!(pending||firstShotPanel||shotReview) || competitionReviewLock20();
  head.querySelector('small').hidden=!$('review20').hidden;
}
function render() {
  firstScreen();
  if (!book.current && !previewSession) return;
  loadPositions();
  pruneAcceptedAim();
  openOnPlan();
  if (route === 'play' && casual()) {
    const hole = n();
    ensureSurveyGround(hole)?.then(loaded => {
      if (loaded && route === 'play' && casual() && n() === hole) {
        render();
        document.dispatchEvent(new CustomEvent('courseconditions'));
      }
    });
  }
  const fairway = fairwayView();
  document.body.dataset.fairway = String(fairway);
  document.body.dataset.skin = lightSkin() ? 'light' : 'dark';
  refreshPlayMode();
  if (counting()) {
    firstCamera = returnCamera = 'overview';
    groundView = planOpen = null;
    if (pending?.type === 'viewpoint') pending = null;
  }
  const puttsLabel = storyPuttLabel(round.hole());
  if (firstShotPanel && (firstShotPanel.hole !== n() || firstShotPanel.roundId !== book.current.id)) firstShotPanel = null;
  syncReviewShell91();
  const r = round.recap();
  const landingIndex = groundView?.landingId ? r.shots.findIndex(shot => shot.id === groundView.landingId) : -1;
  const cameraLanding = r.shots[landingIndex]?.finish;
  if (groundView && (groundView.context !== planKey() || (groundView.landingId && !validPos(cameraLanding)))) {
    groundView = null;
    if (firstCamera === 'model-ground') firstCamera = 'overview';
  } else if (cameraLanding) {
    const label = groundView.label === 'Last landing' ? groundView.label : 'Shot ' + (landingIndex + 1) + ' landing';
    if (label !== groundView.label || !isSame(cameraLanding, groundView.point)) {
      groundView = {...groundView, point:{...cameraLanding}, label};
    }
  }
  if (barStamp !== null && (round.changes !== barStamp || n() !== barHole)) hideBar();
  const currentSignal = signal();
  const viewpoint = measurementView();
  const inspecting = !!viewpoint && firstCamera !== 'model-ground';
  const mark = fairway || inspecting ? null : currentTarget(currentSignal);
  if (firstCamera === 'model-ground' && groundView?.label === 'Ball position' &&
      SOLID.includes(currentSignal.kind) && validPos(currentSignal.point) && !isSame(groundView.point, currentSignal.point)) {
    groundView = {...groundView, point:{...currentSignal.point}};
  }
  const d = data(), sig = renderHud(currentSignal), st = trackState(sig);
  lastSigKey = sig.kind + (sig.point ? 1 : 0); lastWalkKey = walkKey();
  // Release 2 (D5): the tracked-shot strip leaves when the receipt turns gold (Track shot N, or Putts on the green). A GPS blip
  // that makes the button "Place ball" for a moment is not the golfer moving on, so it keeps the strip. Then a pending
  // provisional asks its question (D4).
  // 42.0.2 (review 01): Track another's question lives inside the hold too (the receipt can open it), so it goes the same way.
  if (['tracked', 'question-another'].includes(strip.kind) && (st.kind === 'track' || st.kind === 'putts')) hideBar();
  if (route === 'play') syncRestoredStrip(st);
  if (route === 'play' && !(enhancedHole43(n()) && !firstScreen.mapUnavailable && !firstShotPanel && !pending &&
        book.active?.startedExplicitly && !book.isEditing && !previewSession &&
        (round.provisional?.()?.status==='pending'||round.hole().shots.at(-1)?.waterRelief||round.hole().shots.at(-1)?.strokeAndDistance))) {
    maybeAskProvisional(st); maybeOpenPutts(st);
  }
  const solid = sig.point && SOLID.includes(sig.kind), live = !book.isEditing && !preview();
  // With no fix, numbers from the white tee are drawn from the tee: a dashed ring there, a dotted line to the green.
  const fromTee = !sig.point && $('hudNums').dataset.mode === 'tee' && !book.isEditing;
  // The map obeys the bar: a ball and a line only where the bar has a point, drawn as surely as the bar says.
  const savedHole = holeDone(round.hole());
  const planOrigin = !savedHole && planOpen && casual() ? teePlanOrigin(sig) : null;
  const plan = planOrigin && currentPlan(planOrigin.point, planOrigin.source), lines = plan?.boundary ? boundaries(n(), dragTemp) : [];
  // Caddie on: its one club and one aim replace the club arcs, and the rings go, so the map shows one plan.
  const compactTeePlan = isPilotHole(n()) && !!plan && mapFocusSelected() && lightSkin();
  const adv = !inspecting && !plan && !pending ? caddieAdvice(sig) : null, advice = adv && !adv.silent ? adv : null;
  // The tracer draws its own distance badge. Keep the playing map's range
  // labels out of the preview and restore them on Back, without changing preferences.
  const tracingShot = mapTask91?.kind === 'tracer';
  const arcs = !tracingShot && !fairway && !inspecting && !savedHole && !plan && !advice && st.kind === 'track' && st.club && solid ? arcsFor(sig.point, st.lie, st.club) : [];
  // Plain rings where no club advice is drawn: rounds that count, previews, and a bag with no carries.
  ringsAuto = !advice && (savedHole || !live || counting() || !bag.carries().length);
  // Release 2 item 5: the View sheet's Distance rings. Absent = today's automatic rule.
  const showRings = typeof prefs.rings === 'boolean' ? prefs.rings : ringsAuto;
  // Release 39.9.33: a range ring is drawn only while it is still ahead of the ball, and not on a finished hole.
  const ringLeftM = sig.point && !onTee(sig.point) ? distanceYards(n(), sig.point, d.green) * .9144 : Infinity;
  const rings = !tracingShot && showRings && !fairway && !savedHole ? window.RoscommonSurvey.CourseRanges.markersForPar(cardHole().par).filter(m => m.metres < ringLeftM - 5) : [];
  const toCentre = sig.point ? num(distanceYards(n(), sig.point, goal())) : '';
  const mappedTerrain = hasPlayViews(n());
  const allow3d = (mappedTerrain || !!d.heights) && !counting();
  const editingLanding = compactLandingEditor();
  const preferred = compactTeePlan || editingLanding ? flatSurface(firstView()) : fairway ? 'map' : firstView();
  const shownView = !mappedTerrain && preferred.startsWith('lidar') ? (allow3d ? '3d' : flatSurface(preferred)) : preferred;
  shownSurface = shownView;
  const liveTerrain = shownView.startsWith('lidar');
  const placingShot = isShotPlacement();
  $('liveViewTools').classList.toggle('placing-shot', placingShot);
  $('shotPlacement').hidden = !placingShot;
  if (placingShot) {
    $('shotPlacementLabel').textContent = pending.type === 'insert' ? 'Add missed shot' : (pending.field === 'pos' ? 'Move start' : pending.fromLanding ? 'Set landing' : 'Move finish') + ' · Shot ' + pending.number;
    $('shotPlacementHint').textContent = shotPlacementHint(pending);
    $('shotPlacement').classList.toggle('review-position', !!pending.original);
    $('confirmShotPoint').hidden = !pending.original;
    $('confirmShotPoint').disabled = !pending.candidate;
  }
  $('hud').inert = placingShot;
  $('roundBar').inert = placingShot;
  $('liveViewTools').hidden = !placingShot && (!mappedTerrain || fairway);
  const trialModesRow = $('liveViewTools').querySelector('.trial-modes');
  if (trialModesRow) trialModesRow.hidden = counting();
  if ($('compRulesNote')) $('compRulesNote').hidden = !counting();
  $('viewBtn').hidden = mappedTerrain || !!pending || !!planOpen || counting();
  if (!mappedTerrain || pending || (planOpen && !compactTeePlan)) {
    if(firstCamera.startsWith('model-')) firstCamera=returnCamera;
  }
  const modelOpen=!compactTeePlan && !counting() && mappedTerrain && firstCamera.startsWith('model-');
  const mappedCamera=compactTeePlan ? 'overview' : modelOpen ? returnCamera : firstCamera;
  const selectedFeature=mappedTerrain && featureName(mappedCamera) && !pending && !planOpen
    ? holeFeatures(d,viewpoint?.point || sig.point || d.tee).find(f=>f.id===mappedCamera) : null;
  if (selectedFeature) selectedFeature.adjusted = playsDistance(viewpoint?.point || playsOrigin(sig), selectedFeature.point);
  const atGround = modelOpen && activeGroundView();
  const navigationReady = mappedTerrain && !pending && !planOpen;
  renderToolbarAids(navigationReady);
  const showShots = !pending && !planOpen && !atGround && !preview() && round.state.tracking;
  const mergeHole1Tools = hasPlayViews(n()) && mapFocusSelected() && lightSkin() && !$('quickHoleTools')?.closest('[data-legacy]');
  $('trialFeatures').hidden = !navigationReady || fairway || counting() || (mergeHole1Tools && !!$('quickHoleTools'));
  if ($('quickHoleTools')) $('quickHoleTools').hidden = !(mergeHole1Tools && navigationReady && !fairway);
  // Release 39.9.33: a competition round wears the same course layout, without Caddie, plays-like, 3D or Ground.
  const focusPlan = mapFocusSelected() && route === 'play' && isPilotHole(n()) && lightSkin() && (casual() || (counting() && !book.isEditing && !preview()) || lookingAround()) &&
    // Release 39.9.34: a saved hole keeps the course layout, and so does placing a ball by hand.
    mappedTerrain && (!planOpen || compactTeePlan) && !fairway;
  // Release 2 (D9): the competition rail is View and Green (J5-1); the bag button goes. The id stays.
  if ($('focusBag')) $('focusBag').hidden = true;
  updateMapFocus(focusPlan);
  // Keep the native switches and their saved preferences when moving between holes.
  // Release 39.9.32: Hole 2's on-map switches are retired. Caddie and Plays-like live in the view menu on every hole.
  const aids = $('toolbarAids'), trialAids = false;
  const aidsHost = trialAids ? $('mapWrap') : $('liveViewTools');
  if (aids.parentElement !== aidsHost) aidsHost.append(aids);
  if (trialAids && (!focusPlan || book.isEditing || firstShotPanel || st.kind === 'putts' ||
      $('hudNums').dataset.mode === 'green')) aids.hidden = true;
  const satelliteSwitch = $('quickSatellite');
  satelliteSwitch.hidden = !focusPlan || modelOpen;
  if (!satelliteSwitch.hidden) syncSatelliteSwitch();
  const googleKeyBtn = $('quickGoogleKey');
  if (googleKeyBtn) {
    // Keep developer API-key setup out of the golfer's daily View menu; it lives inside Hole tools & features.
    googleKeyBtn.hidden = true;
  }
  // 42.0.1: the on-surface height control, while the live 3D renderer is what the map shows.
  syncLiveHeight(route === 'play' && liveTerrain && !modelOpen && !counting() && !roundCounts() && !pending && !planOpen && !book.isEditing);
  const heightSwitch = $('quickHeight');
  if (heightSwitch) {
    heightSwitch.hidden = !(isUxPilotHole() && focusPlan && liveTerrain && !modelOpen);
    if (!heightSwitch.hidden) {
      const high = terrainHeight() === 3;
      heightSwitch.setAttribute('aria-checked', String(high));
      heightSwitch.firstElementChild.textContent = high ? '3×' : '1×';
    }
  }
  const dropSwitch = $('quickDropView');
  if (dropSwitch) {
    dropSwitch.hidden = !(isUxPilotHole() && focusPlan && atGround && !previewSession);
    if (!dropSwitch.hidden) {
      const origin = ballViewOrigin();
      const away = origin && (groundView.label !== origin.caption || !isSame(groundView.point, origin.point));
      dropSwitch.textContent = away ? (origin.label || 'At my ball') : 'Drop a viewpoint';
      dropSwitch.dataset.mode = away ? 'ball' : 'drop';
    }
  }
  const decadeBtn = $('quickDecade');
  if (decadeBtn) decadeBtn.hidden = true;
  const gpsBtn = $('quickGps');
  if (gpsBtn) {
    const canGps = focusPlan && isCourse() && !book.isEditing && !preview();
    gpsBtn.hidden = !canGps;
    if (canGps) {
      const blocked = gps.state.status === 'denied';
      const on = gps.state.watching && !blocked;
      gpsBtn.setAttribute('aria-checked', String(on));
      gpsBtn.dataset.state = blocked ? 'blocked' : on ? 'on' : 'off';
      gpsBtn.firstElementChild.textContent = blocked ? 'Blocked' : on ? 'On' : 'Off';
    }
  }
  const rfBtn = $('quickRangefinder');
  if (rfBtn) {
    const canRf = focusPlan && !modelOpen && !atGround;
    rfBtn.hidden = !canRf;
    if (canRf) {
      const rfOn = rangefinderActive();
      rfBtn.setAttribute('aria-checked', String(rfOn));
      rfBtn.firstElementChild.textContent = rfOn ? 'On' : 'Off';
    }
  }
  const glanceBtn = $('quickGlance');
  const glanceActive = !!(focusPlan && !modelOpen && !atGround && prefs.glanceMode !== false);
  $('playPage').classList.toggle('glance-mode', glanceActive);
  if (glanceBtn) {
    const canGlance = focusPlan && !modelOpen && !atGround;
    glanceBtn.hidden = !canGlance;
    if (canGlance) {
      glanceBtn.setAttribute('aria-checked', String(glanceActive));
      glanceBtn.firstElementChild.textContent = glanceActive ? 'On' : 'Off';
    }
  }
  const tracerBtn = $('quickTracer');
  if (tracerBtn) {
    tracerBtn.hidden = !(hasPlayViews(n()) && focusPlan && !modelOpen && !atGround && !counting() && !simpleViewOn());
    if (!tracerBtn.hidden) {
      tracerBtn.firstElementChild.textContent = activeTracer ? 'Replay' : 'Play';
    }
  }
  const flyoverBtn = $('quickFlyover');
  if (flyoverBtn) {
    flyoverBtn.hidden = !(hasPlayViews(n()) && focusPlan && !modelOpen && !counting() && !simpleViewOn());
    if (!flyoverBtn.hidden) {
      flyoverBtn.firstElementChild.textContent = hole1Flyover?.state === 'playing' && hole1Flyover.hole === n() ? 'Stop' : 'Drone';
    }
  }
  const gzData = !counting() && !simpleViewOn() && focusPlan && !modelOpen && !atGround ? holeGainZone(n()) : null;
  const gzBtn = $('quickGainZone');
  if (gzBtn) {
    gzBtn.hidden = !(hasPlayViews(n()) && focusPlan && !modelOpen && !atGround && !counting() && !simpleViewOn());
    if (!gzBtn.hidden && gzData) {
      const active = gainZoneOn && gzData.unlocked;
      gzBtn.setAttribute('aria-checked', String(active));
      gzBtn.firstElementChild.textContent = gzData.unlocked ? (active ? 'On' : 'Off') : gzData.count + '/' + MIN_GAIN_ZONE_SHOTS;
    }
  }
  const gzBar = $('gainZoneBar');
  if (gzBar) {
    const showGzBar = !counting() && !editingLanding && !modelOpen && !atGround && gainZoneOn && !!gzData?.unlocked;
    gzBar.hidden = !showGzBar;
    if (showGzBar) {
      const copy = gzBar.querySelector('.gz-live-copy');
      // 42.0.9 (item 3; D's DA1): the bar says what the Stats page says: the area where shots gain strokes, and the aim check.
      if (copy) copy.innerHTML = gainBarHtml(gzData, unit);
    }
  }
  if (counting() || !hasPlayViews(n())) {
    if (gainZoneOn) gainZoneOn = false;
    if (activeTracer) activeTracer = null;
    if (hole1Flyover) stopHole1Flyover(false);
  } else if (hole1Flyover && hole1Flyover.hole !== n()) {
    stopHole1Flyover(false);
  }
  updateFlyoverControl();
  const h1Tip = $('hole1Tip');
  if (h1Tip) {
    let tipDismissed = false;
    try { tipDismissed = device?.getItem('roscommon.ux.hole1TipDismissed.v1') === '1'; } catch {}
    const showTip = !tipDismissed && n() === 1 && focusPlan && !counting() && !book.isEditing && !firstShotPanel && !modelOpen && !atGround && !focusViewsOpen && !mark && !sheetOpen();
    h1Tip.hidden = !showTip;
    if (showTip && !h1Tip.dataset.wired) {
      h1Tip.dataset.wired = '1';
      const dismissTip = () => {
        try { device?.setItem('roscommon.ux.hole1TipDismissed.v1', '1'); } catch {}
        h1Tip.hidden = true;
      };
      $('hole1TipClose')?.addEventListener('click', dismissTip);
      $('focusViews')?.addEventListener('click', dismissTip, {once:true});
    }
  }
  const standaloneSpread = openingLayoutHole() && !modelOpen && !inspecting;
  const info = targetInfo(currentSignal, standaloneSpread);
  const terrainViewpoint = navigationReady && liveTerrain && !modelOpen && !counting();
  $('quickOrigin').hidden = !navigationReady || counting() || (!atGround && !inspecting && !terrainViewpoint);
  if (mappedTerrain) {
    const choosingViewpoint = previewSession && pending?.type === 'viewpoint' && !pending.fromTerrain;
    const selected = rangefinderActive() ? '' : atGround ? 'quickGround' : liveTerrain || modelOpen ? 'quick3d' : 'quickPlan';
    for (const id of ['quickPlan','quick3d','quickGround']) {
      if (!$(id)) continue;
      $(id).setAttribute('aria-pressed', String(id === selected));
      $(id).disabled = !navigationReady && !(choosingViewpoint && id !== 'quickGround');
    }
    const groundLabel = !mark || atGround ? 'Ground view' : 'Ground view from playing position';
    $('quickGround').setAttribute('aria-label', groundLabel);
    $('quickGround').title = groundLabel;
    $('viewpointPin').hidden = !(previewSession && atGround);
    if (atGround && groundView.fromTerrain) $('quickOriginLabel').textContent = 'Back to 3D';
    else if (terrainViewpoint) $('quickOriginLabel').textContent = 'Drop a viewpoint';
    else if (previewSession && atGround) $('quickOriginLabel').textContent = 'Choose viewpoint';
    else if (inspecting) $('quickOriginLabel').textContent = currentSignal.point ? (hasPlayViews(n()) && casual() ? 'Back to my ball' : 'Back to ball') : 'Back to hole';
    else if (atGround) {
      const origin = ballViewOrigin();
      const away = origin && (groundView.label !== origin.caption || !isSame(groundView.point, origin.point));
      $('quickOriginLabel').textContent = away ? origin.label : 'Drop a viewpoint';
    }
  }
  // Hole 12: "Drop a viewpoint" stays in Map tools, not as a pill over the map.
  // In Ground View with a manual target drawer active, "At my ball" already sits in the drawer footer.
  const groundTargetDrawerActive = atGround && !previewSession && $('playPage').classList.contains('map-focus') && !!mark && !wetGroundTarget(mark);
  if ((hasPlayViews(n()) && casual() && $('quickOriginLabel').textContent === 'Drop a viewpoint') || groundTargetDrawerActive) $('quickOrigin').hidden = true;
  $('groundCaption').hidden = !atGround;
  const trialRound = hasPlayViews(n()) && casual() && !savedHole && !pending &&
    !previewSession && !fairway && !firstShotPanel && !planOpen && !book.isEditing && !askNextTee();
  const twelfthUi = trialRound && caddieOn();
  if (atGround) renderGroundCard(currentSignal, mark, info, twelfthUi);
  else groundCardState = null;
  syncModel(modelOpen ? firstCamera.slice(6) : '');
  renderRangefinderStage(sig);
  // One slot above the bar, in order: the next-tee question first, then the shot card.
  if (live && askNextTee() && $('undoBar').querySelector('.shot-card, .shot-line')) hideBar();
  // These are the two legs of the ball's shot, even when looking from the mark.
  const t = mark, chips = [];
  const showTarget = !previewSession && !fairway && !firstShotPanel && t && !pending && !plan && !book.isEditing && !askNextTee();
  const compactPlanTarget = showTarget && !modelOpen && ['map','satellite'].includes(shownView);
  const trialSurface = trialRound && !modelOpen && !inspecting;
  const trialCard = !atGround && !inspecting && (twelfthUi || (trialSurface && showTarget)) ?
    twelfthCard(sig, advice, info, showTarget) : null;
  const weakTarget = trialSurface && sig.kind === 'weak';
  // A mark in water has no club or spread of its own. A separate dry Caddie aim still works.
  const unavailableAim = !!(trialCard?.message || weakTarget || (trialCard?.inWater && !dryFrontNineAim(advice)));
  const firstLook = trialSurface && twelfthUi && !!advice && !unavailableAim;
  const showAimLine = firstLook && !aimLineHidden();
  const autoSpread = firstLook && !t && !weakTarget ? automaticCaddieSpread(advice) : null;
  const targetSpread = trialSurface && showTarget && twelfthUi && !unavailableAim && !trialCard?.inWater ? info[0]?.pattern : null;
  const mapSpread = targetSpread || autoSpread;
  const spreadShown = standaloneSpread ? openingDispersionShown() : targetSpread ? targetSpread.visible : prefs.hole4CaddieSpread !== false;
  const spreadButton = standaloneSpread ? dispersionSwitch(mapSpread, targetSpread ? info[0].clubName || info[0].club :
    advice?.club?.label || clubWords(advice?.club?.name || ''), spreadShown, focusPlan && firstLook,
    targetSpread ? 'Your target' : advice?.personal ? 'Your plan' : 'Caddie aim',
    targetSpread ? info[0].club : advice?.club?.name) : spreadControl(autoSpread);
  let trialPanel = '';
  if (trialCard?.message || (modelOpen && trialCard)) {
    trialPanel = caddieCardHtml(trialCard);
  } else if (trialSurface && showTarget) {
    const paused = weakTarget ? 'GPS weak' + (sig.age != null ? ' · last fix ' + agoText(sig.age) : ' · using last fix') : '';
    trialPanel = compactTargetHtml(stripLegs(info), {unit, clear:'data-map="cleartarget"', labelTarget:focusPlan,
      warning:trialCard?.inWater ? trialCard.line3 : '', paused, compareTargetClubs:hasClubPatterns(n()) && twelfthUi && playsEnabled() && !weakTarget,
      // 42.0.9 (item 5): the wind across his own line to the target, under the strip.
      cross:targetCross(t, playsOrigin(sig) || sig.point || d.tee)});
  } else if (weakTarget && trialCard) {
    trialPanel = caddieCardHtml({...trialCard, why:''});
  }
  // Release 39.9.32: in the course layout there is one strip at a time. Your own target takes Caddie's place and keeps Why?.
  const shortClub = name => String(name || '').replace(/^(\d+) degree wedge$/i, '$1° wedge');
  const compactChipName = name => String(name || '').replace(/^Driver$/i, 'Driver').replace(/^(\d+) degree wedge$/i, '$1°');
  const ownStrip = focusPlan && firstLook && trialSurface && showTarget && !markOnAim(advice) && !!trialPanel && trialPanel.includes('class="ts-clear"');
  // Release 3 item 12 (J13-1, J13-2): a new target first asks its one question in the strip: Aim here | Back to Caddie's, or,
  // past what the club does, Aim at 226 | Keep 250. Once answered, today's target drawer (legs, Why?, Line and Spread).
  const ownAsk = ownStrip && casual() && caddieOn() && !dragging ? ownTargetAsk(info, advice) : '';
  if (ownAsk) trialPanel = ownAsk;
  else if (ownStrip) {
    const spreadAction = standaloneSpread ? 'dispersion' : targetSpread ? 'targetpattern' : 'caddiespread';
    const targetSpreadClub = targetSpread ? (info[0]?.club || info[0]?.clubName || '') : (advice?.club?.label || advice?.club?.name || '');
    const targetExpandSvg = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + (caddieDrawerExpanded ? 'M4 6.5l4 4 4-4' : 'M4 9.5l4-4 4 4') + '"/></svg>';
    const targetToolsFooter = '<div class="decade-strip-tools">' +
      '<div class="decade-tool-pills" role="group" aria-label="Shot overlays">' +
        '<button type="button" class="decade-pill" data-map="aimline" aria-pressed="' + String(showAimLine) + '">Line <span>' + (showAimLine ? 'On' : 'Off') + '</span></button>' +
        (mapSpread ? '<button type="button" class="decade-pill" data-map="' + spreadAction + '" aria-pressed="' + String(spreadShown) + '">Spread <span>' + (spreadShown ? 'On' + (targetSpreadClub ? ' · ' + esc(compactChipName(targetSpreadClub)) : '') : 'Off') + '</span></button>' : '') +
      '</div>' +
      '<button type="button" class="decade-why-btn" data-map="aimwhy" aria-label="' + (trialCard?.inWater ? 'Why this Caddie aim?' : 'Compare with Caddie aim') + '" aria-haspopup="dialog">Why?</button>' +
    '</div>';
    const compactTargetBar = trialPanel.replace(
      '<button type="button" class="ts-clear"',
      '<button type="button" class="decade-inline-why" data-map="aimwhy" aria-label="' + (trialCard?.inWater ? 'Why this Caddie aim?' : 'Compare with Caddie aim') + '" aria-haspopup="dialog">Why?</button>' +
      '<button type="button" class="decade-expand-btn" data-decade-expand="1" aria-expanded="' + String(caddieDrawerExpanded) + '" aria-label="' + (caddieDrawerExpanded ? 'Collapse overlays' : 'Show Line and Spread') + '">' + targetExpandSvg + '</button>' +
      '<button type="button" class="ts-clear"'
    );
    trialPanel = '<div class="decade-strip-wrap target-drawer-wrap">' +
      '<div class="decade-strip target-drawer' + (caddieDrawerExpanded ? '' : ' is-compact') + '">' +
        (caddieDrawerExpanded ? trialPanel + targetToolsFooter : compactTargetBar) +
      '</div></div>';
  }
  // Release 2 item 4 (J3-1): at "Caddie as well" a casual hole always shows one line above the dock, "Caddie suggests Driver,
  // left of the bunker", with Why?. Line and Spread moved: the aim line to Why, "Where my shots finish" to the View sheet.
  // It is not drawn while a strip shows (REVISION 2 rule 1).
  const stripShowing = !$('undoBar').hidden && !$('undoBar').classList.contains('in-sheet');
  // 42.0.9 (item 1(b)): while the plan's inputs are still arriving the caddie line holds its seat and says so, with no club.
  const planWaiting = trialSurface && twelfthUi && adv?.silent === 'ground' && !showTarget && !trialPanel;
  const aimRow = planWaiting && focusPlan && !stripShowing ? caddieLineHtml({waiting:true}) :
    !firstLook || ownStrip || (focusPlan && stripShowing) ? '' : focusPlan ? caddieLineHtml({club:advice.club.label && advice.club.label !== advice.club.name ? advice.club.label : clubWords(advice.club.name),
    aim:advice.aimText || '', personal:advice.personal, sample:advice.club.source === 'sample', aligned:markOnAim(advice),
    // 42.0.9 (item 5): "Allow for crosswind · from the right" under the club (the wind across the Caddie's own line).
    cross:adviceCross(advice),
    // 42.0.9 (item 4): a club whose distance rests on few confirmed shots is marked under it, short: "Distance from 2 shots"
    // (with its name, "2-iron · distance from 2 shots", where the line names several clubs, as Why? does).
    // 42.0.10 (item 3): a provisional pick says so in the same place ("Provisional · distance from 2 shots"; basis.provisional).
    basis:caddieBasisLine(advice),
    // 42.0.7 (item 10, package B's caddie): "You're between clubs" when the plays-like distance falls in a gap in his Bag.
    // Caddie only (casual, "Caddie as well"); never his own choice; never in competition (Caddie does not run there).
    between:!advice.personal && advice.between ? advice.between : null,
    // Release 3 item 12 (J13-8): where the caddie plans the hole in legs, the line is the plan ("Driver, 7 iron, sand wedge").
    // A three-shot plan or longer (J13-8 draws a par 5); a two-shot hole keeps "Caddie suggests Driver, middle of the fairway".
    plan:caddieLegs().legs.length >= 2 && !advice.personal ? [advice.club.label && advice.club.label !== advice.club.name ? advice.club.label : clubWords(advice.club.name),
      ...caddieLegs().legs.map(l => clubWords(l.club?.name || ''))].filter(Boolean) : null}) : caddieAimRow({aligned:markOnAim(advice), expanded:showAimLine,
    club:shortClub(advice.club.label || clubWords(advice.club.name)), toggleAligned:true, compact:true, suggestedLine:focusPlan,
    strip:focusPlan, personal:advice.personal, sample:advice.club.source === 'sample', aim:aimWords(advice), extra:focusPlan ? spreadButton : '',
    cross:adviceCross(advice)});
  const targetAids = '';
  // Release 2 item 5: on the course layout "Where my shots finish" is in the View sheet, not on the map.
  const looseSpread = ownStrip || focusPlan ? '' : spreadButton;
  const flying = hole1Flyover?.state === 'playing' && hole1Flyover.hole === n();
  const markingLanding = st.kind === 'recorded';
  const holeNum = n();
  const isPar3 = cardHole().par === 3;
  const decadeCarries = caddieOn() ? adviceCarries() : [];
  const hole1RailEligible = hasPlayViews(holeNum) && focusPlan && decadeCarries.length > 1 && !counting() && !book.isEditing && !preview() &&
    (!modelOpen || atGround) && !inspecting && !pending && !firstShotPanel && !holeDone(r) &&
    !flying && !activeTracer;
  const ballNow = validPos(sig.point) && !onGreen(holeNum, sig.point) ? sig.point : null;
  const offTeeOrigin = !r.shots.length ? (ballNow && !onTee(ballNow) ? ballNow : d.tee) : null;
  const approachPin = pinAt() || d.green;
  const approachFrom = !holeDone(r)
    ? (isPar3 && !r.shots.length ? offTeeOrigin : (r.shots.length ? ballNow : null))
    : null;
  const approachActualYd = approachFrom ? distanceYards(holeNum, approachFrom, approachPin) : null;
  const approachDelta = approachFrom ? adjustment(approachFrom, approachPin) : null;
  const approachPlaysYd = approachActualYd != null ? Math.max(0, approachActualYd + (approachDelta?.total || 0)) : null;
  const approachAdviceClub = advice && !advice.silent && advice.club?.name ? advice.club.name : null;
  const approachFlatAdviceClub = approachAdviceClub && typeof caddieMemo.advise === 'function'
    ? (flatAdvice()?.club?.name || approachAdviceClub)
    : null;
  const approachSyncClub = approachFrom
    ? (approachAdviceClub || clubFor(approachPlaysYd, false, approachFrom, approachPin, decadeCarries)?.club || null)
    : null;
  const longestFairwayYd = Math.max(0, ...decadeCarries.filter(c => !/^driver$/i.test(c.name)).map(c => Number(c.playingTotalYd || c.carryYd) || 0));
  const layupNeeded = !!approachFrom && r.shots.length > 0 && approachActualYd != null && (approachActualYd > 245 || (longestFairwayYd > 0 && approachActualYd > longestFairwayYd + 15));
  const syntheticShortAdvice = !!(advice && !advice.silent && advice.kind === 'short' && advice.club?.synthetic);
  const decadeApproachRaw = hole1RailEligible && !markingLanding && !!approachFrom && !layupNeeded && !syntheticShortAdvice ? computeDecadeApproach({
    holeNumber: holeNum,
    from: approachFrom,
    pin: pinAt(),
    carries: decadeCarries,
    mode: decadeApproachMode,
    unit,
    playsYd: approachPlaysYd,
    recommendedClub: approachSyncClub,
    advice: advice && !advice.silent && advice.kind !== 'tee' ? advice : null,
    lie: isPar3 && !r.shots.length ? 'tee' : (onTee(approachFrom) ? 'tee' : nearestLie(approachFrom))
  }) : null;
  const layupCarries = layupNeeded ? decadeCarries.filter(c => !/^driver$/i.test(c.name)) : decadeCarries;
  const teeStrategyFrom = !r.shots.length && !isPar3 ? offTeeOrigin : (layupNeeded ? approachFrom : null);
  const teeWindK = teeStrategyFrom && playsEnabled() ? playsFactor(holeNum, teeStrategyFrom, round.state.wind, true, !layupNeeded) : 0;
  const teePlayedCarries = teeWindK ? asPlayed(layupCarries, teeWindK) : layupCarries;
  const decadeTeeRaw = hole1RailEligible && !markingLanding && !!teeStrategyFrom && !decadeApproachRaw && teePlayedCarries.length ? computeDecadeTee({
    holeNumber: holeNum,
    from: teeStrategyFrom,
    carries: teePlayedCarries,
    selectedClub: decadeClub,
    unit
  }) : null;
  const hasDecadeStrategy = !!(decadeTeeRaw || decadeApproachRaw);
  const hole1CaddieMode = hole1RailEligible && !t && hasDecadeStrategy;
  const groundRailEligible = atGround && focusPlan && !hole1CaddieMode && !counting() && !book.isEditing && !preview() &&
    !inspecting && !pending && !firstShotPanel && !holeDone(r) && caddieOn() && !!groundCardState?.guide?.club;
  const groundCaddieMode = groundRailEligible && !t;
  if (atGround && (hole1CaddieMode || (groundCaddieMode && !caddieDrawerOpen))) $('groundCaption').hidden = true;
  const focusCaddieBtn = $('focusCaddie');
  if (focusCaddieBtn) {
    const activeStrategy = decadeTeeRaw || decadeApproachRaw;
    // Release 2 item 4: no Caddie button on the rail; the caddie line above the dock replaces the drawer. The id stays.
    const showRailCaddie = false;
    focusCaddieBtn.hidden = true;
    if (showRailCaddie) {
      const verdict = activeStrategy?.verdict || 'green';
      const groundClub = groundCardState?.guide?.club;
      const clubTxt = activeStrategy?.clubLabel || (groundClub ? shortClub(groundClub.label || clubWords(groundClub.name)) : advice ? shortClub(advice.club.label || clubWords(advice.club.name)) : 'Plan');
      const caddieActive = !t && caddieDrawerOpen;
      focusCaddieBtn.setAttribute('aria-pressed', String(caddieActive));
      focusCaddieBtn.setAttribute('aria-label', t ? 'Switch to Caddie strategy, ' + clubTxt : (caddieActive ? 'Close' : 'Open') + ' Caddie strategy, ' + clubTxt);
      const dot = focusCaddieBtn.querySelector('.decade-dot');
      if (dot) dot.className = 'decade-dot ' + verdict;
      // The rail button is 64 px wide: long names take the short form the club sheet uses ("3W", "5i", "4H"). Display only.
      if ($('focusCaddieClub')) $('focusCaddieClub').textContent = String(clubTxt || '').replace(/^Driver$/i, 'Driver').replace(/^(\d+)[-\s]*wood$/i, '$1W').replace(/^(\d+)[-\s]*iron$/i, '$1i').replace(/^(\d+)[-\s]*hybrid$/i, '$1H');
    }
  }
  const decadeOpen = hole1CaddieMode && !markingLanding && caddieDrawerOpen;
  const decadeTee = decadeOpen && decadeTeeRaw ? {...decadeTeeRaw, showSpread: spreadShown} : null;
  const decadeApproach = decadeOpen && decadeApproachRaw ? {...decadeApproachRaw, showSpread: spreadShown} : null;
  const flagSvg = '<svg class="ts-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 21V3.5"/><path d="m7 3.5 11.5 4L7 11.5Z" fill="currentColor"/><circle cx="7" cy="21" r="1.4" fill="currentColor" stroke="none"/></svg>';
  const closeSvg = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9"/></svg>';
  const decadeLegHtml = ({kind, from, to, driverToo = false, forcedClub = null, forcedPlaysClub = null}) => {
    const actualYd = distanceYards(holeNum, from, to);
    const delta = adjustment(from, to);
    const playsYd = delta ? Math.max(0, actualYd + delta.total) : null;
    const actualNum = num(actualYd);
    const playsNum = playsYd != null ? num(playsYd) : null;
    const stockPick = forcedClub || clubFor(actualYd, driverToo, from, to, decadeCarries)?.club || '';
    const playsPick = forcedPlaysClub || forcedClub || (playsYd != null ? (clubFor(playsYd, driverToo, from, to, decadeCarries)?.club || stockPick) : '');
    const clubChanged = playsNum != null && playsPick && playsPick !== stockPick;
    const ico = kind === 'flag' ? flagSvg : targetCrosshair;
    const stockChip = stockPick ? '<span class="ts-club">' + esc(compactChipName(stockPick)) + '</span>' : '';
    const playsChip = clubChanged ? '<span class="ts-club ts-adjusted-club">' + esc(compactChipName(playsPick)) + '</span>' : '';
    return '<div class="ts-leg"><span class="ts-face">' + ico +
      '<span class="ts-dist">' + esc(actualNum) + '<small>' + esc(unit) + '</small></span>' + stockChip +
      (playsNum != null ? '<span class="ts-plays">plays <b>' + esc(playsNum) + '</b></span>' : '') +
      playsChip + '</span></div>';
  };
  const decadeApproachRowHtml = (from, app) => {
    const targetPt = app.activeMode === 'pin' && !app.shortOfGreen ? app.pin : app.centre;
    const actualYd = distanceYards(holeNum, from, targetPt);
    const delta = adjustment(from, targetPt);
    const playsYd = delta ? Math.max(0, actualYd + delta.total) : null;
    const actualNum = num(actualYd);
    const playsNum = playsYd != null ? num(playsYd) : null;
    const stockPick = approachFlatAdviceClub || clubFor(actualYd, false, from, targetPt, decadeCarries)?.club || approachSyncClub || '';
    const playsPick = approachSyncClub || (playsYd != null ? (clubFor(playsYd, false, from, targetPt, decadeCarries)?.club || stockPick) : stockPick);
    const distChanged = playsNum != null && playsNum !== actualNum;
    const clubChanged = playsNum != null && playsPick && playsPick !== stockPick;
    const parts = [];
    if (delta) {
      const steps = weatherSteps(actualYd, delta);
      const s = steps.slope || 0, w = steps.wind || 0, tp = steps.temperature || 0;
      const compact = [s, w, tp].filter(Boolean).length >= 3;
      const u = compact ? '' : ' ' + unit;
      if (s) parts.push((s > 0 ? '+' : '') + s + u + ' slope');
      if (w) parts.push((w > 0 ? '+' : '') + w + u + ' wind');
      if (tp) parts.push((tp > 0 ? '+' : '') + tp + u + ' temp');
    }
    const shortTargetWord = app.shortRef === 'front' ? 'front edge' : (app.shortRef === 'pin' ? 'pin' : 'middle');
    const factorLine = app.shortOfGreen && app.shortByYd
      ? 'About ' + fmt(app.shortByYd) + ' short of ' + shortTargetWord
      : (!delta ? 'Plays-like off' : parts.length ? parts.join(' · ') : 'Level · calm');
    const targetTag = app.shortOfGreen ? 'Landing · Short' : (app.activeMode === 'pin' ? 'Actual · Pin' : 'Actual · Aim');
    const stockChip = stockPick ? '<span class="ts-club">' + esc(compactChipName(stockPick)) + '</span>' : '';
    const playsChip = playsPick ? '<span class="ts-club' + (clubChanged ? ' ts-adjusted-club' : '') + '">' + esc(compactChipName(playsPick)) + '</span>' : '';
    return '<div class="ts-leg decade-approach-col">' +
        '<span class="dac-eyebrow">' + (app.activeMode === 'pin' ? flagSvg : targetCrosshair) + esc(targetTag) + '</span>' +
        '<span class="dac-main"><span class="ts-dist">' + esc(actualNum) + '<small>' + esc(unit) + '</small></span>' + stockChip + '</span>' +
      '</div>' +
      '<div class="ts-leg decade-approach-col dac-plays">' +
        '<span class="dac-eyebrow">Plays like</span>' +
        (playsNum != null
          ? '<span class="dac-main"><span class="ts-dist' + (distChanged ? ' is-changed' : '') + '">' + esc(playsNum) + '<small>' + esc(unit) + '</small></span>' + playsChip + '</span>'
          : '<span class="dac-main"><span class="ts-dist dac-off">Off</span></span>') +
        '<span class="dac-factors">' + esc(factorLine) + '</span>' +
      '</div>';
  };
  const activeDecadeClubLabel = decadeTee?.clubLabel || decadeApproach?.clubLabel || (advice ? shortClub(advice.club.label || clubWords(advice.club.name)) : '');
  const groundLineActive = !aimLineHidden();
  const decadeToolsFooter = '<div class="decade-strip-tools">' +
    '<div class="decade-tool-pills" role="group" aria-label="Shot overlays">' +
      '<button type="button" class="decade-pill" data-map="aimline" aria-pressed="' + String(atGround ? groundLineActive : showAimLine) + '">' + (atGround ? 'Arc' : 'Line') + ' <span>' + ((atGround ? groundLineActive : showAimLine) ? 'On' : 'Off') + '</span></button>' +
      (atGround ? '' : '<button type="button" class="decade-pill" data-map="dispersion" aria-pressed="' + String(spreadShown) + '">Spread <span>' + (spreadShown ? 'On' + (activeDecadeClubLabel ? ' · ' + esc(compactChipName(activeDecadeClubLabel)) : '') : 'Off') + '</span></button>') +
    '</div>' +
    (advice ? '<button type="button" class="decade-why-btn" data-map="aimwhy">Why?</button>' : '') +
  '</div>';
  const teeRoomWord = decadeTee ? (decadeTee.verdict === 'green' ? 'Safe' : decadeTee.verdict === 'amber' ? 'Tight' : 'Risky') : '';
  const approachShortCue = decadeApproach
    ? (decadeApproach.activeMode === 'pin'
      ? (decadeApproach.shortOfGreen ? 'Short of pin' : 'At pin')
      : decadeApproach.summaryLine.replace(/^[^·]+·\s*/, '').replace(/^Aim\s+/i, '').replace(/\s+of (pin|centre)$/, ''))
    : '';
  const approachActiveStats = decadeApproach
    ? (decadeApproach.activeMode === 'pin' ? decadeApproach.pinStats : decadeApproach.decadeStats)
    : null;
  const approachNoteText = decadeApproach
    ? (approachShortCue === 'At pin' && decadeApproach.verdict === 'red'
      ? 'At pin · Play safe · ' + approachActiveStats.girPct + '% green'
      : approachShortCue + ' · ' + approachActiveStats.girPct + '% green')
    : '';
  const decadeExpandSvg = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + (caddieDrawerExpanded ? 'M4 6.5l4 4 4-4' : 'M4 9.5l4-4 4 4') + '"/></svg>';
  const decadeExpandBtn = '<button type="button" class="decade-expand-btn" data-decade-expand="1" aria-expanded="' + String(caddieDrawerExpanded) + '" aria-label="' + (caddieDrawerExpanded ? 'Collapse Caddie controls' : 'Compare clubs and overlays') + '">' + decadeExpandSvg + '</button>';
  const decadeInlineWhy = !caddieDrawerExpanded && advice ? '<button type="button" class="decade-inline-why" data-map="aimwhy">Why?</button>' : '';
  const decadeBarHtml = decadeTee
    ? '<div class="decade-strip-wrap">' +
      '<div class="decade-strip' + (caddieDrawerExpanded ? '' : ' is-compact') + '" role="region" aria-label="Caddie tee strategy">' +
        (caddieDrawerExpanded ? '<div class="decade-strip-top">' +
          '<span class="decade-strip-note"><i class="decade-dot ' + decadeTee.verdict + '" aria-hidden="true"></i>' + esc(decadeTee.corridorWidthText + ' playable width · ' + teeRoomWord) + '</span>' +
          '<div class="decade-strip-seg" role="group" aria-label="Compare tee clubs">' + decadeTee.clubs.map(c =>
            '<button type="button" data-decade-club="' + esc(c.name) + '" aria-pressed="' + String(c.active) + '"><i class="decade-dot ' + c.verdict + '" aria-hidden="true"></i>' + esc(compactChipName(c.label)) + '</button>'
          ).join('') + '</div>' +
        '</div>' : '') +
        '<div class="decade-strip-row">' +
          decadeLegHtml({kind: 'target', from: decadeTee.from || d.tee, to: decadeTee.centre, driverToo: !r.shots.length, forcedClub: decadeTee.clubLabel}) +
          decadeLegHtml({kind: 'flag', from: decadeTee.centre, to: pinAt() || d.green, driverToo: false}) +
          decadeInlineWhy +
          decadeExpandBtn +
          '<button type="button" class="ts-clear" data-decade-close="1" aria-label="Close Caddie strategy">' + closeSvg + '</button>' +
        '</div>' +
        (caddieDrawerExpanded ? decadeToolsFooter : '') +
      '</div></div>'
    : decadeApproach
    ? '<div class="decade-strip-wrap">' +
      '<div class="decade-strip' + (caddieDrawerExpanded ? '' : ' is-compact') + '" role="region" aria-label="Caddie approach strategy">' +
        (caddieDrawerExpanded ? '<div class="decade-strip-top">' +
          '<span class="decade-strip-note"><i class="decade-dot ' + decadeApproach.verdict + '" aria-hidden="true"></i>' + esc(approachNoteText) + '</span>' +
          '<div class="decade-strip-seg" role="group" aria-label="Compare approach targets">' +
            '<button type="button" data-decade-approach="decade" aria-pressed="' + String(decadeApproach.activeMode === 'decade') + '"><i class="decade-dot ' + decadeApproach.decadeStats.verdict + '" aria-hidden="true"></i>Smart aim</button>' +
            '<button type="button" data-decade-approach="pin" aria-pressed="' + String(decadeApproach.activeMode === 'pin') + '"><i class="decade-dot ' + decadeApproach.pinStats.verdict + '" aria-hidden="true"></i>Pin</button>' +
          '</div>' +
        '</div>' : '') +
        '<div class="decade-strip-row">' +
          decadeApproachRowHtml(approachFrom, decadeApproach) +
          decadeInlineWhy +
          decadeExpandBtn +
          '<button type="button" class="ts-clear" data-decade-close="1" aria-label="Close Caddie strategy">' + closeSvg + '</button>' +
        '</div>' +
        (caddieDrawerExpanded ? decadeToolsFooter : '') +
      '</div></div>'
    : '';
  // Release 2 item 4: the caddie line shows unless the decade strategy drawer itself is open (no rail button opens it now).
  const shownAimRow = decadeBarHtml ? '' : aimRow;
  const planLine = shownAimRow.includes('data-plan');
  const shownLooseSpread = hole1CaddieMode ? '' : looseSpread;
  // Release 3 item 6 (J8-2, D7): essentials for every course round with tracking off (competition score-only too): bigger
  // numbers, the score tiles in the strip slot, a dock of Home and Card. Once the hole is saved the gold button is back
  // (Next hole / End round).
  // 42.0.7 (item 7): while he places his ball by hand the score tiles give way, so the map's "Tap where your ball is" and its
  // Cancel are in view; they come back when the ball is placed or he cancels.
  const essentials = essentialsOn(), qsAll = essentials ? quickScorePanel() : '', qsPanel = pending?.type === 'place' ? '' : qsAll;
  $('playPage').toggleAttribute('data-essentials', essentials);
  $('playPage').toggleAttribute('data-qs', !!qsAll);
  $('playPage').toggleAttribute('data-placing', !!qsAll && !qsPanel);
  if ($('focusSay')) $('focusSay').hidden = true;
  const cards = $('mapCards');
  const focused = cards.contains(document.activeElement) ? document.activeElement : null;
  const priorScroll = cards.querySelector('.sr-rows, .sr-clubs')?.scrollTop || 0;
  document.body.classList.toggle('h12-ui', hasPlayViews(n()) && casual());
  document.body.classList.toggle('h12-weak', hasPlayViews(n()) && casual() && sig.kind === 'weak' && !!sig.point);
  // J10-6: with location off the two ways back take the strip slot (the caddie line waits until there is a ball to plan from).
  const locOffCard = !qsPanel && st.quiet && locationOff(sig) && !firstShotPanel && !atGround && !inspecting && !pending;
  cards.innerHTML = qsPanel ? qsPanel : qsAll ? '' : locOffCard ? locationOffCardHtml() : firstShotPanel && !atGround && !pending ? shotReviewHtml(r, puttsLabel) : atGround ? (hole1CaddieMode ? decadeBarHtml : '') : inspecting ? '' :
    decadeBarHtml + targetAids + shownLooseSpread + shownAimRow + (trialPanel || (showTarget ? targetStripHtml(stripLegs(info), {unit, clear:'data-map="cleartarget"'}) :
      firstLook ? '' : mapCard(sig, st, liveTerrain, advice)));
  if (atGround) {
    const activeDec = decadeTee || decadeApproach;
    const gFrom = groundView?.point || (approachFrom || d.tee);
    const gGoal = pinAt() || d.green;
    const standingAtMark = !!t && (isSame(gFrom, t) || (info[0]?.reach?.point && isSame(gFrom, info[0].reach.point)));
    const manualTargetArc = !!t && !standingAtMark && !wetGroundTarget(t);
    const gTo = manualTargetArc ? (info[0]?.reach?.point || t) : (activeDec?.centre || groundCardState?.guide?.centre || null);
    const showArcNow = (manualTargetArc || (hole1CaddieMode && decadeOpen) || (groundCaddieMode && caddieDrawerOpen)) && !aimLineHidden() && !!gTo;
    const aimClubLbl = manualTargetArc
      ? (info[0]?.club || info[0]?.clubName || '')
      : (activeDec?.clubLabel || (groundCardState?.guide?.club ? shortClub(groundCardState.guide.club.label || clubWords(groundCardState.guide.club.name)) : ''));
    const aimDistYd = gTo ? distanceYards(n(), gFrom, gTo) : null;
    const aimBadge = showArcNow && aimDistYd != null
      ? {label: num(aimDistYd) + ' ' + unit + (aimClubLbl ? ' · ' + compactChipName(aimClubLbl) : ''), verdict: manualTargetArc ? 'green' : (activeDec?.verdict || 'green'), point: gTo}
      : null;
    const originVisible = !$('quickOrigin').hidden;
    const gPl = playsLike(n(), gFrom, wind(), gGoal);
    const gSlope = gPl?.known ? weatherSteps(distanceYards(n(), gFrom, gGoal), gPl).slope : null;
    const elevLabel = originVisible ? '' : Number.isFinite(gSlope)
      ? (gSlope < 0 ? '↘ ' + gSlope + ' ' + unit + ' downhill' : gSlope > 0 ? '↗ +' + gSlope + ' ' + unit + ' uphill' : '→ Level to green')
      : null;
    groundVisualState = {
      sky: groundSkyMode(),
      hazards: groundHorizonHazards(d, gFrom, gGoal),
      aimBadge,
      elevLabel,
      groundLine: showArcNow ? {from: gFrom, to: gTo, colour: manualTargetArc ? '#d8f5f3' : '#f6ecd0', endRing: true, ringColour: manualTargetArc ? '#9be8e4' : '#ffdb70'} : null
    };
    if (model && modelPreset === 'ground') {
      model.setGroundContext?.({sky: groundVisualState.sky, hazards: groundVisualState.hazards, aimBadge: groundVisualState.aimBadge, elevLabel: groundVisualState.elevLabel});
      model.setGroundAimLine(groundVisualState.groundLine);
    }
  } else {
    groundVisualState = null;
  }
  fitTargetStrip(cards.querySelector('.target-strip'));
  // Release 3 item 12 (J13-8): the strip on screen reads "Caddie's plan" (casual, "Caddie as well" only). Then, and only then,
  // the plan's aim ring and legs are drawn on the map, also on the holes whose caddie view is otherwise folded away.
  const planShown = planLine && casual() && caddieOn() && !counting() && !!cards.querySelector('.caddie-line[data-plan]');
  const reviewList = cards.querySelector('.sr-rows, .sr-clubs');
  if (reviewList) reviewList.scrollTop = priorScroll;
  if (focused?.dataset.shotAction && firstShotPanel) focusShotPanel(focused.dataset.shotAction, focused.dataset.value);
  else if (focused) {
    const replacement = focused.isConnected ? focused : Array.from(cards.querySelectorAll('[data-map]')).find(el => el.dataset.map === focused.dataset.map);
    if (replacement && !replacement.closest('[hidden]') && replacement.offsetWidth) replacement.focus({preventScroll:true});
  }
  // Caddie's strip, under the top bar. With Caddie on it also says when the fix is too poor to plan from.
  // Release 38: with a plan to show and the map on screen, its words sit on the line and the strip is not drawn.
  // The strip stays for what is not a plan (no GPS fix, no carries) and over the 3D camera views, which cover the map.
  const planOnLine = !!advice && !modelOpen && !firstShotPanel;
  const comparison = $('planMarkStrategy');
  comparison.hidden = firstLook || !!trialPanel || !(compactPlanTarget && planOnLine);
  if (!comparison.hidden) {
    const baseline = advice.personal ? caddieMemo.recommended.a : advice;
    const price = markPrice(baseline);
    const text = markOnAim(baseline) ? 'On Caddie aim' : price == null ? 'Caddie: ' + baseline.club.name :
      Math.abs(price) < .05 ? 'On par with plan' : priceText(price);
    comparison.firstElementChild.textContent = text;
    comparison.setAttribute('aria-label', text + '. Open Caddie’s plan');
  }
  const caddieStrip = fairway || atGround || firstShotPanel || planOnLine || trialPanel || (showTarget && adv?.silent === 'fix') ? '' : caddieStripHtml(adv, sig);
  $('caddieStrip').hidden = !caddieStrip; $('caddieStrip').className = 'caddie-strip' + (adv?.silent === 'fix' ? ' sand' : adv?.silent === 'carries' ? ' muted-strip' : '');
  if (caddieStrip) {
    $('caddieStrip').innerHTML = caddieStrip;
    $('caddieStrip').setAttribute('aria-label', adv?.silent === 'carries' ? 'Open Bag to add carry distances' : $('caddieStrip').textContent);
  }
  // GPS weak is a thin strip under the top bar, so nothing covers the ball. With Caddie on, Caddie's strip says it instead.
  const weakStrip = live && sig.kind === 'weak' && !caddieStrip && !(weakTarget && trialPanel) && pending?.type !== 'place';
  $('gpsStrip').hidden = !weakStrip;
  if (weakStrip) $('gpsStrip').innerHTML = '<i class="hud-dot" aria-hidden="true"></i>' + (sig.point && sig.age != null ? 'GPS weak · numbers from your last fix, ' + agoText(sig.age) : 'GPS weak · waiting for a usable location');
  // The chips: one row above the bar. Each is a switch or a way in, never a card.
  const showSwitches = !previewSession && !fairway && !firstShotPanel && !pending && !plan && !modelOpen;
  if (showSwitches && $('liveViewTools').hidden) {
    // Holes with a Plan-only toolbar keep their aid switches on the map.
    if (caddieAvailable() && live) chips.unshift('<button type="button" id="caddieSwitch" class="chip dark plays-chip caddie-chip" data-map="caddie" role="switch" aria-checked="' + caddieOn() + '">' + (caddieOn() ? icon('check') : '') + 'Caddie</button>');
    if (playsAvailable()) chips.push('<button type="button" id="proSwitch" class="chip dark plays-chip" data-map="plays" role="switch" aria-checked="' + (playsEnabled()) + '">' + (playsEnabled() ? icon('check') : '') + 'Plays-like</button>');
  }
  if (showSwitches && !showTarget) {
    // Keep setup and practice actions outside the selected target.
    // Hole 12 keeps the map clear: marking the tee stays in Round settings, Course setup.
    if (teeOffer(sig) && !(hasPlayViews(n()) && casual())) chips.push('<button type="button" class="chip dark" data-map="mark">Save ' + teeLabel().toLowerCase() + ' spot</button>');
    if (!mappedTerrain && casual() && live && !bag.carries().length) {
      const carryCopy = bag.seedState?.().sample ? 'Enter my carries ' : 'Add your carries for club advice ';
      chips.push('<button type="button" class="chip dark" data-map="bag">' + carryCopy + icon('chevron') + '</button>');
    }
    if (sig.kind === 'placed' && firstLook && !savedHole && !(hasPlayViews(n()) && focusPlan)) {
      chips.push('<button type="button" class="chip dark" data-map="place">Move ball</button>');
      chips.push('<button type="button" class="chip dark" data-map="gps">Use GPS now</button>');
    }
    if (sig.kind === 'practice' && !practiceStrokeInPlay()) {
      const sample = nextStep();
      if (sample) {
        const guidedPractice = casual();
        const label = guidedPractice ? (bag.carries().length ? 'Move ball' : sampleMoveLabel(sample)) : 'Move';
        chips.push('<button type="button" class="chip dark" data-map="walk">' + label + ' ' + icon('right') + '</button>');
      }
    }
  }
  if (plan?.boundary) chips.push('<span class="chip dark dashed">Boundary: ' + (plan.boundary.tag === 'moved' ? 'moved by you' : 'guessed') + '</span>');
  const focusedSwitch = document.activeElement?.closest('#mapTop [role=switch]')?.id;
  $('mapTop').innerHTML = chips.join('');
  if (focusedSwitch) $(focusedSwitch)?.focus({preventScroll:true});
  document.body.style.setProperty('--chips-h', $('mapTop').querySelector('.chip') ? $('mapTop').offsetHeight + 6 + 'px' : '0px');
  const cardsH = $('mapCards').offsetHeight + ($('mapTop').querySelector('.chip') ? $('mapTop').offsetHeight : 0);
  const receiptH = showShots && !$('undoBar').hidden && !$('undoBar').classList.contains('in-sheet') ? $('undoBar').offsetHeight + 8 : 0;
  const promptH = !placingShot && pending?.type === 'place' ? Math.max(76, $('mapPrompt').offsetHeight + 16) : 0;
  const mapInset = cardsH + receiptH + promptH;
  if (showTarget || firstLook) document.body.style.setProperty('--landing-panel-h', cardsH + 'px');
  const targetContext = fairway || inspecting || firstShotPanel ? null : targetStroke(currentSignal);
  const hideGuide = savedHole || targetContext === null || r.shots.length > 0;
  const line = hideGuide || (firstLook && showAimLine && !t) ? 'none' : fromTee ? 'dotted' : !sig.point ? 'none' : sig.kind === 'weak' || sig.kind === 'updating' ? 'dotted' : 'solid';
  const {position:mapPosition, ball:mapBall} = playMapBall(sig, {savedHole, viewpoint, fromTee, tee:d.tee});
  // The Ground model overlays the mounted terrain. Keep its fit and camera in
  // place throughout the pick and the visit, including landmark-focused views.
  const choosingViewpoint = pending?.type === 'viewpoint';
  const viewpointFrame = (choosingViewpoint ? pending.fromTerrain : atGround && groundView.fromTerrain)?.frame;
  const planLabel = club => (compactTeePlan ? fmt(club.plan) : club.plan) + ' ' + club.label;
  // The full-screen hole renderer owns Play while the legacy page is
  // invisible. Keep the underlying HUD updated, but only allocate the
  // second map for a visible task, correction, edit or fallback.
  const primaryMap = firstScreenState().eligible && !mapTask91 && !firstScreen.mapUnavailable &&
    !pending && !planOpen && !firstShotPanel;
  if (primaryMap || route !== 'play') {
    if ($('courseMap').querySelector('canvas')) leavePlayMaps($('courseMap'));
  } else renderMap($('courseMap'), {hole: n(), mode: shownView, focusPlan, compactCredits:hasPlayViews(n()) && !modelOpen, choosingViewpoint, onOpenGreen:wetScreen() ? null : greenFlagAction(), onOpenPlan: () => openWhy(), camera:mappedCamera, selectedFeature, relief:terrainHeight(), unit, pin: pinAt(), position: compactTeePlan ? planOrigin.point : mapPosition, bottomInset: compactTeePlan ? 10 : decadeOpen ? mapInset + 10 : Math.max(focusPlan ? 96 : 22, mapInset ? mapInset + (focusPlan ? 28 : 30) : 0), topInset: caddieStrip ? 72 : strip ? 30 : 0,
    teeMarker:canMoveRoundTee() && !pending && !planOpen && !inspecting && !firstShotPanel && !modelOpen && shownView !== '3d'
      ? {point:d.tee, colour:activeTee(), label:roundTeeLabel(), hideCaption: hasPlayViews(n()) && focusPlan && !$('hudLocation').hidden, onOpen:openRoundTeeEditor,
         onMove:(point, opener) => openRoundTeeEditor(opener, point)} : null,
    ball: mapBall, ballTag: fromTee ? mapTeeLabel() : sig.kind === 'weak' && sig.age != null ? 'Last fix · ' + agoText(sig.age) : null,
    line: flying ? 'none' : line, lineTag: solid && !arcs.length && !plan && !onTee(sig.point) && nearestLie(sig.point) !== 'green' ? (sig.kind === 'fair' ? 'about ' : '') + toCentre + ' to the ' + goalWord() : null,
    // Release 3 item 4 (wet screen): buttons only; a stray drop on the map opens nothing.
    onWater: !wetScreen() && !pending && !planOpen && !firstShotPanel && !modelOpen && !savedHole && !book.isEditing && (['map','satellite'].includes(shownView) || (hasPlayViews(n()) && shownView.startsWith('lidar'))) ? openWaterDistance : null,
    hazards: prefs.hazards !== false && !fairway && (solid || fromTee || !!previewSession), hazardOrigin: inspecting ? viewpoint.point : previewSession ? d.tee : null, teeTag: sig.kind === 'practice' ? mapTeeLabel() : null, mapTeeLabel:mapTeeLabel(), rings, arcs,
    plan: plan ? (planOpen === 'other' ? {centre: plan.main.centre, label: planLabel(plan.main), marks: plan.close ? [{point: plan.close.centre, label: planLabel(plan.close) + (plan.close.basis?.few ? ' · ' + plural(plan.close.basis.confirmed || plan.close.basis.unconfirmed || 0, 'shot') : ''), side: -1}] : []} : {centre: plan.main.centre, alongM: plan.main.alongM, acrossM: plan.main.acrossM, ovalLabel: '8 in 10', label: compactTeePlan ? fmt(plan.main.plan) : String(num(plan.main.plan))}) : null,
    target: placingShot || choosingViewpoint || firstShotPanel ? null : t || null,
    targetFrom: playsOrigin(currentSignal) || currentSignal.point || (hasPlayViews(n()) && casual() && currentSignal.kind === 'weak' ? null : d.tee),
    // The line labels are a ruler: distance only. The club is in the strip, so line and strip cannot disagree.
    gainZone: (!counting() && !editingLanding && !modelOpen && !atGround && gainZoneOn && gzData?.unlocked) ? gzData : null,
    decadeTee: editingLanding ? null : decadeTee,
    decadeApproach: editingLanding ? null : decadeApproach,
    shotPattern: (hole1CaddieMode && !decadeOpen) || decadeTee || decadeApproach ? null : (spreadShown ? mapSpread : null),
    targetTags: info.map(leg => ({num:leg.num, sub:leg.sub})), compactTargetTags: true, hideTargetDistances:(firstLook || (trialSurface && !!trialPanel)) && !dragging, targetContext,
    targetReach: info[0]?.reach || null,
    targetClearButton: !!(previewSession && !inPlay() && t && !modelOpen && !pending),
    targetHazard: previewSession && !inPlay() && t && !modelOpen ? plannerHazardLabel(t) : null,
    // Release 2 (D11): in look mode during a round the planner's own target is off.
    onTarget: targetContext === null || pending || planOpen || shownView === '3d' || lookingAround() || wetScreen() ? null : ((p, done) => setTarget(p, !done)),
    onTargetClear: firstShotPanel || placingShot || pending?.type === 'viewpoint' ? null : () => { clearTarget(); render(); },
    focus: plan ? {a: planOrigin.point, b: plan.main.centre, fill:compactTeePlan ? .74 : .6} : null,
    boundaries: lines, onBoundaryDrag: !pending?.original && planOpen === 'drag' ? (m, done) => { if (done) { moveBoundary(n(), m); dragTemp = 0; planOpen = 'plan'; render(); drawPlan(); } else { dragTemp = m; render(); } } : null,
    editPoint: pending?.type === 'shot-point' ? {
      point:pending.original ? pending.original[pending.field] : pending.field === 'pos' ? pending.start : pending.finish,
      label:pending.original ? (pending.field === 'pos' ? 'Original start' : 'Original finish') : (pending.field === 'pos' ? 'Start' : 'Finish'),
      candidate:pending.candidate, candidateLabel:pending.field === 'pos' ? 'New start' : 'New finish'
    } : null,
    liveShotPosition: live && !savedHole ? activePoint() : null, shots: showShots && !modelOpen ? landingTags(reviewShotRecords(r.shots)) : r.shots, selectedShotId:firstShotPanel?.id, landingDraftId:firstShotPanel?.mode === 'move' ? firstShotPanel.id : null, puttStart: r.puttStart, provisional: r.provisional, moveIndex: pending?.type === 'move' ? r.shots.findIndex(s => s.id === pending.id) : -1, onMovePoint: mapPoint, onPoint: firstShotPanel?.mode === 'move' || firstShotPanel?.mode === 'move-start' || (!inspecting && (!fairway || pending) && (shownView !== '3d' || pending)) ? mapPoint : null,
    onShot: choosingViewpoint || pending?.original || pending?.fromLanding || (wetScreen() && !pending && !firstShotPanel) ? null : i => { if (pending && r.shots[i]) mapPoint(r.shots[i].pos); else if (r.shots[i]) pickMapShots([r.shots[i].id]); },
    shotClubs: showShots && !modelOpen,
    onShotLanding: showShots && !modelOpen ? mapLandingAction(r.shots) : null,
    onPickShots: showShots && !modelOpen && !sheetOpen() ? pickMapShots : null,
    shotTracer: hasPlayViews(n()) && !counting() && !editingLanding && !modelOpen && !atGround ? activeTracer : null,
    zoom: !wetScreen(), onZoom: () => render(),
    // J13-8: with the caddie view folded away (hole1CaddieMode) nothing of the caddie was drawn; while the strip shows the plan,
    // only its aim ring and legs are (no oval, no aim line, no words on the map).
    caddie: advice && !fairway && !unavailableAim && !flying && hole1CaddieMode && !decadeOpen && planShown ? {centre:advice.centre, from:advice.from,
      ring:!markOnAim(advice), separateSummary:true, showAimLine:false, surfaceAim:firstLook, cream:hasPlayViews(n()), showDispersion:false,
      legs:caddieLegs().legs.map((l, i, all) => ({from: i ? all[i - 1].centre : advice.centre, to: l.centre, label: i ? null : 'then ' + caddieLegs().next?.label}))} :
      advice && !fairway && !unavailableAim && !flying && !(hole1CaddieMode && !decadeOpen) ? {centre: decadeTee?.centre || decadeApproach?.centre || advice.centre, from: advice.from, alongM: advice.alongM, acrossM: advice.acrossM, ring: !markOnAim(advice),
      separateSummary:firstLook || !comparison.hidden, showAimLine, surfaceAim:firstLook, cream:hasPlayViews(n()),
      // Hole 12: the spread oval belongs to Why this club?, not the map.
      showDispersion:isPilotHole(n()) && casual() ? false : hasPlayViews(n()) && casual() ? sheetOpen() === 'why' : !firstLook || showAimLine || sheetOpen() === 'why',
      ...(planOnLine ? caddieWords(advice) : {}),
      // Release 38: the next leg is on the playing map too, thin and dashed, with what the shot leaves written on it.
      // Release 3 (J13-8): the legs are drawn while the line shows the caddie's plan.
      legs: !planShown && (firstLook || markPrice(advice) != null || (!planOnLine && sheetOpen() !== 'why')) ? [] : caddieLegs().legs.map((l, i, all) => ({from: i ? all[i - 1].centre : advice.centre, to: l.centre, label: i ? null : 'then ' + caddieLegs().next?.label})),
      zones: sheetOpen() === 'why' ? caddieZones() : null} : null, ...viewpointFrame,
    // The preview has its own landing badge. Keep draggable shot labels and
    // unfinished strokes off that view without changing the playing map.
    ...(tracingShot ? {
      shots:[],shotClubs:false,liveShotPosition:null,provisional:null,
      onShot:null,onShotLanding:null,onPickShots:null
    } : {}),
    ...(editingLanding ? {
      editingLanding:true, hazards:false, rings:[], arcs:[], caddie:null, shotPattern:null, line:'none',
      selectedFeature:null, teeMarker:null, ballTag:null, teeTag:null, onOpenGreen:null
    } : {})
  });
  // Coming back from 3D or Ground frames the shot again.
  if (focusPlan && !['map','satellite'].includes(shownView)) shotFrameKey = '';
  frameShotInPlay(focusPlan && ['map','satellite'].includes(shownView), sig, d, t);
  // What the map was told to draw, readable by a test without looking at pixels.
  $('courseMap').dataset.caddie = advice ? JSON.stringify({club: advice.club.name, x: advice.aim.x, y: advice.aim.y, ring: !markOnAim(advice), legs: caddieLegs().legs.length, then: caddieLegs().next?.label || null, zones: sheetOpen() === 'why' ? (z => z ? (z.safe ? 1 : 0) + z.avoid.length : 0)(caddieZones()) : 0}) : '';
  Object.assign($('courseMap').dataset, {ball: mapBall, line, hazards: String(!!solid && prefs.hazards !== false), rings: String(rings.length), arcs: String(arcs.length), mark: t ? markText(info) : '', reach: t && info[0]?.reach ? info[0].reach.label : ''});
  $('mapPrompt').hidden = placingShot || (!pending && planOpen !== 'drag');
  $('mapPrompt').classList.toggle('at-thumb', pending?.type === 'place');
  const showGpsRecovery = canUseRecoveredGps();
  $('useRecoveredGps').hidden = !showGpsRecovery;
  $('cancelPoint').hidden = showGpsRecovery;
  $('viewpointTee').hidden = !(previewSession && pending?.type === 'viewpoint');
  if (pending?.type === 'place' && r.shots.at(-1)?.waterRelief) $('mapPromptText').textContent = 'Penalty recorded. Tap where you will play after the drop.';
  else if (pending?.type === 'place') $('mapPromptText').innerHTML = showGpsRecovery ?
    '<b>GPS is back</b><small>Use GPS or tap to ' + (pending.landingNumber ? 'move the shot landing.' : !r.shots.length && round.state.tracking ? 'log your tee shot.' : 'place your ball.') + '</small>' :
    '<b>' + (pending.landingNumber ? 'Tap where shot ' + pending.landingNumber + ' finished' : !r.shots.length && isCourse() && round.state.tracking ? 'Tap where your tee shot finished' : 'Tap where your ball is') + '</b>' + (!r.shots.length && isCourse() && !pending.landingNumber ? (round.state.tracking ? '<small>Logs shot 1 from ' + esc(mapTeeLabel().toLowerCase()) + '</small>' : '<small>Measures flat distance to the green</small>') : !prefs.placeHint && zoomLevel($('courseMap')) > 1.05 ? '<small>Two fingers move the map</small>' : '');
  else if (pending?.type === 'green-chip') $('mapPromptText').textContent = 'Tap where your chip started.';
  else if (pending?.type === 'putt') $('mapPromptText').textContent = 'Tap the green where your first putt started.';
  else if (pending?.type === 'viewpoint') $('mapPromptText').textContent = previewSession ? 'Tap where you’d like to stand.' : 'Tap the ground where you want to stand';
  else $('mapPromptText').textContent = planOpen === 'drag' ? 'Drag the white line to the stakes.' : !pending ? '' : pending.type === 'insert' ? 'Tap where the missed shot started.' : pending.type === 'move' ? 'Drag the shot marker or tap its new position.' : pending.type === 'finish' ? 'Tap where the shot finished.' : pending.type === 'putt' ? 'Tap where the first putt started.' : 'Tap the map where your ball is.';
  $('cancelPoint').textContent = planOpen === 'drag' ? 'Done' : 'Cancel';
  wholePill();
  // Track: what one tap does here. It waits, dimmed, while the next-tee question is open.
  const tb = $('trackBtn'), waiting = live && askNextTee();
  tb.dataset.kind = st.kind; tb.dataset.startPutting = st.startPutting ? 'true' : 'false'; tb.dataset.puttingGreen = st.puttingGreen ? 'true' : 'false'; tb.classList.toggle('waiting', waiting);
  // Score-only rounds: Score opens the card, so the Card button would only repeat it.
  // Card stays in its place in every round (Daniel, 2.29.2): his thumb knows where it is, even where Score also opens the card.
  $('cardBtn').hidden = false; $('cardBtn').style.visibility = ''; $('trackText').textContent = st.label;
  // Shots is on the bar when this round records shots. A saved round has Shots on the gold button instead.
  { const shown = round.state.tracking && !preview() && !book.isEditing, count = shown ? round.hole().shots.length : 0;
    $('shotsBtn').hidden = !shown; $('shotsBadge').hidden = !count; $('shotsBadge').textContent = count || '';
    $('shotsBtn').setAttribute('aria-label', 'Shots on this hole' + (count ? ', ' + count : '')); }
  const trackLabel = st.kind === 'recorded' ? st.label + (st.shot?.club ? ', ' + clubWords(st.shot.club) : '') : frontNineTracking() && st.kind === 'check-landing' ? recordedClubCaption(st) + '. ' + st.label : st.teeRecommendation ? 'Track shot ' + st.stroke + ', suggested ' + st.club : st.pendingReplay && st.where ? st.label + ', ' + (st.where === 'Re-tee' ? 're-tee' : 'from ' + st.where.toLowerCase()) : st.label;
  tb.setAttribute('aria-label', trackLabel + (waiting ? ', after you answer the question' : ''));
  renderTrackingChoice(st, !waiting && !inspecting && !(atGround && groundView.label !== 'Ball position') && !pending);
  $('trackIcon').innerHTML = icon(st.kind === 'putts' || st.kind === 'finish' || st.kind === 'start' ? 'flag' : st.kind === 'score' || st.kind === 'shots' ? 'card' : st.kind === 'next' ? 'right' : 'pin');
  $('trackBadge').hidden = !st.badge; $('trackBadge').textContent = st.badge || '';
  const keepTrack12 = hasPlayViews(n()) && casual() && !!currentTarget() && st.kind === 'track';
  if ((inspecting || (atGround && groundView.label !== 'Ball position')) && live && st.kind !== 'landing' && !keepTrack12) {
    $('trackText').textContent = 'Back to ball';
    tb.setAttribute('aria-label','Back to playing position');
    $('trackIcon').innerHTML = icon('pin');
    $('trackBadge').hidden = true;
  }
  fitTrackText();
  barPressed();
  placeBar();
  if (sheetOpen() === 'why' && isPilotHole(n())) refreshWhyTargetComparison(advice, t, info[0]);
  if (sheetOpen() === 'pin') refreshPinSheet?.();
}
// Release 1 "Glance", look only: the gold button's main line steps down in size on a narrow phone rather than clip.
// The nodes are rebuilt on every render, so the size found for one label and width is kept and put back.
// 42.0.8 (item 6): on the blue receipt the club is never cut ("Pitching wed…"): a name that does not fit on one line at 17 px
// wraps onto a second line instead (fitText's wrap; glance-round.css "42.0.8"). The size is found again when the width changes.
let trackFit = {key: '', size: '', fit: ''};
let trackFitPending = false;
function fitTrackText() {
  // The live hole has its own Track control. Measuring the hidden fallback
  // forces layout on each shot. Fit it when it returns to the screen.
  if (document.body.hasAttribute('data-first43')) { trackFitPending = true; return; }
  trackFitPending = false;
  const text = $('trackText'), main = text.querySelector('strong') || text;
  if (main !== text) text.style.fontSize = '';
  const receipt = main !== text && $('trackBtn').dataset.kind === 'recorded';
  const key = [text.textContent, $('trackBtn').clientWidth, innerWidth, document.fonts?.status || '', receipt].join('|');
  if (trackFit.key === key) { main.style.fontSize = trackFit.size; if (trackFit.fit) main.dataset.fit = trackFit.fit; return; }
  fitText(main, {min: 17, wrap: receipt});
  trackFit = {key, size: main.style.fontSize, fit: main.dataset.fit || ''};
}
// The bar item whose sheet is open is marked, so he can see where he is.
function barPressed() {
  const hud = $('hudNums');
  const hudSheet = hudDestination(hud.dataset.mode);
  if ($('playPage').classList.contains('map-focus')) {
    const green = $('focusGreen'), expanded = sheetOpen() === 'pin';
    green.disabled = !expanded && !greenFlagAction();
    green.setAttribute('aria-expanded', String(expanded && !green.disabled));
    green.setAttribute('aria-label', (expanded && !green.disabled ? 'Close' : 'View') + ' Hole ' + n() + ' green');
    if ($('focusBag')) $('focusBag').setAttribute('aria-expanded', String(sheetOpen() === 'bag'));
  }
  if (hudSheet) hud.setAttribute('aria-expanded', String(sheetOpen() === hudSheet));
  else hud.removeAttribute('aria-expanded');
  for (const [id, name] of [['cardBtn', 'card'], ['bagBtn', 'bag'], ['statsBtn', 'stats'], ['roundBtn', 'round']]) $(id).setAttribute('aria-pressed', String(sheetOpen() === name || (name === 'card' && sheetOpen() === 'settings')));
  $('shotsBtn').setAttribute('aria-pressed', String(!!firstShotPanel && !sheetOpen())); }
function syncSheet() {
  const s = document.querySelector('.sheet-layer:not(.scrim):not(.full) .sheet');
  $('playPage').classList.toggle('choosing-mapped-club', route === 'play' && sheetOpen() === 'club');
  document.body.style.setProperty('--hud-h', $('hud').offsetHeight + 'px');
  document.body.style.setProperty('--sheet-h', s && route === 'play' ? s.offsetHeight + 'px' : '0px');
  document.body.style.setProperty('--hud-h', route === 'play' ? $('hud').offsetHeight + 'px' : '0px');
  placeBar();
}
// Release 2 item 2: a strip stays until the golfer's next action. Any tap on the hole screen outside the strip is one,
// except a tap on the blue receipt, which does nothing. Hidden on click (not pointerdown) so nothing moves under the finger.
$('playPage').addEventListener('click', e => {
  const bar = $('undoBar');
  if (bar.hidden || bar.contains(e.target) || bar.classList.contains('in-sheet')) return;
  if (e.target.closest?.('#trackBtn[data-kind=recorded]')) return;
  hideBar();
}, true);
document.addEventListener('sheetchange', () => {
  if (sheetOpen() !== 'putting-green') window.roscommonFirst?.showPutting?.(null);
});
document.addEventListener('sheetchange', e => { if (sheetOpen()) guardSheet(); else if (e.detail !== 'replaced') unguardSheet(); if (sheetOpen() && !$('undoBar').hidden) hideBar(); syncSheet(); if (route === 'play' && book.current) barPressed(); if (e.detail === 'replaced') return; if (route === 'play' && !sheetOpen()) { if (planOpen) planOpen = null; render(); } });

$('mapCards').onclick = e => {
  const qs = e.target.closest('.qs-panel [data-act]');
  if (qs) { quickScoreAction(qs.dataset.act); return; }
  const decadeBtn = e.target.closest('[data-decade-club]');
  if (decadeBtn) { decadeClub = decadeBtn.dataset.decadeClub; render(); return; }
  const approachBtn = e.target.closest('[data-decade-approach]');
  if (approachBtn) { decadeApproachMode = approachBtn.dataset.decadeApproach; render(); return; }
  if (e.target.closest('[data-decade-expand]')) { caddieDrawerExpanded = !caddieDrawerExpanded; render(); return; }
  if (e.target.closest('[data-decade-close]')) { caddieDrawerOpen = false; caddieDrawerExpanded = false; render(); return; }
  const shotAction = e.target.closest('[data-shot-action]');
  if (shotAction) { actOnShotPanel(shotAction); return; }
  const b = e.target.closest('[data-map]'); if (!b) return;
  const a = b.dataset.map;
  if (a === 'dispersion') { savePrefs({openingDispersion:!openingDispersionShown()}); render(); return; }
  if (a === 'caddiespread') { toggleCaddieSpread(); return; }
  if (a === 'targetpattern') { toggleTargetPattern(openingLayoutHole()); return; }
  if (a === 'cleartarget' || a === 'ballhere') { actOnTarget(a); return; }
  if (a?.startsWith('own-')) { ownTargetAction(a); return; }
  if (a === 'aimline') { toggleTwelfthAim(); return; }
  if (a === 'aimwhy') { openWhy(); return; }
  if (a === 'ground-carries') {
    openSheet({name: 'ground-carries', scrim: true, label: 'Add my carries', html: '<div id="groundCarryEditor"></div>'});
    editPersonalCarry($('groundCarryEditor'), () => { closeSheet(); render(); });
    return;
  }
  if (a === 'targetgreen') {
    const leg = targetInfo(signal())[1];
    if (leg?.from) openPin(b, {point:leg.from, label:isSame(leg.from, currentTarget()) ? 'Landing target' : 'Shot finish'});
    return;
  }
  if (a === 'groundhere') {
    const target = currentTarget();
    if (target) {
      standAtTarget(target);
      $('quickGround').focus({preventScroll: true});
    }
    return;
  }
  if (a === 'gpshelp') openLocationHelp();
  else if (a === 'gps') enableGPS();
  else if (a === 'confirm-ball' && canConfirmPreviousBall(signal(true))) {
    manual[n()] = true;
    setPos(positions[n()], true);
  }
  else if (a === 'place') beginPlace();
  else if (a === 'placetee') openRoundTeeEditor(b);
  else if (a === 'pinhint') { savePrefs({pinHint: 1}); render(); }
  else if (a === 'caddieok') { savePrefs({caddieSeen: 1}); render(); }
};
// ---- Release 3 item 12 (J13-1, J13-2): the golfer's own target asks one question ----
const targetKeyOf = p => p ? planKey() + '@' + p.x.toFixed(5) + ',' + p.y.toFixed(5) : '';
// 42.0.1 (review 02): at "Caddie as well" a new target asks Aim here | Back to Caddie's (or Aim at | Keep). Until he answers
// it is only a measurement: it does not change the club on the gold button, nor the club or aim a Track files.
// 42.0.2 (review 02): the answer is kept. "Aim here" (or Keep, or Aim at) accepts the target and its club: the accepted aim.
// A later map tap is a new measurement: it shows its target and asks again, but the gold button keeps the accepted club and
// Track files the accepted club and aim, until the golfer accepts another target or taps Back to Caddie's (or clears the
// accepted target itself). An accepted aim belongs to the stroke it was accepted for, as a target does: Track files it and
// the next stroke starts from Caddie's plan; Undo of that shot brings it back. It is kept on this phone outside the round data
// (localStorage ACCEPTED_AIM_KEY, no round field), so it survives a reload and reopening the app; it is removed when the hole
// is saved, the golfer changes hole or the round ends (pruneAcceptedAim), or by Back to Caddie's.
function parseAcceptedAim(raw) {
  if (!raw) return null;
  try {
    const a = JSON.parse(raw);
    if (a && (typeof a.roundId === 'string' || Number.isFinite(a.roundId)) && Number.isInteger(a.hole) && typeof a.stroke === 'string' &&
        validPos(a.aim) && (a.club === null || typeof a.club === 'string')) {
      return {roundId:a.roundId, hole:a.hole, stroke:a.stroke, club:a.club, aim:{x:a.aim.x, y:a.aim.y}, noClub:a.noClub === true};
    }
  } catch {}
  return null;
}
function readAcceptedAim() {
  if (acceptedAim !== undefined) return acceptedAim;
  acceptedAim = null;
  if (phonePreview) return acceptedAim;
  const own = parseAcceptedAim(storage?.getItem(ACCEPTED_AIM_KEY));
  if (own) { acceptedAim = own; return acceptedAim; }
  // One-time upgrade migration from 42.0.2 (which stored ACCEPTED_AIM_KEY in device storage).
  // Only adopt if roundId matches this golfer's active round so it can never leak across golfers.
  const legacy = device && device !== storage ? parseAcceptedAim(device.getItem(ACCEPTED_AIM_KEY)) : null;
  const act = book.active;
  if (legacy && act && !act.finishedAt && legacy.roundId === act.id) {
    acceptedAim = legacy;
    try {
      storage?.setItem(ACCEPTED_AIM_KEY, JSON.stringify(legacy));
      device.removeItem(ACCEPTED_AIM_KEY);
    } catch {}
  }
  return acceptedAim;
}
function writeAcceptedAim(a) {
  acceptedAim = a || null;
  if (phonePreview) return;
  try { if (a) storage?.setItem(ACCEPTED_AIM_KEY, JSON.stringify(a)); else storage?.removeItem(ACCEPTED_AIM_KEY); } catch {}
}
// Removed once it can no longer apply: no round in play, another round, another hole, or its hole saved. Looking at another
// hole (look mode) or editing a saved round is not changing hole: the round in play is still on the hole.
function pruneAcceptedAim() {
  const act = book.active, playing = act && !act.finishedAt ? act.id : null;
  // A round that ends or is thrown away takes its targets with it, so a round brought back shows none. Only that round's:
  // previews and the hole planner keep their own.
  if (targetsRound && targetsRound !== playing) for (const k of [...targets.keys()]) if (k.startsWith(targetsRound + ':')) targets.delete(k);
  targetsRound = playing;
  const a = readAcceptedAim();
  if (!a) return;
  if (!act || act.finishedAt || !inPlay() || act.id !== a.roundId || Number(act.state?.hole) !== a.hole || holeDone(act.state?.holes?.[a.hole])) {
    writeAcceptedAim(null);
  }
}
// The accepted aim of the stroke on screen, or null. Only at "Caddie as well", in a casual round, on its own hole and stroke.
function acceptedAimFor(liveSignal) {
  const a = readAcceptedAim();
  if (!a || previewSession || book.isEditing || !casual() || !caddieOn() || a.roundId !== book.current?.id || a.hole !== n()) return null;
  return a.stroke === targetStroke(liveSignal) ? a : null;
}
function isAcceptedPoint(t) { const a = acceptedAimFor(); return !!a && !!t && targetKeyOf(t) === targetKeyOf(a.aim); }
// Accept the target on the map (it is currentTarget()): its club is the club the target names now, or none in water or for a
// part swing, as the button named it in 42.0.1.
function acceptAim(point) {
  const stroke = targetStroke();
  if (stroke === null || !validPos(point) || !casual() || !caddieOn()) return;
  const row = targetInfo(signal())[0] || null, water = lieAt(n(), point) === 'water';
  const synthetic = !!(row?.synthetic || (row?.club && !bag.names().includes(row.club) && /^(pitch|chip)$/i.test(row.club)));
  writeAcceptedAim({roundId:book.current.id, hole:n(), stroke, club:water || synthetic ? null : row?.club || null,
    aim:{x:point.x, y:point.y}, noClub:water || synthetic});
}
function targetAwaitsAnswer(t) { return !!t && casual() && caddieOn() && !isAcceptedPoint(t); }
// The target Track files as the aim. At "Caddie as well": the accepted aim only, never a measurement still asking. At "Track
// my shots too" no question is asked and the target is the aim, as before (L1 changes only the club, not the aim).
function plannedTarget(liveSignal) {
  if (casual() && caddieOn()) return acceptedAimFor(liveSignal)?.aim || null;
  const t = currentTarget(liveSignal);
  return t && !targetAwaitsAnswer(t) ? t : null;
}
function ownTargetAsk(info, advice) {
  const leg = info?.[0], t = currentTarget();
  if (!leg || !leg.club || !t || isAcceptedPoint(t)) return '';
  // 42.0.9 (item 5): the wind across his own line to the target, under the club.
  const sig = signal(), cross = targetCross(t, playsOrigin(sig) || sig.point || data().tee);
  const name = leg.clubName || clubWords(leg.club), lower = name.replace(/^./, c => c.toLowerCase());
  const carry = courseProfile().carries.find(c => c.name === leg.club);
  // The words say where the club's number comes from: the tracked shots it was learned from, or the bag.
  const count = carry?.courseShotCount || 0;
  const source = count ? 'From your last ' + plural(count, /^driver$/i.test(leg.club) ? 'drive' : lower + ' shot', /^driver$/i.test(leg.club) ? 'drives' : lower + ' shots') + '.' : 'From the distance in your bag.';
  // J13-2: past what the club does (it finishes 5 or more short of the mark).
  if (leg.reach?.point && Number(leg.shortYd) >= 5) {
    const expect = num(leg.reach.distanceYd), leaving = info[1]?.num;
    return ownTargetHtml({title:leg.num + ' is past your ' + lower + '.', lines:['Expect about ' + expect + (leaving ? ', leaving ' + leaving : '') + '.', source],
      actions:[{act:'own-aim-at', label:'Aim at ' + expect}, {act:'own-keep', label:'Keep ' + leg.num}], cross});
  }
  const price = markPrice(advice, leg);
  const lines = [name + (leg.plays != null && leg.plays !== leg.num ? ', plays ' + leg.plays : '') + '.',
    price != null && Number.isFinite(price) ? 'Against Caddie’s spot: ' + costWords(price).replace(/^S/, 's') + '.' : ''];
  return ownTargetHtml({title:'Your target: ' + leg.num + ' ' + (unit === 'm' ? 'm' : 'yd'), lines,
    actions:[{act:'own-aim', label:'Aim here'}, {act:'own-caddie', label:'Back to Caddie’s'}], cross});
}
function ownTargetAction(a) {
  const t = currentTarget();
  if (!t) return;
  if (a === 'own-aim' || a === 'own-keep') { acceptAim(t); render(); return; }
  // Back to Caddie's: the new target and any accepted aim go; Caddie's plan is back on the button.
  if (a === 'own-caddie') { writeAcceptedAim(null); actOnTarget('cleartarget'); return; }
  if (a === 'own-aim-at') {
    const leg = targetInfo(signal())[0], p = leg?.reach?.point, stroke = targetStroke();
    if (!validPos(p) || stroke === null) return;
    targets.set(planKey(), {stroke, point:{x:p.x, y:p.y}});
    acceptAim(p);
    setTarget(p);
  }
}
function actOnTarget(action) {
  const point = currentTarget();
  if (!point || (action === 'ballhere' && (previewSession || signal().kind !== 'practice' || counting()))) return;
  const focusView = $('mapCards').contains(document.activeElement) || $('groundCaption').contains(document.activeElement);
  // 42.0.2: clearing the accepted target itself is going back to Caddie's plan; clearing a newer measurement shows the
  // accepted target again.
  if (isAcceptedPoint(point)) writeAcceptedAim(null);
  clearTarget();
  if (action === 'cleartarget') caddieDrawerOpen = false;
  if (action === 'ballhere') movePracticeBall(point);
  else render();
  if (focusView) {
    const toolbar = $('liveViewTools');
    const button = !toolbar.hidden && toolbar.querySelector('[aria-pressed=true]');
    (button || $('trackBtn')).focus({preventScroll:true});
  }
}
$('mapTop').onclick = e => {
  const a = e.target.closest('[data-map]')?.dataset.map;
  if (a === 'cleartarget' || a === 'ballhere') actOnTarget(a);
  else if (a === 'walk') choosePracticeMove();
  else if (a === 'mark') markThisTee();
  else if (a === 'plan') openPlan();
  else if (a === 'bag') go('bag');
  else if (a === 'place') beginPlace();
  else if (a === 'placetee') openRoundTeeEditor(b);
  else if (a === 'gps') enableGPS();
  else if (a === 'plays') setPlays(!playsEnabled());
  else if (a === 'caddie') toggleCaddie();
};
$('confirmShotPoint').onclick = () => {
  if (isShotPlacement() && pending.original && pending.candidate) finishShotPlacement(pending.candidate);
};
$('cancelShotPoint').onclick = () => { if (isShotPlacement()) finishShotPlacement(); };
$('viewpointTee').onclick = () => {
  if (previewSession && pending?.type === 'viewpoint') {
    standAtPlayingPosition();
    $('quickOrigin').focus({preventScroll:true});
  }
};
$('cancelPoint').onclick = () => { if (backToFirstGreen()) return; if (pending?.type === 'viewpoint') { cancelViewpoint(); return; } if (planOpen === 'drag') { planOpen = 'plan'; dragTemp = 0; render(); drawPlan(); } else { const was = pending?.type; pending = null; render(); if (was === 'place') endPlaceZoom(); } };
// Release 2 item 6: no arrows beside the hole number and no swipe on the header. The number opens "Go to a hole", which
// shows other holes in look mode. The ids stay in the DOM, hidden (plan 1.7). stepHole() is the planner's only.
for (const id of ['dockPrev', 'dockNext']) if ($(id)) { $(id).hidden = true; $(id).onclick = null; }
function stepHole(dir) {
  if (previewSession) {
    const dest = HOLE_NUMBERS[HOLE_NUMBERS.indexOf(n()) + dir];
    if (dest != null) go('preview/' + dest, {replace:true});
    return;
  }
  const o = order(), dest = o[o.indexOf(n()) + dir];
  if (dest == null) return;
  const shots = round.hole().shots, was = n();
  const open = shots.at(-1)?.end === null;
  closeSheet(); selectHole(dest);
  if (open && !book.isEditing) toast('The shot on the ' + ordinal(was) + ' is still open. Go back there to finish it.');
}
// The strip: club, aim, and where it stops. Read-only; a tap opens Why.
// Release 38. The plan's words for the map: the club and its distance in gold at the aim, and a second line on the next leg.
// They are the strip's own words, moved. "fold" is the short form used when the second line has no room of its own.
function caddieWords(adv) {
  const w = wind(), on = markOnAim(adv), price = markPrice(adv), {next} = caddieLegs();
  const short = adv.kind === 'short', number = num(short ? adv.realYd : adv.stopsYd);
  const chained = next && !on && price == null;
  const tail = chained ? 'Leaves ' + num(adv.leaves) + ' \u00b7 then ' + next.label
    : on ? targetName() + ' is the aim' : price != null ? priceText(price).replace(/^y/, 'Y')
    : short ? (adv.part ? 'About ' + number + ' \u00b7 part swing' : 'About ' + number + ' \u00b7 no pattern yet')
    : adv.onGreen != null ? adv.onGreen + ' in 10 on the green'
    : !adv.plays && w && w.mph >= 10 ? w.mph + ' mph wind' : 'Leaves ' + num(adv.leaves);
  const fold = chained ? 'leaves ' + num(adv.leaves) : short ? (adv.part ? 'part swing' : 'no pattern yet') : tail.charAt(0).toLowerCase() + tail.slice(1);
  return {tag: adv.club.name + '  ' + number, tail, fold,
    spoken: (adv.personal ? 'Your choice: ' : 'Caddie: ') + adv.club.name + ', ' + number + ', ' + adv.aimText + '. ' + tail.replace(' \u00b7 ', ', ') + '. Why this club'};
}
function caddieStripHtml(adv, sig) {
  // 42.0.9 (item 1(b)): 'ground' (the plan's inputs still arriving) says nothing here; the caddie line says "Working out the plan".
  if (!adv || adv.silent === 'flight' || adv.silent === 'green' || adv.silent === 'reach' || adv.silent === 'ground') return '';
  if (adv.silent === 'fix') {
    if (!sig.point && sig.kind !== 'weak') return '';
    return '<i class="cs-ring" aria-hidden="true"></i><span class="cs-text"><b class="cs-aim">Caddie needs a good GPS fix</b><small>' + (sig.kind === 'weak' ? 'GPS weak' + (sig.age != null ? ' · last fix ' + agoText(sig.age) : '') : sig.kind === 'fair' ? 'GPS fair · ±' + Math.round(gps.state.accuracy || 0) + ' m' : 'Waiting for a steady fix') + '</small></span>';
  }
  if (adv.silent === 'carries') return '<i class="cs-ring" aria-hidden="true"></i><span class="cs-text"><span class="cs-row"><b class="cs-aim">Caddie needs your carries</b><span class="cs-why">Bag ' + icon('chevron') + '</span></span><small>Tap to add them in the Bag</small></span>';
  const w = wind(), on = markOnAim(adv);
  const stop = 'Total ' + (adv.plays ? '<em class="cs-plays">' + num(adv.stopsYd) + '</em>' : num(adv.stopsYd));
  const price = markPrice(adv), {next} = caddieLegs();
  const tail = on ? targetName() + ' is the aim' : price != null ? priceText(price) : adv.kind === 'short' ? (adv.part ? 'part swing' : 'no pattern yet') : adv.onGreen != null ? adv.onGreen + ' in 10 on the green' : !adv.plays && w && w.mph >= 10 ? w.mph + ' mph wind' : 'leaves ' + num(adv.leaves);
  // With a next leg and no mark to price: "Leaves 112 · then 50–58°". The "then" club is a hint, never brass.
  const line2 = next && !on && price == null ? 'Leaves ' + num(adv.leaves) + ' · <span class="cs-then">then ' + esc(next.label) + '</span>' : (adv.kind === 'short' ? 'About ' + num(adv.realYd) : stop) + ' · ' + tail;
  return '<b class="cs-club">' + esc(adv.club.name) + '</b><span class="cs-text"><span class="cs-row"><b class="cs-aim">' + esc(adv.aimText) + '</b><span class="cs-why">Why ' + icon('chevron') + '</span></span><small>' + line2 + '</small></span>';
}
// Why: the hole plan. This shot, then the next as a hint, then other plans. A tap on a plan uses it for this shot.
let altMemo = {key: '', v: new Map()};
function altNext(o) {
  if (!o.chain || !o.centre) return null;
  if (altMemo.key !== caddieMemo.key) altMemo = {key: caddieMemo.key, v: new Map()};
  if (!altMemo.v.has(o.name)) {
    const legs = nextLegs(caddieMemo.args, {kind: 'strip', centre: o.centre}, 1);
    altMemo.v.set(o.name, legs[0] ? nextClub({leaves: o.leaves, leaveSd: o.leaveSd}, legs[0], caddieMemo.args.carries)?.label || legs[0].club.name : null);
  }
  return altMemo.v.get(o.name);
}
function whyAimLineControl() {
  if (!hasPlayViews(n()) || !casual()) return '';
  const visible = !aimLineHidden();
  return '<p class="center why-aimline"><button type="button" class="btn btn-line" data-act="aimline" aria-pressed="' +
    visible + '">' + (visible ? 'Hide aim line' : 'Show aim line') + '</button></p>';
}
function toggleWhyAimLine(button) {
  toggleTwelfthAim();
  const visible = !aimLineHidden();
  button.textContent = visible ? 'Hide aim line' : 'Show aim line';
  button.setAttribute('aria-pressed', String(visible));
}
// Only update the note, so the open sheet keeps its scroll position and keyboard focus.
function refreshWhyTargetComparison(advice, target, leg) {
  if (advice?.personal) advice = caddieMemo.recommended.a;
  const note = $('whyTargetComparison');
  if (!note) return;
  if (dragging) return; // Compare the committed target after a drag or pinch cancellation.
  note.hidden = !(target && advice && leg);
  if (note.hidden) {
    note.lastElementChild.textContent = '';
    return;
  }
  const club = leg.clubName || leg.club;
  const heading = ' · ' + leg.num + ' ' + unit + '. ';
  let message;
  if (lieAt(n(), target) === 'water') {
    message = 'This landing point is in water.';
  } else if (leg.note === 'short' && leg.reach) {
    const gap = leg.short ? leg.short + ' ' + unit + ' short' : 'within 1 ' + unit + ' of your target';
    message = (leg.beyond && leg.short ? 'Beyond your expected range. ' : '') + club + ' is expected to finish at ' + fmt(leg.reach.distanceYd) + ', ' + gap + '.';
  } else if (markOnAim(advice)) {
    message = 'On Caddie aim.';
  } else if (leg.note === 'part swing') {
    message = 'Part swing with ' + club + '. No measured pattern for this shot.';
  } else {
    const price = markPrice(advice, leg);
    if (price == null) message = (leg.note || 'No stroke estimate for this target').replace(/\.$/, '') + '.';
    else if (Math.abs(price) < .05) message = 'With ' + club + ', the estimated score is the same as Caddie aim.';
    else message = 'With ' + club + ', an estimated ' + Math.abs(price).toFixed(1) + (price > 0 ? ' more' : ' fewer') + ' strokes than Caddie aim.';
  }
  const text = heading + message;
  if (note.lastElementChild.textContent !== text) note.lastElementChild.textContent = text;
}
// The short trail ends in the same dark-edged, dashed gold ring as the suggested landing spot.
const whyAimSymbol = '<svg class="why-aim-symbol" viewBox="0 0 42 22" aria-hidden="true" focusable="false">' +
  '<path d="M3 11h18" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-dasharray=".1 6"/>' +
  '<path d="M3 11h18" stroke="#ffdb70" stroke-width="2.2" stroke-linecap="round" stroke-dasharray=".1 6"/>' +
  '<circle cx="31" cy="11" r="8" fill="none" stroke="currentColor" stroke-width="4.5"/>' +
  '<circle cx="31" cy="11" r="8" fill="none" stroke="#ffdb70" stroke-width="2.5" stroke-dasharray="4.1 3.08"/>' +
  '<circle cx="31" cy="11" r="2" fill="#ffdb70" stroke="currentColor" stroke-width="1"/></svg>';
// Format only after measuring to the same pin (or green centre) as the map.
// The strategy model stores whole yards. Leave that model and all saved shots untouched.
function planForDisplay(a) {
  if (!a || !validPos(a.centre) || !Number.isFinite(a.leaves)) return a;
  return {...a, leaves:distanceYards(n(), a.centre, goal())};
}
function openWhy() {
  const adv = caddieAdvice();
  if (!adv || adv.silent) return;
  const showMapSymbols = isPilotHole(n()) && casual();
  const {legs, next} = caddieLegs(), tee = adv.kind === 'tee';
  const lower = t => t ? t[0].toLowerCase() + t.slice(1) : '';
  const more = costWords;
  const reason = r => { const i = r.indexOf(':'); return '<li>' + (i > 0 && i < 40 ? '<b>' + esc(r.slice(0, i + 1)) + '</b>' + esc(r.slice(i + 1)) : esc(r)) + '</li>'; };
  const chainOf = (club, n2) => club + (n2 ? ', then ' + n2 : '');
  const mine = chainOf(adv.club.label || adv.club.name, legs.length ? next?.label : null);
  const title = legs.length ? mine : adv.club.name + ', ' + lower(adv.aimText);
  const inMapFocus = hasPlayViews(n()) && casual() && $('playPage').classList.contains('map-focus');
  const visual = inMapFocus && (!legs.length || cardHole().par === 3);
  let body = '';
  // 44.1 (lead): the plan's steps come from caddie-card.js holePlanWords, the function the new hole screen's plan sheet uses, so
  // the two screens say the same thing by construction (it gives no words for his own choice or between clubs: the old way then).
  const planWords = legs.length ? holePlanWords({advice:planForDisplay(adv), legs, next, num:y=>fmt(y)}) : null;
  if (planWords?.steps?.length) {
    body = '<ol class="plan-steps">' + planWords.steps.map(s => '<li' + (s.n > 1 ? ' class="then"' : '') + '><i>' + s.n + '</i><span><b>' + esc(s.head) + '</b>' +
      (s.n < 3 ? '<small>' + esc(s.sub || '') + '</small>' : '') + '</span></li>').join('') + '</ol>';
  } else if (legs.length) {
    const leg2 = legs[0], sure = next?.sure;
    body = '<ol class="plan-steps"><li><i>1</i><span><b>' + esc(adv.club.name + ' · ' + lower(adv.aimText) + ' · leaves ' + num(adv.leaves)) + '</b><small>' + esc(adv.reasons[0] || '') + '</small></span></li>' +
      '<li class="then"><i>2</i><span><b>' + esc('then ' + next.label + ' · ' + lower(leg2.aimText)) + '</b><small>' + (sure ? esc(leg2.reasons.find(r => / in 10 finish| is (water|sand)/.test(r)) || '') : 'About ' + Math.max(1, Math.round(next.share * 10)) + ' in 10 leave a ' + esc(leg2.club.name) + '; this shot decides') + '</small></span></li>' +
      (legs[1] ? '<li class="then"><i>3</i><span><b>' + esc('then ' + legs[1].club.name + ' · ' + lower(legs[1].aimText)) + '</b></span></li>' : '') + '</ol>';
  } else {
    const z = sheetOpen() === 'why' || adv.kind === 'green' ? caddieZones() : null;
    body = '<ul class="why-list">' + adv.reasons.map(reason).join('') + '</ul>' +
      (z && (z.safe || z.avoid.length) ? '<p class="zone-key">' + (z.safe ? '<span><i class="zk-safe"></i>Safe: 8 in 10 out of sand and water</span>' : '') + (z.avoid.length ? '<span><i class="zk-avoid"></i>Avoid</span>' : '') + '</p>' : '');
  }
  // Hole 12: the plays-like split in plain words, under the reasons.
  if (!visual && hasPlayViews(n()) && adv.plays && playsEnabled() && !legs.length) {
    const pl = playsLike(n(), caddieMemo.at || adv.from, wind(), adv.aim || adv.centre);
    const inUnit = y => Math.round(unit === 'm' ? y * .9144 : y), sign = v => (v > 0 ? '+' : '\u2212') + Math.abs(v);
    const parts = [[pl.windYd, 'headwind', 'tailwind'], [pl.heightYd, 'uphill', 'downhill'], [pl.tempYd, 'cold', 'warm']]
      .filter(([y]) => Number.isFinite(y) && inUnit(y) !== 0).map(([y, up, down]) => (inUnit(y) > 0 ? up : down) + ' ' + sign(inUnit(y)));
    const unset = [!Number.isFinite(pl.windYd) ? 'No wind set.' : '', !Number.isFinite(pl.tempYd) ? 'No temperature set.' : ''].filter(Boolean).join(' ');
    body += '<p class="why-split">' + esc('Plays ' + num(adv.stopsYd) + ' ' + unit + (parts.length ? ': ' + parts.join(', ') : '') + '.' + (unset ? ' ' + unset : '')) + '</p>';
  }
  // Release 39.9.32: in the course layout an approach is explained as a picture: ten dots, three tiles, then the clubs.
  const clubShort = String(adv.club.label || adv.club.name).replace(/^(\d+) degree wedge$/i, '$1° wedge');
  let whyActions = '';
  if (visual) {
    const hasGreenOdds = adv.onGreen != null;
    const on = hasGreenOdds ? Math.max(0, Math.min(10, adv.onGreen)) : 0, rest = 10 - on;
    const used = r => / in 10 finish on the green|Nearly all finish on the green|^Spread is a guess|^Pin not set|^A part swing/i.test(r);
    const guessed = adv.reasons.some(r => /^Spread is a guess/.test(r)), pinUnset = adv.reasons.some(r => /^Pin not set/.test(r));
    const partReason = adv.reasons.find(r => /^A part swing/i.test(r));
    const extra = adv.reasons.filter(r => !used(r));
    const z = caddieZones();
    body = (hasGreenOdds
        ? '<div class="why-block"><p class="why-cap">Where 10 shots finish</p><p class="why-dots" role="img" aria-label="' + on + ' in 10 finish on the green">' +
          '<i class="on"></i>'.repeat(on) + '<i></i>'.repeat(rest) + '</p><p class="why-legend"><b>' + on + ' on the green</b>' +
          (rest ? ' · <span>' + rest + ' off the green</span>' : '') + '</p></div>'
        : (partReason || adv.part ? '<div class="why-callout"><b>Part swing with ' + esc(clubShort) + '</b><small>Shorter than your stock carry · no partial wedge distances saved yet.</small></div>' : '')) +
      (extra.length ? '<div class="why-notes-stack">' + extra.map(r => '<p class="why-callout-sub">' + esc(r) + '</p>').join('') + '</div>' : '') +
      (z && (z.safe || z.avoid.length) ? '<p class="zone-key">' + (z.safe ? '<span><i class="zk-safe"></i>Safe: 8 in 10 out of sand and water</span>' : '') + (z.avoid.length ? '<span><i class="zk-avoid"></i>Avoid</span>' : '') + '</p>' : '');
    if (legs.length && next) {
      body += '<p class="why-note">From the projected finish · ' + esc(fmt(adv.leaves)) + ' to centre · then ' + esc(next.label) + '</p>';
    }
    let weatherUnset = false;
    if (adv.plays && playsEnabled()) {
      const fromPt = caddieMemo.at || adv.from, toPt = adv.aim || adv.centre;
      const pl = playsLike(n(), fromPt, wind(), toPt);
      const steps = pl?.known ? weatherSteps(distanceYards(n(), fromPt, toPt), pl) : null;
      const sign = v => (v > 0 ? '+' : '\u2212') + Math.abs(v);
      const tile = (label, rawYd, stepVal, up, down) => {
        const set = Number.isFinite(rawYd), v = set && Number.isFinite(stepVal) ? stepVal : 0;
        if (!set) weatherUnset = true;
        return '<span class="why-tile' + (set ? '' : ' unset') + '"><small>' + label + '</small><b>' + (v ? sign(v) + ' ' + unit : '0') + '</b><small>' +
          (!set ? 'not set' : v > 0 ? up : v < 0 ? down : 'no change') + '</small></span>';
      };
      body += '<div class="why-block"><p class="why-cap">' + esc('To the aim · plays ' + num(adv.stopsYd) + ' ' + unit) + '</p><p class="why-tiles">' +
        tile('Slope', pl.heightYd, steps?.slope, 'uphill', 'downhill') +
        tile('Wind', pl.windYd, steps?.wind, 'headwind', 'tailwind') +
        tile('Temperature', pl.tempYd, steps?.temperature, 'cold', 'warm') + '</p></div>';
    }
    const learnedForNote = caddieMemo.args?.carries.find(c => c.name === adv.club.name);
    if (guessed) {
      const progressNote = learnedForNote?.courseShotCount > 0 && learnedForNote?.spreadNeeded
        ? 'Spread is estimated · ' + learnedForNote.courseShotCount + ' of ' + learnedForNote.spreadNeeded + ' confirmed ' + clubShort + ' shots to learn your real spread.'
        : 'Spread is estimated. Track 8 confirmed ' + clubShort + ' shots on the course (or import TrackMan in Bag) to learn your real spread.';
      body += '<p class="why-note">' + esc(progressNote) + '</p>';
    }
    whyActions = (pinUnset || weatherUnset) ? '<p class="why-actions">' + (pinUnset ? '<button type="button" class="btn btn-line" data-act="setpin">Set pin</button>' : '') +
      (weatherUnset ? '<button type="button" class="btn btn-line" data-act="setweather">Set weather</button>' : '') + '</p>' : '';
  }
  const learned = caddieMemo.args?.carries.find(c => c.name === adv.club.name);
  if (adv.club.source === 'sample') body = '<p class="why-note">' + (learned?.spreadSource === 'course' ? 'Sample carry distances. Spread based on your shots.' : 'Sample bag · estimated carry and spread.') + '</p>' + body;
  const trialCards = activeGroundView() ? $('groundLegs') : $('mapCards');
  const trialDetails = !!trialCards.querySelector('.aim-row, .caddie-card, .target-strip .ts-why, .target-drawer');
  if (showMapSymbols) {
    body += '<p id="whyTargetComparison" class="note-chip" role="status" aria-atomic="true" hidden><span class="why-target-label">' +
      targetCrosshair + 'Your target</span><span data-comparison-text></span></p>';
  } else if (trialDetails) {
    const price = markPrice(adv), label = targetName();
    const comparison = markOnAim(caddieMemo.recommended.a) ? label + ' is on Caddie aim.' : price == null ? '' :
      Math.abs(price) < .05 ? 'Both lines have the same estimated score.' :
      label + ' is estimated to cost ' + Math.abs(price).toFixed(1) + (price > 0 ? ' more' : ' fewer') + ' strokes than Caddie aim.';
    if (comparison) body += '<p class="note-chip">' + comparison + '</p>';
  }
  if (learned?.courseShotCount && !adv.part && adv.kind !== 'short') {
    body += '<p class="note-chip">' + esc('Playing total ' + fmt(learned.playingTotalYd) + ' · ' + plural(learned.courseShotCount, 'course shot') + ' · Stock carry ' + fmt(learned.carryYd)) + '</p>';
  }
  if ((learned?.spreadSource === 'course' || learned?.spreadSource === 'blended') && !adv.part && adv.kind !== 'short') {
    body += '<p class="note-chip">' + esc('Your ' + clubShort + ' spread · learned from ' + plural(learned.spreadShotCount, 'course shot') + (learned.spreadSource === 'blended' ? ' + TrackMan' : '') + ' (±' + fmt(learned.side8in10) + ' side · ±' + fmt(learned.spreadDepthHalfYd) + ' depth)') + '</p>';
  } else if (!visual && !adv.part && adv.kind !== 'short' && learned?.courseShotCount > 0 && learned?.spreadNeeded) {
    body += '<p class="why-note">' + esc('Spread is estimated · ' + learned.courseShotCount + ' of ' + learned.spreadNeeded + ' confirmed ' + clubShort + ' shots to learn your real spread.') + '</p>';
  }
  // 42.0.9 (item 4): what the plan rests on: the app's Handicap 18 model (whatever the Stats benchmark) and, for the club shown,
  // a distance that rests on few confirmed shots ("2-iron · distance from 2 shots."). The other clubs carry their own mark below.
  body += planBasisHtml({...adv, others: []});
  const original = caddieMemo.recommended;
  const baseline = original.a;
  // 42.0.7 (item 10): between clubs, Why? first shows both clubs with the app's estimate ("N in 10 on the green") and "Add a
  // club" (package B's betweenClubsHtml); those two clubs are then not listed again below.
  const betweenNames = new Set((adv.between?.options || []).map(o => o.name));
  if (adv.between) body = betweenClubsHtml(adv.between, {current:adv.club.name}) + body;
  const others = baseline.others.filter(o => o.more <= .5 && o.name !== adv.club.name && o.name !== baseline.club.name && !betweenNames.has(o.name));
  const rows = [];
  if (adv.personal) {
    const recommendedClub = baseline.club.label || baseline.club.name;
    const recommendation = chainOf(recommendedClub, original.legs.length ? original.next?.label : null);
    const samePlan = baseline.club.name === adv.club.name && isSame(baseline.aim, adv.aim);
    const label = samePlan ? 'Your choice · Caddie recommends' : 'Caddie recommends';
    rows.push('<button type="button" class="why-row plan-row" data-act="caddieplan"><b>' + esc(recommendation) + '</b><span>' + label + '</span><em>Use plan</em></button>');
    if (!samePlan) rows.push('<div class="why-row plan-row picked"><b>' + esc(clubShort) + '</b><span>Your choice</span><em>' + more(adv.score - baseline.score) + '</em></div>');
  }
  for (const o of others.slice(0, adv.personal ? 1 : 2)) {
    const n2 = o.chain ? altNext(o) : null;
    // 42.0.9 (item 4): "2-iron · distance from 2 shots" for a club on few confirmed shots.
    const named = distanceBasisText(o.basis) ? clubBasisLabel(o.label || o.name, o.basis) : o.label || o.name;
    rows.push('<button type="button" class="why-row plan-row" data-act="use:' + esc(o.name) + '"><b>' + esc(chainOf(named, n2)) + '</b><span>' + esc(n2 ? '' : o.aimText + (o.wet >= .05 ? ', ' + Math.round(o.wet * 10) + ' in 10 wet' : '')) + '</span><em>' + more(o.more) + '</em></button>');
  }
  // The Line/Arc toggle on the drawer replaces the sheet's own aim-line button in the modern course layout.
  const aimLineRow = visual || inMapFocus ? whyActions : whyAimLineControl();
  if (visual && !adv.personal && adv.onGreen != null && !adv.between) rows.unshift('<div class="why-row why-best"><b>' + esc(clubShort) + '</b><span>' + esc(lower(adv.aimText).replace(/ of the green$/, '')) + '</span><em>Caddie</em></div>');
  const headingClub = adv.personal ? 'Your choice · ' : 'Why ';
  const subParts = [adv.aimText, adv.part ? 'Part swing' : '', adv.reasons.some(r => /^Pin not set/i.test(r)) && !pinAt() ? 'Pin not set' : ''].filter(Boolean);
  const titleHtml = visual ? headingClub + esc(clubShort) + '<small>' + esc(subParts.join(' · ')) + '</small>' :
    (adv.personal ? 'Your choice · ' : '') + esc(title);
  const heading = showMapSymbols && !visual ? '<span class="why-key-title"><span>' + (adv.personal ? '' : '<span class="sr-only">Caddie aim. </span>') +
    titleHtml + '</span>' + whyAimSymbol + '</span>' : titleHtml;
  const html = '<div class="sheet-head' + (visual ? ' why-visual' : '') + '"><h2 class="sheet-title">' + heading + '</h2><button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' + body +
    (rows.length ? '<p class="why-head"><span>' + (adv.personal ? 'Compared with Caddie’s recommendation' : legs.length ? 'Plans · a tap uses it for this shot' : visual ? 'Compared with' : 'Other clubs') + '</span>' + (tee ? '<button type="button" class="link" data-act="teeplan">Tee plan details</button>' : '') + '</p>' + rows.join('') : '') +
    (tee && !rows.length ? '<p class="center"><button type="button" class="link" data-act="teeplan">Tee plan details</button></p>' : '') + aimLineRow;
  const onClick = (act, button, sheet) => {
    if (act === 'close') { sheet.close(); return; }
    if (act === 'teeplan') { sheet.close(); openPlan(true); return; }
    if (act === 'aimline') { toggleWhyAimLine(button); return; }
    if (act === 'setpin') { sheet.close(); $('focusGreen').click(); return; }
    if (act === 'setweather') { sheet.close(); openWind(); return; }
    // 42.0.7 (item 10): Bag > Edit carries, which has "Add club"; he comes back to the hole screen as he left it.
    if (act === 'addclub') { sheet.close(); go('bag/edit'); return; }
    const isTee = caddieAdvice()?.kind === 'tee';
    if (act === 'caddieplan') { if (isTee) planChoice.delete(planKey()); else caddiePick.delete(pickKey()); }
    else if (act.startsWith('use:')) {
      const club = act.slice(4);
      if (isTee) planChoice.set(planKey(), {club,chosen:club}); else caddiePick.set(pickKey(), club);
    } else return;
    render(); const after = caddieAdvice(); if (!after || after.silent) { sheet.close(); return; }
    openWhy(); render();
    sheetLayer()?.querySelector('[data-act="caddieplan"], [data-act^="use:"]')?.focus({preventScroll:true});
  };
  if (sheetOpen() === 'why') {
    sheetLayer().querySelector('.sheet-body').innerHTML = html;
    if (showMapSymbols) refreshWhyTargetComparison(adv, currentTarget(), targetInfo(signal())[0]);
    return;
  }
  const sheet = openSheet({name:'why', label:'The hole plan', html, onClick, onClose:reason => {
    if (trialDetails && reason !== 'replaced') {
      (trialCards.querySelector('[data-map="aimwhy"]') || trialCards.querySelector('[data-map="aimline"]'))?.focus({preventScroll:true});
    }
  }});
  render();
  if (trialDetails) sheet.body.querySelector('[data-act="close"]')?.focus({preventScroll:true});
}
$('caddieStrip').onclick = () => { const adv = caddieAdvice(); if (adv?.silent === 'carries') go('bag'); else openWhy(); };
$('planMarkStrategy').onclick = openWhy;
// Pinch zoom (O13): two fingers zoom the map, and "Whole hole" brings it back. It sits 12 px above the slot.
function wholePill() {
  // It waits while one finger drags the mark (O13).
  const k = zoomLevel($('courseMap')), btn = $('wholeBtn'), trial = !$('liveViewTools').hidden;
  const wasHidden = btn.hidden, prevBottom = btn.style.bottom;
  const on = route === 'play' && !dragging && !modelPreset && !firstShotPanel && !(wetScreen() && !pending) && (k > 1.05 || (trial && (firstCamera !== 'overview' || terrainRotated($('courseMap')))));
  $('fitLabel').textContent = trial && !compactLandingEditor() ? 'Fit hole' : 'Whole hole';
  $('courseMap').dataset.zoom = k.toFixed(2);
  btn.hidden = !on;
  if (!on) {
    positionFocusRail();
    if (!wasHidden) redrawMap($('courseMap'));
    return;
  }
  const wrap = $('mapWrap').getBoundingClientRect(), mid = wrap.top + wrap.height / 2;
  const tops = [$('mapCards'), ...$('mapTop').querySelectorAll('.chip'), ...(!$('mapPrompt').hidden && $('mapPrompt').classList.contains('at-thumb') ? [$('mapPrompt')] : [])].map(el => el.getBoundingClientRect()).filter(r => r.height > 0 && r.top > mid).map(r => r.top);
  const nextBottom = Math.round((tops.length ? wrap.bottom - Math.min(...tops) : 0) + 12) + 'px';
  btn.style.bottom = nextBottom;
  positionFocusRail();
  if (wasHidden || prevBottom !== nextBottom) redrawMap($('courseMap'));
}
const wholeHole = (ms = 0) => { resetZoom($('courseMap'), ms); if (!ms) wholePill(); };
// Release 39.9.27: past the tee shot, the flat map frames ball to green instead of the whole hole.
// It reframes when the ball moves on or a shot is added. Whole hole, or a pinch, is left alone until then.
let shotFrameKey = '';
function compactLandingEditor() {
  return isPilotHole(n()) && mapFocusSelected() &&
    (firstShotPanel?.mode === 'move' || (pending?.type === 'shot-point' && pending.field === 'end'));
}
function frameLandingEditor(landing, start = null) {
  if (!validPos(landing) || !$('playPage').classList.contains('map-focus')) return;
  const host = $('courseMap'), course = data();
  // Fit once when entering. Taps, drags and Whole hole must leave the golfer's chosen frame alone.
  const panel = $('mapCards').getBoundingClientRect();
  const map = host.getBoundingClientRect();
  const bottom = panel.height ? Math.max(40, map.bottom - panel.top + 24) : 40;
  // Release 3 item 4: in the left-hand layout the rail is on the left, so the wide margin is too.
  const railSide = !$('focusNav').hidden ? 76 : 28;
  const points = [validPos(start) ? start : null, landing, course.front, course.green, course.back, pinAt()].filter(validPos);
  frameView(host, points, {top:48, bottom, left:leftHand() ? railSide : 28, right:leftHand() ? 28 : railSide});
  shotFrameKey = n() + '/landing';
  wholePill();
}
function frameShotInPlay(eligible, sig, d, mark) {
  const host = $('courseMap');
  // A sheet has its own view. Resume the playing map at its last scale and centre.
  if (sheetOpen()) return;
  if (!eligible || pending || planOpen || dragging || placeZoomed || previewSession || book.isEditing || firstShotPanel) return;
  // Release 3 item 4: a wet screen keeps the whole hole (the golfer could not pinch back out).
  if (wetScreen()) { if (zoomLevel(host) > 1.05) resetZoom(host); return; }
  // A weak or refreshing fix keeps the frame it had.
  if (['weak','updating'].includes(sig?.kind)) return;
  const ball = sig?.point && !onTee(sig.point) && ['good','fair','practice','placed'].includes(sig.kind) ? sig.point : null;
  const total = distanceYards(n(), d.tee, d.green), left = ball ? distanceYards(n(), ball, d.green) : total;
  const near = !!ball && total > 0 && left < total * .72;
  const key = [n(), round.hole().shots.length, near ? Math.round(left / 20) : 'hole'].join('/');
  if (key === shotFrameKey) return;
  const first = !shotFrameKey.startsWith(n() + '/');
  shotFrameKey = key;
  if (!near) { if (!first && zoomLevel(host) > 1.05) resetZoom(host); return; }
  const rail = !$('focusNav').hidden ? 76 : 28;
  frameView(host, [ball, d.green, pinAt(), mark], {top:76, bottom:150, left:leftHand() ? Math.max(44, rail) : 44, right:leftHand() ? 28 : rail});
}
$('wholeBtn').onclick = () => {
  if (compactLandingEditor()) { wholeHole(200); return; }
  if (!$('liveViewTools').hidden) {
    firstCamera='overview';
    resetTerrainOrbit($('courseMap'));
    wholeHole();
    render();
    $('trialFeatures').focus({preventScroll:true});
  } else wholeHole(200);
};
function currentDockLanding() {
  if (!practiceDockLanding || route !== 'play' || pending || firstShotPanel?.mode === 'move' || sheetOpen()) return null;
  const current = firstPracticeLanding();
  if (current?.shot.id !== practiceDockLanding.shot.id || current.kind !== practiceDockLanding.kind || current.label !== practiceDockLanding.label ||
      (current.kind !== 'map' && !isSame(current.point, practiceDockLanding.point))) return null;
  return current;
}
$('practiceLandingMap').onclick = () => {
  const landing = currentDockLanding();
  if (landing) choosePracticeLanding(landing.shot.id);
};
$('trackClubBtn').onclick = () => chooseTrackingClub();
// A new GPS fix can redraw this button between finger-down and release.
let pressedPlaceContext = null, pressedTrialAction = null;
function trialActionKey() {
  if (!usesTrackingHandoff()) return null;
  const button = $('trackBtn');
  return JSON.stringify([shotContext(), button.dataset.kind, button.dataset.club, button.getAttribute('aria-label')]);
}
$('trackBtn').onpointerdown = event => {
  if (event.isPrimary !== false) {
    pressedTrialAction = event.button === 0 ? trialActionKey() : null;
    pressedPlaceContext = event.button === 0 && $('trackBtn').dataset.kind === 'place' ? shotContext() : null;
  }
};
$('trackBtn').onpointercancel = () => { pressedPlaceContext = null; pressedTrialAction = null; };
$('trackBtn').onclick = event => {
  if (previewSession) return;
  const trialPress = event?.detail ? pressedTrialAction : null;
  pressedTrialAction = null;
  const placePress = event?.detail ? pressedPlaceContext : null;
  pressedPlaceContext = null;
  if (trialPress !== null && trialPress !== trialActionKey()) {
    if (frontNineTracking()) toast('The button changed with your position. Tap again.');
    return;
  }
  if (placePress !== null && placePress !== shotContext()) return;
  if (!isCourse() && (event?.detail > 1 || firstShotPanel?.mode === 'move')) return;
  if (isCourse() && firstShotPanel) firstShotPanel = null;
  if (practiceDockLanding) {
    const landing = currentDockLanding();
    if (!landing) render();
    else if (landing.kind === 'map') choosePracticeLanding(landing.shot.id);
    else finishPracticeLanding(landing.shot.id, landing.point);
    return;
  }
  const {club, shotContext:context, teeRecommendation, kind:tappedKind} = $('trackBtn').dataset;
  // Hole 12 with his target: Track still tracks, from the ball, after stepping back to it.
  const track12 = hasPlayViews(n()) && casual() && !!currentTarget() && $('trackBtn').dataset.kind === 'track';
  if (firstCamera !== 'model-ground' && measurementView()) { returnToBallOnMap(); if (!track12) return; }
  if (activeGroundView() && groundView.label !== 'Ball position') { leaveModel(); if (!track12) return; }
  const startPuttingTapped = $('trackBtn').dataset.startPutting === 'true';
  const placeTapped = placePress !== null || $('trackBtn').dataset.kind === 'place';
  const st = trackState(signal(startPuttingTapped));
  if (tappedKind === 'water' || st.kind === 'water') {
    if (st.kind === 'water' && tappedKind === st.kind) reviewWaterBall(signal(true));
    else render();
    return;
  }
  // Release 2 item 1: the blue receipt is a receipt; "Mark landing" moved to Shots, Fix, Move where it finished.
  // 42.0.2 (review 01): inside the hold a tap on it opens Track another's question ("Another ball, or play this one?"), the
  // same as the strip's Track another. The tap itself records nothing.
  if (tappedKind === 'recorded' || st.kind === 'recorded') {
    if (tappedKind === 'recorded' && shotInHold(st.shot?.id, st)) askAnotherBall(st.shot.id);
    // 42.0.7 (item 3): with a provisional in the air the receipt brings its strip back (Undo takes back that ball only).
    else if (tappedKind === 'recorded' && !showPendingProvisional(st.shot?.id)) render();
    else if (tappedKind !== 'recorded') render();
    return;
  }
  wholeHole();
  if (st.kind === 'check-landing' || tappedKind === 'check-landing') {
    if (st.kind === 'check-landing' && tappedKind === st.kind) resolveMarkedStart(signal(true));
    else render();
    return;
  }
  if (st.puttingGreen) {
    showPuttingGreen($('trackBtn'), st.point);
  } else if (placeTapped || (st.kind === 'place' && !startPuttingTapped)) {
    beginPlace();
  } else if (startPuttingTapped) {
    // Capture only when the golfer tapped the explicit action, using a fresh fix at tap time.
    const ball = st.startPutting && (st.puttingOrigin === 'placed' ? st.point : greenBallLocation());
    openFirstGreen($('trackBtn'), ball ? {ball:{...ball}, startedPuttingHere:true} : {});
    if (!ball) toast('Location changed. You can still enter your putts.');
  } else if (st.kind === 'putts') {
    if (st.practicePutting) {
      openFirstGreen($('trackBtn'), {practicePutting:true, ball:{...st.point}});
    } else {
      const h = round.hole();
      const knownPutt = recordedPuttStart(n(), h.puttStart || h.shots.at(-1)?.end);
      const placed = signal().kind === 'placed' ? recordedPuttStart(n(), st.point) : null;
      const continuingHere = knownPutt && !!greenBallLocation();
      openFirstGreen($('trackBtn'), placed ? {ball:{...placed}, startedPuttingHere:true} : continuingHere ? {startedPuttingHere:true} : {});
    }
  } else if (st.kind === 'shots') openFirstShotReview(false, 'trackBtn');
  else if (st.kind === 'start') openStart();
  else if (st.kind === 'finish') openFinish();
  else if (st.kind === 'next') advance(n());
  else if (st.kind === 'score') openCard(n(), $('trackBtn'), null, {view:'fix'});
  else {
    if (quickTrack() && (club || practiceTracking())) track(false, {club:club || null, context, teeRecommendation:teeRecommendation === 'true'});
    else track();
    // On a mapped hole, the caddie strip sets the camera inset. Hiding it
    // on a timer would move the Green button as the golfer reaches for it.
    if (!hasPlayViews(n()) && caddieOn() && st.kind === 'track') {
      flightUntil = Date.now() + 6000;
      render();
      setTimeout(() => { if (route === 'play') render(); }, 6100);
    }
  }
};
// The bar never changes: each item opens its sheet over the map, and a second tap puts it away.
$('cardBtn').onclick = () => { if (previewSession) return; if (sheetOpen() === 'card') closeSheet(cardDraft?.greenDraft || cardDraft?.view === 'fix' ? 'dismiss' : undefined); else openCard(n(), $('cardBtn'), null, {view:'page'}); };
$('bagBtn').onclick = () => { if (sheetOpen() === 'bag') closeSheet(); else openBagSheet(); };
$('statsBtn').onclick = () => { if (sheetOpen() === 'stats') closeSheet(); else openStatsSheet(); };
$('roundBtn').onclick = () => { if (['round', 'settings'].includes(sheetOpen())) closeSheet(); else openRoundSheet(); };
if(clubhouseTrial){
  $('homeBtn').querySelector('span').textContent='Exit test';
  $('homeBtn').setAttribute('aria-label','Exit Jamie’s test round');
}
$('homeBtn').onclick = () => {
  if (sheetOpen() === 'card' && cardDraft) {
    const draft = cardDraft, recorded = round.hole(draft.hole);
    if (draft.putts !== (recorded.putts ?? null) || draft.grossAdjusted || draft.firstPuttMark || draft.greenDraft) {
      toast('Save your card changes first, or close Card to discard the edits.');
      return;
    }
  }
  hideBar();
  if(clubhouseTrial){location.assign(new URL('../#welcome',location.href).href);return}
  go('home');
};
$('shotsBtn').onclick = () => {
  if (preview() || pending || book.isEditing || !round.state.tracking) return;
  hideBar();
  if (firstShotPanel) closeFirstShotPanel();
  else openFirstShotReview(false, 'shotsBtn');
};
$('holeBtn').onclick = () => { if (sheetOpen() === 'round') closeSheet(); else openRoundSheet(); };
const groundShotMemo = new Map();
function groundShot(view, practiceMove = false) {
  if (holeDone(round.hole())) return {silent:'distances'};
  if (counting()) return {silent:'distances'};
  if (onGreen(n(), view.point)) return {silent:'green'};
  if (!caddieOn() && !practiceMove) return {silent:'off'};
  const saved = adviceCarries(), carries = saved;
  if (!carries?.length) return {silent:'carries'};
  // 42.0.9 (item 1(b)): Ground plans from complete inputs too, never from half-loaded ground, bag or weather.
  if (!planInputsReady()) return {silent:'ground'};
  const p = view.point, tee = nearestLie(p) === 'tee' || isSame(p, data().tee);
  const pin = pinAt(), w = wind(), pl = playsEnabled();
  const actualBall = view.label === 'Ball position';
  const pick = !actualBall ? {} : tee && cardHole().par >= 4 ? planChoice.get(planKey()) || {} : {club:caddiePick.get(pickKey())};
  // Hole 12: from the ball, Ground gives the very answer Plan and 3D give, never a second one.
  if (hasPlayViews(n()) && actualBall && saved.length) {
    const a = caddieAdvice();
    // The same tee box or the same lie: the one answer. Further off, the shown answer still wins a tie.
    if (a && !a.silent && caddieMemo.at && distanceYards(n(), caddieMemo.at, p) < 15) {
      const club = carries.find(c => c.name === a.club?.name);
      return {...a, ballAdvice:a, stock:club?.carryYd, playingTotal:club?.playingTotalYd, source:club?.source, sample:club?.source === 'sample'};
    }
  }
  const steady12 = hasPlayViews(n()) && actualBall && !pick.club ? steadyPick() : null;
  const key = JSON.stringify([n(), p, tee, pin, w, pl, unit, pick, carries, !saved.length, boundaries(n()), bagSeed()?.driverOval8in10, steady12?.club, caddieModel(), groundState(n())]);
  if (!groundShotMemo.has(key)) {
    const advice = planCaddieShot(p, tee ? 'tee' : 'fairway', carries, pin, w, pl, steady12 ? {...pick, prefer:steady12} : pick);
    const club = carries.find(c => c.name === advice.club?.name);
    // Two answers are kept: one draw can ask from the mark and from where the ball stops short of it.
    if (groundShotMemo.size >= 2) groundShotMemo.delete(groundShotMemo.keys().next().value);
    groundShotMemo.set(key, {...advice, personal:!!pick.club && pick.club === advice.club?.name, stock:club?.carryYd, playingTotal:club?.playingTotalYd, source:club?.source, sample:!saved.length || club?.source === 'sample'});
  }
  return groundShotMemo.get(key);
}
let groundCardState = null;
// Ground's rows as legs of the one landing-target strip.
function groundStripLegs(rows, stop, targetLeg) {
  return rows.map(row => {
    const hint = row.action === 'green' ? 'View green' : row.action === 'details' ? 'Shot details' :
      row.action === 'viewpoint' ? (stop ? 'View from where it finishes' : 'View from target') : '';
    const inbound = row.id === 'in' && targetLeg;
    return {kind:row.id === 'in' ? 'target' : 'green', label:row.label, num:inbound ? inbound.num : row.num, plays:inbound ? inbound.plays : row.playsNum,
      club:row.club?.name || null, clubName:row.club ? clubDisplayName(row.club) : null, note:row.note, short:row.short ?? null, quip:row.quip || null,
      ...(inbound ? {club:inbound.club, clubName:inbound.clubName, note:inbound.note, short:inbound.short,
        measuredClub:inbound.measuredClub, measuredClubName:inbound.measuredClubName, measuredNote:inbound.measuredNote} : {}),
      action:row.action ? {attrs:'data-ground-leg="' + row.id + '"', popup:row.action !== 'viewpoint', hint} : null};
  });
}
// Ground from a landing target stands on it, or where the ball stops when no stock club reaches it:
// the place the next shot is really played from, as the map draws it.
function standAtTarget(mark) {
  if (wetGroundTarget(mark)) { standAtPlayingPosition(); return; }
  const stop = !previewSession && targetInfo(signal())[0]?.reach?.point;
  openGroundAt(stop || mark, stop ? 'Shot finish' : 'Landing target');
}
function wetGroundTarget(mark) {
  return hasPlayViews(n()) && !!mark && lieAt(n(), mark) === 'water';
}
function setGroundLegs(markup) {
  const legs = $('groundLegs');
  if (legs.dataset.markup === markup) return;
  const focused = legs.contains(document.activeElement) ? document.activeElement.dataset : {};
  legs.innerHTML = markup;
  legs.dataset.markup = markup;
  for (const [key, attr] of [['map','data-map'], ['groundLeg','data-ground-leg'], ['groundAct','data-ground-act']]) {
    if (focused[key]) legs.querySelector('[' + attr + '="' + focused[key] + '"]')?.focus({preventScroll:true});
  }
  fitTargetStrip(legs.querySelector('.target-strip'));
}
function renderGroundCard(sig, mark, info = [], showCaddie = false) {
  const view = groundView, goalPoint = goal(), goalLabel = pinAt() ? 'Pin' : 'Middle of the green';
  const wetMark = wetGroundTarget(mark);
  const weak = sig.kind === 'weak', noFix = weak && !validPos(sig.point);
  const atBall = view.label === 'Ball position' || (noFix && isSame(view.point, data().tee) && view.label === mapTeeLabel());
  const fixCard = hasPlayViews(n()) && casual() && atBall ? twelfthCard(noFix ? {...sig, point:null} : sig, null, [], false) : null;
  if (fixCard?.message || (showCaddie && weak && atBall && !mark)) {
    groundCardState = null;
    if (view.aim || view.cardAim || view.aimLabel || view.aimInWater) groundView = {...view, aim:null, aimLabel:'', aimKind:'', aimInWater:false, cardAim:null};
    const paused = fixCard || {message:'Paused: GPS weak' + (sig.age != null ? ' · last fix ' + agoText(sig.age) : ''), weak:true};
    setGroundLegs(caddieCardHtml({...paused, why:'', clear:mark ? 'data-ground-act="cleartarget"' : ''}));
    $('groundAction').hidden = true;
    $('groundSample').hidden = true;
    return;
  }
  const measuredOrigin = playsOrigin(sig);
  const ball = measuredOrigin || sig.point || data().tee;
  const isTee = !round.hole().shots.length && (isSame(ball, data().tee) || lieAt(n(), ball) === 'tee');
  const via = mark || (!previewSession && view.label === 'Dropped viewpoint' && !isSame(view.point, ball) ? view.point : null);
  const hasInbound = via && !isSame(ball, via);
  const origin = hasInbound ? ball : via || view.point;
  const originLabel = hasInbound || isSame(origin, ball) ? (isTee ? 'Tee' : 'Ball') : view.label;
  const viewAt = point => isSame(point, view.point) ? view : {point, label:'Landing target'};
  let shotFrom = via || origin;
  let advice = previewSession || wetMark ? null : groundShot(viewAt(shotFrom));
  const sample = !!advice?.sample;
  const carries = !wetMark && caddieOn() && !holeDone(round.hole()) ? adviceCarries() : [];
  const firstAdvice = hasInbound && mark && carries.length ? caddieAdvice(sig) : null;
  // The shot to the mark, as the map has it. If none of the golfer's own clubs reaches the mark, the ball
  // stops short of it, and the next shot, the Caddie's advice and the view all start from there.
  const lead = mark && hasInbound && carries.length && !sample ? info[0] : null;
  const stop = lead?.reach?.point || null;
  if (stop) { shotFrom = stop; advice = groundShot(viewAt(stop)); }
  // Retain a selected aim across the Caddie switch only at the same viewpoint and pin.
  const priorAim = view.cardAim || {};
  const aim = groundMeasurementAim({...priorAim, point:shotFrom}, advice, goalPoint);
  const aimText = aim && (advice?.aimText || priorAim.text || 'Caddie aim');
  view.cardAim = aim ? {aim, aimFrom:shotFrom, goal:goalPoint, text:aimText} : null;
  const distinctAim = aim && !isSame(aim, goalPoint);
  const useAim = !!distinctAim && (view.cardDestination ? view.cardDestination === 'aim' : !hasInbound);
  const rows = groundPlanRows({
    origin, originLabel, via:hasInbound ? via : null, viaLabel:mark ? 'Target' : 'Viewpoint',
    stop, stopLabel:stop ? 'From where ' + (lead.clubName || lead.club) + ' finishes' : '',
    goal:goalPoint, goalLabel, aim, aimLabel:aimText, useAim,
    measure(from, to, {id, usesAim}) {
      const yards = distanceYards(n(), from, to);
      const delta = adjustment(id === 'in' ? measuredOrigin : from, to);
      const adjusted = Math.max(0, yards + (delta?.total || 0));
      let pick;
      if (carries.length) {
        if (id === 'in' && markOnAim(firstAdvice)) pick = {club:firstAdvice.club.name, note:firstAdvice.part ? 'Part swing' : ''};
        else if (id === 'out' && advice?.club && (usesAim || isSame(advice.aim, to))) pick = {club:advice.club.name, note:advice.part ? 'Part swing' : ''};
        else if (yards >= 12 && !(id === 'out' && onGreen(n(), from))) pick = clubFor(adjusted, onTee(from) && cardHole().par >= 4, from, to, carries);
      }
      // The first shot's shortfall is the map's own figure. The approach's is its own club's.
      const shortOf = id === 'in' ? (stop && pick?.club === lead.club ? lead.short : null) : shortBy(pick);
      const action = groundLegAction({id, usesAim, greenAim:usesAim && onGreen(n(), to),
        greenAvailable:hudDestination($('hudNums').dataset.mode) === 'pin',
        canMove:!wetMark && !isSame(view.point, id === 'in' && stop ? stop : to), hasDetails:!!(pick || (id === 'out' && distinctAim) || mark), preview:previewSession});
      return {distance:fmt(yards), plays:delta ? fmt(adjusted) : null, num:num(yards), playsNum:delta ? num(adjusted) : null,
        club:carries.find(c => c.name === pick?.club), note:pick?.note || '', short:shortOf, quip:id === 'in' && shortOf != null ? banterFor(lead) : null, action};
    }
  });
  const selected = rows.at(-1);
  // From the tee/ball the marker is the landing target. Standing at that target
  // it is the selected approach destination; its label and card share one leg.
  // The same holds standing where the ball stops short of the target.
  const guide = showCaddie && (!wetMark || (!weak && isPilotHole(n()) && isSame(view.point, ball))) ? groundShot(view) : null;
  const canGuide = !!(guide?.club && guide.centre && !guide.silent && (!wetMark || dryFrontNineAim(guide)));
  const expanded = canGuide && !aimLineHidden();
  const trial = hasPlayViews(n());
  const lookingAtMark = !!mark && !isSame(view.point, mark) && !(stop && isSame(view.point, stop));
  let marker = previewSession ? null : lookingAtMark ? mark : selected.to;
  const personal = trial && lookingAtMark && !!marker;
  const aimInWater = wetMark && personal;
  const atGuide = expanded && marker && distanceYards(n(), marker, guide.centre) < 1;
  const groundLine = expanded ? {from:view.point, to:guide.centre,
    ...(trial ? {colour:'#f6ecd0', endRing:!(personal && atGuide), ringColour:'#ffdb70'} : {})} : null;
  // At a shared endpoint the golfer keeps the crosshair and distance. The guide keeps its dotted line.
  if (atGuide && !personal) marker = null;
  let aimKind = '';
  if (trial && marker) aimKind = personal ? 'target' : selected.usesAim ? 'caddie' : 'flag';
  const focusGroundUi = $('playPage').classList.contains('map-focus') && !previewSession;
  if (focusGroundUi) { marker = null; aimKind = ''; }
  const markerRow = rows.find(row => isSame(row.from, view.point) && isSame(row.to, marker));
  const markerLabel = !marker ? '' : markerRow ? (markerRow.plays ? 'Plays ' + markerRow.plays : markerRow.distance) :
    isSame(marker, mark) ? 'Landing target' : fmt(distanceYards(n(), view.point, marker));
  if (!isSame(view.goal, goalPoint) || (marker !== view.aim && !isSame(view.aim, marker)) || view.aimLabel !== markerLabel || (view.aimKind || '') !== aimKind || !!view.aimInWater !== aimInWater) {
    groundView = {...view, goal:goalPoint, goalLabel:goalWord(), aim:marker, aimLabel:markerLabel, aimKind, aimInWater};
  }
  groundCardState = {rows, mark, stop, guide, groundLine, goalLabel, aimText, distinctAim, useAim, sample, context:planKey()};
  // The same strip as Plan and 3D, in the same seat. Its halves keep Ground's own actions.
  const aimRow = canGuide ? caddieAimRow({aligned:false, expanded, personal:guide.personal, club:guide.club.label || guide.club.name, cross:adviceCross(guide)}) : '';
  // Hole 12: the same Caddie card as Plan and 3D, in the same seat, when standing at the ball.
  const twelfthGround = hasPlayViews(n()) && casual() && caddieOn() && !mark && canGuide && !previewSession && view.label === 'Ball position';
  const ballCard = twelfthGround && guide.ballAdvice ? twelfthCard(sig, guide.ballAdvice, [], false) : null;
  // The player’s marked inbound shot has the same origin and picks in all three views.
  const compareTargetClubs = hasClubPatterns(n()) && !!mark && !weak && !sample && showCaddie && playsEnabled() && !wetMark;
  let rowMarkup = '';
  if (focusGroundUi && mark && !wetMark) {
    const standingAtTarget = !atBall && (isSame(view.point, mark) || (stop && isSame(view.point, stop)));
    const stripHtml = targetStripHtml(groundStripLegs(rows, stop, compareTargetClubs ? lead : null), {
      unit, compareTargetClubs, labelTarget: true, label: 'Your target',
      clear: 'data-ground-act="cleartarget"'
    });
    const arcOn = !aimLineHidden();
    const jumpBtn = standingAtTarget
      ? '<button type="button" class="decade-pill" data-ground-act="standball">At my ball</button>'
      : '<button type="button" class="decade-pill" data-ground-act="standtarget">Stand at target</button>';
    const whyBtn = (guide?.club || caddieAdvice()) ? '<button type="button" class="decade-why-btn" data-map="aimwhy">Why?</button>' : '';
    const targetTools = '<div class="decade-strip-tools">' +
      '<div class="decade-tool-pills" role="group" aria-label="Ground target controls">' +
        (standingAtTarget ? '' : '<button type="button" class="decade-pill" data-map="aimline" aria-pressed="' + String(arcOn) + '">Arc <span>' + (arcOn ? 'On' : 'Off') + '</span></button>') +
        jumpBtn +
      '</div>' +
      whyBtn +
    '</div>';
    // 42.0.9 (item 5): the wind across his own line to the target, under the strip, while he is not standing at the target.
    const groundCross = standingAtTarget ? null : targetCross(mark, measuredOrigin || ball);
    rowMarkup = '<div class="decade-strip-wrap target-drawer-wrap">' +
      '<div class="decade-strip target-drawer">' +
        (standingAtTarget ? '<div class="decade-strip-top"><span class="decade-strip-note">Previewing from your target</span></div>' : '') +
        stripHtml + crossNoteHtml(groundCross, 'p') +
        targetTools +
      '</div></div>';
  } else {
    rowMarkup = twelfthGround ? caddieCardHtml(ballCard || {num:num(guide.realYd), unit, where:'to aim · ' + aimWords(guide),
        plays:playsEnabled() && guide.plays ? num(guide.stopsYd) : null, club:guide.club.name, clubDashed:!!guide.part,
        why:'data-map="aimwhy"', line3:guide.sample ? 'Sample carries' : '', cross:adviceCross(guide)?.text || ''}) :
      (wetMark ? '<div class="map-card dark"><p>Target is in the water. Clear it or move it in Plan.</p></div>' : '') + aimRow +
      targetStripHtml(groundStripLegs(rows, stop, compareTargetClubs ? lead : null), {unit, compareTargetClubs, label:mark ? 'Landing target' : 'Distances from here',
      clear:mark && !previewSession ? 'data-ground-act="cleartarget"' : ''});
  }
  setGroundLegs(rowMarkup);
  $('groundAction').textContent = advice?.sample ? 'Enter my carries' : 'Add my carries';
  $('groundAction').hidden = focusGroundUi || !(advice?.silent === 'carries' || advice?.sample);
  $('groundSample').hidden = true;
}
$('groundLegs').onclick = event => {
  const groundAct = event.target.closest('[data-ground-act]')?.dataset.groundAct;
  if (groundAct === 'cleartarget') {
    if (activeGroundView()) {
      clearTarget();
      caddieDrawerOpen = false;
      standAtPlayingPosition();
    } else {
      actOnTarget('cleartarget');
    }
    return;
  }
  if (groundAct === 'standtarget') {
    const m = currentTarget();
    if (m) standAtTarget(m);
    return;
  }
  if (groundAct === 'standball') {
    standAtPlayingPosition();
    return;
  }
  const action = event.target.closest('[data-map]')?.dataset.map;
  if (action === 'aimline') { toggleTwelfthAim(); return; }
  if (action === 'aimwhy') {
    const guide = groundCardState?.guide;
    if (!guide?.club || (guide.ballAdvice && guide.ballAdvice === caddieAdvice())) {
      if (caddieAdvice()) openWhy();
      return;
    }
    const title = guide.club.name + ' · ' + guide.aimText;
    const sheet = openSheet({name:'ground-aim-why', label:'Caddie aim from here', html:
      '<div class="sheet-head"><h2 class="sheet-title">' + esc(title) + '</h2><button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' +
      '<p class="muted small">From ' + esc(groundView.label.toLowerCase()) + (guide.sample ? ' · Sample carries' : '') + '</p>' +
      '<ul class="why-list">' + guide.reasons.map(reason => '<li>' + esc(reason) + '</li>').join('') + '</ul>' + whyAimLineControl(),
      onClick:(act, button, sheet) => { if (act === 'close') sheet.close(); else if (act === 'aimline') toggleWhyAimLine(button); },
      onClose:() => $('groundLegs').querySelector('[data-map="aimwhy"]')?.focus({preventScroll:true})});
    sheet.body.querySelector('[data-act="close"]').focus({preventScroll:true});
    return;
  }
  const opener = event.target.closest('[data-ground-leg]');
  const id = opener?.dataset.groundLeg;
  const state = groundCardState, row = state?.rows.find(r => r.id === id);
  const view = activeGroundView();
  if (!row || !view || state.context !== planKey()) return;
  if (row.action === 'green') {
    const label = state.stop && isSame(row.from, state.stop) ? 'Shot finish' : isSame(row.from, view.point) ? view.label : 'Landing target';
    openPin(opener, {point:row.from, label});
    return;
  }
  if (row.action === 'viewpoint') {
    openGroundAt(state.stop || row.to, state.stop ? 'Shot finish' : 'Landing target');
    $('groundLegs').querySelector('[data-ground-leg="out"]')?.focus({preventScroll:true});
    return;
  }
  if (row.action !== 'details') return;
  const details = [row.distance + ' measured', row.plays && 'Plays ' + row.plays,
    row.club && clubDisplayName(row.club), row.short != null ? 'Finishes ' + row.short + ' ' + unit + ' short of the target' : row.note && cap(row.note),
    row.club && Number.isFinite(row.club.carryYd) && 'Stock carry ' + fmt(row.club.carryYd),
    row.club && (state.sample ? 'Sample carries' : row.club.source === 'trackman' ? 'TrackMan' : row.club.source === 'typed' ? 'Bag carry' : ''),
    row.club?.courseShotCount > 0 && 'Playing total ' + fmt(row.club.playingTotalYd)].filter(Boolean);
  const choices = id === 'out' && state.distinctAim ? '<fieldset class="ground-destinations"><legend>Measure to</legend>' +
    [['goal',state.goalLabel],['aim',state.aimText]].map(([key,label]) => '<button type="button" class="btn btn-line" data-act="' + key +
      '" aria-pressed="' + ((key === 'aim') === state.useAim) + '">' + esc(label) + '</button>').join('') + '</fieldset>' : '';
  let tools = '';
  if (state.mark) {
    tools += '<button type="button" class="btn btn-line" data-act="cleartarget">Clear target</button>';
    if (!wetGroundTarget(state.mark) && !isSame(groundView.point, state.stop || state.mark)) tools += '<button type="button" class="btn btn-line" data-act="groundhere">Ground view from here</button>';
    if (!wetGroundTarget(state.mark) && signal().kind === 'practice' && !counting() && !practiceStrokeInPlay()) tools += '<button type="button" class="btn btn-line" data-act="ballhere">' +
      (openPracticeStroke() ? 'Save as shot landing' : 'Move practice ball here') + '</button>';
  }
  const sheet = openSheet({name:'ground-leg', scrim:true, label:row.label,
    html:'<div class="sheet-head"><h2 class="sheet-title">' + esc(row.label) + '</h2><button type="button" class="sheet-x" data-act="close" aria-label="Close shot details">' +
      icon('close') + '</button></div><p>' + details.map(esc).join(' · ') + '</p>' + choices + (tools ? '<div class="stack">' + tools + '</div>' : ''),
    onClick(action, _button, dialog) {
      if (!activeGroundView() || state.context !== planKey()) { dialog.close(); return; }
      if (action === 'goal' || action === 'aim') groundView.cardDestination = action;
      dialog.close();
      if (action === 'cleartarget' || action === 'ballhere') actOnTarget(action);
      if (action === 'groundhere' && currentTarget()) standAtTarget(currentTarget());
    },
    onClose(reason) {
      if (reason !== 'replaced') requestAnimationFrame(() => ($('groundLegs').querySelector('[data-ground-leg="' + id + '"]') || $('quickGround')).focus({preventScroll:true}));
    }
  });
  sheet.body.querySelector('button').focus({preventScroll:true});
};
$('groundAction').onclick = () => {
  if (!activeGroundView() || !caddieOn()) return;
  openSheet({name: 'ground-carries', scrim: true, label: 'Add my carries', html: '<div id="groundCarryEditor"></div>'});
  editPersonalCarry($('groundCarryEditor'), () => {
    closeSheet(); render();
    const focus = $('groundAction').hidden ? visibleCaddieControl() : $('groundAction');
    focus.focus({preventScroll:true});
  });
};
function ballViewOrigin() {
  if (previewSession) return {point:data().tee, label:'Back to tee', caption:mapTeeLabel()};
  if (hasPlayViews(n()) && casual() && holeDone(round.hole())) {
    const basis = savedShotWeatherOrigin();
    return basis ? {point:basis.point, label:basis.label, caption:basis.label, landingId:basis.landingId} : null;
  }
  const sig = signal();
  if (SOLID.includes(sig.kind) && validPos(sig.point)) return {point:sig.point, label:'At my ball', caption:'Ball position'};
  const last = round.hole().shots.filter(shot => validPos(shot.end)).at(-1);
  if (last) return {point:last.end, label:'At last landing', caption:'Last landing', landingId:last.id};
  if (preview() || !round.hole().shots.length) return {point:data().tee, label:'At ' + mapTeeLabel().toLowerCase(), caption:mapTeeLabel()};
  return null;
}
function openGroundAt(point, label, landingId = null, fromTerrain = null) {
  if (counting() || !hasPlayViews(n()) || !validPos(point)) return;
  if (!firstCamera.startsWith('model-')) returnCamera = firstCamera;
  groundView = {hole:data(), context:planKey(), mark:currentTarget(), point:{...point}, goal:{...goal()}, goalLabel:goalWord(), label, landingId, fromTerrain};
  firstCamera = 'model-ground';
  pending = null;
  render();
}
function sampleMoveLabel(point) {
  return onGreen(n(), point) ? 'Sample green' : 'Sample approach';
}
function personalCarryLanding(from, carries, shot) {
  let club, advice;
  if (shot) {
    if (shot.clubSource !== 'confirmed') return null;
    const recordedName = bag.match(shot.club);
    club = carries.find(c => c.name === recordedName);
    if (!club) return null;
    const pick = {...planChoice.get(planKey()), club:club.name};
    advice = planCaddieShot(from, shot.lie === 'tee' ? 'tee' : nearestLie(from), [club], pinAt(), wind(), playsEnabled(), pick);
  } else {
    advice = groundShot({point:from, label:'Ball position'}, true);
    club = carries.find(c => c.name === advice.club?.name);
  }
  // A part-swing aim has no measured carry of its own.
  if (!club || !advice.aim || advice.part) return null;
  const aimYards = distanceYards(n(), from, advice.aim);
  if (aimYards < 1) return null;
  const carry = asPlayed([club], advice.k)[0].carryYd;
  const scale = carry / aimYards;
  const point = {x: from.x + (advice.aim.x - from.x) * scale,
                 y: from.y + (advice.aim.y - from.y) * scale};
  return validPos(point) ? {point, carry, club:club.label || club.name} : null;
}
function openPracticeStroke() {
  if (route !== 'play' || isCourse() || !casual() || !round.state.tracking || shotReview) return null;
  const hole = round.hole(), shot = hole.shots.at(-1);
  return !holeDone(hole) && shot?.end === null ? shot : null;
}
function firstPracticeLanding() {
  const shot = openPracticeStroke();
  if (!shot) return null;
  const placed = practiceBallPosition();
  // Build 57 saved a moved practice ball separately, leaving the last stroke open.
  if (validPos(placed) && !isSame(placed, shot.pos)) {
    return {shot, point:placed, kind:'placed', label:'Use this position · ' + fmt(distanceYards(n(), shot.pos, placed))};
  }
  const landing = personalCarryLanding(shot.pos, bag.carries(), shot);
  if (landing) {
    const distance = fmt(landing.carry);
    return {shot, point:landing.point, kind:'carry', shortClub:bag.match(shot.club) || shot.club, distance,
      label:'Use ' + landing.club + ' carry · ' + distance};
  }
  const sample = nextStep();
  if (sample && !isSame(sample, shot.pos)) {
    return {shot, point:sample, kind:'sample', label:onGreen(n(), sample) ? 'Use sample green' : 'Use sample approach'};
  }
  return {shot, point:null, kind:'map', label:'Choose landing on map'};
}
function choosePracticeLanding(shotId) {
  if (!shotId || openPracticeStroke()?.id !== shotId) return;
  const camera = firstCamera;
  firstCamera = 'overview';
  closeSheet();
  startLandingDraft(shotId, null, camera);
  focusShotPanel('cancel');
}
function finishPracticeLanding(shotId, point, {keepView = false} = {}) {
  const hole = n(), shot = openPracticeStroke();
  if (!shot || shot.id !== shotId || !validPos(point)) return false;
  const previous = {...positions[hole]}, previousOverride = landingOverride, camera = firstShotPanel?.practiceCamera;
  if (!round.edit(shotId, {end:point})) return false;
  // The recorded finish is also the practice ball, including after reload. Keep
  // its origin as the fallback if this stroke or its landing is taken back.
  positions[hole] = {...shot.pos};
  if (hole === 1 && landingOverride?.id === shotId) landingOverride = null;
  else if (landingOverride?.[hole]?.id === shotId) { landingOverride = {...landingOverride}; delete landingOverride[hole]; }
  savePrefs();
  if (camera) { firstCamera = camera; firstShotPanel = null; }
  pending = null;
  clearTarget();
  hideBar();
  rememberLandingUndo(shotId, () => {
    positions[hole] = previous;
    landingOverride = previousOverride;
    savePrefs();
    if (!keepView && firstCamera === 'model-ground') openGroundAt(previous, 'Ball position');
  });
  announceLanding(shot,point);
  if (keepView) render();
  else if (hasPlayViews(hole) && (prefs.followGround === true || firstCamera === 'model-ground')) openGroundAt(point, 'Ball position');
  else { wholeHole(); render(); }
  return true;
}
function choosePracticeMove() {
  const sig = signal();
  if (sig.kind !== 'practice') return;
  const savedChoice = firstPracticeLanding();
  if (savedChoice?.kind === 'placed') { finishPracticeLanding(savedChoice.shot.id, savedChoice.point); return; }
  const sample = nextStep();
  if (!sample) return;
  const carries = casual() ? bag.carries() : [];
  if (!carries.length) { movePracticeBall(sample); return; }
  const origin = sig.point, context = planKey();
  const latest = round.hole().shots.at(-1);
  const shot = latest && !latest.end && isSame(latest.pos, origin) ? latest : null;
  const landing = personalCarryLanding(origin, carries, shot);
  const left = point => fmt(distanceYards(n(), point, goal())) + ' to ' + goalWord();
  const option = (act, title, description) => '<button type="button" class="start-answer" data-act="' + act + '"><b>' + title + '</b><span><small>' + esc(description) + '</small></span></button>';
  const html = '<div class="sheet-head"><h2 class="sheet-title">Move practice ball</h2><button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' +
    (landing ? option('club-landing', shot ? 'Use my club’s landing' : 'Use suggested landing', landing.club + ' · ' + fmt(landing.carry) + ' carry · ' + cap(lieAt(n(), landing.point)) + ' · ' + left(landing.point)) : '') +
    (shot && shot.clubSource !== 'confirmed' ? option('choose-club', 'Choose the club I hit', 'Estimate the landing using its carry') : '') +
    option('sample', sampleMoveLabel(sample), 'Course waypoint · ' + left(sample));
  openSheet({name:'practice-move', label:'Move practice ball', html, onClick:(act, _button, sheet) => {
    if (act === 'close') { sheet.close(); return; }
    const point = act === 'sample' ? sample : act === 'club-landing' ? landing?.point : null;
    sheet.close();
    if (planKey() !== context || !casual() || signal().kind !== 'practice' || !isSame(signal().point, origin)) return;
    if (act === 'choose-club' && shot && round.hole().shots.at(-1)?.id === shot.id) clubSheet(shot.id, false, choosePracticeMove);
    else if (point && (!savedChoice || openPracticeStroke()?.id === savedChoice.shot.id)) movePracticeBall(point);
  }});
}
function movePracticeBall(point) {
  const shot = openPracticeStroke();
  if (shot) { finishPracticeLanding(shot.id, point); return; }
  setPos(point);
  if (hasPlayViews(n()) && !counting() && signal().kind === 'practice' && prefs.followGround === true) openGroundAt(point, 'Ball position');
}
let modelOwner = null, appliedModelPreset = '', modelPhase = '';
let flyoverState = 'idle';
let activeTracer = null;
let hole1Flyover = null;
let decadeClub = null;
let decadeApproachMode = 'decade';
let caddieDrawerOpen = false;
let caddieDrawerExpanded = false;
let groundVisualState = null;

function groundSkyMode() {
  const code = round.state.wind?.weatherCode ?? homeWeather?.weatherCode;
  if (code == null) return 'overcast';
  if (code <= 1) return 'clear';
  if (code === 2) return 'partly';
  if (code >= 51) return 'rain';
  return 'overcast';
}
function groundHorizonHazards(hole, fromPt, goalPt) {
  if (!hole || !fromPt || !goalPt) return [];
  const toGreenYd = distanceYards(hole.number, fromPt, goalPt);
  if (!Number.isFinite(toGreenYd) || toGreenYd < 35) return [];
  const features = yardageHazards(hole), out = [];
  for (const [kind, title] of [['water', 'Water'], ['sand', 'Bunker']]) {
    if (isPar3Trial(hole.number) && kind === 'water') continue;
    const rings = features?.[kind] || [];
    let best = null;
    for (const ring of rings) {
      if (!ring?.length) continue;
      let nearest = null, bestYd = Infinity;
      for (const [x, y] of ring) {
        const yd = distanceYards(hole.number, fromPt, {x, y});
        if (yd < bestYd) { bestYd = yd; nearest = {x, y}; }
      }
      if (!nearest || bestYd < 20 || bestYd > toGreenYd + 28) continue;
      const toPin = distanceYards(hole.number, nearest, goalPt);
      if (toPin > toGreenYd + 18) continue;
      if (!best || bestYd < best.yd) best = {kind, label: title + ' ' + num(bestYd), point: nearest, yd: bestYd};
    }
    if (best) out.push({kind: best.kind, label: best.label, point: best.point});
  }
  return out.slice(0, 3);
}

const HOLE1_FLYOVER_KEYS = [
  {t: 0.00, focus: [58, 6],   yaw: -0.06, pitch: 0.34, d: 118},
  {t: 0.36, focus: [168, -2], yaw:  0.14, pitch: 0.36, d: 112},
  {t: 0.72, focus: [262, 1],  yaw: -0.22, pitch: 0.44, d: 86},
  {t: 1.00, focus: [294, -1], yaw:  0.42, pitch: 0.56, d: 68}
];

function buildFlyoverKeys(holeNum) {
  if (holeNum === 1) return HOLE1_FLYOVER_KEYS;
  const h = HOLES[holeNum];
  if (!h?.tee || !h?.green || !h?.source) return HOLE1_FLYOVER_KEYS;
  const toST = pt => [h.source.top - pt.y * h.heightM, (pt.x - 0.5) * h.widthM + h.source.mid];
  const [s0, t0] = toST(h.tee);
  const [s1, t1] = toST(h.green);
  const len = Math.max(80, Math.hypot(s1 - s0, t1 - t0));
  const lerpST = (u, tOff = 0) => [s0 + (s1 - s0) * u, t0 + (t1 - t0) * u + tOff];
  if (len < 220) {
    return [
      {t: 0.00, focus: lerpST(0.22, 4),  yaw: -0.08, pitch: 0.34, d: Math.max(76, Math.min(104, len * 0.54))},
      {t: 0.55, focus: lerpST(0.68, -2), yaw:  0.14, pitch: 0.42, d: Math.max(68, Math.min(88,  len * 0.44))},
      {t: 1.00, focus: lerpST(0.98, 0),  yaw:  0.38, pitch: 0.54, d: 64}
    ];
  }
  const dStart = Math.max(96, Math.min(138, len * 0.36));
  return [
    {t: 0.00, focus: lerpST(0.18, 5),  yaw: -0.06, pitch: 0.34, d: dStart},
    {t: 0.36, focus: lerpST(0.52, -3), yaw:  0.14, pitch: 0.37, d: Math.max(92, dStart - 8)},
    {t: 0.72, focus: lerpST(0.84, 2),  yaw: -0.20, pitch: 0.45, d: 84},
    {t: 1.00, focus: lerpST(0.98, 0),  yaw:  0.40, pitch: 0.56, d: 68}
  ];
}

function sampleHole1Flyover(u, keys = HOLE1_FLYOVER_KEYS) {
  const x = Math.max(0, Math.min(1, u));
  let i = 0;
  while (i < keys.length - 2 && x > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1];
  const f = (x - a.t) / Math.max(0.0001, b.t - a.t);
  // Smooth cubic ease across each segment for drone-like inertia.
  const e = f * f * (3 - 2 * f);
  const lerp = (v0, v1) => v0 + (v1 - v0) * e;
  return {
    focus: [lerp(a.focus[0], b.focus[0]), lerp(a.focus[1], b.focus[1])],
    yaw: lerp(a.yaw, b.yaw),
    pitch: lerp(a.pitch, b.pitch),
    d: lerp(a.d, b.d)
  };
}

function stopHole1Flyover(resetView = false, redraw = false) {
  if (!hole1Flyover) return;
  if (hole1Flyover.raf) cancelAnimationFrame(hole1Flyover.raf);
  hole1Flyover = null;
  if (resetView) resetTerrainOrbit($('courseMap'));
  else setTerrainFlyoverPose($('courseMap'), null);
  updateFlyoverControl();
  if ($('quickFlyover')) $('quickFlyover').firstElementChild.textContent = 'Drone';
  if (redraw) render();
}

function startHole1Flyover() {
  const holeNum = n();
  if (counting() || !hasPlayViews(holeNum)) return;
  stopHole1Flyover(false);
  activeTracer = null;
  focusViewsOpen = false;
  const reducedMotion = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const keys = buildFlyoverKeys(holeNum);
  const state = {hole: holeNum, keys, raf: 0, startedAt: 0, durationMs: 8000, state: 'playing'};
  hole1Flyover = state;
  if(mapTask91){view='lidar';render()}else chooseMap('3d', true);
  updateFlyoverControl();
  if ($('quickFlyover')) $('quickFlyover').firstElementChild.textContent = 'Stop';
  const host = $('courseMap');
  const tick = now => {
    if (hole1Flyover !== state || n() !== holeNum || counting() || !firstView().startsWith('lidar')) {
      stopHole1Flyover(false);
      return;
    }
    if (!state.startedAt) {
      const ok = setTerrainFlyoverPose(host, sampleHole1Flyover(reducedMotion ? 1 : 0, keys));
      if (!ok) {
        state.raf = requestAnimationFrame(tick);
        return;
      }
      state.startedAt = now;
    }
    const u = reducedMotion ? 1 : Math.min(1, (now - state.startedAt) / state.durationMs);
    setTerrainFlyoverPose(host, sampleHole1Flyover(u, keys));
    if (u < 1) {
      state.raf = requestAnimationFrame(tick);
    } else {
      state.raf = 0;
      state.state = 'done';
      updateFlyoverControl();
      if ($('quickFlyover')) $('quickFlyover').firstElementChild.textContent = 'Drone';
    }
  };
  state.raf = requestAnimationFrame(tick);
}

function launchHole1Tracer(aim91, recorded) {
  const holeNum = n();
  if (counting() || !hasPlayViews(holeNum)) return;
  focusViewsOpen = false;
  if (hole1Flyover) stopHole1Flyover(true);
  const d = data(), r = round.hole(), sig = signal();
  const mark = currentTarget();
  let from = null, to = null, club = 'Driver';
  if (recorded) {
    from = recorded.pos;
    to = recorded.end;
    club = recorded.club || 'Shot';
  } else if (r.shots.length) {
    const lastShot = r.shots.at(-1);
    from = lastShot.pos || lastShot.point || d.tee;
    // Until the first landing is marked, preview the planned line from its start.
    to = mapTask91?.kind==='tracer'
      ? [lastShot.aim, mark].find(p=>validPos(p)&&!isSame(from,p)) || d.green
      : lastShot.end || activePoint() || d.green;
    club = lastShot.club || 'Shot';
  } else if (aim91&&validPos(aim91.point)&&validPos(aim91.from)) {
    from=aim91.from;to=aim91.point;club=aim91.club;
  } else if (mark) {
    from = playsOrigin(sig) || sig.point || d.tee;
    to = mark;
    const legs = targetInfo(sig, false);
    club = legs?.[0]?.clubName || legs?.[0]?.club || 'Target';
  } else {
    const rawAdv = caddieAdvice(sig);
    const adv = rawAdv && !rawAdv.silent ? rawAdv : null;
    from = adv?.from || sig.point || d.tee;
    to = adv?.centre || {x: d.tee.x * 0.32 + d.green.x * 0.68, y: d.tee.y * 0.32 + d.green.y * 0.68};
    club = adv?.club?.label || clubWords(adv?.club?.name || '') || 'Driver';
  }
  const distYd = distanceYards(holeNum, from, to);
  const apexM = Math.max(15, Math.min(32, distYd * 0.125));
  const w = wind();
  const wSpd = Number(w?.mph);
  const windNote = Number.isFinite(wSpd) && wSpd > 0 ? windText(w) : '';
  const holeBearing = bearingDeg(holeNum, from, to);
  const crossRad = Number.isFinite(w?.deg) ? ((w.deg - holeBearing) * Math.PI) / 180 : 0.4;
  const curveM = Number.isFinite(wSpd) && wSpd > 0 ? Math.max(-8, Math.min(8, Math.sin(crossRad) * wSpd * 0.35)) : 2.2;
  activeTracer = createShotTracer({
    from, to, club,
    carryText: fmt(distYd),
    apexM, windNote, curveM, unit,
    durationMs: 2200
  });
  render();
}

$('courseMap')?.addEventListener('pointerdown', () => {
  if (hole1Flyover?.state === 'playing') stopHole1Flyover(false);
}, {passive: true});

function updateFlyoverControl() {
  if(mapTask91?.kind==='flyover'){
    const control=document.querySelector('#taskHead91 button:last-child');
    if(control)control.textContent=hole1Flyover?.state==='playing'?'Stop':'Replay';
  }
  const button = $('flyoverControl');
  const lidarFly = !!hole1Flyover && hole1Flyover.hole === n() && !modelPreset && firstView().startsWith('lidar');
  if (lidarFly) {
    button.hidden = false;
    button.textContent = hole1Flyover.state === 'playing' ? 'Stop flyover' : 'Replay flyover';
    return;
  }
  button.hidden = modelPreset !== 'flyover' || modelPhase !== 'ready';
  if (!button.hidden) {
    button.textContent = flyoverState === 'playing' ? 'Stop flyover' :
      flyoverState === 'stopped' ? 'Replay flyover' : 'Play flyover';
  }
}

function startRequestedFlyover() {
  if (flyoverState !== 'requested' || modelPreset !== 'flyover' || modelPhase !== 'ready' || !model) return;
  flyoverState = 'idle';
  if (document.hidden) { updateFlyoverControl(); return; }
  // Reset the native tour to the tee, including after a stop or a manual orbit.
  model.preset('hole');
  model.toggleTour();
}

$('flyoverControl').onclick = () => {
  if (hole1Flyover && hole1Flyover.hole === n() && !modelPreset && firstView().startsWith('lidar')) {
    if (hole1Flyover.state === 'playing') stopHole1Flyover(true, true);
    else startHole1Flyover();
    return;
  }
  if (modelPreset !== 'flyover' || modelPhase !== 'ready' || !model) return;
  if (flyoverState === 'playing') model.stopTour();
  else {
    flyoverState = 'requested';
    startRequestedFlyover();
  }
};

document.addEventListener('visibilitychange', () => {
  if (document.hidden && flyoverState === 'requested') flyoverState = 'idle';
});
function updateModelShots() {
  model.setPin(pinAt());
  if (modelPreset === 'ground' && groundVisualState) {
    model.setGroundContext?.({sky: groundVisualState.sky, hazards: groundVisualState.hazards, aimBadge: groundVisualState.aimBadge, elevLabel: groundVisualState.elevLabel});
    model.setGroundAimLine(groundVisualState.groundLine);
  } else {
    model.setGroundContext?.({sky: groundSkyMode(), hazards: [], aimBadge: null, elevLabel: null});
    model.setGroundAimLine(modelPreset === 'ground' ? groundCardState?.groundLine : null);
  }
  const overview = modelPreset && modelPreset !== 'ground' && !preview();
  const visible = overview && round.state.tracking;
  const hole = round.recap();
  model.setShots(visible ? landingTags(reviewShotRecords(hole.shots)) : [], pickMapShots, {
    selectedShotId:firstShotPanel?.id, landingDraftId:firstShotPanel?.mode === 'move' ? firstShotPanel.id : null,
    onLandingPoint:firstShotPanel?.mode === 'move' ? mapPoint : null,
    onOpenGreen:overview ? greenFlagAction() : null,
    onShotLanding:visible ? mapLandingAction(hole.shots) : null,
    liveShotPosition:book.isEditing || holeDone(round.hole()) ? null : activePoint(),
    puttStart:hole.puttStart
  });
}
function syncModel(preset, dispose = false) {
  if (!preset && !modelOwner && !modelPreset) return;
  const stage = $('liveModelStage'), status = $('modelStatus');
  const entry = route === 'play' && !dispose ? book.current : null;
  const holeNumber = entry ? n() : null;
  const owner = !counting() && hasPlayViews(holeNumber)
    ? JSON.stringify([entry.id, holeNumber, entry.state.mode, !!previewSession, unit, data().tee.x, data().tee.y]) : null;
  if (modelOwner && modelOwner !== owner) {
    ++modelTicket;
    model?.destroy();
    model = null;
    modelOwner = null;
    appliedModelPreset = '';
    mountedGround = null;
    modelPhase = '';
    stage.replaceChildren();
  }
  const wasVisible = !!modelPreset;
  modelPreset = owner ? preset : '';
  if (modelPreset !== 'flyover') flyoverState = 'idle';
  const nativePreset = preset === 'flyover' ? 'hole' : preset;
  updateFlyoverControl();
  stage.hidden = !modelPreset;
  $('courseMap').style.visibility = modelPreset ? 'hidden' : '';
  status.hidden = !modelPreset || modelPhase === 'ready';
  if (!modelPreset) {
    if (wasVisible) model?.setVisible(false);
    return;
  }
  if (model) {
    if (!wasVisible) model.setVisible(true);
    const spec = preset === 'ground' ? groundView : null;
    if (preset !== appliedModelPreset || spec !== mountedGround) {
      appliedModelPreset = preset;
      mountedGround = spec;
      if (preset === 'ground') model.groundView(spec);
      else model.preset(nativePreset);
    }
    startRequestedFlyover();
    updateModelShots();
    return;
  }
  if (modelOwner) return; // The module is loading. Mount the latest requested view.
  modelOwner = owner;
  const ticket = ++modelTicket;
  modelPhase = 'loading';
  status.textContent = 'Loading hole model…';
  status.hidden = false;
  function report(message, phase) {
    if (ticket !== modelTicket || modelPhase === 'error') return;
    modelPhase = phase;
    status.textContent = message;
    status.hidden = !modelPreset || phase === 'ready';
    updateFlyoverControl();
    if (phase === 'ready') {
      queueMicrotask(() => { if (ticket === modelTicket) startRequestedFlyover(); });
      return;
    }
    if (phase !== 'error' && phase !== 'unavailable') return;
    queueMicrotask(() => {
      if (ticket !== modelTicket || modelPhase !== phase) return;
      if (phase === 'unavailable' && appliedModelPreset !== 'ground') return;
      const shown = !!modelPreset;
      if (phase === 'unavailable' && groundView === mountedGround) groundView = null;
      syncModel('', true);
      if (shown) {
        focusViewsOpen = false;
        firstCamera = returnCamera;
        render();
        toast(message || 'Ground view is unavailable from this spot.');
      }
    });
  }
  import('./guide/hole-one.js?v=ux-r451317r1').then(({mountModel}) => {
    if (ticket !== modelTicket) return;
    if (!modelPreset) { syncModel('', true); return; }
    appliedModelPreset = modelPreset;
    mountedGround = modelPreset === 'ground' ? groundView : null;
    const initialPreset = modelPreset === 'flyover' ? 'hole' : modelPreset;
    model = mountModel(stage, initialPreset, unit, report, mountedGround, holeNumber, playing => {
      if (ticket !== modelTicket || modelPreset !== 'flyover') return;
      flyoverState = playing ? 'playing' : 'stopped';
      updateFlyoverControl();
    });
    updateModelShots();
  }).catch(() => report('The hole viewer could not start. Reopen the app and try again.', 'error'));
}
function flatSurface(mode) {
  return mode === 'satellite' || mode === 'lidar-satellite' ? 'satellite' : 'map';
}
function savedMapSurface(settings) {
  if (settings.mapSurface === 'map' || settings.mapSurface === 'satellite') return settings.mapSurface;
  // Older releases stored two independent choices with no timestamp. Honour a satellite opt-in on either map.
  return flatSurface(settings.hole1View) === 'satellite' ? 'satellite' : flatSurface(settings.view);
}
function firstView() {
  // Release 2 (D10): competition opens on Plan unless the golfer stored Photo (satellite).
  if (counting()) return prefs.compSurface === 'satellite' ? 'satellite' : 'map';
  if (practiceTracking()) return practiceMapView;
  return view;
}
// The header is full on the tee, where the big number is read, and slim once the ball is in play: a shot tracked, the hole
// scored, or the ball off the tee. "Off the tee" is remembered for the hole, so a GPS wobble by the tee never makes the map jump.
let offTeeHole = '';
function headerSlim(sig) {
  if (!lightSkin()) return false;
  const h = round.hole(), key = book.current.id + ':' + n();
  if (h.shots.length > 0 || holeDone(h)) return true;
  if (offTeeHole === key) return true;
  if (sig?.point && SOLID.includes(sig.kind) && distanceYards(n(), data().tee, sig.point) > 40) { offTeeHole = key; return true; }
  return false;
}
// Every hole opens on Plan. 3D and Ground are one tap away, and the tab he picks stays until the hole changes.
let tabHole = '';
function openOnPlan() {
  if (route !== 'play' || previewSession || book.isEditing) return;
  const key = book.current.id + ':' + n();
  if (tabHole === key) return;
  tabHole = key;
  if (practiceTracking()) practiceMapView = flatSurface(practiceMapView);
  else view = flatSurface(view);
}
function terrainHeight() { return !counting() && prefs.relief === 3 ? 3 : 1; }
function setTerrainHeight(value) {
  if (counting() || ![1, 3].includes(value)) return;
  savePrefs({relief:value});
  render();
}
function leaveModel() {
  if (firstCamera === 'model-ground' && groundView?.fromTerrain) {
    groundView = groundView.fromTerrain.previousGround;
  }
  if (firstCamera.startsWith('model-')) firstCamera = returnCamera;
  render();
}
function chooseMap(dimension, satellite) {
  if (counting()) {
    const next = satellite ? 'satellite' : 'map';
    if (next !== firstView()) savePrefs({compSurface:next});
    render();
    return;
  }
  if (firstCamera.startsWith('model-')) firstCamera = returnCamera;
  const next = dimension === '3d' ? (satellite ? 'lidar-satellite' : 'lidar') : (satellite ? 'satellite' : 'map');
  if (next !== firstView()) {
    if (practiceTracking()) { practiceMapView = next; savePrefs(); }
    else { view = next; savePrefs({mapSurface:flatSurface(next)}); }
  }
  render();
}
function dropGroundView() {
  if (counting()) return;
  const previous = firstCamera;
  const frame = !previous.startsWith('model-') && terrainViewFrame($('courseMap'));
  const fromTerrain = frame ? {frame, previousGround:measurementView()} :
    previous === 'model-ground' ? groundView?.fromTerrain : null;
  if (previous.startsWith('model-')) firstCamera = returnCamera;
  hideBar();
  setPending({type:'viewpoint', previous, fromTerrain});
  $('cancelPoint').focus({preventScroll:true});
}
function cancelViewpoint() {
  const fromTerrain = pending.fromTerrain;
  firstCamera = pending.previous || firstCamera;
  pending = null;
  render();
  (fromTerrain || activeGroundView() ? $('quickOrigin') : $(firstView().startsWith('lidar') ? 'quick3d' : 'quickPlan')).focus({preventScroll:true});
}
function standAtPlayingPosition() {
  const origin = ballViewOrigin();
  if (origin) openGroundAt(origin.point, origin.caption, origin.landingId);
  else dropGroundView();
}
function googleSatelliteStatusMeta() {
  const st = getSatelliteStatus();
  const mapEl = $('courseMap');
  const satWanted = flatSurface(firstView()) === 'satellite';
  const mapState = mapEl?.dataset?.satelliteState || '';
  const mapProvider = satWanted && mapState === 'ready' ? (mapEl?.dataset?.satelliteProvider || '') : '';
  let label = 'Free Esri', state = 'none';
  if (st.provider === 'google') {
    if (mapProvider === 'google') { label = 'Google active'; state = 'active'; }
    else if (mapProvider === 'mixed') { label = 'Partial'; state = 'warn'; }
    else if (mapProvider === 'esri') { label = 'Esri fallback'; state = 'warn'; }
    else if (satWanted && mapState === 'loading') { label = 'Loading Google…'; state = 'active'; }
    else { label = 'Key saved'; state = 'active'; }
  } else if (st.hasKey && st.fallbackReason) {
    label = st.fallbackReason === 'network' ? 'Esri fallback' : 'Check key';
    state = 'warn';
  }
  return {label, state};
}
function syncGoogleKeyButton() {
  const btn = $('quickGoogleKey');
  if (!btn || btn.hidden) return;
  const {label, state} = googleSatelliteStatusMeta();
  btn.dataset.state = state;
  btn.firstElementChild.textContent = label;
}
function openGoogleKeySheet() {
  focusViewsOpen = false;
  updateMapFocus(true);
  const st = getSatelliteStatus();
  const existing = getGoogleTilesKey();
  const mapEl = $('courseMap');
  const liveProvider = flatSurface(firstView()) === 'satellite' && mapEl?.dataset?.satelliteState === 'ready'
    ? (mapEl?.dataset?.satelliteProvider || '') : '';
  const statusHtml = (status) => {
    if (status.provider === 'google') {
      if (liveProvider === 'mixed') {
        return '<p class="gkey-status" data-kind="err"><b>Partial Esri fallback</b><small>Some Google tiles failed on this hole and fell back to free Esri imagery. Tap Save &amp; test to retry Google tiles.</small></p>';
      }
      if (liveProvider === 'esri') {
        return '<p class="gkey-status" data-kind="err"><b>Esri fallback active</b><small>Google tiles could not load on this hole, so free Esri imagery is shown. Tap Save &amp; test to retry.</small></p>';
      }
      const tabNote = status.tabOnly ? ' Private browsing mode: key is kept for this tab only.' : '';
      return '<p class="gkey-status" data-kind="ok"><b>Google Retina active</b><small>2D Plan, 3D LiDAR, Course Guide and Green are using your saved Google Map Tiles API key.' + tabNote + '</small></p>';
    }
    if (status.hasKey && status.fallbackReason === 'network') {
      return '<p class="gkey-status" data-kind="err"><b>Google temporarily unreachable</b><small>Using free Esri satellite until signal returns. Tap Save &amp; test to retry.</small></p>';
    }
    if (status.hasKey && status.fallbackReason) {
      const code = status.lastHttpStatus ? ' (HTTP ' + status.lastHttpStatus + ')' : '';
      return '<p class="gkey-status" data-kind="err"><b>Google rejected this key' + esc(code) + '</b>' +
        (status.lastError ? '<small>' + esc(status.lastError) + '</small>' : '') +
        (status.lastHint ? '<small>' + esc(status.lastHint) + '</small>' : '') + '</p>';
    }
    return '<p class="gkey-status"><b>Using free Esri satellite</b><small>Paste a Google Map Tiles API key below to switch to Google Retina imagery across 2D, 3D and Green.</small></p>';
  };
  const sheet = openSheet({
    name: 'google-key',
    label: 'Google satellite',
    scrim: true,
    html: '<div class="sheet-head"><h2 class="sheet-title">Google satellite</h2><button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' +
      '<form class="gkey-sheet" id="gkeyForm">' +
      '<div id="gkeyStatusWrap">' + statusHtml(st) + '</div>' +
      '<label class="sr-only" for="gkeyInput">Google Map Tiles API key</label>' +
      '<input id="gkeyInput" class="gkey-input" type="password" autocomplete="off" spellcheck="false" placeholder="Paste Google Map Tiles API key" value="' + esc(existing) + '">' +
      '<div class="gkey-actions"><button type="submit" class="btn btn-main" id="gkeySaveBtn">Save &amp; test</button>' +
      (existing ? '<button type="button" class="btn btn-line" data-act="clear">Clear key</button>' : '') + '</div>' +
      '<p class="gkey-note">Saved only on this device in browser storage. Never included in downloads or shared with any server other than Google.</p>' +
      '</form>',
    onClick: (act, _btn, view) => {
      if (act === 'close') { view.close(); return; }
      if (act === 'clear') {
        clearGoogleTilesKey();
        clearSatelliteCache($('courseMap'));
        syncGoogleKeyButton();
        syncSatelliteSwitch();
        render();
        view.close();
        toast('Google key cleared — using free Esri satellite.');
      }
    }
  });
  const form = sheet.body.querySelector('#gkeyForm');
  const input = sheet.body.querySelector('#gkeyInput');
  const wrap = sheet.body.querySelector('#gkeyStatusWrap');
  const saveBtn = sheet.body.querySelector('#gkeySaveBtn');
  form?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const val = (input?.value || '').trim();
    if (!val) {
      wrap.innerHTML = '<p class="gkey-status" data-kind="err"><b>Enter an API key first</b><small>Paste your Google Map Tiles API key above and tap Save &amp; test.</small></p>';
      return;
    }
    saveBtn.disabled = true;
    saveBtn.textContent = 'Testing…';
    const res = await testGoogleKey(val);
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save & test';
    syncGoogleKeyButton();
    if (res.ok) {
      clearSatelliteCache($('courseMap'));
      const mode = firstView();
      if (flatSurface(mode) !== 'satellite') chooseMap(mode.startsWith('lidar') ? '3d' : 'flat', true);
      else render();
      sheet.close();
      toast('Google satellite connected.');
    } else {
      const code = res.status ? ' (HTTP ' + res.status + ')' : '';
      wrap.innerHTML = '<p class="gkey-status" data-kind="err"><b>Google rejected this key' + esc(code) + '</b>' +
        (res.message ? '<small>' + esc(res.message) + '</small>' : '') +
        (res.hint ? '<small>' + esc(res.hint) + '</small>' : '') + '</p>';
    }
  });
  input?.focus({preventScroll: true});
}
function syncSatelliteSwitch() {
  const satelliteSwitch = $('quickSatellite');
  if (!satelliteSwitch || satelliteSwitch.hidden) return;
  const want = flatSurface(firstView()) === 'satellite';
  const state = $('courseMap')?.dataset?.satelliteState || (want ? 'loading' : 'off');
  const failed = want && state === 'unavailable';
  satelliteSwitch.setAttribute('aria-checked', String(want && !failed));
  satelliteSwitch.dataset.state = failed ? 'unavailable' : want ? 'on' : 'off';
  satelliteSwitch.firstElementChild.textContent = failed ? 'Unavailable' : want ? 'On' : 'Off';
  syncGoogleKeyButton();
}
$('courseMap').addEventListener('satellite-status', syncSatelliteSwitch);
$('quickSatellite').onclick = () => {
  const mode = firstView();
  chooseMap(mode.startsWith('lidar') ? '3d' : 'flat', flatSurface(mode) !== 'satellite');
};
if ($('quickGoogleKey')) $('quickGoogleKey').onclick = () => openGoogleKeySheet();
if ($('quickGps')) $('quickGps').onclick = () => {
  if (gps.state.watching && gps.state.status !== 'denied') {
    gpsRequest = null;
    gpsStoppedByGolfer = true;
    scoreFix44(null,null,null,null,'stop');
    gps.stop();
    savePrefs({gpsOff: book.current.id});
    render();
  } else {
    enableGPS();
    render();
  }
};
if ($('quickRangefinder')) $('quickRangefinder').onclick = () => {
  rangefinderOpen = !rangefinderActive();
  focusViewsOpen = false;
  render();
  syncSheet();
};
if ($('quickNumbers')) $('quickNumbers').onclick = () => {
  rangefinderOpen = true;
  focusViewsOpen = false;
  if (activeGroundView()) standAtPlayingPosition();
  render();
};
if ($('quickGlance')) $('quickGlance').onclick = () => {
  savePrefs({glanceMode: !(prefs.glanceMode !== false)});
  focusViewsOpen = false;
  render();
  syncSheet();
};
if ($('quickHeight')) $('quickHeight').onclick = () => {
  setTerrainHeight(terrainHeight() === 3 ? 1 : 3);
};
// 42.0.1 (review, map views): the 3D height control has a home in the live round, on the 3D surface itself, worded as in the
// visitor guide ("Height 1×" | "Height 3×"). It is not a View choice, and never shows in competition (3D is locked there).
// The stored choice is today's prefs.relief (1 or 3), read by terrainHeight().
function syncLiveHeight(show) {
  if (!liveHeight) {
    if (!show || !$('mapWrap')) return;
    liveHeight = document.createElement('button');
    liveHeight.type = 'button'; liveHeight.id = 'liveHeight'; liveHeight.className = 'live-height';
    liveHeight.onclick = () => setTerrainHeight(terrainHeight() === 3 ? 1 : 3);
    $('mapWrap').append(liveHeight);
  }
  liveHeight.hidden = !show;
  if (!show) return;
  const relief = terrainHeight();
  const words = 'Height ' + relief + '×';
  if (liveHeight.textContent !== words) liveHeight.textContent = words;
  liveHeight.setAttribute('aria-label', 'Terrain height ' + relief + '×');
  liveHeight.setAttribute('aria-pressed', String(relief === 3));
}
if ($('quickDropView')) $('quickDropView').onclick = () => {
  focusViewsOpen = false;
  if ($('quickDropView').dataset.mode === 'ball') standAtPlayingPosition();
  else dropGroundView();
};
if ($('quickDecade')) $('quickDecade').onclick = () => {
  caddieDrawerOpen = !caddieDrawerOpen;
  focusViewsOpen = false;
  render();
};
if ($('focusBag')) $('focusBag').onclick = () => {
  focusViewsOpen = false;
  if (sheetOpen() === 'bag') closeSheet();
  else openBagSheet();
};
if ($('focusCaddie')) $('focusCaddie').onclick = () => {
  focusViewsOpen = false;
  if (currentTarget()) {
    clearTarget();
    caddieDrawerOpen = true;
    if (activeGroundView()) {
      standAtPlayingPosition();
      return;
    }
  } else {
    caddieDrawerOpen = !caddieDrawerOpen;
  }
  render();
};
if ($('quickGainZone')) $('quickGainZone').onclick = () => {
  const gz = holeGainZone(n());
  if (!gz?.unlocked) {
    // 42.0.9 (item 3; D's DA2): the area's new name.
    toast(GAIN_AREA_NAME + ' shows after ' + MIN_GAIN_ZONE_SHOTS + ' measured tee shots from the ' + teeName(round.state.tee || 'white') + ' tees here (' + (gz?.count || 0) + ' so far).');
    return;
  }
  gainZoneOn = !gainZoneOn;
  focusViewsOpen = false;
  render();
};
if ($('gainZoneClose')) $('gainZoneClose').onclick = () => {
  gainZoneOn = false;
  render();
};
if ($('quickTracer')) $('quickTracer').onclick = () => launchHole1Tracer();
if ($('quickFlyover')) $('quickFlyover').onclick = () => {
  if (hole1Flyover?.state === 'playing') { focusViewsOpen = false; stopHole1Flyover(true, true); }
  else startHole1Flyover();
};
if ($('quickHoleTools')) $('quickHoleTools').onclick = () => {
  focusViewsOpen = false;
  updateMapFocus(true);
  openMapTools({currentTarget: $('focusViews')});
};
$('quickPlan').onclick = () => { rangefinderOpen = false; stopHole1Flyover(false); chooseMap('flat', firstView().includes('satellite')); };
$('quick3d').onclick = () => {
  rangefinderOpen = false;
  if (activeGroundView()?.fromTerrain) leaveModel();
  else chooseMap('3d', firstView().includes('satellite'));
};
$('quickGround').onclick = () => {
  rangefinderOpen = false;
  if (activeGroundView()) return;
  caddieDrawerOpen = false;
  focusViewsOpen = false;
  const previous = groundView?.context === planKey() ? groundView : null;
  if (previous?.label === 'Dropped viewpoint' && !previous.mark) openGroundAt(previous.point, previous.label);
  else standAtPlayingPosition();
};
function returnToBallOnMap() {
  groundView = null;
  render();
  $('trialFeatures').focus({preventScroll:true});
}
$('quickOrigin').onclick = () => {
  if (counting() || pending || planOpen) return;
  if (activeGroundView()?.fromTerrain) {
    leaveModel();
    $('quickOrigin').focus({preventScroll:true});
    return;
  }
  if (!firstCamera.startsWith('model-') && firstView().startsWith('lidar')) {
    dropGroundView();
    return;
  }
  if (firstCamera !== 'model-ground' && measurementView()) {
    returnToBallOnMap();
    return;
  }
  const view = activeGroundView(), origin = ballViewOrigin();
  if (!view) return;
  if (previewSession) { dropGroundView(); return; }
  if (origin && (view.label !== origin.caption || !isSame(view.point, origin.point))) standAtPlayingPosition();
  else dropGroundView();
};
function selectCourseModel(id) {
  if (id === 'model-flyover') {
    if (!previewSession || counting() || !hasPlayViews(n())) return;
    // With reduced motion, open the static model and offer an explicit Play button.
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      if (modelPreset === 'flyover') model?.preset('hole');
      flyoverState = 'idle';
    } else flyoverState = 'requested';
  }
  if (!firstCamera.startsWith('model-')) returnCamera = firstCamera;
  firstCamera = id;
  closeSheet();
  render();
}
function openMapTools(event) {
  if (pending || planOpen) return;
  const comp = counting();
  const trigger = event.currentTarget;
  const sig = signal(), hole = data(), ground = comp ? null : measurementView();
  const origin = ground?.point || sig.point || hole.tee;
  const mapped = hasPlayViews(n());
  const terrain = !comp && (mapped || !!hole.heights);
  const approach = !comp && activeGroundView() && !previewSession ? groundCardState : null;
  const from = ground ? (previewSession ? 'this viewpoint' : ground.label.toLowerCase())
    : distanceYards(n(), hole.tee, origin) < 2 ? 'the ' + mapTeeLabel().toLowerCase() : 'the ball';
  showMapTools({
    hole, origin, from, camera:firstCamera, fmt, trigger,
    playsDistance:comp ? () => null : point => playsDistance(origin, point),
    state:() => ({
      planLayout:phonePreview && isPilotHole(n()) && lightSkin() && casual() ? (mapFocusSelected() ? 'focus' : 'standard') : null,
      scenery:!comp && n()===12 ? globalThis.RoscommonScenery12?.enabled : undefined,
      mode:terrain ? firstView() : flatSurface(firstView()), terrain, mapped: !comp && mapped,
      relief:terrainHeight(), model:!comp && firstCamera.startsWith('model-') ? firstCamera : '',
      originLabel:!comp && mapped ? ballViewOrigin()?.label : null, preview:!!previewSession,
      practice:!previewSession && sig.kind === 'practice', follow:prefs.followGround === true,
    }),
    selectModel:!comp && mapped ? selectCourseModel : null,
    openGround:!comp && mapped && !previewSession ? standAtPlayingPosition : null,
    groundDestination:approach?.distinctAim ? {
      choices:[['goal', approach.goalLabel], ['aim', approach.aimText]], selected:approach.useAim ? 'aim' : 'goal',
      select:value => {
        if (activeGroundView() && approach.context === planKey()) { groundView.cardDestination = value; render(); }
      }
    } : null,
    clearGroundTarget:approach?.mark ? () => actOnTarget('cleartarget') : null,
    practiceTargetAction:!comp && currentTarget() && !previewSession && sig.kind === 'practice' && !practiceStrokeInPlay() ? {
      label:openPracticeStroke() ? 'Save as shot landing' : 'Move practice ball here',
      run:() => actOnTarget('ballhere')
    } : null,
    dropViewpoint:comp ? null : dropGroundView, returnToHole:!comp && mapped ? leaveModel : null,
    openGreen:!preview() ? () => openFirstGreen(trigger) : null,
    placeBall:isCourse() && !book.isEditing && !preview() && !holeDone(round.hole()) ? () => beginPlace() : null,
    useGps:isCourse() && !book.isEditing && !preview() && sig.kind === 'placed' ? () => enableGPS() : null,
    placeTee:$('playPage').classList.contains('map-focus') && canMoveRoundTee() ? () => openRoundTeeEditor(trigger) : null,
    editPin:mapped && !previewSession && !book.isEditing ? () => openPin(trigger) : null,
    googleSatellite:!comp && !book.isEditing ? {
      label:googleSatelliteStatusMeta().label,
      open:() => openGoogleKeySheet()
    } : null,
    apply(action, value) {
      const satellite = flatSurface(firstView()) === 'satellite';
      if (action === 'plan-layout' && isPilotHole(n())) setMapFocus(value === 'focus');
      else if (action === 'surface') chooseMap(terrain && firstView().startsWith('lidar') ? '3d' : 'flat', value === 'satellite');
      else if (action === 'dimension') chooseMap(value, satellite);
      else if (action === 'scenery' && n()===12) globalThis.RoscommonScenery12?.setEnabled(value === 'detailed');
      else if (action === 'height') { chooseMap('3d', satellite); setTerrainHeight(Number(value)); }
      else if (action === 'follow') savePrefs({followGround:value});
    },
    select:mapped ? id => {
      if (ground && ground.label !== 'Ball position') groundView = {...ground, inspectingFeatures:true};
      firstCamera = id;
      resetTerrainOrbit($('courseMap'));
      wholeHole();
      render();
    } : null,
  });
}
$('trialFeatures').onclick = openMapTools;
$('viewBtn').onclick = openMapTools;
// The Counts chip says what a counting round means, then offers the carries he set before it.
$('countChip').onclick = e => openCountsInfo(e.currentTarget);
function openCountsInfo(trigger) {
  const hole = n(), tee = round.state.tee || 'white';
  const sheet = openSheet({name: 'counts', label: 'Competition mode', html: '<div class="sheet-head"><h2 class="sheet-title">Competition mode</h2><button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' +
  '<div class="cmp-sheet-groups">' +
    '<div class="cmp-group"><span class="cmp-kicker cmp-kicker-on">Available</span>' +
      '<p class="cmp-line">Flat distances, maps and pin setting</p>' +
      '<p class="cmp-line">Shot tracking and pre-round carries</p></div>' +
    '<div class="cmp-group"><span class="cmp-kicker cmp-kicker-off">' + icon('lock') + 'Off in Competition</span>' +
      '<p class="cmp-line">Caddie, plays-like, weather, slope, 3D and Ground</p></div>' +
  '</div>' +
  '<a class="btn btn-line wide" href="../#hole-' + hole + '/tee/' + encodeURIComponent(tee) + '">Course guide for hole ' + hole + '</a>' +
  '<div class="pair"><button type="button" class="btn btn-line" data-act="bag">Your carries</button><button type="button" class="btn btn-main" data-act="close">OK</button></div>',
  onClick: (act, _b, sheet) => { if (act === 'bag') openBagSheet(); else sheet.close(); },
  onClose: reason => { if (reason !== 'replaced') trigger.focus({preventScroll:true}); }});
  sheet.body.querySelector('[data-act="close"]').focus({preventScroll:true});
}
function competitionReviewLock20(){return competitionInPlay(book.active)}
function showReview20(number=n(),start=0,replay=null,initialRef=replay?.ref){
 // Keep the personal handicap available even when the replay opens on Scratch or 18.
 const hcp=handicapFor(book.current),id=book.current.id,origin=location.hash;
 const here=()=>route==='play'&&location.hash===origin&&book.current?.id===id&&book.isEditing&&!competitionReviewLock20();
 openReview20({book,number,start,unit,clubTotal,yardstick:Number.isInteger(hcp)&&hcp<=18?targetRef(Math.max(0,hcp)):'h18',initialRef,locked:competitionReviewLock20,
 onDone:replay && ((hole,ref)=>{
   if(!here())return;
   replay.selectRef(ref);
   // Restore the replay's own Back destination without writing the viewing hole to the round.
   const path=replay.path.slice();path[3]=String(hole);
   history.replaceState(replay.nav,'','#'+path.join('/'));
   displayPage();
   $('storyReview20')?.focus({preventScroll:true});
 }),
 refresh:(message,stale)=>{if(stale)displayPage();else render();refreshRoundSaveStatus();if(message)toast(message)},
 tools:(action,hole,index,ref)=>{
   const resume=()=>{if(here())showReview20(hole,index,replay,ref)};
   if(action==='green')openFirstGreen($('review20'),{hole,roundId:id,after:resume})
   else {
     openFirstShotReview(!round.hole(hole).shots.length,'review20',hole,true);
     if(replay&&shotReview)shotReview.returnToFinish=resume;
   }
 }})
}
$('review20').onclick=()=>showReview20()
$('backRounds').onclick = () => go('rounds');

// Keep the recorded observations separate from live playing advice. In Competition
// the round receives history only. Its wind, plays-like and club UI never see these data.
function keepConditions(wind, weatherHistory = [], observation = wind) {
  if (!wind || !observation || book.isEditing || !book.current || book.current.finishedAt || book.hasExternalChanges) return;
  if (previewSession) { round.configure({wind}); return; }
  const manual = !!(observation.byHand || observation.tempByHand);
  const sample = {...observation,source:manual?'manual':'forecast',fetchedAt:manual?observation.at:(observation.forecastAt||observation.at)};
  const patch = counting() ? {} : {wind};
  if (round.state.tracking) patch.weatherHistory = [...weatherHistory,sample];
  round.configure(patch);
}
function cancelForecast() {
  if (forecastController) forecastController.abort();
  forecastController = null;
  for (const id of forecastRequests.keys()) forecastAttempts.delete(id);
  forecastRequests.clear();
}
// These sheets compare a frozen entry to prevent accidental saves/discards
// after another tab changes that entry. Avoid invalidating their own snapshot.
const weatherWritePaused = () => ['ask','finish'].includes(sheetOpen());
function updateRoundForecast(entry,now) {
  const id = entry.id;
  if (forecastRequests.has(id)) return forecastRequests.get(id);
  cancelForecast();
  forecastAttempts.clear();
  forecastAttempts.set(id,now);
  const controller = forecastController = new AbortController();
  const started = Date.parse(entry.startedAt);
  const history = Array.isArray(entry.state.weatherHistory) ? entry.state.weatherHistory : [];
  const last = history.at(-1)?.at ?? started;
  const gap = Math.floor(now/WEATHER_STEP)-Math.floor(last/WEATHER_STEP);
  const past = !previewSession && entry.state.tracking && gap > 0 ? Math.min(48,gap-(history.length?1:0)) : 0;
  const request = fetchWind({signal:controller.signal,past}).then(result => {
    if (!result || controller.signal.aborted || weatherWritePaused() || route!=='play' || document.hidden || playerSuspended ||
        book.current?.id !== id || book.isEditing || book.current.finishedAt) return false;
    const {backfill=[],...forecast}=result;
    const history=backfill.filter(row=>row.at>=Math.floor(started/WEATHER_STEP)*WEATHER_STEP &&
      !round.state.weatherHistory?.some(old=>Math.floor(old.at/WEATHER_STEP)===Math.floor(row.at/WEATHER_STEP)));
    const current = counting()?null:round.state.wind, observation={...forecast};
    // Manual readings win, including when a forecast arrives during an edit.
    if (current?.byHand) Object.assign(forecast,{mph:current.mph,deg:current.deg,byHand:true});
    if (current?.tempByHand) Object.assign(forecast,{tempC:current.tempC,tempByHand:true});
    // A player's chosen conditions remain on the display. They are recorded at
    // entry only. Later provider observations must not re-stamp those manual values.
    if (current?.byHand || current?.tempByHand) forecast.at=current.at;
    keepConditions(forecast,history,observation);
    if (!counting()) render();
    return true;
  }).finally(() => {
    if (forecastRequests.get(id)!==request) return;
    forecastRequests.delete(id);
    forecastController=null;
    if (book.current?.id===id && route==='play' && !book.isEditing && !counting()) {
      renderHud();
      document.dispatchEvent(new CustomEvent('courseconditions'));
    }
  });
  forecastRequests.set(id,request);
  return request;
}
function refreshRoundWeather() {
  if (testCase || route!=='play' || weatherWritePaused() || document.hidden || playerSuspended || navigator.onLine===false) return;
  const entry=book.current;
  if (!entry || entry.finishedAt || book.isEditing || (!previewSession && (!inPlay() || book.active?.id!==entry.id)) ||
      (counting() && !entry.state.tracking)) return;
  const now=Date.now(), history=Array.isArray(entry.state.weatherHistory) ? entry.state.weatherHistory : [];
  const stamp=history?.at(-1)?.at ?? (entry.state.tracking&&!previewSession ? null : entry.state.wind?.forecastAt);
  if ((Number.isFinite(stamp) && stamp<=now && now-stamp<WEATHER_STEP) ||
      now-(forecastAttempts.get(entry.id)||0)<60000) return;
  updateRoundForecast(entry,now);
}
// Directions are given as he stands on this hole, facing the green, and kept as a compass bearing so every other hole works too.
const WIND_SIDES = [['into-left', -45, 'Into, from the left'], ['into', 0, 'Into you'], ['into-right', 45, 'Into, from the right'], ['left', -90, 'From the left'], [null], ['right', 90, 'From the right'], ['help-left', -135, 'Helping, from the left'], ['help', 180, 'Helping'], ['help-right', 135, 'Helping, from the right']];
function nearestWindSide(mph, rel) {
  const arc = side => Math.abs(((side[1] - rel + 540) % 360) - 180);
  const sides = WIND_SIDES.filter(side => side[0]);
  return mph > 0 && rel != null ? sides.reduce((a, b) => arc(a) <= arc(b) ? a : b)[0] : '';
}
// Release 3 item 16 (J10-2, D20): the wind in four words and four directions. Each word is a value the sheet already stored
// (Calm 0, Light 5, Fresh 15, Strong 25 mph; Helping, Against, From the left, From the right), with the same data-acts, so a
// choice stores exactly what release 2 stored for it. An older wind (10 or 20 mph, a diagonal) shows its nearest word; the
// effect line above still shows its exact change to the number.
const WIND_WORDS = [[0, 'Calm'], [5, 'Light'], [15, 'Fresh'], [25, 'Strong']];
const WIND_FOUR = [['help', 'Helping'], ['into', 'Against'], ['left', 'From the left'], ['right', 'From the right']];
function windPicks(mph, rel) {
  const near = Number.isFinite(mph) ? WIND_WORDS.reduce((a, b) => Math.abs(b[0] - mph) < Math.abs(a[0] - mph) ? b : a)[0] : null;
  const sides = WIND_SIDES.filter(side => WIND_FOUR.some(([id]) => id === side[0]));
  const arc = side => Math.abs(((side[1] - rel + 540) % 360) - 180);
  return {near, side:mph > 0 && rel != null ? sides.reduce((a, b) => arc(a) <= arc(b) ? a : b)[0] : ''};
}
function windControls(mph, rel) {
  const {near, side:selected} = windPicks(mph, rel);
  return '<p class="field">Wind today</p><div class="wind-speeds wind-words" role="group" aria-label="Wind today">' + WIND_WORDS.map(([v, word]) => '<button type="button" data-act="mph:' + v + '" aria-pressed="' + (near === v) + '">' + word + '</button>').join('') + '</div>' +
    '<div class="wind-sides" role="group" aria-label="Where the wind comes from">' + WIND_FOUR.map(([id, word]) => '<button type="button" data-act="side:' + id + '" aria-pressed="' + (selected === id) + '"' + (mph > 0 ? '' : ' disabled') + '>' + word + '</button>').join('') + '</div>' +
    '<p class="wind-note">Set it once; it turns with each hole.</p>';
}

function weatherSky(code) {
  const c = Number(code);
  return code == null ? 'overcast' : c === 0 ? 'clear' : c === 1 || c === 2 ? 'partly' : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95 ? 'rain' : c === 3 || c === 45 || c === 48 || (c >= 71 && c <= 86) ? 'overcast' : 'partly';
}
// Which way the wind blows as he faces the target, clockwise from straight ahead. null when it is calm or not known.
const windTurn = (w, heading) => w?.mph > 0 && Number.isFinite(w.deg) && heading != null ? (Math.round(w.deg + 180 - heading) + 360) % 360 : null;
function openPlaysDetail(from,to,source,pin){
  if(counting()||!playsEnabled())return;
  const hole=n(), w=wind()||{}, measured=distanceYards(hole,from,to);
  const delta=playsLike(hole,from,w,to), parts=weatherSteps(measured,delta);
  const adjusted=Math.max(0,measured+delta.total);
  const net=num(adjusted)-num(measured), destination=pin?'pin':'centre';
  const heading=bearingDeg(hole,from,to);
  const windMissing=parts.wind==null,tempMissing=parts.temperature==null;
  const missing=windMissing||tempMissing||parts.slope==null;
  const description=!delta.known?'No adjustments available. Showing measured distance.':
    windMissing&&tempMissing?'Weather unavailable. Elevation only.':
    missing?[windMissing?'Wind':'',tempMissing?'Temperature':'',parts.slope==null?'Elevation':''].filter(Boolean).join(' and ')+' unavailable. Only known factors count.':
    net===0?'No net change at this distance.':Math.abs(net)+' '+unit+(net>0?' longer':' shorter')+' than measured.';
  const row=(name,detail,value,symbol)=>{
    const amount=value==null?'—':signedDistance(value)+' '+unit;
    return '<div class="pd-row'+(value==null?' is-missing':'')+'"><span class="pd-icon">'+symbol+'</span><div><b>'+name+'</b><small>'+esc(value==null?'Unavailable':detail)+'</small></div><strong class="'+(value>0?'pd-plus':value<0?'pd-minus':'')+'">'+changeMark(value)+amount+'</strong></div>';
  };
  const direction=Number.isFinite(w.deg)?Math.cos((w.deg-heading)*Math.PI/180):0;
  const breeze=!w.mph?'Calm':w.mph+' mph · '+(direction>.7?'Headwind':direction<-.7?'Tailwind':parts.wind>0?'Across and into':parts.wind<0?'Across and helping':'Crosswind');
  const rise=Math.abs(delta.dz)/(unit==='m'?1:.9144);
  const slope=rise<.05?'Level':Number(rise.toFixed(1))+' '+unit+(delta.dz>0?' uphill':' downhill');
  const pick=!missing&&caddieOn()&&adjusted>20&&adjusted<=Math.max(0,...courseProfile().carries.map(x=>x.carryYd))?clubFor(adjusted,false,from,to)?.club:null;
  const html='<div class="sheet-head"><div><h2 class="sheet-title">Plays like</h2><p class="muted small">Hole '+hole+' · '+esc(source)+' to '+destination+'</p></div><button class="sheet-x" data-act="close" aria-label="Close breakdown">'+icon('close')+'</button></div>'+
    '<div class="pd-panel"><div class="pd-result"><div>Measured<b>'+fmt(measured)+'</b></div><span aria-hidden="true">→</span><div>'+(delta.known?'Plays like':'Measured only')+'<b>'+fmt(adjusted)+'</b></div></div>'+
    '<p class="pd-note">'+(delta.known&&!missing?changeMark(net):'')+description+'</p></div>'+
    row('Wind',breeze,parts.wind,windIcon(windTurn(w,heading)))+
    row('Elevation',slope,parts.slope,elevationIcon(rise<.05?0:delta.dz))+row('Temperature',w.tempC+'°C vs '+REFERENCE_TEMP_C+'°C baseline',parts.temperature,temperatureIcon(w.tempC))+
    (pick?'<p class="pd-club">Club for this distance · <b>'+esc(pick)+'</b></p>':'')+
    '<div class="pd-actions"><button class="btn btn-line" data-act="conditions">'+(w.weatherCode!=null&&Number.isFinite(w.forecastAt)?weatherAppearance(w.weatherCode,w.isDay).svg:'')+(windMissing||tempMissing?'Set weather':'Weather')+'</button><button class="btn btn-main" data-act="close">Done</button></div>';
  openSheet({name:'plays-detail',label:'Plays like',html,scrim:true,onClick:(act,button,s)=>{
    s.close();
    if(act==='conditions'&&n()===hole&&!counting())openWind();
  }});
}
function openWind() {
  if (previewSession || counting() || book.isEditing) return;
  const roundId = book.current.id, hole = n();
  const title = 'Hole ' + hole + ' weather';
  let initial = wind() || {};
  const view = measurementView(), sig = view ? {kind:'viewpoint', point:view.point, label:view.label} : signal();
  const mode = $('hud').dataset.mode;
  const basis = weatherOriginForHud(mode, sig), origin = basis?.point;
  const line = windLine(mode, sig, basis), base = line.base;
  let mph = initial.mph ?? null, deg = initial.deg ?? null;
  const canEdit = () => book.current.id === roundId && n() === hole && !book.isEditing && !counting();
  const relative = () => Number.isFinite(deg) ? ((deg - base + 540) % 360) - 180 : null;
  const windChanged = () => mph !== (initial.mph ?? null) || (mph > 0 && deg !== (initial.deg ?? null));
  const close = '<button type="button" class="sheet-x" data-act="close" aria-label="Close weather">' + icon('close') + '</button>';
  const body = '<div class="sheet-head"><h2 class="sheet-title">' + title + '</h2>' + close + '</div>' +
    '<div class="hole-weather wx-v2">' +
    '<div class="wx-hero" data-sky="overcast"><div class="wx-hero-left"><span class="wx-emoji" aria-hidden="true"></span><div><strong data-wx-label></strong><small data-wx-stamp></small></div></div>' +
    '<div class="wx-hero-right"><b data-wx-hero-temp>—°C</b><span data-wx-hero-wind></span></div></div>' +
    '<div class="wx-effect" data-weather-effect></div>' +
    '<div class="wx-controls">' +
    '<div class="wx-temperature"><div class="wx-ctrl-lbl"><span><b>Air temp</b><small class="wx-source" data-temp-source></small></span></div>' +
    '<div class="wx-temp-step"><button type="button" class="wx-step-btn" data-act="temp:-1" aria-label="Decrease temperature by 1 degree">−</button>' +
    '<span class="wx-reading"><input name="tempC" type="number" step="any" min="-60" max="60" inputmode="decimal" placeholder="—" aria-label="Air temperature in degrees Celsius" value="' + esc(initial.tempC ?? '') + '"><b aria-hidden="true">°C</b></span>' +
    '<button type="button" class="wx-step-btn" data-act="temp:1" aria-label="Increase temperature by 1 degree">+</button></div></div>' +
    '<details class="wx-wind"><summary><span class="wx-ctrl-lbl"><span><b>Wind</b><small class="wx-source" data-wind-source></small></span></span><strong data-wind-reading></strong>' + icon('down') + '</summary><p>Face ' + line.destination + ' from ' + esc(line.from) + ' and choose where the wind comes from.</p>' + windControls(mph, relative()) + '</details>' +
    '</div>' +
    '<p class="wx-reference">' + (counting() ? 'Forecast only — weather does not adjust distances in Competition.' : 'Local forecast — used to adjust your plays-like distances.') + '</p>' +
    '<button type="button" data-act="save" class="btn btn-main wide">Done</button></div>';

  const sheet = openSheet({name:'wind', label:title, html:body,
    onClose:() => document.removeEventListener('courseconditions', onForecast), onClick:(act, _button, s) => {
    if (act === 'close' || !canEdit()) { s.close(); return; }
    const [key, value] = act.split(':');
    if (key === 'mph') mph = Number(value);
    else if (key === 'side') {
      deg = Math.round(base + WIND_SIDES.find(side => side[0] === value)[1] + 360) % 360;
    } else if (key === 'temp') {
      const cur = input.value !== '' && input.validity.valid ? input.valueAsNumber : (Number.isFinite(initial.tempC) ? initial.tempC : 12);
      const next = Math.max(-60, Math.min(60, Math.round(cur) + Number(value)));
      input.value = String(next);
    } else if (key === 'save') {
      if (!input.reportValidity()) return;
      if (mph > 0 && !Number.isFinite(deg) && windChanged()) {
        sheet.body.querySelector('.wx-wind').open = true;
        sheet.body.querySelector('[data-act="side:into"]').focus();
        toast('Choose where the wind comes from');
        return;
      }
      const tempC = input.value === '' ? null : input.valueAsNumber;
      const changedTemp = tempC !== (initial.tempC ?? null);
      const changedWind = windChanged();
      if (changedWind || changedTemp) {
        // Merge with the current snapshot: a forecast may have arrived while editing.
        const updated = {...round.state.wind};
        if (changedWind) {
          if (mph !== (initial.mph ?? null) || !Number.isFinite(updated.mph)) updated.mph = mph;
          if (deg !== (initial.deg ?? null) || !Number.isFinite(updated.deg)) updated.deg = deg ?? 0;
          updated.byHand = true;
        }
        if (changedTemp) { updated.tempC = tempC; updated.tempByHand = tempC != null; }
        updated.at = Date.now();
        keepConditions(updated);
      }
      s.close(); render(); return;
    } else return;
    drawChoices();
    drawEffect();
  }});
  const input = sheet.body.querySelector('[name=tempC]');
  const saveBtn = sheet.body.querySelector('[data-act="save"]');
  function syncSaveLabel() {
    const tempC = input.value === '' ? null : (input.validity.valid ? input.valueAsNumber : initial.tempC ?? null);
    const dirty = windChanged() || tempC !== (initial.tempC ?? null);
    if (saveBtn) saveBtn.textContent = dirty ? 'Save weather' : 'Done';
  }
  function onForecast() {
    if (!canEdit()) return;
    const latest = wind() || {};
    if (mph === (initial.mph ?? null)) mph = latest.mph ?? null;
    if (deg === (initial.deg ?? null)) deg = latest.deg ?? null;
    const currentTemp = input.value === '' ? null : input.valueAsNumber;
    if (input.validity.valid && currentTemp === (initial.tempC ?? null) && currentTemp !== (latest.tempC ?? null)) input.value = latest.tempC ?? '';
    initial = latest;
    drawSky(); drawChoices(); drawEffect();
  }
  function drawSky() {
    const appearance = weatherAppearance(initial.weatherCode, initial.isDay);
    const sky = weatherSky(initial.weatherCode);
    const hero = sheet.body.querySelector('.wx-hero');
    if (hero) hero.dataset.sky = sky;
    sheet.body.querySelector('.wx-emoji').innerHTML = initial.weatherCode == null ? '' : appearance.svg;
    sheet.body.querySelector('[data-wx-label]').textContent = appearance.label;
    const stamp = initial.forecastAt;
    let source = forecastRequests.has(roundId) ? 'Loading forecast…' : 'Forecast unavailable';
    if (Number.isFinite(stamp)) {
      const zone = {timeZone:'Europe/Dublin'};
      const date = new Intl.DateTimeFormat('en-IE', zone);
      const when = date.format(stamp) === date.format(Date.now()) ? {} : {day:'numeric', month:'short'};
      const clock = new Intl.DateTimeFormat('en-IE', {...zone, ...when, hour:'2-digit', minute:'2-digit'});
      source = 'Local forecast · ' + clock.format(stamp);
    }
    sheet.body.querySelector('[data-wx-stamp]').textContent = source;
  }
  function drawChoices() {
    const {near, side:dir} = windPicks(mph, relative());
    for (const button of sheet.body.querySelectorAll('.wx-wind button')) {
      const [action, value] = button.dataset.act.split(':');
      button.setAttribute('aria-pressed', String(action === 'mph' ? Number(value) === near : value === dir));
      button.disabled = action === 'side' && !(mph > 0);
    }
    sheet.body.querySelector('[data-wind-source]').textContent = mph == null ? '' : initial.byHand || windChanged() ? 'Set by you' : 'Forecast';
    const shortDesc = !Number.isFinite(mph) ? 'Set wind' : mph === 0 ? 'Calm' : mph + ' mph' + (Number.isFinite(deg) ? ' ' + compass(deg) : '');
    sheet.body.querySelector('[data-wind-reading]').innerHTML = windDirectionArrow({mph,deg}, line) + esc(shortDesc);
    const heroWind = sheet.body.querySelector('[data-wx-hero-wind]');
    if (heroWind) heroWind.textContent = !Number.isFinite(mph) ? 'Wind not set' : mph === 0 ? 'Calm' : mph + ' mph' + (Number.isFinite(deg) ? ' ' + compass(deg) : '');
    syncSaveLabel();
  }
  function drawEffect() {
    const tempC = input.value !== '' && input.validity.valid ? input.valueAsNumber : null;
    sheet.body.querySelector('[data-temp-source]').textContent = tempC == null ? '' : initial.tempByHand || tempC !== initial.tempC ? 'Set by you' : 'Forecast';
    const heroTemp = sheet.body.querySelector('[data-wx-hero-temp]');
    if (heroTemp) heroTemp.textContent = tempC == null ? '—°C' : Math.round(tempC) + '°C';
    syncSaveLabel();
    const host = sheet.body.querySelector('[data-weather-effect]');
    if (!playsEnabled() || !origin) {
      host.innerHTML = '<p class="wx-eff-empty">' + (!playsEnabled() ? 'Plays-like is off.' : mode === 'saved' ? 'A saved shot position is needed to calculate plays-like.' : mode === 'green' ? 'Ball on the green.' : 'Place your ball or wait for GPS to see plays-like adjustments.') + '</p>';
      host.hidden = false;
      return;
    }
    const target = goal(), measured = distanceYards(hole, origin, target);
    const result = playsLike(hole, origin, {mph,deg,tempC}, target);
    const effects = weatherSteps(measured, result);
    const factorTile = (picture, label, v) => {
      const cls = v == null || v === 0 ? 'flat' : v > 0 ? 'long' : 'short';
      const val = v == null ? '—' : v === 0 ? '0 ' + unit : signedDistance(v) + ' ' + unit;
      return '<div class="wx-ftile ' + cls + '"><span class="wx-ft-head"><i aria-hidden="true">' + picture + '</i>' + label + '</span><b>' + changeMark(v) + val + '</b></div>';
    };
    const destination = pinAt() ? 'pin' : 'middle'; // 44.1 (lead, via D2): plain words, Middle never Centre
    const netDisp = result.known ? num(Math.max(0, measured + result.total)) - num(measured) : null;
    const netCls = netDisp == null || netDisp === 0 ? 'flat' : netDisp > 0 ? 'long' : 'short';
    const netPill = netDisp == null || effects.wind==null || effects.temperature==null || effects.slope==null ? '' : '<span class="wx-net-pill ' + netCls + '">' + (netDisp === 0 ? 'Even' : (netDisp > 0 ? '+' : '−') + Math.abs(netDisp) + ' ' + unit) + '</span>';
    let elevLine = '';
    if (Number.isFinite(result.dz)) {
      const height = Math.abs(result.dz) / (unit === 'm' ? 1 : .9144);
      const change = height < .05 ? 'Level' : (height >= 1 ? Math.round(height) : Number(height.toFixed(1))) + ' ' + unit + (result.dz > 0 ? ' uphill' : ' downhill');
      elevLine = '<p class="wx-elev-sub">' + esc(basis.label) + ' to ' + destination + ' · ' + change + '</p>';
    } else {
      elevLine = '<p class="wx-elev-sub">' + esc(basis.label) + ' to ' + destination + '</p>';
    }
    host.innerHTML = elevLine + (effects.wind==null&&effects.temperature==null?'<p class="pd-note">Weather unavailable. '+(effects.slope==null?'No adjustments available.':'Elevation only.')+'</p>':effects.wind==null||effects.temperature==null?'<p class="pd-note">'+(effects.wind==null?'Wind':'Temperature')+' unavailable.</p>':'') +
      '<div class="wx-plays-row"><span class="wx-meas">' + fmt(measured) + '</span><span class="wx-arr" aria-hidden="true">→</span><strong class="wx-plays-num">' + (result.known ? 'Plays ' + fmt(Math.max(0, measured + result.total)) : 'Unavailable') + '</strong>' + netPill + '</div>' +
      '<div class="wx-factors">' + factorTile(windIcon(windTurn({mph,deg}, bearingDeg(hole, origin, target))), 'Wind', effects.wind) + factorTile(elevationIcon(result.dz), 'Elevation', effects.slope) + factorTile(temperatureIcon(tempC), 'Temp', effects.temperature) + '</div>';
  }
  drawSky(); drawChoices(); drawEffect();
  document.addEventListener('courseconditions', onForecast);
  input.addEventListener('input', drawEffect);
  sheet.body.querySelector('details').addEventListener('toggle', syncSheet);
  syncSheet();
}
// ---- The pin sheet: the green close up and upright. Drag the flag or tap the green; Front, Middle and Back third get it close with a glove. ----
function pinWords(hole, pt) {
  const h = HOLES[hole], m = (a, b) => ({x: (b.x - a.x) * h.widthM, y: (b.y - a.y) * h.heightM});
  const fb = m(h.front, h.back), L = Math.hypot(fb.x, fb.y) || 1, u = {x: fb.x / L, y: fb.y / L};
  const v = m(h.front, pt), along = Math.max(0, (v.x * u.x + v.y * u.y) / .9144), depth = L / .9144;
  const c = m(h.green, pt), across = (c.x * -u.y + c.y * u.x) / .9144, sideYd = Math.abs(across) < 1.5 ? 0 : Math.abs(across);
  const side = !sideYd ? 'in line with the middle' : num(sideYd) + (across > 0 ? ' right' : ' left') + ' of the middle';
  return num(along) + ' on · ' + num(Math.max(0, depth - along)) + ' from the back · ' + side;
}
function pinThird(hole, pt) {
  const h = HOLES[hole], fb = {x: (h.back.x - h.front.x) * h.widthM, y: (h.back.y - h.front.y) * h.heightM}, L2 = fb.x ** 2 + fb.y ** 2 || 1;
  const t = ((pt.x - h.front.x) * h.widthM * fb.x + (pt.y - h.front.y) * h.heightM * fb.y) / L2;
  return t < 1 / 3 ? 'front' : t < 2 / 3 ? 'middle' : 'back';
}
function thirdPoint(hole, which) {
  const h = HOLES[hole], t = {front: .2, middle: .5, back: .8}[which], p = {x: h.front.x + (h.back.x - h.front.x) * t, y: h.front.y + (h.back.y - h.front.y) * t};
  return onGreen(hole, p) ? p : which === 'middle' ? {...h.green} : {x: (p.x + h.green.x) / 2, y: (p.y + h.green.y) / 2};
}
// Compare first landing along the aim line using the same carry adjustment as Caddie.
function greenCarryClubs(hole, from, target, carries) {
  const factor = playsFactor(hole, from, wind(), playsEnabled());
  const targetYards = distanceYards(hole, from, target);
  const colors = ['#7ae4fb', '#ffdf76', '#f6a6e4'];
  return asPlayed(carries, factor)
    .filter(club => Number.isFinite(club.carryYd) && club.carryYd > 0)
    .sort((a,b) => Math.abs(a.carryYd-targetYards) - Math.abs(b.carryYd-targetYards))
    .slice(0,3).sort((a,b) => a.carryYd-b.carryYd)
    .map((club,i) => ({name:club.name, label:club.label || club.name, source:club.source, yards:club.carryYd, color:colors[i]}));
}
// Edit the real bag in place so the current ball, viewpoint and unsaved flag stay put.
function editPersonalCarry(host, onReturn) {
  const clubs = bag.clubs().filter(c => c.enabled !== false && c.group !== 'Putters');
  const options = clubs.map(c => '<option value="' + esc(c.id) + '">' + esc(c.label || c.name) + '</option>');
  host.innerHTML = '<form class="form"><h3>Add my carries</h3><label>Club<select name="club">' + options.join('') + '<option value="">Other club</option></select></label>' +
    '<label data-custom hidden>Club name<input name="clubName" maxlength="40" autocomplete="off"></label>' +
    '<label>My stock carry (' + unit + ')<input name="carry" type="number" inputmode="decimal" min="1" max="' + yardsIn(500, unit) + '" step="any" required></label>' +
    '<p class="form-error" role="alert"></p><div class="pair"><button type="button" class="btn btn-line" data-cancel>Cancel</button><button type="submit" class="btn btn-main">Save carry</button></div></form>';
  const form = host.querySelector('form');
  const {club, clubName, carry} = form.elements;
  const selectClub = () => {
    const selected = clubs.find(c => c.id === club.value);
    const custom = !selected;
    form.querySelector('[data-custom]').hidden = !custom;
    clubName.disabled = !custom;
    clubName.required = custom;
    carry.value = selected?.carryYd == null ? '' : yardsIn(selected.carryYd, unit);
    form.querySelector('[role="alert"]').textContent = '';
  };
  const closeEditor = () => {
    host.replaceChildren();
    onReturn();
  };
  const preferred = clubs.find(c => c.name === 'PW');
  if (preferred) club.value = preferred.id;
  selectClub();
  club.onchange = selectClub;
  form.querySelector('[data-cancel]').onclick = closeEditor;
  form.onkeydown = event => {
    if (event.key === 'Escape') { event.stopPropagation(); event.preventDefault(); closeEditor(); }
  };
  form.onsubmit = event => {
    event.preventDefault();
    const selected = clubs.find(c => c.id === club.value) || bag.find(clubName.value);
    if (selected?.group === 'Putters') {
      form.querySelector('[role="alert"]').textContent = 'Choose a club with a carry distance.';
      return;
    }
    const same = selected?.carryYd != null && String(yardsIn(selected.carryYd, unit)) === carry.value;
    const carryYd = same ? selected.carryYd : unit === 'm' ? carry.valueAsNumber / .9144 : carry.valueAsNumber;
    const result = bag.save({id: selected?.id, name: selected?.name || clubName.value, group: selected?.group || 'Other', carryYd});
    if (!result.ok) { form.querySelector('[role="alert"]').textContent = result.error; return; }
    refreshRoundSaveStatus();
    if (bag.hasUnsavedChanges) {
      form.querySelector('[role="alert"]').textContent = 'Storage is full — this carry could not be saved on this device. Free space or download a backup.';
      toast('Storage full · club carry not saved to device');
      syncSheet();
      return;
    }
    closeEditor();
  };
  syncSheet();
  club.focus();
}
function competitionArcPanel() {
  const rows = carryRows();
  const table = rows.length ? '<table aria-label="Pre-round club carries"><thead><tr><th scope="col">Club</th><th scope="col">Carry (' + unit + ')</th></tr></thead><tbody>' +
    rows.map(row => '<tr><th scope="row">' + esc(row.label || row.name) + '</th><td>' + num(row.carryYd) + '</td></tr>').join('') +
    '</tbody></table>' : '<p>No stock carries were saved before this round.</p>';
  return '<section class="pin-carries comp-ranges" aria-label="Measured distance arcs"><div class="pin-carry-controls">' +
    '<div class="comp-range-copy"><span class="comp-flat-pill">Comp · Flat only</span><span id="rangeBasis"></span></div><span class="sr-only" id="rangeValues"></span><button type="button" class="pin-arc-toggle" data-act="distance-arcs" role="switch" aria-label="Distance arcs" aria-controls="pinMap" aria-checked="true">' +
    '<span class="pin-arc-track" aria-hidden="true"></span>Arcs</button></div>' +
    '<details><summary>My stock carries</summary>' + table + '</details></section>';
}
function openPin(opener = $('hudNums'), approach = null) {
  if (sheetOpen() === 'pin') {
    closeSheet();
    return;
  }
  if (previewSession || route !== 'play' || pending || planOpen === 'drag' || book.isEditing) return;
  const ball = !openingLayoutHole() && puttingBall(signal());
  if (ball) { if (!openScoreOnlyGreen79()) showPuttingGreen(opener, ball); return; }
  if (sheetOpen() === 'card' && cardDraft) {
    cardBeforePin = {draft:cardDraft, roundId:book.current.id, record:cardRecord(cardDraft.hole)};
  }
  const showFocusEdges = $('playPage').classList.contains('map-focus');
  if (!openingLayoutHole()) wholeHole();
  const hole = n(); pinDraft = {hole, point: savedPin(hole)};
  let expanded = false, lastComparison = null;
  const competition = counting() && !book.isEditing;
  const compare = hasPlayViews(hole) && !counting() && !book.isEditing;
  const third = () => pinThird(hole, pinDraft.point || data().green);
  const title = 'Hole ' + hole + ' green';
  const showOnGreenInPin = !preview() && !book.isEditing && !holeDone(round.hole());
  const slopeAvailable = hasPlayViews(hole) && !competition && !book.isEditing;
  const missAvailable = hasPlayViews(hole) && !competition && !book.isEditing;
  const unifiedGreen = hasPlayViews(hole) && !competition && !book.isEditing;
  const initialBall = signal().point;
  const ballStartsOnGreen = !!(initialBall && onGreen(hole, initialBall) && !approach);
  let slopeMesh = null, slopeView = '2d', sliceYaw = -0.32, slicePitch = 0.58, sliceRaf = 0;
  let greenLayer = unifiedGreen
    ? (ballStartsOnGreen && slopeAvailable ? 'slope' : (['miss','slope','arcs','none'].includes(prefs.greenLayer) ? prefs.greenLayer : 'miss'))
    : null;
  const stopSliceRaf = () => { if (sliceRaf) { cancelAnimationFrame(sliceRaf); sliceRaf = 0; } };
  const slopeOn = () => unifiedGreen ? greenLayer === 'slope' : (slopeAvailable && prefs.greenSlope !== false);
  const missOn = () => unifiedGreen ? greenLayer === 'miss' : (missAvailable && prefs.greenMiss !== false);
  const arcsOn = () => unifiedGreen ? greenLayer === 'arcs' : (prefs.greenCarryArcs !== false);
  const html = '<div class="pin-scroll"><div class="sheet-head"><div><h2 class="sheet-title">' + title + '</h2><p class="muted small">Tap or drag to set the pin</p></div><button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' +
    (competition ? competitionArcPanel() : '') +
    (showFocusEdges && !competition && !unifiedGreen ? '<div id="pinEdgePlays" class="pin-edge-plays" hidden></div>' : '') +
    (unifiedGreen
      ? '<div id="pinLayerBar" class="pin-layer-bar"><div class="pin-layer-seg" role="group" aria-label="Green overlay">' +
          '<button type="button" data-act="green-layer:miss" aria-pressed="' + String(greenLayer === 'miss') + '">Miss</button>' +
          '<button type="button" data-act="green-layer:slope" aria-pressed="' + String(greenLayer === 'slope') + '">Slope</button>' +
          '<button type="button" id="layerArcsBtn" data-act="green-layer:arcs" aria-pressed="' + String(greenLayer === 'arcs') + '">Arcs</button>' +
        '</div>' +
        (showFocusEdges ? '<span id="pinEdgePlays" class="pin-edge-inline" hidden></span>' : '') +
        '<div id="pinSlopeMode" class="pin-slope-mode" role="group" aria-label="Slope view"' + (slopeOn() ? '' : ' hidden') + '><button type="button" data-act="slope-view:2d" aria-pressed="true">2D</button><button type="button" data-act="slope-view:3d" aria-pressed="false">3D</button></div></div>'
      : (slopeAvailable ? '<div id="pinSlopeBar" class="pin-slope-bar"><span class="pin-slope-copy"><b id="pinSlopeLabel">General green tilt</b><small id="pinSlopeSub">OPW LiDAR (4 m) · beads flow downhill</small></span><div class="pin-slope-controls"><div id="pinSlopeMode" class="pin-slope-mode" role="group" aria-label="Slope view"' + (slopeOn() ? '' : ' hidden') + '><button type="button" data-act="slope-view:2d" aria-pressed="true">2D</button><button type="button" data-act="slope-view:3d" aria-pressed="false">3D</button></div><button type="button" class="pin-arc-toggle" id="slopeToggle" data-act="green-slope" role="switch" aria-label="Green slope beads" aria-checked="' + String(slopeOn()) + '" aria-controls="pinMap"><span class="pin-arc-track" aria-hidden="true"></span>Slope</button></div></div>' : '')) +
    (compare ? '<section id="pinCarries" class="pin-carries" aria-label="Club landings"><div id="pinCarryEditor"></div><div id="pinCarryChoices" class="pin-carry-choices"><button type="button" class="btn btn-line pin-add-carries" data-act="my-carries">Add my carries</button></div><div id="pinCarryControls" class="pin-carry-controls"><button type="button" class="pin-compare" id="carryDisclosure" data-act="compare" aria-expanded="false" aria-controls="carryDetails"><span><b id="carryHeadline">Club landings</b><small id="carryMargin"></small><small id="carryOffMap" hidden>All landings outside this map</small></span>' + icon('down') + '</button>' + (unifiedGreen ? '' : '<button type="button" class="pin-arc-toggle" id="carryToggle" data-act="carries" role="switch" aria-label="Club carry arcs" aria-checked="true" aria-controls="pinMap"><span class="pin-arc-track" aria-hidden="true"></span>Arcs</button>') + '</div><div id="carryDetails" hidden><div id="carryComparison"></div><button type="button" class="link" data-act="edit-carries">Edit my carries</button></div></section>' : '') +
    '<div id="pinMap" class="pin-map" aria-label="The green close up. Drag the flag or tap the green"></div>' +
    (slopeAvailable ? '<canvas id="pinSlice3d" class="pin-slice-3d" aria-label="3D green turf slice. Drag to rotate" hidden></canvas>' +
      '<canvas id="pinElevationSlice" class="pin-elev-slice" aria-label="Front to back green elevation slice"' + (slopeOn() ? '' : ' hidden') + '></canvas>' +
      '<p id="pinSlopeLegend" class="pin-slope-legend"' + (slopeOn() ? '' : ' hidden') + '><span><i style="background:#4ad295"></i>&lt;1% flat</span><span><i style="background:#f6cc48"></i>1–2.2% gentle</span><span><i style="background:#f48630"></i>2.2–3.5%</span><span><i style="background:#e84e42"></i>&gt;3.5% steep</span></p>' +
      (missAvailable ? '<p id="pinMissTip" class="pin-miss-tip" hidden></p>' : '') : '') +
    '<p id="pinWords" class="pin-words"></p>' +
    '<div class="pin-thirds" role="group" aria-label="Which third">' + [['front', 'Front third'], ['middle', 'Middle'], ['back', 'Back third']].map(([v, t]) => '<button type="button" data-act="third:' + v + '" aria-pressed="false">' + t + '</button>').join('') + '</div></div>' +
    '<div class="pin-footer">' +
      '<div class="pair pin-footer-pair"><button type="button" class="btn btn-line" data-act="centre">Reset centre</button><button type="button" class="btn btn-main" data-act="set">Set pin</button></div>' +
      (showOnGreenInPin ? '<button type="button" class="btn pin-on-green" data-act="on-green"><span>On the green · Putts &amp; score</span>' + icon('chevron') + '</button>' : '') +
    '</div>';
  const update = (full = true) => { if (full) render(); else { renderHud(); draw(); } };
  function draw() {
    if (n() !== hole || !pinDraft || !$('pinMap')) return;
    const pt = pinDraft.point, d = data(), viewpoint = measurementView(), sig = signal();
    const ball = sig.paused ? null : competition ? (SOLID.includes(sig.kind) && !sig.outside ? sig.point : null) :
      sig.point || ($('hudNums').dataset.mode === 'tee' || !hasPlayViews(hole) ? d.tee : null);
    const ballLabel = !sig.point ? mapTeeLabel() : ['weak','updating'].includes(sig.kind) ? 'Last fix' : 'Ball position';
    const launch = compare && caddieOn() ? playsOrigin(sig) : null;
    const launchLabel = !launch || isSame(launch, sig.point) ? ballLabel : strokeReference(sig)?.label || mapTeeLabel();
    const {measurement, carry} = pinSheetOrigins(hole, {
      approach, viewpoint, measuredBall:sig.paused ? null : sig.lastFix ? {point:sig.point,label:'Last fix'} :
        (ball || (competition ? d.tee : null)) && {point:ball || d.tee, label:ball ? ballLabel : mapTeeLabel()},
      playingBall:launch && {point:launch, label:launchLabel}
    });
    const describe = basis => basis.label === 'Ball position' ? 'ball' : basis.label.toLowerCase();
    const from = measurement?.point, target = pt || d.green;
    const fromOnGreen = !!(from && onGreen(hole, from));
    const distance = from ? distanceYards(hole,from,target) : null;
    let inlinePlaysRange = '';
    if (showFocusEdges && !competition) {
      const row = $('pinEdgePlays');
      const edges = !sig.lastFix && !sig.paused && !fromOnGreen && from && (twelfthEdges(from, target) || d);
      const front = edges && playsDistance(from, edges.front), back = edges && playsDistance(from, edges.back);
      if (front && back) {
        const fNum = front.replace(/\s*[a-z]+$/i, ''), bNum = back.replace(/\s*[a-z]+$/i, '');
        inlinePlaysRange = 'Plays ' + fNum + '–' + bNum + ' ' + unit;
      }
      if (row) {
        if (unifiedGreen) {
          row.hidden = !(inlinePlaysRange && !slopeOn());
          if (!row.hidden) row.textContent = inlinePlaysRange;
        } else {
          row.hidden = !(front && back);
          if (!row.hidden) row.textContent = 'Plays-like from ' + describe(measurement) + ' · Front ' + front + ' · Back ' + back;
        }
      }
    }
    const canCompare = compare && !!carry;
    const carryDistance = canCompare ? distanceYards(hole,carry.point,target) : null;
    const showCarries = arcsOn();
    const saved = compare ? bag.carries() : [];
    const carries = saved.length > 1 ? saved : [];
    const clubs = canCompare ? greenCarryClubs(hole,carry.point,target,carries) : [];
    const tag = (name,point) => from ? (unifiedGreen ? String(num(distanceYards(hole,from,point))) : name + ' ' + num(distanceYards(hole,from,point))) : name;
    let greenRanges = null;
    if (competition) {
      const ranges = greenDistanceArcs(hole, sig.lastFix ? null : ball, unit);
      const show = prefs.competitionDistanceArcs !== false;
      const toggle = sheetLayer().querySelector('[data-act="distance-arcs"]');
      toggle.disabled = !ranges.length;
      toggle.setAttribute('aria-checked', String(!!ranges.length && show));
      $('rangeBasis').textContent = ranges.length ? 'From ball · every 10 ' + unit :
        ball && onGreen(hole, ball) ? 'Ball on the green' : 'Place your ball or wait for GPS to see arcs.';
      const values = $('rangeValues');
      if (ranges.length && show) {
        greenRanges = {from:ball, ranges, show, onVisibility:(_count, names) => {
          values.textContent = names.join(', ');
        }};
      } else values.textContent = '';
    }
    const offMap = $('carryOffMap');
    const in3dSlice = slopeOn() && slopeView === '3d';
    const approachZones = caddieOn() && !sig.paused && !sig.lastFix && missOn() && slopeMesh ? computeApproachZones(slopeMesh, d, pt) : null;
    if (slopeAvailable) {
      const on = slopeOn();
      $('slopeToggle')?.setAttribute('aria-checked', String(on));
      $('missToggle')?.setAttribute('aria-pressed', String(missOn()));
      if (unifiedGreen) {
        const arcsAvailable = canCompare && carryDistance != null && carryDistance <= 230 && clubs.length > 0;
        if (!arcsAvailable && greenLayer === 'arcs') greenLayer = 'miss';
        if ($('layerArcsBtn')) $('layerArcsBtn').hidden = !arcsAvailable;
        for (const b of all('#pinLayerBar [data-act^="green-layer:"]')) {
          b.setAttribute('aria-pressed', String(b.dataset.act === 'green-layer:' + greenLayer));
        }
      }
      if ($('pinSlopeMode')) $('pinSlopeMode').hidden = !on;
      for (const b of all('#pinSlopeMode [data-act]')) b.setAttribute('aria-pressed', String(b.dataset.act === 'slope-view:' + slopeView));
      if ($('pinSlopeLegend')) $('pinSlopeLegend').hidden = !on;
      if ($('pinMissTip')) {
        $('pinMissTip').hidden = !approachZones;
        if (approachZones) $('pinMissTip').textContent = approachZones.caddieLine;
      }
      if ($('pinElevationSlice')) $('pinElevationSlice').hidden = !on || !slopeMesh;
      if ($('pinSlice3d')) $('pinSlice3d').hidden = !in3dSlice;
      $('pinMap').hidden = in3dSlice;
      if (slopeMesh?.label && $('pinSlopeSub')) $('pinSlopeSub').textContent = slopeMesh.label + ' · beads flow downhill';
      if (on && slopeMesh && $('pinElevationSlice')) drawElevationSlice($('pinElevationSlice'), slopeMesh, d, pt);
    }
    if (in3dSlice && slopeMesh && $('pinSlice3d')) {
      const reducedMotion = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      const paintSlice = () => {
        if (!pinDraft || n() !== hole || !(slopeOn() && slopeView === '3d') || !$('pinSlice3d')?.isConnected) { stopSliceRaf(); return; }
        drawGreenSlice3D($('pinSlice3d'), slopeMesh, d, {pin: pinDraft.point, zones: approachZones, yaw: sliceYaw, pitch: slicePitch, nowMs: performance.now(), reducedMotion});
        if (!reducedMotion) sliceRaf = requestAnimationFrame(paintSlice);
      };
      stopSliceRaf();
      paintSlice();
    } else {
      stopSliceRaf();
    }
    if (!in3dSlice) renderMap($('pinMap'), {hole, mode:flatSurface(firstView()), unit, greenView:true, greenSlope:slopeOn() ? slopeMesh : null, greenApproachZones:approachZones, pin:pt, greenRanges, zones:unifiedGreen || !compare || approach || viewpoint ? null : caddieZones(),
      greenCarries:clubs.length ? {from:carry.point, clubs, show:showCarries, onVisibility:count => {
        offMap.hidden = !showCarries || count > 0;
      }} : null,
      greenTags:{front:tag('Front',d.front), centre:tag('Middle',d.green), back:tag('Back',d.back)},
      onPin:(p,done) => { if (!pinDraft) return; if (p) pinDraft.point=p; update(done); }});
    const where = pt ? pinWords(hole,pt) : 'In the middle';
    const slopePlaysNote = unifiedGreen && slopeOn() && inlinePlaysRange ? ' · ' + inlinePlaysRange : '';
    $('pinWords').textContent = (distance == null ? where + (sig.paused ? ' · Distances paused' : '') : where + ' · ' + fmt(distance) + ' from ' + describe(measurement)) + slopePlaysNote;
    if (compare) {
      const outOfApproachRange = (isUxPilotHole(hole) || hole === 8) && (carryDistance == null || carryDistance > 230);
      $('pinCarries').hidden = !canCompare || outOfApproachRange || (unifiedGreen && greenLayer !== 'arcs');
      if (!clubs.length) $('carryOffMap').hidden = true;
      $('carryDisclosure').setAttribute('aria-expanded', String(expanded));
      $('carryDetails').hidden = !expanded || !clubs.length;
      $('pinCarryControls').hidden = !clubs.length;
      $('pinCarryChoices').hidden = !!carries.length;
      $('carryDetails').querySelector('[data-act="edit-carries"]').hidden = !saved.length;
      $('carryToggle')?.setAttribute('aria-checked',String(showCarries));
      const carryType = playsEnabled() ? 'Expected carry today' : 'Stock carry';
      const targetName = pt ? 'pin' : 'centre';
      let content;
      if (!clubs.length) {
        content = '';
      } else {
        const margin = club => {
          const gap = Number(num(club.yards)) - Number(num(carryDistance));
          if (!gap) return 'Level with ' + targetName;
          return Math.abs(gap) + ' ' + unit + (gap < 0 ? ' short of ' : ' past ') + targetName;
        };
        const nearest = clubs.reduce((best,c) => Math.abs(c.yards-carryDistance) < Math.abs(best.yards-carryDistance) ? c : best);
        $('carryHeadline').textContent = (!saved.length ? 'Sample carries · ' : nearest.source === 'trackman' ? 'TrackMan · ' : '') + nearest.name + ' · ' + fmt(nearest.yards) + ' from ' + describe(carry);
        $('carryMargin').textContent = margin(nearest) + ' · ' + carryType;
        $('carryDisclosure').setAttribute('aria-label', $('carryHeadline').textContent + '. ' + $('carryMargin').textContent + '. Compare ' + plural(clubs.length, 'club'));
        content = '<small>' + (saved.length ? '' : 'TrackMan trial · ') + carryType + '</small><ul>' + clubs.map(c =>
          '<li><b><i style="background:'+c.color+'"></i>'+esc(c.label)+'</b><span>'+fmt(c.yards)+'</span><small>'+margin(c)+'</small></li>'
        ).join('')+'</ul>';
      }
      if (lastComparison !== content) {
        $('carryComparison').innerHTML=content;
        lastComparison=content;
      }
    }
    for (const b of all('.pin-thirds [data-act]')) b.setAttribute('aria-pressed', String(!!pt && b.dataset.act === 'third:' + third()));
  }
  openSheet({name: 'pin', label: title, html, onClose: reason => {
    stopSliceRaf();
    pinDraft = null; refreshPinSheet = null;
    if (reason !== 'replaced') requestAnimationFrame(() => {
      if (sheetOpen() || n() !== hole || route !== 'play') return;
      const trigger = opener?.isConnected ? opener : opener?.dataset.groundLeg
        ? $('groundLegs').querySelector('[data-ground-leg="out"]') : $('mapCards').querySelector('[data-map="targetgreen"]');
      (trigger?.getClientRects().length ? trigger : $('hudNums')).focus({preventScroll:true});
    });
  }, onClick: (act, _b, sheet) => {
    if (act === 'close') {
      const cancel = $('pinCarryEditor')?.querySelector('[data-cancel]');
      if (cancel) cancel.click();
      else sheet.close('dismiss');
    }
    else if (act === 'compare') { expanded = !expanded; draw(); syncSheet(); }
    else if (act === 'distance-arcs' && competition) { savePrefs({competitionDistanceArcs:prefs.competitionDistanceArcs === false}); draw(); syncSheet(); }
    else if (act === 'carries' && compare) { savePrefs({greenCarryArcs:prefs.greenCarryArcs === false}); draw(); syncSheet(); }
    else if (act.startsWith('green-layer:') && unifiedGreen) {
      const next = act.slice(12);
      greenLayer = greenLayer === next ? 'none' : next;
      if (greenLayer !== 'slope') slopeView = '2d';
      savePrefs({greenLayer});
      draw(); syncSheet();
    }
    else if (act === 'green-slope' && slopeAvailable) { savePrefs({greenSlope:prefs.greenSlope === false}); if (!slopeOn()) slopeView = '2d'; draw(); syncSheet(); }
    else if (act === 'green-miss' && missAvailable) { savePrefs({greenMiss:prefs.greenMiss === false}); draw(); syncSheet(); }
    else if (act.startsWith('slope-view:') && slopeAvailable) { slopeView = act.slice(11) === '3d' ? '3d' : '2d'; draw(); syncSheet(); }
    else if ((act === 'my-carries' || act === 'edit-carries') && compare) {
      const layer = sheet.layer;
      layer.classList.add('pin-editing');
      editPersonalCarry($('pinCarryEditor'), () => {
        layer.classList.remove('pin-editing');
        update(); syncSheet();
        const focus = bag.carries().length ? $('carryDisclosure') : $('pinCarryChoices').querySelector('[data-act="my-carries"]');
        focus.focus({preventScroll:true});
      });
    }
    else if (act.startsWith('third:')) { pinDraft.point = thirdPoint(hole, act.slice(6)); update(); }
    else if (act === 'centre') { const was = savedPin(hole); if (approach && activeGroundView()) groundView.cardDestination = 'goal'; setPin(hole, null); pinDraft = null; sheet.close('pin-done'); if (was) showBar({title: 'Back to the middle', sub: 'The ' + ordinal(hole) + ', for today', buttons: [{label: 'Undo', fn: () => { setPin(hole, was); render(); }}]}); }
    else if (act === 'on-green') { sheet.close('replaced'); if (!openScoreOnlyGreen79()) openFirstGreen(opener); }
    else if (act === 'set') {
      const pt = pinDraft.point;
      if (pt) {
        if (approach && activeGroundView()) groundView.cardDestination = 'goal';
        setPin(hole, pt);
      }
      sheet.close('pin-done'); render();
    }
  }});
  refreshPinSheet = draw;
  if (slopeAvailable) {
    const sliceEl = $('pinSlice3d');
    if (sliceEl) {
      let drag = null;
      sliceEl.addEventListener('pointerdown', e => {
        drag = {id: e.pointerId, x: e.clientX, y: e.clientY, yaw: sliceYaw, pitch: slicePitch};
        sliceEl.setPointerCapture(e.pointerId);
      });
      sliceEl.addEventListener('pointermove', e => {
        if (!drag || drag.id !== e.pointerId) return;
        sliceYaw = drag.yaw + (e.clientX - drag.x) * 0.011;
        slicePitch = Math.max(0.28, Math.min(0.96, drag.pitch + (e.clientY - drag.y) * 0.007));
        if (slopeMesh) drawGreenSlice3D(sliceEl, slopeMesh, data(), {pin: pinDraft?.point, zones: missOn() ? computeApproachZones(slopeMesh, data(), pinDraft?.point) : null, yaw: sliceYaw, pitch: slicePitch, nowMs: performance.now(), reducedMotion: !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches});
      });
      const endDrag = e => { if (drag && drag.id === e.pointerId) drag = null; };
      sliceEl.addEventListener('pointerup', endDrag);
      sliceEl.addEventListener('pointercancel', endDrag);
    }
    loadGreenSlope(hole, data()).then(mesh => {
      slopeMesh = mesh;
      if (pinDraft?.hole === hole && $('pinMap')) draw();
    });
  }
  update(); syncSheet();
  sheetLayer()?.querySelector('[data-act="close"]')?.focus({preventScroll:true});
}
function openHudGreen(destination, opener) {
  if (destination === 'putting-green') showPuttingGreen(opener, puttingBall(signal()));
  else if (destination === 'pin') openPin(opener);
  else if (destination === 'green-editor') openFirstGreen(opener);
}
$('focusGreen').onclick = event => {
  if (sheetOpen() === 'pin') closeSheet();
  else greenFlagAction()?.(event.currentTarget);
};
$('hudNums').addEventListener('click', () => {
  const destination = hudDestination($('hudNums').dataset.mode);
  if (destination === 'card') {
    if (sheetOpen() === 'card') closeSheet('dismiss');
    else openCard(n(), $('hudNums'));
  } else openHudGreen(destination, $('hudNums'));
});
$('hudNums').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('hudNums').click(); } });

// ---- The round sheet, its settings, and the yardage card ----
// Release 2 item 6: the hole number opens "Go to a hole": Previous / Next, Front nine | Back nine, nine tiles with a status.
function roundSheetStatuses(entry = book.current) {
  const st = entry.state, playing = st.hole, out = {};
  // holeStatus: 'scored' | 'pickedUp' | 'started' | 'blank'.
  for (const h of HOLE_NUMBERS) { const k = holeStatus(st.holes[h]); out[h] = h === playing ? 'playing' : k === 'scored' || k === 'pickedUp' ? 'saved' : k; }
  return out;
}
// Another hole is shown in look mode (the planner route, D11/D12): it records nothing, and "Back to the 3rd" returns.
// The playing hole changes only on save (item 2), "Play this hole" or the next-tee question.
function lookingAround() { return !!previewSession && inPlay(); }
function goToHole(hole) {
  if (!HOLE_NUMBERS.includes(hole)) return;
  if (phonePreview || !inPlay()) { selectHole(hole); return; }
  const playing = book.active.state.hole;
  if (hole === playing) { if (previewSession) returnToRound43(); return; }
  if (previewSession?.hole === hole) return;
  const fromRound=previewSession ? history.state?.lookFromRound : book.active.id;
  go('preview/' + hole, {replace:!!previewSession});
  if(fromRound && previewSession)history.replaceState({...history.state,lookFromRound:fromRound},'',location.href);
}
// Consume the one history entry created by the in-round picker. A
// directly opened preview has no such entry to go back to.
function returnToRound43(after) {
  if (!previewSession || !inPlay() || pendingNav) return;
  const roundId=book.active.id, playing=book.active.state.hole;
  const resume=()=>{
    if (route==='play' && !previewSession && book.active?.id===roundId && n()===playing) after?.();
  };
  if (history.state?.lookFromRound===roundId && navState().above>1) {
    pendingNav={path:'play',after:resume};
    history.back();
  } else {
    go('play',{replace:true});
    resume();
  }
}
// "Play this hole": for a golfer who skips or jumps holes. The arrows did this before.
function playLookedHole() {
  const hole = previewSession?.hole;
  if (!hole || !inPlay()) return;
  const review = enhancedHole43(hole) && holeDone(book.active.state.holes[hole]);
  returnToRound43(()=>{
    if (n()===hole) return;
    if (review) openCard(hole,null,null,{view:'fix'});
    else selectHole(hole);
  });
}
function openRoundSheet(nine = null) {
  if (book.isEditing) { openCard(n()); return; }
  const looking = lookingAround();
  if (preview() && !looking) { openPreviewList(); return; }
  planOpen = null;
  const entry = looking ? book.active : book.current, playing = entry.state.hole, shown = looking ? previewSession.hole : playing;
  openSheet({name: 'round', label: 'Go to a hole', scrim: true, html: roundSheetHtml(entry, {clubTotal, unit, holes:phonePreview ? [phonePreview] : undefined,
    playing, shown, looking:!phonePreview && isCourseEntry(entry), statuses:roundSheetStatuses(entry), nine:nine || (isFrontNine(shown) ? 'front' : 'back')}), onClick: async (act, _b, s) => {
    if (act === 'close') s.close();
    else if (act === 'prev' || act === 'next') { const o = playOrder(entry.state), to = o[o.indexOf(shown) + (act === 'prev' ? -1 : 1)]; if (to != null) { s.close(); goToHole(to); } }
    else if (act.startsWith('nine:')) openRoundSheet(act.slice(5) === 'back' ? 'back' : 'front');
    else if (act.startsWith('hole:')) { s.close(); goToHole(Number(act.slice(5))); }
    else if (act.startsWith('card:')) openCard(Number(act.slice(5)), null, null, {view:'fix'});
    else if (act === 'settings') openSettings();
    else if (act === 'finish') openFinish();
    else if (act === 'home') { s.close(); go('home'); }
  }});
  syncSheet();
}
async function deleteRound({exitToWelcome = false, onCancel = null} = {}) {
  const active = book.active;
  if (!active || active.finishedAt) return;
  const expected = JSON.stringify(active);
  const p = roundProgress(active.state);
  const totals = [
    p.scored && plural(p.scored, 'hole') + ' scored',
    p.scored && plural(p.gross, 'stroke'),
    p.pickedUp && plural(p.pickedUp, 'pick-up'),
    p.shots && plural(p.shots, 'tracked shot'),
    Object.values(active.state.holes).some(h => Number.isInteger(h.putts)) && plural(p.putts, 'putt')
  ].filter(Boolean).join(' · ');
  const opener = document.activeElement;
  const keep = canKeepThrownAway();
  const confirmation = ask('Discard this round?',
    (totals ? totals + '. ' : '') + (keep
      ? 'This removes the round from play. You can restore it from Home until you start another round.'
      : 'This permanently deletes this round from this device.'),
    [{label:'Keep round', value:false, primary:true}, {label:'Discard & exit', value:true, danger:true}]);
  if (await confirmation !== true) {
    if (onCancel && !sheetOpen() && book.active?.id === active.id) onCancel();
    else if (opener?.isConnected) opener.focus({preventScroll:true});
    return;
  }
  const outcome = keep ? book.discardIfUnchanged(expected, {keep:true}) : book.discardIfUnchanged(expected);
  if (outcome !== 'discarded') {
    displayPage();
    refreshRoundSaveStatus();
    toast(outcome === 'changed' ? 'The round changed. Review it before discarding.' : 'Unable to discard on this device. Your round is still available.');
    return;
  }
  if (!keep) forgetRoundRecovery70(active.id);
  setTimeout(clearOldPlans, 1500);
  selectedId = null;
  if (exitToWelcome) returnToWelcome();
  else {
    gps.stop();
    editingId = null;
    shotReview = null;
    firstShotPanel = null;
    closeSheet();
    sheets.close();
    go('home', {replace: true});
    if (!keep) toast('Round discarded');
  }
}
// D14: the book keeps a thrown-away round once B's bin is there (rounds-book.js thrownAway / bringBack).
function canKeepThrownAway() { return typeof book.bringBack === 'function' && typeof book.thrownAway === 'function'; }
async function deleteSavedRound(id) {
  const entry = book.byId(id);
  if (!entry || !entry.finishedAt) return;
  const expected = JSON.stringify(entry);
  const p = roundProgress(entry.state);
  const when = dayText(entry.finishedAt || entry.startedAt);
  const summary = [
    when,
    p.scored && plural(p.scored, 'hole') + ' scored',
    p.scored && plural(p.gross, 'stroke'),
    p.pickedUp && plural(p.pickedUp, 'pick-up')
  ].filter(Boolean).join(' · ');
  const opener = document.activeElement;
  const ok = await ask('Delete this saved round?',
    (summary ? summary + '. ' : '') + 'This permanently deletes it from this device.',
    [{label:'Keep round', value:false, primary:true},
      {label:'Delete saved round', value:true, danger:true}]);
  if (ok !== true) { if (opener?.isConnected) opener.focus({preventScroll:true}); return; }
  const outcome = book.removeSaved(id, expected);
  if (outcome !== 'deleted') {
    displayPage();
    toast(outcome === 'changed' ? 'The round changed. Review it before deleting.' : 'Unable to delete on this device.');
    return;
  }
  if (editingId === id) editingId = null;
  go('rounds', {replace:true});
  toast('Saved round deleted');
}
// The bag over the map. In a round that counts it is his carries as they stood at the 1st tee; in a casual round the mark's clubs are outlined.
function openBagSheet(view = 'carries', gapLayout = 'table', gapMode = 'carry') {
  planOpen = null;
  const frozen = counting();
  const compareLayouts = isPilotHole(n());
  const rows = frozen ? carryRows() : courseProfile().carries;
  const marked = new Set(casual() ? targetInfo(signal()).map(m => m.club).filter(Boolean) : []);
  const draw = () => bagSheetHtml(rows, {unit, frozen, marked, view, compareLayouts, gapLayout, gapMode,
    patterns:!frozen && view === 'gapping' && gapMode === 'playing' ? courseProfile().patterns : []});
  openSheet({name: 'bag', label: 'Your bag', html: draw(), onClick: (act, _b, sheet) => {
    if (act === 'close') { sheet.close(); return; }
    if (act === 'carries' || act === 'gapping') {
      if (act === view) return;
      view = act;
    } else if (!frozen && view === 'gapping' && (act === 'gap-mode-carry' || act === 'gap-mode-playing')) {
      gapMode = act === 'gap-mode-playing' ? 'playing' : 'carry';
    } else if (compareLayouts && view === 'gapping' && (act === 'gap-ladder' || act === 'gap-table')) {
      const layout = act.slice(4);
      if (gapLayout === layout) return;
      gapLayout = layout;
    } else {
      if (!frozen && (act === 'clubs' || act === 'chart')) go(act === 'chart' ? (gapMode === 'playing' ? 'bag/gapping/playing' : 'bag/gapping') : 'bag');
      return;
    }
    sheet.set(draw());
    sheet.body.querySelector('[data-act="' + act + '"]').focus({preventScroll: true});
    syncSheet();
  }});
  syncSheet();
}
function openStatsSheet() {
  if (preview() || book.isEditing) { go('stats'); return; }
  planOpen = null;
  openSheet({name: 'stats', label: 'This round so far', html: statsSheetHtml(book.current, book.entries(), {clubTotal, fullShot}), onClick: (act, _b, s) => { if (act === 'close') s.close(); else if (act === 'allstats') go('stats'); }});
  syncSheet();
}
function openGpsQuickSheet(trigger) {
  if (!isCourse() || book.isEditing || preview()) return;
  // A known phone or browser block needs instructions, not a misleading Off switch.
  if (!gps.state.watching && locationBarrier()) { openLocationHelp(); return; }
  const draw = () => {
    const sig = signal(), watching = gps.state.watching;
    const accuracy=watching && Number.isFinite(gps.state.accuracy) && gps.state.timestamp>0 &&
      Date.now()-gps.state.timestamp<15000 ? 'Phone accuracy ±'+Math.round(gps.state.accuracy)+' m. ' : '';
    const seg = (name, options, value) => '<div class="seg" role="group" aria-label="' + name + '">' +
      options.map(([v, t]) => '<button type="button" data-act="' + name + ':' + v + '" aria-pressed="' + (v === value) + '">' + t + '</button>').join('') + '</div>';
    return '<div class="sheet-head"><h2 class="sheet-title">GPS</h2><button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' +
      (watching ? seg('gps', [['on', 'On'], ['off', 'Off']], 'on') :
        '<button type="button" class="btn btn-main wide" data-act="gps-now">Use my location</button>') +
      '<p class="muted" style="margin:10px 2px 0;font-size:14px">' + (watching && awayFromCourse(gps.state) !== null ? 'You are ' + farWords(awayFromCourse(gps.state)) + ' from the course, so distances are from the tee. Live distances start when you get there.' : watching ? accuracy+'With a good signal, GPS checks nearby tees and asks before switching holes.' : 'Allow location when asked for live distances. You can also mark positions manually.') + '</p>' +
      (watching && awayFromCourse(gps.state) === null && (sig.kind === 'placed' || !['ready','outside'].includes(gps.state.status)) ? '<div class="stack" style="margin-top:12px"><button type="button" class="btn btn-main wide" data-act="gps-now">Retry GPS</button></div>' : '');
  };
  openSheet({name: 'gps-quick', label: 'GPS', scrim: true, html: draw(), onClick: (act, _b, sheet) => {
    if (act === 'close') { sheet.close(); return; }
    if (act === 'gps-now') { sheet.close('navigate'); enableGPS(true); return; }
    const [k, v] = act.split(':');
    if (k === 'gps') { if (v === 'on') enableGPS(); else { gpsRequest = null; gpsStoppedByGolfer = true; scoreFix44(null,null,null,null,'stop'); gps.stop(); savePrefs({gpsOff: book.current.id}); } }
    render(); sheet.set(draw()); syncSheet();
  }, onClose: reason => {
    if (reason !== 'replaced' && reason !== 'navigate') trigger?.focus({preventScroll:true});
  }});
  syncSheet();
}
const hudSignalEl = $('hudSignalText').parentElement;
hudSignalEl.addEventListener('click', () => { if (hudSignalEl.classList.contains('is-tappable')) openGpsQuickSheet(hudSignalEl); });
hudSignalEl.addEventListener('keydown', e => { if (hudSignalEl.classList.contains('is-tappable') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openGpsQuickSheet(hudSignalEl); } });

async function restartCurrentHole() {
  const hole = n(), roundId = book.current.id;
  const clear = await ask('Clear the ' + ordinal(hole) + '?', 'Its shots, putts and score are removed.', [{label:'Clear this hole', value:true, danger:true}, {label:'Keep it', value:false, primary:true}]);
  if (!clear || n() !== hole || book.current.id !== roundId) return false;
  const moved = manual[hole] || placedUsed.has(hole) || manualHeld.has(hole);
  const cleared = round.resetHole();
  resetBallRecovery70(roundId,hole);
  manual[hole] = false;
  positions[hole] = data().tee;
  placedUsed.delete(hole);
  manualHeld.delete(hole);
  delete unconfirmedBalls[hole];
  delete practiceStartIds[hole];
  savePrefs();
  render();
  toast(cleared || moved ? 'Hole restarted' : 'This hole is already clear');
  return true;
}

function settingsHtml() {
  const seg = (name, options, value, off) => '<div class="seg" role="group" aria-label="' + name + '">' + options.map(([v, t]) => '<button type="button" data-act="' + name + ':' + v + '" aria-pressed="' + (v === value) + '" ' + (off ? 'disabled' : '') + '>' + t + '</button>').join('') + '</div>';
  const sw = (act, title, desc, checked) => '<button type="button" class="set-switch-row" role="switch" aria-checked="' + String(!!checked) + '" data-act="' + act + '"><span><b>' + title + '</b><small>' + desc + '</small></span><i class="rg-toggle" aria-hidden="true"></i></button>';
  const started = roundProgress(round.state).hasProgress, tag = teeTag(n()), mark = teeMark(n()), good = canMarkCourseTee(signal(), gps.state), left = unmarkedTees().length;
  const activeHcp = handicapFor(book.current);
  const hcpText = activeHcp == null ? 'Gross only · tap to add' : 'Playing ' + handicapText(activeHcp);
  const isDefaultRf = prefs.defaultRangefinder === true;
  const roundTee = round.state.tee || 'white', roundCardId = round.state.card || defaultCardForTee(roundTee), offCardNote = teeOffCardNote(roundTee, roundCardId);
  const previewChips = [
    [icon('check'), isDefaultRf ? 'Big numbers view first' : 'Satellite map first'],
    [icon('check'), 'Front · centre · back'],
    [icon('check'), 'Scorecard & putts'],
    counting() ? [icon('lock'), 'Flat distances only'] : !liveAdvice(prefs) ? ['', 'Caddie off'] : [icon('check'), 'Caddie & plays-like']
  ].map(([ic, t]) => '<span>' + ic + t + '</span>').join('');
  return '<div class="sheet-head"><h2 class="sheet-title">Round settings</h2><button type="button" class="btn btn-line" data-act="back">Back</button></div>' +
    '<p class="field">Display &amp; ease of use</p>' +
    '<div class="set-switch-group">' +
      sw('defaultRf:toggle', 'Open in big numbers', 'Show the large rangefinder view by default on every hole.', isDefaultRf) +
    '</div>' +
    '<div class="set-preview-box"><p class="set-preview-cap">What you’ll see on the course</p><div class="set-preview-chips">' + previewChips + '</div></div>' +
    '<p class="field">Distances</p>' + seg('unit', [['m', 'Metres'], ['yd', 'Yards']], unit) +
    // The card, rating and playing handicap are fixed to the tee chosen at setup.
    (!book.isEditing ? '<p class="field">Playing tees · ' + esc(teeName(roundTee)) + '</p><p class="muted small">Choose tees in Round setup before starting. To adjust only the tee position, use Course setup below.</p>' +
      (offCardNote ? '<p class="muted small">' + esc(offCardNote) + '</p>' : '') : '') +
    (!book.isEditing ? '<button type="button" class="set-row" data-act="hcp"><span><b>Playing Handicap</b><small>' + esc(hcpText) + '</small></span>' + icon('chevron') + '</button>' : '') +
    // Only a round already on just the score still shows this, so its shots can be turned on.
    (round.state.tracking ? '' : '<p class="field">Record</p>' + seg('record', [['shots', 'Every shot'], ['score', 'Just the score']], 'score')) +
    (isCourse() ? '<p class="field">Round mode</p>' + seg('count', [['casual', 'Casual'], ['distances', 'Competition']], round.state.mode, (started || round.state.competitionLocked) && counting()) + '<p class="muted small">' + (round.state.competitionFromHole ? 'Caddie and plays-like off from the ' + ordinal(round.state.competitionFromHole) + '. Earlier holes were played in Casual.' : counting() ? 'Flat Plan and measured distances. Caddie and plays-like are off.' : started ? 'Competition turns the caddie and plays-like off from this hole onward.' : 'Casual keeps the caddie and plays-like. Competition turns them off.') + '</p>' : '') +
    (isCourse() ? '<p class="field">GPS</p>' + seg('gps', [['on', 'On'], ['off', 'Off']], gps.state.watching ? 'on' : 'off') : '') +
    // Course setup (fixing where the white tees are) is folded away: players open it only when they mean to.
    '<details class="setup"><summary>Course setup · ' + teeName(round.state.tee || 'white') + ' tee on the ' + ordinal(n()) + '</summary><p class="muted small">' + (tag === 'marked' ? 'Marked by you' + (mark?.time ? ' on ' + dayText(mark.time) : '') + '.' : tag === 'surveyed' ? 'From the course survey. A mark of your own replaces it.' : 'An estimate. Stand on the tee and mark it once.') + (good ? '' : ' Marking needs a good signal.') + '</p>' +
    '<div class="pair"><button type="button" class="btn btn-line" data-act="mark" ' + (good ? '' : 'disabled') + '>' + (tag === 'marked' ? 'Mark again' : 'Mark this tee') + '</button>' + (tag === 'marked' ? '<button type="button" class="btn btn-line" data-act="unmark">Remove mark</button>' : '') + '</div>' +
    '<p class="muted small">' + (HOLE_NUMBERS.length - left) + ' of ' + HOLE_NUMBERS.length + ' ' + teeName(round.state.tee || 'white').toLowerCase() + ' tees are fixed. ' + left + ' still to mark.</p><div class="pair"><button type="button" class="btn btn-line" data-act="copy">Copy tee marks</button></div><textarea id="marksOut" class="marks-out" readonly hidden aria-label="Tee marks as text"></textarea></details><div class="pair"><button type="button" class="btn btn-line" data-act="restart">Restart this hole</button></div>' +
    (book.isEditing ? '' : '<div class="settings-danger-zone"><p class="field">This round</p><button type="button" class="btn btn-danger wide" data-act="delete">Discard round</button></div>');
}
// Write only future defaults. In particular, do not serialise an in-progress
// map position, overwrite another tab's ball or apply the next mode to this round.
function saveNextPreferences(changes) {
  if (previewSession || !restoreCurrentPlayer()) return false;
  try {
    const latest = JSON.parse(storage.getItem(KEY) || '{}');
    const start = {...(latest.start || prefs.start), ...changes};
    storage.setItem(KEY, JSON.stringify({...latest, start}));
    prefs = {...prefs, start};
    return true;
  } catch {
    toast('Couldn’t save preferences on this phone.');
    return false;
  }
}
function roundSettingsSummary() {
  const st = book.active?.state;
  if (!st) return '';
  return [st.mode === 'distances' ? 'Competition' : 'Casual', teeName(st.tee || 'white') + ' tees', 'Hole ' + st.hole].join(' · ');
}
function openSettings({back = 'card'} = {}) {
  const s = openSheet({name: 'settings', label: 'Round settings', html: settingsHtml(), onClick: async (act, _b, sheet) => {
    const [k, v] = act.split(':');
    if (k === 'back') { if (back === 'profile') openAppSettings(); else openCard(n(), $('cardBtn'), null, {view:'page'}); return; }
    if (k === 'defaultRf') {
      const next = !(prefs.defaultRangefinder === true);
      rangefinderOpen = next;
      savePrefs({defaultRangefinder: next});
    }
    else if (k === 'unit') { unit = v; savePrefs(); }
    else if (k === 'hcp' && !book.isEditing) { openHandicap({entry: book.current, after: () => openSettings({back})}); return; }
    else if (k === 'record') {
      round.configure({tracking: v === 'shots'});
      if(v === 'shots' && !book.isEditing) {
        const w = counting() ? null : wind();
        if (w?.at && !round.state.weatherHistory?.length) keepConditions(w);
        refreshRoundWeather();
      }
    }
    else if (k === 'count' && isCourse() && ['casual','distances'].includes(v) && v !== round.state.mode &&
      (v === 'distances' || (!roundProgress(round.state).hasProgress && !round.state.competitionLocked))) {
      if (v === 'distances') {
        pending = null; planOpen = null; dragging = false; firstCamera = returnCamera = 'overview'; groundView = null;
        clearTarget(); wholeHole();
      }
      round.configure({mode:v, frozenBag:v === 'distances' ? frozenRows() : null});
      refreshRoundWeather();
    }
    else if (k === 'gps') { if (v === 'on') enableGPS(); else { gpsRequest = null; gpsStoppedByGolfer = true; scoreFix44(null,null,null,null,'stop'); gps.stop(); savePrefs({gpsOff: book.current.id}); } }
    else if (k === 'mark') { sheet.close(); markThisTee(); return; }
    else if (k === 'unmark') { const hole = n(), tee = round.state.tee || 'white', previous = teeMark(hole, tee); if (removeTeeMark(hole, tee)) { sheet.close(); render(); showBar({title: teeName(tee) + ' tee mark removed on the ' + ordinal(hole), buttons: [{label: 'Undo', fn: () => { restoreTeeMark(hole, previous, tee); render(); }}]}); return; } }
    else if (k === 'copy') { const out = sheet.body.querySelector('#marksOut'); out.value = marksText(); out.hidden = false; out.focus(); out.select(); let ok = false; try { await navigator.clipboard.writeText(out.value); ok = true; } catch { try { ok = document.execCommand('copy'); } catch {} } toast(ok ? 'Tee marks copied' : 'Select the text and copy it'); return; }
    else if (k === 'delete') { sheet.close(); await deleteRound(); return; }
    else if (k === 'wind') { openWind(); return; }
    else if (k === 'restart') { await restartCurrentHole(); return; }
    render(); sheet.set(settingsHtml()); syncSheet();
  }});
  syncSheet(); return s;
}

// ---- The card: every hole on one page, and the line where a score is entered ----
let cardDraft = null;
let cardBeforePin = null;
// Preserve staged card entries across a pin visit while the underlying hole record still matches.
const cardRecord = hole => greenRecord(round.hole(hole), true);
let savedFirstReview = null;
function returnToSavedSummary() {
  if (!savedFirstReview || savedFirstReview.leaving) return;
  savedFirstReview.leaving = true;
  const parent = savedFirstReview.path.split('/').slice(0, -1).join('/');
  if (history.state?.bagCorrection || history.state?.reviewParent === parent) history.back();
  else go(parent, {replace:true});
}
// 42.0.8 (item 5; r307-D A5): "Review green" on a saved hole's review opens the Green editor over the hole. When it closes
// (Save, or Close without saving) the golfer is back on that review sheet: "The 1st is checked" with "Next check · the 9th"
// (or the check still to do), never an empty hole screen. Not when he has left the review (Done, Back, another page).
function backToSavedReview(hole) {
  if (route !== 'play' || !savedFirstReview || savedFirstReview.leaving || savedFirstReview.hole !== hole ||
      location.hash.slice(1) !== savedFirstReview.path || sheetOpen()) return false;
  openCard(hole);
  const layer = sheetLayer();
  (layer?.querySelector('[data-act^="nextcheck:"]') || layer?.querySelector('[data-review-focus]') || layer?.querySelector('[data-act=close]'))?.focus({preventScroll:true});
  return true;
}
// The normal saved-hole editor handles corrections, including the shot's GPS marks.
// Back returns to this exact player and review instead of creating a second scorecard.
function correctBagShot(point) {
  const entry=book.byId(point.roundId);
  if(inPlay() || !entry?.finishedAt || !entry.state.holes[point.hole]?.shots?.some(s=>s.id===point.id)){
    toast('This saved shot is no longer available.');return;
  }
  history.pushState({above:navState().above+1,level:3,previousRoundId:book.current?.id,
    bagCorrection:{roundId:entry.id,hole:point.hole,shotId:point.id,owner:draftOwner(playerProfile())}},
    '', '#round/'+entry.id+'/review-'+point.hole);
  displayPage();
}
function openSavedHoleReview(hole) {
  if (!HOLE_NUMBERS.includes(hole)) return;
  const parent = shownNav.path, path = parent + '/review-' + hole;
  history.pushState({above:navState().above + 1, level:3, reviewParent:parent, previousRoundId:book.current?.id}, '', '#' + path);
  displayPage();
}
// The card's score, putts, clear and pick-up land on the hole the card names. round.configure({hole}) is ignored while a
// hole review is open (the shot editor in a saved round, or a saved hole's review page), so then the review itself is
// pointed at the card's hole for this one change and put back after it. Without a review nothing differs from 39.9.88.
function withHole(hole, work) {
  const was = n();
  if (hole === was) return work();
  round.configure({hole});
  const reviewed = n() !== hole && round.beginHoleReview(hole);
  try { return work(); } finally { if (reviewed) round.beginHoleReview(was); else round.configure({hole: was}); }
}
// Nothing is guessed: a hole's draft starts from what is saved, and a score is saved only when he taps it.
const cardDraftFor = (hole, nine = null, view = 'holes') => {
  const h = round.hole(hole);
  const putts = Number.isInteger(h.putts) ? h.putts : null;
  return {hole, nine, view, putts, initialPutts: putts, puttsEdited: false, other: false, gross: h.gross ?? cardHole(hole).par ?? 5};
};
// A measured finish far from the green plus putts can mean an approach was
// skipped. A pending swing has no known finish from which to add another one.
function missingApproach(d) {
  if (d.view !== 'fix' || d.greenDraft || !round.state.tracking || !Number.isInteger(d.putts) || d.putts < 1) return null;
  const h = round.hole(d.hole), last = h.shots.at(-1);
  if (holeDone(h) || !last || last.penalty || h.provisional?.status === 'pending' ||
      !validPos(last.end) || onGreen(d.hole, last.end)) return null;
  const yards = distanceYards(d.hole, last.end, HOLES[d.hole].green);
  return yards * .9144 >= 40 ? {id:last.id, point:last.end, distance:fmt(yards)} : null;
}
function dirtyCardEdit(d) {
  if (d?.view !== 'fix') return false;
  const h = round.hole(d.hole);
  return d.putts !== d.initialPutts || d.lengthsEdited || d.addApproach ||
    (Number.isInteger(d.stagedGross) && d.stagedGross !== h.gross) ||
    (d.other && d.grossAdjusted && d.gross !== h.gross) ||
    (d.stagedPickup && !h.pickedUp) || d.effortlessPickup || Number.isInteger(d.effortlessGross);
}
function scoreCardMarkup(draft) {
  draft.approachDistance = missingApproach(draft)?.distance;
  if (!draft.approachDistance) delete draft.addApproach;
  return cardHtml(book.current, {draft, clubTotal, editing:book.isEditing, unit, look:preview(), courseRecaps:!phonePreview && isCourse(),
    savedFirst:!!savedFirstReview, canUndoScore:draft.hole === n() && scoreUndoAvailable(draft.hole), changed:changedHoles(), playing:n()});
}
// Release 2 item 9 (D15): holes corrected from another hole are marked "Changed" on the card for this browser session.
// sessionStorage, per player and round id: nothing is stored with the round.
const CHANGED_KEY = 'roscommon.card-changed.v1';
function changedMap() { try { return JSON.parse(session?.getItem(CHANGED_KEY) || '{}') || {}; } catch { return {}; } }
function changedHoles(id = book.current?.id) { return new Set((changedMap()[id] || []).filter(h => HOLE_NUMBERS.includes(h))); }
function markChanged(hole, on = true, id = book.current?.id) {
  if (!id) return;
  const all = changedMap(), set = new Set(all[id] || []);
  if (on) set.add(hole); else set.delete(hole);
  all[id] = [...set].sort((a, b) => a - b);
  try { session?.setItem(CHANGED_KEY, JSON.stringify(all)); } catch {}
}
// "The 2nd changed · 5, bogey" with Undo, which takes back that hole only (round.undo keeps history per hole).
function showChangedStrip(hole) {
  const h = round.hole(hole), id = book.current.id, stamp = round.changes;
  const text = 'The ' + ordinal(hole) + ' changed';
  const sub = h.pickedUp ? 'picked up' : Number.isInteger(h.gross) ? scoreWords(h.gross, cardHole(hole).par) : 'no score';
  dismissToast('score-undo');
  strip.showChanged({hole, text, sub, undo:() => {
    if (book.current?.id !== id || round.changes !== stamp) { render(); return; }
    withHole(hole, () => round.undo());
    markChanged(hole, false, id);
    render();
    toast('The ' + ordinal(hole) + ' is back as it was.', 'score-undo');
  }});
  hideRunningScore();
}
// A fixed count leaves the gross untouched when only distances are edited.
// Keep the hole draft in its sheet while the optional dialog is open.
function editCardLengths(body, d) {
  if (!Number.isInteger(d.putts) || d.putts < 1) return;
  const h = round.hole(d.hole);
  if (d.puttDistancesFt === undefined) {
    d.firstPuttFt = h.firstPuttFt ?? null;
    d.puttDistancesFt = h.puttDistancesFt?.slice() ?? null;
    d.paces = h.paces ?? null;
  }
  const before = JSON.stringify(puttLengths(d));
  openPuttLengths({root:body, draft:d, unit,
    onDone() {
      if (cardDraft !== d || !body.isConnected || before === JSON.stringify(puttLengths(d))) return;
      d.puttsEdited = d.lengthsEdited = true;
      drawCard('[data-act="putt-lengths"]');
    }
  });
}
// Sticky column labels follow the actual height of the live score summary, even after rotation.
function alignCardColumns(body) {
  const head = body?.querySelector('.cs');
  if (!head || !body.querySelector('.cp-play-dock')) return;
  const height = getComputedStyle(head).position === 'sticky' ? head.offsetHeight : 0;
  body.style.setProperty('--cp-head-height', height + 'px');
  return height;
}
function drawCard(focusSelector) {
  const layer = sheetLayer();
  if (!layer || sheetOpen() !== 'card') return;
  const body = layer.querySelector('.sheet-body');
  const active = document.activeElement;
  const action = body.contains(active) ? active?.dataset.act : null;
  const enteringFix = cardDraft.view === 'fix' && !body.querySelector('.fx-head');
  body.innerHTML = scoreCardMarkup(cardDraft);
  alignCardColumns(body);
  if (enteringFix || cardDraft.confirmDiscard) body.closest('.sheet').scrollTop = 0;
  if (!focusSelector && !action) return;
  const target = body.querySelector(focusSelector || '[data-act="' + action + '"]:enabled') ||
    (action?.startsWith('putt') && body.querySelector('.cd-pick[aria-pressed="true"]')) ||
    body.querySelector('[data-act^="view:"][aria-pressed="true"], [data-act="close"]');
  target?.focus({preventScroll:true});
}
let cardSeq = 0, cardOwner = null;
// A discarded round can fall back to a saved scorecard. A finished round can
// even keep its ID while it stops being active. Never rebind an open draft.
function cardExpired(owner) {
  return book.current?.id !== owner.id || (owner.active && book.active?.id !== owner.id);
}
function dismissExpiredCard() {
  if (!cardOwner || sheetOpen() !== 'card' || !cardExpired(cardOwner)) return false;
  closeSheet('round-changed');
  return true;
}
// A hole that was already saved, changed from the Fix sheet while another hole is in play (item 9).
function fixedElsewhere(d, wasDone, changed) {
  return !!d && d.view === 'fix' && changed && wasDone && d.hole !== n() && !book.isEditing && !preview() && !savedFirstReview && isCourse();
}
// After the save the golfer is back on the hole he is playing, with the strip (J12-2); the card shows Changed when reopened.
function backToPageOrClose(d, sheet) {
  markChanged(d.hole, true);
  if (sheet?.close) sheet.close(); else closeSheet();
}
// Both saved layouts share a single editor. Casual keeps its continuous 18-hole view.
// Draft selections are local to the sheet. No round is activated by opening it.
function openSavedCard(id, trigger, initialNine = null, {direct = false, hole = null, editPutts = false} = {}) {
  const entry = book.byId(id);
  if (!entry?.finishedAt) return;
  const parent = location.hash;
  // Replay and saved-round checks can link to one hole without a picker.
  // Otherwise keep the source card and its position for the return trip.
  const returnToRound = direct && HOLE_NUMBERS.includes(hole) && !!entry.state.holes[hole];
  const view = {direct, returnToRound, editingHole:null, draftGross:null, draftPutts:null, editingPutts:false, savedHole:null, saveError:null};
  // Edit score opens on the last recorded hole in playing order. Viewing the
  // card still starts on the first nine played, including starts on the 10th.
  const sequence = playOrder(entry.state);
  const lastRecorded = direct && sequence.slice().reverse().find(n => holeStatus(entry.state.holes[n]) !== 'blank');
  let nine = initialNine || (isFrontNine(lastRecorded || sequence[0]) ? 'front' : 'back');
  let dirty = false, lastTop = 0;
  function choose(n, record) {
    view.editingHole = n;
    view.original = JSON.stringify(record);
    view.draftGross = record.gross ?? null;
    view.draftPickup = !!record.pickedUp;
    view.draftPutts = record.putts ?? null;
    view.editingPutts = editPutts;
    view.discard = view.other = false;
  }
  if (returnToRound) {
    nine = isFrontNine(hole) ? 'front' : 'back';
    choose(hole, entry.state.holes[hole]);
  }
  const html = () => {
    const roundEntry = book.byId(id) || entry;
    return direct || roundEntry.state.mode === 'distances'
      ? cardPageHtml(roundEntry, {nine, clubTotal, saved:view, restoreLayout:view.layout})
      : fullCardHtml(roundEntry, {clubTotal, saved:view});
  };
  const app = $('app');
  const wasInert = app.inert;
  const sheet = openSheet({name:'saved-card', label:direct ? 'Edit saved score' : 'Scorecard', page:true, textScale:true, html:html(),
    beforeDismiss:() => { dismiss(); return false; },
    onClose:reason => {
      app.inert = wasInert;
      if (location.hash !== parent || reason === 'replaced') return;
      if (dirty) {
        displayPage();
        // The checks list may have collapsed after saving. Show the updated
        // totals and actions, rather than reusing the longer list's offset.
        if (direct) $('pageRoot').scrollTop = 0;
      }
      const opener = trigger?.isConnected ? trigger : $('pageRoot').querySelector(direct ? '[data-edit]' : '[data-fullcard]');
      opener?.focus({preventScroll:true});
    },
    onClick:(act, button) => {
      const [action, value] = act.split(':');
      const n = Number(value);
      if (action === 'close') { dismiss(); return; }
      if (view.editingHole === null) {
        view.layout = sheet.body.querySelector('[data-card-layout][aria-pressed=true]')?.dataset.cardLayout;
        if (action === 'nine' && ['front','back'].includes(value)) {
          nine = value;
          redraw(0, '[data-act="' + act + '"]');
        } else if (action === 'hcp') {
          openHandicap({entry:book.byId(id), after:() => openSavedCard(id, trigger, nine)});
        } else if (action === 'quick-review' && HOLE_NUMBERS.includes(n)) {
          sheet.close();
          openSavedHoleReview(n);
        } else if (action === 'pick' && HOLE_NUMBERS.includes(n)) {
          const state = book.byId(id)?.state;
          if (!state?.holes[n]) return;
          lastTop = scroller().scrollTop;
          choose(n, state.holes[n]);
          redraw(0, '.quick-ed-head');
        }
        return;
      }
      const hole = view.editingHole;
      if (view.discard) {
        if (action === 'quick-discard') leaveCorrection();
        else if (action === 'quick-keep') { view.discard = false; redraw(scroller().scrollTop, '.quick-ed-head'); }
        return;
      }
      if (action === 'quick-cancel') { dismiss(); return; }
      if (action === 'quick-other') {
        view.other = !view.other;
        redraw(scroller().scrollTop, '[data-act="quick-other"]');
        return;
      }
      if (action === 'quick-pickup' || (action === 'quick-score' && Number.isInteger(n) && n >= 1 && n <= 20)) {
        view.draftPickup = action === 'quick-pickup';
        view.draftGross = view.draftPickup ? null : n;
        view.other = false;
        view.saveError = null;
        if (!view.draftPickup && view.draftPutts >= n) view.editingPutts = true;
        redraw(scroller().scrollTop, '[data-act="' + act + '"]');
        return;
      }
      if (action === 'quick-putts') {
        view.editingPutts = true;
        view.saveError = null;
        redraw(scroller().scrollTop, '.quick-putt-val');
        return;
      }
      if (view.editingPutts && (action === 'quick-putt-none' || action === 'quick-putt-zero' ||
          (action === 'quick-putt-step' && Math.abs(n) === 1))) {
        view.draftPutts = action === 'quick-putt-none' ? null : action === 'quick-putt-zero' ? 0
          : Math.max(0, Math.min(19, (view.draftPutts ?? 0) + n));
        view.saveError = null;
        redraw(scroller().scrollTop, action === 'quick-putt-step' ? '[data-act="' + act + '"]:enabled' : '.quick-putt-val');
        return;
      }
      if (action === 'quick-step' && Math.abs(n) === 1) {
        view.draftGross = Math.max(1, Math.min(99, (view.draftGross ?? roundCardHole(entry.state, hole)?.par ?? 4) + n));
        view.draftPickup = false;
        if (view.draftPutts >= view.draftGross) view.editingPutts = true;
        view.saveError = null;
        redraw(scroller().scrollTop, '[data-act="' + act + '"]:enabled');
        return;
      }
      if (action !== 'quick-save' || (!view.draftPickup && (!Number.isInteger(view.draftGross) ||
          (view.draftPutts !== null && view.draftPutts >= view.draftGross)))) return;
      const current = book.byId(id);
      if (!current?.finishedAt || JSON.stringify(current.state.holes[hole]) !== view.original) {
        view.saveError = 'This hole changed on another screen. Your draft is here. Reopen the saved round to check it.';
        redraw(scroller().scrollTop, '.quick-ed-error');
        return;
      }
      const res = book.editSavedScore(id, hole, view.draftGross, view.draftPutts, {pickedUp:view.draftPickup});
      if (res.status === 'saved' || res.status === 'unchanged') {
        dirty = true;
        view.savedHole = hole;
        refreshRoundSaveStatus();
        leaveCorrection(true);
      } else {
        view.saveError = res.status === 'conflict' ? 'Another tab is saving or has changed this round. Your draft is here. Check the latest score before retrying.'
          : res.reason === 'putts' ? 'Check the putts on Hole ' + hole + '. The gross score must be higher.'
          : 'Could not save on this phone. Your draft is still here. Free up space and try again.';
        refreshRoundSaveStatus();
        redraw(scroller().scrollTop, '.quick-ed-error');
      }
    }});
  app.inert = true;
  function scroller() { return sheet.body.querySelector('.saved-scroll'); }
  function visible(selector) {
    return [...sheet.body.querySelectorAll(selector)].find(el => el.getClientRects().length);
  }
  function redraw(top, focus) {
    sheet.set(html());
    scroller().scrollTop = top;
    (visible(focus) || visible('.quick-ed-head'))?.focus({preventScroll:true});
  }
  function leaveCorrection(saved = false) {
    if (returnToRound) { sheet.close(); return; }
    const hole = view.editingHole;
    view.editingHole = view.draftGross = view.draftPutts = view.saveError = null;
    view.editingPutts = view.discard = false;
    const pick = '[data-act="pick:' + hole + '"]';
    redraw(lastTop, saved && !direct ? '[data-notice="' + hole + '"] b' : pick);
    const row = visible('.sc-tg-score ' + pick) || visible(pick);
    if (!row) return;
    const container = scroller(), area = container.getBoundingClientRect();
    const rect = (row.closest('.sc-tg-card') || row).getBoundingClientRect();
    const note = saved && visible('[data-notice="' + hole + '"]');
    const end = note ? note.getBoundingClientRect().bottom : rect.bottom;
    const header = row.closest('.cp-table')?.querySelector('.cp-colhead');
    const top = Math.max(area.top, header?.getBoundingClientRect().bottom || 0);
    if (rect.top < top || end > area.bottom) {
      const zoom = area.height / container.offsetHeight || 1;
      container.scrollTop += Math.min(rect.top - top - 6, Math.max(0, end - area.bottom + 8)) / zoom;
    }
  }
  function dismiss() {
    if (view.editingHole === null) { sheet.close(); return; }
    const initial = JSON.parse(view.original);
    if (view.draftGross === (initial.gross ?? null) && view.draftPickup === !!initial.pickedUp &&
        view.draftPutts === (initial.putts ?? null)) { leaveCorrection(); return; }
    view.discard = !view.discard;
    redraw(scroller().scrollTop, view.discard ? '[data-act="quick-keep"]' : '.quick-ed-head');
  }
  sheet.layer.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dismiss(); }
  });
  sheet.body.querySelector(view.editingHole ? '.quick-ed-head' : '[data-act="close"]').focus({preventScroll:true});
}

function openCard(hole = n(), opener = null, greenDraft = null, {afterScore = null, fromRecap = false, view = null, gross = null} = {}) {
  planOpen = null;
  const returnFocus = opener || (document.activeElement?.matches('button, a[href]') ? document.activeElement : null);
  // Opening the card over an open card replaces it: the old one's close must not wipe the new one's draft.
  // Release 2 item 9: Card opens the card as a page; "Enter score", the strip's Change and a row open "Fix the Nth".
  // Saved rounds, previews, a green draft and the recap keep release 1's card.
  const cardView = fromRecap ? 'recap' : greenDraft || book.isEditing || preview() || savedFirstReview || phonePreview || !isCourse() ? 'holes' : view || 'holes';
  const roundId = book.current?.id;
  if (!roundId) { displayPage(); return; }
  const owner = {id:roundId, active:book.active?.id === roundId};
  const seq = ++cardSeq, draft = cardDraftFor(hole, cardView === 'page' ? (isFrontNine(hole) ? 'front' : 'back') : null, cardView);
  if (!greenDraft && cardBeforePin?.roundId === roundId && cardBeforePin.draft.hole === hole && cardBeforePin.record === cardRecord(hole)) {
    Object.assign(draft, cardBeforePin.draft);
  }
  cardBeforePin = null;
  if (Number.isInteger(gross) && !holeDone(round.hole(hole))) draft.effortlessGross = gross;
  let closingAfterScore = false;
  // Only edits launched by “Fix a hole” return to this live card. Ordinary
  // scoring keeps its existing save-and-advance path.
  let fixOrigin = null;
  // A Changed badge or Undo row can move the playing hole under the dock.
  // Follow it across a redraw only if the golfer had it in view.
  function rememberCardScroll(body) {
    const sheet = body.closest('.sheet'), top = sheet.scrollTop;
    const selector = '[data-card-panel="list"]:not([hidden]) [data-act="pick:' + n() + '"]';
    const rowBounds = () => body.querySelector(selector)?.getBoundingClientRect();
    const labelsBottom = () => body.querySelector('.cp-colhead').getBoundingClientRect().bottom;
    const dockTop = () => body.querySelector('.cp-play-dock').getBoundingClientRect().top;
    const before = rowBounds();
    const visible = before && before.top >= labelsBottom() - 1 && before.bottom <= dockTop() + 1;
    return () => {
      sheet.scrollTop = top;
      const after = visible && rowBounds();
      if (!after) return;
      const above = after.top - labelsBottom(), below = after.bottom - dockTop();
      const scale = sheet.getBoundingClientRect().height / sheet.offsetHeight || 1;
      if (below > 1) sheet.scrollTop += below / scale + 9;
      else if (above < -1) sheet.scrollTop += above / scale - 2;
    };
  }
  function returnToCard(correction) {
    const {page, layout, restoreScroll} = fixOrigin;
    fixOrigin = null;
    cardDraft = page;
    if (correction) cardDraft.correction = correction;
    cardDraft.restoreLayout = layout;
    drawCard(correction ? '[data-act="undo-fix"]' : '[data-act="grid"]');
    delete cardDraft.restoreLayout;
    restoreScroll();
  }
  function finishCorrection(number, changed) {
    if (!changed) { returnToCard(); return; }
    const wasChanged = changedHoles().has(number);
    markChanged(number, true);
    targets.delete(roundId + ':' + number);
    render();
    returnToCard({hole:number, changes:round.changes, wasChanged,
      message:book.hasUnsavedChanges ? 'Hole ' + number + ' not saved to device' :
        'Hole ' + number + (holeDone(round.hole(number)) ? ' updated' : ' cleared')});
  }
  function beforeDismiss(fromButton = false) {
    if (closingAfterScore || cardSeq !== seq || cardExpired(owner)) return true;
    if (!dirtyCardEdit(cardDraft)) {
      if (fixOrigin && (!fromButton || cardDraft.view === 'fix')) { returnToCard(); return false; }
      return true;
    }
    cardDraft.confirmDiscard = !cardDraft.confirmDiscard;
    drawCard(cardDraft.confirmDiscard ? '[data-act="keep-editing"]' : '.sheet-title');
    return false;
  }
  if (greenDraft && greenDraft.hole === hole && n() === hole && !preview()) {
    draft.greenDraft = greenDraft;
    draft.putts = greenDraft.putts;
    if (greenDraft.grossChanged && Number.isInteger(greenDraft.gross)) {
      draft.gross = greenDraft.gross;
      const par = cardHole(hole).par;
      draft.other = draft.gross < par - 1 || draft.gross > par + 4;
    }
  }
  openSheet({name: 'card', label: fromRecap ? 'Edit Hole ' + hole + ' score' : savedFirstReview ? 'Review Hole ' + hole : cardView === 'fix' ? (holeDone(round.hole(hole)) ? 'Fix the ' : 'Score for the ') + ordinal(hole) : 'Card',
    scrim: fromRecap || !!savedFirstReview || cardView === 'fix', page: cardView === 'page',
    // Release 3 (D1): the card page and the Fix sheet follow the phone's text size (reading sheets; no taps become positions).
    textScale: cardView === 'page' || cardView === 'fix',
    html: scoreCardMarkup(draft), beforeDismiss,
    onClose: reason => {
      const closing = cardSeq === seq ? cardDraft : null;
      if (cardOwner === owner) cardOwner = null;
      if (cardSeq === seq) cardDraft = null;
      if (reason === 'round-changed' || (reason === 'dismiss' && cardExpired(owner))) {
        cardBeforePin = null;
        go('home', {replace:true});
        toast('Round changed in another tab. Scorecard closed.');
        return;
      }
      if (fromRecap && reason === 'dismiss') { afterScore(); return; }
      if (reason === 'dismiss' && closing?.greenDraft) {
        const chosenGross = closing.other && closing.grossAdjusted && !round.state.tracking ? closing.gross :
          closing.greenDraft.grossExplicit ? closing.greenDraft.gross : undefined;
        openFirstGreen(opener, {...closing.greenDraft, putts:closing.putts, gross:chosenGross, grossExplicit:chosenGross !== undefined});
        return;
      }
      if (reason !== 'replaced') (returnFocus?.isConnected ? returnFocus : $('cardBtn'))?.focus({preventScroll:true});
      if (reason === 'dismiss' && savedFirstReview && location.hash.slice(1) === savedFirstReview.path) returnToSavedSummary();
    }, onClick: (act, _b, s) => {
    const [k, a] = act.split(':'), d = cardDraft;
    if (closingAfterScore || !d || cardSeq !== seq || dismissExpiredCard()) return;
    function kPickup() {
      const latest = round.hole(d.hole);
      const latestPutts = Number.isInteger(latest?.putts) ? latest.putts : null;
      const puttsChangedElsewhere = latestPutts !== d.initialPutts;
      let puttsToSave = d.putts;
      if (puttsChangedElsewhere) {
        if (d.puttsEdited && latestPutts !== d.putts) {
          cardDraft = cardDraftFor(d.hole, d.nine, d.view);
          drawCard();
          toast('Hole ' + d.hole + ' changed in another tab. Check putts before saving.');
          return;
        }
        puttsToSave = latestPutts;
        d.putts = latestPutts;
        d.initialPutts = latestPutts;
      }
      const before = round.changes, wasDone = holeDone(latest);
      if (d.greenDraft) {
        if (!commitFirstGreenDraft(d.greenDraft, {pickedUp:true, putts:puttsToSave})) return;
      } else withHole(d.hole, () => round.pickUp({putts:puttsToSave}));
      saved(d.hole, 'The ' + ordinal(d.hole) + ': picked up', round.changes !== before, wasDone);
      return;
    }

    if (preview() && ['green', 'putts', 'puttstep', 'saveputts', 'other', 'step', 'score', 'save-score', 'saveother', 'pickup', 'save-pickup', 'undo-score', 'clear'].includes(k)) return;
    if (k === 'keep-editing') { d.confirmDiscard = false; drawCard('.sheet-title'); return; }
    if (k === 'discard-edit' && d.confirmDiscard) {
      if (fixOrigin) returnToCard();
      else if (d.from === 'page') { cardDraft = cardDraftFor(n(), isFrontNine(d.hole) ? 'front' : 'back', 'page'); drawCard('[data-act="pick:' + d.hole + '"]'); }
      else s.close();
      return;
    }
    if (k === 'cancel-fix' && fixOrigin) { returnToCard(); return; }
    if (k === 'undo-fix' && d.correction) {
      const restoreScroll = rememberCardScroll(s.body);
      const {hole:target, changes, wasChanged} = d.correction;
      delete d.correction;
      const undone = changes === round.changes && withHole(target, () => round.undo());
      if (undone) { markChanged(target, wasChanged); render(); }
      drawCard('[data-act="grid"]');
      if (undone) {
        // Keep the confirmation in the dock, clear of the score and Save or exit.
        // A new edit replaces the dock, so it also clears the old confirmation.
        const status = document.createElement('div');
        status.className = 'cp-fix-result';
        status.setAttribute('role', 'status');
        s.body.querySelector('.cp-play-dock').prepend(status);
        status.textContent = 'Hole ' + target + ' restored';
        setTimeout(() => status.remove(), 2500);
      } else {
        toast('The round has changed. Check Hole ' + target + '.');
      }
      restoreScroll();
      return;
    }
    if (k === 'close' && !beforeDismiss(true)) return;
    if (k === 'close' && d.from === 'page') { cardDraft = cardDraftFor(n(), isFrontNine(d.hole) ? 'front' : 'back', 'page'); drawCard('[data-act="close"]'); return; }
    if (k === 'close') { if (fromRecap || d.greenDraft) s.close('dismiss'); else if (savedFirstReview) returnToSavedSummary(); else s.close(); return; }
    // 42.0.7 (item 15; D's request A3): "Next check · the 14th" opens that hole's review directly, as Fix on the Round page would.
    if (k === 'nextcheck' && savedFirstReview && HOLE_NUMBERS.includes(Number(a))) {
      const parent = savedFirstReview.path.split('/').slice(0, -1).join('/');
      history.replaceState({...(history.state || {})}, '', '#' + parent + '/review-' + Number(a));
      displayPage();
      return;
    }
    if (act === 'recap:front' || act === 'recap:back' || act === 'recap:full') {
      openScoreRecap(act === 'recap:back' ? BACK_NINE : act === 'recap:full' ? HOLE_NUMBERS : FRONT_NINE);
      return;
    }
    if (k === 'next-hole') {
      const target = Number(a);
      if (HOLE_NUMBERS.includes(target)) {
        if (d.hole === n()) {
          s.close();
          selectHole(target);
        } else {
          cardDraft = cardDraftFor(target, target >= 10 ? 'back' : 'front');
          drawCard();
        }
      }
      return;
    }
    // Card and Round are one: settings and Finish are reached from here.
    if (k === 'settings') { openSettings(); return; }
    if ((k === 'round-actions' || k === 'finish') && d.view === 'page') {
      const nine = d.nine, top = s.body.closest('.sheet').scrollTop;
      const returnToCard = () => {
        if (book.current?.id !== roundId || route !== 'play' || book.isEditing) return;
        openCard(n(), opener, null, {view:'page'});
        cardDraft.nine = nine;
        // Dismissing a menu should not lose Undo for the last score correction.
        if (d.correction && d.correction.changes === round.changes) cardDraft.correction = d.correction;
        drawCard('[data-act="' + k + '"]');
        sheetLayer().querySelector('.sheet').scrollTop = top;
      };
      if (k === 'finish') openFinish(returnToCard);
      else openRoundActions(returnToCard);
      return;
    }
    if (k === 'finish') {
      const record = cardRecord(d.hole);
      openFinish(() => {
        if (book.current?.id !== roundId || book.isEditing) return;
        openCard(d.hole, opener);
        if (cardRecord(d.hole) === record) Object.assign(cardDraft, d);
        drawCard('[data-act="finish"]');
      });
      return;
    }
    if (k === 'green' && n() === d.hole && !d.greenDraft) {
      const selected = {};
      if (d.firstPuttMark) selected.ball = d.firstPuttMark.point;
      if (d.putts !== round.hole(d.hole).putts) selected.putts = d.putts;
      if (d.other && d.grossAdjusted && !round.state.tracking) selected.gross = d.gross;
      openFirstGreen($('cardBtn'), selected);
      return;
    }
    if (k === 'mark-first-putt' && d.hole === n() && !d.greenDraft && d.putts !== 0) {
      if (d.firstPuttMark) delete d.firstPuttMark;
      else {
        const point = greenBallLocation();
        if (!point) { toast('A fresh GPS fix on this green is needed to mark the first putt.'); return; }
        d.firstPuttMark = {point:{...point}, roundId:book.current.id, original:JSON.stringify(round.hole())};
      }
      drawCard();
      sheetLayer()?.querySelector('[data-act="mark-first-putt"]')?.focus({preventScroll:true});
      return;
    }
    if (k === 'grid' && d.view === 'page' && s.body.querySelector('.cp-play-dock')) {
      const sheet = s.body.closest('.sheet');
      const layout = s.body.querySelector('[data-card-layout][aria-pressed="true"]').dataset.cardLayout;
      fixOrigin = {page:{...d}, layout, restoreScroll:rememberCardScroll(s.body)};
      d.showGrid = true;
      drawCard('.cp-pick-note');
      sheet.scrollTop = 0;
      return;
    }
    if (k === 'grid') { d.showGrid = true; drawCard('.cd-grid [aria-pressed="true"]'); sheetLayer()?.querySelector('.cd-nine')?.scrollIntoView({block: 'nearest'}); return; }
    if (k === 'view') { d.view = a; drawCard('[data-act="' + act + '"]'); return; }
    if (k === 'hcp') {
      const returnToCard = () => {
        openCard(d.hole, opener, d.greenDraft);
        Object.assign(cardDraft, d);
        drawCard();
      };
      openHandicap({entry:book.current, after:returnToCard});
      return;
    }
    if (k === 'pick') {
      const fromPage = d.view === 'page' || d.from === 'page';
      cardDraft = cardDraftFor(Number(a), d.nine, fromPage ? 'fix' : d.view);
      if (fromPage) cardDraft.from = 'page';
      drawCard(fromPage ? '.sheet-title' : '.cd-hole-head [tabindex="-1"]'); sheetLayer()?.querySelector('.cd-hole-head')?.scrollIntoView({block: 'nearest'}); return;
    }
    if (k === 'nine') { d.nine = a; drawCard('[data-act^="nine:"]'); return; }
    if (k === 'toggle-putts') { d.showPutts = !d.showPutts; drawCard('[data-act="toggle-putts"]'); return; }
    if (k === 'add-approach' || k === 'remove-approach' || k === 'check-total') {
      if (!missingApproach(d)) { drawCard(); return; }
      d.addApproach = k === 'add-approach' ? cardRecord(d.hole) : null;
      d.checkTotal = k === 'check-total';
      drawCard(d.checkTotal ? '.fx-scores button:enabled' : d.addApproach ? '.fx-save' : '[data-act="add-approach"]');
      if (d.checkTotal) s.body.querySelector('.fx-scores')?.scrollIntoView({block:'nearest'});
      return;
    }
    if (k === 'putt-lengths') { editCardLengths(s.body, d); return; }
    else if (k === 'saveputts') {
      const h = round.hole(d.hole);
      if (!holeDone(h)) return;
      const latestPutts = Number.isInteger(h.putts) ? h.putts : null;
      if (d.puttsEdited && latestPutts !== d.initialPutts && latestPutts !== d.putts) {
        cardDraft = cardDraftFor(d.hole, d.nine, d.view);
        drawCard();
        toast('Hole ' + d.hole + ' putts changed in another tab. Review and save again.');
        return;
      }
      const score = {putts:d.putts};
      if (d.greenDraft?.grossExplicit) score.gross = d.greenDraft.gross;
      const wasDone = holeDone(h), stamp = round.changes;
      const ok = d.greenDraft ? commitFirstGreenDraft(d.greenDraft, score) : withHole(d.hole, () => d.lengthsEdited ? round.saveGreen({putts:d.putts, ...puttLengths(d)}) : round.setPutts(d.putts));
      if (!ok) return;
      if (fixOrigin) { finishCorrection(d.hole, round.changes !== stamp); return; }
      if (fromRecap) { s.close(); afterScore(); }
      else if (fixedElsewhere(d, wasDone, round.changes !== stamp)) { backToPageOrClose(d, s); render(); showChangedStrip(d.hole); return; }
      else if (savedFirstReview || n() !== d.hole) { cardDraft = Object.assign(cardDraftFor(d.hole, d.nine, d.view), d.from ? {from:d.from} : {}); drawCard(savedFirstReview ? '[data-act^="nextcheck:"]' : undefined); render(); }
      else s.close();
      const note = d.greenDraft ? 'Green changes saved' : d.putts === null ? 'Putt count cleared' : plural(d.putts, 'putt') + ' saved';
      toast(book.hasUnsavedChanges ? 'Score entered but not saved to this device.' : note + '. ' + savedText(d.hole));
      return;
    }
    else if (k === 'add-putts') {
      d.showPutts = true;
      drawCard('[data-act="putts:0"]');
      return;
    }
    else if (k === 'putts') { if (Number.isInteger(d.stagedGross) && Number(a) >= d.stagedGross) d.stagedGross = null; d.putts = (d.putts === Number(a) || (a === '4' && d.putts >= 4)) ? null : Number(a); d.puttsEdited = true; }
    else if (k === 'puttstep' && d.putts >= 4) { d.putts = Math.min(98, Math.max(3, d.putts + Number(a))); d.puttsEdited = true; if (Number.isInteger(d.stagedGross) && d.putts >= d.stagedGross) d.stagedGross = null; }
    else if (k === 'other') {
      d.stagedGross = null; d.stagedPickup = false;
      d.addApproach = null;
      d.other = !d.other; d.grossAdjusted = false;
      d.gross = d.greenDraft?.grossChanged ? d.greenDraft.gross : round.hole(d.hole).gross;
      drawCard();
      if (d.other) {
        const input = s.body.querySelector('#card-gross-score');
        input.focus();
        input.select();
      }
      return;
    }
    else if (k === 'step') { d.gross = Math.min(99, Math.max(1, (d.gross ?? cardHole(d.hole).par) + Number(a))); d.grossAdjusted = true; }
    else if (k === 'effortless-score') {
      if (round.state.tracking || d.hole !== n() || holeDone(round.hole())) return;
      const gross = Number(a);
      if (!Number.isInteger(gross) || gross < 1 || gross > 99) return;
      d.effortlessGross = gross; d.effortlessPickup = false; d.other = false;
      drawCard('[data-act="effortless-save"]'); return;
    }
    else if (k === 'effortless-save') {
      if (round.state.tracking || d.hole !== n() || holeDone(round.hole())) return;
      if (d.effortlessPickup) kPickup();
      else save(d.effortlessGross);
      return;
    }
    else if (k === 'effortless-pickup') {
      if (round.state.tracking || d.hole !== n() || holeDone(round.hole())) return;
      d.effortlessPickup = !d.effortlessPickup; d.effortlessGross = null; d.other = false;
      drawCard('[data-act="effortless-save"]'); return;
    }
    else if (k === 'saveother' && !round.state.tracking && d.view === 'fix' && d.hole === n() && !holeDone(round.hole()) && !book.isEditing) {
      if (!Number.isInteger(d.gross) || d.gross < 1 || d.gross > 99 || d.gross <= (d.putts ?? 0)) return;
      d.effortlessGross = d.gross; d.effortlessPickup = false; d.other = false;
      drawCard('[data-act="effortless-save"]'); return;
    }
    // 45.12.53: tapping a score or Picked up only chooses it. The gold Save is the one thing that writes to the card.
    else if (k === 'score') {
      const gross = Number(a);
      if (!Number.isInteger(gross) || gross < 1 || gross > 99) return;
      d.stagedGross = gross; d.stagedPickup = false; d.other = false; d.addApproach = null;
      drawCard('[data-act^="save-score"]'); return;
    }
    else if (k === 'pickup') {
      d.stagedPickup = !d.stagedPickup; d.stagedGross = null; d.other = false;
      d.addApproach = null;
      drawCard(d.stagedPickup ? '[data-act="save-pickup"]' : '[data-act="pickup"]'); return;
    }
    else if (k === 'save-score' || k === 'saveother') { save(k === 'save-score' ? Number(a) : d.gross); return; }
    else if (k === 'save-pickup') { kPickup(); return; }
    else if (k === 'undo-score') {
      if (d.hole !== n() || !scoreUndoAvailable(d.hole)) { drawCard(); return; }
      lastScoreSave = null;
      s.close();
      undoHole();
      toast('Score taken back on the ' + ordinal(d.hole));
      return;
    }
    else if (k === 'clear') {
      if (!d.confirmClear) { d.confirmClear = true; drawCard('[data-act=clear]'); return; }
      const stamp = round.changes;
      withHole(d.hole, () => round.clearScore());
      if (fixOrigin) { finishCorrection(d.hole, round.changes !== stamp); return; }
      if (fromRecap) { s.close(); afterScore(); return; }
      cardDraft = Object.assign(cardDraftFor(d.hole, d.nine, d.view), d.from ? {from:d.from} : {});
      drawCard(); render(); toast('Score cleared on the ' + ordinal(d.hole)); return;
    }
    else if (k === 'cancel-clear') { d.confirmClear = false; drawCard(); return; }
    else if (k === 'review-map' && HOLE_NUMBERS.includes(Number(a)) && !preview() && round.state.tracking) { s.close(); openFirstShotReview(false, 'cardBtn', Number(a), true); return; }
    else if ((k === 'firstshot' || k === 'shots') && HOLE_NUMBERS.includes(Number(a)) && !preview() && round.state.tracking) { s.close(); openFirstShotReview(k === 'firstshot', 'cardBtn', Number(a)); return; }
    drawCard();
  }});
  cardDraft = draft;
  cardOwner = owner;
  const body = sheetLayer().querySelector('.sheet-body');
  // Reveal the playing hole above the sticky actions once on
  // opening. Redraws, nine switches and restored scroll positions stay put.
  const dock = cardView === 'page' && body.querySelector('.cp-play-dock');
  if (dock) {
    const sheet = body.closest('.sheet'), head = body.querySelector('.cs');
    const row = body.querySelector('[data-card-panel="list"]:not([hidden]) [data-act="pick:' + hole + '"]');
    const scale = sheet.getBoundingClientRect().height / sheet.offsetHeight;
    const headerHeight = alignCardColumns(body);
    if (row && getComputedStyle(dock).position !== 'sticky') {
      row.scrollIntoView({block:'nearest', behavior:'instant'});
    } else if (row && row.getBoundingClientRect().bottom > dock.getBoundingClientRect().top) {
      // Share spare space across whole rows so the final score clears the
      // dock while the legend stays below it. Account for text zoom.
      const available = sheet.clientHeight - headerHeight - dock.offsetHeight -
        body.querySelector('.cp-colhead').offsetHeight - 10;
      const count = Math.floor(available / row.offsetHeight);
      if (count > 0) body.style.setProperty('--cp-row-height', available / count + 'px');
      sheet.scrollTop = (row.getBoundingClientRect().bottom - dock.getBoundingClientRect().top) / scale + 9;
      // Avoid showing just a sliver of the nine selector below the pinned totals.
      const edge = head.getBoundingClientRect().bottom;
      const controls = body.querySelector('.cp-controls-row').getBoundingClientRect();
      if (headerHeight && controls.top < edge && controls.bottom > edge) sheet.scrollTop += (controls.bottom - edge) / scale;
    }
  }
  body.oninput = ({target:input}) => {
    if (input.id !== 'card-gross-score' || !cardDraft?.other) return;
    const gross = input.valueAsNumber;
    cardDraft.gross = Number.isInteger(gross) && gross >= 1 && gross <= 99 ? gross : null;
    cardDraft.grossAdjusted = input.validity.valid;
    input.setAttribute('aria-invalid', String(input.value !== '' && !input.validity.valid));
    body.querySelector('[data-act="saveother"]').disabled = !input.validity.valid;
    body.querySelector('[data-act="step:-1"]').disabled = gross === 1;
    body.querySelector('[data-act="step:1"]').disabled = gross === 99;
  };
  body.onkeydown = event => {
    if (event.key === 'Enter' && event.target.id === 'card-gross-score') {
      event.preventDefault();
      body.querySelector('[data-act="saveother"]').click();
    }
  };
  syncSheet(); render();
  const puttChoice = opener && (opener !== $('cardBtn') || greenDraft) && (body?.querySelector('.cd-pick[aria-pressed="true"]') || body?.querySelector('.cd-pick'));
  const scoreAction = opener === $('hudNums') && holeDone(round.hole(hole)) && body?.querySelector('[data-act="undo-score"], [data-act="clear"]');
  (scoreAction || puttChoice || body?.querySelector('[data-act^="view:"][aria-pressed="true"], [data-act="close"]'))?.focus({preventScroll:true});
  function save(gross) {
    const d = cardDraft;
    if (!Number.isInteger(gross) || gross < 1 || gross > 99) return;
    // Protect newer putt edits saved from another tab while this card stayed open.
    const latest = round.hole(d.hole);
    const latestPutts = Number.isInteger(latest?.putts) ? latest.putts : null;
    const puttsChangedElsewhere = latestPutts !== d.initialPutts;
    let putts = d.putts;
    if (puttsChangedElsewhere) {
      if (d.puttsEdited && latestPutts !== d.putts) {
        cardDraft = cardDraftFor(d.hole, d.nine, d.view);
        drawCard();
        toast('Hole ' + d.hole + ' changed in another tab. Check putts before saving.');
        return;
      }
      putts = latestPutts;
      d.putts = latestPutts;
      d.initialPutts = latestPutts;
    }
    if (putts !== null && putts > gross - 1) {
      if (puttsChangedElsewhere) {
        drawCard();
        toast('Hole ' + d.hole + ' now has ' + plural(putts, 'putt') + ' from another tab. Choose a score of ' + (putts + 1) + ' or more.');
        return;
      }
      toast('Putts can be at most the score less one');
      return;
    }
    const firstPutt = putts === 0 ? null : d.firstPuttMark;
    if (firstPutt && !greenDraftCurrent(d.hole, firstPutt.roundId, firstPutt.original)) {
      delete d.firstPuttMark;
      drawCard();
      toast('This hole changed. Check the first putt before saving.');
      return;
    }
    const gap = missingApproach(d);
    if (d.addApproach && (!gap || d.addApproach !== cardRecord(d.hole) ||
        gross !== trackedGreenStrokes(latest) + putts + 1)) {
      d.addApproach = null;
      drawCard();
      toast('This hole changed. Check the total again.');
      return;
    }
    if (gap && !d.addApproach && !Number.isInteger(d.stagedGross) && !d.other) { drawCard(); return; }
    const before = round.changes, wasDone = holeDone(latest);
    const ok = d.greenDraft ? commitFirstGreenDraft(d.greenDraft, {gross, putts}) : withHole(d.hole, () => round.batch(() => {
      // Only Save commits the selected recovery. Keep the known start and
      // leave club and finish unknown. The batch shares one Undo with the score.
      if (d.addApproach && !round.mark({pos:gap.point, afterId:gap.id, approx:true, allowDuplicate:true, fix:{src:'placed'}})) {
        toast('Could not add that shot. Check your total.');
        return false;
      }
      const written = firstPutt ? round.saveGreen({ball:firstPutt.point, gross, putts, linkBallToLastShot: putts != null, ...(d.lengthsEdited && !puttsChangedElsewhere ? puttLengths(d) : {})}) :
        round.saveScore({gross, putts, ...(d.lengthsEdited && !puttsChangedElsewhere ? puttLengths(d) : {})});
      if (!written && d.addApproach) { round.undo(); toast('Check the score and putts before saving.'); }
      return written;
    }));
    if (!ok && (d.greenDraft || round.hole(d.hole).gross !== gross)) return;
    saved(d.hole, savedText(d.hole), round.changes !== before, wasDone);
  }
  function saved(number, text, changed, wasDone = false) {
    if (fixOrigin) { finishCorrection(number, changed); return; }
    // Release 2 item 9: a saved hole corrected from another hole is marked Changed, and the strip says so with Undo.
    if (cardDraft && fixedElsewhere(cardDraft, wasDone, changed)) {
      targets.delete(book.current.id + ':' + number);
      backToPageOrClose(cardDraft, sheetLayer() ? {close: r => closeSheet(r)} : null);
      render();
      showChangedStrip(number);
      return;
    }
    if (afterScore && number === hole) {
      closeSheet();
      if (number === n()) holeSaved(number, changed);
      else targets.delete(book.current.id + ':' + number);
      afterScore();
      return;
    }
    if (n() !== number) targets.delete(book.current.id + ':' + number);
    render();
    const here = number === n();
    if (book.isEditing || !here) { cardDraft = Object.assign(cardDraftFor(number, cardDraft?.nine, cardDraft?.view), cardDraft?.from ? {from:cardDraft.from} : {}); drawCard(); sheetLayer()?.querySelector('.cd-score-btn[aria-pressed=true]')?.classList.add('is-just-saved'); toast(text); return; }
    closingAfterScore = true;
    closeSheet();
    holeSaved(number, changed);
  }
}

function openRoundActions(back = null) {
  if (!inPlay() || book.isEditing || preview()) return;
  const entry = book.active, p = roundProgress(entry.state), hole = entry.state.hole;
  const trial = !!clubhouseTrial;
  const pause = trial ? 'Exit demo' : 'Save for later';
  const hint = trial ? 'Keep this demo in this tab.' : 'Resume on Hole ' + hole + ' on this phone.';
  const summary = 'Hole ' + hole + ' · ' + (p.scored + p.pickedUp) + ' of 18 played';
  const complete = p.scored + p.pickedUp === 18 && !trial;
  const pauseButton = '<button type="button" class="btn '+(complete?'btn-line':'btn-main')+'" data-act="pause"><b>'+pause+'</b><small>'+hint+'</small></button>';
  const finishButton = p.hasProgress ? '<button type="button" class="btn '+(complete?'btn-main':'btn-line')+'" data-act="finish"><b>Finish round</b><small>Review your scores before saving.</small></button>' : '';
  const html = '<div class="sheet-head"><div><h2 class="sheet-title">Save or exit</h2><p class="muted small">' + summary + '</p></div>' +
    '<button type="button" class="sheet-x" data-act="close" aria-label="'+(back?'Back to scorecard':'Back to Home')+'">'+icon('close')+'</button></div>' +
    '<div class="exit-choices">' + (complete ? finishButton + pauseButton : pauseButton + finishButton) +
    '<button type="button" class="btn btn-danger" data-act="discard">Discard &amp; exit</button></div>' +
    (!trial && canKeepThrownAway() ? '<p class="fn9-note">You can restore a discarded round from Home until you start another round.</p>' : '');
  openSheet({name:'round-actions', label:'Save or exit', scrim:true, textScale:true, html,
    onClose(reason) {
      if (reason !== 'dismiss') return;
      if(back) back();
      else document.querySelector('[data-home="finish"]')?.focus({preventScroll:true});
    },
    onClick(act, button, view) {
      if (act === 'close') { view.close('dismiss'); return; }
      if (book.active?.id !== entry.id || book.current?.id !== entry.id) { view.close(); displayPage(); return; }
      if (act === 'pause') {
        if (trial) returnToWelcome();
        else if (!saveAndExitRound()) {
          view.body.querySelector('.exit-choices').innerHTML = '<p role="alert">Couldn’t save on this device. Your round is still open.</p><button class="btn btn-main" data-act="pause">Retry save</button><button class="btn btn-line" data-act="backup">Download backup</button>';
        }
      } else if (act === 'backup') downloadRecoveryBackup79();
      else if (act === 'finish') openFinish(back);
      else if (act === 'discard') deleteRound({onCancel:()=>openRoundActions(back)});
    }});
  syncSheet();
}
function saveAndExitRound() {
  if (!inPlay()) { displayPage(); return; }
  if (!book.retrySave()) {
    refreshRoundSaveStatus();
    toast('Unable to save on this device. Download a backup before leaving.');
    return;
  }
  returnToWelcome();
  return true;
}

function returnToWelcome() {
  gps.stop();
  hideBar();
  // The confirmation's history step is becoming Welcome. Its scheduled Back must not cancel navigation.
  if (history.state?.guard) history.replaceState({above:0, level:0}, '');
  location.replace('../#welcome');
}

// ---- Finish: only the holes that need a look are listed. Fixing is an offer, not a gate. ----
function openFrontNineRecap(focusHole = null) {
  openScoreRecap(FRONT_NINE, focusHole);
}
function openScoreRecap(holes = FRONT_NINE, focusHole = null) {
  if (phonePreview || !isCourse() || preview() || book.isEditing) return;
  const roundId = book.current.id;
  const sheet = openSheet({name:'score-recap', label:recapTitle(holes), scrim:true,
    html:recapHtml(book.current, holes),
    onClick(action, button, view) {
      if (book.current.id !== roundId || action === 'close') { view.close('dismiss'); return; }
      const hole = Number(button.dataset.hole);
      if (action === 'edit' && holes.includes(hole)) {
        openCard(hole, null, null, {fromRecap:true, afterScore:() => openScoreRecap(holes, hole)});
      }
    },
    onClose(reason) {
      if (reason === 'dismiss') $('cardBtn').focus({preventScroll:true});
    }});
  syncSheet();
  const focus = focusHole ? sheet.body.querySelector('[data-hole="' + focusHole + '"]') : sheet.body.querySelector('h2');
  focus?.focus({preventScroll:true});
}
// A finish check belongs to this active round and hole only. Briefly review
// the hole for the write so correcting the 10th never moves play off the 18th.
function openFinishFix(entry, hole, returnToFinish) {
  const active = () => book.active?.id === entry.id && book.current?.id === entry.id;
  if (!HOLE_NUMBERS.includes(hole) || !active() || entry.finishedAt || !entry.state.holes[hole]) return;
  const recorded = entry.state.holes[hole], original = JSON.stringify(recorded), playing = entry.state.hole;
  const fromHome = route === 'home';
  const issue = viewsR3.roundChecks(entry, {clubTotal, finishing:true}).find(c => c.hole === hole);
  const draft = {issue, gross:recorded.gross ?? null, putts:recorded.putts ?? null,
    editScore:recorded.gross == null || !entry.state.tracking};
  const draw = () => viewsR3.finishFixHtml(entry, hole, draft, unit);
  function finish() {
    if (active()) returnToFinish();
    else go('home', {replace:true});
  }
  function current() {
    return active() && book.current.state.hole === playing && JSON.stringify(book.current.state.holes[hole]) === original;
  }
  function reviewShots(add) {
    if (fromHome) go('play');
    if (route !== 'play' || !current()) { finish(); return; }
    const path = location.hash;
    openFirstShotReview(add, 'cardBtn', hole, true);
    if (!shotReview) { finish(); return; }
    shotReview.returnToFinish = () => {
      if (location.hash !== path || !active()) return;
      if (fromHome) go('home', {replace:true});
      finish();
    };
  }
  const app = $('app'), inert = app.inert;
  openSheet({name:'finish-fix', label:'Check Hole ' + hole, page:true, textScale:true, html:draw(),
    onClose(reason) {
      app.inert = inert;
      if (reason === 'dismiss') finish();
    },
    onClick(act, _button, view) {
      if (act === 'close' || act === 'back') { view.close('dismiss'); return; }
      if (act === 'save' || act === 'add-missed' || act === 'review-shots') {
        // Closing releases the sheet's sync hold. Re-read before committing a
        // stale draft or launching a shot review after a change in another tab.
        view.close();
        if (!current()) { finish(); toast('Round changed. Check the latest scorecard.'); return; }
        if (act !== 'save') { reviewShots(act === 'add-missed'); return; }
        const {gross, putts} = draft;
        if (Number.isInteger(gross) && gross > (putts ?? 0) && round.beginHoleReview(hole)) {
          try {
            const changed = round.saveScore({gross, putts:putts === recorded.putts ? undefined : putts});
            if (changed && holeDone(recorded) && hole !== playing) markChanged(hole);
          } finally { round.endHoleReview(); }
        }
        refreshRoundSaveStatus();
        finish();
        return;
      }
      const [action, value] = act.split(':'), count = Number(value);
      if (action === 'edit-score' || action === 'edit-putts') draft.editScore = action === 'edit-score';
      else if (action === 'score') draft.gross = count;
      else if (action === 'putts') draft.putts = count;
      else if (action === 'step') {
        if (draft.editScore) draft.gross = Math.max(1, Math.min(99, (draft.gross ?? cardHole(hole).par) + count));
        else draft.putts = Math.max(0, Math.min(30, draft.putts + count));
      } else return;
      view.set(draw());
      const target = view.body.querySelector('[data-act="' + act + '"]:enabled') ||
        view.body.querySelector('.ff-choices [aria-pressed=true], .ff-choices button');
      target?.focus({preventScroll:true});
    }});
  app.inert = true;
}

// 45.12.88: after the round, only the holes that do not add up, one at a time, each with a best guess to accept, change or skip.
// The score never changes here. A skipped hole stays on the finish sheet's list, and later on the saved round.
const tidySkipped = new Set();
const tidyKey = (entry, hole) => entry.id + ':' + hole;
function tidyList(entry) {
  return viewsR3.roundChecks(entry, {clubTotal, finishing:true}).filter(c => c.kind !== 'noscore' && !tidySkipped.has(tidyKey(entry, c.hole)));
}
function tidyStep(entry, check) {
  const hole = check.hole, h = entry.state.holes[hole], strokes = h.shots.reduce((t, s) => t + 1 + (Number(s.penalty) || 0), 0);
  if (check.kind === 'mismatch' && check.gross > check.tracked) {
    const guess = missedShotGuess(hole, h);
    return guess ? {type:'shot', hole, h, guess, short:check.gross - check.tracked, ...check} : {type:'open', hole, h, ...check};
  }
  if (check.kind === 'noputts') {
    const putts = h.gross - strokes;
    return putts >= 0 && putts <= 4 ? {type:'putts', hole, h, putts, ...check} : {type:'open', hole, h, ...check};
  }
  return {type:'open', hole, h, ...check};
}
function openTidy(returnToFinish) {
  const id = book.current?.id, live = () => book.active?.id === id && book.current?.id === id && !book.current.finishedAt && !book.isEditing;
  if (!live()) { returnToFinish(); return; }
  const total = tidyList(book.current).length;
  let done = 0, club = null, choosing = false, step = null, last = null, message = '';
  const load = () => { const next = tidyList(book.current)[0]; step = next ? tidyStep(book.current, next) : null; club = step?.guess?.club || null; choosing = false; };
  load();
  if (!step) { returnToFinish(); return; }
  const draw = () => viewsR3.tidyHtml({miniMap:holeMiniSvg, step, club, choosing, number:Math.min(done + 1, Math.max(total, done + 1)), total:Math.max(total, done + 1), unit, fmt, undo:!!last, message, competition:counting()});
  const change = (hole, work) => {
    if (!live() || !round.beginHoleReview(hole)) return false;
    const before = JSON.stringify(round.hole()), gross = round.hole().gross;
    let ok = false;
    try {
      round.batch(() => { ok = work(); });
      // The card is the truth: whatever was added, the score must be the one he saved.
      if (ok && round.hole().gross !== gross) ok = false;
      if (!ok) round.restoreHole(before);
    } finally { round.endHoleReview(); }
    refreshRoundSaveStatus();
    if (ok) last = {hole, before};
    return ok;
  };
  const app = $('app'), inert = app.inert;
  openSheet({name:'tidy', label:'Tidy up', page:true, textScale:true, html:draw(),
    onClose(reason) { app.inert = inert; if (reason === 'dismiss' || reason === 'done') { if (live()) returnToFinish(); else go('home', {replace:true}); } },
    onClick(act, _button, view) {
      if (act === 'close') { view.close('dismiss'); return; }
      if (!live()) { view.close('dismiss'); toast('Round changed. Check the latest scorecard.'); return; }
      message = '';
      const hole = step.hole, sameHole = JSON.stringify(book.current.state.holes[hole]) === JSON.stringify(step.h);
      const next = () => {
        load();
        if (!step) { view.close('done'); toast(tidyLeft() ? 'Done. You can check the rest later in Rounds.' : 'Every hole adds up. Your score is the same.'); return false; }
        return true;
      };
      if (act === 'undo' && last) {
        const back = last;
        last = null;
        if (round.beginHoleReview(back.hole)) { try { round.restoreHole(back.before); } finally { round.endHoleReview(); } done = Math.max(0, done - 1); }
        if (!next()) return;
      } else if (act === 'open') {
        view.close('open');
        openFinishFix(book.current, hole, () => openTidy(returnToFinish));
        return;
      } else if (act === 'skip') {
        tidySkipped.add(tidyKey(book.current, hole)); done++; last = null;
        if (!next()) return;
      } else if (act === 'clubs') choosing = !choosing;
      else if (act.startsWith('club:')) { club = act.slice(5); choosing = false; }
      else if (['accept', 'putt', 'putts'].includes(act)) {
        const ok = sameHole && change(hole, () => {
          if (act === 'accept') return !!addGuessedShot(step.guess, club);
          return !!round.saveScore({gross:step.h.gross, putts:act === 'putt' ? step.h.putts + 1 : step.putts});
        });
        if (!ok) message = 'That could not be saved. Open the hole to fix it.';
        else { if (!tidyList(book.current).some(c => c.hole === hole)) done++; if (!next()) return; }
      } else return;
      view.set(draw());
      (view.body.querySelector('[data-act="' + (['clubs', 'accept'].includes(act) ? act : 'accept') + '"]') || view.body.querySelector('.sheet-title'))?.focus({preventScroll:true});
      if (['accept', 'putt', 'putts', 'skip', 'undo'].includes(act)) view.body.closest('.sheet').scrollTop = 0;
    }});
  app.inert = true;
}
const tidyLeft = () => viewsR3.roundChecks(book.current, {clubTotal, finishing:true}).length;

function openFinish(returnToCard = null) {
  if (phonePreview) { location.assign('./#home'); return; }
  if (book.isEditing) { go('rounds'); return; }
  if (!roundProgress(round.state).hasProgress) {
    // Nothing scored: say so where he is looking, and offer the two real choices.
    openSheet({name: 'finish', label: 'End this round', textScale: true, html: '<div class="sheet-head"><div><h2 class="sheet-title">End this round</h2><p class="muted small">No holes are scored yet. Score a hole to save it to Rounds, or discard this round.</p></div><button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' +
      '<div class="finish-foot"><button type="button" class="btn btn-danger" data-act="delete">Discard round</button><button type="button" class="btn btn-main" data-act="close">Keep playing</button></div>',
      onClose:reason => { if (reason === 'dismiss') returnToCard?.(); },
      onClick: async (act, _b, s) => { if (act === 'close') s.close('dismiss'); else if (act === 'delete') { s.close(); await deleteRound(); } }});
    syncSheet(); return;
  }
  planOpen = null;
  const fromHome = route === 'home';
  const entry = book.current, expectedEntry = JSON.stringify(entry);
  const sheet = openSheet({
    name: 'finish', scrim: fromHome, label: 'Finish the round', textScale: true,
    html: finishHtml(entry, {clubTotal, unit, tidy:tidyList(entry).map(c => c.hole), saveConflict:book.hasUnsavedChanges && book.saveFailureReason === 'conflict'}),
    onClose: reason => {
      refreshRoundSaveStatus();
      if (reason === 'dismiss' && returnToCard) returnToCard();
      else if (fromHome) document.querySelector('[data-home="finish"]')?.focus({preventScroll:true});
    },
    onClick: async (act, _button, view) => {
      if (act === 'close') view.close('dismiss');
      else if (act === 'resume-play') { view.close(); if (fromHome) go('play'); }
      else if (act === 'discard') { view.close(); await deleteRound({onCancel:() => openFinish(returnToCard)}); }
      else if (act === 'backup') downloadRecoveryBackup79();
      else if (act === 'reload-latest') { await confirmReloadLatest(); }
      else if (act === 'tidy') { view.close(); openTidy(() => openFinish(returnToCard)); }
      else if (act === 'review-card' || act.startsWith('fix:')) {
        if (book.active?.id !== entry.id || book.current?.id !== entry.id || book.isEditing) { view.close(); displayPage(); return; }
        if (act === 'review-card') {
          if (returnToCard) returnToCard();
          else {
            if (fromHome) go('play');
            openCard(n(), null, null, {view:'page'});
          }
          return;
        }
        openFinishFix(entry, Number(act.slice(4)), () => openFinish(returnToCard));
      } else if (act === 'save') {
        const finished = book.finish({allowPartial:true, expectedEntry});
        if (finished) {
          forgetRoundRecovery70(finished.id);
          setTimeout(clearOldPlans, 1500);
          view.close(); gps.stop(); hideBar(); go(savedDestination(finished.id), {replace:true});
          // Saving the round succeeds even if the browser declines durable storage.
          navigator.storage?.persist?.().catch(() => {});
        } else if (book.hasUnsavedChanges) {
          const isConflict = book.saveFailureReason === 'conflict';
          view.set(finishHtml(entry, {clubTotal, unit, saveFailed:true, saveConflict:isConflict}));
          view.body.closest('.sheet').scrollTop = 0;
          refreshRoundSaveStatus();
          view.body.querySelector(isConflict ? '[data-act="backup"]' : '[data-act="save"]')?.focus({preventScroll:true});
        } else {
          view.close();
          if (book.active?.id === entry.id && book.current?.id === entry.id) openFinish(returnToCard);
          else go('home');
          toast('The round changed. Check the latest scorecard.');
        }
      }
    }
  });
  // An expanded list can extend underneath the pinned actions on short phones.
  sheet.body.addEventListener('toggle', e => {
    const list = e.target;
    if (!list.matches('details.look-box') || !list.open || !list.isConnected) return;
    const panel = list.closest('.sheet');
    const heading = panel.querySelector('.fn76-head');
    const footer = panel.querySelector('.fn76-actions');
    const area = list.getBoundingClientRect();
    const space = area.top - heading.getBoundingClientRect().bottom - 4;
    const overlap = area.bottom - footer.getBoundingClientRect().top + 6;
    if (space > 0 && overlap > 0) panel.scrollTop += Math.min(space, overlap);
  }, true);
  if (fromHome) sheet.body.querySelector('[data-act="close"]')?.focus({preventScroll:true});
  else render();
}

// ---- The tee plan: a club and a line from his own pattern. Never in a round that counts. ----
function openPlan(fromWhy = false) { planFromWhy = fromWhy; planOpen = 'plan'; render(); drawPlan(); }
function drawPlan(focusAction) {
  const origin = casual() ? teePlanOrigin(signal()) : null;
  const plan = origin && currentPlan(origin.point, origin.source);
  if (!plan) { planOpen = null; closeSheet(); return; }
  const m = plan.main, u = v => num(v), names = {fairway: 'fairway', rough: 'rough', trees: 'trees', sand: 'sand', water: 'water', wide: 'wide'};
  const parts = Object.entries(m.tenths).filter(([, v]) => v > 0), segs = parts.flatMap(([k, v]) => Array.from({length: v}, () => '<i class="seg-' + k + '"></i>')).join('');
  const b = plan.boundary, odds = b ? (b.outShare < .01 ? 'under 1 in 100' : '1 in ' + Math.max(2, Math.round(1 / b.outShare))) : '';
  const refreshed = isPilotHole(n()) && $('playPage').classList.contains('map-focus');
  let html;
  if (refreshed) {
    const advice = caddieMemo.a;
    const planOwner = advice?.teePlan === plan ? (advice.personal ? 'Your choice' : 'Caddie recommends') : '';
    html = teePlanSheetHtml({plan, planOwner, picking:planOpen === 'other', fromWhy:planFromWhy, distance:fmt,
      originLabel:origin.source === 'estimated-tee' ? mapTeeLabel().toLowerCase() : '',
      aimSymbol:whyAimSymbol, detailsOpen:!!sheetLayer()?.querySelector('.tee-plan-details[open]')});
  } else if (planOpen === 'other') {
    html = '<div class="sheet-head"><h2 class="sheet-title">Other club</h2><button type="button" class="btn btn-line" data-act="plan">Back</button></div>' +
      // 42.0.9 (item 4): a club on few confirmed shots says so ("Distance from 2 shots") in place of its bag tag, as in Why?.
      plan.others.map(o => '<button type="button" class="other-row" data-act="club:' + esc(o.name) + '" aria-pressed="' + o.chosen + '"><i class="radio">' + (o.chosen ? icon('check') : '') + '</i><span><b>' + esc(o.label) + '</b>' + (distanceBasisText(o.basis) ? '<em class="tag tag-dash">' + esc(capFirst(distanceBasisText(o.basis))) + '</em>' : o.tag ? '<em class="tag tag-' + (o.tag === 'TrackMan' ? 'plain' : 'dash') + '">' + esc(o.tag) + '</em>' : '') + '<small>fairway ' + o.tenths.fairway + ' · trees ' + o.tenths.trees + (o.tenths.water ? ' · water ' + o.tenths.water : '') + '</small></span><span class="other-right"><b>leaves ' + u(o.leaves) + '</b><small>then ' + esc(o.then) + '</small></span></button>').join('') +
      // 42.0.10 (item 2): a close call names the other club and its gap ("Close call: 4-iron is 0.05 strokes behind.").
      '<p><b>' + esc([closeCallText(plan.close), closeCallText(plan.supportedClose)].filter(Boolean).join(' ') || m.label + ' scores best from this tee.') + '</b></p><p class="muted small">Out of 10 shots. Range shots, not course shots.</p>' +
      planBasisHtml({club: {}, others: [], model: plan.model});
  } else {
    html = '<div class="sheet-head"><h2 class="sheet-title">Tee plan</h2><button type="button" class="btn btn-line" data-act="close">Close</button></div>' +
      '<p class="plan-club"><b>' + esc(m.label) + '</b><span class="muted">plan ' + u(m.plan) + ' · carry ' + u(m.carry) + '</span>' + (distanceBasisText(m.basis) ? '<em class="tag tag-dash">' + esc(capFirst(distanceBasisText(m.basis))) + '</em>' : m.tag ? '<em class="tag tag-plain">' + esc(m.tag) + (m.shots ? ' · ' + plural(m.shots, 'shot') : '') + '</em>' : '') + '</p>' +
      // 42.0.9 (item 4): what the plan rests on, in Why?'s words.
      planBasisHtml({club: {}, others: [], model: plan.model}) +
      '<dl class="plan-rows"><dt>Aim</dt><dd><b>' + m.aimLabel + '</b></dd><dt>Leaves</dt><dd><b>' + u(m.leaves) + '</b> to the centre <span class="muted">front ' + u(m.front) + ' · back ' + u(m.back) + '</span></dd>' +
      '<dt>In 10 drives</dt><dd><b>' + parts.map(([k, v]) => v + ' ' + names[k]).join(' · ') + '</b><span class="ten">' + segs + '</span></dd>' + (b ? '<dt>Out of bounds</dt><dd><b>' + odds + '</b></dd>' : '') + '</dl>' +
      '<p class="small"><span class="muted">Your pattern · </span><b>8 in 10 in the oval, ' + u(plan.widthYd) + ' ' + unit + ' wide. Lean not known.</b></p>' +
      [plan.close, plan.supportedClose].map(c => closeCallText(c) ? '<p class="small"><b>' + esc(closeCallText(c)) + '</b> ' + esc(c.label) + ' leaves ' + u(c.leaves) + '.</p>' : '').join('') +
      (b ? '<p class="small">The line is ' + (b.tag === 'moved' ? 'where you put it' : 'a guess') + ', ' + u(b.fromMiddleYd) + ' ' + unit + ' ' + b.side + ' of the fairway middle.</p>' : '') +
      '<p class="muted small">' + (origin.source === 'estimated-tee' ? 'Plan from the ' + esc(mapTeeLabel().toLowerCase()) + '. ' : '') + 'Range shots at 25 °C: less on a cold day.' + (m.soft ? ' Soft ' + u(m.soft) + (m.firm ? ', firm ' + u(m.firm) : '') + '.' : '') + '</p>' +
      '<div class="pair">' + (b ? '<button type="button" class="btn btn-line" data-act="drag">Drag the line</button>' : '') + '<button type="button" class="btn btn-line" data-act="other">Other club</button>' + (!b && plan.aims.length > 1 ? '<button type="button" class="btn btn-line" data-act="aim">Move the aim</button>' : '') + '</div>' +
      (b && plan.aims.length > 1 ? '<p class="center"><button type="button" class="link" data-act="aim">Move the aim</button></p>' : '');
  }
  const wasOpen = sheetOpen() === 'plan';
  if (wasOpen) sheetLayer().querySelector('.sheet-body').innerHTML = html;
  else openSheet({name: 'plan', label: 'Tee plan', html, onClose:reason => {
    if (!refreshed || reason === 'replaced') return;
    queueMicrotask(() => {
      if (route !== 'play' || sheetOpen()) return;
      const trigger = planFromWhy ? document.querySelector('#mapCards [data-map="aimwhy"], #groundLegs [data-map="aimwhy"]') : null;
      (trigger || $('trialFeatures')).focus({preventScroll:true});
    });
  }, onClick: (act, _b, s) => {
    if (act === 'backwhy') { s.close(); openWhy(); sheetLayer()?.querySelector('[data-act="teeplan"]')?.focus({preventScroll:true}); return; }
    if (act === 'close') { s.close(); return; }
    const pick = planChoice.get(planKey()) || {}, origin = teePlanOrigin(signal());
    const now = origin && currentPlan(origin.point, origin.source);
    if (!now) { planOpen = null; s.close(); render(); return; }
    if (act === 'other' || act === 'plan') planOpen = act;
    else if (act === 'aim') { const i = now.aims.indexOf(now.main.aim); planChoice.set(planKey(), {...pick, club: now.main.name, aim: now.aims[(i + 1) % now.aims.length]}); }
    else if (act.startsWith('club:')) {
      const club = act.slice(5);
      if (!refreshed || club !== now.main.name) planChoice.set(planKey(), {club,chosen:club});
      planOpen = 'plan';
    }
    else if (act === 'drag') { planOpen = 'drag'; s.layer.hidden = true; document.body.style.setProperty('--sheet-h', '0px'); render(); return; }
    const focusNext = act === 'other' ? 'plan' : act === 'aim' ? 'aim' : 'other';
    render(); drawPlan(focusNext);
  }});
  const layer = sheetLayer();
  if (layer) layer.hidden = planOpen === 'drag';
  if (refreshed && layer) {
    layer.querySelector('.tee-plan-details')?.addEventListener('toggle', syncSheet);
    const focus = focusAction || (!wasOpen ? 'close' : null);
    if (focus) layer.querySelector('[data-act="' + focus + '"]')?.focus({preventScroll:true});
  }
  syncSheet(); render();
}

const frozenRows = () => bag.carries().map(c => ({name: c.name, label: c.label || c.name, carryYd: c.carryYd, totalSoftYd: c.totalSoftYd}));
// Release 2 item 7: first run after "Who's playing today?" (play/first-run.js, package D). The steps read and write only
// through this ctx, and every write is an existing one.
function firstRunCtx() {
  const owner = draftOwner(playerProfile());
  const mine = () => owner === draftOwner(playerProfile());
  return {
    unit, prefs, profile: playerProfile(), setup: homeSetup(), getSetup: homeSetup, advice: nextAdvice(prefs),
    guestDraft:guest?.pending, exit:guest?.pending ? exitGuest : undefined,
    go: step => go(step === 'home' ? 'home' : 'setup/' + step),
    setCard: async card => {
      if (!mine() || !['men', 'women'].includes(card)) return false;
      try { await withProfileChange(() => updatePlayer(device, playerId, {preferredCard:card})); } catch { return false; }
      saveHomeChoice({card});
      return true;
    },
    setTee: tee => { if (mine()) saveHomeChoice({tee}); },
    askLocation: () => enableGPS(),
    location: () => ({status: gps.state.status, accuracy: gps.state.accuracy, watching: gps.state.watching}),
    bag,
    openCarries: () => { if(mine()) openFirstBag(null); },
    openChooser: comp => { if(mine()) manageSetupClubs(comp); },
    openHandicap: () => homePicker('handicap'),
    openTees: () => homePicker('tees'),
    openStartHole: () => homePicker('start-hole'),
    setUnit: u => { if (mine() && (u === 'm' || u === 'yd')) { unit = u; savePrefs(); } },
    setName: async name => {
      if (!mine()) return {ok:false, error:'Sign in to your profile again.'};
      try {
        if (guest?.pending) guest.checkName(name);
        await withProfileChange(() => updatePlayer(device, playerId, {name}));
        showProfileLabel(playerProfile().name);
        return {ok:true};
      } catch (e) {
        return {ok:false, error:e?.message || 'Could not save that name.'};
      }
    },
    setPlayStyle: (tracking, caddie, type) => {
      if (!mine()) return;
      // Scoring and advice are independent. Competition never resets Casual preferences.
      if (type !== 'competition') saveNextPreferences({caddie:!!caddie});
      saveHomeChoice({tracking});
    },
    // 42.0.1 (review 03, B's request r301-B.md): "Ready to play" offers Casual round | Competition, as Home does. first-run.js
    // reads the standing choice from setup.typeChosen; setRoundType(type) keeps a tap exactly as Home's chips do
    // (saveHomeChoice, so Home shows the same choice after); teeOff({type}) starts that mode through the same startRound().
    setRoundType: type => { if (mine() && ['casual', 'competition'].includes(type)) saveHomeChoice({type}); },
    teeOff: (arg = {}) => {
      if (!mine()) { displayPage(); return; }
      const type = typeof arg === 'string' ? arg : arg?.type;
      if (typeof arg.gps === 'boolean') savePrefs({start:{...prefs.start,gps:arg.gps}});
      // Saved before homeSetup(): the type and its automatic handicap allowance (95 % competition, 100 % casual) come from it.
      if (['casual', 'competition'].includes(type)) saveHomeChoice({type});
      const setup = homeSetup();
      // 42.0.7 (item 6; C's request A2): "Keep score without GPS" in the first run keeps GPS off for that round, as the ready
      // step says, even where the site already has location permission (startRound turns it on, so this follows it).
      Promise.resolve(startRound({...setup, tee:setup.tee || 'white'})).then(() => {
        if (arg?.gps === false && book.current && inPlay()) { gpsRequest = null; gpsStoppedByGolfer = true; scoreFix44(null,null,null,null,'stop'); gps.stop(); savePrefs({gpsOff: book.current.id}); render(); }
      });
    }
  };
}
// D16: the last successful write in this session, else the latest shot time in the round in play, else no time.
function homeSavedAt(entry) {
  if (lastBookWrite) return lastBookWrite;
  let latest = null;
  for (const h of Object.values(entry?.state?.holes || {})) for (const shot of h?.shots || []) if (Number.isFinite(shot.time) && (latest == null || shot.time > latest)) latest = shot.time;
  return latest;
}
// J12-7: what was recorded last in the round in play, for Home's round-in-play card.
function lastRecordedOn(entry) {
  const st = entry?.state; if (!st) return null;
  const hole = st.hole, h = st.holes?.[hole]; if (!h) return null;
  const shots = h.shots || [], last = shots.at(-1);
  const strokes = shots.length + shots.reduce((t, s) => t + (Number(s.penalty) || 0), 0);
  // J12-7 "84 m to the middle": only from a good GPS fix on that hole now.
  let toMiddleYd = null;
  try {
    const s = gps.state;
    if (s.status === 'ready' && Number.isFinite(s.accuracy) && s.accuracy <= GOOD_M && Number.isFinite(s.lat)) {
      const at = positionOnHole(hole, s.lat, s.lon);
      if (validPos(at)) toMiddleYd = distanceYards(hole, at, HOLES[hole].green);
    }
  } catch {}
  return {hole, shots:shots.length, strokes, next:strokes + 1, club:last?.club || null, lie:last?.lie || null, time:Number.isFinite(last?.time) ? last.time : null,
    done:holeDone(h), gross:Number.isInteger(h.gross) ? h.gross : null, ...(Number.isFinite(toMiddleYd) ? {toMiddleYd} : {})};
}
// The one-shot note a new-phone restore leaves for Home (J12-10). Read once.
const RESTORED_NOTE_KEY = 'roscommon.restored.v1';
function takeRestoredNote() {
  try {
    const raw = sessionStorage.getItem(RESTORED_NOTE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(RESTORED_NOTE_KEY);
    return JSON.parse(raw);
  } catch { return null; }
}
function openStart() {
  if (inPlay()) { go('play'); return; }
  if (route !== 'home' && route !== 'round-setup') { go('home'); return; }
  const setup = homeSetup();
  if (!setup.typeChosen) saveHomeChoice({type: setup.type || 'casual'});
  const readySetup = homeSetup();
  if (!readySetup.tee) { homePicker('tees', true); return; }
  if (readySetup.needsHandicapConfirm) { homePicker('handicap', true); return; }
  startRound(readySetup);
}
function manageSetupClubs(competitionLocked) {
  chooseBag({bag,unit,competitionLocked,roundActive:inPlay(),onSave:()=>{
    refreshRoundSaveStatus(); displayPage();
  }});
}
function openFirstBag(_setup,{after=displayPage}={}) {
  const owner=draftOwner(playerProfile());
  quickEntry({bag,unit,stillMine:()=>owner===draftOwner(playerProfile()),onSave:()=>{
    refreshRoundSaveStatus();after();
  }});
  syncSheet();
}
function mountBagOffer(container,entry) {
  if(inPlay()||!container||!entry)return;
  const owner=draftOwner(playerProfile());
  offerSavedClubs(container,{entry,bag,storage,stillMine:()=>owner===draftOwner(playerProfile()) && !inPlay(),
    onSave:()=>{refreshRoundSaveStatus();displayPage();}});
}
// Only finished rounds can use the saved editor. A preview stays read only.
function openFullCard(id, opener = document.activeElement) {
  if (book.byId(id)?.finishedAt) {
    openSavedCard(id, opener);
    return;
  }
  const entry = book.byId(id); if (!entry) return;
  const sheet = openSheet({name: 'fullcard', label: 'Full card', scrim: true, html: fullCardHtml(entry, {clubTotal}), onClick: (act, _b, s) => {
    if (act === 'close') s.close('dismiss');
    else if (act === 'hcp') openHandicap({entry, after: () => openFullCard(id, opener)});
  }, onClose: reason => {
    if (reason !== 'replaced' && opener?.isConnected) opener.focus({preventScroll:true});
  }});
  sheet.body.querySelector('[data-act="close"]').focus({preventScroll:true});
}
function openHandicap({entry = null, after = null} = {}) {
  const owner = draftOwner(playerProfile());
  const setup = homeSetup();
  if (entry) {
    const state = entry.state;
    setup.tee = state.tee || 'white';
    setup.card = state.card || defaultCardForTee(setup.tee);
    setup.type = state.mode === 'distances' ? 'competition' : entry.source === 'practice' ? 'practice' : 'casual';
    setup.handicap = handicapFor(entry);
    setup.handicapIndex = validIndex(state.handicapIndex) ? state.handicapIndex : null;
    setup.handicapMethod = setup.handicapIndex != null || setup.handicap == null ? 'index' : 'manual';
    setup.handicapAllowance = state.handicapAllowance ?? (setup.type === 'competition' ? 95 : 100);
    setup.handicapAllowanceAuto = state.handicapAllowance == null;
    setup.handicapRating = state.handicapMethod === 'index' ? state.handicapRating : teeRating(setup.tee,setup.card);
    setup.handicapTee = setup.tee;
    setup.handicapCard = setup.card;
    setup.needsHandicapConfirm = false;
    setup.handicapScope = 'round';
  }
  // C7: for a round already started the card and tees are fixed (one line); the patch then carries no card or tee.
  openHomeSetup('handicap', {setup, unit, ...(entry ? {fixedTees:true} : {}), onSave: patch => {
    if (owner !== draftOwner(playerProfile())) { displayPage(); return; }
    if (entry) {
      if (!book.setPlayingHandicap(entry.id,patch.handicap,{...patch,handicapRating:setup.handicapRating})) {
        toast('Could not save the handicap for this round.'); return;
      }
      if (patch.handicapScope === 'default') savePrefs({defaultPlayingHandicap:handicapPreference(patch)});
    } else { saveHomeChoice(patch); rememberCard(patch.card); }
    if (route === 'play') render(); else displayPage();
    after?.();
  }});
}
// Release 2 item 12: the card chosen in "Your handicap" is the golfer's card from now on (profile preferredCard).
function rememberCard(card) {
  if (!['men', 'women'].includes(card) || phonePreview || !playerId || playerProfile().preferredCard === card) return;
  withProfileChange(() => updatePlayer(device, playerId, {preferredCard:card})).catch(() => toast('Couldn’t save your scorecard preference on this device.'));
}

function openEarlierRounds() {
  if (!recovery || !restoreCurrentPlayer()) return;
  const items = recovery.available();
  const day = entry => {
    const value = entry.startedAt || entry.finishedAt;
    return value ? new Date(value).toLocaleString('en-IE',{dateStyle:'medium',timeStyle:'short'}) : 'Date not recorded';
  };
  const description = entry => [day(entry), entry.state.mode === 'distances' ? 'Competition' : entry.source === 'practice' ? 'Practice' : 'Casual',
    entry.state.tee ? teeName(entry.state.tee) + ' tees' : '', entry.finishedAt ? 'Finished' : 'In progress'].filter(Boolean).join(' · ');
  const golfer = playerProfile().name;
  const html = '<div class="sheet-head"><h2 class="sheet-title">Recover earlier rounds</h2><button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' +
    '<p class="muted">Earlier versions saved rounds together on this phone. Choose only the rounds played by ' + esc(golfer) + '.</p>' +
    items.map((entry,i) => '<button class="set-row" type="button" data-act="round:' + i + '"><span><b>' + esc(day(entry)) + '</b><small>' + esc(description(entry).split(' · ').slice(1).join(' · ')) + '</small></span>' + icon('chevron') + '</button>').join('') +
    (recovery.metadataAvailable() ? '<button class="set-row" type="button" data-act="settings"><span><b>Recover earlier bag and settings</b><small>Use the club and round preferences previously saved on this phone.</small></span>' + icon('chevron') + '</button>' : '');
  openSheet({name:'earlier-rounds', label:'Recover earlier rounds', scrim:true, html, onClick:async (act,b,s) => {
    if (act === 'close') { s.close(); return; }
    const settings = act === 'settings', entry = items[Number(act.split(':')[1])];
    if (!settings && !entry) return;
    const message = settings ? 'Replace the bag and round preferences for ' + golfer + ' with the earlier settings on this phone?' :
      description(entry) + '. Add this round to ' + golfer + '’s profile?';
    if (await ask(settings ? 'Recover earlier settings?' : 'Add this round?',message,[{label:settings ? 'Recover settings' : 'Add to my rounds',value:true,primary:true},{label:'Cancel',value:false}]) !== true) return;
    b.disabled = true;
    try {
      if (settings) { await recovery.recoverSettings(); location.reload(); return; }
      await recovery.claim(entry.id);
      s.close(); displayPage(); toast('Round added to ' + golfer + '’s profile');
    } catch (error) {
      b.disabled = false;
      toast(error.name === 'QuotaExceededError' ? 'This phone is out of space. The earlier round is still saved.' : error.message || 'Could not recover that round.');
    }
  }});
}
// ---- Settings, from Home: distances, set once, and the backup. ----
// Inspect once when the profile opens. Origin storage includes all local players.
// Browser limits vary, so warn on size without claiming an exact remaining quota.
function localBookSize() {
  try {
    let used = 0;
    for (let i=0; i<device.length; i++) {
      const key = device.key(i);
      if (key) used += key.length + (device.getItem(key)?.length || 0);
    }
    return used >= 3600000
      ? '<p role="status">This browser holds a large local history. Back up your rounds now. A full browser may lose new changes on reload.</p>'
      : '';
  } catch { return ''; }
}
// 45.12.94: a plan for a shot is only read while its round is in play. Left behind, the plans took three times the space of
// the scorebook. Keep those of the round in play and of a discarded round that can still be restored.
const PLAN_PREFIX = 'roscommon.plans.43.';
function clearOldPlans() {
  if (phonePreview || testCase || !book.storageAvailable || book.hasUnsavedChanges) return;
  try {
    const own = 'roscommon.local-player.' + playerId + '.' + PLAN_PREFIX, keep = [book.active?.id, book.thrownAway?.()?.id].filter(Boolean);
    const old = [];
    for (let i = 0; i < device.length; i++) {
      const name = device.key(i);
      if (!name?.startsWith(own)) continue;
      const rest = name.slice(own.length);
      if (!keep.some(id => rest === id || rest.startsWith(id + '.'))) old.push(name);
    }
    for (const name of old) device.removeItem(name);
  } catch { /* Only space is lost. Try again next time. */ }
}
setTimeout(clearOldPlans, 4000);
function openAppSettings(view = 'main') {
  const sizeNotice = localBookSize();
  const last = (() => { try { return storage.getItem(BACKED); } catch { return null; } })();
  const scorecardChoices = () => {
    const profile = playerProfile(), selected = ['men', 'women'].includes(profile.preferredCard) ? profile.preferredCard : 'tee';
    const choices = [['tee', 'Match tees'], ['men', 'Men’s'], ['women', 'Women’s']];
    return '<p class="field" id="preferredCardLabel">Preferred scorecard</p><div class="seg" role="group" aria-labelledby="preferredCardLabel">' +
      choices.map(([id, label]) => '<button type="button" data-act="preferred-card:' + id + '" aria-pressed="' + (selected === id) + '"' +
        (profile.name ? '' : ' disabled') + '>' + label + '</button>').join('') + '</div><p class="muted small">' +
      (profile.name ? 'Match tees picks the scorecard for your tees automatically. You can still change it when starting.' : 'Enter your name above to save a scorecard preference.') + '</p>';
  };
  const handicapSummary = () => {
    const setup = homeSetup();
    const pairing = (tee, card) => teeName(tee) + ' tees · ' + scoringCard(card).label;
    if (validIndex(setup.handicapIndex)) {
      const index = 'Index ' + formatIndex(setup.handicapIndex);
      if (!setup.tee) return index + ' · Choose tees for a playing handicap';
      const context = pairing(setup.tee, setup.card);
      return index + (setup.handicap == null ? ' · No verified rating for ' : ' · Playing ' + handicapText(setup.handicap) + ' · ') + context;
    }
    if (setup.handicap == null) return 'Add a WHS Index or playing handicap';
    const saved = 'Playing ' + handicapText(setup.handicap) + ' · ' + pairing(setup.handicapTee, setup.handicapCard);
    return setup.needsHandicapConfirm ? saved + ' · Confirm for ' + pairing(setup.tee, setup.card) : saved;
  };
  let tracking = homeSetup().tracking, advice = nextAdvice(prefs);
  const title = () => ({main:'Profile & settings',name:'Your profile',next:'Next round',style:'Caddie',help:'Help & demo round'})[view];
  const row = (act, heading, detail = '', glyph = '', href = '') => {
    const tag = href ? 'a' : 'button';
    return '<' + tag + ' class="set-row" ' + (href ? 'href="' + esc(href) + '"' : 'type="button" data-act="' + act + '"') + '>' +
      (glyph ? icon(glyph) : '') + '<span><b>' + esc(heading) + '</b>' + (detail ? '<small>' + esc(detail) + '</small>' : '') +
      '</span>' + icon('chevron') + '</' + tag + '>';
  };
  const group = rows => '<div class="profile-group">' + rows + '</div>';
  function panel() {
    const profile = playerProfile(), setup = homeSetup();
    if (view === 'name') return '<div class="profile-card"><label for="playerName">Your name</label>' +
      '<input id="playerName" type="text" data-field="player-name" maxlength="24" autocomplete="given-name" autocapitalize="words" enterkeyhint="done" value="' +
      esc(profile.name || '') + '"><small>Your profile and rounds are kept on this phone.</small></div>' + scorecardChoices() +
      '<button class="btn btn-gold" data-act="parent">Done</button>';
    if (view === 'style') return scoringControls(tracking, advice);
    if (view === 'next') return '<p class="muted small">Changes here apply to your next round.</p>' +
      '<p class="field">Mode</p><div class="seg" role="group" aria-label="Mode">' +
      ['casual','competition'].map(m => '<button data-act="mode:' + m + '" aria-pressed="' + (setup.type === m) + '">' +
        (m === 'casual' ? 'Casual' : 'Competition') + '</button>').join('') + '</div>' +
      group(row('panel:style','Caddie', setup.type === 'competition' ? 'Advice locked' : nextAdvice(prefs) ? 'On' : 'Off', 'caddie') +
        row('tees','Tees & scorecard',teeName(setup.tee) + ' tees · ' + scoringCard(setup.card).label,'flag') +
        row('hcp','Handicap',handicapSummary(),'handicap')) +
        '<p class="muted small">' + esc(teeOffCardNote(setup.tee,setup.card)) + '</p>';
    if (view === 'help') return group(row('', 'Welcome', 'Start or resume a round', 'home', '../#welcome') +
      row('', 'Explore holes','Course guide and maps','flag','../#guide') +
      (competitionInPlay(book.active) ? '' : row('', 'Try a demo round','Play as Jamie with a separate card','play','../?test=jamie&trial=hole1#new-test'))) +
      (competitionInPlay(book.active) ? '<p class="muted small">Demo play and club advice are off during Competition.</p>' : '') +
      '<p class="muted small">Use Card to check a score or fix a hole. To save a copy of your rounds, choose Back up &amp; restore.</p>';
    const earlier = recovery && (recovery.available().length || recovery.metadataAvailable());
    return group(row('panel:name',profile.name || 'Your profile','Player on this phone','player')) +
      group((inPlay() && !phonePreview ? row('this-round','This round',roundSettingsSummary(),'flag') : '') +
        row('panel:next','Next round','Mode, Caddie, tees and handicap','card') +
        row('make-it-yours','Display & controls','Text size, theme, units and touch','views')) +
      sizeNotice + group(row('more','Back up & restore',last ? 'Last request ' + dayText(last) : 'Save or restore this player’s data','check') +
        (earlier ? row('earlier','Recover earlier rounds','Bring earlier rounds or settings into this profile.') : '') +
        row('', 'Privacy & storage','','lock','privacy.html') + row('panel:help','Help & demo round','','layers')) +
      '<p class="muted small">Rounds stay on this phone. Anyone with access to this browser can open local profiles.</p>' +
      '<div class="pair"><a class="btn btn-line" href="../#players">Switch player</a><button type="button" class="btn btn-line" data-act="signout">Sign out</button></div>' +
      '<p class="version muted small">' + esc(VERSION.split(' · All')[0]) + '</p>';
  }
  const html = () => '<div class="sheet-head">' + (view !== 'main' ? '<button class="sheet-x" data-act="parent" aria-label="Back">' + icon('left') + '</button>' : '') +
    '<div><h2 class="sheet-title">' + esc(title()) + '</h2>' + (view === 'style' ? '<p class="muted small">For your next round</p>' : '') +
    '</div><button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div><div class="profile80">' + panel() + '</div>';
  const settingsSheet = openSheet({name: 'app-settings', textScale: true, scrim: true, label: title(), html: html(), onClick: async (act, _b, s) => {
    const [k, v] = act.split(':');
    if (view === 'name' && !(await commitName(s))) return;
    if (k === 'close') { s.close('dismiss'); return; }
    if (k === 'signout') { try { device.setItem(MEMBER_KEY, ''); sessionStorage.removeItem(MEMBER_KEY); } catch {} location.replace('../#welcome'); return; }
    if (k === 'make-it-yours') { s.close(); go('settings'); return; }
    if (k === 'parent' || k === 'panel') {
      const was = view;
      view = k === 'parent' ? (view === 'style' ? 'next' : 'main') : v;
      tracking = homeSetup().tracking;
      advice = nextAdvice(prefs);
      s.set(html());
      const box = s.body.closest('.sheet');
      box.setAttribute('aria-label', title());
      s.body.scrollTop = box.scrollTop = 0;
      (s.body.querySelector('[data-act="panel:' + was + '"]') || s.body.querySelector('button'))?.focus({preventScroll:true});
      return;
    }
    if (k === 'score' || k === 'advice') {
      if (k === 'score') tracking = v === 'shots';
      else advice = !advice;
      s.set(html());
      s.body.querySelector('[data-act="' + act + '"]')?.focus({preventScroll:true});
      return;
    }
    if (k === 'save-style') {
      if (saveNextPreferences({tracking, caddie:advice})) openAppSettings('next');
      return;
    }
    if (k === 'mode') {
      if (saveNextPreferences({counts:v === 'competition'})) {
        startDraft.type = v;
        persistStartDraft();
        s.set(html());
        s.body.querySelector('[data-act="' + act + '"]')?.focus({preventScroll:true});
      }
      return;
    }
    if (k === 'tees') {
      const owner = draftOwner(playerProfile());
      openHomeSetup('tees',{setup:homeSetup(),unit,onCancel:()=>openAppSettings('next'),onSave:patch => {
        if (owner !== draftOwner(playerProfile()) || !restoreCurrentPlayer()) return;
        const card = patch.card || homeSetup().card;
        saveHomeChoice({...patch,card});
        savePrefs({tee:patch.tee, start:{...prefs.start, card, cardTee:patch.tee}});
        openAppSettings('next');
      }});
      return;
    }
    if (k === 'this-round' && inPlay()) { s.close(); if (route !== 'play') go('play'); openSettings({back:'profile'}); return; }
    if (k === 'preferred-card') {
      const profile = playerProfile();
      if (!profile.name || profile.name !== s.body.querySelector('#playerName').defaultValue) { s.set(html()); return; }
      if (!['tee', 'men', 'women'].includes(v)) return;
      try {
        await withProfileChange(() => updatePlayer(device,playerId,{preferredCard:v}));
        saveNextPreferences({card:undefined, cardTee:undefined});
        saveHomeChoice({card:null});
      }
      catch { toast('Couldn’t save your scorecard preference on this device.'); return; }
      s.set(html());
      s.body.querySelector('[data-act="preferred-card:' + v + '"]').focus({preventScroll:true});
      return;
    }
    if (k === 'hcp') { openHandicap({after: () => { if (sheetOpen() === 'app-settings') s.set(html()); else openAppSettings('next'); }}); return; }
    if (k === 'earlier') { openEarlierRounds(); return; }
    if (k === 'more') { openBackup(); return; }
  }, onClose: reason => {
    if (route === 'home') {
      displayPage();
      if (reason === 'dismiss') document.querySelector('[data-home="settings"]')?.focus({preventScroll:true});
    }
  }});
  settingsSheet.body.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing && e.target.matches('[data-field=player-name]')) {
      e.preventDefault();
      settingsSheet.body.querySelector('[data-act=parent]')?.click();
    }
  });
  async function commitName(sheet) {
    const input = sheet.body.querySelector('#playerName');
    if (!input || input.readOnly) return false;
    const name = input.value.trim().replace(/\s+/g,' ').slice(0,24);
    if (!name || name === input.defaultValue) return true;
    input.readOnly = true;
    try {
      await withProfileChange(() => {
        if (input.defaultValue !== playerProfile().name) throw Error('This profile changed. Open it again.');
        updatePlayer(device,playerId,{name});
      });
      input.defaultValue = input.value = name;
      showProfileLabel(name);
      return sheet.layer.isConnected;
    } catch (error) {
      toast(error.message || 'Couldn’t save your name on this device.');
      input.focus();
      return false;
    } finally { input.readOnly = false; }
  }
}
let startingRound = false;
async function startRound(setup) {
  if (startingRound) return;
  startingRound = true;
  try {
    const owner = draftOwner(playerProfile());
    const counts = setup.type === 'competition', advice = nextAdvice(prefs);
    if (counts && !bag.carries().length) await trackManReady;
    if (owner !== draftOwner(playerProfile())) { displayPage(); return; }
    if (inPlay()) { go('play'); return; }
    const next = book.start({source:'course', tracking:setup.tracking,
      mode:counts ? 'distances' : 'casual', tee:setup.tee, card:setup.card, playingHandicap:setup.handicap,
      handicapMethod:setup.handicapMethod, handicapIndex:setup.handicapIndex, handicapRating:setup.handicapRating,
      handicapAllowance:setup.handicapAllowance,
      hole:setup.startHole, startHole:setup.startHole});
    if (!next) { toast('Finish the round in play first'); return; }
    // 45.12.83: ask the browser to keep this phone's rounds from the first tee, not only after a finish.
    try { navigator.storage?.persist?.().catch(() => {}); } catch {}
    if (!guest?.pending) clearStartDraft();
    selectedId = null; loadPositions();
    // Activate staged advice only on a new card. A competition never consumes
    // a golfer's choice for Casual. Live switches stay independent of scoring.
    const start = {...prefs.start};
    if (!counts) delete start.caddie;
    savePrefs({tee:setup.tee, start, ...(!counts ? {caddie:advice,simpleView:false} : {})});
    if (counts) round.configure({frozenBag:frozenRows()});
    gpsStoppedByGolfer = prefs.start?.gps === false;
    if (gpsStoppedByGolfer) savePrefs({gpsOff:next.id});
    if (guest?.pending) {
      try {
        await withProfileChange(() => {
          if (location.hash !== '#setup/ready') throw new Error('Guest setup closed.');
          guest.commit();
        });
      } catch (e) {
        book.discard();
        displayPage();
        toast(e?.name === 'QuotaExceededError' ? 'Storage full. Free up space and try again.' : e.message || 'Couldn’t start a new guest round.');
        return;
      }
      clearStartDraft();
      // Keep Back on the new player's Home after a successful Start.
      history.replaceState({above:0,level:0},'',location.pathname+'#home');
      history.pushState({above:1,level:1},'','#play');
    }
    teeDetector.reset(); planChoice.clear(); caddiePick.clear();
    go('play');
    // A deliberate Start with location enabled can request a first fix. Silent
    // restores use autoStartGPS and do not prompt again.
    if (!gpsStoppedByGolfer && !gps.state.watching && !testCase && !locationBarrier() && !document.hidden &&
        book.current?.id === next.id && route === 'play') gps.start(next.state.hole);
    $('savedScoreStatus').textContent = 'Round started on the ' + ordinal(next.state.hole);
  } finally { startingRound = false; }
}
function openPreviewList() {
  const {tee, card} = previewScorecard();
  openSheet({name:'preview', scrim:route !== 'play', label:'Plan a hole', html:previewHtml(unit, tee, card), onClick:(act,_b,s) => {
    if (act === 'close') { s.close(); return; }
    const hole = Number(act.slice(5));
    if (!HOLES[hole]) return;
    s.close();
    go('preview/' + hole);
  }});
  syncSheet();
}
function previewScorecard() {
  const setup = inPlay() ? book.active.state : homeSetup();
  const tee = setup.tee || 'white';
  return {tee, card:resolveRoundCard(tee, setup.card)};
}

// Back up the signed-in golfer and shared course marks.
const BACKED = 'roscommon.backup.last.v1';
function backupPayload79() {
  const keys = {};
  try {
    for (const key of BACKUP_KEYS) {
      const value = (COURSE_KEYS.includes(key) ? device : storage).getItem(key);
      if (value !== null) keys[key] = value;
    }
  } catch { /* The in-memory round book can still be exported. */ }
  Object.assign(keys, book.pendingBackup(), bag.pendingBackup());
  if (!keys[BOOK_KEY]) {
    const rounds = book.entries(), active = book.active;
    if (active && !rounds.some(r => r.id === active.id)) rounds.push(active);
    keys[BOOK_KEY] = JSON.stringify({v:2,activeId:active?.id ?? null,rounds});
  }
  const {name, preferredCard} = playerProfile();
  const payload = {app:'roscommon-shot-tracker', version:'3', made:new Date().toISOString(), player:{name,preferredCard:preferredCard ?? null}, keys};
  const drills = backupDrills(device, playerId);
  if (drills) payload.drills = drills;
  if (book.corruptData) payload.damagedArchive = book.corruptData;
  else if (book.repairedOriginal) payload.originalArchive = book.repairedOriginal;
  return payload;
}
// Describe the book that will actually go into the file, including any
// pending local changes. A blank course preview is not a round in progress.
function backupContents79(payload) {
  let total = 'Round history unavailable';
  const keys = payload.keys;
  try {
    const {rounds} = JSON.parse(keys[BOOK_KEY]);
    const saved = rounds.filter(r => r.finishedAt).length;
    const playing = rounds.filter(r => !r.finishedAt && (r.startedExplicitly || roundProgress(r.state).hasProgress)).length;
    total = plural(saved, 'saved round') + ' · ' + playing + ' in progress';
  } catch { /* A damaged archive can still be downloaded for recovery. */ }
  const fields = ['your name', 'rounds'];
  if (keys[BAG_KEY]) fields.push('bag');
  if (keys[PREFS_KEY] || payload.player.preferredCard) fields.push('settings');
  if (COURSE_KEYS.some(k => keys[k])) fields.push('shared course marks');
  if (keys[ELITE_PRACTICE_KEY]) fields.push('Practice log');
  if (payload.drills) fields.push('earlier drill scores');
  if (payload.damagedArchive || payload.originalArchive) fields.push('the original archive');
  const end = fields.pop();
  return {total, includes:'Includes ' + fields.join(', ') + ' and ' + end + '. Rounds can include shot locations and weather.',
    practice:'Bag drill results stay on this phone.'};
}
function backupRequested79() {
  try { storage.setItem(BACKED, new Date().toISOString()); } catch {}
}
function saveBackupFile(text, name) {
  let url, a;
  try {
    url = URL.createObjectURL(new Blob([text], {type:'application/json'}));
    a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.append(a); a.click();
    backupRequested79();
    toast('Backup requested · Check Downloads');
    return true;
  } catch { toast('This browser could not save the file. Try copying the backup as text.'); return false; }
  finally { a?.remove(); if (url) setTimeout(() => URL.revokeObjectURL(url), 30000); }
}
// A storage failure can leave an unsaved Finish or Exit sheet on screen.
// Confirm without replacing it, so Cancel preserves the recovery actions.
function downloadRecoveryBackup79() {
  if (!restoreCurrentPlayer()) return;
  const payload = backupPayload79(), info = backupContents79(payload);
  if (window.confirm(['Back up my data', info.total, info.includes, info.practice, 'Download this private backup?'].join('\n\n')))
    saveBackupFile(JSON.stringify(payload), backupFileName(payload.player.name));
}
async function sendBackup79(text, name) {
  // A cancelled or unsupported share must never start a second export.
  try {
    const file = new File([text], name, {type:'application/json'});
    if (navigator.canShare?.({files:[file]})) {
      await navigator.share({files:[file], title:'Roscommon Shot Tracker backup'});
      backupRequested79();
      toast('Backup shared');
      return;
    }
  } catch (e) { if (e?.name === 'AbortError') return; }
  toast('Sharing unavailable. Choose Download backup to save a file.');
}
function openBackup() {
  if (!restoreCurrentPlayer()) return;
  const profile = sheetOpen() === 'app-settings';
  const current = backupContents79(backupPayload79());
  const canSend = typeof navigator.share === 'function' && typeof navigator.canShare === 'function';
  const head = info => '<strong>' + esc(info.total) + '</strong><p>' + esc(info.includes) + ' ' + esc(info.practice) + '</p>';
  const backupSheet = openSheet({name:'backup', scrim:true, textScale:true, label:'Back up my data',
    onClose:reason => {
      if (profile && reason === 'dismiss') {
        openAppSettings();
        sheetLayer()?.querySelector('[data-act="more"]')?.focus();
      } else if (route === 'home') displayPage();
    },
    html:'<div class="sheet-head"><h2 class="sheet-title">Back up my data</h2>' +
      '<button type="button" class="sheet-x" data-act="close" aria-label="Cancel">' + icon('close') + '</button></div>' +
      '<div class="backup79-info">' + head(current) + '</div>' +
      '<p class="backup79-private">Keep this file private. For one highlight, open Round story and choose Preview share card.</p>' +
      '<div class="stack"><button type="button" class="btn btn-main" data-act="file">Download backup</button>' +
      (canSend ? '<button type="button" class="btn btn-line" data-act="send">Send a copy</button>' : '') +
      '<button type="button" class="link" data-act="copy">Copy backup as text</button></div>' +
      '<textarea class="marks-out" readonly hidden aria-label="Backup as text"></textarea>' +
      '<button class="set-row" type="button" data-act="restore"><span><b>Restore from a file</b><small>Check the player before replacing data.</small></span>' + icon('chevron') + '</button>' +
      '<input type="file" accept="application/json,.json" hidden>' +
      '<p class="muted small">Conflicting cards do not merge. Older backups let you choose rounds to recover.</p>',
    onClick:async (act, button, s) => {
      if (act === 'close') { s.close('dismiss'); return; }
      if (!restoreCurrentPlayer()) return;
      if (act === 'restore') { s.body.querySelector('input[type=file]').click(); return; }
      if (!['file','send','copy'].includes(act)) return;
      const payload = backupPayload79(), now = backupContents79(payload);
      if (now.total !== current.total || now.includes !== current.includes) {
        Object.assign(current, now);
        const info = s.body.querySelector('.backup79-info');
        info.innerHTML = '<p role="alert">Your data changed. Review the updated contents before continuing.</p>' + head(current);
        const out = s.body.querySelector('textarea'); out.hidden = true; out.value = '';
        info.scrollIntoView({block:'nearest'});
        return;
      }
      const text = JSON.stringify(payload), name = backupFileName(payload.player.name);
      if (act === 'file') { saveBackupFile(text, name); return; }
      if (act === 'send') {
        button.disabled = true;
        try { await sendBackup79(text, name); } finally { button.disabled = false; }
        return;
      }
      const out = s.body.querySelector('textarea');
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; }
      catch {
        if (!out.isConnected) return;
        out.value = text; out.hidden = false; out.select();
        try { ok = document.execCommand('copy'); } catch {}
      }
      if (ok) { out.hidden = true; out.value = ''; backupRequested79(); }
      toast(ok ? 'Backup copied' : 'Select the text and copy it');
    }});
  const input = backupSheet.body.querySelector('input[type=file]');
  let attempt = 0;
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    const ticket = ++attempt;
    const visible = () => input.isConnected && attempt === ticket;
    const prior = input.closest('.sheet-body');
    for (const b of prior.querySelectorAll('[data-act="replace"],[data-act="choose"]')) b.disabled = true;
    let backup, info, message;
    try {
      backup = readPlayerBackup(await file.text());
      if (!visible()) return;
      info = reviewBackup(backup,device,playerId);
    } catch (error) {
      message = error?.message || 'This file could not be read.';
    }
    if (!visible()) return;
    const title = info?.title || 'Check the backup file';
    let busy = false;
    const review = openSheet({name:'restore81',scrim:true,textScale:true,label:title,
      beforeDismiss:() => !busy,
      html:'<h2 class="sheet-title" tabindex="-1" aria-describedby="'+(info?'restoreInfo restoreWarning':'restoreError')+'">'+esc(title)+'</h2>'+
        (info ? reviewContents(info,esc) : '')+
        '<p role="alert" id="restoreError"'+(message ? '' : ' hidden')+'>'+esc(message || '')+'</p>'+
        '<button type="button" class="btn btn-main" data-act="cancel">Cancel</button>'+
        (info?.acknowledge ? '<label class="restore81-agree"><input type="checkbox"> '+esc(info.acknowledge)+'</label>' : '')+
        (info && !info.blocked ? '<button type="button" class="btn btn-line" data-act="replace"'+(info.acknowledge?' disabled':'')+'>'+esc(info.action)+'</button>' : '')+
        '<button type="button" class="link" data-act="choose">Choose a different file</button>'+
        '<p class="muted small">The original backup file stays with you.</p>',
      onClick:async (act,b,s) => {
        if (busy) return;
        if (act==='cancel') { s.close('dismiss'); return; }
        if (act==='choose') { input.value = ''; input.click(); return; }
        if (act!=='replace' || !info || info.blocked || !visible() || !restoreCurrentPlayer()) return;
        if (info.acknowledge && !s.body.querySelector('[type=checkbox]')?.checked) return;
        busy = true;
        for (const ctl of s.body.querySelectorAll('button,input')) ctl.disabled = true;
        try {
          await restorePlayerBackup(backup,{device,storage,owner:playerId,review:info,stillOpen:visible});
          if (backup.personal) { location.reload(); return; }
          s.close('answered');
          displayPage();
          if (recovery?.available().length || recovery?.metadataAvailable()) openEarlierRounds();
          else toast('These earlier rounds have already been recovered.');
        } catch (error) {
          busy = false;
          if (!visible()) return;
          const warning = s.body.querySelector('#restoreError');
          warning.textContent = error?.name === 'QuotaExceededError' ? 'Storage full. Free up space and choose the file again.' : error?.message || 'Could not restore the backup.';
          warning.hidden = false;
          b.remove();
          for (const ctl of s.body.querySelectorAll('button,input[type=file]')) ctl.disabled = false;
          s.body.querySelector('[data-act=cancel]').focus();
        }
      }});
    review.body.append(input);
    const agree = review.body.querySelector('[type=checkbox]');
    if (agree) agree.onchange = () => { review.body.querySelector('[data-act=replace]').disabled = !agree.checked; };
    review.body.querySelector('h2').focus({preventScroll:true});
  };
}

// ---- GPS ----
$('hudLocation').addEventListener('click', () => {
  if ($('hudLocation').dataset.action === 'placetee' && canMoveRoundTee()) openRoundTeeEditor($('hudLocation'));
  else enableGPS();
});
// The tab retains at most one recent, hole-relative point for display.
// It cannot create a shot, recommend a club or confirm a drop.
let rememberedFix44;
function fixScope64(s,last,from){
  return s.tracking ? [s.tee,last?.id||'start',last?.pos||from] : s.tee;
}
// A closed tab loses its last fix. Keep only the fact that play moved away
// from this start, never the point, distance, time or club. The store is
// player-scoped and separate from the scorecard and its backup. A new
// round, a different tee or a different stroke cannot inherit this flag.
const recoveryKey70 = hole => 'roscommon.awaiting-ball.v1.'+hole;
function awayOnResume70(id,hole,tee,shot,liveAway) {
  const key=recoveryKey70(hole), scope=JSON.stringify([id,tee,shot??null]);
  try {
    const saved=storage.getItem(key);
    if(liveAway===null)return saved===scope;
    if(liveAway && saved!==scope)storage.setItem(key,scope);
    if(!liveAway && saved===scope)storage.removeItem(key);
  } catch {} // The current tab still has scoreFix44 if storage is unavailable.
  return liveAway===true;
}
function forgetRoundRecovery70(id,holes=HOLE_NUMBERS) {
  for(const hole of holes){
    const key=recoveryKey70(hole);
    try {
      const saved=storage.getItem(key);
      if(saved && JSON.parse(saved)?.[0]===id)storage.removeItem(key);
    } catch {}
  }
}
function resetBallRecovery70(id,hole){
  forgetRoundRecovery70(id,[hole]);
  scoreFix44(null,null,null,null,true);
}
function scoreFix44(id,hole,tee,fix,clear=false) {
  const key='roscommon.last-fix.44', tag=JSON.stringify([id,hole,tee]), now=Date.now();
  if (typeof rememberedFix44==='undefined') {
    try { rememberedFix44=JSON.parse(session?.getItem(key)||'null'); } catch { rememberedFix44=null; }
  }
  let m=rememberedFix44;
  if(clear && !m)return null;
  // Stopping GPS removes the coordinates immediately. Keep only the fact
  // that this hole or stroke is in progress, even after a page reload.
  if(clear==='stop' && m && (id===null || tag===m.tag) && Number.isFinite(m.time) && m.time<=now) {
    if(!m.expired){
      rememberedFix44={tag:m.tag,time:m.time,expired:true};
      try { session?.setItem(key,JSON.stringify(rememberedFix44)); } catch {}
    }
    return rememberedFix44;
  }
  if (clear || m && (m.tag!==tag || !Number.isFinite(m.time) || m.time>now || (!m.expired && !validPos(m.point)))) {
    m=rememberedFix44=null;
    try { session?.removeItem(key); } catch {}
  }
  if (fix && !clear && (m?.time!==fix.time || m?.tag!==tag)) {
    m=rememberedFix44={tag,time:fix.time,point:{...fix.point}};
    try { session?.setItem(key,JSON.stringify(m)); } catch {}
  }
  if (!m) return null;
  if (now-m.time<WEAK_AFTER_MS) return m;
  if (m.expired) return m;
  rememberedFix44={tag,time:m.time,expired:true};
  // Drop the coordinate but retain the waiting state through another reload.
  try { session?.setItem(key,JSON.stringify(rememberedFix44)); } catch {}
  return rememberedFix44;
}
// The map, Big numbers and pin sheet share this hole- and stroke-scoped
// measurement, even when the map is hidden or the app has just reopened.
function courseFix78(roundId,holeId,s,h,from,nextBall) {
  // Looking at a different hole must never change the playing hole's fix.
  const looking=!!previewSession || preview();
  const fix=gps.state, coords=fix?.point;
  const ok=fix?.watching && fix.status==='ready' && validPos(coords) && !previousGreenForFix(fix) && !farOff(fix) && !awayFromHole(fix) && Number.isFinite(fix.accuracy) && fix.accuracy<=GOOD_M && fix.timestamp>0 && Date.now()-fix.timestamp<30000 && (!resumeAt||fix.timestamp>=resumeAt-FRESH_MS);
  const last=h.shots.at(-1), age=fix?.timestamp?Date.now()-fix.timestamp:Infinity;
  // Follow the phone beyond the start buffer even before the golfer logs a
  // drive. Keep measurement separate from permission to log a stroke.
  const fresh=!!(ok && age>=0 && age<15000);
  const stopped=gpsStoppedByGolfer || fix?.status==='denied' || geoPermission==='denied';
  const following=s.tracking && !looking && !holeDone(h) && !last?.end && !last?.penalty &&
    !(nextBall ? nextBall() : round.provisional?.()?.status==='pending');
  const outsideStart=fresh && !within(last?.pos||from,coords,
    last ? holdRadius(last,fix) : Math.max(25,3*fix.accuracy));
  // 45.12.83: a golfer level with or behind the tee has not hit a drive.
  // Back tees, a second teeing ground or moved markers sit there, so no
  // missed tee shot is offered until the phone is nearer the green than the tee.
  const teeToGreen=!last && outsideStart ? metresBetween(n(),from,data().green) : null;
  const hereToGreen=teeToGreen!==null ? metresBetween(n(),coords,data().green) : null;
  const moved=outsideStart && !(teeToGreen!==null && hereToGreen!==null && hereToGreen>=teeToGreen-10);
  const away=!!(following && moved);
  // Scope recovery to the current shot. A completed landing, a relief
  // decision, going back to the tee or changing holes supersedes it.
  const scope=fixScope64(s,last,from);
  const recent=looking?null:scoreFix44(roundId,holeId,scope,
    fresh&&(!s.tracking||away)?{point:coords,time:fix.timestamp}:null,
    s.tracking&&(!following || fresh&&!away) ? true : stopped&&!fresh ? 'stop' : false);
  const manualBall=!s.tracking && manual[holeId] && validPos(positions[holeId]) ? positions[holeId] : null;
  const lastScoreFix=!fresh && !manualBall && recent?.point;
  // A fresh start and a missed drive can both have an empty shot log.
  // Only trust a good, on-hole fix outside the normal drift buffer.
  // An existing manual placement, saved landing or relief takes priority.
  const inProgress=!looking && !phonePreview && !testCase && isCourse() && !holeDone(h) &&
    (!s.tracking || following) && awayOnResume70(roundId,holeId,s.tee,last?.id,fresh?moved:null);
  const expired=!fresh && !lastScoreFix && !manualBall && (!!recent?.expired || inProgress);
  // Before the first fix, measure the hole from today's tee. No stroke
  // is inferred. A score-only player may be down the hole with zero shots.
  const teePlan=!looking && !fresh && !recent && !expired && !manualBall && !last && !holeDone(h);
  const catchUp=!!(following && !last && (away||lastScoreFix||expired));
  return {fix,coords,last,from,fresh,stopped,following,away,recent,manualBall,lastScoreFix,expired,teePlan,catchUp};
}
async function autoStartGPS() {
  if (testCase || document.hidden || playerSuspended) return;
  if (phonePreview) { if(route === 'play' && !gps.state.watching) gps.start(phonePreview); return; }
  if (!book.current) return;
  // A location check can opt this tab back in for the selected live round only.
  // Never import a position from the check or override any saved ball or shot.
  if (route === 'play' && isCourse() && !book.isEditing && !preview() && !previewSession) {
    try {
      const key = 'roscommon.gps-once.81', raw = sessionStorage.getItem(key);
      if (raw) {
        sessionStorage.removeItem(key);
        const choice = JSON.parse(raw), elapsed = Date.now() - choice.at;
        if (choice.player === playerId && choice.round === book.current.id &&
            book.active?.id === choice.round && elapsed >= 0 && elapsed < 180000) {
          gpsStoppedByGolfer = false;
          if (prefs.gpsOff === choice.round) savePrefs({gpsOff:null});
          if (!gps.state.watching) gps.start(book.current.state.hole);
          return;
        }
      }
    } catch { /* Continue with the normal permission check. */ }
  }
  // If the golfer turned GPS off, it stays off until he turns it on again.
  // GPS he turned off stays off for that round, through a reload too.
  if (prefs.gpsOff && prefs.gpsOff === book.current.id) gpsStoppedByGolfer = true;
  if (route !== 'play' || !isCourse() || book.isEditing || preview() || gpsStoppedByGolfer) return;
  const generation = wakeGeneration, roundId = book.current.id;
  let state = 'unknown';
  try { state = (await navigator.permissions.query({name: 'geolocation'})).state; } catch {}
  if (document.hidden || playerSuspended || generation !== wakeGeneration || book.current?.id !== roundId) return;
  geoPermission = state;
  if (route==='play' && book.current && isCourse() && !book.isEditing && !preview() && !gpsStoppedByGolfer && !gps.state.watching) {
    const active=book.current, s=active.state, shots=round.hole().shots;
    const scope=fixScope64(s,shots.at(-1),roundTeeStart()||shots[0]?.pos||teeReference(s.hole,s.tee).point);
    const prior=scoreFix44(active.id,s.hole,scope,null,state==='denied'?'stop':false);
    if (state==='granted' || (state==='unknown' && prior && gps.state.status!=='denied')) gps.start(active.state.hole);
  }
  if (route === 'play' && book.current) render();
}
function locationBarrier() {
  if (phonePreview) return '';
  try {
    const policy = document.permissionsPolicy || document.featurePolicy;
    if (policy?.allowsFeature && !policy.allowsFeature('geolocation')) return 'policy';
    if (!window.isSecureContext || !navigator.geolocation?.watchPosition) return 'unavailable';
  } catch { return 'unavailable'; }
  if (gps.state.status === 'denied' || geoPermission === 'denied') return 'denied';
  return '';
}
let gpsRetryCount = 0;
function openLocationHelp(message = '') {
  if (sheetOpen() === 'gps-help') {
    const status = sheetLayer().querySelector('[data-gps-status]');
    if (message && status) status.textContent = (gpsRetryCount ? 'Try ' + gpsRetryCount + ' · ' : '') + message;
    return;
  }
  const reason = locationBarrier();
  const trackerUrl = './';
  const inViewer = window.self !== window.top;
  gpsRetryCount = 0;
  const intro = reason === 'policy' || reason === 'unavailable'
    ? 'GPS is unavailable in this view. Place your ball here or open the tracker in a browser.'
    : 'Location is blocked for this site. Allow it, then try again.';
  const tracking = round.state.tracking;
  const placement = !tracking ? 'Place your ball to measure from it. Your score stays the same.'
    : 'You can play on without it. Track each shot, then tap the map where the ball finished.';
  const help = openSheet({name:'gps-help', label:'GPS', scrim:true,
    html:'<div class="sheet-head"><h2 class="sheet-title">GPS</h2><button type="button" class="sheet-x" data-act="close" aria-label="Close">' + icon('close') + '</button></div>' +
      '<p class="sheet-text gps-reason" role="status" data-gps-status>' + esc(message || intro) + '</p>' +
      '<p class="sheet-text">' + placement + '</p>' +
      (tracking ? '<div class="stack"><button class="btn btn-main wide" data-act="retry">Try again</button></div>' :
        '<div class="pair"><button class="btn btn-line" data-act="place">Place ball</button><button class="btn btn-main" data-act="retry">Try again</button></div>') +
      '<details class="gps-guide" open><summary>How to allow location</summary>' +
      '<p><b>Android · Chrome</b><br>Tap the site controls beside the address, then Permissions › Location › Allow.</p>' +
      '<p><b>iPhone · Safari</b><br>In the page menu, open Website Settings and allow Location.</p>' +
      '<p>If needed, check location access for your browser in your phone settings.</p></details>' +
      (inViewer ? '<a class="link" href="' + trackerUrl + '" target="_blank" rel="noopener">Open tracker in browser</a><p class="muted small">Keep this round in the browser where you started it.</p>' : ''),
    onClick(act, button, sheet) {
      if (act === 'retry') { gpsRetryCount++; enableGPS(true); }
      else if (act === 'place') {
        gpsRequest = null;
        const frame = window.roscommonFirst;
        if (frame?.active() && frame.canPlaceHere?.()) {
          sheet.close();
          frame.placeHere();
        } else beginPlace();
      }
      else if (act === 'close') sheet.close();
    },
    onClose() { gpsRequest = null; gpsRetryCount = 0; }
  });
  help.body.querySelector('[data-act=close]').focus({preventScroll:true});
  syncSheet();
}
function enableGPS(retry = false) {
  if (book.isEditing || preview() || !isCourse()) return;
  const barrier = locationBarrier();
  if (barrier && (!retry || barrier !== 'denied')) {
    openLocationHelp(retry ? 'GPS is still unavailable in this view. Open the tracker in your browser or place your ball.' : '');
    return;
  }
  if (retry && gps.state.watching) gps.stop();
  gpsRequest = {roundId:book.current.id, hole:n()};
  geoPermission = 'unknown';
  if (sheetOpen() === 'gps-help') openLocationHelp('Finding your position…');
  gpsStoppedByGolfer = false;
  if (prefs.gpsOff) savePrefs({gpsOff: null});
  gps.start(n());
  // A current fix or immediate failure might not publish another location event.
  if (gpsRequest && (['ready','outside'].includes(gps.state.status) ||
    (gps.state.status === 'unavailable' && !gps.state.watching))) updateRequestedGps();
  render();
}
function updateRequestedGps() {
  const {status, watching} = gps.state;
  const requesting = gpsRequest?.roundId === book.current.id && gpsRequest.hole === n();
  const helping = sheetOpen() === 'gps-help';
  if (sheetOpen() === 'settings') {
    const settings = sheetLayer();
    for (const button of settings.querySelectorAll('[data-act^="gps:"]'))
      button.setAttribute('aria-pressed', String(button.dataset.act === (watching ? 'gps:on' : 'gps:off')));
  }
  if (status === 'ready' || status === 'outside') {
    geoPermission = 'granted';
    // A temporary Score only placement is superseded by a recovered fix
    // on this hole. A tracked ball remains under the golfer's control.
    const fix=gps.state,age=Date.now()-fix.timestamp;
    const recovered=!round.state.tracking && watching && status==='ready' && validPos(fix.point) &&
      fix.accuracy<=GOOD_M && age>=0 && age<15000 && !awayFromHole(fix) && (!resumeAt||fix.timestamp>=resumeAt-FRESH_MS);
    if ((requesting || recovered) && manual[n()] && !farOff(fix) && !previousGreenForFix(fix)) {
      manual[n()] = false; placedUsed.delete(n()); manualHeld.delete(n());
      // The manual measurement and its Undo expire together. Other strips
      // (a saved score, a shot or a correction) still belong to the golfer.
      if (!round.state.tracking) {
        if (strip.kind === 'ball-placed' && barHole === n()) {
          hideBar();
          $('undoBar').replaceChildren();
        }
        const status = $('shotLandingStatus');
        if (status.textContent.startsWith('Ball placed.')) status.textContent = 'GPS location restored.';
      }
      savePrefs();
    }
    gpsRequest = null;
    if (helping) closeSheet();
  } else if (status === 'denied' || status === 'unavailable') {
    if (status === 'denied') geoPermission = 'denied';
    gpsRequest = null;
    if (helping || (requesting && !pending && (!sheetOpen() || sheetOpen() === 'settings' || sheetOpen() === 'gps-quick'))) {
      openLocationHelp(status === 'denied' ? (helping && gpsRetryCount
        ? 'Location is still blocked. Allow location in your browser before retrying.'
        : 'Location is blocked. You can keep playing without GPS.') :
        'Your phone couldn’t get a position. Check that Location is on, then try again.');
    }
  } else if (helping && (status === 'inaccurate' || status === 'stale')) {
    openLocationHelp('GPS is on. Waiting for a more accurate position…');
  }
}
function wakeGPS() {
  if (phonePreview) { if (route === 'play') { if (!gps.state.watching) gps.start(phonePreview); else previewLocation.emit(); } return; }
  if (document.hidden || !book.current || book.isEditing || previewSession) return;
  if (route === 'play' && gps.state.watching) { resumeAt = Date.now(); const hole = book.current.state.hole; gps.stop(); gps.start(hole); render(); }
  else if (route === 'play') autoStartGPS();
}
setInterval(checkTeeDetection, 1000);
document.addEventListener('visibilitychange', checkTeeDetection);
function onGps() {
  queueMicrotask(checkTeeDetection);
  if (playerSuspended || previewSession) return;
  if (route === 'play' && book.current) {
    if (isCourse() && !preview() && !book.isEditing) updateRequestedGps();
    else gpsRequest = null;
    render();
  }
}
// Each second the bar is brought up to date. When the signal changes state the map and its card follow at once.
setInterval(() => { if (route !== 'play' || document.hidden || !isCourse() || book.isEditing) return; const sig = signal(); if (sig.kind + (sig.point ? 1 : 0) !== lastSigKey || walkKey() !== lastWalkKey) render();
  else {
    renderHud(sig);
    // Let the last known position age out even when no further fix arrives.
    if ((!round.state.tracking || (rememberedFix44 && !rememberedFix44.expired)) &&
        !previewSession && window.roscommonFirst?.active()) window.roscommonFirst.refresh?.();
  } }, 1000);

// ---- Pages ----
// Getting around. Home is always at the bottom of the history. A tab is one level up from Home, a page under it one more.
// Android back goes up a level: a sheet first, then the page, then Home. It never lands on a preview, and from Home it leaves the app.
const levelOf = path => {
  if(path.startsWith('elite/'))return 4;
  const p = path.split('?')[0].split('/').filter(Boolean);
  if (!p.length || p[0] === 'home') return 0;
  if (p[0] === 'setup') return 1;
  // Release 3: Make it yours opens from the profile sheet on any page and sits one above it; the course list is a page
  // under Home, a hole's yardage-book page one more.
  if (p[0] === 'settings') return 2;
  if (p[0] === 'bag' && p[1] === 'gapping') return 2;
  if (p[0] === 'bag' && p[1] === 'accuracy' && ['fromgap','fromclub'].includes(p[3])) return 4;
  if (p[0] === 'stats' || p[0] === 'sample-stats') {
    const sample = p[0] === 'sample-stats' ? 1 : 0;
    if (['clubs', 'irons', 'gapping'].includes(p[1])) return 2 + sample;
    if (p[1] === 'approach') return (p[2] ? 5 : 4) + sample;
    if (p[1] === 'gain-zone') return (p[2] ? 3 : 2) + sample;
    if (p[1] === 'how') return 3 + sample;
    if (p[1] === 'gained' && p[2]) return 3 + sample;
    return p.length + sample;
  }
  // 45.12.58: the pages of a round sit on top of it, so the phone's Back returns to the round and not to the list.
  if (p[0] === 'round') return !p[2] || p[2] === 'saved' ? 2 : p[2] === 'replay' && !p[4] ? 4 : 3;
  return Math.min(4, p.length);
};
const navState = () => (history.state && Number.isInteger(history.state.above)) ? history.state : {above: 0, level: 0};
let pendingNav = null;
// Back on Home with a sheet open closes the sheet: opening a sheet there leaves one step in the history to take back.
let ignorePop = false;
function guardSheet() {
  $('savedScoreStatus').textContent = '';
  if (route === 'home' && sheetOpen() && !history.state?.guard) history.pushState({above: 0, level: 0, guard: true}, '', location.hash || '#home');
}
function unguardSheet() {
  // A moment later, so a sheet that closed because a page is opening hands its step to that page instead.
  setTimeout(() => { if (history.state?.guard && !sheetOpen()) { ignorePop = true; history.back(); } }, 0);
}
function go(path, {replace = false} = {}) {
  // Leaving Home from a sheet: the sheet's step becomes the new page, so Back still goes Home in one.
  if (history.state?.guard && levelOf(path) > 0) { history.replaceState({above: 1, level: levelOf(path)}, '', '#' + path); displayPage(); return; }
  const cur = navState(), level = levelOf(path);
  if (level === 0) {
    if (!replace && cur.above > 0) { pendingNav = {path: 'home'}; history.go(-cur.above); return; }
    pendingNav = null;
    history.replaceState({above: 0, level: 0}, '', '#home'); displayPage(); return;
  }
  if(path.startsWith('elite/') && !replace){
    if(location.hash==='#'+path)return;
    const same=route==='elite'&&routeArg[2]===path.split('/')[2];
    history[same?'replaceState':'pushState']({above:cur.above+(same?0:1),level},'', '#'+path);
    displayPage();return;
  }
  // A page opened from inside the round (Gapping from the bag) sits on top of it: Back returns to the round (2.29.4).
  if (route === 'play' && path !== 'play' && !replace) { history.pushState({above: cur.above + 1, level: Math.max(level, cur.level + 1)}, '', '#' + path); displayPage(); return; }
  // A round opened from a page of stats sits on top of it, so Back returns to that page.
  if (route === 'stats' && cur.level > 1 && path.startsWith('round/') && !replace) { history.pushState({above: cur.above + 1, level: cur.level + 1}, '', '#' + path); displayPage(); return; }
  // A tab from a page deep under another tab: back to one level above Home first, then swap.
  if (level === 1 && cur.above > 1 && !replace) { pendingNav = {path}; history.go(-(cur.above - 1)); return; }
  // The page it was opened from is the step below: take that step back, and leave no second copy of it.
  if (!replace && level < cur.level && cur.from === path) { history.back(); return; }
  // A sample can open on top of the golfer's Gain Zone and then drill down into a hole.
  // Keep the exact return entry, including whether it came from Home or Stats.
  const zoneEntry = path.startsWith('sample-stats/gain-zone')
    ? (shownNav?.path === 'stats/gain-zone' ? cur.above : cur.zoneEntry) : undefined;
  const sampleReturn = Number.isInteger(zoneEntry) ? {zoneEntry} : {};
  if (replace || level <= cur.level) history.replaceState({above: Math.max(cur.above, 1), level, ...sampleReturn, ...(level === cur.level && cur.from ? {from: cur.from} : {})}, '', '#' + path);
  else {
    // Keep the opener on the history entry, including while a Gain Zone hole is open.
    const remember = path.startsWith('round/') || path.startsWith('stats/gain-zone');
    history.pushState({above: cur.above + 1, level, ...sampleReturn, ...(remember && shownNav?.path ? {from: shownNav.path} : {})}, '', '#' + path);
  }
  displayPage();
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !e.defaultPrevented && shotReviewBack()) e.preventDefault();
});
let shownNav = null;
window.addEventListener('popstate', () => {
  if (ignorePop) { ignorePop = false; return; }
  if (route === 'home' && sheetOpen() && !history.state?.guard) { closeSheet('dismiss'); for (const d of document.querySelectorAll('dialog[open]')) d.close(); return; }
  if (pendingNav) {
    const {path,after}=pendingNav;
    pendingNav=null;
    if (path==='home') history.replaceState({above:0,level:0},'', '#home');
    else if (!after || location.hash!=='#'+path) history.replaceState({above:1,level:levelOf(path)},'', '#'+path);
    displayPage();
    after?.();
    return;
  }
  const st = history.state, ours = !!st && Number.isInteger(st.above);
  // The putting sheet owns the working count, lengths and corrected score.
  // Exit just the inner view and leave the underlying hole's history alone.
  if (ours && shownNav && st.above < shownNav.state.above) {
    const lengthDialog = document.querySelector('dialog.pl-dialog[open]');
    const discard = document.querySelector('dialog.pt-discard[open]');
    if (lengthDialog || discard) {
      history.pushState(shownNav.state, '', '#' + shownNav.path);
      if (lengthDialog) lengthDialog.puttBack();
      else discard.close();
      return;
    }
  }
  // Restore the saved URL before closing. A redraw after a write must read the
  // correct round, not the Home or Rounds URL the browser has just popped to.
  if (ours && shownNav && st.above < shownNav.state.above && sheetOpen() === 'saved-card') {
    history.pushState(shownNav.state, '', '#' + shownNav.path);
    sheetLayer().querySelector('[data-act="close"]').click();
    return;
  }
  // The map's dialogs live in an open shadow root outside document.querySelector.
  const mapDialog = route === 'play' && $('first43')?.shadowRoot?.querySelector('dialog[open]');
  if (mapDialog && ours && shownNav && st.above < shownNav.state.above) {
    mapDialog.close();
    history.pushState(shownNav.state, '', '#' + shownNav.path);
    return;
  }
  if (ours && shownNav && st.above < shownNav.state.above && (sheets.backFromNested() || backToFirstGreen())) {
    history.pushState(shownNav.state, '', '#' + shownNav.path);
    return;
  }
  if (ours && shownNav && st.above < shownNav.state.above && shotReviewBack()) {
    history.pushState(shownNav.state, '', '#' + shownNav.path); return;
  }
  if (savedFirstReview && ours && shownNav && st.above < shownNav.state.above) {
    if (document.querySelector('dialog[open]') || isShotPlacement()) {
      history.pushState(shownNav.state, '', '#' + shownNav.path);
      if (isShotPlacement()) finishShotPlacement();
      else sheets.close();
      return;
    }
    displayPage(); return;
  }
  // A putting sheet may handle Back itself, including opening its discard
  // question. Do not blanket-close dialogs opened by that action.
  if (ours && shownNav && st.above < shownNav.state.above && !document.querySelector('dialog[open]') &&
      sheetLayer()?.matches('.pt-strip-sheet, .ge-quick')) {
    history.pushState(shownNav.state, '', '#' + shownNav.path);
    closeSheet('dismiss');
    return;
  }
  // Back with a sheet open closes the sheet and stays on the page. Only a real step back counts, not an address typed or followed.
  if (ours && shownNav && st.above < shownNav.state.above && (sheetOpen() || document.querySelector('dialog[open]'))) { closeSheet('dismiss'); sheets.close(); for (const d of document.querySelectorAll('dialog[open]')) d.close(); history.pushState(shownNav.state, '', '#' + shownNav.path); return; }
  // 45.12.50: Back closes whatever is open over the hole (Views, Compare, Landing, Green, Shots, a zoomed map or a map
  // tool) before it leaves the hole.
  if (ours && shownNav && st.above < shownNav.state.above && route === 'play') {
    let closed = false;
    if (mapTask91) { closeMapTask91(); closed = true; }
    else if (document.body.hasAttribute('data-first43')) {
      try { closed = window.roscommonFirst?.closeTop?.() === true; } catch (e) { console.error(e); }
    }
    if (closed) { history.pushState(shownNav.state, '', '#' + shownNav.path); return; }
  }
  if (ours && shownNav && st.above < shownNav.state.above && route === 'play' && isShotPlacement()) {
    finishShotPlacement();
    history.pushState(shownNav.state, '', '#' + shownNav.path);
    return;
  }
  if (ours && shownNav && st.above < shownNav.state.above && route === 'play' && (pending?.type === 'viewpoint' || firstCamera.startsWith('model-'))) {
    if (pending?.type === 'viewpoint') cancelViewpoint();
    else { leaveModel(); $(firstView().startsWith('lidar') ? 'quick3d' : 'quickPlan').focus({preventScroll:true}); }
    history.pushState(shownNav.state, '', '#' + shownNav.path);
    return;
  }
  // Then a zoomed map goes back to the whole hole before Back leaves the round.
  if (ours && shownNav && st.above < shownNav.state.above && route === 'play' && !previewSession && zoomLevel($('courseMap')) > 1) { wholeHole(200); history.pushState(shownNav.state, '', '#' + shownNav.path); return; }
  if (!ours) { const path = location.hash.slice(1) || 'home'; history.replaceState(levelOf(path) ? {above: (shownNav?.state.above ?? 0) + 1, level: levelOf(path)} : {above: 0, level: 0}, '', '#' + path); }
  displayPage();
});
const setPref = (key, value) => { savePrefs({[key]: value}); displayPage(); };
const previewBar = document.createElement('nav');
previewBar.id = 'previewBar';
previewBar.className = 'bar';
previewBar.hidden = true;
// Release 3 item 15 (J10-7, D17): in look mode during a round the bar is a dock: Home · Shots (greyed: shots belong to the
// hole you are playing) · the gold "Back to / The 3rd" · Card (returns to the playing hole and opens its card). The
// planner (no round in play) keeps the single button. #previewReturn keeps its id and handler.
previewBar.innerHTML = '<button type="button" class="bar-item look-item" id="lookHome" hidden><i>' + icon('home') + '</i><span>Home</span></button>' +
  '<button type="button" class="bar-item look-item" id="lookShots" aria-disabled="true" hidden><i><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="18.5" r="2"/><circle cx="12" cy="11.5" r="2"/><circle cx="19" cy="5" r="2"/><path d="m6.5 17 4-4m3-3 4-3.5"/></svg></i><span>Shots</span></button>' +
  '<button type="button" class="btn btn-gold wide" id="previewReturn"></button>' +
  '<button type="button" class="bar-item look-item" id="lookCard" hidden><i>' + icon('card') + '</i><span>Card</span></button>';
$('roundBar').after(previewBar);
$('previewReturn').onclick = () => inPlay() ? returnToRound43() : go('home', {replace:true});
$('lookHome').onclick = () => go('home');
$('lookShots').onclick = () => {};
// Going to play first closes the preview (setHolePreview), so the card can only open on the playing hole's instance.
$('lookCard').onclick = () => {
  if (!inPlay()) return;
  returnToRound43(()=>openCard(n(), $('cardBtn'), null, {view:'page'}));
};
const lookBand = document.createElement('div');
lookBand.id = 'lookBand';
lookBand.className = 'look-band';
lookBand.setAttribute('role', 'status');
lookBand.hidden = true;
lookBand.innerHTML = '<span id="lookBandText"></span><button type="button" id="lookPlay" class="look-play">Play this hole</button>';
$('hud').after(lookBand);
$('lookPlay').onclick = () => playLookedHole();

function setHolePreview(hole) {
  const open = HOLE_NUMBERS.includes(hole);
  if (previewSession && previewSession.hole !== hole) {
    clearTarget();
    dragging = false;
    syncModel('', true);
    wholeHole();
    book.closeHolePreview();
    ({prefs, view, firstCamera, returnCamera, groundView, lastGood} = previewSession);
    previewSession = null;
    selectedId = null;
  }
  if (open && !previewSession) {
    previewSession = {hole, prefs, view, firstCamera, returnCamera, groundView, lastGood};
    editingId = null;
    book.openHolePreview(hole, previewScorecard());
    forecastAttempts.delete(book.current.id);
    view = 'map';
    firstCamera = returnCamera = 'overview';
    groundView = null;
    loadPositions();
    wholeHole();
  }
  const label = open ? 'Plan Hole ' + hole : 'Hole planner';
  previewBar.setAttribute('aria-label', label);
  document.body.dataset.preview = String(open);
  previewBar.hidden = !open;
  $('roundBar').hidden = open;
  $('playPage').setAttribute('aria-label', open ? label : 'The hole in play');
  $('holeBtn').setAttribute('aria-label', open ? 'Choose a hole to plan' : 'Go to a hole');
  const yardages = $('hudNums');
  yardages.setAttribute('role', open ? 'group' : 'button');
  yardages.setAttribute('aria-label', open ? 'Distances from the ' + teeName(book.current.state.tee || 'white') + ' tee reference' : "Distances to the green. Tap to set today's pin");
  if (open) {
    yardages.removeAttribute('aria-expanded');
    yardages.removeAttribute('tabindex');
    $('previewReturn').textContent = inPlay() ? 'Back to the ' + ordinal(book.active.state.hole) : 'Return home';
  } else yardages.tabIndex = 0;
  // Release 3 item 15 (J10-7): the look-mode dock, with the gold button on two lines ("Back to" over "The 3rd").
  const lookDock = open && inPlay();
  previewBar.classList.toggle('look-dock', lookDock);
  for (const id of ['lookHome', 'lookShots', 'lookCard']) $(id).hidden = !lookDock;
  if (lookDock) {
    const playing = ordinal(book.active.state.hole);
    $('previewReturn').innerHTML = actionLines('Back to', 'The ' + playing);
    $('previewReturn').setAttribute('aria-label', 'Back to the ' + playing);
    $('lookShots').setAttribute('aria-label', 'Shots, on the hole you are playing, the ' + playing);
  } else $('previewReturn').removeAttribute('aria-label');
  // Release 2 (J10-7): an ink band says this is look mode, with a quiet "Play this hole" (D11).
  const looking = open && inPlay();
  lookBand.hidden = !looking;
  document.body.dataset.looking = String(looking);
  document.body.dataset.lookingComp = String(looking && book.active.state.mode === 'distances');
  if (looking) {
    $('lookPlay').textContent = enhancedHole43(hole) && holeDone(book.active.state.holes[hole]) ? 'Review '+ordinal(hole) : 'Play this hole';
    $('lookBandText').textContent = 'Looking at the ' + ordinal(hole) + ' · You are playing the ' + ordinal(book.active.state.hole);
    previewBar.setAttribute('aria-label', 'Looking at the ' + ordinal(hole));
    $('playPage').setAttribute('aria-label', 'Looking at the ' + ordinal(hole) + '. Nothing is recorded here.');
    $('holeBtn').setAttribute('aria-label', 'Go to a hole');
  }
}
// ---- Release 3 page contexts (release3-plan 5a). The pages are other packages' modules; these hand them what they show. ----
// Back from a page opened on top of another: one step back in the history when there is one, else the named page.
function leavePage(fallback = 'home') { if (navState().above > 0) history.back(); else go(fallback, {replace:true}); }
// Release 45.12.49 (#4): Screen Wake Lock while actively playing a hole (#play).
let wakeSentinel = null;
const canWakeLock = () => !!(globalThis.navigator && 'wakeLock' in navigator && typeof navigator.wakeLock?.request === 'function');
async function syncWakeLock() {
  const want = route === 'play' && !document.hidden && prefs.keepAwake !== false && canWakeLock();
  if (want) {
    if (wakeSentinel) return;
    try {
      const s = await navigator.wakeLock.request('screen');
      if (route !== 'play' || document.hidden || prefs.keepAwake === false) { s?.release?.().catch(() => {}); return; }
      wakeSentinel = s;
      s?.addEventListener?.('release', () => { if (wakeSentinel === s) wakeSentinel = null; });
    } catch { wakeSentinel = null; }
  } else if (wakeSentinel) {
    const s = wakeSentinel;
    wakeSentinel = null;
    try { await s.release(); } catch {}
  }
}
document.addEventListener('visibilitychange', () => { syncWakeLock(); });

// Item 1 (J8-1). Text size and look are the phone's (play/looks.js); the switches are the golfer's prefs.
function settingsCtx() {
  const defaultRangefinder = prefs.defaultRangefinder === true;
  return {textSize:readTextSize(), look:readLook(), sayIt:prefs.sayIt === true, buzz:prefs.buzz === true,
    hand:prefs.hand === 'left' ? 'left' : 'right', wetScreen:prefs.wetScreen === true,
    keepAwake:prefs.keepAwake !== false,
    can:{speak:canSpeak(), buzz:canBuzz(), zoom:zoomSupported(), wakeLock:canWakeLock()},
    defaultRangefinder,
    // 42.0.6: the golfer's unit, for the look preview's distance ("327 yd" or "299 m").
    unit:unit === 'm' ? 'm' : 'yd',
    // set(key, value) stores at once and returns the fresh ctx; the page redraws itself from it.
    set:(key, value) => { setSetting(key, value); return settingsCtx(); },
    back:() => leavePage('home')};
}
// key: 'textSize' ('standard'|'large'|'largest'), 'look' ('daylight'|'sun'|'dusk'), 'hand' ('left'|'right'),
// 'sayIt' | 'buzz' | 'wetScreen' (true = explicitly on; absent/false = off) | 'keepAwake' (on unless false: 45.12.50).
function setSetting(key, value) {
  const on = value === true || value === 'on' || value === 'true';
  if (key === 'textSize') setTextSize(value);
  else if (key === 'look') setLook(value);
  else if (key === 'unit' && ['m','yd'].includes(value)) { unit = value; savePrefs(); }
  else if (key === 'defaultRangefinder') { rangefinderOpen = on; savePrefs({defaultRangefinder:on}); }
  else if (key === 'hand') savePrefs({hand:value === 'left' ? 'left' : undefined});
  else if (key === 'keepAwake') { savePrefs({keepAwake:on}); syncWakeLock(); }
  else if (['sayIt', 'buzz', 'wetScreen'].includes(key)) savePrefs({[key]:on ? true : undefined});
  else return false;
  refreshPlayMode();
  return true;
}
// Item 10 (J11-8, J2-3). The tee choice on the page is view-only; lengths come from tee-cards.js holeInfo in the module.
// Fly over is off while a competition round is in play (3D and flyover are off in competition).
function courseCtx(hole) {
  const setup = homeSetup(), competition = inPlay() && book.active?.state.mode === 'distances';
  return {hole, unit, tee:setup.tee || 'white', card:setup.card || null, entries:book.entries(), competition,
    isCompetitionActive:() => inPlay() && book.active?.state.mode === 'distances',
    canFly:!competition && !phonePreview, go,
    flyover:no => { if (!competition && HOLE_NUMBERS.includes(Number(no))) flyOverHole(Number(no)); },
    back:() => leavePage(hole ? 'course' : 'home')};
}
function flyOverHole(no) {
  go('preview/' + no);
  // The planner opens on the hole's plan; its View sheet's Fly over does the rest once the page is drawn.
  requestAnimationFrame(() => { if (previewSession?.hole === no) viewAction('flyover'); });
}
// Item 11 (J13-6). The finished round's shots that have no club, in play order, and the bag's families in bag order.
function clubsLaterCtx(id) {
  const entry = book.byId(id) || null, shots = [];
  if (entry?.finishedAt) for (const hole of HOLE_NUMBERS) {
    const list = entry.state?.holes?.[hole]?.shots || [];
    list.forEach((s, i) => {
      if (s.club && s.clubSource === 'confirmed') return;
      const suggested = s.clubSource === 'suggested' ? trackableClub(s.club) : null;
      const went = validPos(s.pos) && validPos(s.end) ? distanceYards(hole, s.pos, s.end) : null, usual = suggested ? usualTotal(suggested) : null;
      shots.push({suggested, far:Number.isFinite(went) && Number.isFinite(usual) && went > usual * 1.2 + 10, hole, shotId:s.id, number:shotStrokeNumber(list, i), lie:s.lie || null, pos:s.pos || null, end:s.end || null,
        yards:validPos(s.pos) && validPos(s.end) ? Math.round(distanceYards(hole, s.pos, s.end)) : null,
        penalty:!!s.penalty, drop:!!s.drop});
    });
  }
  return {entry, shots, unit, families:FAMILIES.map(f => ({name:familyWord(f), clubs:familyClubs(f)})).filter(f => f.clubs.length),
    on:(action, value) => clubsLaterAction(id, action, value)};
}
// on('save', [{hole, shotId, club}]) stores the clubs through the book (one write, refused while the round is in play),
// leaves the one-shot note for the Bag page and goes there. on('back') leaves the page.
function clubsLaterAction(id, action, value) {
  if (action === 'save') {
    const edits = (Array.isArray(value) ? value : []).filter(e => e && HOLE_NUMBERS.includes(Number(e.hole)) && e.shotId && e.club)
      .map(e => ({hole:Number(e.hole), shotId:e.shotId, club:e.club}));
    if (!edits.length) { leavePage('round/' + id); return true; }
    // B: 'saved' | 'unchanged' | 'changed' (refused: in play or moved on) | 'failed'.
    const res = book.editSavedShots?.(id, edits);
    if (!res || ['refused', 'failed', 'changed'].includes(res)) { toast('The clubs could not be saved. Nothing was changed.'); return false; }
    if (res === 'saved') { try { sessionStorage.setItem('roscommon.clubs-added.v1', JSON.stringify({id, at:Date.now(), clubs:edits.map(e => e.club)})); } catch {} }
    go('bag', {replace:true});
    return true;
  }
  if (action === 'back' || action === 'close') leavePage('round/' + id);
}
// Item 14 (D14): Home's "Bring it back". The book refuses while another round with progress is in play.
function bringBackRound() {
  const res = book.bringBack?.();
  if (inPlay() && res && !['refused', 'failed', 'changed'].includes(res)) { go('play'); toast('Round restored · Hole ' + n()); return; }
  toast(inPlay() ? 'Finish or end the round in play first.' : 'That round could not be brought back.');
  displayPage();
}
// The club the Caddie would hand over on a tee, for the Gain Zone pages. Null with the Caddie off, no carries or no plan.
function caddieTeeClub(hole, tee) {
  try {
    const carries = liveAdvice(prefs) ? adviceCarries() : [], from = teeReference(hole, tee)?.point;
    if (!carries.length || !from) return null;
    const plan = HOLES[hole].par === 3 ? caddie({hole, from, lie:'tee', carries, ref:caddieModel()}).club : teePlan({hole, from, carries, ref:caddieModel()})?.main;
    return plan?.name || null;
  } catch { return null; }
}
// What Improve works from. Home and the round's own pages name the same job.
// 45.12.98: the handicap he wants to play to, or null. Stats, Gain Zone and Improve all measure against the same one.
const targetNow = () => validTarget(prefs.goal);
const statsRef = () => ['tour', 'scratch'].includes(prefs.ref) ? prefs.ref : targetNow() === null ? 'h18' : targetRef(targetNow());
const targetTools = () => ({goal: targetNow(), targetTee: {name: teeName(homeSetup().tee), rating: teeRating(homeSetup().tee, homeSetup().card)},
  saveTarget: goal => { savePrefs({goal, ref: 'h18'}); displayPage(); }, useTarget: () => savePrefs({ref: 'h18'})});
const statsRange = () => ['5', '20', 'all'].includes(String(prefs.range)) ? String(prefs.range) : '5';
const improveCtx = () => ({storage, playerKey: draftOwner(playerProfile()), entries: book.entries(), range: statsRange(), goal: targetNow(), clubTotal, unit, handicap: handicapFor({startedAt: new Date().toISOString()})});
function renderStatsPage(root, parts, ctx) {
  ctx = {...ctx, unit, locked:competitionReviewLock20()};
  if (!ctx.sample && parts[1] === 'hole-replay') renderHoleReplay(root,{entries:book.entries(),go,unit,
    hole:Number(parts[2] || 1),tee:parts[3] || homeSetup().tee,
    locked:ctx.locked});
  // 45.12.55: Skill handicaps is the "plays like" column of Shots gained.
  else if (parts[1] === 'play-like') renderGained(root, {...ctx, part:null});
  else if (parts[1] === 'gain-zone') {
    // 45.12.55: no hole in the address is the page of finds; a hole is that hole's tee shots, from the tee given.
    renderGainZonePage(root, {...ctx, hole:Number(parts[2]) || null, pick:ctx.sample ? null : caddieTeeClub,
      fromHome:!ctx.sample && navState().from === 'home',
      tee:TEE_COLORS.includes(parts[3]) ? parts[3] : undefined,
      playedTee:ctx.sample ? undefined : homeSetup().tee,
      card:ctx.sample ? undefined : inPlay() ? (book.active.state.card || defaultCardForTee(book.active.state.tee || 'white')) : homeSetup().card});
  }
  else if (parts[1] === 'distances') {
    const stats = statsFor(ctx.book.entries(), ctx);
    const references = ctx.sample ? ctx.clubReferences : personalClubReferences(bag.clubs(), bagSeed());
    renderCalmDistances(root, {entries:ctx.book.entries(), patterns:ctx.sample ? clubPatterns(stats.shown, references, ctx.fullShot) : learnedProfile().patterns,
      unit, todayWeather:competitionInPlay(book.active) ? null : (inPlay() ? round.state.wind : null) || homeWeather,
      locked:ctx.locked,
      sample:!!ctx.sample, go:ctx.go, fullShot:ctx.fullShot, onExitSample:ctx.onExitSample});
  }
  else if (ctx.sample && parts[1] === 'sample-round') {
    const targetId = parts[2] || ctx.book.entries().at(-1)?.id;
    // Release 3 (r3-C A5): stats/sample-round/<id>/story/<k> is the sample round's story, card k.
    const subview = parts[3] === 'holes' ? 'holes' : parts[3] === 'replay' ? 'replay' : parts[3] === 'usual' ? 'usual' : parts[3] === 'story' ? 'story' : null;
    const holeNum = parts[3] === 'replay' ? Number(parts[4] || 10) : null;
    const card = parts[3] === 'story' ? Math.max(1, Number(parts[4]) || 1) : null;
    const sampleBook = {entries:() => ctx.book.entries(), byId:rid => ctx.book.entries().find(e => e.id === rid)};
    renderRoundStory(root, {sample:true, book:sampleBook, id:targetId, jobRound:facts => jobOfRound({storage:{getItem:() => null}, playerKey:'sample', entries:sampleBook.entries(), range:'all', clubTotal:ctx.clubTotal, unit}, facts), ref:ctx.ref, unit, clubTotal:ctx.clubTotal, subview, holeNum, card,
      setPref:ctx.setPref,
      go:(path, options) => {
        if (path === 'rounds') ctx.go('stats', options);
        else if (path.startsWith('round/')) ctx.go('stats/sample-round/' + path.slice(6), options);
        else ctx.go(path, options);
      }});
  }
  else if (parts[1] === 'gained') renderGained(root, {...ctx, part:['driving', 'approach', 'short', 'putting'].includes(parts[2]) ? parts[2] : null});
  else if (ctx.sample && parts[1] === 'gapping') {
    const stats = statsFor(ctx.book.entries(), ctx);
    renderSampleGaps(root, {...ctx, unit, mode:parts[2] === 'carry' ? 'carry' : 'playing',
      roundCount:stats.shown.length, patterns:clubPatterns(stats.shown, ctx.clubReferences, ctx.fullShot)});
  }
  else if (parts[1] === 'clubs' || parts[1] === 'irons') {
    let club = parts[1] === 'irons' ? '7i' : 'Driver';
    if (parts[2]) { try { club = decodeURIComponent(parts[2]); } catch {} }
    const stats = statsFor(ctx.book.entries(), ctx);
    const references = ctx.sample ? ctx.clubReferences : personalClubReferences(bag.clubs(), bagSeed());
    const requested = club.toLowerCase();
    const match = references.find(ref => [ref.name, ref.label, ...(ref.aliases || [])].some(name => name.toLowerCase() === requested));
    renderClubPattern(root, {...ctx, club:match?.name || club, roundCount:stats.shown.filter(r => r.source === 'course').length,
        availableRounds:stats.usingPractice ? 0 : stats.allRounds,
      patterns:clubPatterns(stats.shown, references, ctx.fullShot),
      selectClub:name => {
        ctx.go('stats/clubs/' + encodeURIComponent(name), {replace:true});
        root.scrollTop = 0;
      }});
  }
  else if (parts[1] === 'approach') renderApproach(root, {...ctx, band:/^[0-6]$/.test(parts[2] || '') ? Number(parts[2]) : null});
  else if (parts[1] === 'how') renderHow(root, ctx);
  else renderStats(root, ctx);
}

let sampleStatsData;
function renderSampleStats(root, parts, query) {
  if (!sampleStatsData) {
    const requested = location.hash;
    root.innerHTML = '<div class="page-body"><p role="status">Loading 20 sample rounds…</p></div>';
    import('./data/jamie-rounds.js?v=ux-r451317r1').then(data => {
      sampleStatsData = data;
      if (requested === location.hash) displayPage();
    }, () => {
      if (requested !== location.hash) return;
      root.innerHTML = '<div class="page-body"><p role="alert">Sample rounds could not load.</p><button class="btn btn-line" type="button">Try again</button></div>';
      root.querySelector('button').onclick = displayPage;
    });
    return;
  }
  const params = new URLSearchParams(query);
  const range = ['5', '20', 'all'].includes(params.get('range')) ? params.get('range') : '20';
  const goal = params.has('target') ? validTarget(Number(params.get('target'))) : null;
  const pickedRef = ['tour', 'scratch'].includes(params.get('ref')) ? params.get('ref') : 'h18', ref = pickedRef === 'h18' && goal !== null ? targetRef(goal) : pickedRef;
  const samplePath = (path, nextRange = range, nextRef = pickedRef, nextGoal = goal) => {
    const options = new URLSearchParams();
    if (nextRange !== '20') options.set('range', nextRange);
    if (nextRef !== 'h18') options.set('ref', nextRef);
    if (nextGoal !== null) options.set('target', nextGoal);
    return options.size ? path + '?' + options : path;
  };
  renderStatsPage(root, parts, {
    sample:true, range, ref, goal, targetTee:{name:'White', rating:teeRating('white', 'men')},
    saveTarget:next => go(samplePath(parts.join('/'), range, 'h18', next), {replace:true}), useTarget:() => {},
    book:{entries:() => sampleStatsData.jamieRounds}, ...sampleStatsData.jamieStatsClubs,
    handicap:entry => entry.playingHandicap,
    onExitSample:() => {
      if (parts[1] !== 'gain-zone') return go('stats');
      const {zoneEntry, above} = navState();
      if (Number.isInteger(zoneEntry) && zoneEntry < above) return history.go(zoneEntry - above);
      go('stats/gain-zone', {replace:true});
    },
    go:(path, options) => go(samplePath(path.replace(/^stats\b/, 'sample-stats')), options),
    setPref:(key,value) => go(samplePath(parts.join('/'), key === 'range' ? value : range, key === 'ref' ? value : pickedRef), {replace:true})
  });
}
import {renderElite,clearElite} from './elite.js?v=ux-r451317r1';
function savedDestination(id) {
  return 'round/' + id + '/saved';
}
function displayPage() {
  if (guest?.pending && location.hash !== '#setup/ready') { exitGuest(); return; }
  firstScreen();
  $('savedScoreStatus').textContent = '';
  pruneAcceptedAim();
  const hash = location.hash.slice(1);
  const [path, query] = hash.split('?');
  if (path !== 'play') cardBeforePin = null;
  // Keep the club slot even when empty. Older Gain Zone links used
  // elite/player/replay/<hole>//<id>, so collapsing it loses the round ID.
  const segments = path.replace(/^\/+/, '').split('/');
  const playerReview = segments[0] === 'elite' && segments[1] === 'player';
  const parts = playerReview ? segments : segments.filter(Boolean);
  const reviewTarget = parts[0] === 'round' ? new URLSearchParams(query).get('reviewHole') : null;
  const editFromReplay = reviewTarget === null ? null : Number(reviewTarget);
  if (playerReview || reviewTarget !== null) {
    // History stays on this phone. A different golfer reopening a tab must
    // not inherit this selection, even after restoring the same backup.
    if (history.state?.reviewOwner && history.state.reviewOwner !== playerId) {
      go('rounds', {replace:true}); return;
    }
    if (playerId && !history.state?.reviewOwner) history.replaceState({...history.state, reviewOwner:playerId}, '');
    if (reviewTarget !== null) {
      try { parts[1] = decodeURIComponent(parts[1] || ''); } catch { parts[1] = ''; }
      if (parts.length !== 2 || !HOLE_NUMBERS.includes(editFromReplay) || !book.byId(parts[1])?.finishedAt) {
        go('rounds', {replace:true}); return;
      }
    }
  }
  const sampleStats = parts[0] === 'sample-stats';
  const previewNumber = parts.length === 2 && parts[0] === 'preview' && /^[1-9]\d*$/.test(parts[1]) ? Number(parts[1]) : null;
  const previewHole = HOLE_NUMBERS.includes(previewNumber) ? previewNumber : null;
  if(previewHole && history.state?.lookFromRound===book.active?.id &&
     book.active && previewHole===book.active.state.hole) {
    history.replaceState({above:navState().above,level:1},'','#play');
    displayPage();return;
  }
  const reviewHole = Number(/^review-([1-9]\d*)$/.exec(parts.at(-1))?.[1]);
  const reviewPath = parts[0] === 'round' && HOLE_NUMBERS.includes(reviewHole) && (parts.length === 3 || (parts.length === 4 && parts[2] === 'saved'));
  const reviewEntry = reviewPath && book.byId(parts[1]);
  // 42.0.7 (item 15; D's request A1): the ONE list of round checks (roundviews.js roundChecks), so every check Round complete names
  // (a saved score with no putt count included) opens its hole.
  const correction=history.state?.bagCorrection;
  const fromBag=reviewPath && correction && correction.roundId===reviewEntry?.id && correction.hole===reviewHole &&
    !inPlay() && correction.owner===draftOwner(playerProfile()) && reviewEntry.state.holes[reviewHole]?.shots?.some(s=>s.id===correction.shotId);
  const reviewFirst = !!reviewEntry?.finishedAt && (fromBag || savedFirstReview?.path === parts.join('/') ||
    viewsR3.roundChecks(reviewEntry, {clubTotal}).some(issue => issue.hole === reviewHole));
  if (reviewPath && !reviewFirst) {
    const previous = history.state?.previousRoundId;
    if (book.byId(previous)) book.edit(previous);
    go(reviewEntry ? parts.slice(0, -1).join('/') : 'rounds', {replace:true});
    return;
  }
  const leavingPreview = !!previewSession && !previewHole;
  // Release 2 (D11): look mode is allowed in competition, distances only (its planner tools are off while a round is in play).
  let name = sampleStats ? 'stats' : previewHole || reviewFirst ? 'play' : ['play', 'home', 'rounds', 'round', 'stats', 'bag', 'setup', 'settings', 'course', 'round-setup', 'improve','elite'].includes(parts[0]) ? parts[0] : 'home';
  if (name === 'round' && !parts[1]) name = 'rounds';
  if (name === 'play' && !reviewFirst && !previewHole && !phonePreview && !(editingId && book.byId(editingId)) && !inPlay()) {
    name = 'home';
    parts.length = 0;
    history.replaceState({above: 0, level: 0}, '', '#home');
  }
  const changed = name !== route || parts.join('/') !== routeArg.join('/');
  if (changed) { closeSheet(); sheets.close(); endShotReview(); pending = null; planOpen = null; hideBar(); window.scrollTo(0, 0); $('pageRoot').scrollTop = 0; }
  if (savedFirstReview && savedFirstReview.path !== parts.join('/')) {
    round.endHoleReview();
    if (book.byId(savedFirstReview.previousId)) book.edit(savedFirstReview.previousId);
    savedFirstReview = null;
    editingId = null;
  }
  const exitMap = route === 'play' && name !== 'play';
  if (name !== 'play' && route === 'play') { cancelForecast(); $('focusWeather').open = false; }
  if (name !== 'play' && route === 'play') { editingId = null;firstCamera='overview';syncModel('', true); }
  route = name; routeArg = parts; shownNav = {path: hash || name, state: navState()};
  syncWakeLock();
  queueMicrotask(() => leavePlayMaps(exitMap && route !== 'play' ? $('courseMap') : null));
  setHolePreview(previewHole);
  document.body.dataset.route = name;
  // Release 3 (r3-D 1): Make it yours and the course pages draw their own top bar; the Bag's three tabs keep the same top.
  const bagTab = name === 'bag' && ['distances', 'accuracy'].includes(parts[1]) && parts.length <= 3;
  $('siteHead').hidden = name === 'play' || name === 'home' || name === 'round-setup' || name === 'improve' || (parts.length > 1 && !bagTab) || sampleStats || name === 'settings' || name === 'course';
  showProfileLabel(clubhouseTrial ? 'Jamie · Test' : playerProfile().name);
  syncFirstBootGuard(name === 'play');
  $('playPage').hidden = name !== 'play'; $('pageRoot').hidden = name === 'play'; $('tabBar').hidden = (name==='elite'&&parts[2]==='replay') || name === 'play' || name === 'home' || name === 'round-setup' || name === 'improve' || name === 'setup' || name === 'settings' || (name === 'round' && ['story', 'clubs'].includes(parts[2])); if (name === 'play') $('roundRow').hidden = true;
  const homeZone = parts[0] === 'stats' && parts[1] === 'gain-zone' && navState().from === 'home';
  const tab = name==='elite'?(parts[2]==='club'?'bag':parts[2]==='complete'?'rounds':'stats'):name === 'round' ? 'rounds' : name === 'course' || homeZone ? 'home' : name;
  for (const b of all('#tabBar [data-tab]')) b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false');
  // A round in play shows on every clubhouse page: a row on the tab bar with the way back.
  const playing = inPlay(), a = book.active, apg = a ? roundProgress(a.state) : null;
  const competitionLocked = competitionInPlay(a);
  $('roundRow').hidden = (sampleStats && !competitionLocked) || !playing || name === 'play' || name === 'home' || (name === 'bag' && parts[1] === 'edit');
  if (playing) { $('roundRowText').innerHTML = '<i class="dot on" aria-hidden="true"></i>On the ' + ordinal(a.state.hole) + (apg.scored ? ' · ' + apg.gross + ' after ' + apg.scored : ''); $('roundRowBtn').innerHTML = name === 'settings' ? 'Back to Hole ' + a.state.hole : 'Back to the ' + ordinal(a.state.hole) + icon('chevron'); }
  clearElite();
  const root = $('pageRoot'); root.onclick = root.onchange = null;
  const ref = statsRef(), range = statsRange();
  if (name === 'play') {
    // Play always opens the round in play, or a preview. A saved round opens only when asked for by name.
    if (reviewFirst) {
      if (!savedFirstReview) savedFirstReview = {hole:reviewHole, path:parts.join('/'), previousId:history.state?.previousRoundId || book.current?.id};
      editingId = reviewEntry.id;
      book.edit(editingId);
      round.beginHoleReview(reviewHole);
    } else if (!previewHole) {
      if (editingId && book.byId(editingId)) book.edit(editingId); else { editingId = null; book.openGuide(); }
    }
    loadPositions();
    if (!shotReview && gps.state.watching) {
      if (isCourse() && !preview() && !book.isEditing) gps.setHole(n());
      else if (!(previewSession && book.active?.source==='course')) gps.stop();
    }
    render(); syncSheet(); autoStartGPS(); refreshRoundWeather();
    document.title = ('Hole ' + n() + (previewHole ? ' planner' : '')) + ' · Roscommon';
    if(pendingReview20){
      const request=pendingReview20;pendingReview20=null;
      if(book.current?.id===request.id&&book.isEditing)showReview20(request.hole,0,request)
    }
    if (changed && reviewFirst && fromBag) {
      openFirstShotPanel(correction.shotId);
    } else if (changed && reviewFirst) {
      openCard(reviewHole);
      // 42.0.7 (item 15; D's request A2): the review opens on the control the check needs (the putt count for a putts check).
      const layer = sheetLayer();
      (layer?.querySelector('[data-review-focus]') || layer?.querySelector('[data-act=close]'))?.focus({preventScroll:true});
      layer?.querySelector('[data-review-focus]')?.scrollIntoView?.({block:'center'});
    } else if (changed && previewHole) {
      $('hud').tabIndex = -1;
      $('hud').focus({preventScroll: true});
    } else if (leavingPreview) $('holeBtn').focus({preventScroll: true});
    return;
  }
  if (gps.state.watching && (name !== 'home' || !inPlay())) gps.stop();
  document.body.style.setProperty('--sheet-h', '0px');
  // Guard all sample destinations before any dynamic import, including old
  // bookmarks, history navigation and a pending sample load completing.
  if (competitionLocked && (sampleStats || (name === 'elite' && parts[1] === 'demo'))) {
    $('tabBar').hidden = false;
    root.dataset.page = 'stats';
    document.title = 'Sample stats paused · Roscommon';
    root.innerHTML = '<div class="page stats-page g55" data-sample-paused><div class="page-body">' +
      '<h1 class="g55-h1">Sample stats paused</h1>' +
      '<p class="g55-sub" role="status" style="margin-block-end:20px">Sample rounds include advice. They’ll be available after your Competition round.</p>' +
      '<button class="btn btn-line wide" type="button">View my stats</button></div></div>';
    root.querySelector('button').onclick = () => go('stats', {replace:true});
    return;
  }
  if(name==='elite'){
    document.title='Roscommon Golf Club · Review';
    if(competitionLocked){
      root.innerHTML='<div class="page"><h2>Review available after your competition round</h2><button class="btn btn-main wide">Resume round</button></div>';
      root.querySelector('button').onclick=()=>go('play');return;
    }
    renderElite(root,parts,{entries:book.entries(),storage,clubTotal,fullShot,unit,bag,references:personalClubReferences(bag.clubs(),bagSeed()),navigate:go,back:()=>leavePage('rounds')});
    return;
  }
  if (name === 'home') {
    const setup = homeSetup();
    const liveFacts = playing ? roundFacts(a, 'h18', clubTotal) : null;
    const activeSummary = playing ? {points:liveFacts.points, hcp:liveFacts.hcp, gross:apg.gross, holes:apg.scored + apg.pickedUp,
      allPoints:liveFacts.pointHoles === apg.scored + apg.pickedUp} : null;
    const carries = bag.carries(), clubLine = c => c ? {label:c.label || c.name, yards:c.carryYd} : null;
    // The Stats tile reads the same figures as the Stats page, over the same range.
    const st = statsFor(book.entries(), {range, ref, clubTotal, fullShot});
    renderHome(root, {book, setup, unit, caddieOn:nextAdvice(prefs), clubhouseTrial, designPreview:!!phonePreview, activeSummary, profile:playerProfile(), earlierCount:recovery?.available().length || 0,
      // Release 2 item 8 and 10: the honours board, "Saved on this phone at 11:42" (D16), what was last recorded (J12-7),
      // and the one-shot "Restored" line after a new-phone restore.
      honours:honoursFor(book.entries(), {clubTotal, fullShot}), savedAt:playing ? homeSavedAt(a) : null,
      lastRecorded:playing ? lastRecordedOn(a) : null, restored:takeRestoredNote(),
      // Release 3 item 14 (D14): the last round thrown away, kept until the next round starts ("Bring it back").
      thrownAway:book.thrownAway?.() || null,
      stats:{range, rounds:st.rounds, full:st.full.length, avg:st.avgScore, best:st.best, trend:st.trend.map(t => t.total), latest:st.latest, betterBy:st.betterBy, worstPart:playing&&a.state.mode==='distances'||!st.sg?null:jobArea(jobNow(improveCtx()).id)},
      bag:{count:bag.names().length, longest:clubLine(carries[0]), shortest:clubLine(carries.at(-1))},
      weather:shownWeather(),
      on:(what,id) => {
        if (what === 'exit-test' && clubhouseTrial) { location.assign(new URL('../#welcome', location.href).href); return; }
        if (what === 'earlier') { openEarlierRounds(); return; }
        if (['tees','scorecard','start-hole','round-setup','handicap'].includes(what)) homePicker(what);
        else if (what === 'set-type') {
          saveHomeChoice({type:id});
          // The start card redraws itself from the fresh setup; the rest of the page stays put.
          return homeSetup();
        }
        // Release 2 item 8 (J2-1): the tee picker on Home.
        // 42.0.7 (item 12; C's request A5, the lead's call): the tee he taps is his stored tee at once (prefs.tee, the existing
        // setting), so the pick outlives closing the app before a round starts. Only his tap changes it: a stored tee outside the
        // card's list stays until he picks another.
        else if (what === 'set-tee' && TEE_COLORS.includes(id)) { saveHomeChoice({tee:id}); if (!phonePreview) savePrefs({tee:id}); return homeSetup(); }
        else if (what === 'start') openStart();
        else if (what === 'round-setup-page') go('round-setup');
        else if (what === 'gain-zone') go('stats/gain-zone');
        else if (what === 'improve') go('improve');
        else if (['rounds','stats','bag'].includes(what)) go(what);
        else if (what === 'edit') { editingId = id; go('play'); }
        else if (what === 'hole-replay') go('stats/hole-replay/' + (playing ? a.state.hole : setup.startHole) + '/' + ((playing ? a.state.tee : setup.tee) || 'white'));
        else if (what === 'settings') openAppSettings();
        else if (what === 'resume') go('play');
        else if (what === 'discard' && inPlay()) deleteRound();
        // D14: End round is on Home for every round in play; "Discard round" lives in it.
        else if (what === 'finish' && inPlay()) { book.resume(); openRoundActions(); }
        else if (what === 'card') { go('play'); openCard(n(), $('cardBtn'), null, {view:'page'}); }
        else if (what === 'round' || what === 'last') go('round/' + id);
        else if (what === 'holes' || what === 'preview') location.assign('../#guide');
        // Release 3: Bring it back (item 14), the course pages (item 10) and Make it yours (item 1).
        else if (what === 'bring-back') bringBackRound();
        else if (what === 'course') go(HOLE_NUMBERS.includes(Number(id)) ? 'course/' + Number(id) : 'course');
        else if (what === 'make-it-yours') go('settings');
      }});
    if (leavingPreview) root.querySelector('[data-home="holes"]')?.focus({preventScroll:true});
    refreshHomeWeather();
  }
  else if (name === 'round-setup') {
    if (inPlay()) { go('play', {replace:true}); return; }
    const setup = homeSetup();
    renderRoundSetup(root, {
      setup, unit,
      bag,
      caddieOn: nextAdvice(prefs),
      gpsOn: prefs.start?.gps !== false,
      on: (act, val) => {
        if (act === 'back') leavePage('home');
        else if (act === 'type' && ['casual', 'competition'].includes(val)) { saveHomeChoice({type: val}); displayPage(); }
        else if (['tees', 'scorecard', 'start-hole', 'handicap'].includes(act)) homePicker(act);
        else if (act === 'unit' && (val === 'm' || val === 'yd')) { unit = val; savePrefs(); displayPage(); }
        else if (act === 'play-style' && ['score','shots','track'].includes(val)) {
          saveHomeChoice({tracking: val !== 'score'});
          displayPage();
        }
        else if (act === 'tracking' && ['score','shots'].includes(val)) { saveHomeChoice({tracking: val === 'shots'}); displayPage(); }
        else if (act === 'set-carries') openFirstBag(null);
        else if (act === 'choose-clubs') manageSetupClubs(setup.type === 'competition');
        else if (act === 'toggle-caddie') {
          if (setup.type !== 'competition') saveNextPreferences({caddie:!nextAdvice(prefs)});
          displayPage();
        }
        else if (act === 'toggle-gps') {
          const nextGps = prefs.start?.gps === false;
          savePrefs({start: {...prefs.start, gps: nextGps}});
          displayPage();
        }
        else if (act === 'start') openStart();
      }
    });
  }
  else if (name === 'improve') {
    renderImprove(root, {...improveCtx(), go, screen:['practice','log'].includes(parts[1]) ? parts[1] : '',
      stats:statsFor(book.entries(), {range, ref, clubTotal, fullShot}), onLogged:buzzIfOn,
      competitionLocked,
      toast, back:() => leavePage(parts[1] ? 'improve' : 'home')});
  }
  else if (name === 'setup') renderFirstRun(root, 'ready', firstRunCtx());
  // Release 3 item 1 (J8-1): Make it yours (play/make-it-yours.js, package D).
  else if (name === 'settings') renderMakeItYours(root, settingsCtx());
  // Release 3 item 10 (J11-8, J2-3): the course list and a yardage-book page per hole (play/course-pages.js, package D).
  else if (name === 'course') {
    const hole = HOLE_NUMBERS.includes(Number(parts[1])) ? Number(parts[1]) : null;
    if (hole) renderYardagePage(root, courseCtx(hole)); else renderCourse(root, courseCtx(null));
  }
  else if (name === 'bag') {
    // Record a local return point on the source entry. Native and in-app Back
    // both restore the same club, gap mode and scroll position.
    const bagGo=(destination,opts={})=>{
      const from=parts[1];
      if(destination==='bag'&&history.state?.bagParent==='bag'&&!opts.replace){history.back();return}
      if(from==='club'&&destination.startsWith('bag/accuracy/'))destination+='/fromclub/'+parts[2];
      const linked=destination.startsWith('bag/')&&!opts.replace&&(
        !from||destination.includes('/fromgap/')||destination.includes('/fromclub/')||
        (from==='club'&&destination==='bag/gapping'));
      if(linked){
        const nav=navState(), origin=location.hash.slice(1);
        const focus=document.activeElement;
        const buttons=[...root.querySelectorAll('button')];
        const control=buttons.includes(focus)?focus:buttons.find(b=>b.dataset.go===destination||b.dataset.club&&destination==='bag/club/'+b.dataset.club);
        history.replaceState({...nav,bagReturn:{scroll:root.scrollTop,body:root.querySelector('.page-body')?.scrollTop||0,index:buttons.indexOf(control)}},'',location.href);
        history.pushState({above:nav.above+1,level:levelOf(destination),bagParent:origin},'','#'+destination);
        displayPage();return;
      }
      if(opts.replace&&history.state?.bagParent&&destination.startsWith('bag/')){
        history.replaceState({...navState(),level:levelOf(destination)},'','#'+destination);displayPage();return;
      }
      go(destination,opts);
    };
    const backToBagPage=fallback=>history.state?.bagParent?history.back():go(fallback,{replace:true});
    const tagged = !inPlay() && latestTaggedRound(book.entries());
    const ctx = {bag, session, competitionLocked, roundActive:inPlay(), bagPrompt:tagged?nextCarryPrompt(tagged,bag):null, unit, refreshProfile:learnedProfile, ...learnedProfile(), go:bagGo, entries:book.entries(), gapMode:parts[2] === 'playing' ? 'playing' : 'carry', onChange: () => { refreshRoundSaveStatus(); }};
    ctx.tryBag = selected => {
      if(!inPlay() && !competitionLocked)bagGo('bag/try'+(selected?.id?'/'+encodeURIComponent(selected.id):''));
    };
    if (parts[1] === 'club' && parts[2]) {
      let reviewRound=null;
      if(parts[3]==='review'){try{reviewRound=decodeURIComponent(parts[4]||'')}catch{reviewRound=''}}
      renderClub(root, {...ctx, id: parts[2], reviewRound,correctShot:correctBagShot});
    }
    else if(parts[1]==='try'){
      if(inPlay()||competitionLocked){go('bag',{replace:true});return;}
      const owner=draftOwner(playerProfile());
      renderBagTrial(root,{...ctx,selectedId:parts[2],tee:homeSetup().tee||'white',back:()=>backToBagPage('bag'),
        choose:()=>manageSetupClubs(false),
        add:id=>quickEntry({bag,unit,focusId:id,stillMine:()=>!inPlay() && owner===draftOwner(playerProfile()),
          onSave:clubs=>{refreshRoundSaveStatus();bagGo('bag/try/'+encodeURIComponent(id||clubs[0].id),{replace:true});}})});
    }
    else if (parts[1] === 'distances') renderCalmDistances(root, {entries:book.entries(), patterns:ctx.patterns, unit,
      todayWeather:competitionInPlay(book.active) ? null : (inPlay() ? round.state.wind : null) || homeWeather,
      locked:competitionLocked, go, fullShot});
    // Release 3 item 9 (J7-3, J7-4; r3-D 2): the Bag's Accuracy tab, the same page as stats/clubs with the Bag tabs on top.
    // locked leaves out the line of advice while a competition round is in play.
    else if (parts[1] === 'accuracy') {
      let club = 'Driver';
      if (parts[2]) { try { club = decodeURIComponent(parts[2]); } catch {} }
      const sctx = {book, go, range, ref, setPref, clubTotal, fullShot, unit};
      const stats = statsFor(book.entries(), sctx), references = personalClubReferences(bag.clubs(), bagSeed());
      const match = references.find(r => [r.name, r.label, ...(r.aliases || [])].some(x => String(x || '').toLowerCase() === club.toLowerCase()));
      renderClubPattern(root, {...sctx, storage, example:parts[3]==='example'&&!competitionLocked, tab:'bag', club:match?.name || club, roundCount:stats.shown.filter(r => r.source === 'course').length,
        availableRounds:stats.usingPractice ? 0 : stats.allRounds,
        patterns:clubPatterns(stats.shown, references, fullShot), locked:competitionLocked,
        backToGap:parts[3]==='fromgap'?()=>backToBagPage('bag/gapping'+(parts[4]==='playing'?'/playing':'')):null,
        backToClub:parts[3]==='fromclub'?()=>backToBagPage('bag/club/'+parts[4]):null,
        selectClub:name => bagGo('bag/accuracy/' + encodeURIComponent(name)+(parts[3]?'/'+parts.slice(3).join('/') : ''), {replace:true})});
    }
    else renderBag(root, {...ctx, view: parts[1] === 'gapping' ? 'gapping' : parts[1] === 'edit' ? 'edit' : 'clubs'});
    if(!parts[1] && tagged) mountBagOffer(root.querySelector('.bag16-home'),tagged);
    const saved=history.state?.bagReturn;
    if(saved&&changed){
      const restore=()=>{
        if(location.hash!=='#'+hash)return;
        root.scrollTop=saved.scroll;
        const body=root.querySelector('.page-body');if(body)body.scrollTop=saved.body;
        if(saved.index>=0)root.querySelectorAll('button')[saved.index]?.focus({preventScroll:true});
      };
      restore(); requestAnimationFrame(restore);
    }
  }
  else if (name === 'stats') {
    if (sampleStats) renderSampleStats(root, parts, query);
    else renderStatsPage(root, parts, {book, go, range, ref, ...targetTools(), setPref, clubTotal, clubReferences:personalClubReferences(bag.clubs(),bagSeed()), fullShot, bagNames:x => bag.find(x)?.label || x});
  }
  // Release 3 item 11 (J13-6): add your clubs after the round (play/clubs-later.js, package C).
  else if (name === 'round' && parts[2] === 'clubs') renderClubsLater(root, clubsLaterCtx(parts[1]));
  else if (name === 'round') {
    // Release 3 item 7 (J6-2..J6-5): round/<id>/story/<k> is the k-th card of the round story (play/round-story.js, package C).
    const subview = parts[2] === 'holes' ? 'holes' : parts[2] === 'replay' ? 'replay' : parts[2] === 'usual' ? 'usual' : parts[2] === 'story' ? 'story' : null;
    const holeNum = parts[2] === 'replay' ? Number(parts[3] || 1) : null;
    const card = subview === 'story' ? Math.max(1, Number(parts[3]) || 1) : null;
    renderRoundStory(root, {competitionLocked,book, id: parts[1], go, jobRound:facts => competitionLocked ? null : jobOfRound(improveCtx(), facts), ref, unit, setPref, subview, holeNum, card, justSaved: parts[2] === 'saved', replayFrom:subview==='replay'&&['saved','round'].includes(parts[4])?parts[4]:'', clubTotal, fullShot,
      playerName: playerProfile().name || '',
      onBackup:openBackup,
      onDelete: deleteSavedRound,
      onReplay: (id, hole) => go('round/' + id + '/replay/' + hole),
      onEdit:(id, trigger) => openSavedCard(id, trigger, null, {direct:true, hole:editFromReplay}),
      onAnalysis:(id,hole,ref,selectRef)=>{
        if(competitionReviewLock20())return;
        pendingReview20={id,hole,ref,selectRef,path:parts,nav:history.state};
        editingId=id;go('play',{replace:true});
      },
      onReviewHole:(hole, trigger) => {
        const kind = trigger?.dataset.checkKind;
        if (!kind) { openSavedHoleReview(hole); return; }
        if (kind === 'stretch') {
          go('round/' + parts[1] + '/replay/' + hole + (parts[2] === 'saved' ? '/saved' : '/round'));
          return;
        }
        openSavedCard(parts[1], trigger, null, {direct:true, hole, editPutts:kind === 'noputts' || kind === 'mismatch'});
      },
      onHandicap: id => openHandicap({entry: book.byId(id)}), onFullCard: openFullCard});
    if (parts[2] === 'saved' && !inPlay()) {
      const area=root.querySelector('.fin95-actions'), entry=book.byId(parts[1]);
      if(area && entry?.finishedAt && !competitionLocked){
        area.insertAdjacentHTML('afterbegin',reviewPrompt({bag,patterns:learnedProfile().patterns,competitionLocked},entry.id));
        mountBagOffer(area,entry);
      }
    }
  }
  else renderRounds(root, {book, go, clubTotal});
  document.title = (sampleStats ? 'Sample stats' : ({home: 'Play', 'round-setup': 'Ready to play', improve: 'Improve', bag: 'Bag', stats: 'Stats', rounds: 'Rounds', round: 'Round', settings: 'Display & controls', course: 'The course', setup: 'Ready to play'})[name] || 'Play') + ' · Roscommon';
}
for (const b of all('#tabBar [data-tab]')) b.onclick = () => go(b.dataset.tab);
function showProfileLabel(name) {
  const full = name?.trim() || 'Profile', first = full.split(/\s+/)[0];
  $('profileName').textContent = full === 'Jamie · Test' ? 'Demo' : first.length > 9 ? 'Profile' : first;
  $('profileBtn').setAttribute('aria-label', name ? 'Your profile and settings, '+full : 'Your profile and settings');
}
$('profileBtn').onclick = () => openAppSettings();
$('roundRowBtn').onclick = () => go('play');
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]') && pending) { if (backToFirstGreen()) return; if (isShotPlacement()) finishShotPlacement(); else if (pending.type === 'viewpoint') cancelViewpoint(); else { pending = null; render(); } } });
window.addEventListener('hashchange', () => { if (location.hash.slice(1) !== shownNav?.path) displayPage(); });
window.addEventListener('storage', e => {
  if (phonePreview || !restoreCurrentPlayer()) return;
  if (sheetOpen() || document.querySelector('dialog[open]')) return;
  if (dismissExpiredCard()) return;
  if (!e.key || e.key === PROFILE_KEY || e.key.startsWith('roscommon.')) displayPage();
});
document.addEventListener('click', e => { if (!restoreCurrentPlayer()) { e.preventDefault(); e.stopImmediatePropagation(); } },true);
// Visibility, freeze and page-cache events can overlap. Pause and resume once.
function suspendPlayer() {
  if (playerSuspended) return;
  playerSuspended = true;
  cancelForecast();
  wakeGeneration++;
  suspendedGPS = gps.state.watching ? book.current?.id : null;
  if (gps.state.watching) gps.stop();
}
function resumePlayer() {
  if (!playerSuspended || document.hidden || !restoreCurrentPlayer()) return;
  playerSuspended = false;
  const previous = suspendedGPS;
  suspendedGPS = null;
  // A page restored from the browser cache can miss another tab's storage event.
  if ((routeArg[0] === 'sample-stats' || (route === 'elite' && routeArg[1] === 'demo')) &&
      competitionReviewLock20() !== !!$('pageRoot').querySelector('[data-sample-paused]')) displayPage();
  // Closing a stale card navigates home. Never restart that round's GPS.
  const expired = dismissExpiredCard();
  if (expired) {
    wakeGeneration++;
    if (gps.state.watching) gps.stop();
    refreshHomeWeather();
    return;
  }
  if (previous && previous === book.active?.id && previous === book.current?.id && route === 'play' && !book.isEditing &&
      !previewSession && !gpsStoppedByGolfer && prefs.gpsOff !== previous && !phonePreview) {
    resumeAt = Date.now();
    gps.start(book.current.state.hole);
  } else if (phonePreview || (book.active && book.current?.id === book.active.id)) wakeGPS();
  refreshRoundWeather();
  refreshHomeWeather();
}
document.addEventListener('visibilitychange', () => document.hidden ? suspendPlayer() : resumePlayer());
document.addEventListener('freeze', suspendPlayer);
document.addEventListener('resume', resumePlayer);
window.addEventListener('pagehide', suspendPlayer);
window.addEventListener('pageshow', e => { if (e.persisted) resumePlayer(); });
window.addEventListener('resize', () => {
  syncSheet();
  if (route === 'play') fitTrackText();
  if (sheetOpen() === 'card') alignCardColumns(sheetLayer()?.querySelector('.sheet-body'));
});
// 42.0.8 (item 6): the club line is measured again once the app's own fonts are in (the first fit may use a narrower fallback).
document.fonts?.ready?.then(() => { if (route === 'play') fitTrackText(); }).catch(() => {});
window.addEventListener('offline', cancelForecast);
window.addEventListener('online', () => {
  if (route === 'home') { homeForecastAttempt = 0; refreshHomeWeather(); return; }
  if (book.current) forecastAttempts.delete(book.current.id);
  refreshRoundWeather();
});
setInterval(() => { refreshRoundWeather(); refreshHomeWeather(); }, 60000);
// When a sheet closes with the bar inside it, the bar moves back to the page so it can still be tapped.
document.addEventListener('close', e => { const bar = $('undoBar'); if (bar && e.target.contains?.(bar)) { document.body.append(bar); bar.classList.remove('in-sheet'); placeBar(); } }, true);
// Opened with no page named: a round in play opens on its hole, otherwise Home. Home always sits under it, so Back finds it.
// A retired practice bookmark must never drop the tester into a real round.
const launchUrl = new URL(location.href);
const launchProfile = !phonePreview && launchUrl.searchParams.get('profile') === '1';
if (launchProfile) {
  launchUrl.searchParams.delete('profile');
  launchUrl.hash = 'home';
  history.replaceState({above:0, level:0}, '', launchUrl);
}
if (['A', 'B'].includes(launchUrl.searchParams.get('hole1'))) {
  const practiceBookmark = launchUrl.searchParams.get('try') === '1';
  launchUrl.searchParams.delete('hole1');
  if (practiceBookmark) {
    launchUrl.searchParams.delete('try');
    launchUrl.hash = 'home';
  }
  history.replaceState(practiceBookmark ? {above: 0, level: 0} : history.state, '', launchUrl);
}
if (phonePreview) {
  setInterval(() => { if (!document.hidden && gps.state.watching) previewLocation.emit(); }, 5000);
  book.start({hole:phonePreview,startHole:phonePreview,tee:'white',source:'course',tracking:true});
  // Home sits below the private preview, as it does below a normal round.
  if (!history.state?.designPreview) {
    history.replaceState({above:0,level:0}, '', '#home');
    history.pushState({above:1,level:levelOf('play'),designPreview:true}, '', '#play');
  }
}
{ const path = location.hash.slice(1) || (inPlay() ? 'play' : 'home');
  if (guest?.pending) history.replaceState({above:0,level:1},'','#setup/ready');
  else if (!Number.isInteger(history.state?.above)) { history.replaceState({above: 0, level: 0}, '', '#home'); if (levelOf(path) > 0) history.pushState({above: 1, level: levelOf(path)}, '', '#' + path); } }
const trackManReady = primeSeed().then(file => {
  // 42.0.9 (item 1(b)): the Caddie waits for this file (planInputsReady); read or not, it may plan now.
  bagSeedSettled = true;
  if (!file) { if (route === 'play') render(); return; }
  // Private design previews use sample clubs in their memory-only bag.
  if (phonePreview) bag.restoreTrackMan(file);
  else bag.refreshSeed(file);
  if (sheetOpen() === 'bag') {
    if (!counting()) {
      const tabs = sheetLayer().querySelector('.bag-switch');
      openBagSheet(tabs?.querySelector('[aria-pressed=true]')?.dataset.act, tabs?.dataset.gapLayout,
        sheetLayer().querySelector('[data-gap-mode][aria-pressed=true]')?.dataset.gapMode);
    }
  } else if (route === 'play') render();
  else if (route === 'bag' || (route === 'home' && !sheetOpen()) || (routeArg[0] === 'stats' && ['clubs', 'irons'].includes(routeArg[1]))) displayPage();
});
displayPage();
// Release 2 (D17, J12-8): reopened mid-round, the app is straight back on the hole, and the strip says nothing was lost.
// 42.0.2 (review 01): beside the last shot (inside its hold) it also offers Track another (render() keeps that up to date).
if (!phonePreview && route === 'play' && inPlay() && !previewSession && !book.isEditing && roundProgress(round.state).hasProgress) {
  showRestoredStrip();
}
if (launchProfile) openAppSettings();
else if (!phonePreview && entryParams.has('start')) {
  const hole = Number(entryParams.get('start'));
  const tee = entryParams.get('tee');
  if (!guest?.pending) history.replaceState(history.state, '', location.pathname + location.hash);
  if (inPlay()) go('play');
  else {
    saveHomeChoice({startHole:Number.isInteger(hole) && hole >= 1 && hole <= 18 ? hole : 1,
      tee:TEE_COLORS.includes(tee) ? tee : undefined,
      ...(['men','women'].includes(entryParams.get('card')) ? {card:entryParams.get('card')} : {})});
    displayPage();
    $('pageRoot').querySelector('.ph-type')?.focus({preventScroll:true});
  }
}
// Works with no signal once it has been opened online. A browser that cannot do this simply carries on.

// Release 43.4. The play screen owns navigation, GPS and the single, durable round.
// The enhanced renderer is isolated from legacy map CSS. It gets an adapter bound
// to one active round. Never let a stale screen write to another hole or player.
function enhancedHole43(hole) {
 return Number.isInteger(hole) && hole>=1 && hole<=18;
}
// Only pass the preview a snapshot, never the active round controller.
function holeLook43(entry,holeId,active,legacy,started) {
  const {id:roundId,state}=entry, playing=state.hole;
  const h=state.holes[holeId],done=holeDone(h),ref=teeReference(holeId,state.tee);
  const from=h.teeStart || h.shots[0]?.pos || ref.point;
  const pin=Object.hasOwn(h,'greenPin') ? h.greenPin : !done && state.mode==='casual' ? dailyPin(holeId) : null;
  const look={holeId,playing,returnLabel:ordinal(playing),ordinal:ordinal(holeId),done,
    reference:!h.teeStart&&!h.shots.length&&ref.referenceTee!==state.tee,
    hole:JSON.parse(JSON.stringify(h)),from:{...from},pin:pin?{...pin}:null,unit,
    card:roundCardHole(state,holeId),tee:state.tee,teeLabel:teeName(state.tee),
    name:playerProfile().name||'Player',canPlay:state.mode==='casual',tracking:state.tracking,
    track:false,plays:false,gps:{ok:false},profile:[],picked:!!h.pickedUp};
  function open(what){
    if(!active() || sheetOpen())return;
    if(what==='holes')return openRoundSheet();
    if(what==='return')return returnToRound43();
    if(what==='home')return clubhouseTrial ? location.assign(new URL('../#welcome',location.href).href) : go('home');
    if(what==='play'&&!done)return playLookedHole();
    if(!['score','card','shots'].includes(what))return;
    // Use the existing other-hole editors with the actual playing hole
    // selected. Corrections can never be written to a throwaway planner.
    returnToRound43(()=>{
      if(what==='shots'&&state.tracking&&h.shots.length)openFirstShotReview(false,'cardBtn',holeId,true);
      // 44.1 (owner item 2): Card in the look dock goes back to the hole in play and opens its card page ("Now"), as 42.0.10.
      else if(what==='card')openCard(n(),null,null,{view:'page'});
      else openCard(holeId,null,null,{view:'fix'});
    });
  }
  return {active,legacy,started,open,holeId,roundId,look,test:!!testCase,clubhouseTrial,strokeAt:shotStrokeNumber,lib:firstScreenLib,
    get course(){return active()?{...HOLES[holeId],par:look.card.par,index:look.card.index,boundary:boundaries(holeId)}:null}};
}
function firstScreenState() {
  const activeEntry = book.active || book.current;
  const holeId = route === 'play' && activeEntry ? n() : null;
  const entry = holeId && enhancedHole43(holeId) ? activeEntry : null;
  const looking = !!(previewSession && entry && previewSession.hole === holeId &&
    entry.state.hole !== holeId && isCourseEntry(entry));
  const eligible = !!entry && route === 'play' && !editingId && entry.startedExplicitly &&
    !book.isEditing && (looking || !previewSession && isCourse()) && !shotReview;
  const identity = eligible ? [entry.id, holeId, looking ? 'look' + entry.state.hole : 'play', entry.state.mode, entry.state.tracking, entry.state.tee, entry.state.card].join('|') : '';
  return {holeId, entry, looking, eligible, identity};
}
let holeUiModPromise = null, failedModule91 = 0;
function loadHoleUiModule() {
  if (!holeUiModPromise) {
    // A failed module import may remain in the document's module map.
    // Retry without reloading the document or losing an open round.
    holeUiModPromise = (failedModule91 ? import('./first/hole-ui.js?v=ux-r451317r1&retry='+failedModule91) : import('./first/hole-ui.js?v=ux-r451317r1'))
      .then(m => { m.preloadHoleUi?.(); return m; })
      .catch(e => { holeUiModPromise = null; failedModule91++; throw e; });
  }
  return holeUiModPromise;
}
function unmountHoleHost(el) {
  if (!el) return;
  try { el._unmount45?.(); } catch {}
  el._unmount45 = el._retire45 = null;
  el.remove();
}
if (typeof requestIdleCallback === 'function') {
  requestIdleCallback(() => { loadHoleUiModule().catch(() => {}); }, { timeout: 2000 });
} else {
  setTimeout(() => { loadHoleUiModule().catch(() => {}); }, 800);
}
function clearFirstTransition(keepOld = false) {
  document.body.removeAttribute('data-first43-boot');
  if ($('first43Curtain')) $('first43Curtain').hidden = true;
  if ($('first43SwitchPill')) $('first43SwitchPill').hidden = true;
  if (!keepOld && $('first43Old')) unmountHoleHost($('first43Old'));
}
function showFirstTransition(holeId, switching) {
  document.body.setAttribute('data-first43-boot', '');
  if (switching) {
    if ($('first43Curtain')) $('first43Curtain').hidden = true;
    let pill = $('first43SwitchPill');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'first43SwitchPill';
      pill.setAttribute('role', 'status');
      document.body.append(pill);
    }
    pill.textContent = 'Opening Hole ' + holeId + '…';
    pill.hidden = false;
  } else {
    if ($('first43SwitchPill')) $('first43SwitchPill').hidden = true;
    let c = $('first43Curtain');
    if (!c) {
      c = document.createElement('div');
      c.id = 'first43Curtain';
      c.setAttribute('role', 'status');
      c.innerHTML = '<img src="icons/crest.webp" alt="" width="46" height="58"><strong id="first43CurtainTitle"></strong><span>Loading hole map…</span>';
      document.body.append(c);
    }
    const title = $('first43CurtainTitle');
    if (title) title.textContent = holeId ? 'Hole ' + holeId : 'Roscommon Golf Club';
    c.hidden = false;
  }
}
function syncFirstBootGuard(enteringPlay) {
  if (!enteringPlay) { clearFirstTransition(false); return; }
  const st = firstScreenState();
  if (st.eligible && !firstScreen.mapUnavailable && !pending && !planOpen && !firstShotPanel) {
    const readyNow = !!($('first43') && window.roscommonFirst?.ready && firstScreen.identity === st.identity);
    if (!readyNow) showFirstTransition(st.holeId, !!($('first43Old') || ($('first43') && window.roscommonFirst?.ready)));
  } else {
    clearFirstTransition(false);
  }
}
function firstScreen() {
 if (firstScreen.queued) return;
 firstScreen.queued=true;
 queueMicrotask(()=>{
   firstScreen.queued=false;
   const {holeId, entry, looking, eligible, identity} = firstScreenState();
   const container=$('playPage');
   if(mapTask91&&(!eligible||identity!==mapTask91.identity||pending||planOpen||firstShotPanel))closeMapTask91(false);
   if(!eligible || firstScreen.identity!==identity){
     firstScreen.mapUnavailable=false;
     const prevReady = !!($('first43') && window.roscommonFirst?.ready);
     firstScreen.identity=identity;
     if($('first43')){
       container.inert=false;document.body.removeAttribute('data-first43');
       if (eligible && prevReady && !pending && !planOpen && !firstShotPanel) {
         if ($('first43Old')) unmountHoleHost($('first43Old'));
         const old = $('first43');
         old.id = 'first43Old';
         old._retire45?.();
         old.inert = true;
         old.style.pointerEvents = 'none';
         old.style.visibility = 'visible';
         old.style.zIndex = '100';
       } else {
         unmountHoleHost($('first43'));
       }
     }
     delete window.roscommonFirst;
   }
   let resume=$('retryMap91');
   if(resume)resume.hidden=true;
   if(!eligible || mapTask91 || firstScreen.mapUnavailable || pending || planOpen || firstShotPanel){
     container.inert=false;
     document.body.removeAttribute('data-first43');
     clearFirstTransition(false);
     if($('first43'))$('first43').hidden=true;
     if(eligible && firstScreen.mapUnavailable && !pending && !planOpen && !firstShotPanel){
       if(!resume){resume=document.createElement('button');resume.id='retryMap91';resume.type='button';$('hud').append(resume)}
       resume.innerHTML='<span>Limited map</span><strong>Retry</strong>';
       resume.setAttribute('aria-label','Retry loading the map for Hole '+holeId);
       resume.hidden=false;
       resume.onclick=()=>{resume.hidden=true;firstScreen.mapUnavailable=false;firstScreen()}
     }
     if(trackFitPending && route==='play')fitTrackText();
     if(focusRailPending && route==='play')positionFocusRail();
     return
   }
   if($('first43')) {
     if (!window.roscommonFirst) {
       unmountHoleHost($('first43'));
     } else {
       $('first43').hidden=false;
       window.roscommonFirst?.refresh?.();
       if(!window.roscommonFirst?.ready){
         showFirstTransition(holeId, !!$('first43Old'));
         return;
       }
       clearFirstTransition(false);
       container.inert=true; document.body.setAttribute('data-first43','');return
     }
   }
   showFirstTransition(holeId, !!$('first43Old'));
   let f=document.createElement('div');
   f.id='first43';f.tabIndex=-1;f.setAttribute('role','region');f.setAttribute('aria-label','Hole '+holeId);f.style.visibility='hidden';
   let bootTimer=0;
   const roundId=entry.id, playing=entry.state.hole;
   const active=()=>firstScreen.identity===identity && f.isConnected && f.id==='first43' && route==='play' && !book.isEditing &&
     !firstScreen.mapUnavailable && n()===holeId && book.active?.id===roundId &&
     (looking ? previewSession?.hole===holeId && book.active.state.hole===playing : !previewSession && book.current?.id===roundId);
   const legacy=()=>{
     clearTimeout(bootTimer);
     if(!active())return;
     unmountHoleHost(f);clearFirstTransition(false);delete window.roscommonFirst;
     firstScreen.mapUnavailable=true;firstScreen();displayPage();

   };
   function started(){
     clearTimeout(bootTimer);
     if(!active())return;
     window.roscommonFirst.ready=true;
     // A pending shot already has a landing control. Leave replay under Drop / OB.
     if(strip.kind==='tracked')hideBar();
     if(strip.kind==='restored'){
       hideBar();
       window.roscommonFirst.restoredNotice?.();
     }
     f.style.visibility='visible';container.inert=true;document.body.setAttribute('data-first43','');clearFirstTransition(false);sizeSavePanel();
     document.title='Hole '+holeId+(looking?(window.roscommonFirst.look.done?' · Review':' · Preview'):'')+' · Roscommon 45.13.17';
   }
   function mount(){
     document.body.append(f);
     const adapterRef = window.roscommonFirst;
     loadHoleUiModule().then(mod => {
       if (!active() || window.roscommonFirst !== adapterRef) return;
       const handle = mod.mountHoleView(f, adapterRef, holeId);
       f._unmount45 = handle.unmount;
       f._retire45 = handle.retire;
     }).catch(e => {
       console.error(e);
       legacy();
     });
     bootTimer=setTimeout(()=>{if(active()&&!window.roscommonFirst?.ready&&!f.hidden){legacy()}},10000)
   }
   if(looking){
     window.roscommonFirst=holeLook43(entry,holeId,active,legacy,started);
     mount();return
   }
   // Preserve first-hole plans from previous releases. New holes get their own
   // namespace, including the point for a pending water drop.
   const planKey='roscommon.plans.43.'+roundId+(holeId===1?'':'.h'+holeId);
   // Only the position chosen for an upcoming drop is temporary. All penalty
   // counts, ball decisions, replays and shot links live in the regular round.
   const dropKey=planKey+'.drops';
   let drops={};
   try { const saved=JSON.parse(storage.getItem(dropKey)||'{}'); if(saved&&typeof saved==='object')drops=saved } catch {}
   const storeDrop=(id,p)=>{
     if(p)drops[id]={...p};else delete drops[id];
     try{storage.setItem(dropKey,JSON.stringify(drops));return true}catch{return false}
   };
   const hazardAt=p=>!active()||!validPos(p)?'outside':planLie(holeId,data(),p,boundaries(holeId));
   const canDrop=p=>validPos(p)&&!['water','out'].includes(hazardAt(p));
   const currentShot=(id,revision)=>active()&&!sheetOpen()&&!firstShotPanel&&!pending&&!book.isEditing&&
     round.state.tracking&&!holeDone(round.hole())&&round.hole().shots.at(-1)?.id===id&&revision===round.changes;
   function revisableBall(){
     if(!active())return null;
     const decision=round.ballDecision();
     if(!decision?.choices.length)return null;
     const shot=round.hole().shots.find(s=>s.id===decision.after);
     // A later water or replay correction must be undone before swapping
     // balls, otherwise the two decisions could charge the same loss twice.
     if(decision.outcome==='found'&&(shot?.waterRelief||shot?.strokeAndDistance))return null;
     return decision
   }
   function nextBall(){
     if(!active()||!round.state.tracking||holeDone(round.hole()))return null;
     const rows=round.hole().shots,s=rows.at(-1);
     if(!s)return null;
     const provisional=round.provisional?.();
     const info={id:s.id,revision:round.changes,stroke:shotStrokeNumber(rows,rows.length-1)};
     if(provisional?.status==='pending')return {...info,kind:'provisional',count:1+(provisional.extraShots?.length||0)};
     if(!s.penalty)return null;
     if(s.waterRelief){
       const at=drops[s.id];
       return {...info,kind:'drop',point:canDrop(at)?{x:at.x,y:at.y}:null,accuracy:at?.accuracy}
     }
     if(s.strokeAndDistance){
       const spot=replaySpot(rows,rows.length-1);
       return {...info,kind:'replay',point:spot.pos,lie:spot.lie,tee:spot.fromTee}
     }
     return null
   }
   let changes=0;
   // 44.1 item 1 (B): the new screen's Caddie IS the hole screen's Caddie: planCaddieShot + the same modules (caddie.js).
   const firstCaddie = () => firstScreenEngine({hole: holeId, carries: adviceCarries(), pin: savedPin(), wind: wind(),
     plays: playsEnabled(), unit, ref:caddieModel(), at: snapHalfMetre, plan: planCaddieShot});
   const adapter=window.roscommonFirst={
     roundId,holeId,active,test:!!testCase,clubhouseTrial,ready:false,legacy,
     // 44.1 item 1 (B): the app's own map / round / facts functions for the frame's engine (no copies inside the frame).
     lib: firstScreenLib,
     // The frame's tiles, Smart aim and plan: caddie.js firstScreenEngine answer (planCaddieShot untouched as .advice).
     caddieRows(from, pick = {}, lie = 'tee') {
       if (!active() || counting() || !caddieOn() || !validPos(from) || !planInputsReady()) return null;
       // As the hole screen's own views do (steadyPick, Hole 12 first): the answer already shown for this shot is kept
       // while it is still within the tie, so on a par 3 the frame holds the parent's pick across tiny moves too.
       return firstCaddie().answer(from, pick.club ? pick : {...pick, prefer: steadyPick()}, lie);
     },
     // A target he taps or drags on the frame's map, priced as the Caddie prices plans.
     caddieAt(from, point, club = null, lie = 'tee') {
       if (!active() || counting() || !caddieOn() || !validPos(from) || !validPos(point)) return null;
       return firstCaddie().target(from, point, club, lie);
     },
     // 45.12.63: how often this golfer really finds the green from here, for any target he picks (caddie.js greenChance), and the
     // record behind it. The hole screen spreads its ten balls to match, so the picture never promises more than the record.
     greenOdds(from,shares,lie='fairway'){
       if(!active()||counting()||!caddieOn()||!validPos(from))return null;
       const yards=distanceYards(holeId,from,data().green);
       return greenChance({yards,lie,shares,record:approachRecord(yards)});
     },
     // The ground under many points at once (planLie), for the ten balls and the trouble either side of them.
     liesAt(points){if(!active())return null;const d=data(),lines=boundaries(holeId);return points.map(p=>onGreen(holeId,p)?'green':validPos(p)?planLie(holeId,d,p,lines):'outside')},
     // Balls that finish where the screen puts them, priced by the same finish rule as every plan (teeplan.js finishRule).
     finishes(from,points,lie){return !active()||counting()||!caddieOn()?null:firstCaddie().finishes(from,points,lie)},
     greenRecord(from){return active()&&!counting()&&validPos(from)?approachRecord(distanceYards(holeId,from,data().green)):null},
     buzz(){buzzIfOn()},
     get course(){return active()?{...data(),par:cardHole(holeId).par,index:cardHole(holeId).index,boundary:boundaries(holeId)}:null},
     get teeWater(){return active() && !!yardageHazards(data()).water.length},
     // Use the same near edge as the course guide, filtering out hazards already behind
     // the golfer or at 0 yd (C6: never show "To bunker 0" or hazards behind the ball).
     nearestHazards(origin){
       if(!active() || !validPos(origin))return {};
       const h=data(), rings=yardageHazards(h), result={};
       const target=savedPin() || h.green;
       const toGreenX=target ? (target.x - origin.x) * h.widthM : 0;
       const toGreenY=target ? (target.y - origin.y) * h.heightM : 0;
       const toGreenLen=Math.hypot(toGreenX, toGreenY);
       const ux=toGreenLen > 0.5 ? toGreenX / toGreenLen : 0;
       const uy=toGreenLen > 0.5 ? toGreenY / toGreenLen : 0;
       for(const kind of ['water','sand']){
         let shortest=Infinity;
         for(const ring of rings[kind] || []){
           const point=closestBoundaryPoint(h,origin,ring);
           if(!point)continue;
           const distance=distanceYards(holeId,origin,point);
           if(distance < 5)continue;
           if(toGreenLen > 0.5){
             const aheadM=(point.x - origin.x) * h.widthM * ux + (point.y - origin.y) * h.heightM * uy;
             if(aheadM <= 3)continue;
           }
           if(distance<shortest){shortest=distance;result[kind]={point,ring}}
         }
       }
       return result
     },
     get ordinal(){return ordinal(holeId)},
     get startStudio(){return holeId===9&&studioTrial},
     get mapExtras91(){return active()&&!roundCounts()&&!simpleViewOn()&&hasPlayViews(n())},
     get canReplay91(){return active()&&!roundCounts()&&!!lastTracerShot11()},
     mapTask91(kind,aim){if(active())openMapTask91(kind,identity,aim)},
     get previewView91(){return phonePreview===holeId?entryParams.get('view'):null},
     get startGreenBook(){return clubhouseTrial&&testCase==='jamie'&&new URLSearchParams(location.search).get('view')==='green'&&new URLSearchParams(location.search).get('trial')==='hole'+holeId},
     get startGreen(){return approachTrial && holeId===1},
     nextBall,revisableBall,hazardAt,strokeAt:shotStrokeNumber,
     get revision(){return round.changes},
     // 44.1 (a): Track another > "Play my ball from here" records shot N+1 at his spot with no penalty, as 42.0.1's
     // playBallFromHere does (a live fix, or a ball placed somewhere new; even inside the tee's 20 m hold), with the aim
     // 42.0.x filed (his target, the Caddie's aim, or the pin). {where:false} when his position is not known: the frame asks
     // for a tap. Undo is the frame's (undoOpen), the shot it records being the last one.
     // 44.1 (b): "Aim here" on the frame is 42.0.2's accepted aim (acceptAim / ACCEPTED_AIM_KEY under the golfer's prefix), so it
     // survives a reload and belongs to the stroke on screen; Back to Caddie clears it. Casual, Caddie on.
     get acceptedAim(){
       if(!active())return null;
       const a=acceptedAimFor();
       return a?{club:a.club,aim:{...a.aim},noClub:a.noClub}:null
     },
     acceptAim(point,club){
       if(!active()||!casual()||!caddieOn())return false;
       if(!validPos(point)){if(acceptedAimFor())writeAcceptedAim(null);return true}
       const stroke=targetStroke();
       if(stroke===null)return false;
       const water=lieAt(holeId,point)==='water',known=typeof club==='string'&&bag.names().includes(club);
       writeAcceptedAim({roundId:book.current.id,hole:holeId,stroke,club:water||!known?null:club,aim:{x:point.x,y:point.y},noClub:water||!known});
       return true
     },
     // 44.1 (c): after Undo of a replay (the ball and its +1 went back whole), 42.0.6's strip words: "Replay removed · shot 2
     // again" / "Lost or out after all? Keep the +1 and play shot 3 from the tee." null when the choice no longer applies.
     replayRemoved(id){
       const h=round.hole(),i=h.shots.findIndex(s=>s.id===id),shot=h.shots[i];
       if(!active()||!shot||i!==h.shots.length-1||Number(shot.penalty)>0||holeDone(h)||book.isEditing)return null;
       const next=strokeCount(h.shots)+1;
       return {title:'Replay removed · shot '+next+' again',sub:'Lost or out after all? Keep the +1 and play shot '+(next+1)+' from '+replaySpotWords(h.shots,i)+'.'}
     },
     // "Keep the +1" (keepReplayPenalty without the parent's strip): the +1 back on the shot with its replay origin.
     keepReplay(id,revision){
       if(revision!==round.changes||!adapter.replayRemoved(id))return null;
       const i=round.hole().shots.findIndex(s=>s.id===id);
       if(!round.edit(id,{penalty:1,strokeAndDistance:true}))return null;
       replayFrom=replayOrigin(round.hole().shots,i);
       adapter.afterChange();
       const shots=round.hole().shots;
       return {text:'Shot '+shotStrokeNumber(shots,i)+' lost · +1 kept',sub:'You\'re playing '+(strokeCount(shots)+1)+' from '+replaySpotWords(shots,i)+'.'}
     },
     // 44.1 (lead, owner item 1): Track with a provisional pending asks first, as 42.0.6: "Which ball is this?" First ball · It's
     // lost · Keep playing provisional (Rule 18.3c), on 42.0.10's strip above the frame's dock; each answer records from where he
     // stands as one Undo (the frame's receipt row). {where:false} with no live fix: the frame asks for a tap instead.
     trackPending(){
       if(!active()||sheetOpen()||round.provisional?.()?.status!=='pending')return null;
       const sig=signal(true);
       if(!SOLID.includes(sig.kind)||!validPos(sig.point))return {where:false};
       askPendingProvisionalTrack(sig.point,sig,null,{frame:true});
       return {asked:true}
     },
     playHere(id,revision){
       if(!currentShot(id,revision)||nextBall()||round.provisional?.()?.status==='pending')return null;
       const h=round.hole(),shot=h.shots.at(-1);
       if(shot.waterRelief||shot.strokeAndDistance)return null;
       const sig=signal(true);
       const here=validPos(sig.point)&&(['good','fair'].includes(sig.kind)||(sig.kind==='placed'&&!isSame(sig.point,shot.pos)));
       if(!here)return {where:false};
       const target=plannedTarget(sig),adv=!validPos(target)&&casual()?caddieAdvice(sig):null;
       const aim=validPos(target)?{...target}:validPos(adv?.aim)?{...adv.aim}:validPos(pinAt())?{...pinAt()}:validPos(data()?.green)?{...data().green}:null;
       const source=validPos(target)?'chosen':validPos(adv?.aim)?'accepted':'default';
       const before=JSON.stringify(h),count=h.shots.length,firstTrack=freshTrackOf(id);
       recordShot({...sig.point},sig,null,{allowNearby:true,firstPlan:{aim,source:aim?source:null}});
       const ball=round.hole().shots.length>count?round.hole().shots.at(-1):null;
       if(!ball)return null;
       rememberAnotherBall('play-here',id,ball.id,before,firstTrack);
       changes++;caddieMemo={key:'',a:null};
       return {id:ball.id,from:{...ball.pos}}
     },
     replayNow(id,revision,confirm){
       if(!currentShot(id,revision)||nextBall())return false;
       const s=round.hole().shots.at(-1),gps=adapter.snapshot().gps;
       if(s.penalty||s.end)return false;
       if(gps.ok&&!confirm&&!within(gps.where,s.pos,Math.max(25,gps.accuracy||0)))return {confirm:true};
       const ball=replayFromShot(id,true);
       if(!ball)return false;
       replayFrom=null;
       return {id:ball.id}
     },
     earlierWater(id,revision){
       if(!active()||sheetOpen()||pending||firstShotPanel||book.isEditing||!round.state.tracking||
          revision!==round.changes||round.provisional()?.status==='pending')return false;
       const rows=round.hole().shots,i=rows.findIndex(s=>s.id===id);
       if(i<0||rows[i].penalty||!rows[i+1]||rows[i+1].drop)return false;
       return fixWater(id,true)
     },
     declare(id,revision,kind,finish){
       if(!currentShot(id,revision)||nextBall())return false;
       const s=round.hole().shots.at(-1);
       if((s.penalty&&kind!=='provisional')||!['water','lost','provisional'].includes(kind))return false;
       if(finish&&(!validPos(finish)||s.end||hazardAt(finish)!==(kind==='water'?'water':'out')))return false;
       if(kind==='provisional'){
         if(s.end)return false;
         return !!trackProvisionalBall(id,true);
       }
       // A confirmed mapped finish and its penalty are a single correction.
       const commit=()=>{
         if(finish&&!round.edit(id,{end:{...finish}}))return false;
         return kind==='water'?fixWater(id,true):fixLost(id,true)
       };
       if(kind==='water')storeDrop(id,null);
       if(finish){let ok=false;round.batch(()=>{ok=commit()});return ok}
       return commit()
     },
     placeDrop(id,revision,point,fromGPS){
       const current=nextBall();
       if(!currentShot(id,revision)||current?.kind!=='drop'||!canDrop(point))return null;
       const gps=fromGPS?adapter.snapshot().gps:null;
       if(fromGPS&&(!gps?.ok||!within(gps.where,point,2)))return null;
       const saved=storeDrop(id,fromGPS?{...point,accuracy:gps.accuracy}:point);
       manual[holeId]=true;positions[holeId]={...point};placedUsed.delete(holeId);manualHeld.add(holeId);
       savePrefs();render();return {saved}
     },
     removeOne(id,revision){
       if(!currentShot(id,revision))return false;
       const kind=nextBall()?.kind,s=round.hole().shots.at(-1);
       if(!['replay','drop'].includes(kind)||!s.penalty)return false;
       if(!round.edit(id,{penalty:s.penalty-1,waterRelief:false,strokeAndDistance:false}))return false;
       if(replayFrom?.shotId===id)replayFrom=null;
       storeDrop(id,null);manualHeld.delete(holeId);syncManualBallAfterRemoval(holeId);
       adapter.afterChange();return true
     },
     decideBall(id,revision,answer,pt){
       if(!currentShot(id,revision))return false;
       const p=round.provisional?.();
       let ok=false;
       if(p?.status==='pending'&&answer==='undo'){
         const tail=p.extraShots?.at(-1)||p.shot;
         ok=round.takeBackBall(tail.id,p.extraShots?.length?'provisional-continue':'provisional');
         if(ok)anotherBalls.delete(tail.id)
       }else if(p?.status==='pending'&&answer==='continue'){
         if(!canDrop(pt))return false;
         const tail=p.extraShots?.at(-1)||p.shot;
         if(distanceYards(holeId,tail.pos,pt)<.75)return false;
         ok=!!round.continueProvisional({pos:pt,lie:nearestLie(pt),club:null,time:Date.now(),fix:{src:'placed'},weather:wind()});
       }else if(['found','lost'].includes(answer)&&p?.status==='pending'){
         ok=round.resolveProvisional(answer)
       }else if(revisableBall()?.choices.includes(answer)){
         ok=round.changeBallDecision(answer)
       }
       if(!ok)return false;
       provisionalAsked=null;hideBar();syncManualBallAfterRemoval(holeId);adapter.afterChange();return true
     },
     replayLies(id){
       const rows=round.hole().shots,i=rows.length-1,shot=rows[i],rep=round.replayOf?.(id);
       return shot?.id===id&&rep&&!rep.fromTee&&GENERAL_LIES.includes(shot.lie)?
         replayLieChoices(replaySpot(rows,i-1).lie,shot.lie):[]
     },
     setReplayLie(id,revision,lie){
       if(!currentShot(id,revision)||!adapter.replayLies(id).includes(lie))return false;
       if(!round.edit(id,{lie}))return false;
       adapter.afterChange();return true
     },
     // Use the canonical stroke, landing and undo transactions. Never infer
     // a finish from a forecast. Only an observed position closes a stroke.
     // Catch up a forgotten drive only after an explicit review. Store a placed
     // start and an observed landing together, never a speculative second shot.
     recoverDrive(review){
       if(!active() || looking || sheetOpen() || !review || !round.state.tracking ||
          round.hole().shots.length || holeDone(round.hole()) || nextBall() ||
          round.changes!==review.revision) return false;
       const snap=adapter.snapshot(), at=snap.gps.where;
       if(!snap.gps.catchUp || !snap.gps.ok || !validPos(at) || !canDrop(at) ||
          !isSame(snap.from,review.from) || !within(review.to,at,Math.max(4,snap.gps.accuracy)))return false;
       const shot=recordShot({...snap.from},{kind:'placed',point:snap.from,estimatedTee:!snap.placed},null,{
         direct:true, landedAt:{...review.to}, lie:'tee', checkStart:!snap.placed,
         firstPlan:{aim:{...(savedPin()||data().green)},source:'default'}
       });
       if(!shot)return false;
       stopWatch.restart();changes++;caddieMemo={key:'',a:null};
       return true
     },
     record({id, count, club, aim, source, forecast, follow, relief, confirmedOrigin, manualDrive=false}) {
       if (!active() || sheetOpen() || !round.state.tracking || holeDone(round.hole())) return null;
       const h=round.hole(), last=h.shots.at(-1), snap=adapter.snapshot();
       if (h.shots.length!==count || (last?.id??null)!==id || (!last && snap.gps.catchUp && !manualDrive)) return null;
       // Only the explicit next-shot tap can join two strokes at a live fix.
       // Recheck the fix and the prior stroke at commit, including after sleep.
       const step=nextBall();
       if(step||relief){
         if(!step?.point||!relief?.point||follow||step.id!==relief.id||step.kind!==relief.kind||
            step.revision!==relief.revision||!isSame(step.point,relief.point)||!currentShot(id,step.revision))return null;
         if(step.kind==='replay'&&snap.gps.ok&&!confirmedOrigin&&!within(snap.gps.where,step.point,Math.max(25,snap.gps.accuracy||0)))
           return {confirm:true}
       }else if (follow) {
         if (!last || last.end || !snap.gps.next || !validPos(follow) || !within(follow,snap.gps.where,2)) return null;
       } else if (last && !last.end) return null;
       if (round.provisional?.()?.status==='pending') return null;
       const atTee=!last, accurate=!!follow || atTee && !manualDrive && !snap.placed && snap.gps.ok && !snap.gps.away;
       const p=step?.point || last?.end || (accurate ? snap.gps.where : snap.from);
       if (!validPos(p)) return null;
       const gpsDrop=step?.kind==='drop' && Number.isFinite(step.accuracy);
       // 44.1 (lead, d.same-as-baseline): a replay (re-tee) tracked with a live fix files that fix, as 42.0.10's Track did
       // (position the replay spot, fix {src gps, accuracyM}).
       const gpsReplay=step?.kind==='replay' && snap.gps.ok;
       const sig=accurate||gpsDrop||gpsReplay ? {kind:'good',point:p,accuracy:gpsDrop?step.accuracy:snap.gps.accuracy} :
         {kind:'placed',point:p,recordedLanding:!!last,roundTee:atTee && snap.placed,estimatedTee:atTee && !snap.placed};
       const takeAim=!counting() && validPos(aim);
       // 44.1 (lead, d.same-as-baseline): with no plan from the screen (competition, Caddie off, a recovery) the aim is filed as
       // 39.9.88-42.0.10 filed it: the pin, else the middle of the green, as 'default' (nothing chosen).
       const fallback=validPos(pinAt())?{...pinAt()}:validPos(data()?.green)?{...data().green}:null;
       const result=recordShot({...p},sig,counting()?null:club,{
         direct:true, preserveLanding:true, drop:!!step, allowNearby:!!step,
         lie:step?step.lie||nearestLie(p):atTee?'tee':follow?nearestLie(p):last.finishLie||nearestLie(p),
         firstPlan:takeAim?{aim:{...aim},source,forecast:atTee && !step && casual() && isCourse() ? forecast : null}:{aim:fallback,source:fallback?'default':null}
       });
       if (!result) return null;
       if(step)replayFrom=null;
       stopWatch.restart();
       changes++;caddieMemo={key:'',a:null};
       return {id:result.id,from:{...result.pos},saved:!book.hasUnsavedChanges};
     },
     land(id,p) {
       if(!active() || !validPos(p) || holeDone(round.hole()) || sheetOpen())return false;
       const last=round.hole().shots.at(-1);
       if(!last||last.id!==id||last.end||nextBall()||distanceYards(holeId,last.pos,p)<.75)return false;
       const apply=mapLandingAction();
       if(!apply)return false;
       apply(id,{...p});
       const moved=round.hole().shots.at(-1);
       if(moved?.id!==id||!moved.end)return false;
       changes++; caddieMemo={key:'',a:null};return true
     },
     revertLand(id){return active()&&!holeDone(round.hole())&&undoLanding(id)},
     undoOpen(id) {
       if(!active()||holeDone(round.hole()))return false;
       const s=round.hole().shots.at(-1);
       if(!s||s.id!==id||s.end)return false;
       if(nextBall())return false;
       const before=round.hole().shots,prev=before.at(-2);
       const linked=prev?.waterRelief&&s.drop, replay=round.replayOf?.(id);
       undoRecordedShot(id,{silent:true});
       if(linked||replay){
         hideBar();
         if(linked&&canDrop(s.pos))storeDrop(prev.id,s.fix?.src==='gps'?{...s.pos,accuracy:s.fix.accuracyM}:s.pos);
       }
       changes++;caddieMemo={key:'',a:null};
       return !round.hole().shots.some(a=>a.id===id)
     },
     // 44.1 (item 2): the club of the tracked shot changes through the same call as the strip's "Change club"
     // (changeShotClub -> round.edit): a Caddie aim he played to ('accepted') is set aside ('superseded') and aimAside(id)
     // then gives the words, with Keep aim and Undo, which the frame shows on its receipt.
     changeOpenClub(id,club) {
       if(!active()||holeDone(round.hole()))return false;
       const s=round.hole().shots.at(-1);
       if(!s||s.id!==id||s.end||typeof club!=='string')return false;
       if(!changeShotClub(id,club))return false;
       adapter.afterChange();return true
     },
     // The frame's Shots editor saved a draft that changed this shot's club (inside its own round.batch).
     clubChanged(id,before,wasSource,oldClub){
       if(!active()||typeof before!=='string')return false;
       return noteAimAside(id,before,wasSource,oldClub||null)
     },
     // 42.0.10's strip words for the club change that set the Caddie's aim aside, while it can still be undone exactly:
     // {state:'aside', title:'Shot 1 · Driver', words:"Caddie's 3-wood aim no longer counts"} (Keep aim | Undo), or, right after
     // Keep aim, {state:'kept', words:"Caddie's 3-wood aim kept as your aim"} (Undo). null otherwise, and always in competition.
     aimAside(id){
       if(!active()||counting()||!aimAside||aimAside.shotId!==id||aimAside.hole!==holeId)return null;
       const rows=round.hole().shots,i=rows.findIndex(s=>s.id===id),shot=rows[i];
       if(!shot)return null;
       const now=JSON.stringify(round.hole());
       const state=aimAsideLive(id)?'aside':aimAside.kept===now&&shot.aimSource==='accepted'?'kept':null;
       if(!state)return null;
       return {state,title:'Shot '+shotStrokeNumber(rows,i)+' · '+(shot.club?clubWords(shot.club):'club changed'),
         words:asideWords(aimAside.oldClub)+(state==='aside'?' no longer counts':' kept as your aim'),
         undone:'Club change taken back'+(aimAside.oldClub?' · '+clubWords(aimAside.oldClub):'')}
     },
     keepAim(id,keep=true){
       const was=adapter.aimAside(id);
       if(!was||was.state!==(keep?'aside':'kept')||!round.keepAim(id,keep))return false;
       aimAside.kept=keep?JSON.stringify(round.hole()):null;
       adapter.afterChange();return true
     },
     // Undo of the club change: the hole exactly as before it (club, clubSource, aim source), as the strip's Undo does.
     undoClubChange(id){
       if(!active()||adapter.aimAside(id)?.state!=='aside')return false;
       const {before}=aimAside;
       aimAside=null;
       if(!round.restoreHole(before))return false;
       adapter.afterChange();return true
     },
     get clubNames(){return active()?trackingNames():[]},
     get dirty(){return active()&&book.hasUnsavedChanges},
     get number(){const rows=round.hole().shots;return shotStrokeNumber(rows,rows.length)},
     get stroke(){const rows=round.hole().shots;return shotStrokeNumber(rows,Math.max(0,rows.length-1))},
     get current(){if(!active())throw new Error('This round has changed');return round},
     teeRecord(club){
       if(!active()||!casual()||counting()||!caddieOn()||book.isEditing||lookingAround()||clubhouseTrial||testCase)return null;
       const tee=round.state.tee;
       const recent=book.entries().filter(e=>{
         const h=e.state?.holes?.[holeId];
         return e.finishedAt&&e.id!==roundId&&e.source==='course'&&e.state.tee===tee&&h&&!h.pickedUp&&Number.isInteger(h.gross)&&h.gross>0
       }).sort((a,b)=>Date.parse(b.finishedAt)-Date.parse(a.finishedAt)).slice(0,10);
       const cards=recent.map(e=>e.state.holes[holeId]);
       if(cards.length<3)return null;
       // Match Gain Zone's definitions of a measured finish and a saved aim.
       // A score can stand on its own even if the tracked shots need review.
       const tracked=recent.filter(e=>{
         const h=e.state.holes[holeId];
         return h.shots?.length&&e.state.tracking!==false&&!holeFacts(holeId,h).mismatch
       });
       const confirmed=tracked.filter(e=>{
         const s=e.state.holes[holeId].shots[0];
         return club&&s.club===club&&s.clubSource==='confirmed'
       });
       const sameClub=teeShotEvidence(confirmed,holeId).measured>=3;
       const group=sameClub?confirmed:tracked;
       const evidence=teeShotEvidence(group,holeId), aims=teeShotAims(group,holeId);
       const finishes=holeTeeHistory(group,holeId).flatMap((shot,i)=>{
         if(evidence.flags[i])return [];
         const aim=aims[i];
         return [{pos:shot.pos,end:shot.end,lie:shot.lie,aim:aim?.aim,onAim:aim?.onAim}]
       });
       const clubs=new Map();
       for(const h of cards){
         const t=h.shots?.[0];
         if(!t?.club||t.lie!=='tee'||t.clubSource==='suggested'||t.penalty)continue;
         const group=clubs.get(t.club)||[];
         group.push(h.gross);clubs.set(t.club,group);
       }
       const mean=list=>(list.reduce((sum,n)=>sum+n,0)/list.length).toFixed(1);
       return {tee:teeName(tee),scores:cards.map(h=>h.gross).reverse(),avg:mean(cards.map(h=>h.gross)),
         finishes,observedClub:sameClub?club:null,aimRadiusYd:ON_AIM_YD,estimated:evidence.estimated,
         clubs:[...clubs].filter(([,v])=>v.length>=3).sort((a,b)=>b[1].length-a[1].length).slice(0,2)
           .map(([name,v])=>({name,count:v.length,avg:mean(v)}))};
     },
     history(){if(!active())return [];return book.entries().filter(e=>e.finishedAt && e.source==='course' && e.state.holes[holeId]?.shots?.length).slice(0,10)
       .map(e=>({id:e.id,tee:e.state.tee,date:e.finishedAt.slice(0,10),hole:e.state.holes[holeId]}))},
     getPlans(){try{return JSON.parse(storage.getItem(planKey)||'{}')}catch{return {}}},
     savePlans(p){
       if(!active())return false;
       try{storage.setItem(planKey,JSON.stringify(p));return true}catch{return false}
     },
     // 44.1 (owner item 6): Card opens 42.0.10's card page,
     // as the hole screen's Card does; a row or "Enter score" still opens Fix the hole.
     card(){if(active())openCard(holeId,f,null,{view:'page'})},
     saved(id){if(active()&&book.byId(id)?.finishedAt)go(savedDestination(id))},
     // 45.13.02: the arrow on the green view puts the putts away with it. They stay one tap off, on Add putts.
     leavePutting(){if(active()&&sheetOpen()==='putting-green'){puttsLatch.add(puttsLatchKey());closeSheet('back')}},
     putts(p){if(!active()||openScoreOnlyGreen79())return;if(round.state.tracking&&p&&validPos(p))showPuttingGreen(f,p);else openCard(holeId,f)},
     next(){
       if(!active()||!holeDone(round.hole()))return;
       const next=nextInOrder(holeId);
       if(next)selectHole(next);else openFinish()
     },
     // 44.1 (lead): 42.0.10's Shots fixes, from the frame's Shots: "Fix shot N" (It went in water / Lost or out of bounds /
     // club / lie ..., with their strips: "Water hazard", Undo and "Remove the +1 too", a replay from the spot, a club edit kept
     // when a replay is taken back) and "Add a shot I forgot". The same panel and sheets as 42.0.10 (the frame steps aside
     // while the panel is open and comes back when it closes).
     fix(id,detailsOnly=false){
       if(!active()||sheetOpen()||!round.state.tracking)return false;
       const shots=round.recap().shots;
       if(id&&!shots.some(s=>s.id===id))return false;
       openFirstShotPanel(id||null);
       if(!firstShotPanel)return false;
       if(!detailsOnly){if(id)openFixFor(id);else openForgotFor()}
       return true
     },
     get canForget(){return active()&&round.state.tracking&&canForgetShot(round.hole().shots)},
     totals17(from,to,mark){
       if(!active() || !caddieOn() || !casual() || counting() || preview() || book.isEditing ||
          holeDone(round.hole()) || lookingAround() || clubhouseTrial || testCase)return;
       showFinishComparison({enabled:true,hole:holeId,from,to,totals:courseProfile().trialTotals},unit,mark?'Your target':savedPin()?'Flag':'Centre of green');
     },
     open(what){
       if(!active())return;
       if(what==='test-menu'||(what==='home'&&clubhouseTrial)){
         location.assign(new URL('../#welcome',window.location.href).href);return
       }
       if(what==='try-tracking'&&!testCase&&!round.state.tracking){
         const mode=counting()?'competition':'jamie';
         location.assign(new URL('./?test='+mode+'&trial=hole'+holeId+'#new-test',window.location.href).href);return
       }
       if(what==='home')go('home');
       if(what==='holes')openRoundSheet();
       if(what==='tee' && canMoveRoundTee())openRoundTeeEditor(f);
       if(what==='pin'&&!counting())openPin(f);
       if(what==='gps')openGpsQuickSheet(f);
       if(what==='stats'&&!counting())go('stats/gain-zone/'+holeId+'/'+round.state.tee);
       if(what==='bag')go('bag');
       if(what==='add-carries')addRoundCarries();
       if(what==='history')go('rounds');
     },
     afterChange(){if(active()){changes++; caddieMemo={key:'',a:null};savePrefs();render()}},
     snapshot() {
       if(!active())return null;
       const s=round.state, h=round.hole(), ref=teeReference(holeId,s.tee), start=roundTeeStart();
       const weather=counting()?null:s.wind;
       const {fix,coords,last,from,fresh,stopped,away,recent,manualBall,lastScoreFix,expired,teePlan,catchUp}=courseFix78(roundId,holeId,s,h,start||h.shots[0]?.pos||ref.point,nextBall);
       const next=!!(away && last && !onGreen(holeId,coords) && canDrop(coords));
       const profile=courseProfile(), carries=profile.carries;
       // Weather and plays-like distances do not require any club carries.
       const conditions=(start||ref.referenceTee===s.tee||fresh||h.shots.length>0||!!placedUsed.has(holeId))&&(!catchUp||fresh)&&!lastScoreFix&&!expired&&caddieOn()&&planInputsReady();
       const hcp=handicapFor(book.current);
       const received=Number.isInteger(hcp)?shotsReceived(hcp,cardHole(holeId).index):null;
       return {id:roundId,holeId,tee:s.tee,teeLabel:teeName(s.tee),from,
         placed:!!start,assumed:!start&&ref.tag==='estimated',fallback:!start&&ref.referenceTee!==s.tee,
         pin:savedPin(),card:cardHole(holeId),mode:s.mode,track:s.tracking,score:h.gross,picked:!!h.pickedUp,
         received,hcp,
         unit,next:nextInOrder(holeId),weather,changes,sample:false,adviceReady:profile.adviceReady,
         canCompare17:!counting()&&caddieOn()&&profile.trialTotals?.length>=2&&!book.isEditing&&!preview()&&!testCase&&!clubhouseTrial&&
           !holeDone(h)&&!expired&&(!catchUp||fresh)&&(!last||!!last.end||fresh)&&!!(fresh||start||last?.end||ref.referenceTee===s.tee),
         sampleSeen:Object.entries(s.holes).some(([k,x])=>Number(k)!==holeId&&holeStatus(x)!=='blank'),
         // Good GPS within 40 m of this set's own tee position: distances already come from the phone, so there is no tee to place.
         onMappedTee:fresh&&!start&&!h.shots.length&&ref.referenceTee===s.tee&&within(coords,ref.point,40),
         profile:carries,name:playerProfile().name||'Player',
         gps:{ok:fresh,blocked:!fresh&&!fix?.watching&&(fix?.status==='denied'||geoPermission==='denied'),next,away,catchUp,expired,teePlan,manualBall:manualBall?{...manualBall}:null,off:stopped&&!fresh,where:fresh?{...coords}:null,
           last:lastScoreFix?{...lastScoreFix}:null,lastAt:lastScoreFix?recent.time:null,
           // 45.12.61: still = he has stopped, so the next shot can be offered. lost = no usable fix for five seconds.
           still:fresh&&stopWatch.still(),lost:!fresh&&Date.now()-lastGoodFix>5000,
           accuracy:fresh?Math.round(fix.accuracy):null,watch:!!fix?.watching,status:fix?.status||'off',
           far:!fresh&&awayFromCourse(fix)!==null},
         // 44.1 (B, item 1): quiet until the parent's Caddie can answer (plan inputs loaded, carries set).
         conditions,advice:conditions&&profile.adviceReady,allowAdvice:caddieAvailable(),adviceEnabled:caddieOn(),
         canTee:canMoveRoundTee(),canPlay:!counting(),plays:playsEnabled(),
         // 44.1 (d): Make it yours, honoured on the new screen too.
         hand:leftHand()?'left':'right',wet:wetScreen(),ready:planInputsReady()};
     },
     setAdvice(){
       if(!active()||!caddieAvailable())return;
       toggleCaddie()
     },
     // 45.12.50: the phone's look, one tap away in Views.
     setScreen(next){if(active()&&['dusk','daylight','sun'].includes(next))setSetting('look',next)},
     setUnit(next){
       if(!active()||(next!=='m'&&next!=='yd')||unit===next)return;
       unit=next;
       savePrefs();
       render();
     },
     approachEdges(from){return active()?twelfthEdges(from):null},
     greenRuler(from) {
       if(!active() || !validPos(from) || onGreen(holeId,from))return {lines:[],reason:'Ball on green'};
       if(counting()||!caddieOn())return {lines:greenDistanceArcs(holeId,from,unit),enabled:prefs.competitionDistanceArcs!==false};
       const pin=goal();
       if(distanceYards(holeId,from,pin)>230)return {lines:[],reason:'Beyond '+(unit==='m'?'210.3 m':'230 yd')};
       const pool=adviceCarries();
       return {lines:greenCarryClubs(holeId,from,pin,pool),enabled:prefs.greenCarryArcs!==false,
         sample:false,reason:'Add club carries'}
     },
     carryAt(from,name){
       if(!active() || counting() || !caddieOn() || !validPos(from))return null;
       const club=adapter.snapshot().profile.find(c=>c.name===name);
       if(!club)return null;
       const arc=greenCarryClubs(holeId,from,goal(),[club])[0];
       return arc?{yards:arc.yards,n:club.courseShotCount||0,personal:club.playingTotalYd>0}:null
     },
     // Preview landing markers never enter the round. Only the explicit pin action writes.
     setBookPin(point){
       if(!active() || book.isEditing || pending || previewSession ||
          (point!==null&&(!validPos(point)||!onGreen(holeId,point))))return false;
       setPin(holeId,point);adapter.afterChange();return true
     },
     setArcs(on){
       if(!active())return;
       savePrefs(counting()||!caddieOn()?{competitionDistanceArcs:on}:{greenCarryArcs:on,greenLayer:on?'arcs':'miss'});
     },
     setTee(point) {
       if(!active()||!validPos(point)||!canMoveRoundTee()||!round.setTeeStart(point))return false;
       resetBallRecovery70(roundId,holeId);
       manual[holeId]=false;manualHeld.delete(holeId);placedUsed.delete(holeId);delete unconfirmedBalls[holeId];
       teeLocation.confirm(teeLocationKey(),null);adapter.afterChange();return true
     },
     explainPlays(from,to,source,pin){
       if(active()&&!counting()&&playsEnabled()&&validPos(from)&&validPos(to))openPlaysDetail(from,to,source,pin);
     },
     openCompInfo(trigger){
       if(active()&&counting())openCountsInfo(trigger||$('countChip'));
     },
     legAdjustment(from,to){
       if(!active()||!playsEnabled())return null;
       return playsLike(holeId,from,wind(),to)
     },
     backgroundWeather:true,
     weather(w){
       if(!active()||counting())return;
       const live=w.source==='live',at=w.at||Date.now();
       keepConditions({mph:w.mph,deg:w.deg,tempC:w.temp,byHand:!live,tempByHand:!live,
         humidity:w.humidity,pressure:w.pressure,at:live?(w.asOf||at):at,forecastAt:live?at:undefined});
       caddieMemo={key:'',a:null};render()
     },
     approach(from){
       if(!active()||!caddieOn()||onGreen(holeId,from))return null;
       const last=round.hole().shots.at(-1);
       const lie=last?.end&&isSame(last.end,from)&&last.finishLie||nearestLie(from);
       // 44.1 (e): one spot, one answer. 44.0 planned here from the raw point with the screen's club list; the hole screen's
       // Caddie (caddieAdvice) plans from its planning origin, snapped to the half metre, with courseProfile().carries and the
       // tee / green / fairway lie classes. Where `from` is that origin, its own answer (memo, steady pick) is used; elsewhere the
       // same call it makes. That answer is what 42.0.10 recorded as the shot's aim.
       const carries=adviceCarries();
       if(!carries.length||!planInputsReady())return lie==='recovery'?{point:goal(),recovery:true}:null;
       const origin=planningOrigin(signal())?.point;
       let result=validPos(origin)&&isSame(origin,from)?caddieAdvice():null;
       if(!result||result.silent){
         const shotLie=lie==='green'||(lie==='fringe'&&onGreen(holeId,from))?'green':onTee(from)?'tee':'fairway';
         result=planCaddieShot(hasPlayViews(holeId)?snapHalfMetre(from):from,shotLie,carries,savedPin(),wind(),playsEnabled());
       }
       // A lie marked Recovery with no way out found keeps the old words: check your line.
       const shot=result&&!result.silent&&result.centre?nextShot(from,lie,result,carries):null;
       return lie==='recovery'&&!shot?.chip?{point:goal(),recovery:true}:shot
     },
     hazard(from,to){return plannerHazard(yardageHazards(data()),from,to)},
     // 44.1 (item 1, parent side): the parent's own Caddie answer for a point, worked out exactly as the hole screen's
     // caddieAdvice() does (same snap, lie, carries, pin, wind, Plays Like), so the frame never needs a copy of the engine.
     // A plain copy. null in competition, with the Caddie off, with no carries or while the plan's inputs are still loading.
     caddie(from,{club=null}={}){
       if(!active()||counting()||!caddieOn()||!validPos(from)||holeDone(round.hole()))return null;
       const carries=adviceCarries();
       if(!carries.length||!planInputsReady())return null;
       const lie=onTee(from)?'tee':nearestLie(from);
       const shotLie=lie==='green'||(lie==='fringe'&&onGreen(holeId,from))?'green':lie==='tee'?'tee':'fairway';
       const a=planCaddieShot(hasPlayViews(holeId)?snapHalfMetre(from):from,shotLie,carries,savedPin(),wind(),playsEnabled(),club?{club}:{});
       if(!a||a.silent||!a.club)return null;
       try{return JSON.parse(JSON.stringify(a))}catch{return null}
     },
     // 42.0.10's words under the Caddie's club, from that same answer: the thin / provisional distance line and the close call
     // (caddieBasisLine), "Allow for crosswind from the right" (crosswindText), the par-3 "Aims short of the green: ..."
     // (caddie.js offGreen.text) and the close call in Why?'s words (closeCallText). Words only.
     caddieWords(from,opts){
       const a=adapter.caddie(from,opts);
       if(!a)return null;
       return {club:a.club.name,label:a.club.label||clubWords(a.club.name),lines:caddieBasisLine(a,false),
         cross:adviceCross(a)?.text||'',reason:a.offGreen?.text||'',
         close:[closeCallText(a.close),closeCallText(a.supportedClose)].filter(Boolean),
         // Why?'s first line (42.0.9 item 4) and 42.0.7's "You're between clubs" (both clubs, each with the app's estimate).
         model:planModelText(a.model)+' · modelled, not measured personal scoring.'+(a.weatherBasis?' '+a.weatherBasis:''),
         between:a.between?.options?.length?{head:a.between.head,line:a.between.line,gapText:a.between.gapText,
           options:a.between.options.map(o=>({name:o.name,words:o.words,stockText:o.stockText,onGreenText:o.onGreenText,note:o.note||'',recommended:!!o.recommended}))}:null}
     },
     // 44.1 (B2): 42.0.10's "Caddie's plan" with its legs, for the frame (casual, Caddie on; null in competition). The hole
     // screen's own plan, never a second one: caddieAdvice() and its legs (caddieLegs) when `from` is where the hole screen
     // plans from, otherwise the same planCaddieShot / nextLegs / nextClub caddieAdvice() would run there. Words from
     // caddie-card.js holePlanWords: the line (caddieBasisLine named, adviceCross) and Why?'s plan steps and notes.
     caddiePlan(from){
       if(!active()||counting()||!casual()||!caddieOn()||!validPos(from)||holeDone(round.hole()))return null;
       const carries=adviceCarries();
       if(!carries.length||!planInputsReady())return null;
       const origin=planningOrigin(signal())?.point;
       let a=validPos(origin)&&isSame(origin,from)?caddieAdvice():null,legs=[],next=null;
       if(a&&!a.silent)({legs,next}=caddieLegs());
       else{
         const lie=onTee(from)?'tee':nearestLie(from),tee=lie==='tee'&&cardHole().par>=4;
         const shotLie=lie==='green'||(lie==='fringe'&&onGreen(holeId,from))?'green':lie==='tee'?'tee':'fairway';
         const pin=savedPin(),w=wind(),pl=playsEnabled();
         a=planCaddieShot(hasPlayViews(holeId)?snapHalfMetre(from):from,shotLie,carries,pin,w,pl,{prefer:steadyPick()});
         legs=a&&!a.silent?nextLegs({hole:holeId,carries,pin,wind:w,plays:pl,lie:tee?'tee':'fairway',unit,ref:caddieModel()},a):[];
         next=nextClub(a,legs[0],carries);
       }
       if(!a||a.silent||!a.club)return null;
       const learned=carries.find(c=>c.name===a.club.name);
       const words=holePlanWords({advice:planForDisplay(a),legs,next,num:y=>fmt(y),basis:caddieBasisLine(a,legs.length>=2),cross:adviceCross(a)?.text||'',
         sample:a.club.source==='sample'?(learned?.spreadSource==='course'?'Sample carry distances. Spread based on your shots.':'Sample bag · estimated carry and spread.'):''});
       try{return words?JSON.parse(JSON.stringify(words)):null}catch{return null}
     },
     // The saved score belongs to the previous hole. Leave the tee, the
     // right-hand map controls and the club strip free on this one.
     // 44.1 (D2): 42.0.10 features the new screen hands back to this screen's own code (play/first/restore.js), so each one
     // stores and says exactly what 42.0.10 did: the essentials tiles (quickScorePanel / quickScoreAction), Location is off
     // (locationOff, enableGPS, beginPlace, mapPoint), Say it (sayItOn, say), the hole weather sheet (openWind), the green
     // sheet (openPin, both modes) and the 3D terrain height (terrainHeight / setTerrainHeight, prefs.relief).
     restored:{
       essentials(){return active()&&essentialsOn()?quickScorePanel(true):''},
       quickScore(act){if(active()&&typeof act==='string')quickScoreAction(act)},
       get locationOff(){return active()&&locationOff(signal())},
       // 42.0.10 (42.0.7 item 7): a score-only round with location blocked or stopped still places his ball by hand.
       get scoreOnlyOff(){
         if(!active()||round.state.tracking!==false||!essentialsOn())return false;
         const fix=adapter.snapshot().gps;
         return !fix.ok && (fix.expired || fix.off || !!fix.manualBall)
       },
       // Where he placed his ball by hand in a score-only round (the frame measures from it, as the hole screen did).
       get placed(){return active()&&round.state.tracking===false&&manual[holeId]&&validPos(positions[holeId])?{x:positions[holeId].x,y:positions[holeId].y}:null},
       locationOn(){if(active())enableGPS()},
       // "Place me on the map": the frame keeps its own placing state (a parent pending would swap the frame for the old
       // screen); the tap it sends goes through the hole screen's own place path (mapPoint with a place pending).
       place(p){if(active()&&(locationOff(signal())||adapter.restored.scoreOnlyOff)&&validPos(p)&&!pending){pending={type:'place'};mapPoint(p)}},
       enterScore(){if(active()&&!openScoreOnlyGreen79())openCard(holeId,f,null,{view:'fix'})},
       get sayIt(){return active()&&sayItOn()},
       say(line){if(active()&&sayItOn()&&typeof line==='string'&&line)say(line)},
       wind(){if(active()&&!counting())openWind()},
       green(){if(active())openPin(f)},
       putts(){
         if(!active()||preview()||book.isEditing||openScoreOnlyGreen79())return;
         const b=puttingBall(signal());
         if(b)showPuttingGreen(f,b);else openFirstGreen(f,{startedPuttingHere:true})
       },
       get height(){return active()?terrainHeight():1},
       setHeight(v){if(active()&&!counting())setTerrainHeight(v)}
     },
     positionReceipt(bounds){
       if(!active())return;
       const style=$('undoBar').style;
       // 44.1 (lead): every other 42.0.10 strip (a fix's outcome, Remove the +1 too ...) sits at the foot of the map, above the
       // frame's receipt row and dock, so it never covers the gold button (release43.css).
       style.setProperty('--strip-bottom',Math.round(window.innerHeight-bounds.bottom+8)+'px');
       // 44.1 (owner item 3): the "After 2 holes" plate, top left on the frame's map, as on the hole screen.
       document.body.style.setProperty('--plate-top',Math.round(bounds.top+10)+'px');
       document.body.style.setProperty('--plate-left',Math.round(bounds.left+10)+'px');
       // 44.1 (lead, d.running-score): beside the frame's rail, never over it (the rail is on the left in the left-hand layout).
       style.setProperty('--strip-left',Math.round(bounds.left+(leftHand()?78:9))+'px');
       style.setProperty('--strip-width',Math.round(bounds.width-87)+'px');
       if(strip.kind!=='saved')return;
       style.setProperty('--receipt-left',Math.round(bounds.left+9)+'px');
       style.setProperty('--receipt-width',Math.round(Math.min(375,bounds.width-87))+'px');
       style.setProperty('--receipt-bottom',Math.round(window.innerHeight-bounds.bottom+Math.min(96,bounds.height*.21))+'px')
     },
     // His next action in the frame closes the strip, as every 42.0.6+ undo strip closes at the next action.
     dismissReceipt(){
       if(active() && strip.kind && !$('undoBar').hidden)hideBar()
     },
     started
   };
   mount()
 })
}

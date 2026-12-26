import {deviceStorage} from './device-storage.js?v=ux-r451317r1';
// Private prototype rounds are stored independently of the course guide's scorecard.
import {HOLE_NUMBERS, FIRST_HOLE, isPilotHole} from './course.js?v=ux-r451317r1';
import {normalizeWeather, bearingDeg} from './wind.js?v=ux-r451317r1';
import {onGreen, recordedPuttStart} from './map.js?v=ux-r451317r1';
import {restoreCard, snapshotHandicap} from './round-card.js?v=ux-r451317r1';
import {TEE_COLORS, teeName} from './tee-cards.js?v=ux-r451317r1';
export {roundCardHole} from './round-card.js?v=ux-r451317r1';
const LIES = new Set(['tee', 'fairway', 'rough', 'sand', 'recovery', 'fringe', 'green', 'water', 'unknown']);
const DEFAULT_STORAGE_KEY = 'roscommon.shot-tracking.prototype.v1';
const FIRST_PUTT = 'first-putt';

function emptyHole() {
  return { shots: [], puttStart: null, putts: null, gross: null };
}

function hasPlayed(hole) {
  return hole.gross != null || hole.putts != null || !!(hole.shots.length || hole.pickedUp || hole.puttStart);
}

function emptyRound() {
  return { hole: FIRST_HOLE, startHole: FIRST_HOLE, tracking: true, mode: 'casual', wind: null, weatherHistory: [], frozenBag: null, holes: Object.fromEntries(HOLE_NUMBERS.map(n => [n, emptyHole()])) };
}

function point(value) {
  if (!value || ![value.x, value.y].every(n => Number.isFinite(n) && n >= -1 && n <= 2)) return null;
  return { x: value.x, y: value.y };
}

function teePoint(value) {
  const pos = point(value);
  return pos && pos.x >= 0 && pos.x <= 1 && pos.y >= 0 && pos.y <= 1 ? pos : null;
}

function integer(value, min) {
  return Number.isSafeInteger(value) && value >= min && value <= 99;
}

function cleanLie(value) {
  const lie = String(value || '').trim().toLowerCase();
  return LIES.has(lie) ? lie : 'unknown';
}

function cleanClub(value) {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, 40) : null;
}

function equivalent(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

const PACES = ['1-2', '3-5', '6-10', '11+'];
// 42.0.8 (item 3): a measured first putt, stored on the hole as holes[n].firstPuttFt, in feet with one decimal. The green
// editor offers 1-99 ft (1 ft steps) when the golfer's unit is yards, 0.5-30 m (0.5 m steps) when it is metres; metres are
// stored as feet (30 m = 98.4 ft). One source at a time: a measured length clears paces and paces clear it (saveGreen,
// saveScore); putts set to 0, a cleared score and a cleared hole clear it, as they clear paces.
const FEET_PER_METRE = 1 / 0.3048;
export const FIRST_PUTT_FT = Object.freeze({min: 1, max: 99});
export function cleanFirstPuttFt(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const feet = Math.round(value * 10) / 10;
  return feet >= FIRST_PUTT_FT.min && feet <= FIRST_PUTT_FT.max ? feet : null;
}
// 45.12.47: optional per-putt distance trail in feet (e.g. [24, 3] or [30, 6, 1.5]).
// Putt 1 stays aligned with firstPuttFt; later putts accept 0.5–99 ft (e.g. 1.5 ft for Tap-in).
export function cleanPuttDistancesFt(value, maxPutts = 6) {
  if (!Array.isArray(value)) return null;
  const lim = Number.isInteger(maxPutts) && maxPutts > 0 ? Math.min(maxPutts, 6) : 6;
  const out = [];
  for (let i = 0; i < Math.min(value.length, lim); i++) {
    const v = value[i];
    if (v == null) { out.push(null); continue; }
    if (typeof v !== 'number' || !Number.isFinite(v)) return null;
    const feet = Math.round(v * 10) / 10;
    if (feet < 0.5 || feet > FIRST_PUTT_FT.max) return null;
    out.push(feet);
  }
  while (out.length && out.at(-1) == null) out.pop();
  return out.length ? out : null;
}
// The stepper in metres: metres to the stored feet, and stored feet back to the nearest 0.5 m step.
export const firstPuttFtFromMetres = metres => cleanFirstPuttFt(Number(metres) * FEET_PER_METRE);
export const firstPuttMetres = feet => Number.isFinite(feet) ? Math.round(feet / FEET_PER_METRE * 2) / 2 : null;
// A corrected count changes only the putts in the saved total. It can contain
// penalties or strokes the golfer never logged. An unknown count has no delta.
// 42.0.7 (item 14, engineer D's rule, notes/requests/r307-D.md B1): with the logged strokes known (shots + penalties of a
// tracked hole), the correction first closes the gap between the card and the record and only what goes beyond it moves
// the score: 2 shots + 1 putt against a saved 4, corrected to 2 putts, stays 4 (42.0.6 made it 5). A hole whose shots and
// putts already match the card, a score-only hole, or a caller that does not pass `logged`: exactly as 42.0.6.
export function scoreAfterPuttEdit(gross, previousPutts, nextPutts, logged = null) {
  const known = Number.isInteger(logged) && logged > 0;
  const before = Number.isInteger(previousPutts) ? previousPutts : known ? 0 : null;
  if (![gross, before, nextPutts].every(Number.isInteger)) return gross;
  const change = nextPutts - before;
  if (!known || change === 0) return Number.isInteger(previousPutts) ? gross + change : gross;
  const was = logged + before;                                   // what the record added up to before the correction
  if (change > 0) return gross + Math.max(0, change - Math.max(0, gross - was));     // fill the gap first
  return gross - Math.max(0, -change - Math.max(0, was - gross));                     // take back the surplus first
}

function cleanFrozen(value) {
  if (!Array.isArray(value)) return null;
  const rows = value.filter(r => r && typeof r.name === 'string' && Number.isFinite(r.carryYd)).slice(0, 20)
    .map(r => ({name: r.name.slice(0, 40), label: typeof r.label === 'string' ? r.label.slice(0, 40) : r.name.slice(0, 40), carryYd: Math.round(r.carryYd), totalSoftYd: Number.isFinite(r.totalSoftYd) ? Math.round(r.totalSoftYd) : null}));
  return rows.length ? rows : null;
}
// A placed start may be either a golfer's own mark or a fallback tee. Only
// an explicit stamp distinguishes them, even if the coordinates coincide.
function referenceColor(fix) {
  return fix?.src === 'placed' && TEE_COLORS.includes(fix.estimatedTee) ? fix.estimatedTee : null;
}
export const estimatedTee = shot => referenceColor(shot?.fix);
export function teeEstimateLabel(shot) {
  const tee = estimatedTee(shot);
  return tee ? 'Estimated from ' + teeName(tee) + ' tee' : '';
}
function cleanFix(value) {
  if (!value || !['gps', 'placed', 'practice'].includes(value.src)) return null;
  const tee = referenceColor(value);
  if (tee) return {src:'placed', estimatedTee:tee};
  return value.src === 'gps' && Number.isFinite(value.accuracyM) ? {src: 'gps', accuracyM: Math.round(value.accuracyM * 10) / 10} : {src: value.src};
}
function replayFix(fix, previous, pos) {
  const stamp = cleanFix(fix);
  if (stamp?.src === 'placed' && !stamp.estimatedTee && estimatedTee(previous) && equivalent(previous.pos, pos)) return cleanFix(previous.fix);
  return stamp;
}
function cleanShotWeather(value) {
  if (!value || typeof value !== 'object') return null;
  const out = {};
  if (Number.isFinite(value.mph) && value.mph >= 0) {
    out.mph = Math.round(value.mph);
    if (Number.isFinite(value.deg)) out.deg = ((Math.round(value.deg) % 360) + 360) % 360;
  }
  if (Number.isFinite(value.tempC) && value.tempC >= -90 && value.tempC <= 60) {
    out.tempC = Math.round(value.tempC * 10) / 10;
  }
  return Object.keys(out).length ? out : null;
}

// One timeline per round. Keys are observation times, never the time of editing a shot.
// A manual reading wins an exact tie. A retrospective fetch cannot overwrite a live one.
const WEATHER_LIMIT = 128;
const MINUTE = 60000;
const positiveTime = t => Number.isSafeInteger(t) && t > 0 && t <= 8640000000000000;
function mergeWeather(previous, incoming) {
  const values = new Map(previous.map(w => [w.at,w]));
  const priority = {historical:1,forecast:2,manual:3};
  for (const w of incoming) {
    if (!positiveTime(w?.at)) continue;
    const reading = cleanShotWeather(w);
    if (!reading || reading.mph > 300) continue;
    const source = w.byHand || w.tempByHand || w.source==='manual' ? 'manual' :
      w.source==='historical' ? 'historical' : 'forecast';
    const old = values.get(w.at);
    if (old && priority[old.source] > priority[source]) continue;
    const item = {at:w.at,source,...reading};
    if (positiveTime(w.fetchedAt)) item.fetchedAt = w.fetchedAt;
    if (w.byHand === true) item.byHand = true;
    if (w.tempByHand === true) item.tempByHand = true;
    if (Number.isFinite(w.humidity) && w.humidity>=0 && w.humidity<=100) item.humidity = Math.round(w.humidity);
    if (Number.isFinite(w.pressure) && w.pressure>=300 && w.pressure<=1200) item.pressure = Math.round(10*w.pressure)/10;
    values.set(item.at,item);
  }
  return [...values.values()].sort((a,b)=>a.at-b.at).slice(-WEATHER_LIMIT);
}

function linkWeather(shot, readings) {
  const observation = readings.findLast(w => w.at <= shot.time && shot.time-w.at <= 45*MINUTE);
  if (observation) {
    shot.wx = observation.at;
    delete shot.weather;
  } else delete shot.wx;
}

// Use two real timestamps, including adjacent holes in playing order. Never let
// an estimate become another estimate's anchor. A one-sided gap remains unknown.
function reconcileTimeline(state) {
  const start = HOLE_NUMBERS.indexOf(state.startHole);
  const gap = [];
  let previous = null;
  for (let k=0;k<HOLE_NUMBERS.length;k++) {
    const h = state.holes[HOLE_NUMBERS[(start+k)%HOLE_NUMBERS.length]];
    for (const shot of h.shots) {
      if (shot.inserted) {
        delete shot.time;
        delete shot.weather;
        delete shot.wx;
        gap.push(shot);
        continue;
      }
      if (!positiveTime(shot.time)) {
        previous = null;
        gap.length = 0;
        continue;
      }
      const elapsed = shot.time - previous;
      if (gap.length && previous && elapsed > 0 && elapsed <= 45*MINUTE) {
        gap.forEach((s,j) => {
          s.time = Math.round(previous + elapsed*(j+1)/(gap.length+1));
          linkWeather(s,state.weatherHistory);
        });
      }
      gap.length = 0;
      previous = shot.time;
      linkWeather(shot,state.weatherHistory);
    }
    for (const ball of provisionalShots(h.provisional)) linkWeather(ball,state.weatherHistory);
  }
}

export function isClubHoleEligible(hole) {
  return !!hole && !hole.pickedUp && hole.provisional?.status !== 'pending' &&
    holeAudit(hole).difference === 0;
}
export function isClubShotEligible(hole,index) {
  const shots = hole?.shots, shot = shots?.[index];
  if (!shot || estimatedTee(shot) || estimatedTee(shots[index+1]) || !isClubHoleEligible(hole) || shot.penalty || shot.drop ||
      shots[index+1]?.drop || shot.separateFrom) return false;
  return ![shots[index-1],shot,shots[index+1]].some(s =>
    s && (s.inserted || s.approx || s.reviewDistance));
}

// Signed mph relative to the actual recorded line. Positive = headwind / from right.
// Always derive after edits. GPS finishes describe total distance, never measured carry.
// The reading that was live when a shot was hit (at most 45 minutes old), or null.
export function weatherOfShot(state, s) {
  if (!s) return null;
  const time = positiveTime(s.time) ? s.time : null;
  const source = positiveTime(s.wx) && Array.isArray(state?.weatherHistory) ? state.weatherHistory.find(w=>w?.at===s.wx) : null;
  return source && time && source.at<=time && time-source.at<=45*MINUTE ? mergeWeather([],[source])[0] ?? null : cleanShotWeather(s.weather);
}
export function shotEvidence(state,number,index) {
  const h = state?.holes?.[number], s = h?.shots?.[index];
  if (!s) return null;
  const time = positiveTime(s.time) ? s.time : null;
  const timing = !time ? 'unknown' : s.inserted ? 'estimated' : 'live';
  const weather = weatherOfShot(state,s);
  const age = weather?.at && time ? time - weather.at : null;
  const next = h.shots[index+1];
  const end = shotFinish(s,next,puttStartForDistance(+number,h.puttStart));
  const line = end && s.pos && (end.x!==s.pos.x || end.y!==s.pos.y) && HOLE_NUMBERS.includes(+number);
  let headwind = null, crosswind = null;
  if (line && weather?.mph === 0) headwind = crosswind = 0;
  else if (line && Number.isFinite(weather?.mph) && Number.isFinite(weather.deg)) {
    const rad = (weather.deg-bearingDeg(+number,s.pos,end))*Math.PI/180;
    headwind = Math.round(weather.mph*Math.cos(rad)*10)/10;
    crosswind = Math.round(weather.mph*Math.sin(rad)*10)/10;
  }
  const reliableGPS = fix => fix?.src==='gps' && Number.isFinite(fix.accuracyM) && fix.accuracyM>=0 && fix.accuracyM<=10;
  let confidence;
  if (!line || !isClubHoleEligible(h) || s.penalty || s.drop || next?.drop || s.reviewDistance ||
      !s.club || s.clubSource!=='confirmed' || !time) confidence = 'unreliable';
  else if (estimatedTee(s) || s.inserted || s.approx) confidence = 'estimated';
  else if (!isClubShotEligible(h,index) || !reliableGPS(s.fix) || headwind===null ||
      !Number.isFinite(weather?.tempC) || age===null || age<0 || age>20*MINUTE ||
      !['tee','fairway'].includes(s.lie) || !reliableGPS(next?.fix) || !equivalent(end,next.pos)) confidence = 'limited';
  else if (weather.source==='forecast' &&
      age<=15*MINUTE && s.fix.accuracyM<=5 && next.fix.accuracyM<=5) confidence = 'high';
  else confidence = 'good';
  return {time,timing,weather,headwind,crosswind,confidence,eligible:confidence==='high'||confidence==='good'};
}

// Score = tracked shots + putts + penalty strokes. Used wherever a hole is listed.
export function holeAudit(h) {
  const shots = Array.isArray(h?.shots) ? h.shots : [];
  const penalties = shots.reduce((sum, s) => sum + (Number(s.penalty) || 0), 0);
  const tracked = shots.length > 0 && Number.isInteger(h?.putts) ? shots.length + penalties + h.putts : null;
  const difference = Number.isInteger(h?.gross) && tracked !== null ? h.gross - tracked : null;
  return {tracked, penalties, difference, mismatch: difference !== null && difference !== 0};
}

// Old rounds determined distance from the next shot or first putt. For a
// newly tracked shot, null means the golfer has yet to mark where it finished.
export function shotFinish(shot, nextShot, puttStart) {
  return Object.hasOwn(shot, 'end') ? shot.end : nextShot?.pos || puttStart;
}

// Holes outside the original pilot accepted manually placed first putts anywhere.
// Keep those original measured distances in recaps and statistics. New marks on
// every hole must be on the green.
export function puttStartForDistance(number, stored) {
  return isPilotHole(number) ? recordedPuttStart(number, stored) : stored ?? null;
}

// Older pilot rounds could save two different points for the same ball on the green.
// The golfer's first-putt mark is the more precise finish for that approach.
export function alignGreenLanding(number, hole) {
  if (!isPilotHole(number) || hole?.putts === 0 || !Array.isArray(hole?.shots) || holeAudit(hole).mismatch) return;
  const ball = hole.puttStart, last = hole.shots.at(-1);
  if (last?.end && last.separateFrom !== FIRST_PUTT && ball && (last.end.x !== ball.x || last.end.y !== ball.y) &&
      onGreen(number, ball) && onGreen(number, last.end)) last.end = {x:ball.x, y:ball.y};
}

function cleanPriorLanding(value) {
  const at = point(value?.at);
  if (!at || typeof value.id !== 'string' || !value.id) return null;
  const prior = {id:value.id, at};
  if (value.addedDistanceReview === true) prior.addedDistanceReview = true;
  if (Object.hasOwn(value, 'end')) {
    prior.end = point(value.end);
    if (value.end !== null && !prior.end) return null;
  }
  return prior;
}

// 42.0.9 (item 3, the lead): where a tracked shot's aim came from, kept beside the aim (optional; older shots have none and load
// unchanged): 'chosen' (the golfer's own target), 'accepted' (the Caddie's aim he played to), 'default' (nothing was chosen: the
// pin or the middle of the green, as Track has filed since 39.9.88). Only with an aim; any other value is dropped.
// 42.0.10 (item 1): 'superseded' - the Caddie's aim the shot was tracked with ('accepted') after the golfer changed the shot's
// club (strip, Shots editor, review): that aim was the plan for the other club, so it no longer counts as his aim. The aim
// point stays stored untouched. "Keep aim" (keepAim) makes it 'accepted' again; Undo of the club change restores the hole as
// it was. 'chosen' (his own target) and 'default' (never an aim) are not changed by a club change; nor is a shot saved
// before 42.0.9 with no aimSource (the app cannot tell whether he chose that aim).
const AIM_SOURCES = ['chosen', 'accepted', 'default', 'superseded'];
// The aim source after the club of a shot changes from `was` to `now` (clubs as stored). Only a different club counts: a
// club confirmed as it was, or a club added to a shot that had none, leaves the aim as it was.
function aimAfterClubChange(shot, now) {
  if (shot.aimSource === 'accepted' && shot.club && now && now !== shot.club) shot.aimSource = 'superseded';
}
const aimWith = (aimPoint, aimSource) => aimPoint ? {aim: aimPoint, ...(AIM_SOURCES.includes(aimSource) ? {aimSource} : {})} : {};

function withForecast(f, club) {
  if (!f || !club || f.club !== club || !Number.isInteger(f.pct) || f.pct < 0 || f.pct > 100 ||
      typeof f.sample !== 'boolean' || typeof f.green !== 'boolean') return {};
  return {forecast:{club, pct:f.pct, sample:f.sample, green:f.green}};
}

function cleanShot(stored) {
  const pos = point(stored?.pos);
  if (!pos || typeof stored.id !== 'string' || !stored.id) return null;
  const club = cleanClub(stored.club);
  const aim = point(stored.aim);
  const priorLanding = cleanPriorLanding(stored.priorLanding);
  const fix = cleanFix(stored.fix);
  return {
    id: stored.id, pos, lie: cleanLie(stored.lie), club,
    ...aimWith(aim, stored.aimSource),
    ...withForecast(stored.forecast, club),
    ...(Object.hasOwn(stored, 'end') ? {end: point(stored.end)} : {}),
    ...(point(stored.end) && stored.finishLie ? {finishLie:cleanLie(stored.finishLie)} : {}),
    ...(priorLanding ? {priorLanding} : {}),
    ...(typeof stored.separateFrom === 'string' ? {separateFrom:stored.separateFrom} : {}),
    clubSource: club ? (stored.clubSource === 'confirmed' ? 'confirmed' : 'suggested') : 'unknown',
    penalty: integer(stored.penalty, 0) ? stored.penalty : 0,
    ...(stored.drop === true ? {drop: true} : {}),
    ...(stored.waterRelief === true && stored.penalty > 0 ? {waterRelief:true} : {}),
    ...(stored.strokeAndDistance === true && stored.penalty > 0 ? {strokeAndDistance:true} : {}),
    ...(stored.reviewDistance === true ? {reviewDistance:true} : {}),
    ...(stored.inserted === true ? {inserted:true} : {}),
    ...(stored.approx === true ? {approx: true} : {}),
    ...(['map', 'golfer'].includes(stored.lieSource) ? {lieSource: stored.lieSource} : {}),
    ...(Number.isFinite(stored.time) && stored.time > 0 ? {time: stored.time} : {}),
    ...(fix ? {fix} : {}),
    ...(cleanShotWeather(stored.weather) ? {weather: cleanShotWeather(stored.weather)} : {})
  };
}

// Identify the join changed by deletion. Other edits, such as a changed club or
// putt count, can safely stand when the golfer restores the shot.
function joinAt(shots, index) {
  const previous = shots[index - 1], next = shots[index];
  return JSON.stringify([previous?.id, !!previous && Object.hasOwn(previous, 'end'),
    previous?.end, next?.id, next?.pos, !!next?.drop]);
}

function canRestoreShot(hole, removed) {
  return !!removed && Number.isSafeInteger(removed.index) && removed.index >= 0 &&
    removed.index <= hole.shots.length && !hole.shots.some(s => s?.id === removed.shot.id) &&
    joinAt(hole.shots, removed.index) === removed.join;
}

function cleanDeletedShot(record) {
  const shot = cleanShot(record?.shot);
  if (!shot || !Number.isSafeInteger(record.index) || record.index < 0 || typeof record.join !== 'string') return null;
  const deletion = {shot, index:record.index, join:record.join};
  if (Object.hasOwn(record, 'previousEnd')) deletion.previousEnd = point(record.previousEnd);
  if (record.previousDistanceReview === true) deletion.previousDistanceReview = true;
  if (typeof record.previousSeparation === 'string') deletion.previousSeparation = record.previousSeparation;
  return deletion;
}

// Keep the newest deletion in the original field so older rounds and the shot log use the same Undo.
// Check each older join only when it becomes current: a later deletion can temporarily remove its neighbour.
function advanceDeletedShot(h) {
  const previous = h.earlierDeletedShots?.pop();
  if (previous) h.deletedShot = previous;
  else delete h.deletedShot;
  if (!h.earlierDeletedShots?.length) delete h.earlierDeletedShots;
}

function discardInvalidDeletions(h) {
  while (h.deletedShot && !canRestoreShot(h, h.deletedShot)) advanceDeletedShot(h);
}

// Older builds joined the preceding shot to the stroke after a middle
// deletion. Repair only a join for which the saved deletion is still valid.
export function recoverDeletedLanding(number, h) {
  const d = h?.deletedShot;
  if (!d?.shot || !Array.isArray(h.shots) || !canRestoreShot(h, d)) return;
  const previous = h.shots[d.index - 1], next = h.shots[d.index];
  if (!previous || !next || next.drop || previous.separateFrom === next.id || !equivalent(previous.end, next.pos)) return;
  previous.end = Object.hasOwn(d, 'previousEnd') ? point(d.previousEnd) : d.shot.drop ? null : point(d.shot.pos);
  previous.separateFrom = next.id;
  d.join = joinAt(h.shots, d.index);
}

// Release 2: a provisional ball, played from the same spot in case the last shot is lost (item 10).
// It sits beside the hole's shots and is never counted: not in the score, the shot log, the bag or the stats.
// "pending" waits for the golfer's answer; "not-counted" means he played his first ball. If the first ball is
// lost, the provisional becomes the next stroke (a re-tee shape) and this field goes.
const PROVISIONAL = ['pending', 'not-counted'];
function provisionalShots(p) {
  if (!p?.shot) return [];
  return Array.isArray(p.extraShots) && p.extraShots.length ? [p.shot, ...p.extraShots] : [p.shot];
}
function cleanProvisional(value, shots) {
  if (!value || typeof value !== 'object' || !PROVISIONAL.includes(value.status)) return null;
  if (typeof value.after !== 'string' || !shots.some(s => s.id === value.after)) return null;
  const shot = value.shot?.drop === true ? cleanShot(value.shot) : null;
  if (!shot || shots.some(s => s.id === shot.id)) return null;
  if (!Object.hasOwn(shot, 'end')) shot.end = null;
  const seen = new Set([...shots.map(s => s.id), shot.id]);
  const extraShots = [];
  if (Array.isArray(value.extraShots)) {
    for (const raw of value.extraShots) {
      const extra = cleanShot(raw);
      if (!extra || seen.has(extra.id)) continue;
      seen.add(extra.id);
      if (!Object.hasOwn(extra, 'end')) extra.end = null;
      extraShots.push(extra);
    }
  }
  return {after: value.after, status: value.status, shot, ...(extraShots.length ? {extraShots} : {})};
}

function discardInvalidProvisional(h) {
  if (h.provisional && !h.shots.some(s => s.id === h.provisional.after)) delete h.provisional;
  if (h.provisionalResolved && !cleanResolution(h.provisionalResolved, h.shots, h.provisional)) delete h.provisionalResolved;
}

// 42.0.7 (item 4): the golfer's answer about a provisional, kept with the hole, so "Change ball decision" works the same
// before and after a reload. "First ball" is stored already (holes[n].provisional, status 'not-counted'). "It's lost" turns
// the provisional strokes into counted shots shaped like a re-tee, so this optional record says which shots they are:
// holes[n].provisionalResolved = {outcome:'lost', after: the first ball's shot id, ids: the provisional strokes in order}.
// It is valid while the first ball carries a stroke-and-distance +1 and the provisional strokes follow it unchanged in
// order; any other edit that breaks that drops it (the answer can then no longer be changed). Old rounds have no such field.
function lostChainAt(shots, after, ids) {
  const a = shots.findIndex(s => s.id === after), first = shots[a];
  if (a < 0 || !(first.penalty > 0) || !first.strokeAndDistance || !shots[a + 1]?.drop) return -1;
  return ids.every((id, k) => shots[a + 1 + k]?.id === id) ? a : -1;
}
function cleanResolution(value, shots, provisional) {
  if (!value || typeof value !== 'object' || value.outcome !== 'lost' || provisional || typeof value.after !== 'string' || !Array.isArray(value.ids)) return null;
  const ids = value.ids.filter(id => typeof id === 'string' && id);
  if (!ids.length || ids.length !== value.ids.length || new Set(ids).size !== ids.length || ids.includes(value.after)) return null;
  return lostChainAt(shots, value.after, ids) >= 0 ? {outcome:'lost', after:value.after, ids} : null;
}

// 42.0.7 (items 1, 2): a stroke-and-distance replay, read from the stored shots alone (the same before and after a reload).
// shots[i] replays shots[i - 1] when it is a drop that follows a shot with a +1 and the stroke-and-distance marker (not water).
function isReplayAt(shots, i) {
  const ball = shots[i], lost = shots[i - 1];
  return i > 0 && !!ball?.drop && Number(lost?.penalty) > 0 && !!lost.strokeAndDistance && !lost.waterRelief;
}
// Was shots[i] played from the teeing area? The first shot of the hole (unless its lie says otherwise), or a replay of a shot
// that was. Only then is a stroke-and-distance replay a re-tee (Rule 18.2b); otherwise it is played from the earlier spot.
function fromTeeingArea(shots, i) {
  let j = i;
  while (j > 0 && isReplayAt(shots, j)) j--;
  return j === 0 && ['tee', 'unknown'].includes(shots[0]?.lie);
}
// The lie a replay of shots[i] starts from: 'tee' only from the teeing area; otherwise the lie of that spot (the lost shot's
// own lie, or the shot it replayed, where an earlier build saved 'tee'). The golfer may confirm or change it afterwards.
function replayLie(shots, i) {
  if (fromTeeingArea(shots, i)) return 'tee';
  for (let j = i; j >= 0; j--) {
    if (!['tee', 'unknown'].includes(shots[j].lie)) return shots[j].lie;
    if (!isReplayAt(shots, j)) break;
  }
  return 'unknown';
}

function restore(record) {
  const state = emptyRound();
  if (!record || record.v !== 1 || !record.round) return state;
  const saved = record.round;
  if (HOLE_NUMBERS.includes(saved.hole)) state.hole = saved.hole;
  state.tracking = saved.tracking !== false;
  state.mode = saved.mode === 'distances' ? 'distances' : 'casual';
  state.startHole = HOLE_NUMBERS.includes(saved.startHole) ? saved.startHole : FIRST_HOLE;
  Object.assign(state, restoreCard(saved));
  if (HOLE_NUMBERS.includes(saved.competitionFromHole)) state.competitionFromHole = saved.competitionFromHole;
  state.wind = state.mode === 'distances' ? null : normalizeWeather(saved.wind);
  state.weatherHistory = mergeWeather([],Array.isArray(saved.weatherHistory) ? saved.weatherHistory : []);
  state.frozenBag = cleanFrozen(saved.frozenBag);
  for (const n of HOLE_NUMBERS) {
    const source = saved.holes?.[n];
    if (!source) continue;
    const hole = state.holes[n];
    const tee = teePoint(source.teeStart);
    if (tee && TEE_COLORS.includes(source.teeStart.tee)) hole.teeStart = {...tee, tee:source.teeStart.tee};
    hole.puttStart = point(source.puttStart);
    if (Object.hasOwn(source, 'greenPin')) {
      const pin = point(source.greenPin);
      if (pin || source.greenPin === null) hole.greenPin = pin;
    }
    hole.gross = integer(source.gross, 1) ? source.gross : null;
    hole.putts = integer(source.putts, 0) ? source.putts : null;
    if (source.pickedUp === true && hole.gross === null) hole.pickedUp = true;
    if (PACES.includes(source.paces)) hole.paces = source.paces;
    const measured = cleanFirstPuttFt(source.firstPuttFt);
    if (measured !== null) hole.firstPuttFt = measured;
    const trail = cleanPuttDistancesFt(source.puttDistancesFt, hole.putts ?? 6);
    if (trail) hole.puttDistancesFt = trail;
    const ids = new Set();
    for (const stored of Array.isArray(source.shots) ? source.shots : []) {
      const shot = cleanShot(stored);
      if (!shot || ids.has(shot.id)) continue;
      ids.add(shot.id);
      hole.shots.push(shot);
    }
    const provisional = cleanProvisional(source.provisional, hole.shots);
    if (provisional) hole.provisional = provisional;
    const resolution = cleanResolution(source.provisionalResolved, hole.shots, hole.provisional);
    if (resolution) hole.provisionalResolved = resolution;
    alignGreenLanding(n, hole);
    const deletion = cleanDeletedShot(source.deletedShot);
    if (deletion) {
      hole.deletedShot = deletion;
      if (Array.isArray(source.earlierDeletedShots)) {
        const earlier = source.earlierDeletedShots.map(cleanDeletedShot).filter(Boolean);
        if (earlier.length) hole.earlierDeletedShots = earlier;
      }
      discardInvalidDeletions(hole);
      recoverDeletedLanding(n, hole);
    }
  }
  if (state.mode === 'distances' && (saved.competitionLocked === true || Object.values(state.holes).some(hasPlayed))) state.competitionLocked = true;
  reconcileTimeline(state);
  return state;
}

function browserStorage() {
  return deviceStorage();
}

export function createRound(options = {}) {
  const storage = Object.hasOwn(options, 'storage') ? options.storage : browserStorage();
  const key = options.key || DEFAULT_STORAGE_KEY;
  const history = new Map();
  let storageAvailable = Boolean(storage);
  let state = options.initialRound ? restore({v:1, round:options.initialRound}) : emptyRound(), changes = 0;
  try {
    if (storage) state = restore(JSON.parse(storage.getItem(key)));
  } catch { /* An incomplete previous record starts a fresh demo. */ }

  function persist() {
    reconcileTimeline(state);
    if (!storage) return;
    try {
      storage.setItem(key, JSON.stringify({ v: 1, round: state }));
      storageAvailable = true;
    } catch { storageAvailable = false; }
  }

  // A shot being reviewed can belong to an earlier hole. Only the playing hole is persisted.
  const reviewHole = options.reviewHole || (() => null);
  const currentHole = () => reviewHole() ?? state.hole;
  const visibleState = () => reviewHole() == null ? state : {...state, hole: currentHole()};
  const keepRecordedFinish = h => h.gross !== null || h.pickedUp === true || h.puttStart !== null;

  function hole(n = currentHole()) {
    return state.holes[n];
  }

  function teeStart(n = currentHole()) {
    const start = hole(n)?.teeStart;
    return start?.tee === (state.tee || 'white') ? {x:start.x, y:start.y} : null;
  }

  function canSetTeeStart(n = currentHole()) {
    return n === currentHole() && reviewHole() == null && !hasPlayed(hole(n));
  }

  function setTeeStart(location) {
    const pos = teePoint(location);
    if (!pos || !canSetTeeStart()) return false;
    const saved = {...pos, tee:state.tee || 'white'};
    if (equivalent(hole().teeStart, saved)) return true;
    return apply(h => { h.teeStart = saved; });
  }

  function apply(change) {
    const current = hole();
    const before = JSON.stringify(current);
    change(current);
    alignGreenLanding(currentHole(), current);
    discardInvalidDeletions(current);
    discardInvalidProvisional(current);
    if (before === JSON.stringify(current)) return false;
    if (state.mode === 'distances' && hasPlayed(current)) state.competitionLocked = true;
    history.set(currentHole(), batchBefore ?? before);
    changes++;
    persist();
    return true;
  }

  function lieAt(pos, fallback) {
    return options.lieAt ? cleanLie(options.lieAt(currentHole(), pos)) : cleanLie(fallback);
  }

  // A penalty drop breaks the chain, as can a gap between an approach and the first putt.
  function relink(h, keepLastFinish = false, {start, joinAll = false} = {}) {
    const shots = h.shots;
    for (let i = 0; i < shots.length - 1; i++) {
      const shot = shots[i], next = shots[i + 1];
      // Adding or moving one start must not rewrite unrelated recorded landings.
      if (!joinAll && shot !== start && next !== start) continue;
      if (shot.separateFrom === next.id && !joinAll) continue;
      delete shot.separateFrom;
      if (next.drop) {
        // Old/manual records can omit end; explicitly keep an unknown finish
        // rather than letting another view infer it from the drop position.
        if (!Object.hasOwn(shot, 'end')) shot.end = null;
        continue;
      }
      // A newly tracked start confirms the finish. Afterward a golfer can
      // correct that finish independently of the following GPS-recorded start.
      if (next.fix?.src !== 'gps' || next === start || !shot.end || joinAll) shot.end = {...next.pos};
    }
    const last = shots.at(-1), puttStart = recordedPuttStart(currentHole(), h.puttStart);
    if (last && (joinAll || last === start) && puttStart && (last.separateFrom !== FIRST_PUTT || joinAll) && !(keepLastFinish && Object.hasOwn(last, 'end'))) {
      last.end = {...puttStart};
      if (last.separateFrom === FIRST_PUTT) delete last.separateFrom;
    }
  }

  function recordWeather(readings) {
    const next = mergeWeather(state.weatherHistory,Array.isArray(readings) ? readings : [readings]);
    if (equivalent(next,state.weatherHistory)) return false;
    state.weatherHistory = next;
    persist();
    return true;
  }

  function configure(config = {}) {
    const {hole: n, tracking, mode, startHole, wind, frozenBag} = config;
    const updates = {};
    if (HOLE_NUMBERS.includes(startHole)) updates.startHole = startHole;
    if (Object.hasOwn(config, 'playingHandicap') || config.handicapMethod === 'index') {
      Object.assign(updates, snapshotHandicap(config, state));
    }
    if (Array.isArray(config.weatherHistory)) updates.weatherHistory = mergeWeather(state.weatherHistory,config.weatherHistory);
    if (wind !== undefined) updates.wind = normalizeWeather(wind);
    if (frozenBag !== undefined) updates.frozenBag = cleanFrozen(frozenBag);
    if (reviewHole() == null && HOLE_NUMBERS.includes(Number(n))) updates.hole = Number(n);
    if (typeof tracking === 'boolean') updates.tracking = tracking;
    if (['casual', 'distances'].includes(mode) && mode !== state.mode) {
      const played = Object.values(state.holes).some(hasPlayed);
      if (mode === 'distances' || (!played && !state.competitionLocked && !state.competitionFromHole)) {
        updates.mode = mode;
        if (mode === 'distances' && played) {
          updates.competitionFromHole = state.hole;
          updates.competitionLocked = true;
        }
      } else delete updates.frozenBag;
    }
    if ((updates.mode ?? state.mode) === 'distances') updates.wind = null;
    if (Object.entries(updates).some(([k, v]) => JSON.stringify(state[k]) !== JSON.stringify(v))) {
      Object.assign(state, updates);
      persist();
    }
    return visibleState();
  }

  // One user action may make several changes. Undo then goes back to before the first of them.
  let batchBefore = null;
  function batch(work) {
    if (batchBefore !== null) return work();
    batchBefore = JSON.stringify(hole());
    try { return work(); } finally { batchBefore = null; }
  }

  function mark({ pos: location, lie, club, forecast, suggestedClub, aim = null, aimSource = null, penalty = 0, drop = false, afterId, allowDuplicate = false, trackFinish = false, preserveLanding = false, reviewDistance = false, time, fix, approx = false } = {}) {
    const pos = point(location);
    if (!state.tracking || !pos || !integer(penalty, 0)) return null;
    const shots = hole().shots;
    if (trackFinish) {
      const previous = shots.at(-1);
      // An explicit drop can follow a penalised shot whose finish is unknown.
      // That earlier null stays unmeasured and must not block later tracking.
      if (previous?.end === null && !(drop && previous.penalty && afterId === undefined)) return null;
    }
    let index = shots.length;
    if (afterId === null) index = 0;
    else if (afterId !== undefined) {
      const previous = shots.findIndex(s => s.id === afterId);
      if (previous === -1) return null;
      index = previous + 1;
    }
    if (!allowDuplicate) {
      const same = [shots[index - 1], shots[index]].find(s =>
        s && Math.abs(s.pos.x - pos.x) < 0.000001 && Math.abs(s.pos.y - pos.y) < 0.000001
      );
      if (same) return same;
    }
    const confirmed = cleanClub(club);
    const suggestion = state.mode === 'casual' ? cleanClub(suggestedClub) : null;
    const previousShot = shots[index - 1];
    const stamp = drop && previousShot?.penalty && !previousShot.waterRelief
      ? replayFix(fix, previousShot, pos) : cleanFix(fix);
    const inserted = afterId !== undefined || (!trackFinish && (approx || stamp?.src === 'placed'));
    const aimPoint = point(aim);
    let startLie = lie == null ? lieAt(pos, 'unknown') : cleanLie(lie);
    // 42.0.7 (item 1): a replay of a shot that was not played from the teeing area is never saved as a tee shot, whichever
    // screen asked for it: it starts with the lie of the spot it is played from. A golfer's own later choice (edit) stands.
    if (startLie === 'tee' && drop === true && index > 0 && isReplayAt([...shots.slice(0, index), {drop:true}], index)) startLie = replayLie(shots, index - 1);
    const shot = {
      id: globalThis.crypto?.randomUUID?.() || 's-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
      pos,
      ...aimWith(aimPoint, aimSource),
      ...withForecast(state.mode === "casual" && !index && startLie === "tee" && aimPoint ? forecast : null, confirmed),
      ...(trackFinish ? {end: null} : {}),
      ...(drop === true && index > 0 ? {drop: true} : {}),
      lie: startLie,
      lieSource: 'map',
      club: confirmed || suggestion,
      clubSource: confirmed ? 'confirmed' : suggestion ? 'suggested' : 'unknown',
      penalty,
      ...(reviewDistance ? {reviewDistance:true} : {}),
      ...(approx ? {approx: true} : {}),
      ...(inserted ? {inserted:true} : Number.isFinite(time) && time > 0 ? {time} : {}),
      ...(stamp ? {fix: stamp} : {})
    };
    // A finish selected by the player belongs to that spot, never a drop,
    // a separately measured GPS position or a replay.
    const linked = shots[index-1];
    if (!drop && index === shots.length && linked?.finishLie && linked.end && equivalent(linked.end,pos)) {
      shot.lie = linked.finishLie;
      shot.lieSource = 'golfer';
    }
    if (trackFinish && !drop && index === shots.length && index > 0) {
      // The Track action can already have closed the drive in this batch.
      // Keep just its old finish, so deleting an accidental Track works after reload.
      const previous = batchBefore === null ? shots[index - 1] : JSON.parse(batchBefore).shots[index - 1];
      if (previous?.id === shots[index - 1].id) shot.priorLanding = {
        id:previous.id, at:{...pos},
        ...(!previous.reviewDistance && shots[index - 1].reviewDistance ? {addedDistanceReview:true} : {}),
        ...(Object.hasOwn(previous, 'end') ? {end:previous.end} : {})
      };
    }
    apply(h => {
      const previous = h.shots[index - 1];
      if (preserveLanding && previous?.end && !equivalent(previous.end, pos)) previous.separateFrom = shot.id;
      h.shots.splice(index, 0, shot);
      // A shot played on after an unanswered provisional means he found his first ball (D4).
      if (h.provisional?.status === 'pending' && h.shots.findIndex(s => s.id === h.provisional.after) < index) h.provisional.status = 'not-counted';
      relink(h, keepRecordedFinish(h) && index < h.shots.length - 1, {start:shot});
    });
    return shot;
  }

  // Undoing an ordinary Track, or marking it as a drop, can uncover a
  // previously estimated finish. Only undo the join if it still matches.
  function restoreFinishBeforeTrack(previous, shot, tracked) {
    if (!previous) return false;
    const fresh = tracked?.shotId === shot.id && tracked.before;
    const prior = shot.priorLanding || (fresh ? JSON.parse(tracked.before).shots.at(-1) : null);
    const at = shot.priorLanding?.at || tracked?.point;
    if (prior?.id !== previous.id || !equivalent(previous.end, at) || !equivalent(shot.pos, at)) return false;
    if (prior.addedDistanceReview) delete previous.reviewDistance;
    if (Object.hasOwn(prior, 'end')) previous.end = prior.end;
    else delete previous.end;
    return true;
  }

  function edit(id, values = {}, tracked = null) {
    const shot = hole().shots.find(s => s.id === id);
    // A provisional ball shot's club can be changed like any shot's. Nothing else about it is edited.
    const provBall = !shot && id ? provisionalShots(hole().provisional).find(s => s.id === id) : null;
    if (provBall && Object.keys(values).length === 1 && Object.hasOwn(values, 'club')) {
      apply(h => {
        const ball = provisionalShots(h.provisional).find(s => s.id === id);
        if (!ball) return;
        aimAfterClubChange(ball, cleanClub(values.club));
        ball.club = cleanClub(values.club);
        ball.clubSource = ball.club ? 'confirmed' : 'unknown';
      });
      return provisionalShots(hole().provisional).find(s => s.id === id) || null;
    }
    if (!shot) return null;
    const pos = point(values.pos);
    const end = point(values.end);
    if ((Object.hasOwn(values, 'pos') && !pos) ||
        (Object.hasOwn(values, 'end') && !end) ||
        (Object.hasOwn(values, 'penalty') && !integer(values.penalty, 0))) return null;
    apply(h => {
      const index = h.shots.indexOf(shot);
      let changedStart = false;
      if (pos && !equivalent(pos, shot.pos)) {
        shot.pos = pos;
        delete shot.forecast;
        delete shot.approx;
        if (shot.fix?.src === 'gps' || estimatedTee(shot)) shot.fix = {src:'placed'};
        // The map may fill in a lie. It never replaces one the golfer chose, and a tee shot stays a tee shot.
        const keepTee = index === 0 && shot.lie === 'tee';
        if (options.lieAt && !Object.hasOwn(values, 'lie') && shot.lieSource !== 'golfer' && !keepTee) shot.lie = lieAt(pos, shot.lie);
        changedStart = true;
      }
      if (Object.hasOwn(values, 'lie')) {
        const lie = cleanLie(values.lie);
        if (lie !== shot.lie) { shot.lie = lie; shot.lieSource = 'golfer'; }
      }
      if (Object.hasOwn(values, 'drop') && !!shot.drop !== (values.drop === true && index > 0)) {
        if (values.drop === true && index > 0) {
          restoreFinishBeforeTrack(h.shots[index - 1], shot, tracked);
          shot.drop = true;
        } else delete shot.drop;
        changedStart = true;
      }
      if (end) {
        if (index === h.shots.length - 1 && h.puttStart && h.gross == null && !h.pickedUp &&
            shot.separateFrom !== FIRST_PUTT && !onGreen(currentHole(), end)) clearPendingPutting(h);
        if (!shot.end || !equivalent(shot.end,end)) delete shot.finishLie;
        shot.end = end;
        const next = h.shots[index + 1];
        if (next && !next.drop && next.fix?.src !== 'gps' && shot.separateFrom !== next.id) {
          if (estimatedTee(next) && !equivalent(next.pos,end)) next.fix = {src:'placed'};
          next.pos = {...end};
          if (options.lieAt && next.lieSource !== 'golfer') next.lie = lieAt(end, next.lie);
        } else if (!next && h.puttStart && shot.separateFrom !== FIRST_PUTT &&
            h.putts !== 0 && onGreen(currentHole(), end)) {
          h.puttStart = {...end};
        }
      }
      if (Object.hasOwn(values, 'finishLie') && shot.end) {
        if (values.finishLie) shot.finishLie = cleanLie(values.finishLie);
        else delete shot.finishLie;
      }
      if (Object.hasOwn(values, 'club')) {
        if (shot.club !== cleanClub(values.club)) delete shot.forecast;
        aimAfterClubChange(shot, cleanClub(values.club));
        shot.club = cleanClub(values.club);
        shot.clubSource = shot.club ? 'confirmed' : 'unknown';
      }
      if (Object.hasOwn(values, 'penalty')) {
        shot.penalty = values.penalty;
        if (!shot.penalty) {
          delete shot.waterRelief;
          delete shot.strokeAndDistance;
        } else {
          if (values.waterRelief === true) { shot.waterRelief = true; delete shot.strokeAndDistance; }
          else if (values.waterRelief === false) delete shot.waterRelief;
          if (values.strokeAndDistance === true) { shot.strokeAndDistance = true; delete shot.waterRelief; }
          else if (values.strokeAndDistance === false) delete shot.strokeAndDistance;
        }
      } else {
        if (values.waterRelief === true && shot.penalty > 0) { shot.waterRelief = true; delete shot.strokeAndDistance; }
        else if (values.waterRelief === false) delete shot.waterRelief;
        if (values.strokeAndDistance === true && shot.penalty > 0) { shot.strokeAndDistance = true; delete shot.waterRelief; }
        else if (values.strokeAndDistance === false) delete shot.strokeAndDistance;
      }
      if (values.reviewDistance === true) shot.reviewDistance = true;
      if (values.reviewDistance === false) delete shot.reviewDistance;
      if (values.approx === false) delete shot.approx;
      if (end || changedStart) relink(h, keepRecordedFinish(h), {start:changedStart ? shot : undefined});
    });
    return shot;
  }

  // 42.0.10 (item 1): "Keep aim" after a club change: the Caddie's aim he played to counts again ('superseded' -> 'accepted').
  // keep=false takes that back (its Undo). Nothing else about the shot changes.
  function keepAim(id, keep = true) {
    const find = h => h.shots.find(s => s.id === id) || provisionalShots(h.provisional).find(s => s.id === id);
    const shot = find(hole()), from = keep ? 'superseded' : 'accepted';
    if (!shot || !point(shot.aim) || shot.aimSource !== from) return false;
    return apply(h => { find(h).aimSource = keep ? 'accepted' : 'superseded'; });
  }

  // Puts the current hole back as it was (a copy taken before an action), as one change.
  function restoreHole(json) {
    const was = JSON.parse(json);
    return apply(h => { for (const k of Object.keys(h)) delete h[k]; Object.assign(h, was); });
  }

  function remove(id, tracked) {
    const index = hole().shots.findIndex(s => s.id === id);
    return index >= 0 && apply(h => {
      const [removed] = h.shots.splice(index, 1);
      const previous = h.shots[index - 1], next = h.shots[index];
      const previousEnd = previous && Object.hasOwn(previous, 'end') ? {previousEnd:previous.end} : {};
      const previousDistanceReview = previous?.reviewDistance && removed.priorLanding?.addedDistanceReview ? {previousDistanceReview:true} : {};
      const previousSeparation = previous?.separateFrom ? {previousSeparation:previous.separateFrom} : {};
      const keepFinish = keepRecordedFinish(h);
      if (previous && index === h.shots.length) {
        if (keepFinish && !Object.hasOwn(previous, 'end')) {
          // Capture a legacy finish before its following stroke disappears.
          previous.end = removed.drop ? null : {...removed.pos};
        } else if (!keepFinish && !removed.drop && !h.puttStart) {
          if (removed.priorLanding || tracked?.before) restoreFinishBeforeTrack(previous, removed, tracked);
          else if (tracked?.closedShotId === previous.id &&
              equivalent(previous.end, tracked.point) && equivalent(removed.pos, tracked.point)) previous.end = null;
        }
      }
      if (previous && next) {
        // A missing shot leaves two distinct ball positions. For an older
        // round whose drive had no explicit finish, freeze its original endpoint.
        if (!Object.hasOwn(previous, 'end')) previous.end = removed.drop ? null : {...removed.pos};
        previous.separateFrom = next.id;
      }
      alignGreenLanding(currentHole(), h);
      if (h.deletedShot) (h.earlierDeletedShots ??= []).push(h.deletedShot);
      h.deletedShot = {shot:removed, index, join:joinAt(h.shots, index), ...previousEnd, ...previousSeparation, ...previousDistanceReview};
    });
  }

  function restoreDeletedShot(id) {
    const h = hole(), removed = h.deletedShot;
    if (!removed || removed.shot.id !== id || !canRestoreShot(h, removed)) return false;
    return apply(h => {
      const previous = h.shots[removed.index - 1];
      if (previous) {
        if (Object.hasOwn(removed, 'previousEnd')) previous.end = removed.previousEnd;
        else delete previous.end;
        if (removed.previousDistanceReview) previous.reviewDistance = true;
        if (removed.previousSeparation) previous.separateFrom = removed.previousSeparation;
        else delete previous.separateFrom;
      }
      h.shots.splice(removed.index, 0, removed.shot);
      advanceDeletedShot(h);
    });
  }

  // Joins every shot on this hole to the next. Used by "Join" on a round saved before the chain rule.
  function join() {
    return apply(h => relink(h, false, {joinAll:true}));
  }

  function undo() {
    const n = currentHole();
    const previous = history.get(n);
    if (!previous) return false;
    state.holes[n] = JSON.parse(previous);
    history.delete(n);
    changes++;
    persist();
    return true;
  }

  function separateLanding(h) {
    const last = h.shots.at(-1);
    if (!last || !Object.hasOwn(last, 'end')) return false;
    // A recorded miss stays where it landed. A completed log may also deliberately leave
    // the finish unknown. A live, unfinished shot can be landed by marking the green ball.
    return last.end ? !onGreen(currentHole(), last.end) : keepRecordedFinish(h);
  }

  function movePuttStart(location) {
    return saveGreen({ball:location});
  }

  function startPutting(location) {
    if (!state.tracking || !location || recordedPuttStart(currentHole(), hole().puttStart)) return false;
    return movePuttStart(location);
  }

  // A legacy approach can use the first putt as its only recorded finish.
  function clearFirstPutt(h) {
    const last = h.shots.at(-1), puttStart = puttStartForDistance(currentHole(), h.puttStart);
    if (puttStart && last && !Object.hasOwn(last, 'end')) last.end = {...puttStart};
    if (last?.separateFrom === FIRST_PUTT) delete last.separateFrom;
    h.puttStart = null;
  }

  function clearPendingPutting(h) {
    clearFirstPutt(h);
    h.putts = null;
    delete h.paces;
    delete h.firstPuttFt;
    delete h.puttDistancesFt;
  }

  function writePutts(h, count) {
    h.putts = count;
    if (count === 0) {
      clearFirstPutt(h);
      delete h.paces;
      delete h.firstPuttFt;
      delete h.puttDistancesFt;
    } else if (Number.isInteger(count) && Array.isArray(h.puttDistancesFt)) {
      const trimmed = cleanPuttDistancesFt(h.puttDistancesFt.slice(0, count), count);
      if (trimmed) h.puttDistancesFt = trimmed;
      else delete h.puttDistancesFt;
    }
  }

  function setPutts(count) {
    if (count !== null && !integer(count, 0)) return false;
    return saveGreen({putts:count});
  }

  // An active tracked hole can be finished from the green or returned to play
  // by moving its last landing onto the fringe. Both operations are one undo.
  // 42.0.8 (item 3): firstPuttFt as in saveGreen (undefined keeps, null deletes, a length sets it and clears paces).
  function saveTrackedGreen({shotId, landing, pin, putts, gross, firstPuttFt, puttDistancesFt, linkBallToLastShot = true} = {}) {
    const h = hole(), last = h.shots.at(-1), number = currentHole();
    if (shotId !== (last?.id ?? null) || h.gross !== null || h.pickedUp) return false;
    if (firstPuttFt != null && cleanFirstPuttFt(firstPuttFt) === null) return false;
    if (puttDistancesFt != null && cleanPuttDistancesFt(puttDistancesFt, putts ?? h.putts ?? 6) === null) return false;
    const ball = point(landing), flag = point(pin);
    if ((landing !== undefined && !ball) || (pin != null && !onGreen(number, flag))) return false;
    const outside = ball && !onGreen(number, ball);
    const scoring = putts !== undefined;
    if ((scoring && (!integer(putts, 0) || outside)) || (gross !== undefined && !scoring)) return false;
    const tracked = scoring && state.tracking ? holeAudit({shots:h.shots, putts}).tracked : null;
    const total = gross ?? tracked;
    if (scoring && (!integer(total, 1) || total <= putts)) return false;

    apply(h => {
      if (pin !== undefined) h.greenPin = flag;
      if (ball) {
        // A placed position may still be the start of the final stroke. Keep
        // a separately marked ball or missing approach out of that shot's yardage.
        if (last) {
          const joined = state.tracking && linkBallToLastShot && total === tracked && (outside || !equivalent(last.pos, ball));
          if (joined) {
            last.end = {...ball};
            if (last.separateFrom === FIRST_PUTT) delete last.separateFrom;
          } else {
            if (!Object.hasOwn(last, 'end')) last.end = null;
            if (!outside) last.separateFrom = FIRST_PUTT;
          }
        }
        if (outside) clearPendingPutting(h);
        else if (putts !== 0) h.puttStart = ball;
      }
      if (scoring) {
        h.putts = putts;
        h.gross = total;
        if (putts === 0) {
          clearFirstPutt(h);
          delete h.paces;
          delete h.firstPuttFt;
          delete h.puttDistancesFt;
        }
      }
      if (firstPuttFt === null) delete h.firstPuttFt;
      else if (firstPuttFt !== undefined && !outside && h.putts !== 0) { h.firstPuttFt = cleanFirstPuttFt(firstPuttFt); delete h.paces; }
      if (puttDistancesFt === null) delete h.puttDistancesFt;
      else if (puttDistancesFt !== undefined && !outside && h.putts !== 0) {
        const cleaned = cleanPuttDistancesFt(puttDistancesFt, h.putts ?? 6);
        if (cleaned) {
          h.puttDistancesFt = cleaned;
          if (cleaned[0] != null) delete h.paces; // A trail alone contains estimates, never a measurement.
        } else delete h.puttDistancesFt;
      }
    });
    return true;
  }

  // The green editor commits its changed fields together so one Undo restores
  // the score, flag and approach. Merely recording a count never relocates a shot.
  // 42.0.8 (item 3): firstPuttFt is the measured first putt in feet (null clears it). When both it and paces are given,
  // the measured length wins, as it does in facts.js holeFacts.
  function saveGreen({ball, pin, putts, gross, paces, firstPuttFt, puttDistancesFt, pickedUp, linkBallToLastShot = true} = {}) {
    const finish = recordedPuttStart(currentHole(), point(ball)), flag = point(pin);
    if ((ball != null && !finish) || (pin != null && !onGreen(currentHole(), flag))) return false;
    if (gross !== undefined && !integer(gross, 1)) return false;
    if (pickedUp !== undefined && (pickedUp !== true || gross !== undefined)) return false;
    if (putts != null && !integer(putts, 0)) return false;
    if (paces != null && !PACES.includes(paces)) return false;
    if (firstPuttFt != null && cleanFirstPuttFt(firstPuttFt) === null) return false;
    const h = hole();
    const count = putts === undefined ? h.putts : putts;
    if (puttDistancesFt != null && cleanPuttDistancesFt(puttDistancesFt, count ?? 6) === null) return false;
    const logged = state.tracking !== false && h.shots.length ? h.shots.length + h.shots.reduce((t, s) => t + (Number(s.penalty) || 0), 0) : null;
    const total = pickedUp ? null : gross ?? scoreAfterPuttEdit(h.gross, h.putts, count, logged);
    if (total !== null && !integer(total, 1)) return false;
    if ((putts !== undefined || gross !== undefined) && total !== null && count !== null && count >= total) return false;
    // The Card can save an explicit first-putt mark without the Green editor.
    // Keep that measured putt, but never use it to bridge a mismatch in shot count.
    const linkFinish = linkBallToLastShot && !pickedUp &&
      !holeAudit({shots:h.shots, gross:total, putts:count}).mismatch;

    return apply(h => {
      const separate = finish && separateLanding(h);
      if (total !== null) { h.gross = total; delete h.pickedUp; }
      if (pickedUp) { h.gross = null; h.pickedUp = true; }
      if (putts !== undefined) writePutts(h, putts);
      if (paces === null) delete h.paces;
      else if (paces !== undefined && count !== 0) { h.paces = paces; delete h.firstPuttFt; if (h.puttDistancesFt) h.puttDistancesFt[0] = null; }
      if (firstPuttFt === null) delete h.firstPuttFt;
      else if (firstPuttFt !== undefined && count !== 0) { h.firstPuttFt = cleanFirstPuttFt(firstPuttFt); delete h.paces; }
      if (puttDistancesFt === null) delete h.puttDistancesFt;
      else if (puttDistancesFt !== undefined && count !== 0) {
        const cleaned = cleanPuttDistancesFt(puttDistancesFt, count ?? 6);
        if (cleaned) {
          h.puttDistancesFt = cleaned;
          if (cleaned[0] != null) delete h.paces; // A trail alone contains estimates, never a measurement.
        } else delete h.puttDistancesFt;
      }
      if (pin !== undefined) h.greenPin = flag;
      if (ball === null) clearFirstPutt(h);
      if (finish) {
        const last = h.shots.at(-1);
        if (last && !linkFinish && !Object.hasOwn(last, 'end')) last.end = null;
        if (last && linkFinish && !separate) last.end = {...finish};
        if (count === 0) clearFirstPutt(h);
        else h.puttStart = finish;
      }
    });
  }

  function saveScore({ gross, putts, paces, firstPuttFt, puttDistancesFt } = {}) {
    // Omission keeps the recorded count. An explicit null clears it.
    const count = putts === undefined ? hole().putts : putts;
    if (!integer(gross, 1) || (count !== null && (!integer(count, 0) || count >= gross))) return false;
    if (firstPuttFt != null && cleanFirstPuttFt(firstPuttFt) === null) return false;
    return apply(h => {
      h.gross = gross;
      delete h.pickedUp;
      if (putts !== undefined) writePutts(h, putts);
      if (PACES.includes(paces) && h.putts !== 0) { h.paces = paces; delete h.firstPuttFt; if (h.puttDistancesFt) h.puttDistancesFt[0] = null; } else if (paces === null) delete h.paces;
      // 45.12.59: the lengths ride with the count from the card too, under the same rules as saveGreen.
      if (count) {
        if (firstPuttFt === null) delete h.firstPuttFt;
        else if (firstPuttFt !== undefined) { h.firstPuttFt = cleanFirstPuttFt(firstPuttFt); delete h.paces; }
        if (puttDistancesFt !== undefined) {
          const trail = cleanPuttDistancesFt(puttDistancesFt, count);
          if (trail) h.puttDistancesFt = trail; else delete h.puttDistancesFt;
        }
      }
    });
  }

  // A hole he picked up on has no score. It is marked so the card can say so.
  function pickUp({putts} = {}) {
    if (putts != null && !integer(putts, 0)) return false;
    return apply(h => {
      h.gross = null;
      h.pickedUp = true;
      if (putts !== undefined) writePutts(h, putts);
    });
  }
  // Takes a score off a hole saved by mistake. The shots stay.
  function clearScore() {
    return apply(h => { h.gross = null; h.putts = null; delete h.pickedUp; delete h.paces; delete h.firstPuttFt; delete h.puttDistancesFt; });
  }
  function distance(n, a, b) {
    if (!a || !b || typeof options.yardsBetween !== 'function') return null;
    const yards = options.yardsBetween(Number(n), a, b);
    return Number.isFinite(yards) && yards >= 0 ? yards : null;
  }

  function recap(n = currentHole()) {
    const h = hole(n), puttStart = puttStartForDistance(n, h.puttStart);
    let running = 0;
    const shots = h.shots.map((s, index) => {
      const next = h.shots[index + 1];
      const end = isPilotHole(n) && next?.drop && !Object.hasOwn(s, 'end') ? null : shotFinish(s, next, puttStart);
      const leg = distance(n, s.pos, end);
      const yards = leg === null ? null : Math.round(leg);
      running = leg !== null && running !== null ? running + leg : null;
      return {...s, finish:end, yards, legYards:leg, cumulativeYards:running};
    });
    // Where a saved finish and the next start are more than 5 yards apart, the chain is broken.
    const gaps = [];
    h.shots.forEach((s, index) => {
      const next = h.shots[index + 1], target = next ? (next.drop ? null : next.pos) : puttStart;
      if (!Object.hasOwn(s, 'end') || !s.end || !target) return;
      const yards = distance(n, s.end, target);
      if (yards !== null && Math.round(yards) > 5) gaps.push({after: index + 1, yards:Math.round(yards), toPutt: !next});
    });
    const penalties = shots.reduce((sum, s) => sum + s.penalty, 0);
    const trackedGross = shots.length > 0 && h.putts !== null ? shots.length + penalties + h.putts : null;
    // The provisional ball (and any follow-up strokes under Rule 18.3c) is listed apart, never in shots.
    const provRaw = provisionalShots(h.provisional);
    const provList = provRaw.map((b, idx) => {
      const nextB = provRaw[idx + 1];
      const finish = Object.hasOwn(b, 'end') ? b.end : (nextB?.pos ?? null);
      const leg = distance(n, b.pos, finish);
      return {...b, finish: finish ?? null, yards: leg === null ? null : Math.round(leg), legYards: leg};
    });
    return {
      ...h, puttStart, shots, penalties, trackedGross, gaps,
      difference: h.gross !== null && trackedGross !== null ? h.gross - trackedGross : null,
      ...(provList.length ? {provisional: {...h.provisional, shot: provList[0], shots: provList}} : {})
    };
  }

  // ---- Release 2: provisional ball (item 10, D4) ----
  // A hole is still in play for a provisional while it has no score, no putts and no first putt.
  const openForProvisional = h => h.gross === null && !h.pickedUp && h.putts === null && h.puttStart === null;

  function provisional(n = currentHole()) {
    const p = hole(n)?.provisional;
    return p ? JSON.parse(JSON.stringify(p)) : null;
  }

  // Another ball from the same spot, in case the last shot is lost. Stored beside the hole, never counted.
  function trackProvisional({pos: location, lie, club, suggestedClub, aim = null, aimSource = null, time, fix} = {}) {
    const pos = point(location), h = hole(), last = h.shots.at(-1);
    if (!state.tracking || !pos || !last || h.provisional?.status === 'pending' || !openForProvisional(h)) return null;
    const confirmed = cleanClub(club);
    const suggestion = state.mode === 'casual' ? cleanClub(suggestedClub) : null;
    const stamp = replayFix(fix,last,pos), aimPoint = point(aim);
    // The same shape as a re-tee recorded by mark({drop:true, trackFinish:true}), so a lost first ball reads exactly like one.
    const shot = {
      id: globalThis.crypto?.randomUUID?.() || 's-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
      pos,
      ...aimWith(aimPoint, aimSource),
      end: null,
      drop: true,
      lie: lie == null ? lieAt(pos, 'unknown') : cleanLie(lie),
      lieSource: 'map',
      club: confirmed || suggestion,
      clubSource: confirmed ? 'confirmed' : suggestion ? 'suggested' : 'unknown',
      penalty: 0,
      ...(Number.isFinite(time) && time > 0 ? {time} : {}),
      ...(stamp ? {fix: stamp} : {})
    };
    return apply(h => { h.provisional = {after: last.id, status: 'pending', shot}; }) ? shot : null;
  }

  // Rule 18.3c: continue playing a pending provisional ball from level with or farther from the hole than the original.
  // Keeps all provisional strokes together and uncounted until the golfer resolves whether the original is found or lost.
  function continueProvisional({pos: location, lie, club, suggestedClub, aim = null, aimSource = null, time, fix} = {}) {
    const pos = point(location), h = hole(), p = h.provisional;
    if (!state.tracking || !pos || p?.status !== 'pending' || !openForProvisional(h)) return null;
    const confirmed = cleanClub(club);
    const suggestion = state.mode === 'casual' ? cleanClub(suggestedClub) : null;
    const stamp = cleanFix(fix), aimPoint = point(aim);
    const nextShot = {
      id: globalThis.crypto?.randomUUID?.() || 's-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
      pos,
      ...aimWith(aimPoint, aimSource),
      end: null,
      lie: lie == null ? lieAt(pos, 'unknown') : cleanLie(lie),
      lieSource: 'map',
      club: confirmed || suggestion,
      clubSource: confirmed ? 'confirmed' : suggestion ? 'suggested' : 'unknown',
      penalty: 0,
      ...(Number.isFinite(time) && time > 0 ? {time} : {}),
      ...(stamp ? {fix: stamp} : {})
    };
    return apply(h => {
      const prev = h.provisional.extraShots?.at(-1) || h.provisional.shot;
      if (prev) prev.end = {...pos};
      (h.provisional.extraShots ??= []).push(nextShot);
    }) ? nextShot : null;
  }

  // 'found': he plays his first ball; the provisional (and any continued strokes) stays on the map as not counted.
  // 'lost': +1 on the first ball and the provisional chain becomes the next strokes (stroke and distance).
  // Called the other way afterwards, it changes the answer (the strip's "Change"), as one undo, while the
  // first ball, or the provisional chain that replaced it, is still at the tail of an unfinished hole.
  // 42.0.7 (item 4): the answer is read from stored data only (holes[n].provisional / provisionalResolved), so "Change" and
  // "Change ball decision" offer the same thing before and after a reload. The strip's "Change" (canChangeProvisional) keeps
  // its 42.0.6 reach: while the first ball, or the provisional strokes that replaced it, are still the last shots.
  function resolveProvisional(outcome) {
    const h = hole(), p = h.provisional, last = h.shots.at(-1);
    if (outcome === 'found') {
      if (p?.status === 'pending') return apply(h => { h.provisional.status = 'not-counted'; });
      return canChangeProvisional() === 'found' && apply(h => decideBall(h, 'found'));
    }
    if (outcome !== 'lost' || !p || p.after !== last?.id || !openForProvisional(h)) return false;
    return apply(h => decideBall(h, 'lost'));
  }

  // What "Change" would make of the answer now: 'lost', 'found', or null when it can no longer change.
  function canChangeProvisional() {
    const d = ballDecision();
    return d && !d.later && d.choices.length ? (d.outcome === 'found' ? 'lost' : 'found') : null;
  }

  // The golfer's answer about the provisional on hole n, from stored data, or null when there is none to change:
  //   {outcome: 'found' (First ball) | 'lost' (It's lost), after: the first ball's shot id, ids: the provisional strokes,
  //    strokes: how many, later: counted shots played since the answer, choices: what Change ball decision may make of it
  //    now ('found', 'lost', and 'pending' = "not decided yet" while nothing has been played since; empty once the hole
  //    has a score, putts or a first putt), next: {choice: the stroke number the golfer plays next after it}}.
  function ballDecision(n = currentHole()) {
    const h = hole(n), p = h?.provisional;
    if (!h) return null;
    let outcome, after, ids, a;
    if (p?.status === 'not-counted') {
      outcome = 'found'; after = p.after; ids = provisionalShots(p).map(s => s.id);
      a = h.shots.findIndex(s => s.id === after);
    } else if (!p && h.provisionalResolved) {
      outcome = 'lost'; ({after, ids} = h.provisionalResolved);
      a = lostChainAt(h.shots, after, ids);
    } else return null;
    if (a < 0) return null;
    const later = h.shots.length - (a + 1 + (outcome === 'lost' ? ids.length : 0));
    const open = openForProvisional(h) && n === currentHole();
    const choices = !open ? [] : [outcome === 'found' ? 'lost' : 'found', ...(later ? [] : ['pending'])];
    const next = {};
    for (const to of choices) {
      if (to === 'pending') continue;
      const copy = JSON.parse(JSON.stringify(h));
      decideBall(copy, to);
      next[to] = copy.shots.length + copy.shots.reduce((sum, s) => sum + (Number(s.penalty) || 0), 0) + 1;
    }
    return {outcome, after, ids: [...ids], strokes: ids.length, later, choices, next};
  }

  // Change ball decision: 'found', 'lost' or 'pending', one of ballDecision().choices. One change, one Undo.
  function changeBallDecision(to) {
    const d = ballDecision();
    return !!d && d.choices.includes(to) && apply(h => decideBall(h, to));
  }

  // The answer applied to a hole (also to a copy, to say what a choice would give). From First ball (or pending) to It's
  // lost: +1 and the stroke-and-distance marker on the first ball, the provisional strokes become the next counted shots, as
  // 42.0.2 did. Shots played since the answer stay: they were played with the provisional, so its last stroke finishes
  // where the next shot starts and the first ball's finish (it was lost) is unknown again. From It's lost to First ball:
  // the reverse, the provisional kept beside the hole, not counted. 'pending' puts the question back (nothing played since).
  function decideBall(h, to) {
    const p = h.provisional;
    if (p) {
      if (to === 'found' && p.status === 'pending') { p.status = 'not-counted'; return; }
      if (to === 'pending' && p.status === 'not-counted') { p.status = 'pending'; return; }
      if (to !== 'lost') return;
      const a = h.shots.findIndex(s => s.id === p.after), first = h.shots[a], next = h.shots[a + 1];
      const chain = provisionalShots(p), last = chain.at(-1);
      first.penalty += 1;
      first.strokeAndDistance = true;
      delete first.waterRelief;
      if (next && !next.drop) {
        if (equivalent(first.end, next.pos)) first.end = null;
        if (last.end == null) last.end = {...next.pos};
      }
      if (next && first.separateFrom === next.id) delete first.separateFrom;
      delete h.provisional;
      h.shots.splice(a + 1, 0, ...chain);
      if (!next && chain[0]) relink(h, false, {start: chain[0]});
      h.provisionalResolved = {outcome: 'lost', after: first.id, ids: chain.map(s => s.id)};
      return;
    }
    const r = h.provisionalResolved;
    if (!r || !['found', 'pending'].includes(to)) return;
    const a = lostChainAt(h.shots, r.after, r.ids);
    if (a < 0) return;
    const first = h.shots[a], chain = h.shots.splice(a + 1, r.ids.length), next = h.shots[a + 1], last = chain.at(-1);
    first.penalty -= 1;
    // The replay marker belongs to this provisional decision. Reversing it
    // must not turn a separate penalty on the original shot into a replay.
    delete first.strokeAndDistance;
    if (!first.penalty) delete first.waterRelief;
    if (next && last.separateFrom === next.id) delete last.separateFrom;
    if (next && !next.drop) {
      if (equivalent(last.end, next.pos)) last.end = null;
      if (first.end == null) first.end = {...next.pos};
    }
    for (const ball of chain) if (!Object.hasOwn(ball, 'end')) ball.end = null;
    chain[0].drop = true;
    delete h.provisionalResolved;
    h.provisional = {after: first.id, status: to === 'pending' ? 'pending' : 'not-counted', shot: chain[0],
      ...(chain.length > 1 ? {extraShots: chain.slice(1)} : {})};
  }

  // ---- 42.0.7: engine help for items 1, 2 and 3 (read from stored data, the same before and after a reload) ----
  // Is shot `id` a stroke-and-distance replay? {lostId, fromTee} or null. (Item 2: Undo offers the same either way.)
  function replayOf(id, n = currentHole()) {
    const shots = hole(n)?.shots || [], i = shots.findIndex(s => s.id === id);
    return i > 0 && isReplayAt(shots, i) ? {lostId: shots[i - 1].id, fromTee: fromTeeingArea(shots, i - 1)} : null;
  }
  // Where a stroke-and-distance replay of shot `id` is played from: its start and that spot's lie, and whether that is the
  // teeing area (a re-tee) or not ("Replay from shot N's spot"). Item 1.
  function replayStart(id, n = currentHole()) {
    const shots = hole(n)?.shots || [], i = shots.findIndex(s => s.id === id);
    if (i < 0 || !point(shots[i].pos)) return null;
    const fromTee = fromTeeingArea(shots, i);
    return {pos: {...shots[i].pos}, lie: fromTee ? 'tee' : replayLie(shots, i), fromTee};
  }
  // Undo of a linked "Track another" ball takes back that ball only (item 3), never a copy of the whole hole, so a club or
  // other edit made since stays. One change, one Undo. kind:
  //   'replaying'  the replay (the last shot), and its +1 and marker on the lost shot unless keepPenalty;
  //   'provisional' / 'provisional-continue'  the pending provisional ball / its last continued stroke;
  //   'play-here'  the last shot, with the previous shot's finish as it was before Track (as remove() does), and no
  //               "restore shot" record (it is an Undo, not a deletion).
  // Returns false and changes nothing when the ball is no longer where that Undo applies.
  function takeBackBall(ballId, kind, {keepPenalty = false} = {}) {
    const h = hole(), shots = h.shots, i = shots.findIndex(s => s.id === ballId), p = h.provisional;
    if (kind === 'provisional') {
      if (p?.status !== 'pending' || p.shot?.id !== ballId || p.extraShots?.length) return false;
      return apply(h => { delete h.provisional; });
    }
    if (kind === 'provisional-continue') {
      if (p?.status !== 'pending' || p.extraShots?.at(-1)?.id !== ballId) return false;
      return apply(h => {
        const q = h.provisional;
        q.extraShots.pop();
        if (!q.extraShots.length) delete q.extraShots;
        (q.extraShots?.at(-1) || q.shot).end = null;
      });
    }
    if (i < 1 || i !== shots.length - 1 || h.gross !== null || h.pickedUp) return false;
    if (kind === 'replaying') {
      if (!isReplayAt(shots, i)) return false;
      return apply(h => {
        h.shots.pop();
        const lost = h.shots.at(-1);
        if (keepPenalty) return;
        lost.penalty -= 1;
        if (!lost.penalty) { delete lost.strokeAndDistance; delete lost.waterRelief; }
      });
    }
    if (kind !== 'play-here' || shots[i].drop) return false;
    return apply(h => {
      const [ball] = h.shots.splice(i, 1), previous = h.shots[i - 1];
      if (h.puttStart || keepRecordedFinish(h)) return;
      restoreFinishBeforeTrack(previous, ball, null);
    });
  }

  function resetHole() {
    return apply(h => {
      delete h.greenPin;
      delete h.deletedShot;
      delete h.earlierDeletedShots;
      delete h.paces;
      delete h.firstPuttFt;
      delete h.puttDistancesFt;
      delete h.pickedUp;
      delete h.provisional;
      delete h.provisionalResolved;
      Object.assign(h, emptyHole());
    });
  }

  return {
    get state() { return visibleState(); },
    get storageAvailable() { return storageAvailable; },
    get changes() { return changes; },
    hole, teeStart, canSetTeeStart, setTeeStart, pickUp, clearScore, configure, recordWeather, mark, edit, remove, restoreDeletedShot, restoreHole, keepAim, undo, batch, join, startPutting, movePuttStart, setPutts, saveScore, saveGreen, saveTrackedGreen, recap, resetHole,
    trackProvisional, continueProvisional, resolveProvisional, provisional, canChangeProvisional,
    ballDecision, changeBallDecision, replayOf, replayStart, takeBackBall
  };
}

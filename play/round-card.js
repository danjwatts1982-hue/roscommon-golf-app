// Keep the scorecard used at the first tee with the round. New ratings must never
// change the par, stroke index or handicap on a saved card.
import {HOLE_NUMBERS, ordinal} from './course.js?v=ux-r451317r1';
import {defaultCardForTee, holeInfo, scoringCard, teeName, TEE_COLORS} from './tee-cards.js?v=ux-r451317r1';

import {calculateHandicap, teeRating, validAllowance, validIndex} from './whs.js?v=ux-r451317r1';

export const validPlayingHandicap = value => value === null || (Number.isInteger(value) && Math.abs(value) <= 99);
export const handicapText = value => value < 0 ? '+' + Math.abs(value) : String(value);
export const teeText = state => (teeName(state?.tee) || 'White') + ' tees';

export function roundModeLabel(state) {
  if (state?.mode !== 'distances') return 'Casual';
  return state.competitionFromHole ? 'Aids off from the ' + ordinal(state.competitionFromHole) : 'Competition';
}

function cleanRow(row) {
  const integer = (v, limit) => Number.isInteger(v) && v >= 1 && v <= limit ? v : null;
  const length = v => Number.isFinite(v) && v > 0 ? v : null;
  return {par:integer(row?.par, 9), index:integer(row?.index, 18), yards:length(row?.yards), metres:length(row?.metres)};
}

function manualHandicap(playingHandicap) {
  return {handicapMethod:'manual', playingHandicap, handicapIndex:null, handicapAllowance:null, handicapRating:null};
}

// Only copy the values needed to explain the result. Keep a private copy of the
// rating with the round so a later correction to the lookup table cannot alter it.
function copyRating(rating) {
  if (!rating || !Number.isFinite(rating.courseRating) || rating.courseRating <= 0 ||
      !Number.isInteger(rating.slopeRating) || rating.slopeRating < 55 || rating.slopeRating > 155 ||
      !Number.isInteger(rating.par) || rating.par <= 0) return null;
  const {courseRating, slopeRating, par, source, sourceUrl} = rating;
  return {courseRating, slopeRating, par, ...(typeof source === 'string' ? {source} : {}),
    ...(typeof sourceUrl === 'string' ? {sourceUrl} : {})};
}

export function snapshotHandicap(input, state) {
  if (input.handicapMethod !== 'index') {
    return validPlayingHandicap(input.playingHandicap) ? manualHandicap(input.playingHandicap) : null;
  }
  const {handicapIndex, handicapAllowance} = input;
  if (!validIndex(handicapIndex) || !validAllowance(handicapAllowance)) return null;
  const tee = state.tee || 'white', card = state.card || defaultCardForTee(tee);
  // On an edit, the round's own WHS rating takes precedence over today's tee
  // table. A deliberately missing rating leaves this round gross-only.
  let rating;
  if (input.handicapRating !== undefined) rating = input.handicapRating;
  else if (state.handicapMethod === 'index') rating = state.handicapRating;
  else rating = teeRating(tee, card);
  const handicapRating = copyRating(rating);
  const playingHandicap = calculateHandicap(handicapIndex, handicapRating, handicapAllowance)?.playing ?? null;
  return {handicapMethod:'index', handicapIndex, handicapAllowance, handicapRating, playingHandicap};
}

export function snapshotCard(config) {
  const tee = TEE_COLORS.includes(config.tee) ? config.tee : 'white';
  const card = ['men','women'].includes(config.card) ? config.card : defaultCardForTee(tee);
  const basis = scoringCard(card);
  const cardHoles = Object.fromEntries(HOLE_NUMBERS.map(n => [n, cleanRow(holeInfo(n, tee, basis))]));
  const handicap = snapshotHandicap(config, {tee, card}) || manualHandicap(null);
  return {tee, card, cardHoles, cardVerified:basis.verified === true, ...handicap};
}

export function restoreCard(saved) {
  const fields = {};
  if (TEE_COLORS.includes(saved.tee)) fields.tee = saved.tee;
  if (['men', 'women'].includes(saved.card)) fields.card = saved.card;
  if (saved.cardHoles && typeof saved.cardHoles === 'object') {
    fields.cardHoles = Object.fromEntries(HOLE_NUMBERS.map(n => [n, cleanRow(saved.cardHoles[n])]));
    fields.cardVerified = saved.cardVerified === true;
  }
  if (Object.hasOwn(saved, 'playingHandicap')) {
    fields.playingHandicap = validPlayingHandicap(saved.playingHandicap) ? saved.playingHandicap : null;
    if (saved.handicapMethod === 'index' && validIndex(saved.handicapIndex) && validAllowance(saved.handicapAllowance)) {
      Object.assign(fields, {handicapMethod:'index', handicapIndex:saved.handicapIndex,
        handicapAllowance:saved.handicapAllowance, handicapRating:copyRating(saved.handicapRating)});
    } else if (Object.hasOwn(saved, 'handicapMethod')) {
      Object.assign(fields, manualHandicap(fields.playingHandicap));
    }
  }
  return fields;
}

export function roundCardHole(state, n) {
  if (state?.cardHoles) return state.cardHoles[n] || cleanRow(null);
  if (state?.card || state?.tee) return cleanRow(holeInfo(n, state.tee || 'white', state.card || defaultCardForTee(state.tee)));
  // Earlier builds used the original white card. Keep its distances and scoring exactly as recorded.
  return holeInfo(n, 'white', 'men');
}

export function canScoreCard(state) {
  if (state?.cardHoles) return state.cardVerified === true && HOLE_NUMBERS.every(n => state.cardHoles[n]?.index && state.cardHoles[n]?.par);
  return state?.card ? scoringCard(state.card).verified === true : true;
}

// 45.12.95: the day a round was played. One started on Saturday and saved on Tuesday was listed under Tuesday. The first
// tracked shot says it best, then the start; the saved time only stands in when neither was recorded.
export function playedOn(entry) {
  let first = Infinity;
  for (const hole of Object.values(entry?.state?.holes || {})) for (const shot of hole?.shots || []) {
    if (Number.isFinite(shot?.time) && shot.time > 1e12 && shot.time < first) first = shot.time;
  }
  if (Number.isFinite(first)) return new Date(first).toISOString();
  return entry?.startedAt || entry?.finishedAt || null;
}

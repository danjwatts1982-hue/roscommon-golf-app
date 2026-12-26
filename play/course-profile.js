import {roundFacts} from './facts.js?v=ux-r451317r1';
import {clubPatterns, courseShare, MIN_SPREAD_SHOTS, SPREAD_PRIOR_WEIGHT} from './iron-pattern-data.js?v=ux-r451317r1';

const Z80 = 1.2816;

// A shot can supply the previous finish even if its own club is unknown.
// Include changes to both fixes, the weather and the score, while excluding
// live GPS readings and UI state that cannot change historical distances.
function shotSignature(entry) {
  const {holes, weatherHistory} = entry.state;
  const rows = [];
  for (const num of Object.keys(holes)) {
    const row = holes[num];
    if (!row?.shots?.length && !Number.isInteger(row?.putts)) continue;
    rows.push([num, row.gross, row.putts, row.pickedUp, row.provisional?.status, row.puttStart, row.shots]);
  }
  return JSON.stringify([entry.id, entry.explicitClubTags, entry.startedAt, entry.finishedAt, weatherHistory, rows]);
}

function applyLearnedCourseProfile(club, pattern) {
  if (!pattern?.courseMedian) return club;
  const out = {...club, courseShotCount:pattern.eligibleCount, playingTotalYd:pattern.playingTotal};
  if (pattern.spreadReady && Number.isFinite(pattern.courseDepthHalfYd) && Number.isFinite(pattern.courseSide8in10Yd)) {
    const hasTrackMan = !!club.carry8in10 && club.side8in10 != null && club.spreadOwn !== false;
    const w = hasTrackMan ? courseShare(pattern.spreadShotCount) : pattern.spreadShotCount / (pattern.spreadShotCount + SPREAD_PRIOR_WEIGHT);
    const refLen = club.carryYd || pattern.playingTotal || 150;
    const priorDepthHalf = hasTrackMan ? (club.carry8in10[1] - club.carry8in10[0]) / 2 : refLen * .06 * Z80;
    const priorSide = hasTrackMan ? club.side8in10 : refLen * .09;
    const depthHalf = Math.round((pattern.courseDepthHalfYd * w + priorDepthHalf * (1 - w)) * 10) / 10;
    const side8in10 = Math.round((pattern.courseSide8in10Yd * w + priorSide * (1 - w)) * 10) / 10;
    const centre = club.carryYd || pattern.playingTotal;
    out.carry8in10 = [Math.max(1, Math.round((centre - depthHalf) * 10) / 10), Math.round((centre + depthHalf) * 10) / 10];
    out.side8in10 = side8in10;
    out.spreadOwn = true;
    out.spreadSource = hasTrackMan ? 'blended' : 'course';
    out.spreadShotCount = pattern.spreadShotCount;
    out.spreadDepthHalfYd = depthHalf;
    out.spreadAimShotCount = pattern.spreadAimShotCount || 0;
  } else {
    out.spreadShotCount = pattern.spreadShotCount;
    out.spreadNeeded = MIN_SPREAD_SHOTS;
  }
  return out;
}

export function personalClubReferences(clubs, seed) {
  const seedRows = seed?.clubs || [];
  return clubs.filter(club => club.enabled !== false && club.source !== 'sample').map(club => {
    // A manually edited carry can coexist with the original TrackMan session.
    // Only that session's measured total belongs in the source comparison.
    const names = [club.name, ...(club.aliases || [])].map(name => name.toLowerCase());
    const measured = club.source === 'trackman' && club.seedCarryYd != null && seedRows.find(row => names.includes(row.name.toLowerCase()));
    return {
      name:club.name, label:club.label || club.name, group:club.group, aliases:club.aliases,
      distanceExclusions:club.distanceExclusions, shotReviews:club.shotReviews,
      stockCarry:club.carryYd,
      carry:measured ? measured.carryYd : club.carryYd,
      total:measured ? (measured.totalSoftYd ?? measured.totalFirmYd) : (club.totalSoftYd ?? club.totalFirmYd ?? null),
      source:measured ? 'trackman' : club.source
    };
  });
}

export function createCourseProfile(book, bag, getSeed) {
  let cached, lastBag, lastSeed, lastShotSig = '';
  return function getProfile() {
    // Sample previews must never populate tracking, live advice or the player's history.
    // Unused catalogue entries and saved spares also stay out of the hot path.
    const clubs = bag.clubs().filter(c => c.enabled !== false && c.source !== 'sample');
    const bagKey = JSON.stringify(clubs);
    const seed = getSeed();
    const entries = book.entries().filter(entry => entry.source === 'course' &&
      (entry.finishedAt || Object.values(entry.state.holes).some(h=>h?.shots?.length)));
    const shotSig = entries.map(shotSignature).join('#');
    // Recompute only when bag, seed, or confirmed shots change. GPS ticks leave it alone.
    if (cached && lastBag === bagKey && lastSeed === seed && shotSig === lastShotSig) return cached;

    const activePool = clubs.filter(club => club.group !== 'Putters' && Number.isFinite(club.carryYd) && club.carryYd > 0)
      .sort((a,b) => b.carryYd - a.carryYd);
    // An active club can have measured totals even if the player never added a carry.
    const references = personalClubReferences(clubs, seed);
    const rounds = entries.slice().sort((a,b) => new Date(a.finishedAt || a.startedAt || 0) - new Date(b.finishedAt || b.startedAt || 0))
      .map(entry => roundFacts(entry, 'h18', undefined, null));
    const patterns = clubPatterns(rounds, references);
    const byName = new Map(patterns.map(pattern => [pattern.name, pattern]));
    const tracked = new Map(patterns.filter(pattern => pattern.eligibleCount)
      .map(pattern => [pattern.name, pattern.points.filter(p => !p.excluded).map(p => p.normal)]));
    const carries = activePool.map(club => applyLearnedCourseProfile(club, byName.get(club.name)));
    lastBag = bagKey;
    lastSeed = seed;
    lastShotSig = shotSig;
    // The same bag as he usually hits it, in whatever weather that was. The Caddie plans with it when plays-like is off or there is
    // no forecast: a calm-day distance is only right beside a number that has today's weather in it.
    const usual = carries.map(club => club.courseShotCount ? {...club, playingTotalYd:byName.get(club.name).usualTotal} : club);
    // Total-only evidence never enters the carry pool or unlocks advice.
    const trialTotals = patterns.filter(p=>p.trialReady).sort((a,b)=>b.trialTotalYd-a.trialTotalYd);
    cached = {patterns, carries, usual, tracked, trialTotals, adviceReady:carries.length >= 2, roundCount:rounds.length};
    return cached;
  };
}

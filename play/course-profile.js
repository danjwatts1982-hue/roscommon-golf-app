import {roundFacts} from './facts.js?v=ux-r451290r1';
import {estimatedTee} from './round.js?v=ux-r451290r1';
import {sampleBagCarries} from './bag.js?v=ux-r451290r1';
import {clubPatterns, courseShare, MIN_SPREAD_SHOTS, SPREAD_PRIOR_WEIGHT} from './iron-pattern-data.js?v=ux-r451290r1';

const Z80 = 1.2816;

function confirmedShotSignature(entry) {
  const holes = entry?.state?.holes;
  if (!holes) return '';
  let sig = '';
  for (const num of Object.keys(holes)) {
    const row = holes[num];
    const shots = row?.shots;
    if (!Array.isArray(shots) || !shots.length) continue;
    // The card can change with no position change. Invalidate cached totals and spread too.
    sig += [num,row.gross,row.putts,row.pickedUp,row.provisional?.status].join(':') + '|';
    const ps = row?.puttStart;
    if (ps) sig += num + '@p:' + ps.x + ',' + ps.y + '|';
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i], next = shots[i + 1];
      sig += [s?.inserted,s?.approx,s?.reviewDistance,s?.separateFrom,s?.drop,estimatedTee(s)].map(x=>x?'1':'0').join('') + '|';
      if (s?.clubSource !== 'confirmed' || !s.club || s.reviewDistance) continue;
      sig += num + ':' + s.id + ':' + s.club + ':' + (s.lie || '') + ':' + (Number(s.penalty) || 0) + ':' +
        (s.drop ? 1 : 0) + ':' + (next?.drop ? 1 : 0) + ':' + (s.approx ? 1 : 0) + ':' +
        // A later shot can supply this shot's finish even when its own club is unconfirmed.
        (next?.approx ? 1 : 0) + ':' + (next?.pos?.x ?? '') + ',' + (next?.pos?.y ?? '') + ':' +
        (s.pos?.x ?? '') + ',' + (s.pos?.y ?? '') + '>' + (s.end?.x ?? '') + ',' + (s.end?.y ?? '') + '|';
    }
  }
  return sig;
}

function applyLearnedCourseProfile(club, pattern) {
  if (!pattern?.eligibleCount) return club;
  const out = {...club, playingTotalYd:pattern.playingTotal, courseShotCount:pattern.eligibleCount};
  if (pattern.spreadReady && Number.isFinite(pattern.courseDepthHalfYd) && Number.isFinite(pattern.courseSide8in10Yd)) {
    const hasTrackMan = !!club.carry8in10 && club.side8in10 != null && club.spreadOwn !== false;
    const w = hasTrackMan ? courseShare(pattern.eligibleCount) : pattern.eligibleCount / (pattern.eligibleCount + SPREAD_PRIOR_WEIGHT);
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
    out.spreadShotCount = pattern.eligibleCount;
    out.spreadDepthHalfYd = depthHalf;
    out.spreadAimShotCount = pattern.spreadAimShotCount || 0;
  } else {
    out.spreadShotCount = pattern.eligibleCount;
    out.spreadNeeded = MIN_SPREAD_SHOTS;
  }
  return out;
}

export function personalClubReferences(clubs, seed) {
  const seedRows = seed?.clubs || [];
  return clubs.filter(club => club.enabled !== false).map(club => {
    // A manually edited carry can coexist with the original TrackMan session.
    // Only that session's measured total belongs in the source comparison.
    const names = [club.name, ...(club.aliases || [])].map(name => name.toLowerCase());
    const measured = club.source === 'trackman' && club.seedCarryYd != null && seedRows.find(row => names.includes(row.name.toLowerCase()));
    return {
      name:club.name, label:club.label || club.name, group:club.group, aliases:club.aliases,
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
    const clubs = bag.clubs();
    const sample = bag.seedState?.().sample === true;
    const bagKey = JSON.stringify([clubs,sample]);
    const seed = getSeed();
    const entries = book.entries().filter(entry => entry.source === 'course' && (entry.finishedAt || confirmedShotSignature(entry)));
    const shotSig = entries.map(e => e.id + '@' + (e.finishedAt || 'live') + ':' + confirmedShotSignature(e)).join('#');
    // Recompute only when bag, seed, or confirmed shots change. GPS ticks leave it alone.
    if (cached && lastBag === bagKey && lastSeed === seed && shotSig === lastShotSig) return cached;

    const baseCarries = clubs.filter(club => club.enabled !== false && club.group !== 'Putters' && club.carryYd != null)
      .sort((a,b) => b.carryYd - a.carryYd);
    const activePool = !baseCarries.length && sample ? sampleBagCarries() : baseCarries;
    const references = !baseCarries.length && sample
      ? activePool.map(c => ({name:c.name, label:c.name, group:c.group, aliases:c.aliases, stockCarry:c.carryYd, carry:c.carryYd, total:null, source:'sample'}))
      : personalClubReferences(clubs, seed);
    const rounds = entries.slice().sort((a,b) => new Date(a.finishedAt || a.startedAt || 0) - new Date(b.finishedAt || b.startedAt || 0))
      .map(entry => roundFacts(entry, 'h18', undefined, null));
    const patterns = clubPatterns(rounds, references);
    const byName = new Map(patterns.map(pattern => [pattern.name, pattern]));
    const tracked = new Map(patterns.filter(pattern => pattern.eligibleCount)
      .map(pattern => [pattern.name, pattern.points.map(p => p.total)]));
    const carries = activePool.map(club => applyLearnedCourseProfile(club, byName.get(club.name)));
    lastBag = bagKey;
    lastSeed = seed;
    lastShotSig = shotSig;
    cached = {patterns, carries, tracked, roundCount:rounds.length};
    return cached;
  };
}

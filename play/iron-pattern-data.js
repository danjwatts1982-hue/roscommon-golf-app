import {HOLES} from './map.js?v=ux-r451281r1';
import {isClubShotEligible, shotFinish} from './round.js?v=ux-r451281r1';

// 45.12.54: the golfer's own course shots against his launch-monitor session. A few course shots barely move a club; at
// eight they count the same as the session; from about ten they count for more, and by twenty they are nearly all of it.
// This is a planning choice, not a measured precision for either source.
export const EVEN_SHOTS = 8;
export const courseShare = n => n > 0 ? n * n / (n * n + EVEN_SHOTS * EVEN_SHOTS) : 0;
// Minimum confirmed full course shots before blending a club's real spread into Caddie & DECADE.
export const MIN_SPREAD_SHOTS = 8;
export const SPREAD_PRIOR_WEIGHT = 10;

const clubKey = name => String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
function standardClubKey(name) {
  const match = /^(\d+)\s*[- ]?\s*(wood|w|hybrid|h|iron|i)$/.exec(name);
  if (match) return match[1] + match[2][0];
  const loft = /^(\d+)\s*(?:°|deg(?:ree)?s?)(?:\s*wedge)?$/.exec(name);
  return loft ? loft[1] + '°' : name;
}
const yardage = value => Number.isFinite(value) && value > 0 ? value : null;
const coordinate = point => point && Number.isFinite(point.x) && Number.isFinite(point.y);

// Screen-space y increases down the hole map. With both axes scaled in metres,
// this cross product is positive to a golfer's right when facing the target line.
function relativeTo(hole, start, end, total, target) {
  const targetX = (target.x - start.x) * hole.widthM;
  const targetY = (target.y - start.y) * hole.heightM;
  const shotX = (end.x - start.x) * hole.widthM;
  const shotY = (end.y - start.y) * hole.heightM;
  const divisor = Math.hypot(targetX, targetY) * Math.hypot(shotX, shotY);
  if (!divisor) return {side:null, forward:null};
  return {
    side: total * (targetX * shotY - targetY * shotX) / divisor,
    forward: total * (targetX * shotX + targetY * shotY) / divisor
  };
}
function relativeFinish(hole, start, end, total, aim = null) {
  const greenRel = relativeTo(hole, start, end, total, hole.green);
  const hasAim = coordinate(aim) && Math.hypot((aim.x - start.x) * hole.widthM, (aim.y - start.y) * hole.heightM) >= 15;
  const aimRel = hasAim ? relativeTo(hole, start, end, total, aim) : greenRel;
  return {
    ...greenRel,
    aimSide: aimRel.side, aimForward: aimRel.forward,
    hasAim
  };
}

function percentile(sorted, fraction) {
  const index = (sorted.length - 1) * fraction;
  const floor = Math.floor(index);
  return sorted[floor] + (sorted[Math.ceil(index)] - sorted[floor]) * (index - floor);
}

// References come from this golfer's bag. Keep its order and members even if
// a club has no finishes in the current Stats window. All distances are yards.
export function clubPatterns(rounds, references = [], fullShot) {
  const active = references.filter(ref => ref.enabled !== false);
  const models = active.map(ref => ({
    name:ref.name, label:ref.label || ref.name, group:ref.group, aliases:ref.aliases || [], carry:yardage(ref.carry),
    stockCarry:yardage(Object.hasOwn(ref, 'stockCarry') ? ref.stockCarry : ref.carry),
    referenceTotal:yardage(ref.total), source:ref.source || null, seen:0, points:[], shortPoints:[]
  }));
  const byName = new Map(models.map(model => [clubKey(model.name), model]));
  active.forEach((ref, i) => {
    for (const value of [ref.name, ref.label, ...(ref.aliases || [])].filter(Boolean)) {
      const name = clubKey(value);
      for (const key of [name, standardClubKey(name)]) if (!byName.has(key)) byName.set(key, models[i]);
    }
  });
  const putting = {putts:0, holes:0, rounds:0};

  for (const round of rounds) {
    if (round.source !== 'course') continue;
    let recordedPutts = false;
    for (const hole of Object.values(round.holes)) {
      if (Number.isInteger(hole.putts) && hole.putts >= 0) {
        putting.putts += hole.putts;
        putting.holes++;
        recordedPutts = true;
      }
      const records = round.state.holes[hole.number];
      for (const shot of hole.shots) {
        if (!shot.club) continue;
        const key = clubKey(shot.club);
        const model = byName.get(key) || byName.get(standardClubKey(key));
        if (!model || model.group === 'Putters') continue;
        model.seen++;
        const total = yardage(shot.yards);
        if (!isClubShotEligible(records,shot.index) || hole.stretch?.index === shot.index || total === null || shot.reviewDistance || shot.clubSource !== 'confirmed' || shot.dropped || shot.approx || shot.lie === 'green') continue;
        const raw = records.shots[shot.index], next = records.shots[shot.index + 1];
        const end = shotFinish(raw, next, records.puttStart);
        if (!coordinate(raw.pos) || !coordinate(end)) continue;
        // Older cards and chained shots use the following strike as the finish.
        if (next?.approx && next.pos?.x === end.x && next.pos?.y === end.y) continue;
        const stockLength = fullShot ? fullShot(model.name, total) : !model.stockCarry || total >= .7 * model.stockCarry;
        const points = stockLength ? model.points : model.shortPoints;
        points.push({
          id:shot.id, roundId:round.id, date:round.date, hole:hole.number, lie:shot.lie,
          total, ...relativeFinish(HOLES[hole.number], raw.pos, end, total, raw.aim)
        });
      }
    }
    if (recordedPutts) putting.rounds++;
  }

  return finishPatterns(models,putting);
}

export function finishPatterns(models,putting) {
  for (const model of models) {
    // Scorecards give hole-level putt counts, with no club IDs or individual finishes.
    if (model.group === 'Putters') model.putting = putting;
    const totals = model.points.map(p => p.total).sort((a,b) => a - b);
    const n = totals.length, ref = model.referenceTotal;
    const carryPrior = ref === null && Number.isFinite(model.stockCarry) ? model.stockCarry : null;
    const median = n ? percentile(totals, .5) : null;
    model.eligibleCount = n;
    model.smallSample = n > 0 && n < 3;
    model.roundCount = new Set(model.points.map(p => p.roundId)).size;
    model.courseMedian = median;
    model.distanceRange = n >= 10 ? [percentile(totals,.1), percentile(totals,.9)] : null;
    if (ref !== null && n) {
      model.courseWeight = courseShare(n);
      model.playingTotal = median * model.courseWeight + ref * (1 - model.courseWeight);
    } else if (carryPrior !== null && n) {
      // Blend small course samples against stock carry so a single short/mis-hit wedge never inverts the bag.
      model.courseWeight = n / (n + 6);
      model.playingTotal = median * model.courseWeight + carryPrior * (1 - model.courseWeight);
    } else {
      model.courseWeight = n ? 1 : ref !== null ? 0 : null;
      model.playingTotal = median ?? ref;
    }
    const aimSides = model.points.filter(p => p.hasAim && Number.isFinite(p.aimSide)).map(p => p.aimSide).sort((a,b) => a - b);
    const allSides = model.points.filter(p => Number.isFinite(p.aimSide)).map(p => p.aimSide).sort((a,b) => a - b);
    const sides = aimSides.length >= MIN_SPREAD_SHOTS ? aimSides : allSides;
    model.spreadShotCount = n;
    model.spreadAimShotCount = aimSides.length;
    model.spreadReady = n >= MIN_SPREAD_SHOTS && sides.length >= MIN_SPREAD_SHOTS;
    if (model.spreadReady) {
      const refLen = model.playingTotal || model.stockCarry || median || 150;
      const rawDepthHalf = (percentile(totals, .9) - percentile(totals, .1)) / 2;
      const rawSideHalf = (percentile(sides, .9) - percentile(sides, .1)) / 2;
      model.courseDepthHalfYd = Math.max(Math.max(4, refLen * .035), Math.min(Math.max(12, refLen * .18), rawDepthHalf));
      model.courseSide8in10Yd = Math.max(Math.max(4, refLen * .04), Math.min(Math.max(14, refLen * .24), rawSideHalf));
    } else {
      model.courseDepthHalfYd = null;
      model.courseSide8in10Yd = null;
    }
  }
  return models;
}

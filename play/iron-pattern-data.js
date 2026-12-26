import {HOLES} from './map.js?v=ux-r451317r1';
import {isClubShotEligible, shotFinish, weatherOfShot} from './round.js?v=ux-r451317r1';
import {playsLike} from './wind.js?v=ux-r451317r1';
import {groundRise} from './ground-lite.js?v=ux-r451317r1';

// 45.12.54: the golfer's own course shots against his launch-monitor session. A few course shots barely move a club; at
// eight they count the same as the session; from about ten they count for more, and by twenty they are nearly all of it.
// This is a planning choice, not a measured precision for either source.
export const EVEN_SHOTS = 8;
export const courseShare = n => n > 0 ? n * n / (n * n + EVEN_SHOTS * EVEN_SHOTS) : 0;
// 45.12.99: what a shot would have gone on a level, calm day at the bag's own 25 °C: plays-like, run backwards. A pure 7-iron that
// went 152 on a day that played 160 is a 160-yard 7-iron. Learning the 152 charged him twice, once in the club and again when the
// next cold shot was played as longer. With no reading only the slope comes out. A wild reading cannot move a shot by over 30%.
export function normalTotal(number, from, end, total, weather) {
  const wx = weather ? playsLike(number, from, {mph:weather.mph, deg:weather.deg, tempC:weather.tempC}, end) : null, rise = groundRise(number, from, end);
  const change = (wx?.windYd || 0) + (wx?.tempYd || 0) + (rise === null ? 0 : rise * 1.0936);
  return total + Math.max(-.3 * total, Math.min(.3 * total, change));
}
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
const coordinate = point => point && Number.isFinite(point.x) && point.x >= -1 && point.x <= 2 &&
  Number.isFinite(point.y) && point.y >= -1 && point.y <= 2;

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

// A club owns this preference in the player's bag. No edits to the scorecard,
// GPS positions or shot data. Reordering the shots does not change the key.
export function distanceExclusionKey(point) {
  return point?.roundId && point.id ? JSON.stringify([point.roundId,point.hole,point.id]) : null;
}

// Distance review is personal to the club. The card remains the source of the
// raw finish. A decision about the swing can never repair a bad measurement.
const decisions = new Set(['mishit','partial','full','review']);
function invalidFix(fix) {
  return fix?.src === 'practice' || fix?.estimatedTee || (fix?.src === 'gps' && fix.accuracyM != null &&
    (!Number.isFinite(fix.accuracyM) || fix.accuracyM < 0 || fix.accuracyM > 10));
}
const reliableFix = fix => fix?.src === 'placed' || (fix?.src === 'gps' && Number.isFinite(fix.accuracyM));

function rejectedReason(records, shot, point, raw, end, finishFix) {
  if (!distanceExclusionKey(point)) return 'Missing shot or round ID.';
  if (shot.clubSource !== 'confirmed') return 'Confirm the club in the shot record.';
  if (shot.penalty || shot.dropped || raw.drop || shot.dropMissing || shot.lie === 'water') return 'Penalty, water or drop.';
  if (shot.lie === 'green') return 'Played on the green.';
  if (!isClubShotEligible(records,shot.index) || shot.approx || shot.reviewDistance) return 'Check the score or shot positions.';
  if (!coordinate(raw.pos) || !coordinate(end) || !point.total) return 'Check the start and finish.';
  if (invalidFix(raw.fix) || invalidFix(finishFix)) return 'An estimated or unreliable position needs correcting.';
  return null;
}

// These are prompts to review unusually short/long shots, never estimates of
// the player's stock distance. No label such as "mishit" is inferred from GPS.
function checkLength(model, point, fullShot) {
  if (point.legacyTag && point.checkPosition) return 'Check the club and both positions on this older shot.';
  if (point.legacyTag) return 'Check the club. Older rounds could assign it automatically.';
  if (point.checkPosition) return 'Check the start and finish. Position accuracy is unknown.';
  if (['recovery','fringe','trees','sand','bunker'].includes(point.lie)) return 'Check whether you made a full swing from this lie.';
  const {group, name, stockCarry:carry, referenceTotal:ref} = model;
  const {total, normal} = point;
  const wedge = group === 'Wedges' || /^(?:[psgla]w|\d+°)$|\bwedge\b/i.test(name);
  if (wedge && (total < 50 || normal < 50)) return 'Short wedge shot. Did you make a full swing?';
  if (point.nearGreen) return 'Close to the green. Did you make a full swing?';
  if (carry && normal < .8 * carry) return 'Short compared with your saved carry.';
  if (fullShot && !fullShot(name,normal)) return 'Short compared with this club’s usual distance.';
  if (ref && ((!carry && normal < .8 * ref) || normal > 1.3 * ref)) return 'Outside the usual distance for your measured total.';
  if (carry && normal > 1.4 * carry) return 'Long compared with your saved carry.';
  // The card flags only the first long shot on each hole, and the limit
  // there depends on the selected report. Screen each raw finish here so
  // Stats and My bag make the same decision, including after a carry edit.
  const wood = group === 'Woods' || /^(driver|1w)$/i.test(name);
  const distance = ref || (carry && Math.round(carry * (wood ? 1.12 : 1.05)));
  if (total > (distance ? 1.2 * distance + 10 : 330)) return 'Unusually long finish. Check the club and position.';
  if (carry || ref) return null;
  const [low, high] = wedge ? [50,180] : group === 'Woods' ? [95,375] :
    group === 'Hybrids' ? [75,300] : group === 'Irons' ? [60,265] : [45,330];
  return normal < low ? 'Short finish. Did you make a full swing?' :
    normal > high ? 'Unusually long finish. Check the club and position.' : null;
}

// Use a robust centre for this club and, when there is enough evidence,
// the same lie. The median absolute deviation allows for a variable player
// without letting one extreme finish enlarge the window indefinitely.
function typical(values) {
  if (values.length < 3) return null;
  const centre = percentile(values.sort((a,b)=>a-b), .5);
  const deviations = values.map(v=>Math.abs(v-centre)).sort((a,b)=>a-b);
  const tolerance = Math.max(12, Math.min(.25 * centre, Math.max(.16 * centre, 4 * percentile(deviations,.5))));
  return {centre, tolerance};
}

function comparable(points) {
  const clean = [], byLie = new Map();
  for (const p of points) {
    if (p.status !== 'full') continue;
    clean.push(p.normal);
    if (!byLie.has(p.lie)) byLie.set(p.lie,[]);
    byLie.get(p.lie).push(p.normal);
  }
  const baseline = typical(clean);
  for (const [lie,values] of byLie) byLie.set(lie, values.length === clean.length ? baseline : typical(values));
  return lie=>byLie.get(lie) || baseline;
}

function classify(model, fullShot) {
  for (const p of model.allPoints) {
    p.reason = checkLength(model,p,fullShot);
    p.status = p.review || (p.legacyExcluded ? 'excluded' : p.reason ? 'review' : 'full');
  }
  // An open round must not reclassify saved shots mid-round. Use the saved
  // history first when checking a new finish. Fall back to today's evidence.
  const saved = model.allPoints.filter(p=>p.completed);
  const history = comparable(saved);
  const current = saved.length < model.allPoints.length ? comparable(model.allPoints) : history;

  model.points = [];
  model.shortPoints = [];
  model.promptPoints = [];
  model.reviewCount = model.mishitCount = model.partialCount = model.excludedCount = 0;
  for (const p of model.allPoints) {
    if (p.status === 'full' && !p.review) {
      const expected = history(p.lie) || (!p.completed && current(p.lie));
      if (expected && Math.abs(p.normal - expected.centre) > expected.tolerance) {
        p.status = 'review';
        p.reason = p.normal < expected.centre ? 'Shorter than your other finishes with this club.' :
          'Longer than your other finishes with this club.';
      }
    }
    if (p.status !== 'review') p.reason = null;
    else if (!p.reason) p.reason = 'You left this shot for review.';
    p.needsConfirmation = p.legacyTag && p.status === 'review';
    p.excluded = p.status !== 'full';
    if (p.excluded) model[p.status+'Count']++;
    if (p.status === 'review' && p.completed && !p.legacyTag && !p.review) model.promptPoints.push(p);
    // Keep an attempted full swing in the accuracy plot even if it was a
    // top. A deliberate punch and a shot of unknown intent stay separate.
    if (p.status === 'partial' || p.status === 'review') model.shortPoints.push(p);
    else model.points.push(p);
  }
  model.promptCount = model.promptPoints.length;
}

// A draft carry can affect the set of valid shots. Re-run the same rules on
// copies for the edit preview, without touching preferences or cached points.
export function previewCarry(pattern, yards) {
  const carry = yardage(yards);
  // Match bag.retype: a retained session total shifts with the carry.
  const referenceTotal = carry && pattern.stockCarry && pattern.referenceTotal
    ? yardage(pattern.referenceTotal + carry - pattern.stockCarry) : null;
  const next = {...pattern, stockCarry:carry, carry, referenceTotal, allPoints:pattern.allPoints.map(p=>({...p}))};
  classify(next);
  return finishPatterns([next],pattern.putting)[0];
}

// References come from this golfer's bag. Keep its order and members even if
// a club has no finishes in the current Stats window. All distances are yards.
export function clubPatterns(rounds, references = [], fullShot) {
  const active = references.filter(ref => ref.enabled !== false);
  const models = active.map(ref => ({
    name:ref.name, label:ref.label || ref.name, group:ref.group, aliases:ref.aliases || [], carry:yardage(ref.carry),
    stockCarry:yardage(Object.hasOwn(ref, 'stockCarry') ? ref.stockCarry : ref.carry),
    referenceTotal:yardage(ref.total), source:ref.source || null, seen:0, allPoints:[], rejectedPoints:[]
  }));
  const byName = new Map(models.map(model => [clubKey(model.name), model]));
  const exclusions = new Map(), reviews = new Map();
  active.forEach((ref, i) => {
    if (ref.distanceExclusions?.length) exclusions.set(models[i], new Set(ref.distanceExclusions));
    if (ref.shotReviews) reviews.set(models[i], ref.shotReviews);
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
        const point = {
          id:shot.id, roundId:round.id, date:round.date, hole:hole.number, number:shot.index + 1, lie:shot.lie,
          total, completed:!!round.entry?.finishedAt
        };
        const raw = records.shots[shot.index], next = records.shots[shot.index + 1];
        const end = shotFinish(raw, next, records.puttStart);
        // A linked strike supplies its own fix. An independent marked end
        // or first-putt mark has no separate GPS fix in this card format.
        const linked = next?.pos && end && next.pos.x === end.x && next.pos.y === end.y;
        const reason = rejectedReason(records,shot,point,raw,end,linked ? next.fix : null);
        if (reason) {
          model.rejectedPoints.push({...point,reason});
          continue;
        }
        const weather = weatherOfShot(round.state, raw);
        const id = distanceExclusionKey(point), review = reviews.get(model)?.[id];
        model.allPoints.push({
          ...point, normal:normalTotal(hole.number, raw.pos, end, total, weather), weathered:!!weather,
          ...relativeFinish(HOLES[hole.number], raw.pos, end, total, raw.aim),
          checkPosition:!reliableFix(raw.fix) || !!(linked && !reliableFix(next.fix)),
          legacyTag:round.entry?.explicitClubTags !== true, nearGreen:shot.cat === 'short',
          legacyExcluded:exclusions.get(model)?.has(id) || false, review:decisions.has(review) ? review : null
        });
      }
    }
    if (recordedPutts) putting.rounds++;
  }

  for (const model of models) classify(model,fullShot);
  return finishPatterns(models,putting);
}

function consistent(totals, median) {
  return totals.length >= 5 && percentile(totals,.9) - percentile(totals,.1) <= median * .2 &&
    totals.filter(x=>Math.abs(x-median) <= median * .2).length >= .9 * totals.length;
}

export function finishPatterns(models,putting) {
  for (const model of models) {
    // Scorecards give hole-level putt counts, with no club IDs or individual finishes.
    if (model.group === 'Putters') model.putting = putting;
    // total is where the ball went; normal is the same shot with the day taken out, and is what a club's distance is learned from.
    // The full-swing accuracy plot also contains mishits and historical
    // distance exclusions. Neither contributes to any estimate of length.
    const counted = model.points.filter(p => !p.excluded);
    const totals = counted.map(p => p.normal ?? p.total).sort((a,b) => a - b), asHit = counted.map(p => p.total).sort((a,b) => a - b);
    const n = totals.length, ref = model.referenceTotal;
    const carryPrior = ref === null && Number.isFinite(model.stockCarry) ? model.stockCarry : null;
    const median = n ? percentile(totals, .5) : null;
    model.eligibleCount = n;
    model.weatherCount = counted.filter(p => p.weathered).length;
    model.smallSample = n > 0 && n < 3;
    model.roundCount = new Set(counted.map(p => p.roundId)).size;
    model.courseMedian = n >= 3 ? median : null;
    model.distanceRange = n >= 10 ? [percentile(totals,.1), percentile(totals,.9)] : null;
    model.consistent = consistent(totals,median);
    model.established = n >= 30 && model.consistent;
    // Trials use completed rounds only. A hole in today's open round can
    // be inspected in My bag but cannot unlock or alter a trial comparison.
    const saved = counted.filter(p=>p.completed);
    const finishes = saved.length === n ? totals : saved.map(p=>p.normal).sort((a,b)=>a-b);
    const typicalFinish = finishes.length >= 5 ? percentile(finishes,.5) : null;
    model.completedCount = saved.length;
    model.completedRoundCount = new Set(saved.map(p=>p.roundId)).size;
    model.completedConsistent = consistent(finishes,typicalFinish);
    model.trialReady = model.completedConsistent && model.completedRoundCount >= 2;
    model.trialTotalYd = model.trialReady ? typicalFinish : null;
    // The first two shots are evidence only. Keep both planning priors
    // unchanged until an early result can be shown alongside the estimate.
    const prior = ref ?? carryPrior;
    model.courseWeight = n < 3 ? 0 : ref !== null ? courseShare(n) : carryPrior !== null ? n / (n + 6) : 1;
    const blended = middle => n < 3 ? ref : prior === null ? middle : middle * model.courseWeight + prior * (1 - model.courseWeight);
    model.playingTotal = blended(median);
    // As he hit them, weather and all: only for a day the Caddie knows nothing about (course-profile.js usual).
    model.usualTotal = blended(n ? percentile(asHit, .5) : null);
    const aimSides = model.points.filter(p => p.hasAim && Number.isFinite(p.aimSide)).map(p => p.aimSide).sort((a,b) => a - b);
    const allSides = model.points.filter(p => Number.isFinite(p.aimSide)).map(p => p.aimSide).sort((a,b) => a - b);
    const sides = aimSides.length >= MIN_SPREAD_SHOTS ? aimSides : allSides;
    model.spreadShotCount = model.points.length;
    model.spreadAimShotCount = aimSides.length;
    model.spreadReady = model.spreadShotCount >= MIN_SPREAD_SHOTS && sides.length >= MIN_SPREAD_SHOTS;
    if (model.spreadReady) {
      const spreadTotals = n === model.spreadShotCount ? totals : model.points.map(p => p.normal ?? p.total).sort((a,b) => a - b);
      const spreadMedian = percentile(spreadTotals,.5), m = model.spreadShotCount;
      const weight = ref !== null ? courseShare(m) : m / (m + 6);
      const refLen = prior !== null ? spreadMedian * weight + prior * (1 - weight) : spreadMedian;
      const rawDepthHalf = (percentile(spreadTotals, .9) - percentile(spreadTotals, .1)) / 2;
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

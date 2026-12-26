import {deviceStorage} from './device-storage.js?v=ux-r451317r1';
// The tee plan: for each club, where 10 drives finish, what is left, and which aim scores best.
// It uses the golfer's own spread from the bag and the mapped shapes of the hole. Casual rounds only.
import {HOLES, distanceYards, lieAt, inGorse, onGreen} from './map.js?v=ux-r451317r1';
import {playLine, metresFromLine} from './golf-location.js?v=ux-r451317r1';
import {expected} from './facts.js?v=ux-r451317r1';
import {shotRoom} from './decade-tee.js?v=ux-r451317r1';
import {groundState} from './wind.js?v=ux-r451317r1';

import {reviewedCrowns, beneathCrown, flightRise, firstCanopyContact, approachBlocked} from './tree-clearance.js?v=ux-r451317r1';

const YD = .9144, Z80 = 1.2816;
export const plannedTotalYd = c => Number.isFinite(c.playingTotalYd) && c.playingTotalYd > 0
  ? c.playingTotalYd : c.totalSoftYd ?? c.carryYd;
const bearingOf = (h, a, b) => Math.atan2((b.x - a.x) * h.widthM, -(b.y - a.y) * h.heightM);
const offset = (h, p, bearing, metres, across = 0) => ({x: p.x + (Math.sin(bearing) * metres + Math.cos(bearing) * across) / h.widthM, y: p.y - (Math.cos(bearing) * metres - Math.sin(bearing) * across) / h.heightM});
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function normal(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }

// 42.0.9 (item 1): the misses every plan on a hole is scored on. One fixed set per hole, the same for every club, aim and
// tee spot compared there, seeded from the hole number only: never from the aim point, the tee position, the carry or the
// conditions. So comparing aims or clubs compares like with like, a 1 m step on the tee changes the plan only through the
// ground it moves, and the same inputs give the same answer every time, before and after a reload.
// The set is spread evenly over the pattern (a lattice through the normal curve, not 240 independent draws): measured
// against 32,768 misses on the 14 par 4/5 tee plans, its scores are about four times closer than 240 random misses (rms
// 0.006 v 0.023 strokes; club-against-club 0.009 v 0.040) at the same cost. Each pair is one miss in standard units:
// along the line (+ long) and across it (+ right); a club's spread scales it.
export const MISS_N = 240;
// Acklam's inverse of the normal curve (error under 1.2e-9).
const QA = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
const QB = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
const QC = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
const QD = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
function quantile(u) {
  const p = Math.min(1 - 1e-12, Math.max(1e-12, u));
  const tail = q => (((((QC[0] * q + QC[1]) * q + QC[2]) * q + QC[3]) * q + QC[4]) * q + QC[5]) / ((((QD[0] * q + QD[1]) * q + QD[2]) * q + QD[3]) * q + 1);
  if (p < .02425) return tail(Math.sqrt(-2 * Math.log(p)));
  if (p > 1 - .02425) return -tail(Math.sqrt(-2 * Math.log(1 - p)));
  const q = p - .5, t = q * q;
  return (((((QA[0] * t + QA[1]) * t + QA[2]) * t + QA[3]) * t + QA[4]) * t + QA[5]) * q / (((((QB[0] * t + QB[1]) * t + QB[2]) * t + QB[3]) * t + QB[4]) * t + 1);
}
const missSets = new Map();
// missSet(hole) -> Float64Array [along0, across0, along1, across1, ...] of n misses. The same object for every call.
export function missSet(number, n = MISS_N) {
  const key = number + ':' + n;
  let set = missSets.get(key);
  if (!set) {
    const r = rng(Math.imul(Number(number) || 0, 7919) + 104729), shiftAlong = r(), shiftAcross = r(), golden = (Math.sqrt(5) - 1) / 2;
    set = new Float64Array(2 * n);
    for (let i = 0; i < n; i++) {
      set[2 * i] = quantile((i + shiftAlong) / n);
      set[2 * i + 1] = quantile((shiftAcross + i * golden) % 1);
    }
    missSets.set(key, set);
  }
  return set;
}
// How far along the line of play a point sits (its nearest point on the line), in metres.
function alongOf(h, p) {
  const line = playLine(h), near = []; let run = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], dx = (b.x - a.x) * h.widthM, dy = (b.y - a.y) * h.heightM, len = Math.hypot(dx, dy) || 1;
    const t = Math.max(0, Math.min(1, (((p.x - a.x) * h.widthM) * dx + ((p.y - a.y) * h.heightM) * dy) / (len * len)));
    near.push({at: run + t * len, d: Math.hypot((a.x + t * (b.x - a.x) - p.x) * h.widthM, (a.y + t * (b.y - a.y) - p.y) * h.heightM)});
    run += len;
  }
  // Where the line bends back near the tee, the earliest of the near points (within 3 m of the nearest) is the one.
  const best = Math.min(...near.map(c => c.d));
  return Math.min(...near.filter(c => c.d <= best + 3).map(c => c.at));
}
// The point on the line of play a given number of metres on from a point (the tee he is on, not always the white one).
function alongLine(h, metres, from = null) {
  const line = playLine(h); let left = metres + (from ? Math.round(alongOf(h, from) / 10) * 10 : 0); // to 10 m, so a step on the tee box keeps the same plan
  for (let i = 0; i < line.length - 1; i++) {
    const len = Math.hypot((line[i + 1].x - line[i].x) * h.widthM, (line[i + 1].y - line[i].y) * h.heightM);
    if (left <= len) { const t = left / len; return {x: line[i].x + t * (line[i + 1].x - line[i].x), y: line[i].y + t * (line[i + 1].y - line[i].y)}; }
    left -= len;
  }
  return {...h.green};
}
// The boundary lines of a hole, moved by however far the golfer has dragged them.
const BOUNDARY_KEY = 'roscommon.course.boundary.v1';
function moves() { try { return JSON.parse(deviceStorage()?.getItem(BOUNDARY_KEY) || '{}') || {}; } catch { return {}; } }
export function boundaries(number, extraM = 0) {
  const h = HOLES[number], moved = Number(moves()[number]) || 0;
  return (h.boundary || []).map(b => ({side: b.side === 'left' ? 'left' : 'right', closed: !!b.closed, tag: moved ? 'moved' : (b.tag || 'guessed'), movedM: moved,
    source: b.source, confidence: b.confidence,
    points: b.points.map(p => ({x: p.x + (moved + extraM) / h.widthM, y: p.y}))}));
}
export function moveBoundary(number, metres) {
  const all = moves(); all[number] = Math.max(-60, Math.min(80, Math.round(((Number(all[number]) || 0) + metres) * 10) / 10));
  try { deviceStorage()?.setItem(BOUNDARY_KEY, JSON.stringify(all)); } catch {}
}
function inBoundaryRing(p, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
function isOut(h, p, lines) {
  for (const b of lines) {
    const pts = b.points;
    if (b.closed) { if (inBoundaryRing(p, pts)) return true; continue; }
    let x = null;
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], c = pts[i + 1]; if ((p.y - a.y) * (p.y - c.y) <= 0 && a.y !== c.y) { x = a.x + (c.x - a.x) * (p.y - a.y) / (c.y - a.y); break; } }
    if (x !== null && (b.side === 'right' ? p.x > x : p.x < x)) return true;
  }
  return false;
}
function classify(number, h, p, lines) {
  if (p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1 || isOut(h, p, lines)) return lines.length && isOut(h, p, lines) ? 'out' : 'wide';
  const lie = lieAt(number, p);
  if (lie === 'sand' || lie === 'water') return lie;
  if (lie === 'green' || lie === 'tee') return 'fairway';
  if (beneathCrown(reviewedCrowns(h), p)) return 'trees';
  if (lie === 'fairway') return 'fairway';
  if (inGorse(number,p)) return 'gorse';
  // Keep the existing rough recovery area around mature trees. Individually
  // redrawn crowns and the open grass between them use their surveyed axes.
  for (const t of h.trees || []) {
    const radius = t.roughRecoveryRadius ?? (t.radiusAlong ? 0 : (t.r || 3) + 1.5);
    if (!(radius > 0)) continue;
    const dx = (t.x - p.x) * h.widthM;
    if (Math.abs(dx) > radius) continue;
    const dy = (t.y - p.y) * h.heightM;
    if (Math.abs(dy) <= radius && Math.hypot(dx, dy) <= radius) return 'trees';
  }
  return metresFromLine(h, p) > 42 ? 'wide' : 'rough';
}

// 42.0.9 (item 2): ONE rule for where a finish lies and what it costs. The tee planner, the Caddie (caddie.js) and the
// Stats gain grid (gain-zone.js) all use it, so a point is out of bounds, wet, in the trees or the gorse in every view alike.
//   finishRule(hole, {goal, fromLie, fromYards, ref, lines, crowns}) -> (point, hit) => {kind, recovery, strokes}
//     goal       where the hole is: the pin when it is known, else the green centre (the default). Every finish is
//                measured to it, putts and misses alike (item 6).
//     fromLie, fromYards   where a ball out of bounds is played again from (stroke and distance): the tee and the hole's
//                length from that tee by default (the white tee when no yards are given).
//     ref        the scoring model. The tee planner and the Caddie always use 'h18' (the app's Handicap 18 model).
//     lines, crowns   the hole's boundary lines and reviewed tree crowns (worked out once here when not given).
//   point      where the ball stops; hit {kind, point}: what the flight or the roll met first (trees, water, sand, gorse),
//              when the caller simulates a flight. A grid of finishes passes no hit.
//   kind       green, fairway, rough, trees, gorse, sand, water, wide or out (out: beyond the boundary; wide: off the map's
//              playable ground or more than 42 m from the line of play)
//   recovery   true when the next shot is a recovery: trees, gorse, or trees in the way of the green from a fairway or rough lie
//   strokes    expected strokes to hole out after this shot, penalty strokes included: out = 1 + from where it was played;
//              water = 1 + from the rough where it went in; wide = 0.3 + a recovery; trees, gorse or a blocked green = a
//              recovery; sand, fairway, rough as they lie; green = putts from the distance to the goal.
// A tee shot's strokes gained at that finish is expected('tee', yards from the tee) - 1 - strokes.
export function finishRule(number, {goal = null, fromLie = 'tee', fromYards = null, ref = PLAN_MODEL, lines = null, crowns = null} = {}) {
  const h = HOLES[number];
  if (!h) return null;
  const to = goal || h.green, bounds = lines || boundaries(number), trees = crowns || reviewedCrowns(h);
  const replay = Number.isFinite(fromYards) ? fromYards : distanceYards(number, h.tee, to);
  return (p, hit = null) => {
    const at = hit?.point || p;
    const kind = hit?.kind || (onGreen(number, p) ? 'green' : classify(number, h, p, bounds));
    const d = distanceYards(number, at, to);
    const recovery = kind === 'trees' || kind === 'gorse' || approachBlocked(h, trees, p, to, kind);
    const strokes = kind === 'green' ? expected('green', d * 3, ref) : kind === 'out' ? 1 + expected(fromLie, replay, ref) :
      kind === 'water' ? 1 + expected('rough', d, ref) : kind === 'wide' ? .3 + expected('recovery', d, ref) :
      recovery ? expected('recovery', d, ref) : kind === 'sand' ? expected('sand', d, ref) : expected(kind, d, ref);
    return {kind, recovery, strokes};
  };
}

// Check the ground segment only: a bunker, pond or gorse bed before first contact
// is flown. Record the first edge crossed even if the finish is on dry ground.
const hazardRings = new WeakMap();
export function hazardOnRoll(number, land, stop) {
  const h = HOLES[number];
  let rings = hazardRings.get(h);
  if (!rings) {
    rings = ['water','sand','gorse'].flatMap(kind => (kind === 'sand' && h.neighbouringSand ? [...h.rings.sand,...h.neighbouringSand] : h.rings[kind] || []).map(ring => {
      const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
      return {kind, ring, left:Math.min(...xs), right:Math.max(...xs), top:Math.min(...ys), bottom:Math.max(...ys)};
    }));
    hazardRings.set(h, rings);
  }
  const dx = stop.x - land.x, dy = stop.y - land.y;
  const left = Math.min(land.x, stop.x), right = Math.max(land.x, stop.x);
  const top = Math.min(land.y, stop.y), bottom = Math.max(land.y, stop.y);
  let first = Infinity, kind = null, landLie;
  for (const shape of rings) {
    if (right < shape.left || left > shape.right || top > shape.bottom || bottom < shape.top) continue;
    if (land.x >= shape.left && land.x <= shape.right && land.y >= shape.top && land.y <= shape.bottom) {
      landLie ??= lieAt(number, land);
      if (landLie === shape.kind || (shape.kind === 'gorse' && landLie === 'rough' && inGorse(number,land))) return {kind:shape.kind, point:land};
    }
    const ring = shape.ring;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[j], ex = ring[i][0] - ax, ey = ring[i][1] - ay;
      const cross = dx * ey - dy * ex;
      if (cross === 0) continue;
      const qx = ax - land.x, qy = ay - land.y;
      const t = (qx * ey - qy * ex) / cross, u = (qx * dy - qy * dx) / cross;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1 && t < first) {
        first = t; kind = shape.kind;
      }
    }
  }
  return kind ? {kind, point:{x:land.x + first * dx, y:land.y + first * dy}} : null;
}
const AIMS = {left: 'Left half of the fairway', middle: 'Middle of the fairway', right: 'Right half of the fairway'};
function aimPoints(number, h, from, metres, radial = false) {
  const guide = alongLine(h, metres, from), bearing = bearingOf(h, from, guide);
  // Recorded finishes are straight-line distances; a dogleg only guides the
  // bearing. A learned tee shot can also finish beyond the green.
  const r = radial ? metres : Math.hypot((guide.x - from.x) * h.widthM, (guide.y - from.y) * h.heightM);
  const target = radial ? offset(h, from, bearing, r) : guide;
  let lo = null, hi = null;
  for (let across = -70; across <= 70; across += 2) {
    if (lieAt(number, offset(h, from, bearing, r, across)) === 'fairway') { if (lo === null) lo = across; hi = across; }
  }
  if (lo === null) return {middle: target};
  const mid = (lo + hi) / 2;
  const at = across => {
    const point = offset(h, from, bearing, r, across);
    return radial ? offset(h, from, bearingOf(h, from, point), r) : point;
  };
  // 45.12.52: the middle of each half as well as its outer edge, so a line can move a little way from trouble.
  const quarter = (hi - lo) / 4;
  return {left: at(lo), left2: at(mid - quarter), middle: at(mid), right2: at(mid + quarter), right: at(hi), widthYd: (hi - lo) / YD};
}
function tenths(shares) {
  const keys = Object.keys(shares), raw = keys.map(k => shares[k] * 10), base = raw.map(Math.floor);
  let left = 10 - base.reduce((a, b) => a + b, 0);
  for (const i of raw.map((v, i) => [v - base[i], i]).sort((a, b) => b[0] - a[0]).map(v => v[1])) { if (left-- <= 0) break; base[i]++; }
  return Object.fromEntries(keys.map((k, i) => [k, base[i]]));
}
// 44.1 (item 1): stops, when given, collects the finishes this very loop scored ({pos, lie, recovery, toGo}): the new hole
// screen draws them. Nothing else changes: the score and shares are the same with or without it.
function evaluate(number, h, from, club, aimPoint, lines, holeYards, stops = null, ref = PLAN_MODEL) {
  const bearing = bearingOf(h, from, aimPoint), planM = Math.hypot((aimPoint.x - from.x) * h.widthM, (aimPoint.y - from.y) * h.heightM);
  const firstContactM = Math.min(planM, club.carryYd * YD);
  const sa = club.carry8in10 ? (club.carry8in10[1] - club.carry8in10[0]) / 2 / Z80 * YD : club.carryYd * .06 * YD, sc = (club.side8in10 ?? club.carryYd * .09) / Z80 * YD;
  const counts = {green: 0, fairway: 0, rough: 0, trees: 0, gorse: 0, sand: 0, water: 0, wide: 0, out: 0};
  const crowns = reviewedCrowns(h), rise = flightRise(club), misses = missSet(number), N = misses.length / 2;
  const finish = finishRule(number, {lines, crowns, fromLie: 'tee', fromYards: holeYards, ref});
  let total = 0, blocked = 0;
  for (let i = 0; i < N; i++) {
    const along = misses[2 * i] * sa, across = misses[2 * i + 1] * sc;
    const p = offset(h, from, bearing, Math.max(0, planM + along), across);
    const land = offset(h, from, bearing, Math.max(0, firstContactM + along), across);
    const hit = firstCanopyContact(h, crowns, from, land, rise) || hazardOnRoll(number, land, p), f = finish(p, hit);
    if (stops) stops.push({pos: hit?.point || p, lie: f.kind, recovery: !!f.recovery, toGo: f.strokes});
    counts[f.kind]++;
    if (f.recovery && f.kind !== 'trees' && f.kind !== 'gorse') blocked++;
    total += f.strokes;
  }
  // A drive that runs onto a green is in play: it is counted with the fairway in the tenths.
  return {score: 1 + total / N, blockedApproach: blocked / N, shares: Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, v / N])), sa, sc};
}
// 42.0.9 (item 4): what a club's distance rests on, so thin data is said, not hidden. For a launch-monitor club, confirmed
// shots are its own range shots (none while the Bag marks them "to confirm") plus its confirmed shots on the course
// (courseShotCount, course-profile.js); few: fewer than FEW_CONFIRMED_SHOTS of them, as the Bag's "few shots" mark. A distance he typed,
// or the sample bag's, rests on no shot count (shots null, never few), even when course shots refine it (courseShots).
// Nothing here changes which club is chosen.
export const FEW_CONFIRMED_SHOTS = 5;
// 42.0.10: the tie margin, in expected strokes, inside which two clubs count as a close call (unchanged since 42.0.0: 0.05).
export const TIE_MARGIN = .05;

// 44.2. The caller supplies only the plans in the existing scoring tie.
// courseShotCount is the player's qualifying full shots from clubPatterns.
// Range shots still shape the distance and spread. They cannot earn this
// preference. The sample threshold is independent of the dispersion minimum.
export const COURSE_MIN = 5;
export function courseChoice(tied, fallback) {
  const established = p => Number.isSafeInteger(p.club.courseShotCount) && p.club.courseShotCount >= COURSE_MIN;
  // Keep the original penalty protection. Never give a more frequently
  // used club an extra bonus once both clubs have enough course results.
  // 45.12.54: half a ball in 100 is sampling noise, not a penalty risk.
  const level = .005, backed = tied.filter(p => established(p) && p.penalty <= fallback.penalty + level);
  if (!backed.length) return {pick:fallback, rival:null};
  const pick = backed.reduce((a,b) => b.score < a.score ? b : a);
  const rival = !established(fallback) ? fallback :
    tied.filter(p => !established(p) && p.score < pick.score && p.penalty <= pick.penalty + level)
        .sort((a,b) => a.score - b.score)[0];
  return {pick, rival:rival || null};
}

// 45.12.52: course strategy off the tee of a par 4 or 5. The app's expected score, worked out on the golfer's own pattern,
// says what each club costs. These rules choose between clubs that cost about the same, and follow the published
// course-management advice (Scott Fawcett): be aggressive off the tee, start with Driver, and club down only for a good reason.
//   1. Start with Driver (or the longest club he knows). It must score within STRATEGY_MARGIN of the best club: 0.1, the
//      smallest difference the app shows. If not, start with the next longest that does.
//   2. Room (green, or 65 yards or more between the trouble): hit it.
//   3. Tight (amber): still hit it, unless a shorter club that fits scores as well or better.
//   4. Too wide, or 2 in 10 wet or out of bounds (red): step down to the longest club that fits, if it scores as well
//      (within TIE_MARGIN; within STRATEGY_MARGIN where the gap pinches to PINCH_YD or less). The distance he gives up is
//      already in that score.
//   5. Nothing fits: the best estimated score decides, as before.
// A club on few confirmed shots is a guess, so it never takes the place of a club he knows here.
export const STRATEGY_MARGIN = .1, PINCH_YD = 40;
const isDriver = c => c?.id === 'driver' || /^(driver|1w)$/i.test(String(c?.name || '').trim());
export function strategyChoice(rows) {
  const known = rows.filter(r => !distanceBasis(r.club)?.few), bag = known.length ? known : rows;
  const low = Math.min(...rows.map(r => r.score));
  const order = bag.slice().sort((a, b) => isDriver(b.club) - isDriver(a.club) || b.plan - a.plan);
  const first = order.find(r => r.score <= low + STRATEGY_MARGIN);
  if (!first?.room) return null;
  if (first.room.verdict === 'green' || first.room.open) return first;
  const tight = first.room.verdict === 'amber', most = first.score + (tight ? 0 : first.room.corridorWidthM <= PINCH_YD * YD ? STRATEGY_MARGIN : TIE_MARGIN);
  const step = order.slice(order.indexOf(first) + 1).find(r => r.room?.verdict === 'green' && r.score <= most && r.score <= low + STRATEGY_MARGIN);
  return step || (tight ? first : null);
}
// Each club's own best line: the lowest estimated score, unless a line within TIE_MARGIN of it keeps the pattern out of trouble.
export function bestLine(tries) {
  const middle = tries.find(t => t.key === 'middle') || tries[0];
  const low = tries.reduce((m, t) => t.score < m.score - .004 ? t : m, middle);
  if (!low.room || low.room.verdict === 'green') return low;
  return tries.filter(t => t.room?.verdict === 'green' && t.score <= low.score + TIE_MARGIN).sort((a, b) => a.score - b.score)[0] || low;
}

// The explanation travels with the actual comparison, including through
// the legacy plan sheet and the enhanced map's Compare view.
export function courseReason(club) {
  return {name:club.name, label:club.label || club.name, courseShots:club.courseShotCount};
}
export function distanceBasis(club) {
  if (!club) return null;
  const course = Number(club.courseShotCount) || 0;
  if (club.source !== 'trackman') return {source:club.source || 'typed', shots:null, confirmed:null, unconfirmed:0, courseShots:course, few:false};
  const range = Number(club.shots) || 0, toConfirm = club.flag === 'to confirm';
  const confirmed = (toConfirm ? 0 : range) + course;
  return {source:'trackman', shots:range + course, confirmed, unconfirmed:toConfirm ? range : 0, courseShots:course, few:confirmed < FEW_CONFIRMED_SHOTS};
}
const nameOf = c => c.label || c.name;
function tagOf(c) { return c.flag || (c.source === 'sample' ? 'Sample bag' : c.source === 'trackman' ? 'TrackMan' : c.source === 'typed' ? 'Typed' : ''); }
// Which clubs to compare off the tee: the driver, the next wood, then two steps down.
function candidates(carries) {
  if (!carries.length) return [];
  const reach = carries.some(c => c.playingTotalYd > 0) ? plannedTotalYd : c => c.carryYd;
  const sorted = [...carries].sort((a,b) => reach(b) - reach(a));
  const picks = [sorted[0]], add = c => { if (c && !picks.includes(c)) picks.push(c); };
  add(sorted.find(c => /^driver$/i.test(c.name)));
  add(sorted.find(c => !picks.includes(c) && c.group === 'Woods') || sorted[1]);
  for (const step of [40, 80]) add(sorted.filter(c => !picks.includes(c)).sort((a, b) => Math.abs(reach(a) - (reach(sorted[0]) - step)) - Math.abs(reach(b) - (reach(sorted[0]) - step)))[0]);
  return picks.sort((a, b) => reach(b) - reach(a));
}
// A redraw can ask for the same 240 finishes again. Keep only the scores of
// recent lines, never the chosen club or any golfer's bag. A moved tee also
// moves the start of the play line used to score rough. Boundary edits and
// the arrival of the ground survey must each start a new comparison.
const recentScores = new Map();
export function cachedLineScores({number, h, from, lines, ref, goal, fromLie}) {
  const context = JSON.stringify([number, groundState(number), h.tee.x, h.tee.y, h.green.x, h.green.y,
    from.x, from.y, goal?.x, goal?.y, fromLie, ref, lines]);
  let scores = recentScores.get(context);
  if (!scores) {
    if (recentScores.size >= 6) recentScores.delete(recentScores.keys().next().value);
    recentScores.set(context, scores = new Map());
  }
  // Carry and line already include the effects of the weather and learned
  // distances. Use the actual numbers without rounding or proximity tests.
  return (club, carry, line, calculate) => {
    const key = JSON.stringify([line, carry, flightRise(club), club.carry8in10, club.side8in10]);
    if (scores.has(key)) return scores.get(key);
    const result = calculate();
    if (scores.size >= 128) scores.delete(scores.keys().next().value);
    scores.set(key, result);
    return result;
  };
}
export function teePlan({hole: number, from, carries, club: wanted, aim: wantedAim, oval, ref = PLAN_MODEL}) {
  const h = HOLES[number];
  if (!h || !carries?.length) return null;
  const lines = boundaries(number), holeYards = distanceYards(number, from, h.green);
  const score = cachedLineScores({number, h, from, lines, ref});
  const rows = candidates(carries).map(c => {
    const plan = plannedTotalYd(c), radial = c.playingTotalYd > 0;
    const points = aimPoints(number, h, from, (radial ? plan : Math.min(plan, holeYards)) * YD, true);
    const all = Object.entries(points).filter(([k]) => AIMS[k.replace('2', '')]).map(([k, point]) => {
      const costs = score(c, c.carryYd, [point.x, point.y], () => {
        const t = evaluate(number, h, from, c, point, lines, holeYards, null, ref), penalty = t.shares.water + t.shares.out;
        return {...t, penalty, room: shotRoom(number, from, point, Math.max(10, t.sc * Z80 * 1.4), penalty, lines)};
      });
      return {key: k.replace('2', ''), point, ...costs};
    });
    // One line for each half of the fairway: the better of its two points.
    const tries = Object.keys(AIMS).map(key => all.filter(t => t.key === key)).filter(l => l.length).map(bestLine);
    const best = bestLine(tries);
    return {club: c, plan, tries, best, room: best.room, score:best.score, penalty:best.penalty, fairwayYd: points.widthYd ?? null};
  });
  const top = rows.reduce((m, r) => r.best.score < m.best.score ? r : m);
  // Candidates are longest first. Keep that fallback for a new bag.
  const tied = rows.filter(r => r.score <= top.score + TIE_MARGIN);
  const strategy = strategyChoice(rows);
  const {pick:natural, rival} = strategy ? {pick: strategy, rival: null} : courseChoice(tied, tied[0] || top);
  const manual = rows.find(r => r.club.name === wanted);
  const pick = manual || natural;
  const chosen = pick.tries.find(t => t.key === wantedAim) || pick.best;
  const detail = (row, t) => {
    const leaves = distanceYards(number, t.point, h.green);
    const shortest = carries.reduce((a,b) => plannedTotalYd(a) <= plannedTotalYd(b) ? a : b);
    const next = carries.slice().sort((a, b) => Math.abs(plannedTotalYd(a) - leaves) - Math.abs(plannedTotalYd(b) - leaves))[0];
    const part = leaves < (shortest.playingTotalYd ?? shortest.carryYd) - 12;
    return {name: row.club.name, label: nameOf(row.club), tag: tagOf(row.club), shots: row.club.shots || 0, source: row.club.source, basis: distanceBasis(row.club), plan: Math.round(row.plan), carry: Math.round(row.club.carryYd), soft: row.club.totalSoftYd, firm: row.club.totalFirmYd,
      aim: t.key, aimLabel: AIMS[t.key], centre: t.point, score: t.score, tenths: tenths({fairway: t.shares.fairway + t.shares.green, rough: t.shares.rough, trees: t.shares.trees, ...(t.shares.gorse ? {gorse:t.shares.gorse} : {}), sand: t.shares.sand, water: t.shares.water, wide: t.shares.wide + t.shares.out}),
      outShare: t.shares.out, penalty: t.penalty, blockedApproach: t.blockedApproach, leaves: Math.round(leaves), front: Math.round(distanceYards(number, t.point, h.front)), back: Math.round(distanceYards(number, t.point, h.back)),
      then: leaves < 25 ? 'a chip' : nameOf(part ? shortest : next) + (part ? ', part swing' : ''), alongM: t.sa * Z80 * 1.4, acrossM: t.sc * Z80 * 1.4};
  };
  const main = detail(pick, chosen);
  // Only while the range session is all there is: once shots on the course shape his spread, draw the spread that is scored.
  if (oval && pick.club.name === 'Driver' && pick.club.source === 'trackman' && !['course', 'blended'].includes(pick.club.spreadSource)) { main.acrossM = oval.sideEachWayYd * YD; main.alongM = (oval.carryFromToYd[1] - oval.carryFromToYd[0]) / 2 * YD; }
  const others = rows.map(r => ({...detail(r, r.best), chosen: r === pick}));
  // Explain a course preference against the displaced club. In all other
  // cases keep the nearest close call and the provisional-pick alternative.
  if (pick === natural && main.basis?.few) { main.provisional = true; main.basis = {...main.basis, provisional: true}; }
  const within = others.filter(o => !o.chosen && Math.abs(o.score - main.score) <= TIE_MARGIN + 1e-12);
  const byCourse = !manual && chosen === pick.best && rival && within.find(o => o.name === rival.club.name);
  const callOf = (o, supported) => o ? {...o, gap: Math.abs(o.score - main.score), ahead: o.score < main.score,
    ...(o === byCourse ? {coursePick:courseReason(pick.club)} : {}),
    kept: o.score < main.score ? (manual || chosen !== pick.best ? 'yours' : strategy ? (isDriver(pick.club) ? 'driver' : 'fits') : o === byCourse ? 'course' :
      pick !== tied[0] ? 'penalty' : 'longer') : null, supported, margin: TIE_MARGIN} : null;
  const nearest = within.slice().sort((a, b) => Math.abs(a.score - main.score) - Math.abs(b.score - main.score))[0];
  const close = callOf(byCourse || nearest, false);
  const supportedClose = main.provisional && nearest?.basis?.few ? callOf(within.filter(o => o.basis && !o.basis.few).sort((a, b) => a.score - b.score)[0], true) : null;
  const b = lines[0], mid = pick.tries.find(t => t.key === 'middle').point;
  let boundary = null;
  if (b) {
    const pts = b.points; let x = pts[0].x;
    for (let i = 0; i < pts.length - 1; i++) if ((mid.y - pts[i].y) * (mid.y - pts[i + 1].y) <= 0 && pts[i].y !== pts[i + 1].y) { x = pts[i].x + (pts[i + 1].x - pts[i].x) * (mid.y - pts[i].y) / (pts[i + 1].y - pts[i].y); break; }
    boundary = {tag: b.tag, side: b.side, fromMiddleYd: Math.round(Math.abs(x - mid.x) * h.widthM / YD), outShare: main.outShare, lines};
  }
  // 42.0.9: model (item 4): the scoring model, always the app's Handicap 18, whatever the Stats benchmark; misses (item 1):
  // the one set every option here was scored on; ground (item 1): the heights it stood on (see wind.js groundState).
  return {hole: number, main, others, close, supportedClose, widthYd: Math.round(main.acrossM * 2 / YD), aims: pick.tries.map(t => t.key), boundary,
    model: ref, misses: {hole: number, n: MISS_N}, ground: groundState(number)};
}
// 44.1 (item 1): one club at one aim off the tee, scored by the same evaluate() as every tee-plan row (club as played), with
// the finishes it scored ({pos, lie, recovery, toGo}). The new hole screen draws a row's dots, and prices a target he picks
// on the map, from this, never from a second simulation. {score, shares, blockedApproach, sa, sc, stops}, or null.
export function teeShotAt(number, from, club, aimPoint, ref = PLAN_MODEL) {
  const h = HOLES[number];
  if (!h || !from || !club || !aimPoint) return null;
  const stops = [];
  return {...evaluate(number, h, from, club, aimPoint, boundaries(number), distanceYards(number, from, h.green), stops, ref), stops};
}
export {tenths};
// Shared with Caddie, which plans every shot the same way the tee plan plans the drive.
export {classify, offset, bearingOf, rng, normal, YD, Z80};
// The scoring model every plan uses (item 4).
export const PLAN_MODEL = 'h18';

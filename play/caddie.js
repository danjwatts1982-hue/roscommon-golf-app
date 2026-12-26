// Caddie (O14): where to aim and which club, worked out on the phone from his own carries and spread,
// the course map and today's pin. It plans for 8 shots in 10. Casual rounds only: a round that counts never calls it.
// The rules, in our words: know your pattern; aim the pattern, not the ball; the middle of the safe strip;
// the centre or the fat side of a green, the pin only when the pattern round it is safe; full swing, safe target;
// lay up when it scores better.
import {HOLES, distanceYards, greenEdgesOnLine, lieAt, onGreen} from './map.js?v=ux-r451317r1';
import {playLine} from './golf-location.js?v=ux-r451317r1';
import {expected, holeFacts} from './facts.js?v=ux-r451317r1';
import {createRound, holeAudit, scoreAfterPuttEdit} from './round.js?v=ux-r451317r1';
import {playsLike, crosswind, groundState} from './wind.js?v=ux-r451317r1';
import {boundaries, offset, bearingOf, YD, Z80, plannedTotalYd, hazardOnRoll, missSet, finishRule, PLAN_MODEL, distanceBasis, TIE_MARGIN, STRATEGY_MARGIN, teeShotAt, tenths, classify, courseChoice, courseReason, cachedLineScores} from './teeplan.js?v=ux-r451317r1';
import {decadeFromPlan} from './decade-tee.js?v=ux-r451317r1';

import {reviewedCrowns, flightRise, firstCanopyContact, approachBlocked} from './tree-clearance.js?v=ux-r451317r1';
import {clubWords, crosswindText, closeCallText, distanceBasisText} from './caddie-card.js?v=ux-r451317r1';

const R80 = 1.794, TIE = TIE_MARGIN;
// 42.0.7 (item 10): a shot is "between clubs" when it plays more than this many yards from the stock distance of both
// neighbouring clubs in his bag (about half a usual 14-yard gap): no full swing he owns fits it.
const BETWEEN_YD = 7;
const isDriver = c => c?.id === 'driver'
  || /^driver$|^1w$/i.test(String(c?.name || '').trim())
  || (c?.aliases || []).some(a => /^driver$|^1w$/i.test(String(a).trim()))
  || (c?.group === 'Woods' && /\bdriver\b/i.test(String(c?.label || c?.name || '')));
const nameOf = c => c.label || c.name;
const metres = (h, a, b) => Math.hypot((a.x - b.x) * h.widthM, (a.y - b.y) * h.heightM);
const tens = share => share < .05 ? 'under 1' : String(Math.round(share * 10));
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

// A tee estimate is a planning origin only. Leave the live signal untouched for shot tracking.
export function caddieOrigin(signal, estimatedTee = null) {
  if (signal.point) {
    if (!['good', 'placed', 'practice'].includes(signal.kind)) return null;
    return {point: signal.point, source: signal.roundTee ? 'round-tee' : signal.kind};
  }
  if (estimatedTee && ['off', 'finding', 'far', 'weak', 'updating', 'previous-green'].includes(signal.kind)) {
    return {point: estimatedTee, source: 'estimated-tee'};
  }
  return null;
}

// His pattern for a club: the spread along and across, as one standard deviation in metres.
function spread(c, carry) {
  const own = !!c.carry8in10 && c.side8in10 != null && c.spreadOwn !== false;
  const sa = c.carry8in10 ? (c.carry8in10[1] - c.carry8in10[0]) / 2 / Z80 * YD : carry * .06 * YD;
  const sc = (c.side8in10 ?? carry * .09) / Z80 * YD;
  return {sa, sc, guessed: !own};
}

// A stock club's expected finish on the player's selected bearing, in today's conditions.
export function targetShotPattern(number, from, mark, club, playsYd, estimated = false) {
  const h = HOLES[number], distance = distanceYards(number, from, mark);
  if (!h || !club || !(distance > 0) || !(club.carryYd > 0) || !(playsYd > 0)) return null;
  const finishM = plannedTotalYd(club) * distance / playsYd * YD;
  const bearing = bearingOf(h, from, mark);
  const {sa, sc, guessed} = spread(club, club.carryYd);
  if (![finishM, sa, sc].every(value => Number.isFinite(value) && value > 0)) return null;
  const hasCourseSpread = club.spreadSource === 'course' || club.spreadSource === 'blended';
  return {centre:offset(h, from, bearing, finishM), bearing, alongM:sa * R80, acrossM:sc * R80,
    estimated:estimated || guessed || club.flag === 'to confirm' || (club.source === 'sample' && !hasCourseSpread)};
}

// The Caddie already projects the expected finish. Short strokes use a distance-scaled
// estimate until the golfer has a measured pattern for that length of swing.
export function caddieShotPattern(number, advice, club, estimated = false) {
  const hole = HOLES[number];
  if (!hole || !advice?.centre || !advice.from || !advice.club || advice.silent) return null;
  const distance = distanceYards(number, advice.from, advice.centre);
  if (!(distance > 0)) return null;
  const short = advice.part || advice.kind === 'short';
  const model = spread(short ? {} : club || {}, distance);
  const alongM = short ? model.sa * R80 : advice.alongM;
  const acrossM = short ? model.sc * R80 : advice.acrossM;
  if (![alongM, acrossM].every(value => Number.isFinite(value) && value > 0)) return null;
  const hasCourseSpread = club?.spreadSource === 'course' || club?.spreadSource === 'blended';
  return {caddie:true, centre:advice.centre, bearing:bearingOf(hole, advice.from, advice.centre),
    alongM, acrossM, estimated:!!(short || estimated || model.guessed || club?.flag === 'to confirm' || (club?.source === 'sample' && !hasCourseSpread))};
}

// The point on the line of play a given distance from the ball, measured straight from the ball.
function onLineFrom(h, from, m) {
  const line = playLine(h), seg = [];
  let total = 0;
  for (let i = 0; i < line.length - 1; i++) { const l = metres(h, line[i], line[i + 1]); seg.push([line[i], line[i + 1], total, l]); total += l; }
  const at = s => { for (const [a, b, t, l] of seg) if (s <= t + l) { const f = l ? (s - t) / l : 0; return {x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f}; } return {...line.at(-1)}; };
  // Where the ball sits along the line.
  let s0 = 0, best = Infinity;
  for (let s = 0; s <= total; s += 2) { const d = metres(h, at(s), from); if (d < best) { best = d; s0 = s; } }
  if (metres(h, from, at(total)) <= m) return null;
  let lo = s0, hi = total;
  for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (metres(h, from, at(mid)) < m) lo = mid; else hi = mid; }
  return at(hi);
}

// 44.1 (item 1): stops, when given, collects each finish this loop scored ({pos, lie, recovery, toGo}); the result is the same.
function simulate(ctx, club, bearing, centreM, carryM, stops = null) {
  // A GPS finish can be shorter than stock carry. Limit first contact to
  // the projected finish, without increasing the club's carry over trouble.
  const firstContactM = Math.min(centreM, carryM);
  const {number, h, from, lines, goal, fromLie, ref = PLAN_MODEL} = ctx;
  const {sa, sc} = spread(club, centreM / YD);
  // 42.0.9 (item 1): the hole's one set of misses (teeplan.js missSet), the same for every club and line compared here.
  const misses = missSet(number), N = misses.length / 2;
  const counts = {green: 0, fairway: 0, rough: 0, trees: 0, gorse: 0, sand: 0, water: 0, wide: 0, out: 0}, dir = {};
  const crowns = reviewedCrowns(h), rise = flightRise(club);
  // 42.0.9 (items 2 and 6): the one finish rule (teeplan.js finishRule). Every finish is measured to the goal: the pin when
  // it is known, else the centre; a ball out of bounds is played again from here, measured to the same goal.
  const rule = finishRule(number, {goal, fromLie, fromYards: distanceYards(number, from, goal), lines, crowns, ref});
  let total = 0;
  for (let i = 0; i < N; i++) {
    const da = misses[2 * i] * sa, dc = misses[2 * i + 1] * sc;
    const stop = offset(h, from, bearing, Math.max(0, centreM + da), dc), land = offset(h, from, bearing, Math.max(0, firstContactM + da), dc);
    const hit = firstCanopyContact(h, crowns, from, land, rise) || hazardOnRoll(number, land, stop);
    const finish = hit?.point || stop;
    const f = rule(stop, hit), kind = f.kind;
    if (stops) stops.push({pos: finish, lie: kind, recovery: !!f.recovery, toGo: f.strokes});
    counts[kind]++;
    total += f.strokes;
    // Misses and trouble are told from the target he can see: long, short, left or right of the pin or centre.
    const gx = (finish.x - goal.x) * h.widthM, gy = (finish.y - goal.y) * h.heightM, ga = gx * Math.sin(bearing) - gy * Math.cos(bearing), gc = gx * Math.cos(bearing) + gy * Math.sin(bearing);
    if (['water', 'out', 'sand', 'trees', 'gorse'].includes(kind)) { const k = dir[kind] || (dir[kind] = {a: 0, c: 0, n: 0}); k.a += ga; k.c += gc; k.n++; }
  }
  const shares = Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, v / N]));
  return {score: 1 + total / N, shares, sa, sc, dir, penalty: shares.water + shares.out};
}

// Which side of the green an expected finish is on (neither short nor long): left or right of the line from the ball.
function sideOfGreen({h, from}, centre) {
  const b = bearingOf(h, from, h.green), dx = (centre.x - h.green.x) * h.widthM, dy = (centre.y - h.green.y) * h.heightM;
  const along = dx * Math.sin(b) - dy * Math.cos(b), across = dx * Math.cos(b) + dy * Math.sin(b);
  return Math.abs(across) >= Math.abs(along) ? (across < 0 ? 'left' : 'right') : along < 0 ? 'short' : 'long';
}
// 42.0.10 (item 5): "Aims short of the green: on the green 6% of the time, but less trouble than 7-iron (42% on the green)." The comparison
// is said only as the model has it: "less trouble" when the other club's trouble share is higher, else "scores better".
function offGreenText(o) {
  const where = {short: 'Aims short of the green', long: 'Aims past the green', left: 'Aims left of the green', right: 'Aims right of the green'}[o.side] || 'Aims off the green';
  if (!o.alt) return where + ': on the green ' + o.greenPct + '% of the time; no club compared here finishes on the green more often.';
  const why = o.alt.troublePct > o.troublePct ? 'less trouble than ' : 'a better estimated score than ';
  const w = clubWords(o.alt.label), inLine = /^[A-Z][a-z]/.test(w) ? w[0].toLowerCase() + w.slice(1) : w;
  return where + ': on the green ' + o.greenPct + '% of the time, but ' + why + inLine + ' (' + o.alt.greenPct + '% on the green).';
}
// Words for a direction of misses: long, short, left, right, or two of them.
function sideWords(a, c) {
  const along = Math.abs(a) < 3 ? '' : a > 0 ? 'long' : 'short', across = Math.abs(c) < 3 ? '' : c > 0 ? 'right' : 'left';
  if (!along) return across || 'short';
  if (!across) return along;
  return Math.abs(a) > Math.abs(c) * 2 ? along : Math.abs(c) > Math.abs(a) * 2 ? across : along + ' ' + across;
}
// Where the pattern sits on the green, in four words or fewer.
function greenWords(ctx, centre) {
  const {h, from, goal, pinSet} = ctx;
  if (pinSet && metres(h, centre, goal) <= 3 * YD) return {long: 'At the pin', short: 'at the pin'};
  const b = bearingOf(h, from, h.green), dx = (centre.x - h.green.x) * h.widthM, dy = (centre.y - h.green.y) * h.heightM;
  const along = dx * Math.sin(b) - dy * Math.cos(b), across = dx * Math.cos(b) + dy * Math.sin(b);
  const depth = along < -4 * YD ? 'front' : along > 4 * YD ? 'back' : '', lat = Math.abs(across) < 3 * YD ? '' : across < 0 ? 'left' : 'right';
  const words = depth && lat ? depth + ' ' + lat : depth || (lat ? lat + ' half' : 'middle');
  return {long: cap(words) + ' of the green', short: words};
}
const FAIRWAY = {left: ['Left half of the fairway', 'left half'], middle: ['Middle of the fairway', 'middle'], right: ['Right half of the fairway', 'right half']};

// Left, middle and right of the safe strip at a distance from the ball.
function stripAims(ctx, m) {
  const {number, h, from} = ctx, target = onLineFrom(h, from, m);
  if (!target) return [];
  const bearing = bearingOf(h, from, target);
  let lo = null, hi = null;
  for (let across = -60; across <= 60; across += 2) if (lieAt(number, offset(h, from, bearing, m, across)) === 'fairway') { if (lo === null) lo = across; hi = across; }
  if (lo === null) return [{key: 'middle', bearing}];
  const at = a => bearingOf(h, from, offset(h, from, bearing, m, a));
  const mid = (lo + hi) / 2, quarter = (hi - lo) / 4;
  return [{key: 'left', bearing: at(mid - quarter)}, {key: 'middle', bearing: at(mid)}, {key: 'right', bearing: at(mid + quarter)}];
}

// Every plan worth comparing from here: clubs that reach the green aimed across it, and clubs that don't aimed down the strip.
function plans(ctx, clubs, k, wanted) {
  const {number, h, from, goal} = ctx, out = [];
  const front = distanceYards(number, from, h.front), back = distanceYards(number, from, h.back), goalM = metres(h, from, goal), b0 = bearingOf(h, from, goal);
  const reach = c => plannedTotalYd(c) / (1 + k), carryM = c => c.carryYd * YD / (1 + k);
  const score = cachedLineScores(ctx);
  function scoreLine(club, bearing, centreM) {
    const carry = carryM(club);
    return score(club, carry, [bearing, centreM], () => simulate(ctx, club, bearing, centreM, carry));
  }
  const nearGreen = clubs.filter(c => reach(c) >= front - 20 && reach(c) <= back + 20)
    .sort((a, b) => Math.abs(reach(a) - goalM / YD) - Math.abs(reach(b) - goalM / YD));
  const toGreen = nearGreen.filter((c, i) => i < 4 || c.name === wanted);
  const lines = [];
  for (let off = -30; off <= 30; off += 3) {
    const target = offset(h, from, b0, goalM, off * YD);
    if (onGreen(number, target)) lines.push(target);
  }
  if (!lines.length) lines.push(goal);
  // 45.12.52: a target sits at least 5% of the shot in from the side of the green (8 yards at 160): the published rule for
  // picking a target. The pin itself is the target when it has that much room. Where the green is too narrow for that on both
  // sides, its middle is. selectPlan keeps to these targets unless one of the others is worth more than STRATEGY_MARGIN.
  const edge = goalM * .05, room = t => [-edge, edge].every(a => onGreen(number, offset(h, from, bearingOf(h, from, t), metres(h, from, t), a)));
  const safe = new Set(lines.filter(room));
  if (!safe.size) safe.add(lines[(lines.length - 1) >> 1]);
  for (const target of lines) {
    const bearing = bearingOf(h, from, target);
    const edges = greenEdgesOnLine(h.rings.green, from, target);
    for (const c of toGreen) {
      const centreM = reach(c) * YD, centre = offset(h, from, bearing, centreM);
      const short = edges && centreM < metres(h, from, edges.front);
      const long = edges && centreM > metres(h, from, edges.back);
      out.push({club:c, mode:'green', safe:safe.has(target), bearing, centreM, centre, short, long, ...scoreLine(c, bearing, centreM)});
    }
  }
  // Short of the green: a lay-up, or the longest club when nothing gets there.
  const short = clubs.filter(c => reach(c) < front - 20);
  const pick = short.length <= 5 ? short : [0, .25, .5, .75, 1].map(f => short[Math.round(f * (short.length - 1))]).filter((c, i, a) => a.indexOf(c) === i);
  const selectedShort = short.find(c => c.name === wanted);
  if (selectedShort && !pick.includes(selectedShort)) pick.push(selectedShort);
  for (const c of pick) for (const aim of stripAims(ctx, reach(c) * YD)) {
    const centreM = reach(c) * YD;
    out.push({club: c, mode: 'strip', aim: aim.key, bearing: aim.bearing, centreM, centre: offset(h, from, aim.bearing, centreM), ...scoreLine(c, aim.bearing, centreM)});
  }
  return out;
}
// In a scoring tie, minimise penalties first, then use course evidence.
// prefer {club, centre}: the answer already shown for this shot. While it is still within the tie it stays,
// so the same ball never flips between two equal answers (Hole 12 first).
function selectPlan(options, prefer = null, apartM = null) {
  const lowest = l => Math.min(...l.map(p => p.score)), away = options.filter(p => p.safe !== false);
  const list = away.length && lowest(away) <= lowest(options) + STRATEGY_MARGIN ? away : options;
  const low = lowest(list);
  const tied = list.filter(p => p.score <= low + TIE);
  if (prefer?.club && prefer.centre && apartM) {
    // The pattern is sampled, so two near-equal aims trade places with a centimetre of GPS drift. The shown
    // answer stays while it is within three ties (0.15 of a shot) of the best: the same advice, not new news.
    const same = list.filter(p => p.score <= low + 3 * TIE && p.club?.name === prefer.club && p.centre && apartM(p.centre, prefer.centre) <= 6);
    if (same.length) return {pick:same.sort((a, b) => apartM(a.centre, prefer.centre) - apartM(b.centre, prefer.centre))[0], rival:null};
  }
  // Penalties are compared to the nearest 1 in 100: one sampled ball in 240 in the water is not a reason to change club.
  const wet = p => Math.round(p.penalty * 100);
  tied.sort((a, b) => wet(a) - wet(b) || a.score - b.score);
  return courseChoice(tied, tied[0]);
}
const choose = list => selectPlan(list).pick;

// Keep the chosen measuring point when the golfer hides the club recommendation.
export function groundMeasurementAim(view, advice, goal) {
  if (advice?.aim) return advice.aim;
  if (advice?.silent !== 'off' || !view.aim || !view.aimFrom) return null;
  const samePoint = (a, b) => a && b && a.x === b.x && a.y === b.y;
  return samePoint(view.aimFrom, view.point) && samePoint(view.goal, goal) ? view.aim : null;
}

// Plays-like as a share of the distance: +0.05 plays 5% longer. Off the tee it is measured to where a drive lands.
export function playsFactor(number, from, wind, plays, teeShot = false) {
  const h = HOLES[number];
  if (!plays || !h || !from) return 0;
  const to = teeShot ? onLineFrom(h, from, 230 * YD) || h.green : h.green, yd = distanceYards(number, from, to), pl = playsLike(number, from, wind, to);
  return pl.known && yd > 0 ? pl.total / yd : 0;
}
// His carries as they play today: a club that plays 5% longer reaches 5% less far.
export const asPlayed = (carries, k) => !k ? carries : carries.map(c => ({...c, carryYd: c.carryYd / (1 + k), totalSoftYd: c.totalSoftYd == null ? null : c.totalSoftYd / (1 + k), totalFirmYd: c.totalFirmYd == null ? null : c.totalFirmYd / (1 + k),
  ...(c.playingTotalYd > 0 ? {playingTotalYd:c.playingTotalYd / (1 + k)} : {})}));

// The answer for one spot. Returns {silent} when it has nothing honest to say.
export function caddie({hole: number, from, lie = 'fairway', carries = [], pin = null, wind = null, plays = false, club: wanted = null, plan = null, prefer = null, unit = 'yd', ref = PLAN_MODEL}) {
  const h = HOLES[number];
  if (!h || !from) return {silent: 'fix'};
  const distWord = yd => unit === 'm' ? Math.round(yd * YD) + ' m' : Math.round(yd) + ' yd';
  if (lie === 'green' || onGreen(number, from)) return {silent: 'green'};
  if (!carries.length) return {silent: 'carries'};
  const pinSet = !!pin, goal = pin || h.green, toGoal = distanceYards(number, from, goal), toGreenYd = distanceYards(number, from, h.green);
  const teeShot = lie === 'tee' && h.par >= 4, k = playsFactor(number, from, wind, plays, teeShot), pl = plays ? playsLike(number, from, wind, goal) : null;
  const warn = [];
  const missingWeather = plays ? [['wind','windYd'], ['temperature','tempYd'], ['elevation','heightYd']].filter(([, key]) => !Number.isFinite(pl?.[key])).map(([name]) => name) : [];
  const weatherBasis = missingWeather.length ? 'Unavailable: ' + missingWeather.join(', ') + '. Not included in the estimate.' : '';
  if (weatherBasis) warn.push(weatherBasis);
  const brass = plays && !!pl?.known;
  // 42.0.9 (item 5): the wind across the line of the shot the Caddie names (from here to its aim; off a dogleg tee that is
  // not the line to the green). Every answer carries it as `crosswind` {mph, side, allow} (wind.js crosswind), so the hole
  // screen can say "Allow for crosswind" beside the club; Why? keeps a note. No drift yardage: that needs measured shots.
  const crossAt = warn.length;
  const across = aim => {
    const c = crosswind(number, from, aim, wind);
    if (c?.allow) warn.splice(crossAt, 0, 'Crosswind ' + c.mph + ' mph from the ' + c.side + ': the plan does not allow for drift.');
    return c;
  };
  // 42.0.9 (items 1 and 4): what every answer rests on: the app's Handicap 18 model (whatever the Stats benchmark) and the
  // hole's ground heights (wind.js groundState: only 'grid', 'survey' or 'flat' are complete).
  const basis = {model: ref, weatherBasis, ground: groundState(number)};
  const shown = y => Math.round(y * (1 + k));
  const ctx = {number, h, from, goal, ref, pinSet, lines: boundaries(number), fromLie: lie === 'tee' ? 'tee' : 'fairway', toGreenYd};

  // Off the tee of a par 4 or 5: the tee plan, which already works this way.
  if (lie === 'tee' && h.par >= 4 && plan) {
    const m = plan.main, words = FAIRWAY[m.aim] || FAIRWAY.middle, worst = Object.entries({water: m.tenths.water, trees: m.tenths.trees, gorse:m.tenths.gorse || 0, sand: m.tenths.sand, wide: m.tenths.wide}).sort((a, b) => b[1] - a[1])[0];
    const reasons = [];
    const b = plan.boundary;
    if (b && b.outShare >= .005) reasons.push(cap(b.side) + ' is out of bounds: ' + (b.outShare < .05 ? 'under 1 in 10' : Math.round(b.outShare * 10) + ' in 10') + ' go out.');
    else if (worst && worst[1] > 0) reasons.push(worst[1] + ' in 10 find the ' + (worst[0] === 'wide' ? 'deep rough' : worst[0]) + '; the rest stay in play.');
    reasons.push(m.tenths.fairway + ' in 10 on the fairway; leaves ' + distWord(m.leaves) + ' to the centre.');
    if (m.blockedApproach >= .10) reasons.unshift('Some landings here leave trees in the way of the approach.');
    // 42.0.10 (item 2): a close call is said once, in Why?'s basis lines (caddie-card.js closeCallText from `close` below).
    if (plan.close && !Number.isFinite(plan.close.gap)) reasons.push(plan.close.label + ' scores the same and leaves ' + distWord(plan.close.leaves) + '.');
    const club = carries.find(c => c.name === m.name) || carries[0], g = spread(club, m.plan);
    const cw = across(m.centre);
    if (g.guessed) warn.unshift('Spread is a guess for the ' + m.label + ': add shots in the Bag.');
    if (warn.length && reasons.length < 3) reasons.push(warn[0]);
    const c = plan.close, close = c && Number.isFinite(c.gap) ? {name: c.name, label: c.label, basis: c.basis, gap: c.gap, ahead: c.ahead, kept: c.kept, supported: c.supported, margin: c.margin ?? TIE,
      ...(c.coursePick ? {coursePick:c.coursePick} : {}),
      aimText: (FAIRWAY[c.aim] || FAIRWAY.middle)[1], leaves: c.leaves} : null;
    const sc = plan.supportedClose, supportedClose = sc ? {name: sc.name, label: sc.label, basis: sc.basis, gap: sc.gap, ahead: sc.ahead, kept: sc.kept, supported: true, margin: sc.margin ?? TIE,
      aimText: (FAIRWAY[sc.aim] || FAIRWAY.middle)[1], leaves: sc.leaves} : null;
    return {kind: 'tee', club: {name: m.name, label: m.label, basis: m.basis, ...(m.provisional ? {provisional: true} : {})}, close, supportedClose, aim: m.centre, centre: m.centre, aimText: words[0], stopsYd: shown(m.plan), realYd: m.plan, leaves: m.leaves, score: m.score, k, leaveSd: m.alongM / R80 / YD,
      alongM: m.alongM, acrossM: m.acrossM, from, line: 'Leaves ' + distWord(m.leaves), reasons: reasons.slice(0, 3), plays: brass, crosswind: cw, ...basis,
      others: plan.others.filter(o => !o.chosen).sort((a, b) => a.score - b.score).slice(0, 2).map(o => ({name: o.name, label: o.label, basis: o.basis, aimText: (FAIRWAY[o.aim] || FAIRWAY.middle)[1], more: o.score - m.score, wet: (o.tenths.water || 0) / 10, centre: o.centre, leaves: o.leaves, chain: true, leaveSd: o.alongM / R80 / YD}))};
  }

  const full = lie === 'tee' ? carries : carries.filter(c => !isDriver(c));
  const pool = [...(full.length ? full : carries)].sort((a,b) => plannedTotalYd(b) - plannedTotalYd(a));
  // Inside 50 yards, or a part swing below his shortest full carry: an aim, no pattern.
  // The pin, unless sand or water sits close on that side.
  const short = pool.at(-1), shortReach = short.playingTotalYd ?? short.carryYd;
  const noShortClub = (short.group === 'Woods' || short.group === 'Hybrids' || (short.group !== 'Wedges' && shortReach > 115))
    && toGoal < Math.min(75, shortReach * 0.75);
  if (toGoal < 50 || noShortClub || toGoal * (1 + k) < shortReach - 8) {
    let aim = goal;
    if (pinSet) {
      const b = bearingOf(h, goal, h.green), near = [-5, 5].some(a => ['sand', 'water'].includes(lieAt(number, offset(h, goal, b + Math.PI / 2, a * YD)))) || ['sand', 'water'].includes(lieAt(number, offset(h, goal, b, -5 * YD)));
      if (near) aim = offset(h, goal, b, Math.min(5 * YD, metres(h, goal, h.green)));
    }
    const crowns = reviewedCrowns(h), rise = flightRise(short);
    let treeNote = '';
    if (firstCanopyContact(h, crowns, from, aim, rise)) {
      const bearing = bearingOf(h, from, aim), carry = metres(h, from, aim);
      const alternate = [-3, 3, -6, 6, -9, 9].map(side => offset(h, from, bearing, carry, side))
        .find(point => onGreen(number, point) && !firstCanopyContact(h, crowns, from, point, rise));
      if (alternate) {
        aim = alternate;
        treeNote = 'This side of the green gives the shot a clearer line past the trees.';
      } else {
        treeNote = 'Branches may obstruct the direct shot. Check the opening from your ball.';
      }
    }
    const words = greenWords(ctx, aim), part = toGoal * (1 + k) < shortReach - 8;
    const shortPick = noShortClub
      ? {name: toGoal < 25 ? 'Chip' : 'Pitch', label: toGoal < 25 ? 'a chip' : 'a pitch', synthetic: true}
      : {name: short.name, label: nameOf(short), basis: distanceBasis(short)};
    const cw = across(aim);
    return {kind: 'short', club: shortPick, aim, centre: aim, aimText: words.long, stopsYd: shown(distanceYards(number, from, aim)), realYd: distanceYards(number, from, aim),
      part, from, alongM: 0, acrossM: 0, plays: brass, others: [], k, crosswind: cw, ...basis,
      reasons: [treeNote || (aim === goal ? (pinSet ? 'Nothing close to the pin on this side.' : 'Pin not set: planned to the centre.') : 'Sand or water sits close to the pin: the fat side.'), (noShortClub ? 'No wedge carry in your bag yet — play ' + shortPick.label + '.' : part ? 'A part swing with the ' + nameOf(short) + ': no part-swing numbers yet.' : 'No short-game numbers yet.'), ...warn].slice(0, 3)};
  }

  const all = plans(ctx, pool, k, wanted);
  if (!all.length) return {silent: 'reach'};
  const forced = wanted ? all.filter(p => p.club.name === wanted) : [];
  const apartM = prefer ? (a, b) => metres(h, a, b) : null;
  const {pick:natural, rival} = selectPlan(all, prefer, apartM);
  const best = forced.length ? selectPlan(forced, prefer, apartM).pick : natural;
  const hasGreenPlan = all.some(p => p.mode === 'green');
  function describe(plan) {
    if (plan.mode === 'strip') {
      const [long, short] = FAIRWAY[plan.aim] || FAIRWAY.middle;
      return {kind:hasGreenPlan ? 'layup' : 'strip', long:hasGreenPlan ? 'Lay up, ' + short : long, short};
    }
    if (plan.short) {
      return {kind:plan.shares.green < .3 ? 'layup' : 'green', long:'Short of the front edge', short:'short of the green'};
    }
    if (plan.long) return {kind:'green', long:'Beyond the back edge', short:'beyond the green'};
    return {kind:'green', ...greenWords(ctx, plan.centre)};
  }
  const finish = describe(best);
  const realYd = best.centreM / YD, leaves = Math.round(distanceYards(number, best.centre, h.green));

  // Why: the trouble it keeps clear of, then what it leaves, then a warning.
  const reasons = [];
  const naive = all.filter(p => p.club === best.club).sort((a, b) => Math.abs(a.bearing - bearingOf(h, from, goal)) - Math.abs(b.bearing - bearingOf(h, from, goal)))[0] || best;
  const trouble = ['out', 'water', 'sand', 'trees', 'gorse'].map(t => [t, Math.max(naive.shares[t], best.shares[t])]).filter(([, s]) => s >= .03).sort((a, b) => (b[0] === 'out' || b[0] === 'water' ? 1 : 0) - (a[0] === 'out' || a[0] === 'water' ? 1 : 0) || b[1] - a[1])[0];
  if (trouble) {
    const [t] = trouble, d = naive.dir[t] || best.dir[t] || {a: 0, c: 0, n: 1}, side = cap(sideWords(d.a / d.n, d.c / d.n)), n10 = tens(best.shares[t]);
    if (t === 'gorse') {
      reasons.push(side + ' brings the gorse into play. ' + n10 + ' in 10 finish there.');
    } else {
      reasons.push(t === 'water' ? side + ' is water: ' + n10 + ' in 10 get wet.' : t === 'out' ? side + ' is out of bounds: ' + n10 + ' in 10 go out.' : t === 'sand' ? side + ' is sand: ' + n10 + ' in 10 find it.' : side + ' is trees: ' + n10 + ' in 10 find them.');
    }
  }
  if (best.mode === 'green') {
    const on = Math.round(best.shares.green * 10);
    reasons.push(on >= 10 ? 'Nearly all finish on the green.' : on + ' in 10 finish on the green.');
  } else {
    const next = pool.filter(c => plannedTotalYd(c) >= leaves - 5).at(-1);
    reasons.push('Leaves ' + distWord(leaves) + ' to the centre' + (next && Math.abs(plannedTotalYd(next) - leaves) <= 12 ? ', a full ' + nameOf(next) + '.' : '.'));
  }
  const g = spread(best.club, realYd), cw = across(best.centre);
  if (g.guessed) warn.unshift('Spread is a guess for the ' + nameOf(best.club) + ': add shots in the Bag.');
  if (!pinSet && best.mode === 'green') warn.push('Pin not set: planned to the centre.');
  for (const w of warn) if (reasons.length < 3) reasons.push(w);

  const perClub = new Map();
  for (const p of all) {
    if (p.club.name === best.club.name) continue;
    if (!perClub.has(p.club.name)) perClub.set(p.club.name, []);
    perClub.get(p.club.name).push(p);
  }
  const others = [...perClub.values()].map(options => choose(options)).sort((a, b) => a.score - b.score).slice(0, 2).map(p => {
    const result = describe(p);
    return {name:p.club.name, label:nameOf(p.club), basis:distanceBasis(p.club), aimText:result.short, more:p.score - best.score, wet:p.penalty, centre:p.centre,
      leaves:Math.round(distanceYards(number, p.centre, h.green)), chain:result.kind === 'strip' || result.kind === 'layup', leaveSd:p.sa / YD};
  });
  // 42.0.10 (items 2, 3, 5): words only; nothing below changes `best`. natural: the Caddie's own pick (the golfer's club
  // aside). A natural pick on few confirmed shots is provisional. close: the other club within TIE of the answer (for a
  // provisional pick, a better-supported one first), with its gap in expected strokes and why the answer was kept.
  const pickBasis = distanceBasis(best.club), provisional = !!pickBasis?.few && natural.club.name === best.club.name;
  const rivals = [...perClub.values()].map(options => choose(options)).sort((a, b) => a.score - b.score);
  const within = rivals.filter(p => Math.abs(p.score - best.score) <= TIE + 1e-12);
  const byCourse = !forced.length && rival && within.find(p => p.club.name === rival.club.name);
  const callOf = (alt, supported) => alt ? {name: alt.club.name, label: nameOf(alt.club), basis: distanceBasis(alt.club), gap: Math.abs(alt.score - best.score), ahead: alt.score < best.score,
    ...(alt === byCourse ? {coursePick:courseReason(best.club)} : {}),
    kept: alt.score < best.score ? (forced.length ? 'yours' : alt === byCourse ? 'course' : best.penalty < alt.penalty ? 'penalty' : 'shown') : null, supported, margin: TIE,
    aimText: describe(alt).short, leaves: Math.round(distanceYards(number, alt.centre, h.green))} : null;
  const nearest = within.slice().sort((a, b) => Math.abs(a.score - best.score) - Math.abs(b.score - best.score))[0];
  const close = callOf(byCourse || nearest, false);
  const supportedClose = provisional && nearest && distanceBasis(nearest.club)?.few ? callOf(within.find(p => !distanceBasis(p.club)?.few), true) : null;
  // Item 5: a par-3 tee plan whose expected finish is off the green says why, against the best-scoring other club whose
  // expected finish is on the green and that finds the green more often (offGreen.alt).
  const troubleOf = p => (p.shares.water || 0) + (p.shares.sand || 0) + (p.shares.out || 0) + (p.shares.trees || 0) + (p.shares.gorse || 0);
  let offGreen = null;
  if (h.par === 3 && lie === 'tee' && best.mode === 'green' && !onGreen(number, best.centre)) {
    const onAlt = rivals.find(p => p.mode === 'green' && onGreen(number, p.centre) && (p.shares.green || 0) > (best.shares.green || 0));
    offGreen = {greenPct: Math.round((best.shares.green || 0) * 100), troublePct: Math.round(troubleOf(best) * 100), side: best.short ? 'short' : best.long ? 'long' : sideOfGreen(ctx, best.centre),
      alt: onAlt ? {name: onAlt.club.name, label: nameOf(onAlt.club), greenPct: Math.round((onAlt.shares.green || 0) * 100), troublePct: Math.round(troubleOf(onAlt) * 100), more: onAlt.score - best.score} : null};
    offGreen.text = offGreenText(offGreen);
    // It replaces the "N in 10 finish on the green" line (the same figure, said once), and leads Why?.
    const i = reasons.findIndex(r => / in 10 finish on the green\.$|^Nearly all finish on the green/.test(r));
    if (i >= 0) reasons.splice(i, 1);
    reasons.unshift(offGreen.text);
  }
  const greenPct = Math.round((best.shares.green || 0) * 100);
  const waterPct = Math.round((best.shares.water || 0) * 100);
  const sandPct = Math.round((best.shares.sand || 0) * 100);
  const hazardPct = Math.round(((best.shares.water || 0) + (best.shares.sand || 0) + (best.shares.out || 0) + (best.shares.trees || 0) + (best.shares.gorse || 0)) * 100);
  const between = betweenClubs({number, h, from, goal, toGoal, k, pool, all, recommended: natural, describe, distWord});
  return {kind:finish.kind, club:{name:best.club.name, label:nameOf(best.club), basis:provisional ? {...pickBasis, provisional: true} : pickBasis, ...(provisional ? {provisional: true} : {})},
    close, supportedClose, ...(offGreen ? {offGreen} : {}), aim:best.centre, centre:best.centre, aimText:finish.long,
    stopsYd:shown(realYd), realYd:Math.round(realYd), leaves, onGreen:best.mode === 'green' ? Math.round(best.shares.green * 10) : null,
    greenPct, waterPct, sandPct, hazardPct, shares:{...best.shares}, shortOfGreen:!!best.short || best.mode === 'strip',
    penalty: best.penalty, score: best.score, k, leaveSd: best.sa / YD,
    alongM: best.sa * R80, acrossM: best.sc * R80, from, plays: brass, reasons: reasons.slice(0, 3), others, crosswind: cw, ...basis, ...(between ? {between} : {}),
    // 44.1 (item 1): every club's own best plan from here (the answer's first), as scored above: the new hole screen's tiles.
    clubPlans: [best, ...rivals].map(p => ({name: p.club.name, label: nameOf(p.club), basis: p === best ? (provisional ? {...pickBasis, provisional: true} : pickBasis) : distanceBasis(p.club),
      mode: p.mode, aim: p.aim || null, aimText: describe(p).long, centre: p.centre, bearing: p.bearing, centreM: p.centreM, score: p.score, shares: {...p.shares}, sa: p.sa, sc: p.sc, penalty: p.penalty}))};
}

// ---- 42.0.7 (item 10): "You're between clubs" ----
// When the shot plays in a gap of his bag (the app's own model: each club's planned total, as Caddie plans it), say so in
// plain words, and give Why? both clubs with the model's estimate of how many in 10 finish on the green. Only where Caddie's
// own answer is one of the two clubs either side of the gap (not a lay-up with a third club). Caddie's answer is worked out
// without the golfer's own club choice, so a manual choice never changes what is said here, and this never changes it.
// Returns null, or {head, line, recommended, playsYd, shortYd, longYd, gapText, options:[{name, label, words, onGreen,
// onGreenText, aimText, note, stockYd, stockText, recommended}]} (options: Caddie's club first). Casual "Caddie as well"
// only: Caddie never runs in a round that counts (Rule 4.3a), so neither does this.
const TROUBLE_WORDS = {water: 'the water', out: 'the boundary', sand: 'the sand', trees: 'the trees', gorse: 'the gorse'};
function betweenClubs({number, h, from, goal, toGoal, k, pool, all, recommended, describe, distWord}) {
  const playsYd = toGoal * (1 + k);
  const longer = pool.filter(c => plannedTotalYd(c) >= playsYd).at(-1), shorter = pool.find(c => plannedTotalYd(c) < playsYd);
  if (!longer || !shorter || !recommended?.club) return null;
  const longYd = plannedTotalYd(longer), shortYd = plannedTotalYd(shorter);
  if (longYd - playsYd <= BETWEEN_YD || playsYd - shortYd <= BETWEEN_YD) return null;
  if (![longer.name, shorter.name].includes(recommended.club.name)) return null;
  const planOf = c => { const list = all.filter(p => p.club.name === c.name); return list.length ? choose(list) : null; };
  const plans = {long: planOf(longer), short: planOf(shorter)};
  if (!plans.long || !plans.short) return null;
  // As the reasons do: trouble is told from the plan aimed straight at the target, so both say "long left" alike.
  const b0 = bearingOf(h, from, goal);
  const naiveOf = c => all.filter(p => p.club.name === c.name).sort((a, b) => Math.abs(a.bearing - b0) - Math.abs(b.bearing - b0))[0];
  const naive = {long: naiveOf(longer), short: naiveOf(shorter)};
  // In a sentence: "5-wood", "7-iron", "pitching wedge".
  const inLine = c => { const w = clubWords(nameOf(c)); return /^[A-Z][a-z]/.test(w) ? w[0].toLowerCase() + w.slice(1) : w; };
  const trouble = (side, kinds) => {
    const p = plans[side], q = naive[side] || p;
    const t = kinds.map(kind => [kind, Math.max(q.shares[kind] || 0, p.shares[kind] || 0)]).filter(([, s]) => s >= .03).sort((a, b) => b[1] - a[1])[0];
    if (!t) return null;
    const d = q.dir[t[0]] || p.dir[t[0]] || {a: 0, c: 0, n: 1};
    return 'watch ' + TROUBLE_WORDS[t[0]] + ' ' + sideWords(d.a / d.n, d.c / d.n);
  };
  const leaveWords = p => { const left = Math.round(distanceYards(number, p.centre, h.green)); return left <= 30 ? 'a chip' : left <= 60 ? 'a pitch' : distWord(left); };
  // What matters most about each: trouble that costs a shot first; then the short club's leave, the long club's overshoot.
  function about(side) {
    const p = plans[side], words = describe(p), offShort = p.mode === 'strip' || p.short, penalty = trouble(side, ['water', 'out']);
    if (penalty) return {note: penalty, say: c => 'With ' + inLine(c) + ', ' + penalty + '.'};
    if (side === 'short' && offShort) return {note: 'leaves ' + leaveWords(p), say: c => 'The ' + inLine(c) + ' leaves ' + leaveWords(p) + '.'};
    const other = trouble(side, ['sand', 'trees', 'gorse']);
    if (other) return {note: other, say: c => 'With ' + inLine(c) + ', ' + other + '.'};
    if (p.long || (side === 'long' && !onGreen(number, p.centre))) return {note: 'can finish past the green', say: c => 'The ' + inLine(c) + ' can finish past the green.'};
    const where = words.short === 'middle' ? 'in the middle' : 'at the ' + words.short.replace(/ half$/, '');
    return {note: 'finishes ' + where, say: c => 'The ' + inLine(c) + ' finishes ' + where + '.'};
  }
  const option = side => {
    const c = side === 'long' ? longer : shorter, p = plans[side], on = p.shares.green || 0, a = about(side);
    return {name: c.name, label: nameOf(c), words: clubWords(nameOf(c)), onGreen: Math.round(on * 10), onGreenText: tens(on) + ' in 10',
      aimText: describe(p).short, note: a.note, sentence: a.say(c), stockYd: Math.round(plannedTotalYd(c)), stockText: distWord(plannedTotalYd(c)),
      recommended: c.name === recommended.club.name};
  };
  const options = [option('long'), option('short')].sort((a, b) => b.recommended - a.recommended);
  return {head: 'You’re between clubs', line: options.map(o => o.sentence).join(' '), recommended: recommended.club.name,
    playsYd: Math.round(playsYd), shortYd: Math.round(shortYd), longYd: Math.round(longYd),
    gapText: 'This shot plays ' + distWord(playsYd) + '. Your Bag has nothing between ' + distWord(shortYd) + ' and ' + distWord(longYd) + '.',
    options: options.map(({sentence, ...o}) => o)};
}

// ---- The hole plan (O15): this shot, then the next, worked out again at the ball. ----
// The next leg is planned from the centre of this one's pattern. This leg was still chosen on all 240 finishes.
export function nextLegs(args, first, most = 2) {
  const legs = [];
  let prev = first;
  while (legs.length < most && prev && !prev.silent && (prev.kind === 'tee' || prev.kind === 'strip' || prev.kind === 'layup')) {
    const leg = caddie({...args, from: prev.centre, lie: 'fairway', club: null, plan: null});
    if (!leg || leg.silent) break;
    legs.push(leg); prev = leg;
  }
  return legs;
}
// How sure the next club is: the share of this leg's finishes that leave it, and the clubs 8 in 10 leave.
const ncdf = z => { const t = 1 / (1 + .3275911 * Math.abs(z) / Math.SQRT2), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-z * z / 2); return z >= 0 ? (1 + y) / 2 : (1 - y) / 2; };
export function nextClub(first, next, carries) {
  if (!first || !next || next.silent) return null;
  const k = next.k || 0, reach = c => plannedTotalYd(c) / (1 + k);
  const full = carries.filter(c => !isDriver(c)).sort((a,b) => reach(b) - reach(a));
  const sd = Math.max(4, first.leaveSd || 8), mean = first.leaves;
  const i = full.findIndex(c => c.name === next.club.name);
  if (i < 0) return {share: 1, label: next.club.label || next.club.name, sure: true};
  // Caddie's habit at this spot: how far its club stops from what's left (short of a green with water long, say).
  // A finish a little nearer or further gets the club whose stop is nearest the same gap.
  const delta = reach(full[i]) - mean;
  const band = j => [j + 1 < full.length ? (reach(full[j]) + reach(full[j + 1])) / 2 : -9999, j === 0 ? 9999 : (reach(full[j]) + reach(full[j - 1])) / 2].map(e => e - delta);
  const [lo0, hi0] = band(i), share = ncdf((hi0 - mean) / sd) - ncdf((lo0 - mean) / sd);
  const lo = mean - Z80 * sd, hi = mean + Z80 * sd;
  const range = full.filter((c, j) => { const [a, b] = band(j); return b >= lo && a <= hi; });
  // In words a golfer uses: "then a wedge", "then an iron", or "then 8i or PW" when it's one of two.
  const kind = c => c.group === 'Wedges' || /^(PW|GW|SW|LW|AW)$|°$/.test(c.name) ? 'wedge' : c.group === 'Woods' ? 'wood' : 'iron';
  const kinds = [...new Set(range.map(kind))];
  const label = share >= .5 || range.length < 2 ? next.club.name : range.length === 2 ? range[0].name + ' or ' + range[1].name :
    kinds.length === 1 ? (kinds[0] === 'iron' ? 'an iron' : 'a ' + kinds[0]) : kinds.includes('wood') ? 'a wood or iron' : 'an iron or wedge';
  return {share, label, sure: share >= .5};
}
// What his own mark costs: the club his mark names, its pattern stopping on the mark, scored as Caddie scores a plan.
export function scoreAt({hole: number, from, lie = 'fairway', carries = [], pin = null, wind = null, plays = false, club, point, ref = PLAN_MODEL}) {
  const h = HOLES[number], c = carries.find(x => x.name === club);
  if (!h || !c || !from || !point) return null;
  const k = playsFactor(number, from, wind, plays, lie === 'tee' && h.par >= 4), goal = pin || h.green;
  const ctx = {number, h, from, goal, ref, pinSet: !!pin, lines: boundaries(number), fromLie: lie === 'tee' ? 'tee' : 'fairway', toGreenYd: distanceYards(number, from, h.green)};
  return simulate(ctx, c, bearingOf(h, from, point), metres(h, from, point), c.carryYd * YD / (1 + k)).score;
}
// ---- 45.12.54: the shot after the tee, when trees stand between the ball and the green ----
// Where the direct line first meets a tree, or null when it is clear.
export function treeOnLine({hole: number, from, to, club = null}) {
  const h = HOLES[number];
  return h && from && to ? firstCanopyContact(h, reviewedCrowns(h), from, to, flightRise(club || {}))?.point || null : null;
}
// The way out: a low running shot to open ground, any direction, scored with the same finish rule and the same set of misses as
// every other shot here. It is a first estimate: nobody has measured how a golfer chips out, so the spread is a fixed, cautious one.
const LOW_RISE = .08, CHIP_STEPS = [14, 18, 23, 28, 34, 40, 47, 55, 64, 74];
export function chipOut({hole: number, from, pin = null, ref = PLAN_MODEL}) {
  const h = HOLES[number];
  if (!h || !from) return null;
  const goal = pin || h.green, crowns = reviewedCrowns(h), b0 = bearingOf(h, from, goal), misses = missSet(number), all = misses.length / 2;
  const rule = finishRule(number, {goal, fromLie: 'recovery', fromYards: distanceYards(number, from, goal), crowns, ref});
  const low = to => firstCanopyContact(h, crowns, from, to, LOW_RISE);
  const run = (bearing, m, step, stops = null) => {
    const sa = Math.max(4, m * .16), sc = Math.max(3, m * .11);
    let total = 0, good = 0, n = 0;
    for (let i = 0; i < all; i += step, n++) {
      const stop = offset(h, from, bearing, Math.max(2, m + misses[2 * i] * sa), misses[2 * i + 1] * sc);
      const hit = low(stop) || hazardOnRoll(number, offset(h, from, bearing, m * .35, 0), stop), f = rule(stop, hit);
      total += f.strokes;
      if (stops) stops.push({pos: hit?.point || stop, lie: f.kind, recovery: !!f.recovery, toGo: f.strokes});
      if (!f.recovery && ['fairway', 'rough', 'green'].includes(f.kind)) good++;
    }
    return {score: 1 + total / n, safe: good / n};
  };
  const tries = [];
  for (let turn = -150; turn <= 150; turn += 10) for (const m of CHIP_STEPS) {
    const bearing = b0 + turn * Math.PI / 180, point = offset(h, from, bearing, m, 0), lie = lieAt(number, point);
    if (!['fairway', 'rough'].includes(lie) || low(point) || approachBlocked(h, crowns, point, goal, lie)) continue;
    tries.push({turn, m, bearing, point, lie, ...run(bearing, m, 10)});
  }
  if (!tries.length) return null;
  // Fairway first: open rough is the answer only when it is worth more than the strategy margin.
  tries.sort((a, b) => a.score + (a.lie === 'fairway' ? 0 : STRATEGY_MARGIN) - b.score - (b.lie === 'fairway' ? 0 : STRATEGY_MARGIN));
  const best = tries.slice(0, 5).map(t => ({...t, ...run(t.bearing, t.m, 2)}))
    .sort((a, b) => a.score + (a.lie === 'fairway' ? 0 : STRATEGY_MARGIN) - b.score - (b.lie === 'fairway' ? 0 : STRATEGY_MARGIN))[0];
  // 45.12.63: the same shot's finishes, so the screen can show ten of them.
  const stops = [];
  run(best.bearing, best.m, 1, stops);
  return {point: best.point, metres: best.m, yards: best.m / YD, leaves: distanceYards(number, best.point, goal), lie: best.lie, score: best.score, safe: best.safe, turn: best.turn,
    stops, sa: Math.max(4, best.m * .16), sc: Math.max(3, best.m * .11)};
}
// How often this golfer is likely to hit the green, from the distance he has really played from. The pattern alone counts only
// clean, full shots, so it promises too much. His own record from the same distance band counts, with an 18 handicap's rate
// worth eight shots until he has more. Trees on the line come off it, and it never beats what his pattern allows.
// The 18 handicap's rate is a smooth curve through published averages: about half the greens from 99 yards (Arccos: 92 yards
// for a 20 index, 110 for a 15) and about 17% from 150 (Shot Scope and Golf.com: 20 to 22% for a 15 handicap).
export function typicalGreens(yards, lie = 'fairway') {
  return (lie === 'rough' ? .8 : lie === 'sand' ? .6 : 1) / (1 + Math.exp((yards - 99) * .031));
}
export function greenChance({yards, lie = 'fairway', shares = null, record = null}) {
  const n = record?.shots || 0, typical = typicalGreens(yards, lie);
  const own = ((record?.greens || 0) + 8 * typical) / (n + 8);
  if (!shares) return own;
  return Math.max(0, Math.min(shares.green, own * (1 - (shares.trees || 0) - (shares.out || 0))));
}
// Safe and avoid near the green, for a shot meant to reach it: aims across the green, 3 yards apart, with this club.
export function greenZones({hole: number, from, carries = [], pin = null, wind = null, plays = false, club, ref = PLAN_MODEL}) {
  const h = HOLES[number], c = carries.find(x => x.name === club);
  if (!h || !c || !from) return null;
  const goal = pin || h.green, k = playsFactor(number, from, wind, plays, false), b0 = bearingOf(h, from, goal), goalM = metres(h, from, goal);
  const ctx = {number, h, from, goal, ref, pinSet: !!pin, lines: boundaries(number), fromLie: 'fairway', toGreenYd: distanceYards(number, from, h.green)};
  const centreM = plannedTotalYd(c) / (1 + k) * YD, carryM = c.carryYd / (1 + k) * YD;
  const rows = [];
  for (let off = -30; off <= 30; off += 3) {
    const bearing = bearingOf(h, from, offset(h, from, b0, goalM, off * YD)), sim = simulate(ctx, c, bearing, centreM, carryM);
    rows.push({off, bearing, on: onGreen(number, offset(h, from, bearing, centreM)), trouble: sim.shares.sand + sim.shares.water + sim.shares.gorse + (reviewedCrowns(h).length ? sim.shares.trees : 0), score: sim.score, sim});
  }
  const ok = rows.filter(r => r.on && r.trouble <= .2), best = ok.length ? Math.min(...ok.map(r => r.score)) : null;
  const depth = (rows[0].sim.sa || 5) * Z80;
  const shape = run => {
    const pts = [];
    for (const r of run) pts.push(offset(h, from, r.bearing, centreM - depth));
    for (const r of run.slice().reverse()) pts.push(offset(h, from, r.bearing, centreM + depth));
    return pts;
  };
  const runs = test => { const out = []; let cur = []; for (const r of rows) { if (test(r)) cur.push(r); else { if (cur.length) out.push(cur); cur = []; } } if (cur.length) out.push(cur); return out; };
  const safeRuns = best === null ? [] : runs(r => r.on && r.trouble <= .2 && r.score <= best + .1);
  const safe = safeRuns.sort((a, b) => b.length - a.length)[0] || null;
  const avoid = runs(r => r.trouble >= .2).map(run => {
    const hazards = reviewedCrowns(h).length ? ['sand', 'water', 'trees'] : ['sand', 'water'];
    if (h.rings.gorse?.length) hazards.push('gorse');
    const weight = kind => run.reduce((sum, r) => sum + r.sim.shares[kind], 0);
    const kind = hazards.reduce((best, candidate) => weight(candidate) > weight(best) ? candidate : best);
    const d = run.reduce((m, r) => { const x = r.sim.dir[kind]; if (x) { m.a += x.a; m.c += x.c; m.n += x.n; } return m; }, {a: 0, c: 0, n: 0});
    return {pts: shape(run), label: cap(sideWords(d.n ? d.a / d.n : 0, d.n ? d.c / d.n : 0)) + ': ' + kind};
  });
  return {safe: safe ? shape(safe) : null, avoid};
}

// ---- 44.1 (item 1): the new hole screen's Caddie (play/first/) ----
// 44.0's new screen carried an inlined copy of the 42.0.9 engine (play/first/core.js), so its club tiles, Smart aim and plan
// drifted from the hole screen's Caddie. It now asks the app (window.roscommonFirst.caddie, app.js) and gets these answers,
// worked out here from the very answer the hole screen's Caddie gives (ctx.plan is app.js planCaddieShot) and the same
// modules: the tee plan's rows and their own 240 finishes (teeplan.js teeShotAt), each club's room (decade-tee.js
// decadeFromPlan), the crosswind (wind.js crosswind). Nothing here chooses a club or an aim of its own.
// ctx: {hole, carries, pin, wind, plays, unit, at(p) -> the point the Caddie plans from (app.js snapHalfMetre),
//       plan(at, lie, carries, pin, wind, plays, pick) -> app.js planCaddieShot}
export function firstScreenEngine(ctx) {
  const {hole: number, carries = [], pin = null, wind = null, plays = false, unit = 'yd', ref = PLAN_MODEL} = ctx;
  const h = HOLES[number];
  const goal = pin || h?.green;
  const ctxFor = (from, lie) => ({number, h, from, goal, ref, pinSet: !!pin, lines: boundaries(number), fromLie: lie === 'tee' ? 'tee' : 'fairway', toGreenYd: distanceYards(number, from, h.green)});
  const tenthsOf = shares => tenths({fairway: (shares.fairway || 0) + (shares.green || 0), rough: shares.rough || 0, trees: shares.trees || 0, ...(shares.gorse ? {gorse: shares.gorse} : {}),
    sand: shares.sand || 0, water: shares.water || 0, wide: (shares.wide || 0) + (shares.out || 0)});
  const yardsTo = (a, b) => Math.round(distanceYards(number, a, b));
  // What the screen needs of a club beyond the plan: its evidence (course shots, range shots, aimed shots, spread source).
  const clubFacts = c => ({sampleCarry:c?.source === 'sample', n: c?.courseShotCount || 0, shots: c?.shots || 0, flag: c?.flag || null, src: c?.spreadSource || null, aimCount: c?.spreadAimShotCount || 0});
  const crossOf = (from, centre) => { const c = crosswind(number, from, centre, wind); return {crosswind: c, crossText: crosswindText(c)}; };
  // A row for one club, in the new screen's words: aim, plan, what it leaves, its 240 finishes and its room.
  const row = (from, r, club, sim, extra = {}) => ({
    name: r.name, label: r.label || r.name, basis: r.basis || null, basisText: distanceBasisText(r.basis), provisional: !!r.provisional || !!r.basis?.provisional,
    centre: r.centre, aimLabel: extra.aimLabel || r.aimLabel || r.aimText || 'Green', score: r.score, tenths: r.tenths || tenthsOf(sim.shares),
    plan: Number.isFinite(r.plan) ? r.plan : yardsTo(from, r.centre), leaves: Number.isFinite(r.leaves) ? r.leaves : yardsTo(r.centre, h.green),
    front: Number.isFinite(r.front) ? r.front : yardsTo(r.centre, h.front), back: Number.isFinite(r.back) ? r.back : yardsTo(r.centre, h.back),
    // A manually adjusted aim may have no next-club plan. The remaining distance alone cannot imply a chip.
    penalty: r.penalty ?? (sim.shares.water || 0) + (sim.shares.out || 0), then: r.then || (onGreen(number, r.centre) ? 'Putt' : ''), alongM: r.alongM, acrossM: r.acrossM, stops: sim.stops,
    ...clubFacts(club), ...crossOf(from, r.centre), ...extra});
  const roomOf = (from, plan, rows, name, rowCache) => {
    const pickRows = rows.slice(0, 3);
    if (!pickRows.some(r => r.name === name)) pickRows.push(rows.find(r => r.name === name));
    return decadeFromPlan({holeNumber: number, from, plan, selectedClub: name, unit, rows: pickRows.filter(Boolean), rowCache});
  };
  // lie: where the ball lies ('tee' on the tee); pick: the golfer's own {club, aim}, as the hole screen passes it.
  function answer(from, pick = {}, lie = 'tee') {
    if (!h || !from || !carries.length || typeof ctx.plan !== 'function') return null;
    const at = ctx.at ? ctx.at(from) : from;
    const advice = ctx.plan(at, lie, carries, pin, wind, plays, pick);
    if (!advice || advice.silent || !advice.club) return {silent: advice?.silent || 'none', at};
    const teeShot = !!advice.teePlan, k = playsFactor(number, at, wind, plays, teeShot && h.par >= 4);
    const played = asPlayed(carries, k);
    // The bag as the screen needs it to name a club for a distance: each club's planned total, before conditions.
    const bag = carries.map(c => ({name: c.name, label: nameOf(c), group: c.group || null, carryYd: c.carryYd, plannedYd: plannedTotalYd(c)}));
    let rows, plan;
    if (teeShot) {
      // Off a par 4 or 5: the tee plan's own rows (the main row as the Caddie shows it), each club as played.
      plan = advice.teePlan;
      rows = plan.others.map(o => {
        const r = o.chosen ? {...plan.main, chosen: true} : o, club = played.find(c => c.name === r.name);
        return row(at, r, club, teeShotAt(number, at, club, r.centre, ref) || {stops: [], shares: {}}, {chosen: !!o.chosen});
      });
    } else {
      // Elsewhere (a par 3's tee, a shot from the fairway): each club's best plan from caddie(), its finishes from the same simulate().
      const c0 = ctxFor(at, lie), list = advice.clubPlans || [];
      rows = list.map((p, i) => {
        const club = carries.find(c => c.name === p.name), stops = [];
        if (club && Number.isFinite(p.bearing)) simulate(c0, club, p.bearing, p.centreM, club.carryYd * YD / (1 + (advice.k || 0)), stops);
        return row(at, {...p, alongM: p.sa * R80, acrossM: p.sc * R80, aimLabel: p.aimText}, played.find(c => c.name === p.name) || club, {stops, shares: p.shares}, {chosen: i === 0});
      });
      if (!rows.length) rows = [row(at, {name: advice.club.name, label: advice.club.label, basis: advice.club.basis, centre: advice.centre, score: advice.score ?? null,
        alongM: advice.alongM, acrossM: advice.acrossM, aimLabel: advice.aimText}, carries.find(c => c.name === advice.club.name), {stops: [], shares: {}}, {chosen: true})];
      plan = {main: rows[0], others: rows};
    }
    // Each club compares with the same leading rows. Share their measurements
    // only within this answer so new conditions or a new origin always start fresh.
    const rowCache = new Map();
    for (const r of rows) r.room = roomOf(at, plan, rows, r.name, rowCache);
    return {at, rec: advice.club.name, kind: advice.kind, k, played, bag, rows,
      close: advice.close || null, supportedClose: advice.supportedClose || null, offGreen: advice.offGreen || null,
      closeText: closeCallText(advice.close), betterText: closeCallText(advice.supportedClose), offGreenText: advice.offGreen?.text || '',
      basisText: distanceBasisText(advice.club.basis), provisional: !!advice.club.provisional,
      crosswind: advice.crosswind || null, crossText: crosswindText(advice.crosswind), aimText: advice.aimText, reasons: advice.reasons || [],
      model: advice.model, ground: advice.ground, advice};
  }
  // A target he picks on the map, with a club (his, or the club for that distance): scored as the Caddie scores a plan
  // from here (off a par 4/5 tee: the tee plan's evaluate(); elsewhere: caddie()'s simulate(), as scoreAt), with its
  // finishes. clubName null: the club whose planned total, as played here, is nearest the target.
  function target(from, point, clubName = null, lie = 'tee') {
    if (!h || !from || !point || !carries.length) return null;
    const at = ctx.at ? ctx.at(from) : from, tee = lie === 'tee' && h.par >= 4;
    const k = playsFactor(number, at, wind, plays, tee), played = asPlayed(carries, k), yd = distanceYards(number, at, point);
    const club = played.find(c => c.name === clubName) || played.reduce((a, b) => Math.abs(plannedTotalYd(b) - yd) < Math.abs(plannedTotalYd(a) - yd) ? b : a);
    let sim;
    if (tee) sim = teeShotAt(number, at, club, point, ref);
    else {
      const raw = carries.find(c => c.name === club.name), stops = [];
      sim = {...simulate(ctxFor(at, lie), raw, bearingOf(h, at, point), metres(h, at, point), raw.carryYd * YD / (1 + k), stops), stops};
    }
    if (!sim) return null;
    const r = row(at, {name: club.name, label: nameOf(club), basis: distanceBasis(club), centre: point, score: sim.score, plan: Math.round(yd),
      alongM: sim.sa * Z80 * 1.4, acrossM: sim.sc * Z80 * 1.4}, club, sim, {aimLabel: 'Your aim'});
    r.room = decadeFromPlan({holeNumber: number, from: at, plan: {main: r, others: [r]}, selectedClub: r.name, unit, rows: [r]});
    return r;
  }
  // 45.12.63: where a set of balls would leave the golfer, by the finish rule every plan is scored with.
  function finishes(from, points, lie = 'fairway') {
    const rule = finishRule(number, {goal, fromLie: lie === 'tee' ? 'tee' : 'fairway', fromYards: distanceYards(number, from, goal), lines: boundaries(number), crowns: reviewedCrowns(h), ref});
    return points.map(p => { const f = rule(p); return {lie: f.kind, recovery: !!f.recovery, toGo: f.strokes}; });
  }
  return {answer, target, finishes};
}

// 44.1 (item 1): the app's own functions behind the new screen's lies, hole facts and past rounds (window.roscommonFirst.lib),
// so play/first/core.js keeps no copy of map.js, facts.js or round.js either.
export const firstScreenLib = Object.freeze({createRound, holeAudit, scoreAfterPuttEdit, holeFacts, expected, lieAt, onGreen, distanceYards, classify, boundaries});

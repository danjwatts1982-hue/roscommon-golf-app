// What a round adds up to: totals, holes that need a look, fairways, greens and strokes gained.
// Every screen that shows a round reads it from here, so the numbers agree everywhere.
import {clubPatterns} from './iron-pattern-data.js?v=ux-r451317r1';
import {HOLES, distanceYards, inGorse, lieAt, onGreen, yardsToGreenEdge} from './map.js?v=ux-r451317r1';
import {firstCanopyContact, beneathCrown} from './tree-clearance.js?v=ux-r451317r1';
import {estimatedTee, isClubShotEligible, cleanFirstPuttFt, holeAudit, puttStartForDistance, shotFinish} from './round.js?v=ux-r451317r1';
import {roundProgress, playOrder, holeDone, holeStatus} from './rounds-book.js?v=ux-r451317r1';
import {HOLE_NUMBERS, ordinal, teeReference} from './course.js?v=ux-r451317r1';

import {canScoreCard, roundCardHole, validPlayingHandicap, playedOn} from './round-card.js?v=ux-r451317r1';

// ---- Strokes gained yardsticks. Tour figures follow the published averages; the other two are modelled from them. ----
const T = {
  tee: [[100, 2.92], [140, 2.97], [180, 3.05], [220, 3.17], [260, 3.45], [300, 3.71], [340, 3.86], [380, 3.96], [420, 4.02], [460, 4.17], [500, 4.41], [540, 4.65], [600, 4.82]],
  fairway: [[5, 2.1], [10, 2.18], [20, 2.4], [40, 2.6], [60, 2.7], [80, 2.75], [100, 2.8], [120, 2.85], [140, 2.91], [160, 2.98], [180, 3.08], [200, 3.19], [220, 3.32], [240, 3.45], [260, 3.58], [300, 3.78], [340, 3.88], [380, 4.03], [420, 4.15], [460, 4.29], [500, 4.53], [540, 4.78], [600, 4.94]],
  rough: [[5, 2.2], [10, 2.34], [20, 2.59], [40, 2.78], [60, 2.91], [80, 2.96], [100, 3.02], [120, 3.08], [140, 3.15], [160, 3.23], [180, 3.31], [200, 3.42], [220, 3.53], [240, 3.64], [260, 3.74], [300, 3.9], [340, 4.02], [380, 4.21], [420, 4.34], [460, 4.48], [500, 4.72], [540, 4.97], [600, 5.13]],
  sand: [[5, 2.3], [10, 2.43], [20, 2.53], [40, 2.82], [60, 3.15], [80, 3.24], [100, 3.23], [120, 3.21], [140, 3.22], [160, 3.28], [180, 3.4], [200, 3.55], [220, 3.7], [240, 3.84], [260, 3.93], [300, 4.04], [340, 4.26], [380, 4.55], [420, 4.73], [460, 4.87], [500, 5.11], [600, 5.52]],
  recovery: [[20, 3.2], [60, 3.6], [100, 3.8], [140, 3.8], [180, 3.82], [220, 3.92], [260, 4.03], [300, 4.2], [340, 4.44], [380, 4.66], [420, 4.79], [460, 4.93], [500, 5.17], [600, 5.6]],
  green: [[1, 1], [2, 1.01], [3, 1.04], [4, 1.13], [5, 1.23], [6, 1.34], [7, 1.42], [8, 1.5], [9, 1.56], [10, 1.61], [15, 1.78], [20, 1.87], [30, 1.98], [40, 2.06], [50, 2.14], [60, 2.21], [90, 2.4]]
};
function look(table, v) {
  if (v <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    if (v <= table[i][0]) { const [a, x] = table[i - 1], [b, y] = table[i]; return x + (y - x) * (v - a) / (b - a); }
  }
  return table.at(-1)[1];
}
export const YARDSTICKS = {tour: {name: 'Tour pro', short: 'a Tour pro', share: 0, modelled: false}, scratch: {name: 'Scratch', short: 'a scratch golfer', share: .15, modelled: true}, h18: {name: 'Handicap 18', short: 'an 18 handicap', share: 1.17, modelled: true}};
// 45.12.55: the handicap yardsticks add up to the club's own ratings. At a share of 1 the 18 handicap went round the White tees
// in 88.3; by the rating (71.4, slope 127) an 18 index plays to 91.6. At 1.17 all three men's tees agree within .3 of a shot at
// 6, 12 and 18, and Scratch stays on the course rating.
// The planning model is an interpolation, not a measured personal strokes-gained yardstick.
// 45.12.98: his target is a handicap he picks, scratch to 36. The model is a straight line through scratch and 18, as a course's
// slope is, so 24 or 30 sits on the same line: 18 holes still add up to the club's rating for that handicap (tools: within half a shot).
export const TARGET_MAX = 36;
export const validTarget = v => Number.isInteger(v) && v >= 0 && v <= TARGET_MAX ? v : null;
export const targetRef = goal => goal === 0 ? 'scratch' : goal === 18 ? 'h18' : 'hcp-' + goal;
export function yardstick(ref) {
  const m = /^hcp-(\d+)$/.exec(ref);
  return m ? {name: 'Handicap ' + m[1], short: (/^(8|11|18)$/.test(m[1]) ? 'an ' : 'a ') + m[1] + ' handicap', modelled: true} : YARDSTICKS[ref] || YARDSTICKS.h18;
}
export function planningBenchmark(hcp) {
  if (hcp == null || !Number.isFinite(hcp)) return 'h18';
  const h = Math.round(Math.max(0, Math.min(18, hcp)));
  return h === 0 ? 'scratch' : h === 18 ? 'h18' : 'hcp-' + h;
}
const tableFor = lie => lie === 'tee' ? 'tee' : lie === 'sand' ? 'sand' : lie === 'recovery' ? 'recovery' : ['fairway', 'fringe'].includes(lie) ? 'fairway' : 'rough';
// Expected strokes to hole out. Off the green the distance is in yards; on it, in feet.
export function expected(lie, distance, ref = 'h18') {
  const match = /^hcp-([1-9]|[12]\d|3[0-6])$/.exec(ref);
  const share = match ? .15 + 1.02 * Number(match[1]) / 18 : (YARDSTICKS[ref] || YARDSTICKS.h18).share;
  if (lie === 'green') return look(T.green, Math.max(1, distance)) + share * Math.min(.45, .05 + .006 * distance);
  const key = tableFor(lie), extra = .3 + .0022 * distance + (key === 'rough' ? .05 : key === 'sand' ? .25 : key === 'recovery' ? .1 : 0);
  return look(T[key], Math.max(3, distance)) + share * extra;
}
const PACE_FEET = {'1-2': 4.5, '3-5': 12, '6-10': 24, '11+': 40};
// 42.0.8 (item 2): a shot that is not a par-4/5 tee shot counts as Around the green ('short') when it starts within this many
// yards of the green's EDGE (0 inside the green outline), else as Approach. The same for every yardstick. The approach
// distance bands below (BANDS) measure to the middle of the green and are a different view.
export const AROUND_GREEN_YARDS = 30;
const PARTS = ['driving', 'approach', 'short', 'putting'];
export const PART_NAMES = {driving: 'Driving', approach: 'Approach', short: 'Short game', putting: 'Putting'};
// Release 3: the same four parts in the golfer's words (story, Stats). PART_NAMES stays for old callers.
export const PART_WORDS = {driving: 'Tee shots', approach: 'Approach shots', short: 'Around the green', putting: 'Putting'};

// The shots and strokes gained on one hole. parts is null when the card and the shots do not agree.
// 42.0.8: this is THE value of every recorded shot; every view of a recorded shot (Gain zone dots and advice, story, replay,
// shot review, Stats) reads shots[i].sg from here. sg is null when the shot cannot be valued (no next shot and no putts):
// "not valued", never valued another way. shots[i].dropMissing (display only, set only when true): the next shot starts in
// water (recorded lie 'water') with no drop; its value is from where the next shot was played, as recorded. (Lead, 42.0.8: a
// penalty shot whose next shot has a recorded position and lie is not flagged: that is its relief spot.) out.firstPutt = {feet, source} (display only): the first putt this hole's putting value uses,
// source 'measured' (holes[n].firstPuttFt) > 'pin' (putt start to a placed pin) > 'paces' > 'middle' (putt start to the
// middle of the green); null when there is none.
// 45.12.55: ONE verdict on where a ball finished. A ball on open ground with trees between it and the green, under a crown or in
// gorse plays as a recovery, as the Caddie has always planned it. The shot that put it there now carries that cost, instead of the
// approach that had to escape. Trees more than 150 yards ahead are flown on a later shot, so they do not count. Flat ground is
// used on purpose: heights load later, and a saved round must read the same before and after.
const flatHoles = new Map(), spotMemo = new Map();
function flatHole(number) {
  if (!flatHoles.has(number)) {
    const h = HOLES[number], hole = {widthM: h.widthM, heightM: h.heightM};
    flatHoles.set(number, {hole, crowns: (h.trees || []).filter(t => t.radiusAlong > 0 && t.radiusRight > 0)
      .map(tree => ({tree, ground: 0, rx: tree.radiusRight / h.widthM, ry: tree.radiusAlong / h.heightM}))});
  }
  return flatHoles.get(number);
}
export function playingLie(number, p, lie) {
  if (!p || !['rough', 'fairway'].includes(lie)) return lie;
  const key = number + '|' + p.x + '|' + p.y;
  let stuck = spotMemo.get(key);
  if (stuck === undefined) {
    const {hole, crowns} = flatHole(number), hit = firstCanopyContact(hole, crowns, p, HOLES[number].green, .20);
    stuck = inGorse(number, p) || beneathCrown(crowns, p) || !!hit && distanceYards(number, p, hit.point) <= 150;
    if (spotMemo.size > 4000) spotMemo.clear();
    spotMemo.set(key, stuck);
  }
  return stuck ? 'recovery' : lie;
}
export function holeFacts(number, h, ref = 'h18', clubTotal = () => null, cardHole = null) {
  const hole = HOLES[number], par = cardHole ? cardHole.par : hole.par, audit = holeAudit(h);
  const shots = [], out = {number, par, gross: Number.isInteger(h?.gross) ? h.gross : null, putts: Number.isInteger(h?.putts) ? h.putts : null,
    pickedUp: h?.pickedUp === true, done: holeDone(h), mismatch: audit.mismatch, tracked: audit.tracked, shots, parts: null, sg: null, stretch: null, fairway: null, green: null, firstPutt: null, puttsFt: null};
  const list = Array.isArray(h?.shots) ? h.shots : [];
  if (out.gross !== null) {
    // Keep the hole benchmark on the player's saved card when the map used another tee.
    const fromTee = cardHole && list[0]?.lie === 'tee' && !estimatedTee(list[0]) ? list[0].pos : null;
    const teeYards = fromTee ? distanceYards(number, fromTee, hole.green) : cardHole?.yards ?? distanceYards(number, teeReference(number, 'white').point, hole.green);
    out.sg = expected('tee', teeYards, ref) - out.gross;
  }
  const puttStart = puttStartForDistance(number, h?.puttStart);
  let firstFeet = null, firstSource = null;
  if (out.putts !== null && out.putts > 0) {
    const cup = h.greenPin;
    const lastEnd = list.at(-1)?.end;
    const puttFrom = h.puttStart ? puttStart : cup && onGreen(number, lastEnd) ? lastEnd : null;
    const measured = cleanFirstPuttFt(h.firstPuttFt), paced = PACE_FEET[h.paces];
    const preset = cleanFirstPuttFt(h.puttDistancesFt?.[0]);
    if (measured !== null) { firstFeet = measured; firstSource = 'measured'; }
    else if (preset !== null) { firstFeet = preset; firstSource = 'preset'; }
    else if (cup && puttFrom) { firstFeet = distanceYards(number, puttFrom, cup) * 3; firstSource = 'pin'; }
    else if (paced != null) { firstFeet = paced; firstSource = 'paces'; }
    else if (puttStart) { firstFeet = Math.max(2, distanceYards(number, puttStart, hole.green) * 3); firstSource = 'middle'; }
  }
  if (firstFeet !== null) out.firstPutt = {feet: firstFeet, source: firstSource};
  // 45.12.59: how long each putt was, where he said so. The first one is left out while it is only a guess to the middle of the green.
  if (out.putts > 0) out.puttsFt = Array.from({length: Math.min(out.putts, 6)}, (_, i) => i ? h.puttDistancesFt?.[i] ?? null : firstSource === 'middle' ? null : firstFeet);
  let complete = list.length > 0 && out.putts !== null && !audit.mismatch && out.gross !== null;
  list.forEach((s, i) => {
    const next = list[i + 1], end = shotFinish(s, next, puttStart), last = !next;
    const tee = estimatedTee(s);
    const from = distanceYards(number, s.pos, hole.green), yards = end ? distanceYards(number, s.pos, end) : null;
    const lie = i === 0 && s.lie === 'tee' ? 'tee' : (s.lie === 'tee' ? 'fairway' : s.lie);
    const cat = lie === 'tee' && par >= 4 ? 'driving' : (yardsToGreenEdge(number, s.pos) ?? from) <= AROUND_GREEN_YARDS ? 'short' : 'approach';
    let after = null, endLie = null;
    if (next) { endLie = next.lie; after = endLie === 'green' ? expected('green', distanceYards(number, next.pos, hole.green) * 3, ref) : expected(playingLie(number, next.pos, next.lie === 'tee' ? 'fairway' : next.lie), distanceYards(number, next.pos, hole.green), ref); }
    else if (out.putts === 0) { endLie = 'hole'; after = 0; }
    else if (firstFeet !== null) { endLie = 'green'; after = expected('green', firstFeet, ref); }
    // An estimated start is still visible in the log. It cannot value the
    // stroke played there, or a preceding stroke valued from that spot.
    const sg = tee || estimatedTee(next) || after === null ? null : expected(i ? playingLie(number, s.pos, lie) : lie, lie === 'green' ? from * 3 : from, ref) - after - 1 - (Number(s.penalty) || 0);
    if (sg === null) complete = false;
    // A shot far longer than the club can go is probably a missed tap, not a great strike.
    const limit = s.clubSource === 'suggested' ? null : clubTotal(s.club);
    const dropped = !!next?.drop || !!s.penalty;
    const dropMissing = !!next && !next.drop && next.lie === 'water';
    if (!tee && yards !== null && !dropped && yards > (limit ? limit * 1.2 + 10 : 330) && !out.stretch) out.stretch = {club: s.clubSource === 'suggested' ? null : s.club, yards: Math.round(yards), index: i};
    shots.push({id: s.id, index: i, clubEligible: isClubShotEligible(h,i), club: s.club, clubSource: s.clubSource, lie, cat, from, yards, sg, endLie, penalty: Number(s.penalty) || 0, dropped, reviewDistance:!!s.reviewDistance, approx: !!s.approx,
      ...(tee ? {fix: {src:'placed', estimatedTee:tee}} : {}),
      short: !tee && (next || puttStart) ? from - (yards ?? 0) > 0 && endLie !== 'green' && endLie !== 'hole' : null,
      ...(dropMissing ? {dropMissing: true} : {})});
    if (i === 0 && par >= 4 && s.lie === 'tee') {
      if (end && !dropped) out.fairway = ['fairway', 'green'].includes(lieAt(number, end));
      else if ((s.waterRelief || (end && lieAt(number, end) === 'water') || Number(s.penalty) > 0) && (s.lie === 'tee' || end)) out.fairway = false;
    }
  });
  if (out.gross !== null && out.putts !== null && par !== null) out.green = out.gross - out.putts <= par - 2;
  if (complete) {
    const parts = {driving: 0, approach: 0, short: 0, putting: 0};
    for (const s of shots) parts[s.cat] += s.sg;
    if (out.putts > 0 && firstFeet !== null) parts.putting += expected('green', firstFeet, ref) - out.putts;
    out.parts = parts;
  }
  return out;
}

// Reviews are based on recorded play on each hole, plus any skipped holes once a round is finished.
export function checks(state, clubTotal = () => null, includeSkipped = false) {
  const list = [];
  const order = playOrder(state);
  const statuses = order.map(n => holeStatus(state.holes[n]));
  const firstPlayed = statuses.findIndex(st => st !== 'blank');
  const lastPlayed = statuses.length - 1 - [...statuses].reverse().findIndex(st => st !== 'blank');
  const hasPlayed = firstPlayed !== -1;
  order.forEach((n, idx) => {
    const h = state.holes[n], f = holeFacts(n, h, 'h18', clubTotal, state.cardHoles ? roundCardHole(state, n) : null);
    const status = statuses[idx];
    if (status === 'started') list.push({hole: n, kind: 'noscore', text: 'Play recorded · score missing', action: 'Add'});
    else if (includeSkipped && status === 'blank' && hasPlayed && idx > firstPlayed && idx < lastPlayed) list.push({hole: n, kind: 'noscore', text: 'Hole skipped · no score', action: 'Add'});
    else if (state.tracking !== false && f.mismatch) list.push({hole: n, kind: 'mismatch', text: 'Card ' + f.gross + '. Shots and putts add to ' + f.tracked + '.', action: 'Fix', gross: f.gross, tracked: f.tracked});
    else if (state.tracking !== false && f.stretch) list.push({hole: n, kind: 'stretch', club: f.stretch.club || ('Shot ' + (f.stretch.index + 1)), yards: f.stretch.yards, text: (f.stretch.club || 'Shot ' + (f.stretch.index + 1)) + ' reads ' + f.stretch.yards + ' yd', action: 'Fix'});
  });
  return list;
}

// Points and net use the whole-number playing handicap saved with each round.
// The app reads it through this getter, so the numbers work the same in the app and in tests.
let handicapSource = () => null;
export function setHandicapSource(fn) { handicapSource = typeof fn === 'function' ? fn : () => null; }
// The playing handicap for a round: the latest one set from a date on or before the day the round started.
// Handicaps are kept as a dated list, so setting a new one never changes an older round (2.29.4).
export function handicapList(h = handicapSource()) {
  const list = Array.isArray(h) ? h : h && Number.isInteger(h.value) ? [h] : [];
  return list.filter(x => x && Number.isInteger(x.value));
}
export function handicapFor(entry) {
  if (entry?.state && Object.hasOwn(entry.state, 'playingHandicap')) {
    return validPlayingHandicap(entry.state.playingHandicap) ? entry.state.playingHandicap : null;
  }
  const when = entry?.startedAt ? new Date(entry.startedAt).getTime() : Date.now();
  let best = null, bestFrom = -Infinity;
  for (const x of handicapList()) { const f = x.from ? new Date(x.from).getTime() - 1000 : -Infinity; if (f <= when && f >= bestFrom) { best = x.value; bestFrom = f; } }
  return best;
}
// Shots received on a hole: one on each hole with index up to the handicap, two once it passes 18.
export function strokesOn(hcp, index) {
  if (!Number.isInteger(hcp) || !Number.isInteger(index) || index < 1 || index > 18) return 0;
  const count = Math.abs(hcp), order = hcp < 0 ? 19 - index : index;
  const strokes = Math.floor(count / 18) + (order <= count % 18 ? 1 : 0);
  return hcp < 0 && strokes ? -strokes : strokes;
}
// Stableford: two points for a net par, one more for each shot better, none for net double or a pick-up.
export const pointsFor = (par, strokes, gross) => Math.max(0, par + strokes + 2 - gross);

function puttSummary(holes) {
  const recorded = holes.filter(h => h.putts !== null);
  return {puttHoles: recorded.length, putts: recorded.length ? recorded.reduce((total, h) => total + h.putts, 0) : null};
}

function nine(state, holes, facts) {
  let gross = 0, par = 0, scored = 0, pickedUp = 0, points = 0, pointHoles = 0;
  for (const n of holes) {
    const f = facts[n];
    if (f.gross !== null) { gross += f.gross; par += f.par; scored++; }
    if (f.pickedUp) pickedUp++;
    if (f.points !== null) { points += f.points; pointHoles++; }
  }
  return {gross, par, scored, pickedUp, ...puttSummary(holes.map(n => facts[n])), toPar: scored ? gross - par : null, holes, points: pointHoles ? points : null, pointHoles};
}
const FRONT = HOLE_NUMBERS.filter(n => n <= 9), BACK = HOLE_NUMBERS.filter(n => n > 9);
export function roundFacts(entry, ref = 'h18', clubTotal = () => null, hcp = handicapFor(entry)) {
  const state = entry.state, facts = {}, rated = canScoreCard(state);
  for (const n of HOLE_NUMBERS) {
    const row = roundCardHole(state, n);
    const f = facts[n] = holeFacts(n, state.holes[n], ref, clubTotal, state.cardHoles ? row : null);
    f.index = row.index; f.yards = row.yards; f.strokes = rated ? strokesOn(hcp, f.index) : 0;
    f.points = hcp === null || !rated ? null : f.pickedUp ? 0 : f.gross !== null ? pointsFor(f.par, f.strokes, f.gross) : null;
  }
  const pg = roundProgress(state), all = Object.values(facts);
  const fw = all.filter(f => f.fairway !== null), gr = all.filter(f => f.green !== null), withParts = all.filter(f => f.parts);
  const sg = withParts.length ? Object.fromEntries(PARTS.map(p => [p, withParts.reduce((t, f) => t + f.parts[p], 0)])) : null;
  if (sg) {
    sg.total = PARTS.reduce((t, p) => t + sg[p], 0);
    sg.holes = withParts.length;
    sg.strokes = withParts.reduce((t, f) => t + f.gross, 0);
  }
  const need = checks(state, clubTotal, !!entry.finishedAt), withPoints = all.filter(f => f.points !== null);
  return {hcp, rated, tee:state.tee || 'white', card:state.card || 'men', points: withPoints.length ? withPoints.reduce((t, f) => t + f.points, 0) : null, pointHoles: withPoints.length,
    net: rated && hcp !== null && pg.complete ? pg.gross - hcp : null, id: entry.id, entry, state, date: playedOn(entry), source: entry.source || 'practice', counting: state.mode === 'distances' && !state.competitionFromHole, startHole: playOrder(state)[0],
    holes: facts, order: playOrder(state), out: nine(state, FRONT, facts), in: nine(state, BACK, facts), total: pg.scored ? pg.gross : null, scored: pg.scored, pickedUp: pg.pickedUp, started: pg.started, blank: pg.blank,
    toPar: pg.toPar, complete: pg.complete, allAccounted: pg.allAccounted,
    ...puttSummary(all),
    fairways: {hit: fw.filter(f => f.fairway).length, of: fw.length}, greens: {hit: gr.filter(f => f.green).length, of: gr.length},
    sg, need, checked: all.filter(f => f.done).length - need.filter(c => c.kind !== 'noscore').length, tracking: state.tracking !== false};
}

const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const listOf = items => items.length > 1 ? items.slice(0, -1).join(', ') + ' and ' + items.at(-1) : items[0] || '';
// One plain sentence about the round, and its three stand-out moments.
export function story(rf) {
  const scored = Object.values(rf.holes).filter(f => f.gross !== null), bad = scored.filter(f => f.gross - f.par >= 2).sort((a, b) => (b.gross - b.par) - (a.gross - a.par));
  let sentence;
  if (!scored.length) sentence = 'No scores on this round yet.';
  else if (!bad.length) { const pars = scored.filter(f => f.gross === f.par).length; const under = scored.filter(f => f.gross < f.par).length; sentence = 'No doubles.' + (pars ? ' ' + pars + (pars === 1 ? ' par' : ' pars') : '') + (under ? (pars ? ' and ' : ' ') + under + ' under par.' : pars ? '.' : ''); }
  else if (bad.length === 1) sentence = 'Steady for ' + (scored.length - 1) + ' holes. The ' + bad[0].gross + ' on the ' + ordinal(bad[0].number) + ' cost ' + (words[bad[0].gross - bad[0].par] || bad[0].gross - bad[0].par) + ' shots.';
  else sentence = cap(words[bad.length] || String(bad.length)) + ' holes at double bogey or worse cost ' + bad.reduce((t, f) => t + f.gross - f.par, 0) + ' shots: the ' + listOf(bad.length <= 5 ? bad.map(f => ordinal(f.number)) : [...bad.slice(0, 4).map(f => ordinal(f.number)), (bad.length - 4) + ' more']) + '.';
  const shots = Object.values(rf.holes).flatMap(f => f.shots.filter(s => s.sg !== null).map(s => ({...s, hole: f.number})));
  const best = shots.length ? shots.reduce((m, s) => s.sg > m.sg ? s : m) : null, worst = shots.length ? shots.reduce((m, s) => s.sg < m.sg ? s : m) : null;
  const describe = s => (s.clubSource === 'suggested' ? 'Shot ' + (s.index + 1) + ' (club unconfirmed)' : s.club || 'Shot ' + (s.index + 1)) + (s.endLie === 'green' || s.endLie === 'hole' ? ' onto the ' + ordinal(s.hole) + ' green' : s.index === 0 ? ', ' + ordinal(s.hole) + ' tee shot' : ' on the ' + ordinal(s.hole)) + (s.penalty ? ', with a penalty' : '');
  const three = scored.filter(f => f.putts >= 3).sort((a, b) => b.putts - a.putts)[0], low = scored.length ? scored.reduce((m, f) => (f.sg ?? 0) < (m.sg ?? 0) ? f : m) : null;
  const turning = three ? {hole: three.number, text: cap(words[three.putts] || String(three.putts)) + ' putts on the ' + ordinal(three.number)} : low ? {hole: low.number, text: 'The ' + low.gross + ' on the ' + ordinal(low.number)} : null;
  return {sentence, best: best && best.sg > 0 ? {hole: best.hole, text: describe(best), sg: best.sg} : null, worst: worst && worst.sg < 0 ? {hole: worst.hole, text: describe(worst), sg: worst.sg} : null, turning};
}
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const shotWords = k => (Math.abs(k) === 1 ? 'a shot' : Math.abs(k) + ' shots') + (k < 0 ? ' given back' : '');
// Points in plain words: "22 points out, 20 back. The 12th and 16th scored none."
export function pointsStory(rf) {
  if (rf.points === null) return null;
  const all = Object.values(rf.holes).filter(f => f.points !== null), none = all.filter(f => f.points === 0).map(f => f.number);
  const head = rf.out.pointHoles && rf.in.pointHoles ? rf.out.points + ' points out, ' + rf.in.points + ' back.' : rf.points + ' points after ' + rf.pointHoles + (rf.pointHoles === 1 ? ' hole.' : ' holes.');
  let tail = '';
  if (none.length > 4) tail = ' ' + cap(words[none.length] || String(none.length)) + ' holes scored none.';
  else if (none.length) tail = ' The ' + listOf(none.map(ordinal)) + ' scored none.';
  else if (rf.pointHoles === HOLE_NUMBERS.length) tail = ' Every hole scored.';
  // The most points on a hole, and how they came.
  const top = Math.max(...all.map(f => f.points)), best = all.filter(f => f.points === top && top > 0);
  let most = null;
  if (best.length) {
    const names = new Set(best.map(f => f.pickedUp ? 'pick-up' : scoreName(f.gross, f.par).toLowerCase())), shots = new Set(best.map(f => f.strokes));
    const how = names.size === 1 ? [...names][0] + (best.length > 1 ? 's' : '') + (shots.size === 1 && best[0].strokes ? ' with ' + shotWords(best[0].strokes) : '') : '';
    most = {holes: best.map(f => f.number), points: top, text: cap(listOf(best.slice(0, 4).map(f => ordinal(f.number)))) + (best.length > 4 ? ' and ' + (best.length - 4) + ' more' : '') + ': ' + (how ? how + ', ' : '') + top + (best.length > 1 ? ' each' : top === 1 ? ' point' : ' points')};
  }
  return {sentence: head + tail, none, most};
}
const scoreName = (gross, par) => ({'-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', '0': 'Par', '1': 'Bogey', '2': 'Double bogey', '3': 'Triple bogey'})[gross - par] || (gross > par ? '+' + (gross - par) : String(gross - par));

export function trustLabel(rounds) { return rounds <= 0 ? 'No rounds' : rounds === 1 ? 'One round' : rounds < 5 ? rounds + ' rounds' : rounds < 10 ? 'Early read' : rounds < 20 ? 'Solid' : 'Trend-ready'; }
const mean = a => a.length ? a.reduce((t, v) => t + v, 0) / a.length : null;

// 45.12.53: putting is only named as the part to work on when at least half the holes have a real first-putt length. Without
// one, the length is a guess from the middle of the green, and approach and putting share the error.
export function puttEvidence(rounds) {
  const holes = rounds.flatMap(r => Object.values(r.holes).filter(h => h.parts));
  const known = holes.filter(h => h.putts === 0 || (h.firstPutt && h.firstPutt.source !== 'middle')).length;
  // A hole-out needs no length for scoring, and contributes no first putt to the display count.
  const firstPutts = holes.filter(h => h.putts > 0).length;
  return {holes: holes.length, known, firstPutts, estimated: holes.length - known, ranked: holes.length > 0 && known * 2 >= holes.length};
}
export const puttNote = e => e?.estimated
  ? e.estimated + ' of ' + e.firstPutts + ' first-putt lengths estimated from green centres.' +
    (e.ranked ? '' : ' Add lengths to separate approach and putting.')
  : '';
// Combine before rounding. Keep the four original components for totals and benchmark calculations.
export const shownParts = evidence => evidence.ranked ? PARTS : ['driving', 'short', 'both'];
export const shownValue = (values, part) => part === 'both' ? values.approach + values.putting : values[part];

// Everything the Stats pages show. Only finished rounds count; a round in play stays out.
export function statsFor(entries, {range = '5', ref = 'h18', clubTotal = () => null, fullShot, clubReferences, handicap = handicapFor} = {}) {
  const finished = entries.filter(e => e.finishedAt).sort((a, b) => new Date(a.finishedAt) - new Date(b.finishedAt));
  const course = finished.filter(e => e.source === 'course'), usingPractice = !course.length && finished.length > 0;
  const pool = (usingPractice ? finished : course).map(e => roundFacts(e, ref, clubTotal, handicap(e)));
  const take = range === 'all' ? pool.length : Number(range), shown = pool.slice(-take), before = pool.slice(0, -take).slice(-take);
  const full = shown.filter(r => r.complete), fullBefore = before.filter(r => r.complete);
  const avgScore = mean(full.map(r => r.total)), avgBefore = mean(fullBefore.map(r => r.total));
  // Strokes gained per 18 holes, from rounds with at least nine holes tracked from tee to cup.
  const sgContributors = shown.filter(r => r.sg && r.sg.holes >= 9);
  const sgRounds = sgContributors.map(r => ({id: r.id, date: r.date, puttFacts: puttEvidence([r]), ...Object.fromEntries([...PARTS, 'total'].map(p => [p, r.sg[p] * 18 / r.sg.holes]))}));
  const sg = sgRounds.length ? Object.fromEntries([...PARTS, 'total'].map(p => [p, mean(sgRounds.map(r => r[p]))])) : null;
  if (sg) {
    sg.holes = sgContributors.reduce((t, r) => t + r.sg.holes, 0);
    sg.strokes = sgContributors.reduce((t, r) => t + r.sg.strokes, 0);
  }
  const puttFacts = puttEvidence(sgContributors);
  const worstPart = sg && puttFacts.ranked ? PARTS.reduce((m, p) => sg[p] < sg[m] ? p : m) : null;
  const approach = shown.flatMap(r => Object.values(r.holes).flatMap(f => f.shots.filter(s => s.cat === 'approach' && s.short !== null && s.endLie !== 'green' && s.endLie !== 'hole')));
  const shortShare = approach.length >= 6 ? approach.filter(s => s.short).length / approach.length : null;
  // The score and strokes gained always use the original card. Only the
  // distance history needs the player's club decisions. Defer that work
  // until requested so a score, badge or live round never rebuilds My bag.
  let tracked;
  function clubHistory() {
    if (tracked) return tracked;
    let refs = clubReferences;
    if (!refs) {
      const names = new Set();
      for (const r of pool) for (const h of Object.values(r.holes)) for (const s of h.shots) {
        if (s.club && !/^putter$/i.test(s.club)) names.add(s.club);
      }
      refs = Array.from(names, name=>({name}));
    }
    const patterns = clubPatterns(pool,refs,fullShot);
    tracked = new Map(patterns.filter(c=>c.eligibleCount)
      .map(c=>[c.name,c.points.filter(p=>!p.excluded).map(p=>p.normal)]));
    return tracked;
  }
  const withTiles = shown.filter(r => r.scored);
  const pickupRounds = shown.filter(r => !r.complete && r.allAccounted && r.pickedUp > 0);
  const pointCards = shown.filter(r => r.allAccounted && r.points !== null);
  const avgPoints = mean(pointCards.map(r => r.points));
  const bestPoints = pointCards.length ? Math.max(...pointCards.map(r => r.points)) : null;
  const firstFullNumber = 1 + pool.filter(r => r.complete).length - full.length;
  const recordedPuttSummary = puttSummary(withTiles.flatMap(r => Object.values(r.holes)));
  return {pool, shown, full, pickupRounds: pickupRounds.length, avgPoints, bestPoints, pointRoundCount: pointCards.length, beforeCount: fullBefore.length, usingPractice, rounds: shown.length, allRounds: pool.length, avgScore, avgBefore, betterBy: avgScore !== null && avgBefore !== null ? avgBefore - avgScore : null,
    best: full.length ? Math.min(...full.map(r => r.total)) : null,
    trend: full.map((r, i) => ({id: r.id, total: r.total, date: r.date, number: firstFullNumber + i})), latest: pool.at(-1) || null,
    sg, sgRounds, sgContributors, sgCount: sgRounds.length, worstPart, puttFacts, shortShare,
    fairways: mean(withTiles.filter(r => r.fairways.of >= 7).map(r => r.fairways.hit * 14 / r.fairways.of)), greens: mean(withTiles.filter(r => r.greens.of >= 9).map(r => r.greens.hit * 18 / r.greens.of)),
    putts: mean(withTiles.filter(r => r.puttHoles >= 15).map(r => r.putts * 18 / r.puttHoles)),
    recordedPutts: recordedPuttSummary.putts, recordedPuttHoles: recordedPuttSummary.puttHoles, get tracked() { return clubHistory(); },
    // Until there is a full round to scale from, Stats says what the part rounds actually hold: "2 of 9 greens".
    raw: withTiles.some(r => r.complete) ? null : {fairways: {hit: withTiles.reduce((t, r) => t + r.fairways.hit, 0), of: withTiles.reduce((t, r) => t + r.fairways.of, 0)},
      greens: {hit: withTiles.reduce((t, r) => t + r.greens.hit, 0), of: withTiles.reduce((t, r) => t + r.greens.of, 0)}, ...recordedPuttSummary, holes: withTiles.reduce((t, r) => t + r.scored, 0)}};
}

// 42.0.8 (item 1): how many counted shots in these rounds (roundFacts results; holes with strokes gained) have no recorded
// drop. Stats "Shots gained and lost" passes statsFor(...).sgContributors and adds "N shots have no recorded drop" when above 0.
export function missingDropCount(rounds) {
  let n = 0;
  for (const r of rounds || []) for (const f of Object.values(r?.holes || {})) if (f?.parts) n += f.shots.filter(s => s.dropMissing).length;
  return n;
}

// Approach by distance: every shot from off the green that is not a tee shot on a par 4 or 5, in seven bands. Per shot, so bands with few shots are not hidden.
export const BANDS = [[176, Infinity, 'Over 175'], [151, 175, '175 to 151'], [126, 150, '150 to 126'], [101, 125, '125 to 101'], [76, 100, '100 to 76'], [51, 75, '75 to 51'], [0, 50, '50 and in']];
export function approachBands(rounds) {
  const out = BANDS.map(([lo, hi, name], i) => ({i, name, lo, hi, shots: 0, sg: 0, greens: 0, left: [], clubs: {}, roundIds: new Set()}));
  for (const r of rounds) for (const f of Object.values(r.holes)) {
    f.shots.forEach((s, k) => {
      if (s.cat === 'driving' || s.lie === 'green' || s.sg === null || !f.parts) return;
      if (!Number.isFinite(s.from) || s.from < 0) return;
      const yards = Math.round(s.from);
      const b = out.find(x => yards >= x.lo && yards <= x.hi);
      b.roundIds.add(r.id ?? r);
      b.shots++; b.sg += s.sg;
      if (s.endLie === 'green' || s.endLie === 'hole') b.greens++;
      else { const next = f.shots[k + 1]; if (next && next.from > 0) b.left.push(next.from); }
      if (s.club && s.clubSource !== 'suggested') b.clubs[s.club] = (b.clubs[s.club] || 0) + 1;
    });
  }
  return out.map(({roundIds, ...b}) => ({...b, roundCount: roundIds.size, perShot: b.shots ? b.sg / b.shots : null, greenShare: b.shots ? b.greens / b.shots : null, leftYd: b.left.length ? b.left.reduce((t, v) => t + v, 0) / b.left.length : null,
    clubList: Object.entries(b.clubs).sort((a, c) => c[1] - a[1]), short: b.hi <= 50}));
}

// Release 3 (D8): shots gained or lost against a golfer of handicap `hcp`. The model is linear between its two
// yardsticks, scratch and 18, so a handicap h sits h/18 of the way from one to the other. This is play-like's
// formula verbatim (play-like.js: sgScratch + (ownHcp / 18) * (sg18 - sgScratch)), in the same order of operations,
// so the same inputs give the same bits.
//   againstHandicap(sgScratch, sg18, hcp)   two numbers: one number (play-like's per-band sums use this form)
//   againstHandicap(rfScratch, rf18, hcp)   roundFacts(entry, 'scratch') and roundFacts(entry, 'h18') of one round:
//     {hcp, parts: {driving, approach, short, putting}, total, holes, strokes, expected} or null when the round has
//     no hole tracked from tee to cup. total is the sum of the four parts, so the parts always add up to "In all";
//     expected is what a golfer of that handicap would score on the same holes (strokes + total).
// The story passes the round's playing handicap through storyHandicap(): over 18 or none uses the 18 yardstick,
// because the model stops at 18. The two-number form never clamps (play-like never did).
export const storyHandicap = hcp => Number.isInteger(hcp) && hcp <= 18 ? hcp : 18;
export function againstHandicap(rfScratch, rf18, hcp) {
  if (typeof rfScratch === 'number' || typeof rf18 === 'number') return rfScratch + (hcp / 18) * (rf18 - rfScratch);
  const a = rfScratch?.sg, b = rf18?.sg;
  if (!a || !b || !Number.isFinite(hcp)) return null;
  const parts = Object.fromEntries(PARTS.map(p => [p, a[p] + (hcp / 18) * (b[p] - a[p])]));
  const total = PARTS.reduce((t, p) => t + parts[p], 0);
  return {hcp, parts, total, holes: a.holes, strokes: a.strokes, expected: a.strokes + total};
}

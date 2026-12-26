// The Gain Zone — TrackMan-style positive strokes-gained target window on the real hole,
// overlaid with the golfer's own last 20 tracked tee shots.
// 42.0.9: the area is called "Where shots gain strokes" on every screen (item 3), and its grid is valued by the tee planner's
// own finish rule (item 2). Always hidden in Competition mode.
import {esc, icon, one, ordinal, plural, yardsIn, dayText} from './ui.js?v=ux-r451317r1';
import {eliteRoute} from './elite.js?v=ux-r451317r1';
import {HOLES, distanceYards, fairwayLine, lieAt, onGreen} from './map.js?v=ux-r451317r1';
import {expected, holeFacts, roundFacts, handicapFor, planningBenchmark, yardstick, validTarget, targetRef} from './facts.js?v=ux-r451317r1';
import {estimatedTee, isClubHoleEligible, shotFinish, puttStartForDistance, roundCardHole} from './round.js?v=ux-r451317r1';
import {DAY} from './map-palette.js?v=ux-r451317r1';
import {HOLE_NUMBERS, onHoleMap, teeReference} from './course.js?v=ux-r451317r1';
import {TEE_COLORS, teeName, holeInfo, defaultTeeForCard} from './tee-cards.js?v=ux-r451317r1';
import {finishRule, boundaries} from './teeplan.js?v=ux-r451317r1';
import {survey} from './elite-sample.js?v=ux-r451317r1';
import {groundState, groundComplete, whenGroundComplete} from './wind.js?v=ux-r451317r1';

export const MIN_GAIN_ZONE_SHOTS = 10;
// 42.0.9 (item 3): the area's one name, on the Stats page and the hole screen.
export const GAIN_AREA_NAME = 'Where shots gain strokes';
// 42.0.10 (item 4, review p2 #02): the shading is named for what it is, the app's model: "Modelled gain area". The count beside
// it is each shot's recorded result ("19 of 20 gained or broke even"), not where its dot sits: the two answer different questions.
export const GAIN_SHADE_NAME = 'Modelled gain area';
// A tee shot that finished this close to the aim saved with it finished on its aim.
export const ON_AIM_YD = 10;

function validPt(p) {
  return onHoleMap(p);
}

// 42.0.9 (item 2): ONE hazard map. Each grid point (a possible finish, never a recorded shot) is valued by the tee planner's
// own finish rule (teeplan.js finishRule: out of bounds, water, trees, gorse, sand, wide, a blocked approach), so no point the
// planner calls out of bounds is ever highlighted and the two views agree point for point. A tee shot's strokes gained at a
// finish p is expected('tee', yards from the tee) - 1 - rule(p).strokes, as the planner scores it. 42.0.8 valued each point
// by the map's lie only (finishSg), so ground beyond the boundary could be highlighted (review p3: +0.38 where the planner
// says out). Recorded tee shots keep their value from facts.js holeFacts (holeTeeHistory below), as in 42.0.8.
// The grid of one hole, tee spot and scoring model is the same every time it is drawn while the ground and the boundary are
// the same, so it is worked out once (the rule costs about 11 ms a hole in Node).
const gridMemo = new Map();
function gainGrid(holeNum, h, teePt, teeYards, teeExp, ref) {
  const lines = boundaries(holeNum);
  const key = [holeNum, teePt.x, teePt.y, ref, groundState(holeNum), lines.map(b => b.movedM).join(',')].join('|');
  const hit = gridMemo.get(key);
  if (hit) return hit;
  const rule = finishRule(holeNum, {fromLie: 'tee', fromYards: teeYards, ref, lines});
  // Bounding box of playable area (fairway + green + tee)
  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  for (const k of ['fairway', 'green', 'sand']) {
    for (const ring of h.rings?.[k] || []) {
      for (const [x, y] of ring) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
  }
  minX = Math.max(0.02, minX - 0.05); maxX = Math.min(0.98, maxX + 0.05);
  minY = Math.max(0.02, minY - 0.04); maxY = Math.min(0.96, maxY + 0.04);

  const cols = 28, rows = 44;
  const dx = (maxX - minX) / cols, dy = (maxY - minY) / rows;
  const cells = [];
  let sumX = 0, sumY = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p = {x: minX + (c + 0.5) * dx, y: minY + (r + 0.5) * dy};
      // Par 3s: check around green; Par 4/5: exclude points right beside tee box (< 80 yd)
      if (h.par >= 4 && distanceYards(holeNum, teePt, p) < 85) continue;
      if (teeExp - 1 - rule(p).strokes >= 0) {
        cells.push({x: p.x, y: p.y, w: dx, h: dy});
        sumX += p.x; sumY += p.y;
      }
    }
  }
  const grid = {cells, zoneCentre: cells.length ? {x: sumX / cells.length, y: sumY / cells.length} : h.green};
  if (gridMemo.size > 72) gridMemo.delete(gridMemo.keys().next().value);
  gridMemo.set(key, grid);
  return grid;
}

// The last N tee shots on holeNum from finished course rounds, newest first: the first shot, played from the tee, with a
// start and a finish on the map. holeTeeHistory() and teeShotEvidence() read this same list, so they line up shot for shot.
function teeShotRows(entries, holeNum, limit) {
  const finished = (entries || [])
    .filter(e => e?.finishedAt && e.state?.tracking !== false && (!e.source || e.source === 'course'))
    .sort((a, b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt));
  const out = [];
  for (const e of finished) {
    if (out.length >= limit) break;
    const row = e.state?.holes?.[holeNum];
    const shots = Array.isArray(row?.shots) ? row.shots : [];
    const first = shots[0];
    if (!first || !isClubHoleEligible(row) || first.inserted || shots[1]?.inserted || first.lie !== 'tee' || !validPt(first.pos)) continue;
    const puttStart = puttStartForDistance(holeNum, row?.puttStart);
    const end = shotFinish(first, shots[1], puttStart);
    if (!validPt(end)) continue;
    out.push({e, first, next: shots[1], end});
  }
  return out;
}

// Gather last N tracked tee shots for holeNum from finished rounds.
// 42.0.8 (item 1): each tee shot's value is the one facts.js holeFacts gives it (the same number as the story, the replay,
// shot review and Stats): valued from where the next shot was actually played, with its recorded lie, and each penalty
// counted once. sg is null when holeFacts cannot value the shot ("not valued"): it stays on the map as a dot, and is left out
// of the gained/lost counts and of the advice. dropMissing (only when true) marks a tee shot with no recorded drop.
// lie is the lie the shot finished in: 'water' with a penalty (as before), else the recorded lie of the next shot when that
// shot was played where the ball lay (not a drop), else the map's lie at the finish.
export function holeTeeHistory(entries, holeNum, {ref = 'h18', limit = 20} = {}) {
  const h = HOLES[holeNum];
  if (!h) return [];
  const out = [];
  for (const {e, first, next, end} of teeShotRows(entries, holeNum, limit)) {
    const state = e.state, facts = holeFacts(holeNum, state.holes[holeNum], ref, undefined, state.cardHoles ? roundCardHole(state, holeNum) : null);
    const shot = facts.shots[0], sg = shot.sg;
    const penalty = Number(first.penalty) || 0;
    const played = next && !next.drop && next.lie && next.lie !== 'unknown' ? next.lie : null;
    const lie = penalty > 0 ? 'water' : played || lieAt(holeNum, end);
    out.push({
      pos: first.pos,
      end,
      club: first.club || null,
      sg,
      gained: sg !== null && sg >= -0.001 && penalty === 0,
      lie,
      penalty,
      ...(shot.dropMissing ? {dropMissing: true} : {}),
      ...(shot.fix ? {fix:shot.fix} : {}),
      yards: shot.yards,
      remYards: distanceYards(holeNum, end, h.green),
      tee: state?.tee || null,
      date: e.finishedAt
    });
  }
  return out;
}

// 42.0.1 (review, fix 7): which of those tee shots were measured and which were estimated, as the round itself says.
// A start is estimated when the shot was stored as approximate (a weak fix, off the map, added later) or its position was
// placed rather than taken from GPS (placed by hand, from the estimated tee, logged to a later spot). A finish is
// estimated when the tee shot's distance is marked for review, or when the finish is the next shot's start and that start
// is estimated in the same way. Older rounds stored no fix: nothing marks them, so they count as they always have.
// Display only: computeGainZone() and every number it returns are unchanged (a.stats-same).
const estimatedSpot = s => !!s && (s.approx === true || s.fix?.src === 'placed');
const samePt = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y;
const estimatedRow = ({first, next, end}) => estimatedSpot(first) || first.reviewDistance === true || (!!next && samePt(end, next.pos) && estimatedSpot(next));
export function teeShotEvidence(entries, holeNum, {limit = 20} = {}) {
  if (!HOLES[holeNum]) return {count: 0, measured: 0, estimated: 0, flags: []};
  const flags = teeShotRows(entries, holeNum, limit).map(estimatedRow);
  const estimated = flags.filter(Boolean).length;
  return {count: flags.length, measured: flags.length - estimated, estimated, flags};
}
// 42.0.2 (review 2, fix 3): the rounds behind the MEASURED tee shots among those same last N, newest first. The Safest
// target page passes them to computeGainZone() a second time, so its advice rests on measured shots only while every dot
// (estimated ones dashed) stays on the map. computeGainZone() itself is unchanged (a.stats-same).
export function measuredTeeShotRounds(entries, holeNum, {limit = 20} = {}) {
  if (!HOLES[holeNum]) return [];
  return teeShotRows(entries, holeNum, limit).filter(row => !estimatedRow(row)).map(row => row.e);
}

// 42.0.9 (item 3): the aim saved with each of those tee shots, shot for shot (the same list as holeTeeHistory), and how far
// from it the shot finished. A shot carries an aim when the golfer chose or accepted one (his own target, the accepted aim, or
// the Caddie's aim while it was showing). When nothing was chosen, Track files the pin or the middle of the green as the
// shot's aim (app.js, since 39.9.88): that is not an aim the golfer chose, so it counts as none, and so does a tee shot on a
// par 4 or 5 aimed at the green (the pin of the day there is not always kept with the round). A shot with no aim is compared
// with nothing. Display only: no Stats number reads this.
const samePoint = (a, b) => validPt(a) && validPt(b) && Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;
// 42.0.9 (the lead, after item 3): a shot tracked by 42.0.9 says where its aim came from (round.js aimSource): only 'chosen' (his
// own target) and 'accepted' (the Caddie's aim he played to) are aims; 'default' (pin or middle, nothing chosen) is none. The
// guess below stays only for shots saved without it.
// 42.0.10 (item 1, with A): when the club of a tracked shot is changed, an aim the golfer did not choose himself no longer counts
// (round.js stores the old aim untouched, with an aim source that is neither 'chosen' nor 'accepted'), unless he taps "Keep aim".
// So only those two are aims, by name: any other source, today's or a later one, is no aim and is compared with nothing.
const AIMED = new Set(['chosen', 'accepted']);
function chosenAim(holeNum, row, shot) {
  const h = HOLES[holeNum], aim = shot?.aim;
  if (!validPt(aim)) return null;
  if (shot.aimSource) return AIMED.has(shot.aimSource) ? aim : null;
  if (samePoint(aim, h.green) || samePoint(aim, row?.greenPin)) return null;
  if (h.par >= 4 && onGreen(holeNum, aim)) return null;
  return aim;
}
export function teeShotAims(entries, holeNum, {limit = 20} = {}) {
  if (!HOLES[holeNum]) return [];
  return teeShotRows(entries, holeNum, limit).map(({e, first, end}) => {
    const aim = chosenAim(holeNum, e.state?.holes?.[holeNum], first);
    // 42.0.10 (item 1): `superseded`: an aim was saved, but the shot's club was changed after it (round.js), so it is not his.
    if (!aim) return {aim: null, offYd: null, onAim: null, superseded: first?.aimSource === 'superseded' && validPt(first.aim)};
    const offYd = distanceYards(holeNum, aim, end);
    return {aim, offYd, onAim: offYd <= ON_AIM_YD};
  });
}

// Compute the Gain zone grid + shot classification + 1-line actionable tip.
// 42.0.8 (item 1): `shots` holds every tee shot (the dots); the counts, `count`, `unlocked`, the tip and the summary rest on the
// valued ones only (sg not null). With every shot valued, as before.
export function computeGainZone(entries, holeNum, opts = {}) {
  return zoneModel(entries, holeNum, opts)?.zone || null;
}
// computeGainZone()'s work, plus what the page needs beside it and Stats does not compare (42.0.9, item 3): where each valued
// shot finished against the area ('in', 'short', 'long', 'left', 'right'; null for a shot not valued), aligned with
// zone.shots, and the advice the counts point to (adviceChoice). The zone itself is exactly 42.0.8's, but for the grid.
function zoneModel(entries, holeNum, {ref = 'h18', limit = 20, longestClubs = []} = {}) {
  const h = HOLES[holeNum];
  if (!h) return null;
  const shots = holeTeeHistory(entries, holeNum, {ref, limit});
  const valued = shots.filter(s => s.sg !== null);
  const courseEntries = (entries || []).filter(e => e?.finishedAt && e.state?.tracking !== false && (!e.source || e.source === 'course'));
  const teeCounts = {};
  const teeSource = shots.some(s => s.tee) ? shots : courseEntries.map(e => ({tee: e.state?.tee}));
  for (const item of teeSource) { const t = item.tee; if (t) teeCounts[t] = (teeCounts[t] || 0) + 1; }
  const preferredTee = Object.entries(teeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'white';
  const teePt = teeReference(holeNum, preferredTee)?.point || h.tee;
  const teeYards = distanceYards(holeNum, teePt, h.green);
  const teeExp = expected('tee', teeYards, ref);

  const {cells, zoneCentre} = gainGrid(holeNum, h, teePt, teeYards, teeExp, ref);

  // Classify misses along the tee-to-zone axis
  const ax = (zoneCentre.x - teePt.x) * h.widthM;
  const ay = (zoneCentre.y - teePt.y) * h.heightM;
  const aLen = Math.hypot(ax, ay) || 1;
  const ux = ax / aLen, uy = ay / aLen; // along tee -> target
  const rx = -uy, ry = ux;             // right of target line

  let inZone = 0, short = 0, long = 0, left = 0, right = 0;
  const shortMissClubs = [];
  const sides = shots.map(() => null);
  shots.forEach((s, i) => {
    if (s.sg === null) return;
    if (s.gained) { inZone++; sides[i] = 'in'; return; }
    const vx = (s.end.x - zoneCentre.x) * h.widthM;
    const vy = (s.end.y - zoneCentre.y) * h.heightM;
    const along = vx * ux + vy * uy;
    const across = vx * rx + vy * ry;
    let side;
    if (h.par === 3) {
      if (along < -6 && Math.abs(along) >= Math.abs(across) * 0.85) side = 'short';
      else if (along > 6 && Math.abs(along) >= Math.abs(across) * 0.85) side = 'long';
      else side = across < 0 ? 'left' : 'right';
    } else {
      if (Math.abs(across) > 10 && Math.abs(across) >= Math.abs(along) * 0.6) side = across < 0 ? 'left' : 'right';
      else side = along < 0 ? 'short' : 'long';
    }
    sides[i] = side;
    if (side === 'short') { short++; shortMissClubs.push(s.club || ''); }
    else if (side === 'long') long++;
    else if (side === 'left') left++;
    else right++;
  });

  const misses = valued.length - inZone;
  const choice = adviceChoice({inZone, valued: valued.length, short, long, left, right, shortMissClubs, longestClubs});
  let missSummary = 'None missed';
  if (misses > 0) {
    const {top, counts} = choice, others = counts.slice(1).filter(c => c.n > 0);
    if (top.n === misses) {
      missSummary = 'All ' + top.lbl + ' · none ' + counts.slice(1).map(c => c.lbl).slice(0, 2).join(' or ');
    } else {
      missSummary = top.n + ' ' + top.lbl + (others.length ? ' · ' + others.map(o => o.n + ' ' + o.lbl).join(', ') : '');
    }
  }

  const zone = {
    hole: holeNum,
    par: h.par,
    index: h.index,
    teeYards: Math.round(teeYards),
    ref,
    shots,
    count: valued.length,
    unlocked: valued.length >= MIN_GAIN_ZONE_SHOTS,
    inZone,
    misses,
    short, long, left, right,
    missSummary,
    tip: modelTip(choice, h.par),
    cells,
    zoneDesc: h.par === 3
      ? 'On this par 3, the gain zone is essentially the green — finishing short or in sand loses strokes.'
      : 'Finish inside the green window to gain strokes against ' + yardstick(ref).short + '.'
  };
  return {zone, sides, choice};
}

// What the counts point to, as 42.0.8 decided it: k 'none' (nothing outside the area), 'strong' (8 in 10 inside), 'short' / 'long'
// (6 in 10 of those outside), 'right' / 'left' (55 in 100), else 'spread'. allLongest: every short one was hit with the longest
// club in the bag. Ties keep the order short, long, left, right.
function adviceChoice({inZone, valued, short, long, left, right, shortMissClubs = [], longestClubs = []}) {
  const misses = valued - inZone;
  const counts = [
    {k: 'short', n: short, lbl: 'short'},
    {k: 'long', n: long, lbl: 'long'},
    {k: 'left', n: left, lbl: 'left'},
    {k: 'right', n: right, lbl: 'right'}
  ].sort((a, b) => b.n - a.n);
  const top = counts[0], base = {inZone, valued, misses, top, counts};
  if (misses <= 0) return {...base, k: 'none'};
  if (inZone / Math.max(1, valued) >= 0.8) return {...base, k: 'strong'};
  if (top.k === 'short' && top.n >= Math.ceil(misses * 0.6)) {
    const longestSet = new Set((longestClubs || []).map(x => String(x || '').trim().toLowerCase()).filter(Boolean));
    const isLongestClub = name => {
      const clean = String(name || '').trim().toLowerCase();
      if (!clean) return false;
      return longestSet.size ? longestSet.has(clean) : /\bdriver\b|^dr$|^1w$/i.test(clean);
    };
    return {...base, k: 'short', allLongest: shortMissClubs.length > 0 && shortMissClubs.every(isLongestClub)};
  }
  if (top.k === 'long' && top.n >= Math.ceil(misses * 0.6)) return {...base, k: 'long'};
  if (top.k === 'right' && top.n >= Math.ceil(misses * 0.55)) return {...base, k: 'right'};
  if (top.k === 'left' && top.n >= Math.ceil(misses * 0.55)) return {...base, k: 'left'};
  return {...base, k: 'spread'};
}
// computeGainZone()'s own tip, word for word as 42.0.8 (Stats compares it). The screens say it in 42.0.9's words (tipWords).
function modelTip(c, par) {
  const {top, misses} = c;
  switch (c.k) {
    case 'none': return 'Play your stock target inside the green zone.';
    case 'strong': return 'Strong tee hole (' + c.inZone + ' of ' + c.valued + ' in the zone). Stick with this line and club.';
    case 'short': return (top.n === misses ? 'Every miss was short.' : top.n + ' of ' + misses + ' misses were short.') +
      (c.allLongest
        ? (par === 3
            ? ' You are already hitting your longest club — aim for the widest front opening.'
            : ' You are already hitting your longest club — aim for the widest fairway line to leave a clean approach.')
        : (par === 3 ? ' Take one more club.' : ' Take a longer tee club when the line allows.'));
    case 'long': return (top.n === misses ? 'Every miss went long.' : top.n + ' of ' + misses + ' misses went long.') + ' Take one less club.';
    case 'right': return top.n + ' of ' + misses + ' misses finished right. Favour the left half of the zone.';
    case 'left': return top.n + ' of ' + misses + ' misses finished left. Favour the right half of the zone.';
    default: return 'Misses spread around the zone — aim for the widest centre of the green window.';
  }
}

// ---- 42.0.9 (item 3, review p3): judge each finish against its own aim, separately from the area ----
// Each valued tee shot is judged two ways: against the area (inside it, or outside and on which side), and against the aim
// saved with it (finished within ON_AIM_YD of it or not; a shot with no aim is compared with nothing). A shot that finished
// on its aim is never counted short, long, left or right, nor called a miss: it went where it was meant to, so when the area
// lies elsewhere the plan is the question, not the strike, and the choice is the golfer's (no club change is suggested).
const SIDES = ['short', 'long', 'left', 'right'];
function aimCheck(model, aims) {
  const rows = model.zone.shots.map((s, i) => ({s, side: model.sides[i], a: aims[i] || {aim: null}})).filter(r => r.s.sg !== null);
  const aimed = rows.filter(r => r.a.aim), outside = rows.filter(r => r.side !== 'in');
  const outOnAim = outside.filter(r => r.a.onAim), rest = outside.filter(r => !r.a.onAim);
  const by = list => Object.fromEntries(SIDES.map(k => [k, list.filter(r => r.side === k).length]));
  const restNoAim = rest.filter(r => !r.a.aim), restSup = rest.filter(r => r.a.superseded);
  return {valued: rows.length, inArea: rows.length - outside.length, aimed: aimed.length, onAim: aimed.filter(r => r.a.onAim).length,
    noAim: rows.length - aimed.length, outside: outside.length, outOnAim: outOnAim.length, onAimSides: by(outOnAim), rest: rest.length, restSides: by(rest),
    restNoAim: restNoAim.length, restNoAimSides: by(restNoAim), superseded: rows.filter(r => r.a.superseded).length, restSupSides: by(restSup)};
}
const SIDE_WORDS = {short: 'short of', long: 'past', left: 'left of', right: 'right of'};
const sideList = sides => SIDES.filter(k => sides[k] > 0).map(k => sides[k] + ' ' + k);
// 42.0.10 (item 4, review p2 #02): "outside the area" was the shots that lost strokes (each shot's recorded result), not where
// its dot sits; they are called that now, and the shading "the modelled area" (GAIN_SHADE_NAME).
const AREA = 'the modelled area';
const LOST = 'that lost strokes';
// 42.0.10 (item 4, review p2 #03): a shot with no aim saved never gets a club change (nor "favour the left half"): the app
// cannot tell whether it was played there on purpose, so it says so.
const ON_PURPOSE = {short: 'played short', long: 'played long', left: 'played left', right: 'played right'};
// The advice in 42.0.9's words: the same choice as computeGainZone()'s tip (adviceChoice), with nothing that lost strokes
// called a miss, and the shots that finished on their aim, or had no aim saved, taken out of any club change.
function tipWords(c, a, par) {
  if (c.k === 'strong') return 'Strong tee hole: ' + c.inZone + ' of ' + c.valued + ' gained or broke even. Stick with this line and club.';
  if (a.outOnAim) {
    const n = a.outOnAim, sides = SIDES.filter(k => a.onAimSides[k] > 0);
    const where = sides.length === 1 ? SIDE_WORDS[sides[0]] + ' ' + AREA : 'outside ' + AREA;
    const who = n === a.valued ? 'All ' + n : n === a.outside ? 'All ' + n + ' ' + LOST : n + ' of the ' + a.outside + ' ' + LOST;
    const restSides = SIDES.filter(k => a.restSides[k] > 0);
    const others = !a.rest ? '' : ' Of the other ' + a.rest + ' ' + LOST + ', ' + (restSides.length === 1
      ? (a.rest === 1 ? 'it' : 'all ' + a.rest) + ' finished ' + SIDE_WORDS[restSides[0]] + ' ' + AREA + '.'
      : sideList(a.restSides).join(', ') + '.');
    return who + ' finished on your aim, but the aim is ' + where + '. The strike did what you planned: the question is the plan, ' +
      'not the strike. Whether to change the plan is your choice.' + others;
  }
  const {top, misses} = c, every = top.n === misses;
  // 42.0.10 (item 4): the shots behind the advice include some with no aim saved: say where they finished and that the app
  // cannot tell whether that was meant. No club change, no side to favour.
  if (SIDES.includes(c.k) && a.restNoAimSides[top.k] > 0) {
    const k = top.k, none = a.restNoAimSides[k];
    const who = every && misses === a.valued ? 'These shots' : every ? (misses === 1 ? 'The shot ' + LOST : 'The ' + misses + ' shots ' + LOST)
      : top.n + ' of the ' + misses + ' ' + LOST;
    // The aim saved with them was the Caddie's for the club first tracked, and the club was changed (item 1): say that.
    return who + ' finished ' + SIDE_WORDS[k] + ' ' + AREA + '. ' + (none === top.n
      ? (a.restSupSides[k] === none ? 'Their club was changed after the Caddie’s aim was saved, so the app can’t tell whether you '
        : 'No aim was saved, so the app can’t tell whether you ') + ON_PURPOSE[k] + ' on purpose.'
      : none + ' of them had no aim saved, so the app can’t tell whether ' + (none === 1 ? 'that one was ' : 'those were ') + ON_PURPOSE[k] + ' on purpose.');
  }
  const of = top.n + ' of the ' + misses + ' ' + LOST;
  switch (c.k) {
    case 'none': return 'Play your stock target: every shot gained or broke even.';
    case 'short': return (every ? 'Every shot ' + LOST + ' finished short of ' + AREA + '.' : of + ' finished short of ' + AREA + '.') +
      (c.allLongest
        ? (par === 3 ? ' You are already hitting your longest club: aim for the widest front opening.'
            : ' You are already hitting your longest club: aim for the widest fairway line to leave a clean approach.')
        : (par === 3 ? ' Take one more club.' : ' Take a longer tee club when the line allows.'));
    case 'long': return (every ? 'Every shot ' + LOST + ' went past ' + AREA + '.' : of + ' went past ' + AREA + '.') + ' Take one less club.';
    case 'right': return (every ? 'Every shot ' + LOST + ' finished right of ' + AREA + '.' : of + ' finished right of ' + AREA + '.') + ' Favour the left half of the area.';
    case 'left': return (every ? 'Every shot ' + LOST + ' finished left of ' + AREA + '.' : of + ' finished left of ' + AREA + '.') + ' Favour the right half of the area.';
    default: return 'Shots ' + LOST + ' finished all around ' + AREA + '. Aim for the widest part of it.';
  }
}
const aimDistance = u => u === 'm' ? '9 m (' + ON_AIM_YD + ' yd)' : ON_AIM_YD + ' yd';
// The hole screen's bar (app.js): the same counts and advice as the Stats page, in the same words.
export function gainBarHtml(gz, unit = 'yd') {
  if (!gz) return '';
  const a = gz.aimCheck;
  return '<b>' + gz.inZone + ' of ' + gz.count + ' gained or broke even</b><span>' +
    (a?.aimed ? a.onAim + ' of ' + a.aimed + ' finished within ' + aimDistance(unit) + ' of your aim. ' : '') + esc(gz.tip) + '</span>';
}

// ---- 42.0.7 (item 11, review p3): the advice per tee ----
// Every dot stays on the map, and club distances are shared across tees (the Bag, untouched), but ADVICE for a tee rests only
// on the measured tee shots played from that tee: the same calculation, computeGainZone(), run on that tee's rounds (the
// round's own tee; an older round with none counts as White, as everywhere else in the app). Ten measured tee shots from a
// tee, as before; until then the gold area is shown as a benchmark, not as personal advice. computeGainZone() itself is
// unchanged but for its grid (42.0.9, item 2), so every other number it gives for the same rounds is unchanged (a.stats-same).
const roundTee = e => TEE_COLORS.includes(e?.state?.tee) ? e.state.tee : 'white';
// With no rounds from a tee, the area is still drawn from that tee: computeGainZone() takes the tee its rounds were played
// from, so it is handed one empty finished round from that tee (no holes, so no shots).
const fromTeeOnly = tee => [{id: 'tee-' + tee, finishedAt: '1970-01-01T00:00:00.000Z', source: 'course', state: {tee, tracking: true, holes: {}}}];
// 42.0.8 (item 1): `valued` is the measured tee shots that have a value (advice.count); a measured shot that holeFacts cannot
// value (`notValued`) stays on the map but is not advice. With every shot valued, valued === measured, as before.
// 42.0.9 (item 3): `check` judges those shots against the aims saved with them (aimCheck) and `tip` is the advice in 42.0.9's
// words (tipWords); advice.tip stays computeGainZone()'s own.
export function teeAdvice(entries, holeNum, tee, {ref = 'h18', limit = 20, longestClubs = []} = {}) {
  const own = (entries || []).filter(e => roundTee(e) === tee);
  const ev = teeShotEvidence(own, holeNum, {limit});
  const measured = measuredTeeShotRounds(own, holeNum, {limit});
  const model = zoneModel(measured.length ? measured : fromTeeOnly(tee), holeNum, {ref, limit, longestClubs});
  const advice = model?.zone || null;
  const valued = measured.length && advice ? advice.count : 0;
  const check = model ? aimCheck(model, measured.length ? teeShotAims(measured, holeNum, {limit}) : []) : null;
  return {tee, count: ev.count, measured: ev.measured, valued, notValued: Math.max(0, ev.measured - valued), estimated: ev.estimated,
    firm: !!advice && valued >= MIN_GAIN_ZONE_SHOTS, more: Math.max(0, MIN_GAIN_ZONE_SHOTS - valued), advice,
    check, tip: model ? tipWords(model.choice, check, advice.par) : '',
    // 'plan': shots finished on their aim outside the area, so the advice is about the plan (no club change); else the choice's k
    // 42.0.10 (item 4): 'no-aim': the shots behind the advice had no aim saved, so it says that, never a club change.
    tipKind: !model ? 'none' : model.choice.k !== 'strong' && check.outOnAim ? 'plan'
      : SIDES.includes(model.choice.k) && check.restNoAimSides[model.choice.top.k] > 0 ? 'no-aim' : model.choice.k};
}
// For the hole screen (app.js): computeGainZone()'s shape, with every tee shot as the dots, and the area, the counts, the tip
// and `unlocked` from the measured tee shots of the tee being played. `count` is those measured shots that have a value (the
// "3/10" on the button); `allShots` the dots' count. 42.0.9: `tip` is the advice in the Stats page's words (never a club change
// for shots that finished on their aim), `aimCheck` the aim counts; gainBarHtml() writes the bar.
export function teeGainZone(entries, holeNum, tee, opts = {}) {
  const all = computeGainZone(entries, holeNum, opts);
  if (!all) return null;
  const t = teeAdvice(entries, holeNum, TEE_COLORS.includes(tee) ? tee : 'white', opts);
  return {...t.advice, shots: all.shots, allShots: all.shots.length, count: t.valued, unlocked: t.firm, tee: t.tee, measured: t.measured, estimated: t.estimated,
    tip: t.tip, aimCheck: t.check, areaName: GAIN_AREA_NAME};
}
// The tee shown: the one in the address (app.js may pass it), else the one picked on this page while the app is open, else
// the tee of the round in play, else the tees chosen on Home (app.js may pass them), else the tee of the latest round, else
// the card's own default. A view only: nothing is stored.
let pickedTee = null;
function cardOf(ctx, entries) {
  if (['men', 'women'].includes(ctx.card)) return ctx.card;
  const latest = (entries || []).filter(e => e?.finishedAt).sort((a, b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt))[0];
  return latest?.state?.card === 'women' ? 'women' : 'men';
}
function teeShownFor(ctx, entries, card) {
  const latest = (entries || []).filter(e => e?.finishedAt && (!e.source || e.source === 'course')).sort((a, b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt))[0];
  return [ctx.tee, pickedTee, ctx.book?.active?.state?.tee, ctx.playedTee, latest && roundTee(latest)].find(t => TEE_COLORS.includes(t)) || defaultTeeForCard(card);
}

// Draw the Gain Zone overlay directly on the Plan canvas in map.js (only when unlocked & casual mode).
export function drawGainZoneCanvas(ctx, h, proj, gz) {
  if (!gz || !gz.cells?.length) return;
  const project = typeof proj === 'function' ? proj : (p => proj.xy(p));
  ctx.save();
  // The zone, as the kit draws a target zone: a gold wash that reads on the light plan and on the photo
  ctx.fillStyle = 'rgba(232, 191, 77, 0.36)';
  for (const c of gz.cells) {
    const p1 = project({x: c.x - c.w / 2, y: c.y - c.h / 2});
    const p2 = project({x: c.x + c.w / 2, y: c.y + c.h / 2});
    const x = Math.min(p1.x, p2.x), y = Math.min(p1.y, p2.y);
    const w = Math.abs(p2.x - p1.x) + 0.8, ht = Math.abs(p2.y - p1.y) + 0.8;
    ctx.fillRect(x, y, w, ht);
  }
  // Plot golfer's historical tee shots
  for (const s of gz.shots || []) {
    const pt = project(s.end);
    // 42.0.8 (item 1): a tee shot with no recorded drop wears a square frame, as on the Safest target page (colours from
    // map-palette.js, the canvas copy of the tokens).
    if (s.dropMissing) {
      for (const [colour, width] of [[DAY.anchorEdge, 4], [DAY.line, 1.6]]) { ctx.lineWidth = width; ctx.strokeStyle = colour; ctx.strokeRect(pt.x - 7.5, pt.y - 7.5, 15, 15); }
    }
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4.6, 0, Math.PI * 2);
    // Gained = a solid petrol dot; lost = a hollow rust ring. Shape as well as colour, on any surface.
    // 42.0.8: not valued (no next shot and no putts) = a hollow ink ring with a slash: neither gained nor lost.
    if (s.sg === null) {
      ctx.fillStyle = DAY.anchorEdge;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = DAY.line;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pt.x - 3.3, pt.y + 3.3);
      ctx.lineTo(pt.x + 3.3, pt.y - 3.3);
      ctx.stroke();
    } else if (s.gained) {
      ctx.fillStyle = '#00566e';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fffdf6';
      ctx.stroke();
    } else {
      ctx.fillStyle = '#fffdf6';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#943509';
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Standalone Gain Zone viewer in Stats (and Jamie's 20 test rounds)
// Only shots with a saved, matching pre-shot prediction are eligible.
// Mapped results can be corrected later. Separate manual placements from GPS pairs.
export function forecastResults(entries, holeNum, tee) {
  const groups = new Map();
  for (const row of teeShotRows(entries, holeNum, Infinity)) {
    const {e, first, next, end} = row;
    const f = first.forecast, state = e.state;
    if (state.mode !== 'casual' || state.tee !== tee || !f || !first.aim ||
        first.clubSource !== 'confirmed' || !first.club || first.club !== f.club ||
        !['chosen','accepted'].includes(first.aimSource) || first.drop ||
        !Number.isInteger(f.pct) || f.pct < 0 || f.pct > 100 ||
        typeof f.sample !== 'boolean' || f.green !== (roundCardHole(state, holeNum).par === 3)) continue;
    const linked = next && !next.drop && samePt(next.pos, end);
    // Match the map-based fairway definition on the round summary.
    const lie = first.penalty || next?.drop ? 'penalty' : lieAt(holeNum, end);
    if (!lie || lie === 'unknown') continue;
    const key = Number(f.sample)*2 + Number(f.green);
    if (!groups.has(key)) groups.set(key, {sample:f.sample, green:f.green, attempts:0, hits:0, total:0, gps:0});
    const g = groups.get(key);
    if (g.attempts >= 20) continue;
    g.attempts++;
    g.total += f.pct;
    if (lie === 'green' || (!f.green && lie === 'fairway')) g.hits++;
    if (linked && first.fix?.src === 'gps' && next.fix?.src === 'gps' && !estimatedRow(row)) g.gps++;
  }
  return [...groups.values()];
}

function forecastPanel(entries, holeNum, tee) {
  const rows = forecastResults(entries, holeNum, tee);
  if (!rows.length) return '';
  return '<details class="card gz-summary-card gz-forecast"><summary>Forecast vs results · '+esc(teeName(tee))+' tees</summary>'+
    rows.map(g => {
      const expected = Math.round(g.total/g.attempts);
      const bar = (label,value) => '<div class="forecast-line"><span>'+label+'</span><b>'+value+
        '%</b><i aria-hidden="true"><i style="width:'+value+'%"></i></i></div>';
      return '<div class="forecast-block"><b>'+(g.sample?'Sample bag':'Your bag')+' · '+(g.green?'Green':'Fairway or green')+'</b>'+
        bar('Forecast',expected)+bar('Hit '+g.hits+' of '+g.attempts,Math.round(100*g.hits/g.attempts))+
        '<p class="gz-basis">'+(g.gps?g.gps+' with GPS at both ends':'Includes estimated positions')+(g.attempts<10?' · Early results':'')+'</p></div>';
    }).join('')+'<p class="gz-basis">Average forecast for up to 20 recent Casual tee shots per group. Only matching clubs with mapped finishes count. Missing finishes can skew results.</p></details>';
}

// ---- 45.12.55: Gain Zone. One page that finds the golfer's shots, and one page a hole that shows them. ----
// What he can save at Roscommon without changing his swing: his own tee clubs against each other on a hole, penalties that repeat,
// and the parts of the game where he is behind his own handicap. It replaces three pages that named three different problems.
// Every saving is per 18 holes and held back for small samples: m shots count for m/(m+3) of what they show for a tee club, and
// n/(n+15) for a part of the game. A tee club counts only when the difference is at least twice its own standard error.
export const FIND_ROUNDS = 3;
const mean = a => a.length ? a.reduce((t, v) => t + v, 0) / a.length : 0;
const varOf = a => { const m = mean(a); return a.length > 1 ? a.reduce((t, v) => t + (v - m) ** 2, 0) / (a.length - 1) : 1; };
const median = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const r1 = v => Math.round(v * 10) / 10;
const WEDGES = {PW:'Pitching wedge', GW:'Gap wedge', SW:'Sand wedge', LW:'Lob wedge', AW:'Approach wedge'};
export const clubName = k => /^\d+i$/i.test(k) ? parseInt(k, 10) + '-iron' : /^\d+w$/i.test(k) ? parseInt(k, 10) + '-wood' : /^\d+h$/i.test(k) ? parseInt(k, 10) + '-hybrid' : /^dr$/i.test(k) ? 'Driver' : WEDGES[k] || (/^\d+°$/.test(k) ? k + ' wedge' : String(k));
const PUTT_BANDS = [[0, 5], [5, 15], [15, 30], [30, 999]], SHOT_BANDS = [[0, 60], [60, 105], [105, 150], [150, 200], [200, 9999]];
export const bandWords = ([lo, hi], unit) => { const u = unit === 'm' ? 'metres' : 'yards', f = v => yardsIn(v, unit); return !lo ? 'Inside ' + f(hi) + ' ' + u : hi > 999 ? 'Over ' + f(lo) + ' ' + u : f(lo) + ' to ' + f(hi) + ' ' + u; };
export const puttWords = ([lo, hi], unit) => { const m = unit === 'm', f = v => m ? one(v * .3048).replace('.0', '') : v, u = m ? 'metres' : 'feet'; return !lo ? 'Inside ' + f(hi) + ' ' + u : hi > 200 ? 'Over ' + f(lo) + ' ' + u : f(lo) + ' to ' + f(hi) + ' ' + u; };

// The rounds the page rests on: finished course rounds with nine holes tracked from tee to cup, newest last, in the range Stats shows.
export function gainRounds(entries, {range = '20', clubTotal = () => null, handicap = handicapFor, tee = null, goal = null} = {}) {
  const done = (entries || []).filter(e => e?.finishedAt && (!e.source || e.source === 'course') && (!tee || (e.state?.tee || 'white') === tee))
    .sort((a, b) => Date.parse(a.finishedAt) - Date.parse(b.finishedAt)).slice(range === 'all' ? 0 : -Number(range));
  const plain = done.map(e => roundFacts(e, 'h18', clubTotal, handicap(e))), hcps = plain.map(r => r.hcp).filter(Number.isInteger);
  // 45.12.98: with a target set, everything here is measured against the golfer he wants to be.
  const target = validTarget(goal), own = target ?? (hcps.length ? Math.round(mean(hcps)) : 18), ref = target === null ? planningBenchmark(own) : targetRef(target);
  const rounds = (ref === 'h18' ? plain : done.map(e => roundFacts(e, ref, clubTotal, handicap(e)))).filter(r => r.sg && r.sg.holes >= 9);
  return {rounds, ref, own, target, hasOwn: hcps.length > 0, against: target !== null ? 'your target, ' + (target || 'scratch') : hcps.length ? 'your handicap, ' + own : 'an 18 handicap'};
}
// How far each club really goes for him, from his tee shots first: only used to put the clubs in order.
function clubOrder(rounds) {
  const len = new Map();
  for (const r of rounds) for (const f of Object.values(r.holes)) for (const s of f.shots) if (s.club && s.yards && !s.penalty && !estimatedTee(s)) { if (!len.has(s.club)) len.set(s.club, []); len.get(s.club).push(s.yards); }
  return new Map([...len].map(([k, v]) => [k, median(v)]));
}
// One hole's tee shots: what each club led to, and whether longer or shorter has clearly been better.
export function holeTees(rounds, number, order = clubOrder(rounds)) {
  const par = HOLES[number].par, rows = [];
  for (const r of rounds) {
    const f = r.holes[number], s = f?.shots[0], shot = r.state.holes[number]?.shots?.[0];
    if (!s || s.lie !== 'tee' || !shot || !isClubHoleEligible(r.state.holes[number])) continue;
    const next = r.state.holes[number].shots[1], end = shotFinish(shot, next, puttStartForDistance(number, r.state.holes[number].puttStart));
    if (!validPt(end)) continue;
    const wet = s.penalty > 0 || !!next?.drop || s.endLie === 'water', on = !wet && (par === 3 ? s.endLie === 'green' || s.endLie === 'hole' : f.fairway === true);
    rows.push({club: s.club || null, value: s.sg === null ? null : -s.sg, gross: f.gross, end, wet, on, short: par === 3 && !on && !estimatedTee(s) && s.yards < distanceYards(number, shot.pos, HOLES[number].green) - 6, unpaid: s.endLie === 'water' && !s.penalty && !next?.drop, date: r.date, id: r.id});
  }
  const known = rows.filter(x => x.club && x.value !== null), names = [...new Set(known.map(x => x.club))].sort((a, b) => (order.get(b) || 0) - (order.get(a) || 0));
  const clubs = names.map(k => { const g = known.filter(x => x.club === k); return {club: k, n: g.length, on: g.filter(x => x.on).length, wet: g.filter(x => x.wet).length, gross: mean(g.map(x => x.gross).filter(Number.isFinite)), value: mean(g.map(x => x.value))}; });
  let split = null;
  for (let k = 1; k < names.length; k++) {
    const long = known.filter(x => names.indexOf(x.club) < k), short = known.filter(x => names.indexOf(x.club) >= k);
    if (long.length < 3 || short.length < 3) continue;
    const a = long.map(x => x.value), b = short.map(x => x.value), d = mean(b) - mean(a), se = Math.sqrt(varOf(a) / a.length + varOf(b) / b.length) || .01, m = Math.min(a.length, b.length);
    const [good, bad] = d > 0 ? [long, short] : [short, long], save = bad.length / known.length * Math.abs(d) * m / (m + 3);
    if (Math.abs(d) / se < 2 || Math.abs(d) < .25 || split && save <= split.save) continue;
    const side = (list, longer) => { const g = clubs.filter(c => list.some(x => x.club === c.club)), n = list.length, edge = longer ? g.at(-1) : g[0];
      return {label: g.length === 1 ? clubName(edge.club) : clubName(edge.club) + (longer ? ' or longer' : ' or shorter'), n, on: list.filter(x => x.on).length, wet: list.filter(x => x.wet).length, short: list.filter(x => x.short).length, gross: mean(list.map(x => x.gross).filter(Number.isFinite)), top: ((longer ? [...g].reverse() : g).find(c => c.n > 1) || [...g].sort((x, y) => y.n - x.n)[0]).club}; };
    split = {save, up: d > 0, good: side(good, d > 0), bad: side(bad, d < 0)};
  }
  return {number, par, rows, clubs, split, unpaid: rows.filter(x => x.unpaid)};
}
// Which side of the fairway's middle line a finish is on.
function sideOf(number, p) {
  const h = HOLES[number], line = fairwayLine(number), xy = q => [q.x * h.widthM, q.y * h.heightM], [px, py] = xy(p);
  let best = Infinity, side = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = xy(line[i - 1]), [bx, by] = xy(line[i]), dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(px - ax - t * dx, py - ay - t * dy);
    if (d < best) { best = d; side = Math.sign(dx * (py - ay) - dy * (px - ax)); }
  }
  return side > 0 ? 'right' : 'left';
}
const theHoles = list => list.length === 1 ? 'the ' + ordinal(list[0]) : 'the ' + list.slice(0, -1).map(ordinal).join(', ') + ' and ' + ordinal(list.at(-1));
export function findShots(entries, opts = {}) {
  const {rounds, ref, own, target, hasOwn, against} = gainRounds(entries, opts), N = rounds.length, unit = opts.unit || 'yd';
  const base = {rounds: N, ref, own, target, hasOwn, against, practice: null, byArea: {}, need: Math.max(0, FIND_ROUNDS - N), finds: [], total: 0, holes: []};
  if (!N) return base;
  const order = clubOrder(rounds), tees = HOLE_NUMBERS.map(n => holeTees(rounds, n, order)), finds = [], add = f => { if (f.save >= .1) finds.push(f); };
  // The course strip: each hole's average against what his handicap makes there.
  base.holes = HOLE_NUMBERS.map(n => { const g = rounds.map(r => r.holes[n]).filter(f => f.gross !== null); return {n, count: g.length, gain: g.length ? mean(g.map(f => f.sg)) : null}; });
  if (base.need) return base;
  // Tee clubs. Two or more par 3s that say the same thing are one habit, so they are one find.
  const clear = tees.filter(t => t.split), threes = clear.filter(t => t.par === 3);
  for (const up of [true, false]) {
    const g = threes.filter(t => t.split.up === up).sort((a, b) => b.split.save - a.split.save);
    if (g.length > 1) { const rows = g.flatMap(t => t.rows), off = up ? rows.filter(x => x.short).length : rows.filter(x => !x.on).length, holes = g.map(t => t.number);
      add({kind: 'tee', save: g.reduce((t, x) => t + x.split.save, 0), title: up ? 'Take more club on the par 3s' : 'Take less club on the par 3s', line: up ? off + ' of ' + rows.length + ' came up short' + (holes.length < 3 ? ' on ' + theHoles([...holes].sort((a, b) => a - b)) : '') : off + ' of ' + rows.length + ' missed the green', hole: holes[0], holes, part: 'approach', path: 'stats/gain-zone/' + holes[0]}); }
    else for (const t of g) add(clubFind(t));
  }
  for (const t of clear.filter(t => t.par > 3)) add(clubFind(t));
  // Penalties off the tee that repeat: worth the half of them a different line or club would save.
  const pens = tees.filter(t => t.par > 3 && t.rows.filter(x => x.wet && x.value !== null).length > 1);
  if (pens.length) {
    const n = pens.reduce((t, x) => t + x.rows.filter(r => r.wet).length, 0), cost = mean(pens.map(x => mean(x.rows.filter(r => r.wet && r.value !== null).map(r => r.value)) - mean(x.rows.filter(r => !r.wet && r.value !== null).map(r => r.value))));
    const holes = pens.sort((a, b) => b.rows.filter(r => r.wet).length - a.rows.filter(r => r.wet).length).map(x => x.number);
    add({kind: 'penalty', save: n / N * Math.max(0, cost) / 2, title: 'Halve your tee penalties', line: plural(n, 'penalty', 'penalties') + ' in ' + plural(N, 'round') + ' on ' + theHoles([...holes].sort((a, b) => a - b)), hole: holes[0], holes, part: 'driving', path: 'stats/gain-zone/' + holes[0]});
  }
  // Putting: three-putts, or the length where he falls furthest behind his handicap. One find, whichever is worth more.
  const putt = puttTable(rounds, unit), three = rounds.flatMap(r => Object.values(r.holes)).filter(f => f.putts >= 3), P = [];
  if (three.length >= 3) { const h = mostCommon(three.map(f => f.number)); P.push({id: 'three-putt', kind: 'putting', save: three.length / N / 2, title: 'Halve your three-putts', line: three.length + ' in ' + plural(N, 'round') + leaveWords(three, unit), hole: h, part: 'putting', path: 'stats/gained/putting'}); }
  if (putt.known * 2 >= putt.holes) for (const b of putt.rows) if (b.n >= 10 && b.sg < 0) P.push({id: 'putt:' + b.b.join('-'), kind: 'putting', save: -b.sg / N * b.n / (b.n + 15), title: 'Putts ' + b.words.replace(/^Inside|^Over/, w => w.toLowerCase()).replace(/^(\d)/, 'from $1'), line: b.putts + ' putts on ' + plural(b.n, 'green'), hole: b.hole, part: 'putting', path: 'stats/gained/putting'});
  if (P.length) { P.sort((a, b) => b.save - a.save); if (P[0].save >= .1) base.byArea.putting = P[0]; add(P[0]); }
  // Approach shots (never the tee shot on a par 3, which is above) and the short game, against his own handicap.
  const ap = shotTable(rounds, 'approach', unit).filter(b => b.key !== 'par3' && b.n >= 12 && b.sg < 0).sort((a, b) => a.sg - b.sg)[0];
  if (ap) add(base.byArea.approach = {id: 'approach:' + SHOT_BANDS[ap.key].join('-'), kind: 'approach', save: -ap.sg / N * ap.n / (ap.n + 15), title: 'Approaches ' + ap.words.replace(/^Inside|^Over/, w => w.toLowerCase()).replace(/^(\d)/, 'from $1'), line: ap.on + ' of ' + ap.n + ' hit the green', hole: ap.hole, part: 'approach', path: 'stats/gained/approach'});
  const sh = shotTable(rounds, 'short', unit).reduce((t, b) => ({n: t.n + b.n, sg: t.sg + b.sg, left: [...t.left, ...b.left], hole: b.n > t.top ? b.hole : t.hole, top: Math.max(t.top, b.n)}), {n: 0, sg: 0, left: [], hole: 1, top: 0});
  if (sh.n >= 12 && sh.sg < 0) add(base.byArea.short = {id: 'short', kind: 'short', save: -sh.sg / N * sh.n / (sh.n + 15), title: 'Finish closer around the green', line: sh.left.length >= 5 ? 'Typical putt left: ' + feetWords(median(sh.left), unit) : plural(sh.n, 'chip and pitch', 'chips and pitches'), hole: sh.hole, part: 'short', path: 'stats/gained/short'});
  // Tee shots with one club. The range can work on it, but on the course a different club or line is the bigger saving, so it never leads.
  const dr = shotTable(rounds, 'driving', unit).filter(b => b.key !== '?' && b.n >= 12 && b.sg < 0).sort((a, b) => a.sg - b.sg)[0];
  if (dr) base.byArea.driving = {id: 'tee:' + dr.key, kind: 'driving', save: -dr.sg / N * dr.n / (dr.n + 15), part: 'driving'};
  finds.sort((a, b) => b.save - a.save);
  // The first find a range session can fix. A club or a line is chosen on the course, so those stay with the Caddie.
  base.practice = finds.find(f => ['putting', 'approach', 'short'].includes(f.kind)) || null;
  base.finds = finds.slice(0, 3).map(f => ({...f, save: r1(f.save)}));
  base.total = r1(base.finds.reduce((t, f) => t + f.save, 0));
  return base;
}
// ---- 45.12.60: one job to practise ----
// A job is a thing he can count: three-putts, putts from a length, approaches from a distance, up and downs, fairways with one club.
// Improve, Home and the round he just played all name the same one. Counting it needs nothing but the saved rounds.
export const JOB_AREAS = ['putting', 'approach', 'short', 'driving'];
const jobParts = id => { const at = id.indexOf(':'); return at < 0 ? [id, ''] : [id.slice(0, at), id.slice(at + 1)]; };
export const jobArea = id => ({'three-putt': 'putting', putt: 'putting', approach: 'approach', short: 'short', tee: 'driving'})[jobParts(id)[0]] || null;
const lowerFirst = w => w.replace(/^Inside|^Over/, x => x.toLowerCase()).replace(/^(\d)/, 'from $1');
export function jobWords(id, unit = 'yd') {
  const [kind, arg] = jobParts(id), band = arg.split('-').map(Number);
  if (kind === 'three-putt') return {title: 'Halve your three-putts', short: 'Three-putts', one: 'three-putt', bad: true, legend: 'Three-putts in each round.'};
  if (kind === 'putt') return {title: 'Putts ' + lowerFirst(puttWords(band, unit)), short: 'Putts ' + lowerFirst(puttWords(band, unit)), did: 'holed', legend: 'Filled dots went in first time.'};
  if (kind === 'approach') return {title: 'Approaches ' + lowerFirst(bandWords(band, unit)), short: 'Approaches ' + lowerFirst(bandWords(band, unit)), did: 'hit the green', legend: 'Filled dots hit the green.'};
  if (kind === 'short') return {title: 'Finish closer around the green', short: 'Around the green', did: 'up and down', legend: 'Filled dots were up and down.'};
  const club = arg ? clubName(arg).replace(/^Driver$/, 'driver') : '';
  return {title: 'Hit more fairways' + (club ? ' with your ' + club : ''), short: club ? 'Fairways with your ' + club : 'Fairways', did: 'on the fairway', legend: 'Filled dots found the fairway.'};
}
// One hole's tries at the job: [{hit, sg}]. For three-putts a hit is a three-putt, the thing to have fewer of.
function jobTries(id, f) {
  const [kind, arg] = jobParts(id), [lo, hi] = arg.split('-').map(Number), out = [];
  if (kind === 'three-putt') { if (f.putts !== null && !f.pickedUp) out.push({hit: f.putts >= 3, sg: null}); return out; }
  if (!f.parts) return out;
  if (kind === 'putt') { if (f.putts && f.firstPutt && f.firstPutt.source !== 'middle' && f.firstPutt.feet >= lo && f.firstPutt.feet < hi) out.push({hit: f.putts === 1, sg: f.parts.putting}); return out; }
  if (kind === 'tee') { const s = f.shots[0]; if (s && s.lie === 'tee' && f.par > 3 && f.fairway !== null && (!arg || s.club === arg)) out.push({hit: f.fairway === true, sg: s.sg}); return out; }
  if (kind === 'short') {
    // Up and down: in the hole within two strokes of the first shot from close in.
    const i = f.shots.findIndex(s => s.cat === 'short');
    if (i >= 0) { const left = f.shots.slice(i), n = left.length + left.reduce((t, s) => t + (Number(s.penalty) || 0), 0) + f.putts; out.push({hit: n <= 2, sg: null}); }
    return out;
  }
  for (const s of f.shots) if (s.cat === 'approach' && s.sg !== null && !(s.lie === 'tee' && f.par === 3) && s.from >= lo && s.from < hi) out.push({hit: s.endLie === 'green' || s.endLie === 'hole', sg: s.sg});
  return out;
}
export function jobInRound(id, facts) {
  const holes = Object.values(facts.holes || {}), tries = holes.flatMap(f => jobTries(id, f).map(t => ({...t, hole: f.number})));
  // Three-putts need putts on nine holes. Everything else needs nine holes tracked from tee to cup, as Shots gained does.
  if (id === 'three-putt' ? tries.length < 9 : !(facts.sg && facts.sg.holes >= 9)) return null;
  return {id: facts.id, date: facts.date, startedAt: facts.entry?.startedAt || facts.date, hit: tries.filter(t => t.hit).length, of: tries.length, tries};
}
export function jobRounds(id, entries, {clubTotal = () => null, handicap = handicapFor} = {}) {
  return (entries || []).filter(e => e?.finishedAt && (!e.source || e.source === 'course')).sort((a, b) => Date.parse(a.finishedAt) - Date.parse(b.finishedAt))
    .map(e => { const r = jobInRound(id, roundFacts(e, 'h18', clubTotal, handicap(e))); return r && {...r, startedAt: e.startedAt || e.finishedAt}; }).filter(Boolean);
}
const sumOf = (rows, k) => rows.reduce((t, r) => t + r[k], 0);
export const jobRate = (id, rows) => rows.length ? id === 'three-putt' ? sumOf(rows, 'hit') / rows.length : sumOf(rows, 'of') ? sumOf(rows, 'hit') / sumOf(rows, 'of') : null : null;
// The goal. Three-putts: half as many. The rest: what it takes to save the shots Gain Zone found, from what a hit and a miss have cost him,
// kept between 5 and 15 in every hundred so it is always a stretch and never a fantasy.
export function jobGoal(id, rows, save = null) {
  const rate = jobRate(id, rows);
  if (rate === null) return null;
  if (id === 'three-putt') return rate / 2;
  const tries = rows.flatMap(r => r.tries), side = hit => tries.filter(t => t.hit === hit && t.sg !== null).map(t => t.sg);
  const gap = side(true).length >= 3 && side(false).length >= 3 ? Math.max(.3, mean(side(true)) - mean(side(false))) : 1;
  const extra = save ? save * rows.length / gap / Math.max(1, tries.length) : .1;
  return Math.min(.95, rate + Math.min(.15, Math.max(.05, extra)));
}
// What each area offers: Gain Zone's own find where there is one, otherwise the plain version of it.
export function practiceJobs(entries, opts = {}) {
  const found = findShots(entries, opts), rounds = gainRounds(entries, opts).rounds;
  const most = shotTable(rounds, 'approach', opts.unit).filter(b => typeof b.key === 'number').sort((a, b) => b.n - a.n)[0], tee = shotTable(rounds, 'driving', opts.unit).filter(b => b.key !== '?').sort((a, b) => b.n - a.n)[0];
  const plain = {putting: 'three-putt', approach: 'approach:' + SHOT_BANDS[most ? most.key : 2].join('-'), short: 'short', driving: 'tee:' + (tee ? tee.key : '')};
  const jobs = JOB_AREAS.map(area => ({area, id: found.byArea[area]?.id || plain[area], save: found.byArea[area]?.save || null})).sort((a, b) => (b.save || 0) - (a.save || 0));
  return {jobs, need: found.need, first: found.practice ? jobs.find(j => j.id === found.practice.id) || null : null};
}
// Three-putts come from first putts that finish too far away, or from short ones missed. Which, from the putts he has recorded.
export function threePuttCause(entries, {clubTotal = () => null, handicap = handicapFor} = {}) {
  const holes = (entries || []).filter(e => e?.finishedAt && (!e.source || e.source === 'course')).slice(-20).flatMap(e => Object.values(roundFacts(e, 'h18', clubTotal, handicap(e)).holes)).filter(f => f.putts >= 3);
  const left = holes.map(f => f.puttsFt?.[1]).filter(Number.isFinite), first = holes.filter(f => f.firstPutt && f.firstPutt.source !== 'middle').map(f => f.firstPutt.feet);
  return left.length >= 3 ? (median(left) >= 5 ? 'long' : 'short') : first.length >= 3 && median(first) < 15 ? 'short' : 'long';
}
const leaveWords = (holes, unit) => { const left = holes.map(f => f.puttsFt?.[1]).filter(Number.isFinite); return left.length >= 3 ? ', first putts finished ' + feetWords(median(left), unit) + ' away' : ''; };
const feetWords = (ft, unit) => unit === 'm' ? one(ft * .3048).replace('.0', '') + ' metres' : Math.round(ft) + ' feet';
const mostCommon = list => { const c = new Map(); for (const x of list) c.set(x, (c.get(x) || 0) + 1); return [...c].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 1; };
const clubFind = t => ({kind: 'tee', save: t.split.save, title: (t.split.up ? 'Take the ' : 'Drop to the ') + clubName(t.split.good.top).replace(/^Driver$/, 'driver') + ' on the ' + ordinal(t.number), line: t.split.good.on + ' of ' + t.split.good.n + (t.par === 3 ? ' on the green' : ' on the fairway') + ', against ' + t.split.bad.on + ' of ' + t.split.bad.n, hole: t.number, holes: [t.number], part: t.par === 3 ? 'approach' : 'driving', path: 'stats/gain-zone/' + t.number});
// Shots gained by distance (approach), by lie (around the green), by club (off the tee) and by length (putting): one table each.
export function puttTable(rounds, unit = 'yd') {
  const rows = PUTT_BANDS.map(b => ({words: puttWords(b, unit), b, n: 0, sg: 0, putts: 0, ones: 0, where: []}));
  let holes = 0, known = 0;
  for (const r of rounds) for (const f of Object.values(r.holes)) {
    if (!f.parts || !f.putts) continue;
    holes++;
    if (!f.firstPutt || f.firstPutt.source === 'middle') continue;
    known++;
    const q = rows.find(x => f.firstPutt.feet >= x.b[0] && f.firstPutt.feet < x.b[1]);
    q.n++; q.sg += f.parts.putting; q.putts += f.putts; if (f.putts === 1) q.ones++; if (f.parts.putting < 0) q.where.push(f.number);
  }
  return {holes, known, rows: rows.map(q => ({...q, hole: mostCommon(q.where)}))};
}
// Every putt with a known length: how many went in, and how far away the misses finished. "3+ m" and "10+ ft" from older rounds are open-ended.
const MAKE_BANDS = [[0, 3], [3, 6], [6, 10], [10, 20], [20, 999]];
const openEnded = (feet, i) => [[29.5, 30], [9.8, 10], [6.6, 6]][i]?.includes(feet) || false;
export function puttMakes(rounds, unit = 'yd') {
  const rows = MAKE_BANDS.map(b => ({words: puttWords(b, unit), b, n: 0, holed: 0, left: []}));
  for (const r of rounds) for (const f of Object.values(r.holes)) (f.puttsFt || []).forEach((feet, i) => {
    if (feet === null || (i || f.firstPutt?.source === 'preset') && openEnded(feet, i)) return;
    const q = rows.find(x => feet >= x.b[0] && feet < x.b[1]), left = f.puttsFt[i + 1];
    q.n++;
    if (i === f.putts - 1) q.holed++;
    else if (left != null) q.left.push(left);
  });
  return rows.map(({left, ...q}) => ({...q, leaves: left.length, left: left.length ? median(left) : null}));
}
export function shotTable(rounds, part, unit = 'yd') {
  const keyed = new Map(), put = (key, words, sort) => { if (!keyed.has(key)) keyed.set(key, {key, words, sort, n: 0, sg: 0, on: 0, left: [], where: []}); return keyed.get(key); };
  for (const r of rounds) for (const f of Object.values(r.holes)) if (f.parts) f.shots.forEach((s, i) => {
    if (s.cat !== part || s.sg === null) return;
    const par3 = s.lie === 'tee' && f.par === 3, band = SHOT_BANDS.findIndex(b => s.from >= b[0] && s.from < b[1]);
    const q = part === 'driving' ? put(s.club || '?', s.club ? clubName(s.club) : 'No club saved', s.club ? 0 : 1) : part === 'short' ? put(s.lie, {rough: 'From the rough', fairway: 'From short grass', sand: 'From sand', recovery: 'Recovery'}[s.lie] || 'Other', 0)
      : par3 ? put('par3', 'Par 3 tee shots', 9) : put(band, bandWords(SHOT_BANDS[band], unit), band);
    q.n++; q.sg += s.sg;
    if (part === 'driving' ? f.fairway === true : s.endLie === 'green' || s.endLie === 'hole') q.on++;
    if (i === f.shots.length - 1 && f.firstPutt) q.left.push(f.firstPutt.feet);
    if (s.sg < 0) q.where.push(f.number);
  });
  return [...keyed.values()].map(q => ({...q, hole: mostCommon(q.where)})).sort((a, b) => a.sort - b.sort || b.n - a.n);
}

// ---- the painted hole, with the ground that gains on his handicap lit ----
const zoneMemo = new Map();
function zoneValues(number, tee, ref, map, w, h, step) {
  const key = [number, tee, ref, w, h, map.k, map.x, map.y].join('|');
  if (zoneMemo.has(key)) return zoneMemo.get(key);
  const hole = HOLES[number], from = teeReference(number, tee)?.point || hole.tee, yards = distanceYards(number, from, hole.green), start = expected('tee', yards, ref);
  const rule = finishRule(number, {fromLie: 'tee', fromYards: yards, ref}), cols = Math.ceil(w / step) + 1, rows = Math.ceil(h / step) + 1, raw = new Float32Array(cols * rows), near = hole.par === 3 ? 40 : 120;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    // Past the edge of the hole's own map the value fades away from the edge, so the gold rounds off and is never cut straight.
    const p = map.back([c * step, r * step]), q = {x: Math.max(.002, Math.min(.998, p.x)), y: Math.max(.002, Math.min(.998, p.y))}, out = p.x === q.x && p.y === q.y ? 0 : distanceYards(number, p, q);
    raw[r * cols + c] = out > 45 || distanceYards(number, from, q) < near ? -1 : Math.max(-1, start - 1 - rule(q).strokes - out * .07);
  }
  // A light blur, so the edge reads as ground and not as squares.
  const out = new Float32Array(raw.length), K = [[0, 0, 4], [1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 1], [1, -1, 1], [-1, 1, 1], [-1, -1, 1]];
  let from2 = raw, to = out;
  for (let pass = 0; pass < 2; pass++) {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { let t = 0, k = 0; for (const [x, y, q] of K) { const rr = r + y, cc = c + x; if (rr < 0 || cc < 0 || rr >= rows || cc >= cols) continue; t += from2[rr * cols + cc] * q; k += q; } to[r * cols + c] = t / k; }
    [from2, to] = [to, from2];
  }
  const value = {z: from2, cols, rows, step};
  if (zoneMemo.size > 24) zoneMemo.delete(zoneMemo.keys().next().value);
  zoneMemo.set(key, value);
  return value;
}
function paintZone(canvas, {z, cols, rows, step}, w, h) {
  const k = Math.min(3, globalThis.devicePixelRatio || 1), ctx = canvas.getContext('2d');
  canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
  const small = document.createElement('canvas'), sc = small.getContext('2d'), im = sc.createImageData(cols, rows);
  small.width = cols; small.height = rows;
  for (let i = 0; i < z.length; i++) { const v = z[i], t = v >= 0 ? Math.min(1, v) : Math.min(1, -v / .3); im.data.set(v >= 0 ? [255, 214, 120, 255 * (.12 + .4 * t)] : [4, 12, 9, 255 * .5 * t], i * 4); }
  sc.putImageData(im, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.drawImage(small, -step / 2, -step / 2, cols * step, rows * step);
  const line = (level, colour, width) => {
    ctx.beginPath();
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
      const a = z[r * cols + c], b = z[r * cols + c + 1], d = z[(r + 1) * cols + c + 1], e = z[(r + 1) * cols + c], pts = [];
      const cut = (p, q, x1, y1, x2, y2) => { if ((p - level) * (q - level) < 0) { const t = (level - p) / (q - p); pts.push([(x1 + (x2 - x1) * t) * step, (y1 + (y2 - y1) * t) * step]); } };
      cut(a, b, c, r, c + 1, r); cut(b, d, c + 1, r, c + 1, r + 1); cut(e, d, c, r + 1, c + 1, r + 1); cut(a, e, c, r, c, r + 1);
      for (let i = 0; i + 1 < pts.length; i += 2) { ctx.moveTo(...pts[i]); ctx.lineTo(...pts[i + 1]); }
    }
    ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
  };
  line(0, '#ffe6a6', 1.8); line(.5, '#fff3cf88', .8); line(1, '#fff3cf77', .8);
}
function drawHole(el, number, tee, ref, rows, pin) {
  const w = el.clientWidth, h = el.clientHeight, s = survey(number), hole = HOLES[number], from = teeReference(number, tee)?.point || hole.tee;
  if (!w || !h) return;
  const pts = [from, hole.green, ...rows.map(r => r.end)].map(s.toMap).filter(Boolean), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = Math.min((w - 90) / Math.max(1, x1 - x0), (h - 112) / Math.max(1, y1 - y0), 1.5);
  const x = w / 2 - k * (x0 + x1) / 2, y = h / 2 + 18 - k * (y0 + y1) / 2, at = p => { const q = s.toMap(p); return [x + q[0] * k, y + q[1] * k]; };
  const map = {k: +k.toFixed(4), x: Math.round(x), y: Math.round(y), back: ([px, py]) => s.fromMap([(px - x) / k, (py - y) / k])};
  Object.assign(el.querySelector('img:not(.under)').style, {left: x + 'px', top: y + 'px', width: 1600 * k + 'px', height: 1600 * k + 'px'});
  const f = v => v.toFixed(1), [tx, ty] = at(from), [gx, gy] = at(pin || hole.green);
  const dots = [...rows].sort((a, b) => a.on - b.on).map(r => { const [px, py] = at(r.end); return r.wet
    ? '<g transform="translate(' + f(px) + ' ' + f(py) + ')"><circle r="7" fill="#fffef2" stroke="#b6371f" stroke-width="2"/><path d="M-3-3 3 3M3-3-3 3" stroke="#b6371f" stroke-width="2.2" stroke-linecap="round"/></g>'
    : '<circle cx="' + f(px) + '" cy="' + f(py) + '" r="6.2" fill="' + (r.on ? '#1563af' : '#fffef2') + '" stroke="' + (r.on ? '#fffef2' : '#10231a') + '" stroke-width="2"/>'; }).join('');
  el.querySelector('svg').innerHTML = '<path d="M' + f(tx) + ' ' + f(ty) + 'L' + f(gx) + ' ' + f(gy) + '" stroke="#fffef2" stroke-width="1.6" stroke-dasharray="2 6" stroke-linecap="round" opacity=".7"/>' +
    '<path d="M' + f(gx) + ' ' + f(gy) + 'v-30" stroke="#10231a" stroke-width="4"/><path d="M' + f(gx) + ' ' + f(gy) + 'v-30" stroke="#fffef2" stroke-width="2"/><path d="M' + f(gx + 1) + ' ' + f(gy - 30) + 'l17 5-17 7z" fill="#e8402a"/>' + dots +
    '<circle cx="' + f(tx) + '" cy="' + f(ty) + '" r="11" fill="#fffef2" stroke="#10231a" stroke-width="1.5"/><text x="' + f(tx) + '" y="' + f(ty + 5) + '" text-anchor="middle" font-size="14" font-weight="750" fill="#10231a">' + teeName(tee)[0] + '</text>';
  // The picture first; the lit ground a moment later, so the page never waits for it.
  const paint = () => { if (el.isConnected) paintZone(el.querySelector('canvas'), zoneValues(number, tee, ref, map, w, h, 4), w, h); };
  globalThis.requestAnimationFrame ? requestAnimationFrame(() => setTimeout(paint, 0)) : paint();
}
// A small square of the painted hole round its green, `wide` metres across.
const thumb = (number, wide = 110) => {
  const s = survey(number), h = HOLES[number], g = s.green, perMetre = (s.toMap({x: h.green.x + 1, y: h.green.y})[0] - g[0]) / h.widthM, k = 64 / (wide * perMetre);
  return '<i class="g55-thumb" aria-hidden="true" style="background-image:url(' + s.art + ');background-size:' + f0(1600 * k) + 'px;background-position:' + f0(32 - g[0] * k) + 'px ' + f0(32 - g[1] * k) + 'px"></i>';
};
const f0 = v => v.toFixed(0);
export const courseStrip = (holes, marked = [], against = 'your handicap') => {
  // Both nines share the full-course scale so equal results have equal bar heights.
  const top = Math.max(.4, ...holes.map(x => Math.abs(x.gain || 0)));
  const hole = x => {
    const v = x.gain || 0, pct = Math.min(100, Math.abs(v) / top * 100).toFixed(0);
    const score = x.gain === null ? 'no score yet' : Math.abs(v) < .05 ? 'level with ' + against :
      one(Math.abs(v)) + (v > 0 ? ' better' : ' worse') + ' than ' + against;
    return '<button type="button" data-go="stats/gain-zone/' + x.n + '" class="' + (marked.includes(x.n) ? 'on' : '') + '" aria-label="Hole ' + x.n + ', ' + esc(score) + '">' +
      '<span><i style="height:' + (v > 0 ? pct : 0) + '%"></i></span><span><i style="height:' + (v < 0 ? pct : 0) + '%"></i></span><b>' + x.n + '</b></button>';
  };
  const nine = (name, group) => '<h3 class="g55-nine">' + name + '</h3><div class="g55-strip" role="group" aria-label="' + name + ', compared with ' + esc(against) + '">' + group.map(hole).join('') + '</div>';
  return nine('Front 9', holes.slice(0, 9)) + nine('Back 9', holes.slice(9));
};
export const findRow = f => '<button type="button" class="g55-find" data-go="' + f.path + '">' + thumb(f.hole) + '<span><b>' + esc(f.title) + '</b><small>' + esc(f.line) + '</small></span><strong>' + one(f.save) + '</strong>' + icon('chevron') + '</button>';
const sampleNote = '<div class="sample-stats-source"><span>Sample rounds · Read-only</span><button type="button" class="link" data-exit-sample>My stats</button></div>';
const bar55 = (path, label, title) => '<div class="sub-bar"><button type="button" class="back dark" data-go="' + path + '" aria-label="Back to ' + label + '">' + icon('left') + label + '</button><b>' + title + '</b></div>';
const gainHeader = ctx => ctx.fromHome ? bar55('home', 'Home', 'Gain Zone') : bar55('stats', ctx.sample ? 'Sample stats' : 'Stats', 'Gain Zone');

export function renderGainZonePage(root, ctx) {
  const {locked = false, sample = false, hole = null, go, onExitSample} = ctx;
  const wire = () => { root.onclick = e => {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    if (b.hasAttribute('data-exit-sample')) onExitSample?.();
    else if (b.dataset.tee55) { pickedTee = b.dataset.tee55; const y = root.scrollTop; renderGainZonePage(root, {...ctx, tee: pickedTee}); root.scrollTop = y; }
    else if (b.dataset.hole55) go('stats/gain-zone/' + b.dataset.hole55, {replace: true});
    else if (b.dataset.go) go(b.dataset.go);
  }; };
  root.dataset.page = 'gain-zone';
  if (locked) {
    root.innerHTML = '<div class="page stats-page g55">' + gainHeader(ctx) + '<div class="page-body"><h1 class="g55-h1">Off in competitions</h1><p class="g55-sub">Gain Zone gives club advice, so it waits until your competition round is saved.</p></div></div>';
    return wire();
  }
  return HOLE_NUMBERS.includes(hole) ? holePage(root, ctx, wire) : findPage(root, ctx, wire);
}
function findPage(root, ctx, wire) {
  const {book, sample} = ctx, d = findShots(book.entries(), ctx), marked = d.finds.flatMap(f => f.holes || []);
  const strip = d.rounds ? '<section class="g55-course"><h2>Hole by hole</h2><p class="g55-note">Compared with ' + esc(d.against) + '</p>' +
    courseStrip(d.holes, marked, d.against) + '<p class="g55-hint">Tap a hole to see your tee shots.</p></section>' : '';
  let top;
  if (d.need) top = '<h1 class="g55-h1">' + (d.rounds ? plural(d.need, 'more round') + ' to go' : 'Find your shots') + '</h1><p class="g55-sub">Track from tee to cup to see where you can save shots at Roscommon.</p>' +
    '<label class="g55-count" for="g55Progress">' + d.rounds + ' of ' + FIND_ROUNDS + ' rounds tracked</label>' +
    '<progress class="g55-progress" id="g55Progress" max="' + FIND_ROUNDS + '" value="' + d.rounds + '">' + d.rounds + ' of ' + FIND_ROUNDS + '</progress>' + (sample ? '' : '<button type="button" class="btn btn-line wide" data-go="sample-stats/gain-zone">See a sample</button>');
  else if (!d.finds.length) top = '<h1 class="g55-h1">No clear leak</h1><p class="g55-sub">Nothing in your last ' + plural(d.rounds, 'round') + ' stands out from luck. Keep tracking and this page will say when something does.</p>';
  else top = '<div class="g55-hero"><b>' + one(d.total) + '</b><p>shots to find<span>a round at Roscommon</span></p></div>';
  root.innerHTML = '<div class="page stats-page g55 g55-overview">' + gainHeader(ctx) + (sample ? sampleNote : '') + '<div class="page-body">' + top + strip +
    (d.finds.length ? '<section class="g55-finds" aria-label="Your biggest savings">' + d.finds.map(findRow).join('') + '</section><p class="g55-note">From your last ' + plural(d.rounds, 'round') + '. A saving based on only a few shots is marked down.</p>' : '') + '</div></div>';
  wire();
}
function holePage(root, ctx, wire) {
  const {book, sample, unit = 'yd', hole: n, pick} = ctx, u = unit === 'm' ? 'm' : 'yd', entries = book.entries(), card = cardOf(ctx, entries), par = HOLES[n].par;
  const tee = teeShownFor(ctx, entries, card), data = gainRounds(entries, {...ctx, tee}), all = gainRounds(entries, ctx).rounds, t = holeTees(data.rounds, n, clubOrder(all)), s = t.split;
  const tees = TEE_COLORS.filter(c => c === tee || entries.some(e => e.finishedAt && e.source !== 'practice' && (e.state?.tee || 'white') === c));
  const info = holeInfo(n, tee, card), length = u === 'm' ? info.metres : info.yards, target = par === 3 ? 'on the green' : 'on the fairway';
  const gross = data.rounds.map(r => r.holes[n].gross).filter(v => v !== null), prev = n === 1 ? 18 : n - 1, next = n === 18 ? 1 : n + 1;
  const last = [...t.rows].at(-1), advice = pick?.(n, tee) || null;
  const side = (x, on) => '<div class="g55-side' + (on ? ' on' : '') + '"><b>' + esc(x.label) + '</b><p><strong>' + one(x.gross) + '</strong> average</p><small>' + (x.wet >= x.n / 2 ? x.wet + ' of ' + x.n + (t.rows.some(r => r.wet && lieAt(n, r.end) === 'water') || par === 3 ? ' in the water' : ' penalties') : x.on + ' of ' + x.n + ' ' + target) + '</small></div>';
  let lead;
  if (!t.rows.length) lead = '<h2>No tee shots yet</h2><p class="g55-sub">The gold ground is where a tee shot gains on ' + esc(data.against) + '. Your own appear once a tracked round is saved.</p>';
  else if (s) lead = '<div class="g55-lead"><h2>' + (s.up ? 'Take the ' : 'Drop to the ') + esc(clubName(s.good.top).replace(/^Driver$/, 'driver')) + '</h2><p><b>' + one(Math.max(.1, s.save)) + '</b> a round</p></div><div class="g55-sides">' + (s.up ? side(s.good, true) + side(s.bad) : side(s.bad) + side(s.good, true)) + '</div>';
  else {
    // No club clearly better: say what is known, most useful first.
    const miss = t.rows.filter(r => !r.on), right = par > 3 ? miss.filter(r => sideOf(n, r.end) === 'right').length : 0, lean = Math.max(right, miss.length - right), way = right > miss.length - right ? 'right' : 'left', top = [...t.clubs].sort((a, b) => b.n - a.n), avgText = gross.length ? 'You average ' + one(mean(gross)) + ' here.' : '';
    if (par > 3 && miss.length >= 5 && miss.length * 2 >= t.rows.length && lean / miss.length >= .75) lead = '<h2>You miss ' + way + '</h2><p class="g55-sub">' + lean + ' of ' + t.rows.length + ' finished ' + way + ' of the fairway. ' + avgText + '</p>';
    else if (t.rows.length < 6) lead = '<h2>Early days here</h2><p class="g55-sub">' + plural(6 - t.rows.length, 'more tee shot') + ' and Gain Zone can start to compare your clubs. ' + avgText + '</p>';
    else if ((top[1]?.n || 0) < 3) lead = '<h2>One club so far</h2><p class="g55-sub">You nearly always hit ' + esc(clubName(top[0]?.club || 'the same club')).replace(/^Driver$/, 'driver') + ' here. Three shots with another club would show which is better. ' + avgText + '</p>';
    else lead = '<h2>No club stands out</h2><p class="g55-sub">Your clubs finish about as well as each other here. ' + avgText + '</p>';
  }
  const agree = !advice ? '' : s && advice === s.good.top ? 'The Caddie picks it too.' : 'The Caddie picks ' + clubName(advice).replace(/^Driver$/, 'driver') + ' here.';
  const facts = [t.rows.length && s ? plural(t.rows.length, 'tee shot') + (t.rows.length < 20 ? ', so an early read' : '') + '.' : '', agree].filter(Boolean).join(' ');
  root.innerHTML = '<div class="page stats-page g55 g55-hole">' + bar55('stats/gain-zone', 'Gain Zone', '') + (sample ? sampleNote : '') +
    '<div class="g55-nav"><button type="button" data-hole55="' + prev + '" aria-label="Hole ' + prev + '">' + icon('left') + '</button><p><b>Hole ' + n + '</b><span>Par ' + par + (Number.isFinite(length) ? ', ' + length + ' ' + u : '') + ', ' + teeName(tee) + ' tees</span></p><button type="button" data-hole55="' + next + '" aria-label="Hole ' + next + '">' + icon('chevron') + '</button></div>' +
    '<figure class="g55-map" role="img" aria-label="Hole ' + n + ' with ' + plural(t.rows.length, 'tee shot') + '. Gold ground gains on ' + esc(data.against) + '."><img class="under" alt="" src="' + survey(n).art + '"><img alt="" src="' + survey(n).art + '"><canvas></canvas><svg aria-hidden="true"></svg><figcaption>© OSM · GSI / OPW</figcaption></figure>' +
    '<p class="g55-key"><span><i class="z"></i>Gains</span>' + (t.rows.some(r => r.on) ? '<span><i class="on"></i>' + (par === 3 ? 'Green' : 'Fairway') + '</span>' : '') + (t.rows.some(r => !r.on && !r.wet) ? '<span><i class="off"></i>Missed</span>' : '') + (t.rows.some(r => r.wet) ? '<span><i class="wet"></i>Penalty</span>' : '') + '</p>' +
    '<div class="page-body">' + lead + (facts ? '<p class="g55-note">' + esc(facts) + '</p>' : '') +
    (t.unpaid.length ? '<p class="g55-warn">' + plural(t.unpaid.length, 'ball') + ' in the water ' + (t.unpaid.length === 1 ? 'has' : 'have') + ' no penalty saved, so your score there may be too low.' + (sample ? '' : ' <button type="button" class="link" data-go="round/' + t.unpaid.at(-1).id + '">Check that round</button>') + '</p>' : '') +
    (t.clubs.length > 1 || t.clubs.length && !s ? '<table class="g55-table"><thead><tr><th scope="col">Club</th><th scope="col">Shots</th><th scope="col">' + (par === 3 ? 'Greens' : 'Fairways') + '</th><th scope="col">Average</th></tr></thead><tbody>' + t.clubs.map(c => '<tr><th scope="row">' + esc(clubName(c.club)) + '</th><td>' + c.n + '</td><td>' + c.on + '</td><td>' + (c.gross ? one(c.gross) : '–') + '</td></tr>').join('') + '</tbody></table>' : '') +
    (tees.length > 1 ? '<div class="seg g55-tees" role="group" aria-label="Tees">' + tees.map(c => '<button type="button" data-tee55="' + c + '" aria-pressed="' + (c === tee) + '">' + teeName(c) + '</button>').join('') + '</div>' : '') +
    (last?.id && !sample ? '<button type="button" class="g55-more" data-go="' + esc(eliteRoute('replay', {hole:n, id:last.id})) + '"><span>Replay this hole · ' + esc(dayText(last.date)) + '</span>' + icon('chevron') + '</button>' : '') +
    (sample ? '' : forecastPanel(entries, n, tee)) + '</div></div>';
  wire();
  const el = root.querySelector('.g55-map'), draw = () => drawHole(el, n, tee, data.ref, t.rows, null);
  draw();
  if (!groundComplete(n)) whenGroundComplete(n).then(() => { if (el.isConnected) { zoneMemo.clear(); draw(); } });
  if (globalThis.ResizeObserver) { let w = el.clientWidth; new ResizeObserver(() => { if (el.isConnected && el.clientWidth !== w) { w = el.clientWidth; draw(); } }).observe(el); }
}

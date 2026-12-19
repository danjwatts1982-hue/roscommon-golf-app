// The Gain Zone — TrackMan-style positive strokes-gained target window on the real hole,
// overlaid with the golfer's own last 20 tracked tee shots.
// 42.0.9: the area is called "Where shots gain strokes" on every screen (item 3), and its grid is valued by the tee planner's
// own finish rule (item 2). Always hidden in Competition mode.
import {esc, icon, plural, yardsIn} from './ui.js?v=ux-r451241r3';
import {HOLES, distanceYards, lieAt, onGreen} from './map.js?v=ux-r451241r3';
import {expected, holeFacts, YARDSTICKS} from './facts.js?v=ux-r451241r3';
import {isClubHoleEligible, shotFinish, puttStartForDistance, roundCardHole} from './round.js?v=ux-r451241r3';
import {DAY} from './map-palette.js?v=ux-r451241r3';
import {HOLE_NUMBERS, teeReference} from './course.js?v=ux-r451241r3';
import {holeMiniSvg} from './round-story.js?v=ux-r451241r3';
import {TEE_COLORS, teeName, holeInfo, teesForCard, defaultTeeForCard} from './tee-cards.js?v=ux-r451241r3';
import {finishRule, boundaries} from './teeplan.js?v=ux-r451241r3';
import {groundState, groundComplete, whenGroundComplete} from './wind.js?v=ux-r451241r3';

export const MIN_GAIN_ZONE_SHOTS = 10;
// 42.0.9 (item 3): the area's one name, on the Stats page and the hole screen.
export const GAIN_AREA_NAME = 'Where shots gain strokes';
// 42.0.10 (item 4, review p2 #02): the shading is named for what it is, the app's model: "Modelled gain area". The count beside
// it is each shot's recorded result ("19 of 20 gained or broke even"), not where its dot sits: the two answer different questions.
export const GAIN_SHADE_NAME = 'Modelled gain area';
// A tee shot that finished this close to the aim saved with it finished on its aim.
export const ON_AIM_YD = 10;

function validPt(p) {
  return !!p && Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;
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
      yards: distanceYards(holeNum, first.pos, end),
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
      : 'Finish inside the green window to gain strokes against ' + (YARDSTICKS[ref]?.short || 'an 18 handicap') + '.'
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
// "10 lost · All 10 on your aim" / "3 lost · 2 short · 1 left" (42.0.9: "10 outside ...", where outside meant lost strokes)
function outsideWords(a) {
  if (!a.outside) return ['None lost', 'Every shot gained or broke even'];
  const sides = sideList(a.restSides), single = !a.outOnAim && SIDES.filter(k => a.restSides[k] > 0).length === 1;
  const parts = [a.outOnAim ? (a.outOnAim === a.outside ? 'All ' + a.outOnAim + ' on your aim' : a.outOnAim + ' on your aim') : '',
    ...(single && a.outside > 1 ? ['All ' + SIDES.find(k => a.restSides[k] > 0)] : sides)];
  return [a.outside + ' lost', parts.filter(Boolean).join(' · ')];
}
const supNote = n => !n ? '' : ' ' + (n === 1 ? '1 of them had its club changed' : n + ' of them had their club changed') + ' after the Caddie’s aim was saved, so that aim does not count.';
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
// One plain line per tee: "3 shots · 3 short", from that tee's measured shots (computeGainZone()'s own counts). 42.0.9: shots
// that finished on their aim outside the area are counted as that, never as short, long, left or right.
function teeLine(t, par) {
  if (!t.measured) return t.estimated ? plural(t.estimated, 'estimated shot') + ', not counted' : 'No tee shots yet';
  const z = t.advice, a = t.check;
  const greens = par === 3 && z.inZone && z.shots.filter(s => s.gained).every(s => s.lie === 'green');
  const bits = [plural(t.measured, 'shot'), z.inZone ? z.inZone + (greens ? ' on the green' : ' gained or broke even') : '',
    a.outOnAim ? a.outOnAim + ' on your aim, lost strokes' : '', ...sideList(a.restSides),
    t.notValued ? t.notValued + ' not valued' : ''];
  return bits.filter(Boolean).join(' · ') + (t.estimated ? ' · ' + t.estimated + ' estimated, not counted' : '');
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

// 42.0.9 (item 3): the page is named after its area, "Where shots gain strokes" (was "Safest target"): the area is the app's
// estimate of where a tee shot gains strokes against the benchmark chosen in Stats, not a target and not a promise of safety.
const pageHead = (sample) => '<div class="sub-bar"><button type="button" class="back dark" data-go="stats">' + icon('left') + (sample ? 'Sample stats' : 'Stats') + '</button><b>' + GAIN_AREA_NAME + '</b></div>';
// What the area is, in plain words (computeGainZone()'s zoneDesc keeps its own words for Stats).
const estimateWords = (from, ref) => 'the app’s estimate of where a tee shot from ' + from + ' gains strokes against ' + (YARDSTICKS[ref]?.short || 'an 18 handicap') + '.';
const areaDesc = (par, from, ref) => (par === 3 ? 'On this par 3 the area is mostly the green: ' : 'The shaded area is ') + estimateWords(from, ref);
// The aim saved with a shot, drawn as a small ring with four ticks (the card's ink). data-aim-mark: for the checks.
const aimMark = (x, y) => '<g class="gz-aim-mark" data-aim-mark="true" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="5.2"/>' +
  '<path d="M' + (x - 8).toFixed(1) + ' ' + y.toFixed(1) + 'H' + (x - 2.6).toFixed(1) + 'M' + (x + 2.6).toFixed(1) + ' ' + y.toFixed(1) + 'H' + (x + 8).toFixed(1) +
  'M' + x.toFixed(1) + ' ' + (y - 8).toFixed(1) + 'V' + (y - 2.6).toFixed(1) + 'M' + x.toFixed(1) + ' ' + (y + 2.6).toFixed(1) + 'V' + (y + 8).toFixed(1) + '"/></g>';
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

export function renderGainZonePage(root, ctx) {
  const {book, hole = 6, ref = 'h18', unit = 'yd', sample = false, locked = false, longestClubs = [], go, onExitSample} = ctx;
  const u = unit === 'm' ? 'm' : 'yd';
  const holeNum = HOLE_NUMBERS.includes(Number(hole)) ? Number(hole) : 6;
  root.dataset.page = 'gain-zone';

  const sampleBanner = sample
    ? '<div class="sample-stats-source"><span>Sample rounds · Read-only</span><button type="button" class="link" data-exit-sample>My stats</button></div>'
    : '';

  if (locked) {
    root.innerHTML = '<div class="page stats-page gz-page">' + pageHead(sample) +
      '<div class="page-body"><section class="card cd-locked"><h2>Off in competitions</h2>' +
      '<p class="muted">This page is tee-shot advice, so it is off while a competition round is in play.</p></section></div></div>';
    root.onclick = e => { const b = e.target.closest('button'); if (b?.dataset.go) go(b.dataset.go); };
    return;
  }
  const holePills = HOLE_NUMBERS.map(n =>
    '<button type="button" class="gz-hpill' + (n === holeNum ? ' on' : '') + '" data-gz-hole="' + n + '" aria-pressed="' + (n === holeNum) + '">' + n + '</button>'
  ).join('');
  // 42.0.9 (item 2, B's D2): the area rests on the hole's ground heights (the planner's rule asks whether trees stand between a
  // finish and the green), so it is worked out once they are complete, never from half-loaded ground: the same area before and
  // after a reload. Until then (a moment, the first time a hole is opened) the page says so.
  if (!groundComplete(holeNum) && !ctx.groundWaited) {
    root.innerHTML = '<div class="page stats-page gz-page">' + pageHead(sample) + sampleBanner +
      '<div class="page-body gz-body"><section class="gz-map-card"><p class="gz-working" role="status" data-gz-waiting="' + holeNum + '">Working out where shots gain strokes on hole ' + holeNum + '…</p></section></div></div>';
    root.onclick = e => { const b = e.target.closest('button'); if (b?.dataset.go) go(b.dataset.go); else if (b?.hasAttribute('data-exit-sample')) onExitSample?.(); };
    whenGroundComplete(holeNum).then(() => {
      if (root.dataset.page === 'gain-zone' && root.querySelector('[data-gz-waiting="' + holeNum + '"]')) renderGainZonePage(root, {...ctx, groundWaited: true});
    });
    return;
  }

  const entries = book.entries();
  const gz = computeGainZone(entries, holeNum, {ref, longestClubs});   // every tee shot, from every tee: the dots on the map
  const ev = teeShotEvidence(entries, holeNum);   // the same tee shots, shot for shot (42.0.1): estimated ones wear a dashed ring
  const aims = teeShotAims(entries, holeNum);     // 42.0.9: and the aim saved with each, shot for shot
  // 42.0.7 (item 11): the advice is for one tee, from that tee's measured tee shots only (teeAdvice). The tees listed are the
  // golfer's card's (men Blue, White, Green; women Green, Red), any other tee with shots here, and the tee shown.
  const card = cardOf(ctx, entries);
  const tee = teeShownFor(ctx, entries, card);
  const byTee = Object.fromEntries(TEE_COLORS.map(t => [t, teeAdvice(entries, holeNum, t, {ref, longestClubs})]));
  const tees = TEE_COLORS.filter(t => teesForCard(card).includes(t) || t === tee || byTee[t].count > 0);
  const courseEvidence = HOLE_NUMBERS.map(n => teeShotEvidence(entries, n)).reduce((a,e) => ({measured:a.measured+e.measured, estimated:a.estimated+e.estimated}), {measured:0, estimated:0});
  const mine = byTee[tee], advice = mine.advice, firm = mine.firm, check = mine.check;
  // The gold area is the one from the tee shown: where shots gain strokes once its advice is firm, a benchmark until then.
  const pic = advice;
  const aimPoints = [];
  for (const a of aims) if (a.aim && !aimPoints.some(p => samePoint(p, a.aim))) aimPoints.push(a.aim);
  const svgOverlay = ({px, py}) => {
    const cellsSvg = '<g fill="#e8bf4d" fill-opacity="0.5">' + pic.cells.map(c => {
      const x1 = px({x: c.x - c.w / 2, y: c.y - c.h / 2});
      const y1 = py({x: c.x - c.w / 2, y: c.y - c.h / 2});
      const x2 = px({x: c.x + c.w / 2, y: c.y + c.h / 2});
      const y2 = py({x: c.x + c.w / 2, y: c.y + c.h / 2});
      return '<rect x="' + (Math.min(x1, x2) - 0.5).toFixed(1) + '" y="' + (Math.min(y1, y2) - 0.5).toFixed(1) +
        '" width="' + (Math.abs(x2 - x1) + 1.0).toFixed(1) + '" height="' + (Math.abs(y2 - y1) + 1.0).toFixed(1) + '"/>';
    }).join('') + '</g>';
    // 42.0.9 (item 3): each aim saved with a tee shot here, once, under the dots (data-aim-mark: for the checks).
    const aimsSvg = aimPoints.map(p => aimMark(px(p), py(p))).join('');
    // 42.0.1: an estimated finish wears a dashed ring (dashed = estimated, tokens.md), on any surface.
    // 42.0.8 (item 1): a shot with no recorded drop wears a square frame; a shot that cannot be valued is a hollow ring with a
    // slash, neither gained nor lost. Both drawn in the card's ink (currentColor), so the tokens decide the colour.
    const dotsSvg = gz.shots.map((s, i) => {
      const x = px(s.end), y = py(s.end), sx = x.toFixed(1), sy = y.toFixed(1);
      // data-shot / data-drop-missing / data-aim: what the dot says, for the checks (d.r308-1, d.r309-3), not for styling.
      const aim = aims[i]?.aim ? (aims[i].onAim ? 'on' : 'off') : 'none';
      return '<g class="gz-dot" data-shot="' + (s.sg === null ? 'not-valued' : s.gained ? 'gained' : 'lost') + '"' + (s.dropMissing ? ' data-drop-missing="true"' : '') + ' data-aim="' + aim + '">' +
        (s.dropMissing ? '<rect class="gz-nodrop-mark" x="' + (x - 6.5).toFixed(1) + '" y="' + (y - 6.5).toFixed(1) + '" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.2"/>' : '') +
        (s.sg === null
        ? '<g class="gz-nv-mark" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="' + sx + '" cy="' + sy + '" r="3.8"/><path d="M' + (x - 2.9).toFixed(1) + ' ' + (y + 2.9).toFixed(1) + 'L' + (x + 2.9).toFixed(1) + ' ' + (y - 2.9).toFixed(1) + '"/></g>'
        : s.gained
        ? '<circle cx="' + sx + '" cy="' + sy + '" r="4.2" fill="#00566e" stroke="#fffdf6" stroke-width="1.4"/>'
        : '<circle cx="' + sx + '" cy="' + sy + '" r="3.8" fill="#fffdf6" stroke="#943509" stroke-width="2"/>') +
        (ev.flags[i] ? '<circle class="gz-est-ring" cx="' + sx + '" cy="' + sy + '" r="7" fill="none" stroke="#14281f" stroke-width="1.3" stroke-dasharray="2.2 1.8"/>' : '') + '</g>';
    }).join('');
    return cellsSvg + aimsSvg + dotsSvg;
  };

  // 42.0.9 (item 3): the area and the aim, judged separately. "0 of 10 in the area where shots gain strokes", what finished
  // outside it ("10 outside · All 10 on your aim"; a shot on its aim is never "short" or a miss), and "10 of 10 finished within
  // 10 yd of your aim" (shots with no aim saved are compared with nothing). data-*: the counts, for the checks.
  const [outBig, outSmall] = outsideWords(check);
  const tilesOf = z => '<div class="gz-tiles" data-in-area="' + z.inZone + '" data-valued="' + z.count + '" data-on-aim="' + check.onAim + '" data-aimed="' + check.aimed + '" data-outside-on-aim="' + check.outOnAim + '">' +
      '<div class="gz-tile"><b>' + z.inZone + ' of ' + z.count + '</b><small>gained or broke even</small></div>' +
      '<div class="gz-tile"><b>' + esc(outBig) + '</b><small>' + esc(outSmall) + '</small></div>' +
      (check.aimed ? '<div class="gz-tile gz-tile-aim"><b>' + check.onAim + ' of ' + check.aimed + '</b><small>finished within ' + aimDistance(u) + ' of your aim</small></div>' : '') +
    '</div>' +
    // 42.0.10 (item 1): a shot whose club was changed after the Caddie's aim was saved says so, rather than "no aim was saved".
    (!check.aimed && check.superseded === check.noAim ? '<p class="gz-basis gz-noaim">The club of ' + (check.noAim === 1 ? 'this shot' : 'these shots') + ' was changed after the Caddie’s aim was saved, so that aim does not count and ' + (check.noAim === 1 ? 'it is' : 'they are') + ' not compared with an aim.</p>'
      : !check.aimed ? '<p class="gz-basis gz-noaim">No aim was saved with these shots, so they are not compared with an aim.' + supNote(check.superseded) + '</p>'
      : check.noAim ? '<p class="gz-basis gz-noaim">' + (check.noAim === 1 ? '1 shot had no aim saved, so it is' : check.noAim + ' shots had no aim saved, so they are') + ' not compared with an aim.' + supNote(check.superseded) + '</p>' : '');
  const name = teeName(tee), from = 'the ' + name + ' tees';
  const lengthOf = t => { const info = holeInfo(holeNum, t, card); const v = u === 'm' ? info.metres : info.yards; return Number.isFinite(v) ? v : null; };
  // 42.0.7: one row per tee, the reviewer's table: "White · 178 yd | 3 shots · 3 short | 7 more for advice". A row is the
  // choice of tee; its advice (or its benchmark) is the card below.
  const teeRows = '<section class="card gz-tees-card" aria-labelledby="gzTeesTitle"><h2 class="gz-tees-title" id="gzTeesTitle">Advice from each tee</h2>' +
    '<div class="gz-tees" role="radiogroup" aria-labelledby="gzTeesTitle">' + tees.map(t => {
      const a = byTee[t], len = lengthOf(t);
      return '<button type="button" role="radio" class="gz-tee" data-gz-tee="' + t + '" aria-checked="' + (t === tee) + '">' +
        '<span class="tee-disc tee-disc-' + t + ' gz-tee-disc" aria-hidden="true">' + teeName(t)[0] + '</span>' +
        '<span class="gz-tee-words"><b>' + teeName(t) + (len ? ' · ' + len + ' ' + u : '') + '</b><span>' + esc(teeLine(a, gz.par)) + '</span></span>' +
        '<span class="gz-tee-more">' + (a.firm ? 'Advice ready' : a.more + ' more for advice') + '</span></button>';
    }).join('') + '</div><p class="gz-tees-note">The map keeps the dots from every tee. Your club distances are shared by all tees.</p></section>';
  // 42.0.2 (review 2, fix 3) and 42.0.7: the advice says what it is based on: the measured tee shots from this tee only.
  const basis = '<p class="gz-basis">Based on the last <b>' + plural(advice.count, 'measured tee shot') + '</b> from ' + esc(from) + '.' +
    (mine.estimated ? ' ' + (mine.estimated === 1 ? 'The estimated one is' : 'The ' + mine.estimated + ' estimated ones are') + ' on the map but not in this advice.' : '') +
    (mine.notValued ? ' ' + (mine.notValued === 1 ? 'The one not valued is' : 'The ' + mine.notValued + ' not valued are') + ' on the map but not in this advice.' : '') + '</p>';
  // 42.0.8 (item 1): every tee shot on the map has the value the rest of the app gives it (facts.js holeFacts). What is
  // missing stays visible: shots with no recorded drop, and shots that cannot be valued.
  const noDrop = gz.shots.filter(s => s.dropMissing).length, notValued = gz.shots.filter(s => s.sg === null).length;
  const legendSvg = inner => '<svg class="gz-leg-mark" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' + inner + '</svg>';
  const missingLines = (noDrop ? '<p class="muted small gz-nodrop">' + (noDrop === 1 ? '1 tee shot has no recorded drop' : noDrop + ' tee shots have no recorded drop') +
      ' · valued from where the next shot was played.</p>' : '') +
    (notValued ? '<p class="muted small gz-notvalued">' + (notValued === 1 ? '1 tee shot is not valued' : notValued + ' tee shots are not valued') +
      ': no next shot or putts were recorded. ' + (notValued === 1 ? 'It is' : 'They are') + ' on the map, not in the counts or the advice.</p>' : '');
  const elsewhere = tees.filter(t => t !== tee && byTee[t].firm).map(teeName);
  const statSection = firm
    ? '<section class="card gz-summary-card">' +
      '<h2 class="serif">Your tee shots from ' + esc(from) + '</h2>' +
      // 42.0.10 (item 4): the count is each shot's recorded result, the shading the app's model: say that they differ.
      '<p class="muted small">' + esc(areaDesc(gz.par, from, ref)) + ' “Gained or broke even” is each shot’s recorded result, so a dot can sit outside the shading and still count.' +
        (check.aimed ? ' Each shot is also measured from the aim saved with it.' : '') + '</p>' +
      basis +
      tilesOf(advice) +
      '<div class="gz-tip-box" data-advice="' + mine.tipKind + '">' + esc(mine.tip) + '</div>' +
      '</section>'
    : '<section class="card gz-summary-card gz-bench">' +
      '<h2 class="serif">No advice from ' + esc(from) + ' yet</h2>' +
      '<p class="muted small">The shaded area is a benchmark, not your advice: ' + esc(estimateWords(from, ref)) + '</p>' +
      '<div class="gz-wait"><b>' + mine.valued + ' of ' + MIN_GAIN_ZONE_SHOTS + ' qualifying measured shots</b><progress class="gz-unlock-progress" max="' + MIN_GAIN_ZONE_SHOTS + '" value="' + mine.valued + '" aria-label="Personal advice progress"></progress>' + (mine.valued && Number.isFinite(advice?.inZone) ? '<span>' + advice.inZone + ' of ' + mine.valued + ' gained or broke even · early observation, not advice.</span>' : '') + '<b>' + esc(name + ' · ' + plural(mine.measured, 'measured tee shot')) + '</b><span>Track ' + mine.more + ' more from ' + esc(from) +
        ' for your own advice. It needs ' + MIN_GAIN_ZONE_SHOTS + ' measured here.' + (mine.estimated ? ' ' + plural(mine.estimated, 'estimated shot') + ' from these tees ' + (mine.estimated === 1 ? 'is' : 'are') + ' on the map but not counted.' : '') +
        (mine.notValued ? ' ' + plural(mine.notValued, 'measured shot') + ' from these tees ' + (mine.notValued === 1 ? 'is' : 'are') + ' not valued, so not counted.' : '') + '</span></div>' +
      (elsewhere.length ? '<p class="gz-basis">Your advice from the ' + esc(elsewhere.join(' and ')) + ' tees is ready. Choose that tee above.</p>' : '') +
      '</section>';

  root.innerHTML = '<div class="page stats-page gz-page">' + pageHead(sample) +
    sampleBanner +
    '<div class="page-body gz-body">' +
      '<div class="gz-hstrip" role="group" aria-label="Choose hole">' + holePills + '</div>' +
      '<section class="gz-map-card">' +
        '<div class="gz-map-head"><div><b>Hole ' + holeNum + '</b><small>Par ' + gz.par + ' · Index ' + gz.index + '</small></div>' +
        // 42.0.7: the length of the hole from the tee shown, as the card gives it (the same number as its row below).
        (lengthOf(tee) ? '<div class="gz-map-dist"><b>' + lengthOf(tee) + '</b><small>' + u + ' · ' + esc(name) + ' tees</small></div></div>'
          : '<div class="gz-map-dist"><b>' + yardsIn(pic.teeYards, u) + '</b><small>' + u + ' to centre</small></div></div>') +
        '<div class="gz-svg-wrap">' + holeMiniSvg(holeNum, {extraOverlay: svgOverlay}) + '</div>' +
        '<div class="gz-legend"><span><i class="gz-leg-zone"></i>' + (firm ? GAIN_SHADE_NAME : GAIN_SHADE_NAME + ' (benchmark)') + '</span><span><i class="gz-leg-in"></i>Gained</span><span><i class="gz-leg-out"></i>Lost</span>' + (ev.estimated ? '<span><i class="gz-leg-est"></i>Estimated</span>' : '') +
          (aimPoints.length ? '<span>' + legendSvg('<g fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="8" cy="8" r="4"/><path d="M0.5 8H4M12 8H15.5M8 0.5V4M8 12V15.5"/></g>') + 'Your aim</span>' : '') +
          (notValued ? '<span>' + legendSvg('<circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4.4 11.6L11.6 4.4" stroke="currentColor" stroke-width="1.6"/>') + 'Not valued</span>' : '') +
          (noDrop ? '<span>' + legendSvg('<rect x="1.5" y="1.5" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="8" cy="8" r="3" fill="currentColor"/>') + 'No drop recorded</span>' : '') +
          '<span class="gz-leg-n">' + (gz.shots.length ? 'Last ' + plural(gz.shots.length, 'tee shot') + (ev.estimated ? ', ' + ev.estimated + ' estimated' : '') : 'No tee shots yet') + '</span></div>' +
        missingLines +
      '</section>' +
      teeRows +
      statSection +
      '<section class="card gz-summary-card"><h2>Across the course</h2><p class="muted">' + courseEvidence.measured + ' measured and ' + courseEvidence.estimated + ' estimated recent tee shots across 18 holes.</p>' + (!sample ? '<button type="button" class="btn btn-line wide" data-go="improve">Improve my game</button>' : '') + '</section>' +
      (sample ? "" : forecastPanel(entries, holeNum, tee)) +
    '</div></div>';

  const path = (n, t) => 'stats/gain-zone/' + n + '/' + t;
  root.onclick = e => {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    if (b.hasAttribute('data-exit-sample')) onExitSample?.();
    else if (b.dataset.gzTee && TEE_COLORS.includes(b.dataset.gzTee)) {
      // A view only: drawn again in place, where the golfer is on the page (the address keeps its hole; a hole chosen next
      // carries this tee in its address).
      pickedTee = b.dataset.gzTee;
      const y = root.scrollTop, wy = globalThis.scrollY || 0;
      renderGainZonePage(root, {...ctx, tee: pickedTee});
      root.scrollTop = y; if (wy) globalThis.scrollTo?.(0, wy);
      root.querySelector('[data-gz-tee="' + pickedTee + '"]')?.focus({preventScroll: true});
    }
    else if (b.dataset.gzHole) go(path(b.dataset.gzHole, tee), {replace: true});
    else if (b.dataset.go) go(b.dataset.go);
  };
}

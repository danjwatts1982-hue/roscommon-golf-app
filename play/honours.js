// Release 2, package B: the numbers on Home's honours board (item 8). Derived only; stores nothing.
// One source with the Stats page: best and average come from statsFor() over the last 5 rounds, so the
// board and Stats can never disagree. The longest drive reads the same shot facts the bag uses.
import {statsFor, roundFacts, handicapFor} from './facts.js?v=ux-r451290r1';

const METRES_PER_YARD = 0.9144;

// entries: book.entries(). clubTotal / fullShot: the app's own (as passed to statsFor everywhere).
// Returns {best, average5, longestDrive}; each is null until there is something to show.
//   best:         {total, toPar, date, id}   lowest complete 18 among the last 5 (Stats "Best round"); the latest if tied
//   average5:     {value, rounds}            Stats' average of the complete rounds among the last 5 (value unrounded)
//   longestDrive: {yards, metres, hole, club, date, id}   unrounded distances; see longestDrive() for what counts
//   bestNine:     {total, toPar, par, nine: 'front'|'back', date, id}   release 3 (D9); see bestNineOf()
// Release 3 adds bestNine only: the first three fields are computed exactly as in 41.0.0.
export function honoursFor(entries, { clubTotal = () => null, fullShot = () => true } = {}) {
  const s = statsFor(Array.isArray(entries) ? entries : [], {range: '5', clubTotal, fullShot});
  const bestRound = s.best === null ? null : s.full.filter(r => r.total === s.best).at(-1);
  return {
    best: bestRound ? {total: bestRound.total, toPar: bestRound.toPar, date: bestRound.date, id: bestRound.id} : null,
    average5: Number.isFinite(s.avgScore) ? {value: s.avgScore, rounds: s.full.length} : null,
    longestDrive: longestDrive(s.pool),
    bestNine: bestNineOf(s.pool)
  };
}

// The longest drive in every finished round Stats counts (course rounds; practice only when there are none).
// A drive is the first shot of a par 4 or 5, played from the tee, with the club confirmed by the golfer and a
// measured finish. Left out, so one bad GPS fix or a guess never becomes an honour: a penalty on it or a drop
// after it, an estimated shot, a distance marked for review, and a shot the round itself flags as longer than
// the club can go (the "reads 380 yd" check).
function longestDrive(pool) {
  let top = null;
  for (const r of pool) for (const f of Object.values(r.holes)) {
    const s = driveOf(f);
    if (!s) continue;
    if (!top || s.yards > top.yards) top = {yards: s.yards, metres: s.yards * METRES_PER_YARD, hole: f.number, club: s.club, date: r.date, id: r.id};
  }
  return top;
}
// The hole's drive when it counts for the longest drive (the filters above), else null.
function driveOf(f) {
  const s = f?.shots?.[0];
  if (!s || s.clubEligible === false || s.cat !== 'driving' || s.lie !== 'tee' || s.clubSource !== 'confirmed' || !s.club || s.yards === null ||
      s.penalty || s.dropped || s.approx || s.reviewDistance || f.stretch?.index === 0) return null;
  return s;
}

// ---- Release 3 (package B): honours moments and records. Derived only; nothing is stored. ----
// Every record is "on this phone": it is worked out from the rounds kept here and nothing else.
// Which rounds a record looks at: the finished rounds Stats counts (course rounds; practice rounds only when there
// are none), oldest first. One rule for the whole board.
export function recordRounds(entries) {
  const finished = (Array.isArray(entries) ? entries : []).filter(e => e?.finishedAt)
    .sort((a, b) => new Date(a.finishedAt) - new Date(b.finishedAt));
  const course = finished.filter(e => e.source === 'course');
  return course.length ? course : finished;
}
// roundFacts of a saved round, worked out once per stored state (the book replaces a round's state object whenever it
// changes, so a cached answer is never stale), per handicap and per clubTotal. Rounds and story pages ask for the
// same rounds again and again.
const factsCache = new WeakMap();
export function roundFactsOf(entry, clubTotal = () => null) {
  if (entry?.holes && entry?.out && entry?.state) return entry;
  const hcp = handicapFor(entry), state = entry?.state;
  if (!state || typeof state !== 'object') return roundFacts(entry, 'h18', clubTotal, hcp);
  let byFn = factsCache.get(state);
  if (!byFn) { byFn = new Map(); factsCache.set(state, byFn); }
  const hit = byFn.get(clubTotal);
  if (hit && hit.hcp === hcp && hit.id === entry.id && hit.finishedAt === entry.finishedAt) return hit.rf;
  const rf = roundFacts(entry, 'h18', clubTotal, hcp);
  if (byFn.size > 4) byFn.clear();
  byFn.set(clubTotal, {hcp, id: entry.id, finishedAt: entry.finishedAt, rf});
  return rf;
}
const factsOf = (x, clubTotal) => roundFactsOf(x, clubTotal);
// Complete nines of one round in the order they were played (a 10th-tee start plays the back nine first).
function ninesOf(rf) {
  const nines = [['front', rf.out], ['back', rf.in]].filter(([, x]) => x.scored === 9 && x.pickedUp === 0);
  return rf.startHole > 9 ? nines.reverse() : nines;
}

// D9: the lowest complete nine (all nine holes scored, none picked up) over every finished round on the board's
// rule above; the latest on a tie. pool: roundFacts, oldest first (statsFor's pool).
function bestNineOf(pool) {
  let top = null;
  for (const rf of pool) for (const [nine, x] of ninesOf(rf)) {
    if (!top || x.gross <= top.total) top = {total: x.gross, toPar: x.toPar, par: x.par, nine, date: rf.date, id: rf.id};
  }
  return top;
}

// Earlier rounds than `entry` among `list` (entries or their roundFacts), on the board's rule, as roundFacts oldest
// first. By finish time; a round in play comes after every finished one.
const isFacts = x => !!(x?.holes && x?.out && x?.state && x?.entry);
function earlierFacts(entry, list, clubTotal) {
  const items = (Array.isArray(list) ? list : []).filter(Boolean);
  const given = new Map(items.filter(isFacts).map(x => [x.id, x]));
  const at = entry?.finishedAt ? new Date(entry.finishedAt).getTime() : Infinity;
  return recordRounds(items.map(x => isFacts(x) ? x.entry : x))
    .filter(e => e.id !== entry?.id && new Date(e.finishedAt).getTime() < at)
    .map(e => given.get(e.id) || factsOf(e, clubTotal));
}

// The firsts in one round: holes where this is the first birdie or better on that hole on this phone, i.e. no
// earlier round scored as well against par there. [{hole, gross, par, toPar, kind: 'birdie'|'eagle'|'albatross'}],
// in play order. Each round reads its own card's par. opts.clubTotal is passed to roundFacts.
export function firstsIn(entry, entries = [], {clubTotal = () => null} = {}) {
  if (!entry?.state) return [];
  const rf = factsOf(entry, clubTotal);
  const earlier = earlierFacts(rf.entry || entry, entries, clubTotal);
  const out = [];
  for (const n of rf.order) {
    const f = rf.holes[n];
    if (f.gross === null || f.par === null || f.gross - f.par > -1) continue;
    const toPar = f.gross - f.par;
    const beaten = earlier.some(r => { const g = r.holes[n]; return g && g.gross !== null && g.par !== null && g.gross - g.par <= toPar; });
    if (!beaten) out.push({hole: n, gross: f.gross, par: f.par, toPar, kind: toPar <= -3 ? 'albatross' : toPar === -2 ? 'eagle' : 'birdie'});
  }
  return out;
}

// "Your best here" on the yardage-book page: the lowest score on hole `hole` among the finished rounds (the
// board's rule), with its score against par, the date and the round; the latest on a tie. Null when none.
export function holeBest(hole, entries = [], {clubTotal = () => null} = {}) {
  const n = Number(hole);
  let top = null;
  const items = (Array.isArray(entries) ? entries : []).filter(Boolean);
  const given = new Map(items.filter(isFacts).map(x => [x.id, x]));
  for (const e of recordRounds(items.map(x => isFacts(x) ? x.entry : x))) {
    const rf = given.get(e.id) || factsOf(e, clubTotal), f = rf.holes?.[n];
    if (!f || f.gross === null) continue;
    if (!top || f.gross <= top.gross) top = {hole: n, gross: f.gross, par: f.par, toPar: f.par === null ? null : f.gross - f.par, date: rf.date, id: rf.id};
  }
  return top;
}

// J8-7 (D13): is this saved hole's drive the longest on this phone? The drive must count by the longest-drive filters
// (holeFacts made with the app's clubTotal, so the "reads 380 yd" check applies) and be longer than every other drive
// that counts: the board's longest drive over finished rounds, and the other holes of the round in play
// (opts.round: that round's entry or roundFacts). A first drive with nothing earlier to beat is not an honour.
// Returns false or {yards, metres, hole, club, before: {yards, metres, hole, date, id}}.
export function isLongestDrive(holeFacts, entries = [], {clubTotal = () => null, fullShot = () => true, round = null} = {}) {
  const s = driveOf(holeFacts);
  if (!s) return false;
  let before = honoursFor(entries, {clubTotal, fullShot}).longestDrive;
  if (round) {
    const rf = factsOf(round, clubTotal);
    if (!rf.entry?.finishedAt) for (const f of Object.values(rf.holes)) {
      if (f.number === holeFacts.number) continue;
      const d = driveOf(f);
      if (d && (!before || d.yards > before.yards)) before = {yards: d.yards, metres: d.yards * METRES_PER_YARD, hole: f.number, club: d.club, date: rf.date, id: rf.id};
    }
  }
  if (!before || !(s.yards > before.yards)) return false;
  return {yards: s.yards, metres: s.yards * METRES_PER_YARD, hole: holeFacts.number, club: s.club, before};
}


// Compare like-for-like completed rounds, as of the selected card. Reconstruct
// in playing order so the 18th and 1st are consecutive on a shotgun start.
export function personalMilestones(f, entries, clubTotal) {
  function values(r) {
    if (!r.complete || r.scored !== 18 || r.pickedUp || r.order.length !== 18) return null;
    let run = 0, longest = 0, good = 0, under = 0;
    for (const n of r.order) {
      const h = r.holes[n];
      if (!Number.isInteger(h?.gross) || !Number.isInteger(h.par) || h.pickedUp) return null;
      if (h.gross <= h.par) {
        good++;
        if (h.gross < h.par) under++;
        longest = Math.max(longest, ++run);
      } else run = 0;
    }
    return [r.total, longest, good, under];
  }
  if (!f?.entry?.finishedAt || f.source !== 'course' || f.sample) return null;
  const now = values(f);
  if (!now) return null;
  const previous = earlierFacts(f.entry, entries, clubTotal)
    .filter(r => r.source === 'course' && r.tee === f.tee && r.card === f.card &&
      f.order.every(n => r.holes[n].par === f.holes[n].par))
    .map(values).filter(Boolean);
  const rows = ['Score', 'Bogey-free streak', 'Par or better', 'Birdie or better'].map((label, i) => {
    const value = now[i], before = previous.map(a => a[i]);
    const best = !before.length ? null : i === 0 ? Math.min(...before) : Math.max(...before);
    const status = best == null ? 'baseline' : value === best ? 'tied'
      : (i === 0 ? value < best : value > best) ? 'new' : 'behind';
    return {label, value, best, status};
  });
  return {count:previous.length, rows};
}

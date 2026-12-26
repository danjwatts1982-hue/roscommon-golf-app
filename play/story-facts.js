// Release 3 "Belong", package B: the round story's facts (plan item 7, D9, D10, D11). Pure: derived from
// roundFacts(), story(), pointsStory() and honours.js; stores nothing and changes no number.
//
// Truth (plan rule 1.4): the phone only knows the rounds kept on it. Every record names that scope: the qualifier
// ("Of the 21 rounds on this phone") goes under any headline that claims one, and the short line for the Rounds
// list carries "on this phone" itself. "This year" is the calendar year of the round, among rounds on this phone.
import {story, pointsStory, roundFacts, holeFacts} from './facts.js?v=ux-r451317r1';
import {recordRounds, firstsIn, roundFactsOf} from './honours.js?v=ux-r451317r1';
import {HOLES} from './map.js?v=ux-r451317r1';
import {puttStartForDistance, shotFinish, firstPuttMetres, roundCardHole} from './round.js?v=ux-r451317r1';
import {ordinal, holeWord} from './course.js?v=ux-r451317r1';
import {clubText} from './fix-sheet.js?v=ux-r451317r1';

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const word = n => WORDS[n] ?? String(n);
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const titleOf = n => 'The ' + cap(holeWord(n));
const NAMES = {'-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', '0': 'Par', '1': 'Bogey', '2': 'Double bogey', '3': 'Triple bogey'};
export const scoreWord = (gross, par) => gross === 1 ? 'Hole in one' : NAMES[gross - par] || (gross > par ? '+' + (gross - par) : String(gross - par));

// 42.0.7 (item 15): the ONE list of round checks. Round complete, the Rounds list, the card, the saved hole's review sheet
// and the End-round sheet read it (roundviews.js re-exports it), and the app opens a hole's review only for a hole on it, so
// every warning has a Fix that opens the right control. A round in play: exactly roundFacts().need (nothing changes while
// playing). Finishing and saved rounds add a hole with tracked shots and a saved score but no putt count (Round complete named it
// since 42.0.0; the editor did not know it, so its Fix led back to the summary). Clubs left blank are not a check: they
// wait on "Add your clubs". control: what Fix opens first ('putts', 'score' or 'shots'). facts: roundFacts(entry, 'h18',
// clubTotal) when the caller has it. It lives here because the guide's worker already caches this module.
export function roundChecks(entry, {clubTotal = () => null, facts = null, finishing = false} = {}) {
  if (!entry?.state?.holes) return [];
  const f = facts || roundFacts(entry, 'h18', clubTotal), order = f.order?.length ? f.order : Array.from({length: 18}, (_, i) => i + 1);
  const list = (f.need || []).map(c => ({...c, control: c.kind === 'noscore' ? 'score' : c.kind === 'stretch' ? 'shots' : 'putts'}));
  if ((finishing || entry.finishedAt) && entry.state.tracking !== false) {
    for (const n of order) {
      const h = entry.state.holes[n];
      if (!h || h.pickedUp === true || !Number.isInteger(h.gross) || Number.isInteger(h.putts) || !Array.isArray(h.shots) || !h.shots.length || list.some(c => c.hole === n)) continue;
      list.push({hole: n, kind: 'noputts', shots: h.shots.length, gross: h.gross, text: h.shots.length + (h.shots.length === 1 ? ' shot' : ' shots') + ' · no putt count', action: 'Fix', control: 'putts'});
    }
  }
  return list.sort((a, c) => order.indexOf(a.hole) - order.indexOf(c.hole));
}

// roundFacts is the expensive part (one per round on Rounds): honours.js caches it per stored state.
const factsOf = (x, clubTotal = () => null) => roundFactsOf(x, clubTotal);
const entryOf = x => x?.entry && x?.holes ? x.entry : x;
const yearOf = date => { const d = new Date(date); return Number.isNaN(d.getTime()) ? null : d.getFullYear(); };

// The rounds a record is measured against: the board's rule (finished course rounds; practice rounds only when there
// are none), finished before this one. Returns {pool: roundFacts oldest first, counts}. counts is false when this
// round is not itself one the records look at (a practice round beside course rounds).
function earlierPool(rf, earlier, clubTotal) {
  const self = rf.entry;
  const entries = (Array.isArray(earlier) ? earlier : []).map(entryOf).filter(e => e?.state && e.id !== self?.id);
  const finishedSelf = self?.finishedAt ? self : {...self, finishedAt: new Date().toISOString()};
  const all = recordRounds([...entries, finishedSelf]);
  const counts = all.some(e => e.id === self?.id);
  const at = new Date(finishedSelf.finishedAt).getTime();
  const pool = all.filter(e => e.id !== self?.id && new Date(e.finishedAt).getTime() < at).map(e => factsOf(e, clubTotal));
  return {pool, counts, entries};
}
const roundsWord = n => n === 1 ? 'the only round' : 'the ' + n + ' rounds';
const qualifierFor = (n, scope = '') => cap(n === 1 ? 'The only round' + scope + ' on this phone' : 'Of the ' + n + ' rounds' + scope + ' on this phone');
// A points round reads in points: a competition (Stableford is the club's usual one), or a card with a pick-up or a
// gap, where no gross total can be given.
const pointsRound = rf => rf.points !== null && (rf.state?.mode === 'distances' || !rf.complete);

// The best three holes in a row, in play order, by points. Ties: the earliest.
function bestStretch(rf) {
  let best = null;
  const order = rf.order || [];
  for (let i = 0; i + 2 < order.length; i++) {
    const three = order.slice(i, i + 3).map(n => rf.holes[n]);
    if (three.some(f => f.points === null)) continue;
    const points = three.reduce((t, f) => t + f.points, 0);
    if (!best || points > best.points) best = {points, from: three[0].number, to: three[2].number};
  }
  return best;
}

function splitSentence(text) {
  const m = /^(.*?[.:])\s+(.+)$/.exec(String(text || ''));
  if (!m) return {title: text, sub: ''};
  return {title: m[1].replace(/:$/, '.'), sub: cap(m[2])};
}

// headlineFor(rf, earlier, {year, clubTotal}) -> {title, sub, short, qualifier, rule}
//   rf: roundFacts of the round (or its entry). earlier: the rounds on this phone (entries or roundFacts; this round
//   and later ones are left out here). year: the calendar year "this year" means (default: the round's own year;
//   a round from an earlier year says "of 2025").
// Rules, first match wins (D10):
//   1 best complete 18 on this phone (strictly lower than every earlier complete 18; there must be one)
//   2 best front or back nine this calendar year on this phone (strictly lower than every earlier one that year),
//     with the sub against the mean of the same nine over the last 5 earlier rounds that have it
//   3 first birdie or better on a hole on this phone
//   4 a points round: the best three-hole stretch in play order (6 points or more)
//   5 story(rf).sentence (points rounds: pointsStory(rf).sentence)
// qualifier is set whenever rules 1-3 claim a record; rule 4 is about this round only.
// 45.12.95: a level-par 72 read "No doubles". The plain headline is now the proudest thing that is true of the round.
function proudFact(rf) {
  const holes = rf.order.map(n => rf.holes[n]).filter(h => h.gross != null && h.par != null), over = h => h.gross - h.par;
  const on = h => 'the ' + ordinal(h.number), count = (n, one, many) => cap(word(n)) + ' ' + (n === 1 ? one : many), whole = rf.complete && !rf.pickedUp;
  const ace = holes.find(h => h.gross === 1);
  if (ace) return {top: true, title: 'A hole in one on ' + on(ace)};
  if (whole && rf.toPar < 0) return {top: true, title: 'You beat par by ' + word(-rf.toPar)};
  if (whole && rf.toPar === 0) return {top: true, title: 'You matched par, shot for shot'};
  if (rf.hcp !== null && rf.rated && rf.pointHoles === 18 && rf.points >= 36) {
    return {top: true, title: rf.points === 36 ? 'You played right to your handicap' : 'You beat your handicap by ' + word(rf.points - 36)};
  }
  const eagle = holes.find(h => over(h) <= -2), birdies = holes.filter(h => over(h) === -1);
  if (eagle) return {title: (over(eagle) === -2 ? 'An eagle on ' : 'An albatross on ') + on(eagle)};
  if (birdies.length) return {title: birdies.length === 1 ? 'A birdie on ' + on(birdies[0]) : birdies.length === 2 ? 'Birdies on ' + on(birdies[0]) + ' and ' + on(birdies[1]) : count(birdies.length, 'birdie', 'birdies')};
  let run = [], best = [];
  for (const n of rf.order) { const h = rf.holes[n]; if (h.gross != null && h.par != null && over(h) <= 0) { run.push(h); if (run.length > best.length) best = [...run]; } else run = []; }
  if (best.length >= 3) return {title: cap(word(best.length)) + ' pars in a row, from ' + on(best[0])};
  if (holes.length >= 9 && !rf.pickedUp && holes.every(h => over(h) <= 1)) return {title: 'Nothing worse than a bogey'};
  const pars = holes.filter(h => over(h) === 0);
  if (pars.length) return {title: pars.length === 1 ? 'A par on ' + on(pars[0]) : count(pars.length, 'par', 'pars') + (holes.length === 18 ? ' on the card' : '')};
  const putted = Object.values(rf.holes).filter(h => h.putts != null && !h.pickedUp);
  if (putted.length >= 9 && putted.length === rf.scored && putted.every(h => h.putts < 3)) return {title: 'No three-putts'};
  if (whole && rf.out.gross !== rf.in.gross) return {title: rf.in.gross < rf.out.gross ? 'You finished stronger, home in ' + rf.in.gross : 'A better front nine, out in ' + rf.out.gross};
  if (whole) return {title: 'All 18 holes on the card'};
  return rf.scored > 1 ? {title: count(rf.scored, 'hole', 'holes') + ' on the card'} : null;
}
export function headlineFor(rf, earlier = [], {year = null, clubTotal = () => null, now = new Date()} = {}) {
  rf = factsOf(rf, clubTotal);
  if (rf.scored === 1 && !rf.pickedUp) {
    const h = Object.values(rf.holes).find(h => h.gross != null);
    const diff = h.gross - h.par;
    const score = h.gross + (h.gross === 1 ? ' stroke' : ' strokes');
    const title = '1 hole played';
    const sub = score + ' · ' + (diff === 0 ? 'Level par' : diff > 0 ? '+' + diff : '−' + Math.abs(diff));
    return {rule: 5, title, sub, short: title + ' · ' + sub, qualifier: ''};
  }
  const {pool, counts} = earlierPool(rf, earlier, clubTotal);
  const proud = proudFact(rf);
  const plain = () => {
    const sentence = pointsRound(rf) ? pointsStory(rf)?.sentence : story(rf).sentence;
    return {rule: 5, title: proud.title + '.', sub: sentence || '', short: proud.title, qualifier: ''};
  };
  const roundYear = yearOf(rf.date) ?? yearOf(now);
  const thisYear = year ?? roundYear;
  const yearWords = thisYear === yearOf(now) ? 'this year' : 'of ' + thisYear;
  const n = pool.length + 1;

  if (counts) {
    // 1. Best complete 18.
    const fulls = pool.filter(r => r.complete);
    if (rf.complete && fulls.length) {
      const before = Math.min(...fulls.map(r => r.total));
      if (rf.total < before) {
        const by = before - rf.total;
        return {rule: 1, title: 'Your best round.', sub: rf.total + ', ' + word(by) + ' better than your best before.',
          short: 'Best round on this phone', qualifier: qualifierFor(n)};
      }
    }
    if (proud?.top) return plain();
    // 2. Best front or back nine this calendar year.
    const sameYear = pool.filter(r => yearOf(r.date) === thisYear);
    let pick = null;
    for (const [kind, mine, of] of [['front', rf.out, r => r.out], ['back', rf.in, r => r.in]]) {
      if (mine.scored !== 9 || mine.pickedUp !== 0 || yearOf(rf.date) !== thisYear) continue;
      const before = sameYear.map(of).filter(x => x.scored === 9 && x.pickedUp === 0).map(x => x.gross);
      if (!before.length || !(mine.gross < Math.min(...before))) continue;
      const margin = Math.min(...before) - mine.gross;
      if (!pick || margin >= pick.margin) pick = {kind, gross: mine.gross, margin, of};
    }
    if (pick) {
      const last5 = pool.map(pick.of).filter(x => x.scored === 9 && x.pickedUp === 0).slice(-5).map(x => x.gross);
      const usual = last5.length ? last5.reduce((t, v) => t + v, 0) / last5.length : null;
      const d = usual === null ? null : Math.round(usual - pick.gross);
      const where = pick.kind === 'back' ? 'coming home' : 'going out';
      const tail = d === null ? '.' : d >= 1 ? ', ' + word(d) + ' better than your usual.' : d === 0 ? ', level with your usual.' : '.';
      const m = sameYear.length + 1;
      return {rule: 2, title: 'Your best ' + pick.kind + ' nine ' + yearWords + '.', sub: pick.gross + ' ' + where + tail,
        short: 'Best ' + pick.kind + ' nine ' + yearWords + ' on this phone', qualifier: qualifierFor(m, yearWords === 'this year' ? ' this year' : ' in ' + thisYear)};
    }
    // 3. A first birdie or better on a hole.
    const firsts = firstsIn(rf, pool, {clubTotal});
    if (firsts.length) {
      const top = firsts.reduce((m, f) => f.toPar < m.toPar ? f : m);
      const kind = scoreWord(top.gross, top.par).toLowerCase();
      const more = firsts.length - 1;
      const total = rf.complete ? ', in a round of ' + rf.total : '';
      return {rule: 3, title: 'Your first ' + kind + ' on the ' + ordinal(top.hole) + '.',
        sub: cap(kind) + ' ' + top.gross + ' at the par ' + top.par + total + '.' + (more ? ' ' + cap(word(more)) + ' more first' + (more === 1 ? '' : 's') + ' in this round.' : ''),
        short: 'First ' + kind + ' on the ' + ordinal(top.hole) + ' on this phone', qualifier: qualifierFor(n)};
    }
  }
  if (proud?.top) return plain();
  // 4. A points round: the best stretch.
  if (pointsRound(rf)) {
    const s = bestStretch(rf);
    if (s && s.points >= 6) {
      return {rule: 4, title: 'Your best stretch: ' + s.points + ' points in three holes.',
        sub: 'The ' + ordinal(s.from) + ' to the ' + ordinal(s.to) + '. ' + rf.points + (rf.points === 1 ? ' point' : ' points') + ' in all.',
        short: s.points + ' points from the ' + ordinal(s.from) + ' to the ' + ordinal(s.to), qualifier: ''};
    }
  }
  // 5. The proudest true thing, then the plain sentence.
  if (proud) return plain();
  const sentence = pointsRound(rf) ? pointsStory(rf)?.sentence : story(rf).sentence;
  const {title, sub} = splitSentence(sentence || 'No scores on this round yet.');
  return {rule: 5, title, sub, short: title.replace(/[.:]$/, ''), qualifier: ''};
}

// 42.0.8: the words for what a hole's record lacks or what the app had to estimate, in ONE place. The replay, the story,
// Stats, the hole's shot log, the green editor and the app's shot review (app.js, A) read them from here.
//   DROP_MISSING_WORDS  a shot holeFacts flags with dropMissing (item 1): its value stands, worked out from where the next
//                       shot was actually played, because no drop was recorded (DROP_MISSING_SHORT where no value is shown)
//   NOT_VALUED_WORDS    a recorded shot holeFacts cannot value (sg null): left out of gained and lost
//   PIN_ESTIMATE_WORDS  a post-round flag drawn at the middle of the green because no pin was recorded (item 4)
export const DROP_MISSING_WORDS = 'No drop recorded · valued from where it was played';
export const DROP_MISSING_SHORT = 'No drop recorded';   // where no value is shown beside the shot (the hole's shot log)
export const NOT_VALUED_WORDS = 'Not valued';
export const PIN_ESTIMATE_WORDS = 'Pin not recorded · middle of the green';
// The small picture beside those words: the estimate's flag (dashed pole, hollow cloth, open cup), styled by .pin-est-glyph.
export const PIN_ESTIMATE_GLYPH = '<svg class="ic pin-est-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 21V4" stroke-dasharray="3 2.4"/><path class="pin-est-cloth" d="M7.6 4 18 7.6 7.6 11.2Z"/><circle cx="7" cy="21" r="1.6"/></svg>';
// The first putt (item 3) as holeFacts gives it: out.firstPutt = {feet, source}. Its length in the golfer's unit (whole feet;
// metres to the half metre, as the green editor's stepper counts) and its source in words; estimates say so.
//   firstPuttWords({feet: 12, source: 'measured'}, 'yd') -> {length: '12 ft', label: 'measured', text: 'First putt 12 ft · measured'}
// null for no first putt. The length is rounded for display only; the putting value uses holeFacts' own feet.
const FIRST_PUTT_LABELS = {preset: 'estimated', measured: 'measured', pin: 'to the pin you placed', paces: 'from paces (estimate)', middle: 'to the middle of the green (estimate)'};
export function firstPuttLength(feet, unit = 'yd') {
  if (!Number.isFinite(feet)) return '';
  if (unit === 'm') return Math.max(.5, firstPuttMetres(feet)) + ' m';
  return Math.max(1, Math.round(feet)) + ' ft';
}
// Quick picks use different ft/m thresholds. Keep the plus sign on unit changes.
export const isPuttBound = (feet,index=0) => !![[29.5, 30], [9.8, 10], [6.6, 6]][index]?.includes(feet);
export function presetPuttLength(feet, unit = 'yd', index = 0) {
  if (!Number.isFinite(feet)) return '';
  if (index && feet === 1.5) return 'Tap-in';
  const lowerBound = isPuttBound(feet,index);
  const length = firstPuttLength(feet, unit);
  return lowerBound ? length.replace(' ', '+ ') : '≈' + length;
}
export function firstPuttWords(firstPutt, unit = 'yd') {
  if (!firstPutt || !Number.isFinite(firstPutt.feet) || !FIRST_PUTT_LABELS[firstPutt.source]) return null;
  const length = firstPutt.source === 'preset' ? presetPuttLength(firstPutt.feet, unit) : firstPuttLength(firstPutt.feet, unit), label = FIRST_PUTT_LABELS[firstPutt.source];
  return {length, label, source: firstPutt.source, estimate: firstPutt.source === 'preset' || firstPutt.source === 'paces' || firstPutt.source === 'middle', text: 'First putt ' + length + ' · ' + label};
}
// The first putt holeFacts gives a hole's record (or an editor's unsaved draft of it: {putts, greenPin, puttStart, paces,
// firstPuttFt, shots}) by its own rule, also before the putt count is in (counted as one putt, for the length only).
// null when the hole was holed out from off the green or there is no length. Nothing here works the precedence out again.
export function firstPuttOf(n, h) {
  if (!h || h.putts === 0) return null;
  return holeFacts(n, Number.isInteger(h.putts) && h.putts > 0 ? h : {...h, putts: 1}).firstPutt || null;
}
const puttWords = p => p === 0 ? 'holed it' : p === 1 ? 'one putt' : word(p) + ' putts';

// Keep the club key for confirmation. A suggestion must never read as the club played.
export const reviewedClub = (shot, label = shot?.club) =>
  shot?.club && shot.clubSource === 'suggested' ? 'Club unconfirmed' : label;

// "7 iron, one putt. First putt 3.5 m · measured." for a tracked hole: the club of the shot that reached the green, the
// putts, and the first putt as holeFacts gives it (out.firstPutt), with its source. D11 holds: the story never guesses where
// the hole was, so a length worked out to the middle of the green is left out here (the replay shows it, labelled). Empty
// for a hole with no tracked shots.
export function shotLineFor(rf, n, {unit = 'm'} = {}) {
  const f = rf.holes?.[n], raw = rf.state?.holes?.[n];
  if (!f || !raw?.shots?.length || f.gross === null) return '';
  const last = raw.shots.at(-1);
  const club = last?.club ? reviewedClub(last, clubText(last.club)) : '';
  const first = f.putts !== null && f.putts > 0 && f.firstPutt?.source !== 'middle' ? firstPuttWords(f.firstPutt, unit) : null;
  const parts = [];
  if (club) parts.push(club);
  if (f.putts !== null) parts.push(puttWords(f.putts));
  const line = parts.length ? cap(parts.join(', ')) + '.' : '';
  return first ? (line ? line + ' ' : '') + first.text + '.' : line;
}

// The hole of the day (J6-3b): a first birdie or better on this phone; else, for a score-only round with points, the
// most points; else the lowest score against par (ties: more shots gained on the hole, then the later hole in play
// order). Returns null for a round with no score.
//   {hole, title: 'The Twelfth', gross, par, toPar, name: 'Birdie', points, first, kind, line, shotLine, meta}
//   line: "Birdie 2: your first on this hole on this phone" / "Par 4: your best against par in this round" /
//         "3 points: the most of your round"; meta: "Par 3 · 130 m" (from the round's own card and tee).
export function holeOfDay(rf, earlier = [], {clubTotal = () => null, unit = 'm'} = {}) {
  rf = factsOf(rf, clubTotal);
  const scored = (rf.order || []).map(n => rf.holes[n]).filter(f => f.gross !== null && f.par !== null);
  if (!scored.length) return null;
  const {pool, counts} = earlierPool(rf, earlier, clubTotal);
  const firsts = counts && scored.length > 1 ? firstsIn(rf, pool, {clubTotal}) : [];
  let pick, kind, unique = true;
  if (firsts.length) {
    const top = firsts.reduce((m, f) => f.toPar < m.toPar ? f : m);
    pick = rf.holes[top.hole]; kind = 'first';
  } else if (!rf.tracking && rf.points !== null) {
    const most = Math.max(...scored.map(f => f.points ?? -1));
    const tied = scored.filter(f => (f.points ?? -1) === most);
    unique = scored.length > 1 && tied.length === 1;
    pick = tied.reduce((m, f) => f.gross - f.par <= m.gross - m.par ? f : m);
    kind = 'points';
  } else {
    const low = Math.min(...scored.map(f => f.gross - f.par));
    const tied = scored.filter(f => f.gross - f.par === low);
    unique = scored.length > 1 && tied.length === 1;
    pick = tied.reduce((m, f) => (f.sg ?? -Infinity) >= (m.sg ?? -Infinity) ? f : m);
    kind = 'lowest';
  }
  const n = pick.number, name = scoreWord(pick.gross, pick.par);
  const line = kind === 'first' ? name + ' ' + pick.gross + ': your first on this hole on this phone'
    : kind === 'points' ? pick.points + (pick.points === 1 ? ' point' : ' points') + (unique ? ': the most of your round' : '')
    : name + ' ' + pick.gross + (unique ? ': your best against par in this round' : '');
  // Match the printed card for this tee, not the live distance from the ball.
  const row = roundCardHole(rf.state || {tee: rf.tee}, n);
  const m = row.metres ?? (row.yards ? row.yards * .9144 : null);
  const yards = row.yards ?? (m ? m / .9144 : null);
  const cardDistance = unit === 'm' ? Math.round(m) + ' m' : Math.round(yards) + ' yd';
  return {hole: n, title: titleOf(n), gross: pick.gross, par: pick.par, toPar: pick.gross - pick.par, name, points: pick.points,
    first: kind === 'first', kind, line, shotLine: shotLineFor(rf, n, {unit}), qualifier: kind === 'first' ? qualifierFor(pool.length + 1) : '',
    meta: 'Par ' + pick.par + (m ? ' · Card ' + cardDistance : ''), metres: m};
}

// The picture's words for a round (J6-5), ready for share-card.js makeShareCard(). name: the golfer's name, or ''
// when the "Name on the card" switch is off. hod: holeOfDay(); headline: headlineFor().
export function shareSpecFor(rf, hod, headline, {name = '', clubTotal = () => null} = {}) {
  rf = factsOf(rf, clubTotal);
  if (!hod) return null;
  const raw = rf.state?.holes?.[hod.hole] || {};
  const date = rf.date ? new Intl.DateTimeFormat('en-IE', {weekday: 'short', day: 'numeric', month: 'short'}).format(new Date(rf.date)).replace(',', '') : '';
  const title = rf.scored === 1 ? hod.title : hod.first ? 'First ' + hod.name.toLowerCase() + ' on ' + hod.title : 'Hole of the day: ' + hod.title;
  const round = rf.complete ? 'Round of ' + rf.total : rf.points !== null ? rf.points + ' points' : rf.scored + (rf.scored === 1 ? ' hole' : ' holes');
  const record = headline && headline.rule <= 2 ? headline.short.replace(/ on this phone$/, '') : '';
  return {
    hole: hod.hole,
    shots: (raw.shots || []).filter(s => s?.pos).map((s, i, all) => ({pos: s.pos, end: shotFinish(s, all[i + 1], puttStartForDistance(hod.hole, raw.puttStart)) || null})),
    puttStart: raw.puttStart || null, pin: raw.greenPin || null,
    // 42.0.8 (item 4): no recorded pin, so the picture's flag is the middle of the green, drawn and labelled as an estimate
    pinNote: raw.greenPin ? '' : PIN_ESTIMATE_WORDS,
    score: {gross: hod.gross, par: hod.par, name: hod.name},
    meta: hod.meta, title, line: hod.shotLine,
    name, date, foot: round + (record ? ' · ' + record : ''),
    // A first is measured against every round on this phone, which also covers a "this year" record.
    qualifier: hod.qualifier || (headline?.rule <= 2 ? headline.qualifier : '')
  };
}

// J8-7 (D13): the picture for a new longest drive, told on the next tee. entry: the round in play; drive: what
// honours.js isLongestDrive() returned for the saved hole; entries: book.entries(). Ready for makeShareCard().
export function driveShareSpec(entry, drive, entries = [], {name = '', unit = 'm'} = {}) {
  if (!entry?.state || !drive) return null;
  const n = drive.hole, raw = entry.state.holes?.[n] || {}, first = raw.shots?.[0];
  const finish = first ? shotFinish(first, raw.shots?.[1], puttStartForDistance(n, raw.puttStart)) || null : null;
  const value = unit === 'm' ? Math.round(drive.metres) : Math.round(drive.yards);
  const unitWord = unit === 'm' ? 'm' : 'yd';
  const rounds = recordRounds(entries).filter(e => e.id !== entry.id).length + 1;
  const par = entry.state.cardHoles?.[n]?.par ?? HOLES[n]?.par;
  const date = new Intl.DateTimeFormat('en-IE', {weekday: 'short', day: 'numeric', month: 'short'}).format(new Date(entry.startedAt || Date.now())).replace(',', '');
  return {
    hole: n,
    shots: first?.pos ? [{pos: first.pos, end: finish}] : [],
    big: {value: String(value), unit: unitWord, label: 'Longest drive'},
    meta: titleOf(n) + (par ? ' · Par ' + par : ''),
    title: 'Longest drive on ' + titleOf(n),
    line: (drive.club ? clubText(drive.club) + ', ' : '') + value + ' ' + unitWord + '.',
    name, date, foot: '',
    qualifier: qualifierFor(rounds)
  };
}

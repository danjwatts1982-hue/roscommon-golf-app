// Looking back: the list of rounds, one round's story, and the Stats pages.
import {esc, icon, dayText, toPar, signed, one, plural, ordinal, yardsIn, scoreName, openSheet} from './ui.js?v=ux-r451317r1';
import {roundFacts, statsFor, story, pointsStory, YARDSTICKS, yardstick, targetRef, TARGET_MAX, PART_NAMES, PART_WORDS, approachBands, missingDropCount, puttEvidence, puttNote, shownParts, shownValue} from './facts.js?v=ux-r451317r1';
import {skillEstimate} from './play-like.js?v=ux-r451317r1';
import {findShots, puttMakes, puttTable, shotTable, clubName} from './gain-zone.js?v=ux-r451317r1';
import {headlineFor, roundChecks, reviewedClub} from './story-facts.js?v=ux-r451317r1';
import {roundProgress, competitionInPlay} from './rounds-book.js?v=ux-r451317r1';

import {honoursFor} from './honours.js?v=ux-r451317r1';
import {drawScoreTrend} from './score-trend.js?v=ux-r451317r1';
import {gapModeToggle, gapLadder} from './playing-gaps.js?v=ux-r451317r1';

import {roundModeLabel, teeText, handicapText, playedOn} from './round-card.js?v=ux-r451317r1';
const PARTS = ['driving', 'approach', 'short', 'putting'];
const kindText = e => (e.source === 'course' ? '' : 'Practice · ') + roundModeLabel(e.state);
const metaLine = (e, hcp = null) => dayText(playedOn(e)) + ' · ' + teeText(e.state) + ' · ' + kindText(e) + (hcp !== null ? ' · handicap ' + handicapText(hcp) : '');
const trust = (label, extra = '') => '<span class="tag tag-trust">' + icon('bars') + esc(label) + '</span>' + extra;
const modelled = ref => yardstick(ref).modelled ? '<span class="tag tag-dash">estimate</span>' : '';

// SVG Heritage Cockpit gauges: circular rings, 2x2 radial SG dials, semicircular hero arc, and tap-to-inspect round timeline.
function polarPt(cx, cy, r, deg) {
  const rad = (deg - 90) * Math.PI / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}
function arcPath(cx, cy, r, a1, a2) {
  if (Math.abs(a2 - a1) < 0.2) return '';
  const [x1, y1] = polarPt(cx, cy, r, a1), [x2, y2] = polarPt(cx, cy, r, a2);
  const large = Math.abs(a2 - a1) > 180 ? 1 : 0;
  const sweep = a2 >= a1 ? 1 : 0;
  return 'M ' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' A ' + r + ' ' + r + ' 0 ' + large + ' ' + sweep + ' ' + x2.toFixed(2) + ' ' + y2.toFixed(2);
}
const SVG_FONT = 'font-family="Hanken Grotesk, system-ui, sans-serif"';
// Palette for SVG drawn here: the tokens' values (tokens.css). Petrol = better, rust = worse, always beside a signed number.
const INK = '#0f2d23', LINE = '#d3d8c9', RAISED = '#fffdf6', PETROL = '#00566e', RUST = '#943509', GOLD_EDGE = '#6f5311', GOLD = '#e8bf4d';
function ringSvg(pct, text) {
  const r = 27, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct || 0)), off = c * (1 - p / 100);
  return '<svg class="rg-ring-svg" viewBox="0 0 64 64" aria-hidden="true">' +
    '<circle cx="32" cy="32" r="' + r + '" fill="none" stroke="' + LINE + '" stroke-width="5"/>' +
    (p > 0 ? '<circle cx="32" cy="32" r="' + r + '" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 32 32)"/>' : '') +
    '<text x="32" y="37" text-anchor="middle" ' + SVG_FONT + ' font-size="15" font-weight="700" fill="' + INK + '">' + esc(text) + '</text></svg>';
}
const pickedSgRound = new Map();

// Bars from a centre line: solid to the right is gained, hollow to the left is lost. Used on single-round review cards.
function sgBars(sg, {scale, parts = PARTS, open = false, flag = null, err = 0, sub = {}} = {}) {
  const max = scale || Math.max(1.5, ...parts.map(p => Math.abs(shownValue(sg, p)) + err)) * 1.1;
  return parts.map(p => {
    const v = shownValue(sg, p), w = Math.min(50, Math.abs(v) / max * 50), e = err ? Math.min(25, err / max * 50) : 0, end = 50 + (v >= 0 ? w : -w);
    const note = flag === p && v <= -.05 ? 'Costs most' : sub[p];
    return '<' + (open ? 'button type="button" data-part="' + p + '"' : 'div') + ' class="sg-row p-' + p + '"><span class="sg-name"><i class="pdot" aria-hidden="true"></i>' + (p === 'both' ? TAB55.both : PART_NAMES[p]) + (note ? '<small>' + note + '</small>' : '') + '</span>' +
      '<span class="sg-track"><i class="' + (v >= 0 ? 'gain' : 'loss') + '" style="' + (v >= 0 ? 'left:50%' : 'right:50%') + ';width:' + w.toFixed(1) + '%"></i>' + (e ? '<u class="err" style="left:' + (end - e).toFixed(1) + '%;width:' + (2 * e).toFixed(1) + '%"></u>' : '') + '</span>' +
      '<b>' + signed(v) + '</b>' + (open ? icon('chevron') : '') + '</' + (open ? 'button' : 'div') + '>';
  }).join('');
}
// Every page below a tab keeps its way back pinned at the top, so it never scrolls away.
const subBar = (path, label, title) => '<div class="sub-bar"><button type="button" class="back dark" data-go="' + path + '" aria-label="Back to ' + esc(label) + '">' + icon('left') + esc(label) + '</button><b>' + esc(title) + '</b></div>';
const sgKey = ref => '<p class="sg-key"><span>' + icon('arrowLeft') + 'lost</span><b>' + esc(yardstick(ref).name) + '</b><span>gained' + icon('arrowRight') + '</span></p>';
function tiles(fairways, greens, {putts, puttHoles}, per = false) {
  const coverage = per || !puttHoles ? '' : '<small>From ' + plural(puttHoles, 'hole') + '</small>';
  const f = v => v == null ? '\u2014' : per ? one(v) : v;
  return '<div class="tiles three part-tiles"><div class="tile p-driving"><b>' + (fairways.of || per ? f(fairways.hit) + (per ? ' of 14' : ' / ' + fairways.of) : '—') + '</b><small>Fairways</small></div><div class="tile p-approach"><b>' + (greens.of || per ? f(greens.hit) + (per ? ' of 18' : ' / ' + greens.of) : '—') + '</b><small>Greens</small></div><div class="tile p-putting"><b>' + (putts == null ? '—' : per ? one(putts) : putts) + '</b><small>Putts</small>' + coverage + '</div></div>';
}

// Release 2 (J11-1): All | Casual | Competition. A view only: nothing is stored, the choice lasts while the app is open.
let roundsFilter = 'all';
const ROUND_FILTERS = {all: 'All', casual: 'Casual', competition: 'Competition'};
const isCompetition = e => e.state?.mode === 'distances';
export function renderRounds(root, {book, go, clubTotal}) {
  root.dataset.page = 'rounds';
  const active = book.active, pg = active ? roundProgress(active.state) : null, inPlay = active && (active.startedExplicitly || pg.hasProgress);
  const saved = book.entries().filter(e => e.finishedAt).map(e => [e, playedOn(e) || e.finishedAt])
    .sort((a, b) => new Date(b[1]) - new Date(a[1]) || new Date(b[0].finishedAt) - new Date(a[0].finishedAt)).map(([e]) => e);
  const shown = saved.filter(e => roundsFilter === 'all' || (roundsFilter === 'competition') === isCompetition(e));
  // Months break up the list. A counted round carries a lock; one with something to check carries a sand pill beside its score.
  const month = e => new Intl.DateTimeFormat('en-IE', {month: 'long', year: 'numeric'}).format(new Date(playedOn(e) || e.finishedAt));
  const groups = [];
  for (const e of shown) { const m = month(e); if (!groups.length || groups.at(-1).m !== m) groups.push({m, list: []}); groups.at(-1).list.push(e); }
  const filter = saved.length ? '<div class="seg rd-filter" role="group" aria-label="Show rounds">' + Object.entries(ROUND_FILTERS).map(([k, t]) =>
    '<button type="button" data-filter="' + k + '" aria-pressed="' + (roundsFilter === k) + '">' + (k === 'competition' ? icon('lock') : '') + t + '</button>').join('') + '</div>' : '';
  const none = saved.length && !shown.length ? '<p class="rd-none">' + (roundsFilter === 'competition' ? 'No competition rounds saved yet.' : 'No casual rounds saved yet.') + '</p>' : '';
  // Compute single current record holders so older beaten PBs do not show duplicate "Best round on this phone" badges.
  const factsById = new Map(saved.map(e => [e.id, roundFacts(e, 'h18', clubTotal)]));
  const courseSaved = saved.filter(e => e.source === 'course');
  let bestRoundId = null, bestRoundTotal = Infinity;
  const bestNineByYear = new Map();
  for (const e of courseSaved) {
    const rf = factsById.get(e.id);
    if (!rf) continue;
    if (rf.complete && Number.isFinite(rf.total) && rf.total < bestRoundTotal) {
      bestRoundTotal = rf.total; bestRoundId = e.id;
    }
    const yr = rf.date ? new Date(rf.date).getFullYear() : null;
    if (!Number.isFinite(yr)) continue;
    for (const [kind, side] of [['front', rf.out], ['back', rf.in]]) {
      if (side?.scored === 9 && side.pickedUp === 0 && Number.isFinite(side.gross)) {
        const key = yr + ':' + kind, prev = bestNineByYear.get(key);
        if (!prev || side.gross < prev.gross) bestNineByYear.set(key, {id: e.id, gross: side.gross});
      }
    }
  }
  const row = e => {
    const f = factsById.get(e.id) || roundFacts(e, 'h18', clubTotal), look = roundChecks(e, {clubTotal, facts: f}).length, counted = f.counting; // 42.0.7: same checks as Round complete
    const played = (f.scored || 0) + (f.pickedUp || 0) + (f.started || 0);
    const holesLabel = f.complete ? ''
      : f.pickedUp
        ? ' · ' + f.scored + ' scored + ' + f.pickedUp + ' PU' + (f.allAccounted ? '' : ' (' + played + '/18)')
        : ' · ' + played + '/18 holes';
    const scoreSub = !f.scored ? 'no score'
      : f.pickedUp ? f.scored + ' + ' + f.pickedUp + ' PU'
      : f.points !== null && f.allAccounted ? plural(f.points, 'point')
      : (f.toPar === 0 ? 'level' : toPar(f.toPar));
    // J11-1: one line from the round's story; only the current record holder keeps the "Best round / Best nine" badge.
    let line = '';
    try {
      const hl = headlineFor(e, saved, {clubTotal});
      if (hl.rule === 1) line = e.id === bestRoundId ? hl.short : '';
      else if (hl.rule === 2) {
        const yr = f.date ? new Date(f.date).getFullYear() : null;
        const kind = /front nine/i.test(hl.short) ? 'front' : /back nine/i.test(hl.short) ? 'back' : '';
        line = yr && kind && bestNineByYear.get(yr + ':' + kind)?.id === e.id ? hl.short : '';
      } else line = hl.short || '';
    } catch { line = ''; }
    const kind = roundModeLabel(e.state) + ' · ' + teeText(e.state) + (e.source === 'course' ? '' : ' · Practice') + holesLabel;
    return '<button type="button" class="round-row" data-round="' + esc(e.id) + '">' +
      '<span class="round-row-top"><b class="round-date">' + dayText(playedOn(e)) + (['blue', 'white', 'green', 'red'].includes(e.state?.tee) ? '<i class="tee-disc tee-disc-' + e.state.tee + ' rd-disc" aria-hidden="true"></i>' : '') + (counted ? icon('lock') : '') + '</b>' +
      '<span class="round-row-right"><span class="round-score"><b>' + (f.total ?? '—') + '</b><small>' + scoreSub + '</small></span>' + icon('chevron') + '</span></span>' +
      (line ? '<span class="round-row-line">' + esc(line) + '</span>' : '') +
      '<span class="round-row-sub"><small class="round-meta">' + kind + '</small>' +
      (look ? '<span class="pill pill-amber check-pill"><i class="look-dot" aria-hidden="true"></i>Review ' + plural(look, 'hole') + '</span>' : '') +
      '</span></button>';
  };
  root.innerHTML = '<div class="page rounds-page"><header class="page-head"><h1 class="serif">Your rounds</h1><span class="muted">' + plural(saved.length, 'saved round') + '</span></header>' + filter + none +
    (groups.length
      ? groups.map(g => '<p class="month">' + esc(g.m) + '</p><div class="card round-list">' + g.list.map(row).join('') + '</div>').join('')
      : saved.length ? '' : '<section class="card unlock-preview"><h2>Your rounds go here</h2><p class="muted small">Every round you save stays on this phone, with each hole, putt and shot. What appears, and when:</p>' +
        '<ol class="unlock">' +
          '<li><i>1</i><div><b>After 1 round</b><small>The story of your round, card by card, and each hole shot by shot</small></div></li>' +
          '<li><i>2</i><div><b>After 9 holes tracked, with putts</b><small>Shots gained or lost in each part of your game, and skill handicaps</small></div></li>' +
          '<li><i>3</i><div><b>After 10 tee shots on a hole</b><small>Where your tee shots gain strokes from that tee, and how close they finish to your aim</small></div></li>' +
        '</ol></section>' +
        (competitionInPlay(active) ? '' : '<button type="button" class="btn btn-main wide rounds-start" data-go="sample-stats">Preview sample stats</button>')) + '</div>';
  root.onclick = e => { const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    if (b.dataset.filter) { roundsFilter = ROUND_FILTERS[b.dataset.filter] ? b.dataset.filter : 'all'; renderRounds(root, {book, go, clubTotal}); root.querySelector('[data-filter="' + roundsFilter + '"]')?.focus({preventScroll: true}); return; }
    if (b.dataset.round) go('round/' + b.dataset.round); else if (b.hasAttribute('data-resume')) go('play'); else if (b.dataset.go) go(b.dataset.go); };
}

function holeGrid(f, ref, picked) {
  const reviewSet = new Set((f.need || []).map(c => c.hole));
  const tile = n => {
    const h = f.holes[n], v = h.parts ? Object.values(h.parts).reduce((a, b) => a + b, 0) : null, w = v == null ? 0 : Math.min(20, 4 + Math.abs(v) * 8);
    const needsLook = reviewSet.has(n);
    return '<button type="button" class="st-tile' + (picked === n ? ' on' : '') + (needsLook ? ' st-tile-review' : '') + '" data-hole="' + n + '"><small>' + n + (needsLook ? '<i class="look-dot" aria-hidden="true"></i>' : '') + '</small><b>' + (h.gross ?? (h.pickedUp ? 'PU' : '–')) + '</b>' + (v == null ? '' : '<i class="' + (v >= 0 ? 'gain' : 'loss') + '" style="width:' + w.toFixed(0) + 'px"></i>') + '</button>';
  };
  const block = (name, nine, label) => {
    const playedInNine = nine.holes.some(n => {
      const h = f.holes[n];
      return h.gross !== null || h.pickedUp || reviewSet.has(n) || (f.state?.holes?.[n]?.shots?.length > 0);
    });
    const vals = nine.holes.map(n => { const h = f.holes[n]; return h.parts ? Object.values(h.parts).reduce((a, b) => a + b, 0) : null; }).filter(v => v != null), sum = vals.reduce((a, b) => a + b, 0);
    const grid = '<div class="st-grid">' + nine.holes.map(tile).join('') + '<div class="st-tile total"><small>' + label + '</small><b>' + (nine.scored ? nine.gross : '–') + '</b></div></div>';
    if (!playedInNine && !f.complete) {
      return '<details class="st-nine-collapsed"><summary><span>' + name + '</span><span class="muted small">Not played</span></summary>' + grid + '</details>';
    }
    return '<div class="sx-head"><span>' + name + '</span><span class="muted">' + (vals.length ? (sum >= 0 ? 'gained ' : 'lost ') + one(Math.abs(sum)) : '') + '</span></div>' + grid;
  };
  return (f.startHole >= 10 ? block('Back nine', f.in, 'In') + block('Front nine', f.out, 'Out') : block('Front nine', f.out, 'Out') + block('Back nine', f.in, 'In'));
}
const pickedHole = new Map();
export function renderRound(root, ctx) {
  const {book, id, go, ref, clubTotal, onReplay, onEdit, onReviewHole, onHandicap, onFullCard} = ctx;
  root.dataset.page = 'round';
  const entry = book.byId(id);
  if (!entry) { go('rounds'); return; }
  const justSaved = ctx.justSaved && !!entry.finishedAt;
  const f = roundFacts(entry, ref, clubTotal), st = story(f), look = f.need, ps = pointsStory(f);
  const played = (f.scored || 0) + (f.pickedUp || 0) + (f.started || 0);
  const others = book.entries().filter(e => e.finishedAt && e.id !== id && e.source === entry.source).map(e => roundFacts(e, ref, clubTotal)).filter(r => r.complete);
  const usual = others.length ? others.reduce((t, r) => t + r.total, 0) / others.length : null, diff = usual !== null && f.complete ? usual - f.total : null;
  const worst = Object.values(f.holes).filter(h => h.gross !== null).sort((a, b) => (a.sg ?? 0) - (b.sg ?? 0))[0];
  const sel = pickedHole.get(id) ?? worst?.number ?? null, sh = sel ? f.holes[sel] : null, selSg = sh ? (sh.parts ? Object.values(sh.parts).reduce((a, b) => a + b, 0) : sh.sg) : null;
  const holeComparison = selSg == null ? '' : sh.parts
    ? ' · ' + (selSg >= 0 ? 'gained ' : 'lost ') + one(Math.abs(selSg))
    : ' · score-based estimate ' + signed(selSg) + ' vs ' + esc(yardstick(ref).name);
  const sgHoles = f.sg?.holes || 0, evidence = puttEvidence([f]);
  const sgCard = f.sg && sgHoles >= 9
    ? '<section class="card"><div class="card-head"><h2>Shots gained and lost</h2><span>' + trust('One round') + modelled(ref) + '</span></div>' + sgKey(ref) + sgBars(Object.fromEntries(PARTS.map(p => [p, f.sg[p] * 18 / sgHoles])), {parts: shownParts(evidence)}) + evidenceNote(evidence) + '<p class="muted small">Solid is gained, hollow is lost. A guide for now: it steadies after 5 rounds.</p></section>'
    : '<div class="sg-quiet-well"><span><b>Shots gained and lost</b> shows at 9 tracked holes</span><span class="sg-quiet-count">' + sgHoles + ' / 9</span></div>';
  // Gross and points side by side once there is a handicap; until then the pill opens the field.
  const lead = f.hcp !== null && f.points !== null
    ? '<p class="lead lead-pts"><span class="lp"><b class="serif lead-num">' + (f.total ?? '—') + '</b><small>' + (f.complete ? (f.toPar === 0 ? 'level' : toPar(f.toPar)) + ' · gross' : 'gross') + '</small></span><span class="lp"><b class="serif lead-num">' + f.points + '</b><small>Stableford points</small></span>' + (f.net !== null ? '<span class="lp lp-net"><b>' + f.net + '</b><small>net</small></span>' : '') + '</p>'
    : '<p class="lead"><b class="serif lead-num">' + (f.total ?? '—') + '</b>' + (f.complete ? '' : '<span>gross</span>') + (!f.rated ? '<span class="tag on-dark">Scorecard unverified</span>' : f.hcp === null ? '<button type="button" class="tag tag-dash on-dark tag-btn" data-hcp>Add handicap for points</button>' : '<span class="tag on-dark">No points recorded yet</span>') + '</p>';
  const strongText = ps ? ps.sentence : null;
  const bandSummary = f.complete
    ? (diff === null ? (f.startHole !== 1 ? 'Started on the ' + ordinal(f.startHole) : toPar(f.toPar) + ' to par') : Math.abs(diff) < .05 ? 'Level with your usual' : one(Math.abs(diff)) + (diff > 0 ? ' better' : ' worse') + ' than your usual')
    : (f.startHole !== 1 ? 'Started on the ' + ordinal(f.startHole) + ' · ' : '') +
      (f.pickedUp ? f.scored + ' scored · ' + plural(f.pickedUp, 'pick-up') + (f.allAccounted ? '' : ' · ' + played + ' of 18 played') : played + ' of 18 holes played');
  const card = (title, item) => item ? '<button type="button" class="moment" data-hole="' + item.hole + '"><small>' + title + '</small><b>' + esc(item.text) + '</b>' + (item.sg != null ? '<em>' + signed(item.sg) + '</em>' : '') + '</button>' : '';
  const momentsHtml = [ps?.most ? card('Most points', {hole: ps.most.holes[0], text: ps.most.text}) : '', card('Best shot', st.best), card('Costliest shot', st.worst), card('Turning point', st.turning)].filter(Boolean).slice(0, 3).join('');
  const reviewUnit = ctx.unit || 'yd';
  const reviewLabel = c => c?.kind === 'stretch' && Number.isFinite(c.yards)
    ? (c.club || 'Shot') + ' reads ' + yardsIn(c.yards, reviewUnit) + ' ' + reviewUnit
    : c?.text || '';
  const reviewBox = look.length
    ? '<div class="look-box"><p class="look-title">Review ' + plural(look.length, 'hole') + '</p><div class="look-items">' +
      look.slice(0, 3).map(c => '<div class="look-item"><span class="look-copy"><b>Hole ' + c.hole + '</b><small>' + esc(reviewLabel(c)) + '</small></span>' +
        (entry.finishedAt ? '<button type="button" class="btn btn-line look-btn" data-review-hole="' + c.hole + '">Review' + icon('chevron') + '</button>' : '') + '</div>').join('') +
      '</div>' + (look.length > 3 ? '<p class="small look-more">' + (look.length - 3) + ' more on the card</p>' : '') + '</div>'
    : '';
  const footerDock = justSaved
    ? '<div class="round-saved-dock"><button type="button" class="btn btn-line" data-round-backup>Back up my data</button><button type="button" class="btn btn-main" data-go="home">Done</button></div>'
    : '<div class="round-foot-actions"><button type="button" class="btn btn-line wide" data-round-backup>Back up my data</button></div>';
  root.innerHTML = '<div class="page round-page' + (justSaved ? ' round-just-saved' : '') + '">' + subBar('rounds', 'Rounds', dayText(playedOn(entry))) +
    '<header class="band"><div class="band-top"><span class="band-sub">' + esc(metaLine(entry, f.hcp)) + '</span></div>' +
    (justSaved ? '<p class="band-saved">' + icon('check') + 'Round saved</p>' : '') + lead +
    (strongText ? '<p class="band-strong">' + esc(strongText) + '</p>' : '') +
    '<p class="band-sub2">' + esc(bandSummary) + '</p></header><div class="page-body">' +
    reviewBox +
    tiles(f.fairways, f.greens, f) +
    (f.scored ? '<p class="serif story">' + esc(st.sentence) + '</p>' : '') +
    '<div class="card-head flat round-hbh-head"><h2>Hole by hole</h2><button type="button" class="link round-fullcard-link" data-fullcard>Full card' + icon('chevron') + '</button></div>' +
    (f.sg ? '<p class="muted small round-sg-key">Solid gained · hollow lost</p>' : '') +
    holeGrid(f, ref, sel) +
    (sh ? '<div class="replay"><span>' + ordinal(sel) + ' · ' + (sh.gross !== null ? 'scored ' + sh.gross : sh.pickedUp ? 'picked up' : 'no score') + holeComparison + '</span>' +
      (entry.finishedAt && entry.source === 'course' ? '<button type="button" class="link" data-go="stats/hole-replay/' + sel + '/' + esc(entry.state.tee || 'white') + '">Hole Replay</button>' : '') + '</div>' : '') +
    (momentsHtml ? '<div class="moments">' + momentsHtml + '</div>' : '') +
    sgCard +
    (justSaved ? '' : footerDock) +
    '</div>' + (justSaved ? footerDock : '') + '</div>';
  // Edit is also one tap away at the top, beside the date.
  root.querySelector('.sub-bar')?.insertAdjacentHTML('beforeend', '<button type="button" class="sub-edit" data-edit>' + icon('edit') + 'Edit</button>');
  root.onclick = e => {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    if (b.dataset.go) go(b.dataset.go);
    else if (b.hasAttribute('data-round-backup')) ctx.onBackup();
    else if (b.hasAttribute('data-review-hole')) onReviewHole(Number(b.dataset.reviewHole));
    else if (b.dataset.replay) onReplay(id, Number(b.dataset.replay));
    else if (b.dataset.hole) { pickedHole.set(id, Number(b.dataset.hole)); renderRound(root, ctx); }
    else if (b.hasAttribute('data-edit')) onEdit(id);
    else if (b.hasAttribute('data-hcp')) onHandicap?.(id);
    else if (b.hasAttribute('data-fullcard')) onFullCard?.(id, b);
  };
}

const rangeText = {5: 'Last 5', 20: 'Last 20', all: 'All'};
const segRange = range => '<div class="seg seg-band" role="group" aria-label="Rounds to count">' + Object.entries(rangeText).map(([k, t]) => '<button type="button" data-range="' + k + '" aria-pressed="' + (String(range) === k) + '">' + t + '</button>').join('') + '</div>';

function sampleSource(summary = false) {
  return '<div class="sample-stats-source"><span>' + (summary ? '20 sample rounds' : 'Sample rounds') +
    ' · Read-only</span><button type="button" class="link" data-exit-sample>My stats</button></div>';
}

function statsControls(root, ctx) {
  const {go, setPref, onExitSample} = ctx;
  root.onclick = event => {
    const button = event.target.closest('button');
    if (!button || !root.contains(button)) return;
    const {range, ref, part, band, go: path, pickSgRound} = button.dataset;
    if (button.hasAttribute('data-own')) ctx.useTarget?.();
    if (button.hasAttribute('data-exit-sample')) onExitSample?.();
    else if (button.hasAttribute('data-target')) openTarget(ctx);
    else if (pickSgRound !== undefined) {
      const scopeKey = (ctx.sample ? 'sample:' : 'player:') + ctx.range + ':' + ctx.ref;
      pickedSgRound.set(scopeKey, pickSgRound);
      const scroll = root.querySelector('.rbr-scroll');
      const prevLeft = scroll ? scroll.scrollLeft : null;
      renderGained(root, ctx, {preserveScroll: prevLeft});
    }
    else if (button.dataset.gapMode) {
      go('stats/gapping/' + button.dataset.gapMode, {replace:true});
      root.querySelector('[data-gap-mode][aria-pressed=true]')?.focus({preventScroll:true});
    }
    else if (range) setPref('range', range);
    else if (ref) setPref('ref', ref);
    else if (button.dataset.tab55) go('stats/gained/' + button.dataset.tab55, {replace:true});
    else if (part) go('stats/gained/' + part);
    else if (band !== undefined) go('stats/approach/' + band);
    else if (path) go(path);
  };
}

export function renderSampleGaps(root, ctx) {
  root.dataset.page = 'gapping';
  root.innerHTML = '<div class="page stats-page">' + subBar('stats', 'Sample stats', 'Club gapping') +
    '<header class="band"><div class="band-top"><h1>Sample club gaps</h1><span class="band-sub">' + plural(ctx.roundCount, 'sample round') + '</span></div>' +
    segRange(ctx.range) + '</header>' + sampleSource() + '<div class="page-body">' + gapModeToggle(ctx.mode) +
    gapLadder(ctx.patterns, {unit:ctx.unit, mode:ctx.mode}) + '</div></div>';
  statsControls(root, ctx);
}

// ---- Release 3 (J7-1, J11-7): "Your game". The same numbers as before, in plain words. ----
// The tiles are statsFor()'s average and best; nothing here computes a number of its own.

// J11-7: before the first round, what appears and when, by the code's own rules (plan section 7, item 6).
function firstStats(s, ctx) {
  const closest = [...s.tracked].sort((a, b) => b[1].length - a[1].length)[0], shots = Math.min(3, closest?.[1].length || 0);
  const tracked = s.sg?.holes || 0;
  const step = (done, title, line, count) => '<li class="st-step' + (done ? ' done' : '') + '"><i aria-hidden="true">' + (done ? icon('check') : '') + '</i>' +
    '<span><b>' + title + '</b><small>' + line + '</small></span><em>' + count + '</em></li>';
  return '<div class="page stats-page st-page st-first"><header class="sx-head"><h1>' + (ctx.sample ? 'Sample stats' : 'Your game') + '</h1></header>' +
    '<p class="st-lede">Your stats build as you play.</p>' +
    '<section class="card st-steps-card"><p class="st-caps">Unlock your insights</p><ol class="st-steps">' +
      step(s.allRounds >= 1, 'After 1 round', 'Your score, fairways, greens and putts', Math.min(1, s.allRounds) + ' of 1') +
      step(tracked >= 9, 'After 9 holes tracked, with putts', 'Shots gained, and the handicap each part of your game plays like', Math.min(9, tracked) + ' of 9') +
      step(false, 'After 3 rounds tracked', 'Gain Zone: where to save shots at Roscommon, hole by hole after 10 tee shots on a hole', s.sgRounds?.length ? Math.min(3, s.sgRounds.length) + ' of 3' : '0 of 3') +
      step(shots >= 3, 'After 3 full shots with a club', 'Your first tracked total, including roll. A range appears at 10 full shots.', shots + ' of 3') +
    '</ol></section>' +
    (ctx.locked ? '' : '<div class="st-first-actions"><button type="button" class="btn btn-gold" data-go="sample-stats">' + icon('stats') + 'See a sample golfer’s stats</button></div>') + '</div>';
}

// ---- 42.0.7 (item 9, review p1): what the scores show, first ----
// A round played without tracking shots still tells a story in its scores. When the latest round has no tracked shots,
// Stats leads with it: the score, to par, the points, the two nines, the pars, where the shots went over par, and a button
// to that saved hole (its page: round/<id>/replay/<n>). Over several rounds: the holes that keep costing shots, by hole,
// with a cause only where the round's own records show one (three putts or a penalty recorded on that hole, twice or more).
// Shot reports with nothing in them are hidden for a golfer with no tracked shots, and one card says what fills them.
// Every number is read from roundFacts() / statsFor() as they are (a.stats-same); here holes are only counted.
const hasShotData = r => Object.values(r.holes).some(f => f.shots.length > 0);
const listAnd = items => items.length > 1 ? items.slice(0, -1).join(', ') + ' and ' + items.at(-1) : items[0] || '';
const capFirst = t => t.replace(/^./, c => c.toUpperCase());
// "bogey", "double bogey", "triple bogey"; past that the number over par ("4 over par").
const overName = (gross, par) => gross - par <= 3 ? scoreName(gross, par).toLowerCase() : (gross - par) + ' over par';
const holePath = (ctx, id, n) => (ctx.sample ? 'stats/sample-round/' : 'round/') + id + '/replay/' + n;
function scoresLead(f, ctx) {
  const scored = f.order.map(n => f.holes[n]).filter(h => h.gross !== null && h.par != null);
  if (!scored.length) return '';
  const d = h => h.gross - h.par;
  const eagles = scored.filter(h => d(h) <= -2).length, birdies = scored.filter(h => d(h) === -1).length, pars = scored.filter(h => d(h) === 0).length;
  const over = scored.filter(h => d(h) > 0);
  const worst = over.length ? over.reduce((m, h) => d(h) > d(m) ? h : m) : null;
  const tied = worst ? over.filter(h => d(h) === d(worst)) : [];
  const good = [eagles && plural(eagles, 'eagle'), birdies && plural(birdies, 'birdie'), pars && plural(pars, 'par')].filter(Boolean);
  const said = good.length ? [listAnd(good) + '.'] : [];
  if (!over.length) said.push('Nothing over par.');
  else if (over.length === 1) said.push(d(worst) <= 3 ? 'Your only ' + overName(worst.gross, worst.par) + ' came on the ' + ordinal(worst.number) + '.'
    : 'Your only hole over par was the ' + ordinal(worst.number) + ', ' + overName(worst.gross, worst.par) + '.');
  else {
    const kinds = new Set(over.map(h => overName(h.gross, h.par)));
    const kind = [...kinds][0];
    if (kinds.size === 1 && over.length <= 4 && /bogey$/.test(kind)) said.push(capFirst(kind) + 's on the ' + listAnd(over.map(h => ordinal(h.number))) + '.');
    else if (tied.length > 1) {
      const loss = d(worst);
      if (loss === 1) said.splice(0, said.length, listAnd([...good, plural(over.length, 'bogey')]) + '.');
      else said.push(plural(over.length, 'hole') + ' over par, including ' +
        (loss <= 3 ? plural(tied.length, overName(worst.gross, worst.par)) : plural(tied.length, 'hole') + ' at ' + loss + ' over') + '.');
    }
    else said.push(plural(over.length, 'hole') + ' over par, ' + plural(over.reduce((t, h) => t + d(h), 0), 'shot') + ' in all. The ' + ordinal(worst.number) + ' cost most: ' +
      (d(worst) <= 3 ? 'a ' + overName(worst.gross, worst.par) : overName(worst.gross, worst.par)) + '.');
  }
  let line = said.join(' ');
  if (f.pickedUp) {
    const up = f.order.filter(n => f.holes[n].pickedUp).map(ordinal);
    line += ' Picked up on the ' + listAnd(up) + '.';
  }
  const full = f.complete;
  const points = f.points !== null ? plural(f.points, 'point') : '';
  const head = [full ? (f.toPar === 0 ? 'Level par' : toPar(f.toPar)) : 'after ' + plural(f.scored, 'hole'), points].filter(Boolean).join(' · ');
  const nines = [f.out.scored === 9 ? 'Out ' + f.out.gross : '', f.in.scored === 9 ? 'In ' + f.in.gross : ''].filter(Boolean).join(' / ');
  const button = worst && tied.length === 1
    ? '<button type="button" class="btn btn-quiet st-lead-go" data-go="' + esc(holePath(ctx, f.id, worst.number)) + '">Review the ' + ordinal(worst.number) + icon('chevron') + '</button>'
    : '<button type="button" class="btn btn-quiet st-lead-go" data-go="' + esc(ctx.sample ? 'stats/sample-round/' + f.id : 'round/' + f.id) + '">See the round' + icon('chevron') + '</button>';
  return '<section class="card st-lead" aria-labelledby="stLeadTitle"><p class="st-caps" id="stLeadTitle">Your latest round · ' + esc(dayText(f.date)) + ' · ' + esc(teeText(f.state)) + '</p>' +
    '<div class="st-lead-top"><p class="st-lead-score"><b>' + f.total + '</b><span>' + esc(head) + '</span></p>' + (nines ? '<p class="st-lead-nines">' + esc(nines) + '</p>' : '') + '</div>' +
    (line ? '<p class="st-lead-line">' + esc(line) + '</p>' : '') + button + '</section>';
}
// Holes over par in at least two rounds, and in at least half the rounds that scored them, in the range shown. A cause is
// named only when the rounds' own records show it on that hole twice or more: three putts recorded, or a penalty shot.
function costlyHoles(rounds, ctx) {
  // statsFor supplies the selected rounds in chronological order.
  const scored = rounds.filter(r => r.scored);
  if (scored.length < 2) return '';
  const rows = [];
  for (const n of Object.keys(scored[0].holes).map(Number)) {
    const played = scored.filter(r => r.holes[n]?.gross != null && r.holes[n].par != null);
    const over = played.filter(r => r.holes[n].gross > r.holes[n].par);
    if (over.length < 2 || over.length * 2 < played.length) continue;
    const shots = over.reduce((t, r) => t + r.holes[n].gross - r.holes[n].par, 0);
    const putts = over.filter(r => r.holes[n].putts >= 3).length;
    const penalties = over.filter(r => r.holes[n].shots.some(x => x.penalty > 0)).length;
    const detail = putts >= 2 && putts >= penalties ? '3+ putts in ' + putts
      : penalties >= 2 ? 'Penalties in ' + penalties : '';
    const cause = detail ? detail + ' of those ' + over.length + ' rounds' : '';
    const form = played.slice(-20).map(r => r.holes[n].gross - r.holes[n].par);
    rows.push({n, over: over.length, of: played.length, shots, cause, form, latest: over.at(-1).id, par: over.at(-1).holes[n].par});
  }
  if (!rows.length) return '';
  rows.sort((a, b) => b.over - a.over || b.shots - a.shots || a.n - b.n);
  const top = rows.slice(0, 3);
  const caption = top.some(r => r.of > 20) ? 'Last 20 scores per hole · Newest on right' : 'One bar per score · Newest on right';
  const mark = d => '<i class="' + (d <= 0 ? 'hf-par' : d === 1 ? 'hf-one' : 'hf-two') + '"></i>';
  const list = top.map(r => {
    const tally = r.over + ' of ' + r.of + ' over par';
    const cost = plural(r.shots, 'extra stroke');
    const history = r.form.map(d => d === 0 ? 'par' : d < 0 ? -d + ' under' : d + ' over').join(', ');
    const label = 'Hole ' + r.n + ', par ' + r.par + '. ' + tally + ', ' + cost + ' in those rounds. ' +
      (r.cause ? r.cause + '. ' : '') + 'Replay the last over-par score. Recent results, oldest first. ' + history;
    return '<li><button type="button" class="st-costly-row" data-go="' + esc(holePath(ctx, r.latest, r.n)) +
      '" aria-label="' + esc(label) + '">' +
      '<span class="hf-head"><b>Hole ' + r.n + '</b><span>Par ' + r.par + '</span>' + icon('chevron') + '</span>' +
      '<span class="hf-track" aria-hidden="true">' + r.form.map(mark).join('') + '</span>' +
      '<span class="hf-summary"><span>' + tally + '</span><b>' + cost + '</b></span>' +
      (r.cause ? '<span class="hf-note">' + esc(r.cause) + '</span>' : '') + '</button></li>';
  }).join('');
  return '<section class="card st-costly hole-form" aria-labelledby="stCostlyTitle">' +
    '<h2 id="stCostlyTitle">Holes to revisit</h2><p class="hf-intro">Tap a hole to replay its last over-par score.</p>' +
    '<div class="hf-key"><span>' + mark(0) + 'Par or better</span><span>' + mark(1) + 'Bogey</span><span>' + mark(2) + 'Double+</span></div>' +
    '<p class="hf-caption">' + caption + '</p><ul class="st-costly-list">' + list + '</ul></section>';
}

// For a golfer with no tracked shots: what the shot reports are and what fills them, in place of empty pages.
function fillsWithShots(hidden) {
  if (!hidden.length) return '';
  return '<section class="card st-fill" aria-labelledby="stFillTitle"><h2 id="stFillTitle">More fills in when you track shots</h2>' +
    '<p class="st-fill-lede">Your rounds so far have scores but no tracked shots, so these are empty for now:</p>' +
    '<ul class="st-fill-list">' + hidden.map(([title, line]) => '<li><b>' + title + '</b><span>' + line + '</span></li>').join('') + '</ul>' +
    '<p class="st-fill-how">It is one tap for each shot as you play.</p>' +
    '<button type="button" class="btn btn-quiet st-fill-go" data-go="home">Home' + icon('chevron') + '</button></section>';
}

export function renderStats(root, ctx) {
  if (hasTarget(ctx)) ctx = {...ctx, ref: targetRef(ctx.goal)};
  const {book, range, ref, sample} = ctx;
  root.dataset.page = 'stats';
  const s = statsFor(book.entries(), ctx), latest = s.latest;
  if (!s.allRounds) { root.innerHTML = firstStats(s, ctx); statsControls(root, ctx); return; }
  // 42.0.7 (item 9): with no tracked shots in the latest round, its scores lead the page.
  const lead = latest && !hasShotData(latest) && latest.scored ? scoresLead(latest, ctx) : '';
  const anyShots = s.pool.some(hasShotData);
  // The two tiles (J7-1): the average and the best of the full rounds in range, as Stats has always worked them out.
  let tiles;
  if (s.full.length) {
    const n = s.full.length;
    const avgLabel = 'Average · ' + plural(n, 'round');
    tiles = n === 1
      ? (lead && s.full[0].id === latest.id ? '' : '<div class="sx-tile sx-tile-main"><b>' + s.full[0].total + '</b><span>Your full round</span></div>')
      : '<div class="sx-tile sx-tile-main"><b>' + one(s.avgScore) + '</b><span>' + esc(avgLabel) + '</span></div><div class="sx-tile"><b>' + s.best + '</b><span>Best</span></div>';
  } else {
    const pts = s.pickupRounds && s.avgPoints !== null;
    tiles = '<div class="sx-tile sx-tile-main"><b>' + (pts ? one(s.avgPoints) : latest?.total ?? '—') + '</b><span>' + (pts ? 'Average points · ' + plural(s.pointRoundCount, 'round') : latest?.scored ? 'After ' + plural(latest.scored, 'hole') + ' · no full round yet' : 'No score yet') + '</span></div>' +
      (pts && s.bestPoints !== null ? '<div class="sx-tile"><b>' + s.bestPoints + '</b><span>Best points</span></div>' : '');
  }
  const singleFull = s.full.length === 1 ? s.full[0] : null;
  const f14 = s.raw
    ? (s.raw.fairways.of ? s.raw.fairways.hit + ' of ' + s.raw.fairways.of : '—')
    : singleFull?.fairways?.of
      ? singleFull.fairways.hit + ' of ' + singleFull.fairways.of
      : s.fairways != null ? one(s.fairways) + ' of 14' : '—';
  const g18 = s.raw
    ? (s.raw.greens.of ? s.raw.greens.hit + ' of ' + s.raw.greens.of : '—')
    : singleFull?.greens?.of
      ? singleFull.greens.hit + ' of ' + singleFull.greens.of
      : s.greens != null ? one(s.greens) + ' of 18' : '—';
  const pr = s.putts != null ? one(s.putts) : s.recordedPutts != null && s.recordedPuttHoles ? s.recordedPutts + ' in ' + plural(s.recordedPuttHoles, 'hole') : '—';
  const noFacts = f14 === '—' && g18 === '—' && pr === '—';
  const partialPutts = !anyShots && s.putts == null && s.recordedPuttHoles && s.recordedPutts != null && f14 === '—' && g18 === '—';
  const facts3 = partialPutts ? '<p class="st-note">' + plural(s.recordedPutts, 'putt') + ' recorded on ' + plural(s.recordedPuttHoles, 'hole') + '.</p>' : noFacts && !anyShots ? '' : '<div class="sx-three"><span><b>' + f14 + '</b><small>Fairways</small></span><span><b>' + g18 + '</b><small>Greens</small></span><span><b>' + pr + '</b><small>' + (s.putts != null ? 'Putts a round' : 'Putts') + '</small></span></div>' +
    (s.raw ? '<p class="st-note">' + plural(s.raw.holes, 'hole') + ' scored so far. Per round once a full round is in.</p>' : '');
  const like = s.sg ? likeFor(book.entries(), ctx, s, ctx.ref) : null, d = findShots(book.entries(), ctx);
  const holesPath = latest?.id ? (sample ? 'stats/sample-round/' + latest.id + '/holes' : 'round/' + latest.id + '/holes') : null;
  const row = (path, title, line) => '<button type="button" class="st-row" data-go="' + path + '"><span><b>' + title + '</b>' + (line ? '<small>' + line + '</small>' : '') + '</span>' + icon('chevron') + '</button>';
  // 42.0.7 (item 9): a report shows only when it has something in it; for a golfer with no tracked shots one card says what
  // fills the rest (fillsWithShots).
  const showHoles = holesPath && !!latest?.sg;
  const hidden = anyShots ? [] : [['Gain Zone', 'Where you can save shots at Roscommon'], ['Shots gained', 'Each part of your game against a handicap'], ['Approach shots', 'How close you hit it from each distance']];
  const rows = showHoles ? '<section class="card st-rows">' +
    (showHoles ? row(holesPath, 'Your latest round, hole by hole', dayText(latest.date)) : '') +
    '</section>' : '';
  const trend = s.trend.length > 1 ? '<figure class="score-trend" aria-label="Round score history"></figure>' : '';
  root.innerHTML = '<div class="page stats-page st-page"><header class="sx-head"><h1>' + (sample ? 'Sample stats' : 'Your game') + '</h1>' + segRange(range) + '</header>' +
    (sample ? sampleSource(true) : '') +
    (s.usingPractice ? '<p class="note-chip">Showing practice rounds until an on-course round is saved.</p>' : '') +
    lead + (tiles || facts3 || trend ? '<section class="card elite-score">' + (tiles ? '<div class="sx-tiles">' + tiles + '</div>' : '') + trend + facts3 + '</section>' : '') +
    (!s.sg ? '' : hasTarget(ctx) ? targetCard(s, ctx) : targetAsk) +
    (ctx.locked ? '' : gainCard55(d, hasTarget(ctx))) +
    (s.sg && !hasTarget(ctx) ? '<section class="card g55 g55-home"><header><h2>Shots gained</h2><button type="button" class="link" data-go="stats/gained">See all</button></header><p>A round against ' + against98(ctx) + '</p>' + ledger55(s, like) + '</section>' : '') +
    (d.rounds ? '' : costlyHoles(s.shown, ctx)) +
    (!s.sg && anyShots ? '<section class="card st-wait"><h2>Shots gained</h2><p>Track at least 9 holes from tee to cup in one round, putts included, to see where you gain and lose.</p></section>' : '') +
    fillsWithShots(hidden) +
    rows +
    honoursHtml(book.entries(), s.pool, ctx) +
    (sample ? '' : '<p class="muted small">' + plural(s.allRounds, 'round') + ' on this phone</p>') +
    '<p class="st-links"><button type="button" class="link" data-go="stats/how">How these numbers work</button>' +
      (sample || ctx.locked ? '' : '<button type="button" class="link" data-go="sample-stats">See a sample (20 rounds)</button>') + '</p></div>';
  if (trend) drawScoreTrend(root.querySelector('.score-trend'), s.trend, s.avgScore);
  statsControls(root, ctx);
}

// Your honours board. 45.12.60: moved here from Improve, which now holds one job.
function honoursHtml(entries, pool, {clubTotal, fullShot, unit = 'yd'}) {
  const h = honoursFor(entries, {clubTotal, fullShot}), best = pool.filter(r => r.complete).reduce((m, r) => !m || r.total <= m.total ? r : m, null), rows = [], on = at => at ? ', ' + dayText(at) : '';
  if (best) rows.push(['Best round', best.total + on(best.date)]);
  if (h.bestNine) rows.push(['Best ' + h.bestNine.nine + ' nine', h.bestNine.total + on(h.bestNine.date)]);
  if (h.longestDrive) rows.push(['Longest drive', (unit === 'm' ? Math.round(h.longestDrive.metres) : Math.round(h.longestDrive.yards)) + ' ' + unit + ' on the ' + ordinal(h.longestDrive.hole)]);
  return rows.length ? '<section class="card g55 g55-home i60-honours"><header><h2>Your honours board</h2></header><dl>' + rows.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') + '</dl></section>' : '';
}

// ---- 45.12.55: Shots gained, as a Tour stats page sets it out: a name, a value and where it ranks, on thin rules. ----
// The value is against the golfer chosen above. "Plays like" is the handicap that part of the game plays to (play-like.js), the same
// whoever is chosen, so a club golfer has a rank to read as a Tour player has his.
// 45.12.98: carried on past 18 along the same straight line, as the target is, so a 26 handicap reads 26 and not 18+.
function level98(scratch, h18) {
  const e = scratch === undefined || h18 === undefined ? null : skillEstimate(scratch, h18);
  if (!e) return null;
  return e.outside && e.position ? -18 * scratch / (h18 - scratch) : e.outside ? 0 : e.position;
}
const plays55 = (scratch, h18) => { const v = level98(scratch, h18); return v === null ? '–' : v > TARGET_MAX ? TARGET_MAX + '+' : Math.round(v) === 0 ? 'Scratch' : String(Math.round(v)); };
const val55 = v => Math.abs(v) < .05 ? '0.0' : signed(v);
const vs55 = {tour: 'a tour pro', scratch: 'a scratch golfer', h18: 'an 18 handicap'};
const hasTarget = ctx => Number.isInteger(ctx.goal), targetName = goal => goal ? 'Handicap ' + goal : 'Scratch';
const isTarget = ctx => hasTarget(ctx) && ctx.ref === targetRef(ctx.goal);
const against98 = ctx => isTarget(ctx) ? 'your target, ' + (ctx.goal || 'scratch') : vs55[ctx.ref] || yardstick(ctx.ref).short;
// The part furthest behind, once it is clear of nothing. Putting waits for its first-putt lengths, as Gain Zone's does.
const gapPart = s => s.worstPart && s.sg[s.worstPart] <= -.1 && PARTS.every(p => s.sg[p] >= s.sg[s.worstPart]) ? s.worstPart : null;
function evidenceNote(e, cls = 'g55-note') {
  const note = puttNote(e);
  return note ? '<p class="' + cls + '">' + esc(note) + '</p>' : '';
}
// Rounds in which he played to it. Each point is a round scaled to 18 holes, so a short round compares fairly.
const madeIt = s => s.sgRounds.filter(r => r.total >= -.05).length;
const madeWords = (s, goal) => { const k = madeIt(s), n = s.sgRounds.length; return n < 2 ? '' : (k === n ? 'You played to ' + (goal || 'scratch') + ' in every one of ' + n + ' rounds.' : k ? 'You played to ' + (goal || 'scratch') + ' in ' + k + ' of ' + n + ' rounds.' : 'You have not played to ' + (goal || 'scratch') + ' in these ' + n + ' rounds yet.'); };
const TAB55 = {driving: 'Tee shots', approach: 'Approach', short: 'Around green', putting: 'Putting', both: 'Approach + putting'};
function likeFor(entries, ctx, s, ref) {
  const of = k => k === ref ? s.sg : statsFor(entries, {...ctx, ref: k}).sg, a = of('scratch'), b = of('h18');
  return Object.fromEntries([...shownParts(s.puttFacts), 'total'].map(p => [p, plays55(a && shownValue(a, p), b && shownValue(b, p))]));
}
// One scale for the four parts. The zero line sits where the figures need it, so the bars use the whole width.
const bar55 = (v, lo, hi) => { const z = -lo / (hi - lo) * 100, w = Math.abs(v) / (hi - lo) * 100; return '<i class="g55-bar" aria-hidden="true" style="--z:' + z.toFixed(1) + '%"><i class="' + (v < 0 ? 'neg' : 'pos') + '" style="width:' + (Math.abs(v) < .05 ? 0 : Math.max(2, w)).toFixed(1) + '%"></i></i>'; };
function ledger55(s, like, gap = null) {
  const parts = shownParts(s.puttFacts), vs = parts.map(p => shownValue(s.sg, p));
  const hi = Math.max(0, ...vs), lo = Math.min(0, ...vs), pad = Math.max(0, 1.5 - (hi - lo));
  return '<div class="g55-ledger"><p class="g55-cols" aria-hidden="true"><span></span><span></span><span>Gained</span><span>Plays like</span></p>' + parts.map((p, i) => {
    const path = p === 'both' ? 'approach' : p, words = p === 'both' ? 'Approach and putting' : PART_WORDS[p];
    return '<button type="button" data-own data-go="stats/gained/' + path + '" aria-label="' + words + ', ' + val55(vs[i]) + ' a round, plays like ' + (like[p] === '–' ? 'not known yet' : like[p]) + (gap === p ? ', your biggest gap' : '') + '"><b>' + TAB55[p] + (gap === p ? '<small>Biggest gap</small>' : '') + '</b>' + bar55(vs[i], lo - pad / 2, hi + pad / 2) + '<strong>' + val55(vs[i]) + '</strong><em>' + like[p] + '</em>' + icon('chevron') + '</button>';
  }).join('') + '</div>' + evidenceNote(s.puttFacts);
}
function rounds55(list, picked, made = '') {
  if (list.length < 2) return '';
  const sel = list.find(r => r.id === picked) || list.at(-1), top = Math.max(...list.map(r => Math.abs(r.total)), 1), any = list.some(r => r.total < 0), all = list.every(r => r.total < 0);
  return '<section class="g55-rounds"><div class="g55-row-head"><h2>Round by round</h2><span>' + dayText(sel.date) + ' <b>' + val55(sel.total) + '</b></span></div>' + (made ? '<p class="g55-note t98-made">' + made + ' Bars above the line are the rounds you did.</p>' : '') +
    '<div class="g55-chart' + (any ? all ? ' down' : ' both' : '') + '">' + list.map(r => '<button type="button" data-pick-sg-round="' + r.id + '" aria-pressed="' + (r === sel) + '" aria-label="' + dayText(r.date) + ', ' + val55(r.total) + '"><i style="' + (r.total >= 0 ? 'bottom:var(--zero);height:calc(var(--up) * ' + (r.total / top).toFixed(3) + ')' : 'top:calc(100% - var(--zero));height:calc(var(--dn) * ' + (-r.total / top).toFixed(3) + ')') + '"></i></button>').join('') + '</div>' +
    '<dl class="g55-split">' + shownParts(sel.puttFacts).map(p => '<div><dt>' + TAB55[p] + '</dt><dd>' + val55(shownValue(sel, p)) + '</dd></div>').join('') + '</dl>' + evidenceNote(sel.puttFacts) + '</section>';
}
const refs55 = ctx => {
  const own = hasTarget(ctx), picked = isTarget(ctx) ? 'h18' : ctx.ref;
  const list = Object.entries(YARDSTICKS).filter(([k]) => !(k === 'scratch' && own && ctx.goal === 0));
  return '<div class="seg g55-refs" role="group" aria-label="Compare with">' + list.map(([k, v]) => '<button type="button" data-ref="' + k + '" aria-pressed="' + (k === picked) + '">' + (k === 'h18' && own ? targetName(ctx.goal) : v.name) + '</button>').join('') + '</div>' +
    '<button type="button" class="link t98-link" data-target>' + (own ? 'Change your target' : 'Set your own target') + '</button>';
};
// ---- 45.12.98: Your target. He picks the handicap he wants to play to; every figure is then the gap to that golfer. ----
function targetCard(s, ctx) {
  const t = {...ctx, ref: targetRef(ctx.goal)}, like = likeFor(ctx.book.entries(), t, s, t.ref), gone = s.sg.total >= -.05, gap = ctx.locked ? null : gapPart(s), n = one(Math.abs(s.sg.total));
  return '<section class="card g55 g55-home t98"><header><h2>Your target</h2><button type="button" class="t98-pill" data-target aria-label="Your target, ' + targetName(ctx.goal).toLowerCase() + '. Change it">' + targetName(ctx.goal) + icon('chevron') + '</button></header>' +
    '<div class="t98-gap"><b>' + (gone && Math.abs(s.sg.total) < .05 ? '0.0' : n) + '</b><p><strong>' + (gone ? 'shots a round better' : 'shots a round to go') + '</strong><span>' + (like.total === '–' ? '' : 'You play like ' + (like.total === 'Scratch' ? 'scratch' : /^(8|11|18)$/.test(like.total) ? 'an ' + like.total : 'a ' + like.total) + '. ') + (gone && ctx.goal ? 'Time to pick a lower one.' : madeWords(s, ctx.goal)) + '</span></p></div>' +
    ledger55(s, like, gap) + '<button type="button" class="t98-all" data-own data-go="stats/gained"><span>Round by round</span>' + icon('chevron') + '</button></section>';
}
const targetAsk = '<button type="button" class="card g55-door t98-ask" data-target><span><b>Set your target</b><small>Pick a handicap to aim for and see what it takes</small></span>' + icon('chevron') + '</button>';
function openTarget(ctx) {
  const entries = ctx.book.entries(), a = statsFor(entries, {...ctx, ref: 'scratch'}), b = statsFor(entries, {...ctx, ref: 'h18'}), known = !!(a.sg && b.sg);
  // The model is a straight line between the two, so every step of the slider is one sum and moves at once.
  const parts = shownParts(a.puttFacts);
  const at = (p, h) => shownValue(a.sg, p) + h / 18 * (shownValue(b.sg, p) - shownValue(a.sg, p)), lvl = known ? level98(a.sg.total, b.sg.total) : null, now = lvl === null ? null : Math.min(TARGET_MAX, Math.round(lvl));
  const hcps = a.shown.map(r => r.hcp).filter(Number.isInteger), own = hcps.length ? hcps.at(-1) : null, from = now ?? (own === null ? null : Math.max(0, Math.min(TARGET_MAX, own)));
  let goal = hasTarget(ctx) ? ctx.goal : from === null ? 18 : Math.max(0, from - 3);
  const rate = ctx.targetTee?.rating, top = known ? Math.max(1, ...parts.map(p => -at(p, 0))) : 1;
  const score = h => rate ? 'That is about ' + Math.round(rate.courseRating + h * rate.slopeRating / 113) + ' off the ' + ctx.targetTee.name + ' tees' : '';
  const rows = known ? '<div class="t98-parts">' + parts.map(p => '<p data-p="' + p + '"><b>' + TAB55[p] + '</b><i aria-hidden="true"><u></u></i><strong></strong></p>').join('') + '</div>' + evidenceNote(a.puttFacts, 't98-wait') : '<p class="t98-wait">Track nine holes from tee to cup, putts included, and this shows what it takes.</p>';
  const sheet = openSheet({name: 'target', scrim: true, textScale: true, label: 'Your target',
    html: '<div class="sheet-head"><h2 class="sheet-title">Your target</h2><button type="button" class="btn btn-line sheet-close-words" data-act="close">' + icon('close') + 'Close</button></div>' +
      '<div class="t98-sheet"><p class="t98-big" aria-live="polite"><b></b><span></span></p>' +
      '<div class="t98-slide"><button type="button" data-act="step:-1" aria-label="One lower">−</button><div class="t98-rail" style="--now:' + ((from ?? 0) / TARGET_MAX).toFixed(4) + '">' +
        '<input type="range" min="0" max="' + TARGET_MAX + '" step="1" value="' + goal + '" aria-label="Target handicap">' + (from === null ? '' : '<em style="--at:' + (from / TARGET_MAX).toFixed(4) + '">' + (now === null ? 'Handicap ' + from : 'You play like ' + (from || 'scratch')) + '</em>') + '</div>' +
        '<button type="button" data-act="step:1" aria-label="One higher">+</button></div>' +
      '<p class="t98-say"></p>' + rows +
      '<button type="button" class="btn btn-main wide" data-act="save">Save target</button>' + (hasTarget(ctx) ? '<button type="button" class="btn btn-quiet wide" data-act="clear">Remove target</button>' : '') + '</div>',
    onClick(act) {
      if (act === 'close') { sheet.close(); return; }
      if (act.startsWith('step:')) { goal = Math.max(0, Math.min(TARGET_MAX, goal + Number(act.slice(5)))); draw(); return; }
      sheet.close(); ctx.saveTarget?.(act === 'clear' ? null : goal);
    }});
  const $ = q => sheet.body.querySelector(q), input = $('input');
  function draw() {
    input.value = goal; input.setAttribute('aria-valuetext', targetName(goal)); input.style.setProperty('--at', goal / TARGET_MAX);
    $('.t98-big b').textContent = goal || 'Scratch'; $('.t98-big span').textContent = score(goal);
    const total = known ? at('total', goal) : null, step = from === null ? null : from - goal;
    $('.t98-say').textContent = total === null ? 'Aim about three better than you play now.' : total >= -.05 ? goal ? 'You already play to this. Aim a little lower.' : 'You already play to scratch.' : one(-total) + ' shots a round to find' + (step > 6 ? '. That is a long road, so a nearer target will tell you more.' : '.');
    if (known) for (const row of sheet.body.querySelectorAll('.t98-parts p')) { const v = at(row.dataset.p, goal), behind = v < -.05; row.classList.toggle('is-there', !behind); row.querySelector('u').style.width = (behind ? Math.max(2, -v / top * 100) : 0).toFixed(1) + '%'; row.querySelector('strong').textContent = behind ? one(-v) : 'There'; }
  }
  input.addEventListener('input', () => { goal = Number(input.value); draw(); });
  draw();
}
const table55 = (heads, rows) => '<table class="g55-table"><thead><tr>' + heads.map(h => '<th scope="col">' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr><th scope="row">' + esc(r[0]) + '</th>' + r.slice(1).map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
export function renderGained(root, ctx, opts = {}) {
  const {book, range, ref, part, sample, unit = 'yd'} = ctx, entries = book.entries();
  root.dataset.page = 'gained';
  const s = statsFor(entries, ctx), back = part ? subBar('stats/gained', 'Shots gained', PART_WORDS[part]) : subBar('stats', sample ? 'Sample stats' : 'Stats', 'Shots gained');
  const page = body => { root.innerHTML = '<div class="page stats-page g55">' + back + (sample ? sampleSource() : '') + '<div class="page-body">' + body + '</div></div>'; statsControls(root, ctx); };
  if (!s.sg) return page('<h1 class="g55-h1">No rounds to count yet</h1><p class="g55-sub">Shots gained needs a saved round with nine holes tracked from tee to cup, putts included.</p>');
  const like = likeFor(entries, ctx, s, ref), err = 3.5 / Math.sqrt(Math.max(1, s.sgCount)), per = 18 / s.sg.holes, joint = part === 'approach' || part === 'putting', held = joint && !s.puttFacts.ranked;
  const hero = (v, l, words) => '<div class="g55-pair"><p><b>' + val55(v) + '</b><span>' + words + '</span></p><p><b>' + l + '</b><span>handicap it<br>plays like</span></p></div>';
  if (!part) {
    const target = isTarget(ctx), scopeKey = (sample ? 'sample:' : 'player:') + range + ':' + ref, noDrop = missingDropCount(s.sgContributors);
    return page(refs55(ctx) + hero(s.sg.total, like.total, 'shots a round<br>against ' + against98(ctx)) + ledger55(s, like, target && !ctx.locked ? gapPart(s) : null) +
      '<p class="g55-note">' + plural(s.sgCount, 'round') + ', ' + plural(s.sg.holes, 'hole') + '. Give or take ' + one(err) + ' in each part.' + (noDrop ? ' ' + plural(noDrop, 'shot') + (noDrop === 1 ? ' has' : ' have') + ' no drop saved.' : '') + '</p>' +
      rounds55(s.sgRounds, pickedSgRound.get(scopeKey), target ? madeWords(s, ctx.goal) : '') + '<button type="button" class="g55-more" data-go="stats/how"><span>How these numbers work</span>' + icon('chevron') + '</button>');
  }
  // One part: where it is won and lost, then the shots behind it.
  const contributors = s.sgContributors, tabs = '<div class="g55-tabs" role="group" aria-label="Part of the game">' + PARTS.map(p => '<button type="button" data-tab55="' + p + '" aria-pressed="' + (p === part) + '">' + TAB55[p] + '</button>').join('') + '</div>';
  // Keep the factual counts accessible, including on direct links to a suppressed split.
  const partTable = (headers, rows) => held ? table55(headers.slice(0, -1), rows.map(row => row.slice(0, -1))) : table55(headers, rows);
  let table;
  if (part === 'putting') { const t = puttTable(contributors, unit), rows = t.rows.filter(q => q.n);
    table = rows.length ? partTable(['First putt', 'Greens', 'Putts', 'Gained'], rows.map(q => [q.words, q.n, (q.putts / q.n).toFixed(2), val55(q.sg * per)])) : '';
    const makes = puttMakes(contributors, unit).filter(q => q.n);
    if (makes.reduce((n, q) => n + q.leaves, 0) >= 8) table += '<h2 class="g55-h2">Every putt</h2>' + table55(['Length', 'Putts', 'Holed', 'Miss leaves'], makes.map(q => [q.words, q.n, Math.round(q.holed / q.n * 100) + '%', q.left === null ? '—' : unit === 'm' ? one(q.left * .3048).replace('.0', '') + ' m' : Math.round(q.left) + ' ft'])); }
  else { const rows = shotTable(contributors, part, unit); table = partTable(part === 'driving' ? ['Club', 'Shots', 'Fairways', 'Gained'] : ['From', 'Shots', 'Greens', 'Gained'], rows.map(q => [q.words, q.n, q.on, val55(q.sg * per)])); }
  const shots = held ? [] : contributors.flatMap(r => Object.values(r.holes).flatMap(f => !f.parts ? [] : part === 'putting' ? [{hole: f.number, sg: f.parts.putting, text: plural(f.putts, 'putt') + (f.firstPutt && f.firstPutt.source !== 'middle' ? ' from ' + (unit === 'm' ? one(f.firstPutt.feet * .3048).replace('.0', '') + ' m' : Math.round(f.firstPutt.feet) + ' ft') : ''), date: r.date, id: r.id}]
    : f.shots.filter(x => x.cat === part && x.sg !== null).map(x => ({hole: f.number, sg: x.sg, text: (x.club ? reviewedClub(x, clubName(x.club)) : 'Shot') + (part === 'driving' ? (Number.isFinite(x.yards) ? ', ' + yardsIn(x.yards, unit) + ' ' + unit : '') : Number.isFinite(x.from) ? ' from ' + yardsIn(x.from, unit) + ' ' + unit : ''), date: r.date, id: r.id, note: x.penalty ? ', penalty' : ''})))).sort((a, b) => a.sg - b.sg);
  const list = (title, rows) => rows.length ? '<section class="g55-shots"><h2>' + title + '</h2>' + rows.map(x => '<button type="button" data-go="' + holePath(ctx, x.id, x.hole) + '"><b>' + ordinal(x.hole) + '</b><span>' + esc(x.text) + '<small>' + dayText(x.date) + (x.note || '') + '</small></span><strong>' + val55(x.sg) + '</strong>' + icon('chevron') + '</button>').join('') + '</section>' : '';
  const key = held ? 'both' : part;
  const heading = hero(shownValue(s.sg, key), like[key], (held ? 'Approach + putting' : 'shots a round') + '<br>against ' + against98(ctx));
  page(tabs + heading + (joint ? evidenceNote(s.puttFacts) : '') + table + (part === 'approach' ? '<button type="button" class="g55-more" data-go="stats/approach"><span>How close you hit it</span>' + icon('chevron') + '</button>' : '') +
    list('Cost you most', shots.filter(x => x.sg < -.05).slice(0, 5)) + list('Your best', shots.filter(x => x.sg > .05).slice(-3).reverse()));
}
// The Stats page's two doors: what to find, and where he stands.
function gainCard55(d, target = false) {
  if (!d.finds.length) return d.need && d.rounds ? '<button type="button" class="card g55-door" data-go="stats/gain-zone"><span><b>Gain Zone</b><small>' + plural(d.need, 'more tracked round') + ' to see where you can save shots</small></span>' + icon('chevron') + '</button>' : '';
  return '<button type="button" class="card g55-door" data-go="stats/gain-zone"><strong>' + one(d.total) + '</strong><span><b>shots to find a round</b><small>' + (target ? 'Start here: ' + esc(d.finds[0].title.charAt(0).toLowerCase() + d.finds[0].title.slice(1)) : esc(d.finds[0].title)) + '</small></span>' + icon('chevron') + '</button>';
}

// Approach by distance: seven bands, per shot, with greens hit and the clubs used. Facts only, never advice.
export function renderApproach(root, ctx) {
  const {book, ref, band, sample, unit = 'yd'} = ctx;
  root.dataset.page = 'approach';
  const s = statsFor(book.entries(), ctx), bands = approachBands(s.shown), y = yardstick(ref), evidence = puttEvidence(s.shown);
  const unitName = unit === 'm' ? 'metres' : 'yards';
  const bandName = b => {
    if (unit === 'm') {
      // Analysis groups by rounded yards. Convert the boundaries between groups for display.
      const low = yardsIn(b.lo - .5, unit), high = yardsIn(b.hi + .5, unit);
      if (!Number.isFinite(b.hi)) return low + '+';
      return b.lo === 0 ? 'Under ' + high : low + '–' + high;
    }
    if (!Number.isFinite(b.hi)) return (b.lo - 1) + '+';
    return b.lo === 0 ? 'Under ' + b.hi : b.lo + '–' + b.hi;
  };
  const max = Math.max(.3, ...bands.filter(b => b.perShot !== null).map(b => Math.abs(b.perShot))) * 1.1;
  const pct = v => Math.round(v * 100) + '%', clubs = b => b.clubList.slice(0, 2).map(([c, k]) => c + ' ' + k).join(', ') + (b.clubList.length > 2 ? ', others ' + b.clubList.slice(2).reduce((t, x) => t + x[1], 0) : '');
  const apBar = b => {
    const w = b.perShot === null ? 0 : Math.min(48, Math.abs(b.perShot) / max * 48);
    const cls = b.perShot === null ? '' : b.perShot >= 0 ? 'pos' : 'neg';
    return '<span class="rg-ap-track"><span class="rg-ap-zero"></span>' + (cls ? '<span class="rg-ap-bar ' + cls + '" style="width:' + w.toFixed(1) + '%"></span>' : '') + '</span>';
  };
  const sp = v => { const text = Math.abs(v).toFixed(2); return (text === '0.00' ? '' : v > 0 ? '+' : '−') + text; };
  const counted = bands.filter(b => b.shots >= 5), best = counted.length ? counted.reduce((m, b) => b.perShot > m.perShot ? b : m) : null, worst = counted.length ? counted.reduce((m, b) => b.perShot < m.perShot ? b : m) : null;
  const top = b => b.clubList[0]?.[0];
  const shortClubs = b => b.clubList.slice(0, 2).map(([c]) => c).join(', ') || (b.shots ? plural(b.shots, 'shot') : 'No shots yet');
  if (band != null && bands[band]) {
    const b = bands[band], near = [bands[band + 1], bands[band - 1]].filter(x => x && x.shots >= 5 && x.greenShare !== null).sort((a, c) => c.greenShare - a.greenShare)[0];
    const window = (ctx.range === 'all' ? '' : 'last ') + plural(s.shown.length, 'round');
    const coverage = s.shown.length > 1
      ? plural(b.shots, 'shot') + ' across ' + b.roundCount + ' of ' + (sample ? 'the sample ' : 'your ') + window
      : plural(b.shots, 'shot') + ' in ' + plural(b.roundCount, 'round');
    const say = b.shots ? 'Across all clubs, ' + pct(b.greenShare) + ' of shots hit the green from this range.' +
      (near ? ' In the ' + bandName(near).toLowerCase() + ' ' + unit + ' band, ' + pct(near.greenShare) + ' hit the green.' : '') :
      'No shots from this distance yet.';
    root.innerHTML = '<div class="page stats-page approach-page">' + subBar('stats/approach', 'Approach shots', bandName(b) + ' ' + unitName) + (sample ? sampleSource() : '') + '<div class="page-body">' +
      (evidence.ranked ? '<section class="card band-lead p-' + (b.short ? 'short' : 'approach') + '"><p><b class="big">' + (b.perShot === null ? '—' : sp(b.perShot)) + '</b> shots gained or lost a shot</p><span class="mini">' + apBar(b) + '</span><p class="muted small">' + coverage + ' · ' + (b.shots ? sp(b.sg).replace(/(\.\d)\d$/, '$1') + ' in all · ' : '') + 'against ' + esc(y.name) + '</p></section>' : '<p class="muted small">' + coverage + '</p>') + evidenceNote(evidence) +
      '<div class="tiles three part-tiles"><div class="tile p-approach"><b>' + b.greens + ' <small>of ' + b.shots + '</small></b><small>Greens hit</small></div><div class="tile p-approach"><b>' + (Number.isFinite(b.leftYd) ? yardsIn(b.leftYd, unit) + ' ' + unit : '—') + '</b><small>Left after a miss</small></div><div class="tile p-approach"><b>' + esc(top(b) || '—') + '</b><small>' + (top(b) ? 'Most used · ' + b.clubList[0][1] + ' of ' + b.shots + ' shots' : 'No club yet') + '</small></div></div>' +
      '<section class="card"><h2>Greens hit, by distance</h2><div class="gh-list">' + bands.map(x => '<p class="gh-row' + (x.i === b.i ? ' on' : '') + (x.short ? ' short' : '') + '"><span>' + bandName(x) + '</span><span class="gh-bar"><i style="width:' + (x.greenShare === null ? 0 : x.greenShare * 100).toFixed(0) + '%"></i></span><b>' + (x.greenShare === null ? '—' : pct(x.greenShare)) + '</b></p>').join('') + '</div></section>' +
      '<p class="band-say">' + esc(say) + '</p></div></div>';
  } else {
    // J11-3: greens hit from each distance and, after a miss, how far is usually left. Shortest first; the seven bands
    // the code has always used (D23), named in the golfer's unit. Counts only: nothing here is a new number.
    const list = bands.slice().reverse();
    const withShots = list.filter(b => b.shots >= 5 && b.greenShare !== null);
    const top = withShots.length ? withShots.reduce((m, b) => b.greenShare > m.greenShare ? b : m) : null;
    const far = list.filter(b => b.shots && !b.short).at(-1);
    const total = bands.reduce((t, b) => t + b.shots, 0);
    const window = String(ctx.range) === 'all' ? 'all your rounds' : 'your last ' + plural(s.shown.length, 'round');
    const said = top ? 'Your best range is ' + bandName(top) + ' ' + unit + ': ' + top.greens + ' green' + (top.greens === 1 ? '' : 's') + ' in ' + top.shots + '.' +
      (far && far !== top && far.shots ? ' From ' + bandName(far).toLowerCase() + ' ' + unit + ' you hit ' + far.greens + ' in ' + far.shots + '.' : '') : '';
    // 42.0.7 (item 9): with no approach shots tracked yet, the page says what fills it before the empty bands.
    const empty = total ? '' : '<section class="card ap-empty"><h2>No approach shots yet</h2><p>This page fills in when you track your shots: one tap for each shot as you play.</p></section>';
    root.innerHTML = '<div class="page stats-page approach-page">' + subBar('stats/gained/approach', 'Approach shots', '') + (sample ? sampleSource() : '') + '<div class="page-body ap-body">' +
      '<h1 class="ap-title">How close you hit it</h1>' + empty +
      '<section class="card ap-card"><p class="ap-cols" aria-hidden="true"><span>From</span><span>Greens hit</span></p><div class="ap-list">' + list.map(b => {
        const share = b.greenShare === null ? 0 : b.greenShare * 100;
        return '<button type="button" class="ap-row" data-band="' + b.i + '" aria-label="' + esc(bandName(b) + ' ' + unitName + ': ' + (b.shots ? b.greens + ' greens hit of ' + b.shots : 'no shots yet')) + '">' +
          '<span class="ap-from">' + esc(bandName(b)) + ' ' + unit + '</span>' +
          '<span class="ap-bar" aria-hidden="true"><i style="width:' + share.toFixed(0) + '%"></i></span>' +
          '<b class="ap-count">' + (b.shots ? b.greens + ' of ' + b.shots : '—') + '</b>' +
          '<small class="ap-left">' + (b.shots ? (Number.isFinite(b.leftYd) ? 'Misses leave about ' + yardsIn(b.leftYd, unit) + ' ' + unit : b.greens === b.shots ? 'Every one on the green' : 'Nothing left to measure') : 'No shots from here yet') + '</small></button>';
      }).join('') + '</div></section>' +
      (said ? '<p class="ap-said">' + esc(said) + '</p>' : '') +
      '<p class="ap-foot">From ' + esc(window) + ' · ' + plural(total, 'shot') + ' to the green, chips included. Distance is to the middle of the green.</p></div></div>';
  }
  statsControls(root, ctx);
}

export function renderHow(root, ctx) {
  const m = ctx.unit === 'm';
  const distEx = m ? '140 m fairway' : '150 yd fairway';
  const puttEx = m ? '3 m putt' : '10 ft putt';
  // 42.0.8 (item 2): Approach and Around the green split 30 yards from the green's EDGE (facts.js); the distance bands on
  // Approach shots are a different view (to the middle) and keep their names.
  const edge = (m ? '27 m (30 yd)' : '30 yards') + ' of the green’s edge', edgeFrom = (m ? '27 m (30 yd)' : '30 yards') + ' from the green’s edge';
  root.dataset.page = 'how';
  root.innerHTML = '<div class="page stats-page how-page">' + subBar('stats', 'Stats', 'How these numbers work') + (ctx.sample ? sampleSource() : '') +
    '<div class="page-body how-cards">' +
    '<section class="card how-card"><h2>Shots gained or lost</h2>' +
      '<p>Each shot is compared with what a golfer of the chosen handicap would take from the same spot. A ball stuck behind trees costs the shot that put it there.</p>' +
      '<div class="how-ex"><span><b>' + distEx + '</b> <small>(2.9)</small> to <b>' + puttEx + '</b> <small>(1.6)</small></span><span class="rg-net-pill pos">+0.3</span></div>' +
      '<p class="muted small how-note"><b>Tour pro</b> uses published Tour averages. <b>Scratch</b>, <b>Handicap 18</b> and <b>your target</b> are modelled so that 18 holes add up to Roscommon’s own men’s course ratings.</p></section>' +
    '<section class="card how-card"><h2>The four parts of your game</h2>' +
      '<div class="how-parts">' +
        '<div class="how-part"><i class="how-dot p-drv" aria-hidden="true"></i><div><b>Tee shots</b><small>On par 4s and par 5s</small></div></div>' +
        '<div class="how-part"><i class="how-dot p-app" aria-hidden="true"></i><div><b>Approach shots</b><small>From further than ' + edgeFrom + ', off the green</small></div></div>' +
        '<div class="how-part"><i class="how-dot p-sht" aria-hidden="true"></i><div><b>Around the green</b><small>Inside ' + edge + ', off the green</small></div></div>' +
        '<div class="how-part"><i class="how-dot p-put" aria-hidden="true"></i><div><b>Putting</b><small>On the green — a measured first putt, or paces, beats GPS for short putts</small></div></div>' +
      '</div></section>' +
    '<section class="card how-card"><h2>What counts, and how sure it is</h2>' +
      '<div class="how-miles">' +
        '<div class="how-mile"><b>1 round</b><span>First look</span><small>Give or take 3.5 a part</small></div>' +
        '<div class="how-mile"><b>5 rounds</b><span>Early read</span><small>One thing to practise</small></div>' +
        '<div class="how-mile hi"><b>10 rounds</b><span>Solid</span><small>A trend at 20</small></div>' +
      '</div>' +
      '<p class="muted small how-note">A round contributes once 9+ holes are tracked tee-to-cup with putts, scaled smoothly to 18 holes.</p></section>' +
    '<section class="card how-card"><h2>How it plays, and the caddie</h2>' +
      '<div class="how-dl">' +
        '<div><b>Plays</b><p>The distance after slope, wind and air temperature, against carries measured at 25 °C. Off in competitions.</p></div>' +
        '<div><b>Tee and approach plans</b><p>Uses where your shots usually finish, scored with the app’s Handicap 18 model, to find the target that costs the fewest strokes and the best miss. Off the tee it starts with Driver and steps down when your pattern does not fit the gap. Off in competitions.</p></div>' +
      '</div></section>' +
    '</div></div>';
  statsControls(root, ctx);
}

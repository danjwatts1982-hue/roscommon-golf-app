// After the round: Round complete (J6-1), the round story in up to five cards (J6-2 .. J6-5, J13-5), hole by hole
// (J7-2), the replay of one hole (J11-2) and "Against your usual". Release 3 (package C) rewrote the first and added
// the story; every number shown is read from roundFacts() and the release 3 helpers (story-facts.js, facts.js
// againstHandicap, honours.js), never computed again here.
import {esc, icon, dayText, toPar, signed, one, plural, ordinal, yardsIn, scoreName} from './ui.js?v=ux-r451241r3';
import {roundFacts, story, pointsStory, expected, YARDSTICKS, PART_NAMES, PART_WORDS, againstHandicap, storyHandicap} from './facts.js?v=ux-r451241r3';
import {HOLES, distanceYards, lieAt} from './map.js?v=ux-r451241r3';
import {roundProgress} from './rounds-book.js?v=ux-r451241r3';
import {roundModeLabel, teeText, handicapText} from './round-card.js?v=ux-r451241r3';
import {compass} from './wind.js?v=ux-r451241r3';
import {shotEvidence, shotFinish, puttStartForDistance} from './round.js?v=ux-r451241r3';
import {holeWord} from './course.js?v=ux-r451241r3';
import {headlineFor, holeOfDay, shareSpecFor, shotLineFor as storyShotLine, roundChecks, firstPuttWords, DROP_MISSING_WORDS, NOT_VALUED_WORDS, PIN_ESTIMATE_WORDS, PIN_ESTIMATE_GLYPH} from './story-facts.js?v=ux-r451241r3';
import {personalMilestones, honoursFor} from './honours.js?v=ux-r451241r3';
import {clubText} from './fix-sheet.js?v=ux-r451241r3';

const PARTS = ['driving', 'approach', 'short', 'putting'];

const kindText = e => (e.source === 'course' ? '' : 'Practice · ') + roundModeLabel(e.state);
const metaLine = (e, hcp = null) => dayText(e.finishedAt || e.startedAt) + ' · ' + teeText(e.state) + ' · ' + kindText(e) + (hcp !== null ? ' · handicap ' + handicapText(hcp) : '');

function holeSgValue(h) {
  if (!h) return null;
  if (h.parts) return PARTS.reduce((t, p) => t + h.parts[p], 0);
  return h.sg ?? null;
}

function rankText(value, list) {
  if (!list.length) return null;
  const better = list.filter(v => v > value + 0.01).length;
  const rank = better + 1;
  const total = list.length + 1;
  // a record names its scope (release 3, plan rule 1.4): the rounds kept on this phone
  if (rank === 1) return 'Best of ' + total + ' rounds on this phone';
  if (rank <= Math.ceil(total * 0.4)) return ordinal(rank) + ' best of ' + total + ' on this phone';
  return null;
}

// Compute the three stand-out moments by rule:
// 1. Best shot (highest positive SG)
// 2. Costliest shot (lowest negative SG)
// 3. Turning point (best bounce-back after bogey+, or biggest swing / 3-putt)
export function threeMoments(f, unit = 'yd') {
  const u = unit === 'm' ? 'm' : 'yd';
  const allShots = Object.values(f.holes).flatMap(h =>
    h.shots.filter(s => s.sg !== null).map(s => ({...s, hole: h.number, holeFact: h}))
  );
  const bestShot = allShots.length ? allShots.reduce((m, s) => s.sg > m.sg ? s : m) : null;
  const worstShot = allShots.length ? allShots.reduce((m, s) => s.sg < m.sg ? s : m) : null;

  const describeShot = (s, includeMiss = false) => {
    const club = s.club || 'Shot ' + (s.index + 1);
    const dist = s.yards != null ? yardsIn(s.yards, u) + ' ' + u : null;
    const fromDist = Number.isFinite(s.from) ? yardsIn(s.from, u) + ' ' + u : null;
    const lieTxt = s.lie === 'rough' ? 'from the rough' : s.lie === 'sand' ? 'from sand' : s.lie === 'recovery' ? 'from trouble' : '';
    if (s.endLie === 'green' || s.endLie === 'hole') {
      return club + (lieTxt ? ' ' + lieTxt : '') + ' onto the green' + (dist ? ', ' + dist : '');
    }
    if (includeMiss && s.short && s.yards != null && Number.isFinite(s.from)) {
      const rem = Math.max(1, yardsIn(s.from - s.yards, u));
      return club + (fromDist ? ' from ' + fromDist : '') + ', finished ' + rem + ' ' + u + ' short';
    }
    if (s.index === 0) return club + ' off the ' + ordinal(s.hole) + ' tee' + (dist ? ', ' + dist : '');
    return club + (fromDist ? ' from ' + fromDist : '') + (s.penalty ? ', with a penalty' : dist ? ', ' + dist : '');
  };

  // Turning point: best bounce-back (dropped shot followed immediately by birdie or better)
  let bounce = null;
  const order = f.order || [];
  for (let i = 1; i < order.length; i++) {
    const prev = f.holes[order[i - 1]], curr = f.holes[order[i]];
    if (prev?.gross == null || curr?.gross == null) continue;
    const prevOver = prev.gross - prev.par, currOver = curr.gross - curr.par;
    if (prevOver >= 1 && currOver <= -1) {
      const swing = prevOver - currOver;
      if (!bounce || swing > bounce.swing) {
        bounce = {
          kind: 'turning',
          label: 'Turning point · holes ' + prev.number + ' and ' + curr.number,
          hole: curr.number,
          text: scoreName(prev.gross, prev.par) + ' on the ' + ordinal(prev.number) + ', then ' + scoreName(curr.gross, curr.par).toLowerCase() + ' straight after',
          chip: prev.gross + ' then ' + curr.gross,
          chipTone: 'pos',
          swing
        };
      }
    }
  }
  if (!bounce) {
    const scored = Object.values(f.holes).filter(h => h.gross != null);
    const threePutt = scored.filter(h => h.putts >= 3).sort((a, b) => b.putts - a.putts)[0];
    if (threePutt) {
      bounce = {
        kind: 'turning',
        label: 'Turning point · hole ' + threePutt.number,
        hole: threePutt.number,
        text: threePutt.putts + ' putts on the ' + ordinal(threePutt.number) + ' for a ' + threePutt.gross,
        chip: threePutt.putts + ' putts',
        chipTone: 'neg'
      };
    } else if (scored.length) {
      const topBirdie = scored.filter(h => h.gross < h.par).sort((a, b) => (a.gross - a.par) - (b.gross - b.par))[0];
      if (topBirdie) {
        bounce = {
          kind: 'turning',
          label: 'Highlight · hole ' + topBirdie.number,
          hole: topBirdie.number,
          text: scoreName(topBirdie.gross, topBirdie.par) + ' on the ' + ordinal(topBirdie.number),
          chip: String(topBirdie.gross),
          chipTone: 'pos'
        };
      }
    }
  }

  const out = [];
  if (bestShot && bestShot.sg > 0.05) {
    out.push({
      kind: 'best',
      label: 'Best shot · hole ' + bestShot.hole,
      hole: bestShot.hole,
      shotIndex: bestShot.index,
      text: describeShot(bestShot, false),
      chip: signed(bestShot.sg),
      chipTone: 'pos'
    });
  }
  if (worstShot && worstShot.sg < -0.05) {
    out.push({
      kind: 'costliest',
      label: 'Costliest shot · hole ' + worstShot.hole,
      hole: worstShot.hole,
      shotIndex: worstShot.index,
      text: describeShot(worstShot, true),
      chip: signed(worstShot.sg),
      chipTone: 'neg'
    });
  }
  if (bounce) out.push(bounce);
  return out;
}

// The plan map's Daylight and Night colours (keep in step with map-palette.js) and the kit's marks.
const MAP = {rough:'#dfe6cd', trees:'#b4c69d', fair:'#a5cd7f', tee:'#8dbb68', green:'#62a552', sand:'#f2dba8', water:'#7fb9de', stroke:'#0f2d2340',
  ink:'#0f2d23', plate:'#fffdf6', blue:'#0f3d82', blueInk:'#ffffff', rust:'#943509', flag:'#a80f3a'};
const MAP_NIGHT = {rough:'#13241e', trees:'#0c1a15', fair:'#2f5b3a', tee:'#3e6d47', green:'#5c9a57', sand:'#bda879', water:'#2b5f80', stroke:'#00000055',
  ink:'#f3f0e6', plate:'#111a17', blue:'#a9c8ff', blueInk:'#0a1f44', rust:'#ffb38a', flag:'#e05263'};
const mapNow = () => {
  const look = globalThis.document?.documentElement?.dataset?.look;
  return (look === 'daylight' || look === 'sun') ? MAP : MAP_NIGHT;
};
const FONT = 'Hanken Grotesk, system-ui, sans-serif';
// A numbered plate on the map: 14-unit bold number, so 14 px or more on screen. A dashed edge marks a penalty or a drop.
function badge(x, y, text, fill, stroke, ink, dashed = false) {
  const wide = String(text).length > 1;
  return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (wide ? 12 : 11) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2"' + (dashed ? ' stroke-dasharray="3 2.5"' : '') + '/>' +
    '<text x="' + x.toFixed(1) + '" y="' + (y + 5).toFixed(1) + '" text-anchor="middle" font-family="' + FONT + '" font-size="14" font-weight="700" fill="' + ink + '">' + text + '</text>';
}
// Scorecard marks, as on the card: one ring birdie, two rings eagle or better, one box bogey, two boxes double or worse.
function mark(gross, par) {
  if (!Number.isInteger(gross)) return '<i class="gm gm-par">–</i>';
  const d = Number.isInteger(par) && par > 0 ? gross - par : 0;
  const kind = d <= -2 ? 'eagle' : d === -1 ? 'birdie' : d === 0 ? 'par' : d === 1 ? 'bogey' : 'double';
  return '<i class="gm gm-' + kind + '">' + gross + '</i>';
}
// Crisp illustrated mini hole SVG drawn directly from HOLES[holeNum] geometry.
// pinState (42.0.8, item 4): 'recorded' or 'estimate' for a hole of a saved round; the flag carries it as data-pin. An estimate
// (no pin recorded, so the flag stands at the middle of the green) is drawn hollow with a dashed pole and an open cup; the page
// labels it in words (PIN_ESTIMATE_WORDS, pinNoteHtml). Left out (course plans, the Gain zone), the flag is drawn as before.
export function holeMiniSvg(holeNum, {shots = [], puttStart = null, pin = null, pinState = null, extraOverlay = '', width = 150, height = 284, label = ''} = {}) {
  const h = HOLES[holeNum];
  if (!h) return '';
  const M = mapNow();
  const allPts = [];
  const pushRing = ring => { if (Array.isArray(ring)) for (const [x, y] of ring) allPts.push({x, y}); };
  for (const k of ['fairway', 'green', 'sand', 'water', 'tee']) {
    for (const ring of h.rings?.[k] || []) pushRing(ring);
  }
  if (h.tee) allPts.push(h.tee);
  if (h.green) allPts.push(h.green);
  for (const s of shots) { if (s.pos) allPts.push(s.pos); if (s.end) allPts.push(s.end); }
  if (puttStart) allPts.push(puttStart);

  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  for (const p of allPts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const padX = Math.max(0.06, (maxX - minX) * 0.22);
  const padY = Math.max(0.05, (maxY - minY) * 0.12);
  minX = Math.max(0, minX - padX); maxX = Math.min(1, maxX + padX);
  minY = Math.max(0, minY - padY); maxY = Math.min(1, maxY + padY);

  // drawn at this width or wider (glance-pages.css), so a 14-unit number is 14 px or more on screen. Release 3: the replay
  // and the story draw it wider (width/height), never narrower than they are shown.
  const W = width, H = height;
  const spanM_X = Math.max(1, (maxX - minX) * h.widthM);
  const spanM_Y = Math.max(1, (maxY - minY) * h.heightM);
  const scale = Math.min((W - 16) / spanM_X, (H - 20) / spanM_Y);
  const cxM = ((minX + maxX) / 2) * h.widthM;
  const cyM = ((minY + maxY) / 2) * h.heightM;
  const px = p => W / 2 + (p.x * h.widthM - cxM) * scale;
  const py = p => H / 2 + (p.y * h.heightM - cyM) * scale;

  const polyPath = ring => 'M ' + ring.map(([x, y]) => px({x, y}).toFixed(1) + ' ' + py({x, y}).toFixed(1)).join(' L ') + ' Z';
  const ringsSvg = (list, fill, stroke = 'none', sw = 0) =>
    (list || []).map(r => '<path d="' + polyPath(r) + '" fill="' + fill + '"' + (stroke !== 'none' ? ' stroke="' + stroke + '" stroke-width="' + sw + '"' : '') + '/>').join('');

  const treesSvg = (h.trees || []).map(t => {
    const tx = px(t), ty = py(t);
    if (tx < -12 || tx > W + 12 || ty < -12 || ty > H + 12) return '';
    const rr = Math.max(2.6, Math.min(11, (t.r || 6) * scale * 0.72));
    return '<circle cx="' + tx.toFixed(1) + '" cy="' + ty.toFixed(1) + '" r="' + rr.toFixed(1) + '" fill="' + M.trees + '"/>';
  }).join('');

  const flagPt = pin || h.green;
  const fx = flagPt ? px(flagPt) : null, fy = flagPt ? py(flagPt) : null;
  const estimate = pinState === 'estimate';
  const flagSvg = fx != null
    ? (pinState === 'estimate' || pinState === 'recorded' ? '<g class="rs-flag" data-pin="' + pinState + '">' : '') +
      '<line x1="' + fx.toFixed(1) + '" y1="' + fy.toFixed(1) + '" x2="' + fx.toFixed(1) + '" y2="' + (fy - 14).toFixed(1) + '" stroke="' + M.ink + '" stroke-width="1.8" stroke-linecap="' + (estimate ? 'butt" stroke-dasharray="2.5 2' : 'round') + '"/>' +
      '<path d="M ' + fx.toFixed(1) + ' ' + (fy - 14).toFixed(1) + ' L ' + (fx + 9).toFixed(1) + ' ' + (fy - 10.5).toFixed(1) + ' L ' + fx.toFixed(1) + ' ' + (fy - 7).toFixed(1) + ' Z" fill="' + (estimate ? M.plate : M.flag) + '" stroke="' + (estimate ? M.flag : M.ink) + '" stroke-width="' + (estimate ? '1.4" stroke-linejoin="round' : '0.8') + '"/>' +
      (estimate ? '<circle cx="' + fx.toFixed(1) + '" cy="' + fy.toFixed(1) + '" r="2.6" fill="' + M.plate + '" stroke="' + M.ink + '" stroke-width="1.2"/>'
        : '<circle cx="' + fx.toFixed(1) + '" cy="' + fy.toFixed(1) + '" r="2.2" fill="' + M.ink + '"/>') +
      (pinState === 'estimate' || pinState === 'recorded' ? '</g>' : '')
    : '';

  // Shot flight lines, penalty drop connectors & true stroke-numbered badges
  const pathParts = [];
  const dotsParts = [];
  let strokeCounter = 1;
  const strokeNums = shots.map(s => { const no = strokeCounter; strokeCounter += 1 + (Number(s.penalty) || 0); return no; });
  shots.forEach((s, i) => {
    const start = s.pos;
    const next = shots[i + 1];
    const end = s.end || (next && !next.drop ? next.pos : null) || (!next ? (puttStart || (s.endLie === 'green' || s.endLie === 'hole' ? flagPt : null)) : null);
    const hasPen = (Number(s.penalty) || 0) > 0;
    if (start && end) {
      pathParts.push('<line x1="' + px(start).toFixed(1) + '" y1="' + py(start).toFixed(1) +
        '" x2="' + px(end).toFixed(1) + '" y2="' + py(end).toFixed(1) +
        '" stroke="' + (hasPen ? M.rust : M.blue) + '" stroke-width="' + (hasPen ? 2 : 2.6) + '" stroke-linecap="round"' + (hasPen ? ' stroke-dasharray="4 4"' : '') + '/>');
    }
    // Dashed coral drop connector from hazard landing to the drop spot
    if (next?.drop && end && next.pos) {
      pathParts.push('<line x1="' + px(end).toFixed(1) + '" y1="' + py(end).toFixed(1) +
        '" x2="' + px(next.pos).toFixed(1) + '" y2="' + py(next.pos).toFixed(1) +
        '" stroke="' + M.rust + '" stroke-width="2" stroke-dasharray="2 4" stroke-linecap="round"/>');
      // Red landing dot where the penalized shot entered the hazard
      dotsParts.push('<circle cx="' + px(end).toFixed(1) + '" cy="' + py(end).toFixed(1) + '" r="4.5" fill="' + M.plate + '" stroke="' + M.rust + '" stroke-width="2.2"/>');
    }
    if (start) {
      const sx = px(start), sy = py(start);
      const prevSameSpot = i > 0 && s.drop && shots[i - 1]?.pos && distanceYards(holeNum, shots[i - 1].pos, start) <= 5;
      if (s.drop) {
        const badgeChar = s.lie === 'tee' || prevSameSpot ? 'R' : 'D';
        const offsetX = prevSameSpot ? 12 : 0;
        dotsParts.push(badge(sx + offsetX, sy, badgeChar, M.plate, M.rust, M.rust, true));
      } else {
        const nextSameSpot = next?.drop && next.pos && distanceYards(holeNum, start, next.pos) <= 5;
        const offsetX = nextSameSpot ? -12 : 0;
        dotsParts.push(hasPen ? badge(sx + offsetX, sy, strokeNums[i], M.plate, M.rust, M.rust, true) : badge(sx + offsetX, sy, strokeNums[i], M.blue, M.plate, M.blueInk));
      }
    }
  });
  if (puttStart) {
    const bx = px(puttStart), by = py(puttStart);
    dotsParts.push(badge(bx, by, strokeCounter, M.ink, M.plate, M.plate));
  }

  return '<svg class="rs-hole-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(label || 'Hole ' + holeNum + ' map') + '">' +
    '<rect width="' + W + '" height="' + H + '" rx="14" fill="' + M.rough + '"/>' +
    ringsSvg(h.rings?.gorse, M.trees) +
    ringsSvg(h.rings?.fairway, M.fair, M.stroke, 1) +
    ringsSvg(h.rings?.tee, M.tee, M.stroke, 1) +
    ringsSvg(h.rings?.water, M.water, '#2c6c94', 1) +
    ringsSvg(h.rings?.sand, M.sand, '#8a6a2a', 1) +
    ringsSvg(h.rings?.green, M.green, M.ink, 1.2) +
    treesSvg +
    (extraOverlay ? (typeof extraOverlay === 'function' ? extraOverlay({px, py, W, H, scale, h}) : extraOverlay) : '') +
    pathParts.join('') + flagSvg + dotsParts.join('') +
    '</svg>';
}

// One thing to practise from today's round (J6-4). The buckets and the way one is chosen are unchanged from 41.0.0;
// release 3 only changes the words (no "SG"), names the holes it came from and adds one fixed drill per bucket.
// Returns {id, title, text, holes: [{hole, fact}], drill, note} or null.
const DRILLS = {
  putting: 'Ten putts from ten paces, aiming to finish inside a putter length.',
  wedges: 'Ten balls with one wedge at one flag: count how many finish on the green, and how many long or short.',
  pitch: 'Ten pitches to one flag from three different distances: count how many finish within ten paces.',
  mid: 'Ten balls with one mid iron at one target: count how many reach it and how many finish short.',
  long: 'Ten long shots at a target as wide as a green: count how many would have stayed safe.',
  short: 'Ten chips from around a practice green: count how many finish inside a putter length.',
  tee: 'Ten drives at a gap as wide as a fairway: count how many would have stayed in play.'
};
const PART_DRILL = {driving: 'tee', approach: 'mid', short: 'short', putting: 'putting'};
const listHoles = holes => holes.length === 1 ? 'the ' + ordinal(holes[0]) : 'the ' + holes.slice(0, -1).map(ordinal).join(', ') + ' and ' + ordinal(holes.at(-1));
function onePracticeItem(f, unit = 'yd', against = 'an 18 handicap') {
  const u = unit === 'm' ? 'm' : 'yd';
  const buckets = [
    {id: 'wedges', title: 'Full wedges from ' + yardsIn(105, u) + ' to ' + yardsIn(135, u) + ' ' + u,
      match: s => s.cat === 'approach' && Number.isFinite(s.from) && s.from >= 100 && s.from <= 135},
    // 42.0.8 (item 2): an approach now starts more than 30 yd from the green's EDGE, so it can be inside 50 yd of the middle;
    // 'pitch' takes every approach inside 100 yd (identical on 42.0.7's categories, where an approach was always beyond 50 yd).
    {id: 'pitch', title: 'Wedges inside ' + yardsIn(100, u) + ' ' + u,
      match: s => s.cat === 'approach' && Number.isFinite(s.from) && s.from < 100},
    {id: 'mid', title: 'Mid irons from ' + yardsIn(135, u) + ' to ' + yardsIn(165, u) + ' ' + u,
      match: s => s.cat === 'approach' && Number.isFinite(s.from) && s.from > 135 && s.from <= 165},
    {id: 'long', title: 'Long approaches over ' + yardsIn(165, u) + ' ' + u,
      match: s => s.cat === 'approach' && Number.isFinite(s.from) && s.from > 165},
    {id: 'short', title: 'Around the green',
      match: s => s.cat === 'short'},
    {id: 'tee', title: 'Tee shots on par 4s and par 5s',
      match: s => s.cat === 'driving'}
  ];

  const allShots = Object.values(f.holes).flatMap(h => h.shots.filter(s => s.sg !== null).map(s => ({...s, hole: h.number})));
  let worstBucket = null;
  for (const b of buckets) {
    const list = allShots.filter(b.match);
    if (list.length < 2) continue;
    const losing = list.filter(s => s.sg < -0.05);
    const sum = list.reduce((t, s) => t + s.sg, 0);
    const lossSum = losing.reduce((t, s) => t + s.sg, 0);
    const score = sum < -0.15 ? sum : (losing.length >= 2 && lossSum <= -0.5 ? lossSum : null);
    if (score !== null && (!worstBucket || score < worstBucket.score)) {
      const targetList = sum < -0.15 ? list : losing;
      const holes = [...new Set(targetList.map(s => s.hole))].sort((a, c) => a - c);
      const shortCount = targetList.filter(s => s.short).length;
      worstBucket = {...b, list: targetList, sum: score, score, holes, shortCount};
    }
  }
  const shots = n => n === 1 ? 'a shot' : one(n) + ' shots';
  const putSg = f.sg ? f.sg.putting : null;
  if (putSg !== null && putSg < -0.5 && (!worstBucket || putSg < worstBucket.sum)) {
    const threePutts = Object.values(f.holes).filter(h => h.putts >= 3).map(h => h.number);
    return {
      id: 'putting', title: 'Putting from a distance',
      text: 'Your putts gave back ' + shots(Math.abs(putSg)) + ' today against ' + against +
        (threePutts.length ? ', with ' + (threePutts.length === 1 ? 'three putts on ' : 'three putts or more on ') + listHoles(threePutts) : '') + '.',
      holes: threePutts.slice(0, 4).map(n => ({hole: n, fact: plural(f.holes[n].putts, 'putt')})),
      drill: DRILLS.putting, note: unit === 'm' ? 'A putter length is about 90 cm.' : 'A putter length is about 3 feet.'
    };
  }
  if (worstBucket) {
    const pattern = worstBucket.shortCount >= Math.ceil(worstBucket.list.length * 0.5)
      ? ' ' + worstBucket.shortCount + ' of the ' + worstBucket.list.length + ' finished short of the green.'
      : '';
    const byHole = new Map();
    for (const s of worstBucket.list) if (!byHole.has(s.hole)) byHole.set(s.hole, s);
    return {
      id: worstBucket.id, title: worstBucket.title,
      text: 'These shots gave back ' + shots(Math.abs(worstBucket.sum)) + ' today against ' + against + ', on ' + listHoles(worstBucket.holes) + '.' + pattern,
      holes: [...byHole.values()].slice(0, 4).map(s => ({hole: s.hole, fact: s.club ? clubText(s.club) : 'Shot ' + (s.index + 1)})),
      drill: DRILLS[worstBucket.id], note: ''
    };
  }
  if (f.sg) {
    const worstPart = PARTS.reduce((m, p) => f.sg[p] < f.sg[m] ? p : m, PARTS[0]);
    const v = f.sg[worstPart];
    return {
      id: 'steady', title: PART_WORDS[worstPart],
      text: 'No big leak today. ' + PART_WORDS[worstPart] + (v < -0.05 ? ' gave back the most, ' + shots(Math.abs(v)) + ' against ' + against + '.' : ' was the quietest part of a steady round.'),
      holes: [], drill: DRILLS[PART_DRILL[worstPart]], note: ''
    };
  }
  return null;
}

// Weather-adjusted score estimate when the round has recorded wind/temp
function weatherScoreEstimate(entry, f) {
  // A single final forecast cannot stand in for a changing round.
  if (entry?.state?.weatherHistory?.length) return null;
  const w = entry?.state?.wind;
  if (!f.complete || !Number.isFinite(f.total) || !w || (!Number.isFinite(w.mph) && !Number.isFinite(w.tempC))) return null;
  const mph = Number.isFinite(w.mph) ? w.mph : 0;
  const tempC = Number.isFinite(w.tempC) ? w.tempC : 16;
  // Wind penalty ~0.18 shots per mph above 6 mph; cold air below 16C ~0.10 shots per degree
  const windPenalty = mph > 6 ? (mph - 6) * 0.18 : 0;
  const coldPenalty = tempC < 16 ? (16 - tempC) * 0.10 : 0;
  const delta = Math.round(windPenalty + coldPenalty);
  if (delta < 1) return null;
  const kmh = Math.round(mph * 1.60934);
  const dir = Number.isFinite(w.deg) ? ' from the ' + compass(w.deg) : '';
  return {
    adjusted: f.total - delta,
    delta,
    desc: (mph > 0 ? kmh + ' km/h (' + mph + ' mph)' + dir : 'Calm') +
      (Number.isFinite(w.tempC) ? ' at ' + Math.round(w.tempC) + ' °C' : '')
  };
}

// ---- Release 3 helpers ----
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const holeTitle = n => 'The ' + cap(holeWord(n));
// Icons the shared set does not have (stroke drawings in the same 24 grid as ui.js icon()).
const MORE_ICONS = {
  share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5.5a2.5 2.5 0 0 0 3 4M16 6h2.5a2.5 2.5 0 0 1-3 4M12 13v3M9 20h6l-1-4h-4z"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="0.8"/>',
  book: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10"/>',
  // filled triangles: better (up), worse (down), and the axis ends
  up: '<path d="M12 5 20.5 18.5h-17z" fill="currentColor" stroke="none"/>',
  down: '<path d="M12 19 3.5 5.5h17z" fill="currentColor" stroke="none"/>',
  west: '<path d="M5 12 18.5 3.5v17z" fill="currentColor" stroke="none"/>',
  east: '<path d="M19 12 5.5 20.5v-17z" fill="currentColor" stroke="none"/>'
};
const xicon = name => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (MORE_ICONS[name] || '') + '</svg>';
const unitWord = unit => unit === 'm' ? 'm' : 'yd';
// "▲ 1.4 better" / "▼ 0.3 worse" / "Level": the arrow is a drawing, the word says it (never colour alone).
function deltaHtml(v, {better = 'better', worse = 'worse'} = {}) {
  if (!Number.isFinite(v) || Math.abs(v) < 0.05) return '<span class="sty-delta is-level">Level</span>';
  return v > 0 ? '<span class="sty-delta is-gain">' + xicon('up') + one(v) + ' ' + better + '</span>'
    : '<span class="sty-delta is-loss">' + xicon('down') + one(Math.abs(v)) + ' ' + worse + '</span>';
}
const deltaWords = (v, better = 'better', worse = 'worse') => !Number.isFinite(v) || Math.abs(v) < 0.05 ? 'level' : one(Math.abs(v)) + ' ' + (v > 0 ? better : worse);
// A golfer's handicap for the story (D8): the round's playing handicap through storyHandicap() (over 18 or none is 18).
// The page offers 18, Me and Scratch; "Me" only when the round has a handicap of 18 or less.
const sampleBadge = ctx => ctx.sample ? '<span class="chip chip-blue">Sample round · Read-only</span>' : '';
const REF_STATE = new Map();   // round id -> 'me' | 'h18' | 'scratch' (view only, never stored)
function storyRefs(rf) {
  const me = Number.isInteger(rf.hcp) && rf.hcp <= 18 ? storyHandicap(rf.hcp) : null;
  const list = [{key: 'h18', hcp: 18, label: '18', words: 'an 18 handicap'}];
  if (me !== null && me !== 18 && me !== 0) list.push({key: 'me', hcp: me, label: me + (rf.sample ? ' · Sample' : ' · Me'), words: anWord(me) + ' handicap'});
  else if (me === 18) list[0] = {key: 'me', hcp: 18, label: '18 · Me', words: 'an 18 handicap'};
  list.push(me === 0 ? {key: 'me', hcp: 0, label: 'Scratch · Me', words: 'a scratch golfer'} : {key: 'scratch', hcp: 0, label: 'Scratch', words: 'a scratch golfer'});
  return list;
}
function chosenRef(rf, id) {
  const refs = storyRefs(rf), want = REF_STATE.get(id) || 'me';
  return refs.find(r => r.key === want) || refs.find(r => r.key === 'me') || refs[0];
}
const anWord = n => (n === 8 || n === 11 || n === 18 ? 'an ' : 'a ') + n;
const refSeg = (rf, id, label = 'Compare with') => {
  const refs = storyRefs(rf), cur = chosenRef(rf, id);
  return '<div class="seg sty-ref" role="group" aria-label="' + esc(label) + '">' + refs.map(r => '<button type="button" data-story-ref="' + r.key + '" aria-pressed="' + (r.key === cur.key) + '">' + esc(r.label) + '</button>').join('') + '</div>';
};
// Scratch and 18-handicap facts of one round, for againstHandicap(). Cached per round and revision: 42.0.7 (item 13) keys the
// cache on the whole stored round, so every save or Undo is worked out again, also one that leaves the record the same
// length (2 putts -> 3 putts). 42.0.6 keyed it on the record's length, so the story and the replay kept the old numbers
// until a reload while the card already showed the new score.
const pairCache = new Map();
const revisionOf = entry => entry.id + '|' + (entry.finishedAt || '') + '|' + JSON.stringify(entry.state);
function factsPair(entry, clubTotal) {
  const key = revisionOf(entry);
  const hit = pairCache.get(entry.id);
  if (hit && hit.key === key && hit.clubTotal === clubTotal) return hit;
  const v = {key, clubTotal, scratch: roundFacts(entry, 'scratch', clubTotal), h18: roundFacts(entry, 'h18', clubTotal)};
  pairCache.set(entry.id, v);
  return v;
}
const holeSum = h => h?.parts ? PARTS.reduce((t, p) => t + h.parts[p], 0) : null;
// The value of one hole (or one shot) against a handicap: play-like's formula through facts.js, on the engine's own outputs.
const onHole = (pair, n, hcp) => { const a = holeSum(pair.scratch.holes[n]), b = holeSum(pair.h18.holes[n]); return a === null || b === null ? null : againstHandicap(a, b, hcp); };
const onShot = (pair, n, i, hcp) => { const a = pair.scratch.holes[n]?.shots[i]?.sg, b = pair.h18.holes[n]?.shots[i]?.sg; return a == null || b == null ? null : againstHandicap(a, b, hcp); };
const onPutts = (pair, n, hcp) => { const a = pair.scratch.holes[n]?.parts, b = pair.h18.holes[n]?.parts; return !a || !b ? null : againstHandicap(a.putting, b.putting, hcp); };
// 42.0.7 (item 16): the round's facts against the benchmark the golfer chose (18 · Me · Scratch), shot by shot and part by
// part, through the same againstHandicap() as the shots card, Hole by hole and the replay, so the practice card says and uses
// the same comparison. f: the 18-handicap facts (returned as they are for 18). Only the strokes gained change; the score,
// points and handicap are never touched.
function factsAgainst(f, pair, hcp) {
  if (!pair || !Number.isFinite(hcp) || hcp === 18) return f;
  const holes = {};
  for (const [n, h] of Object.entries(f.holes)) {
    const a = pair.scratch.holes[n], b = pair.h18.holes[n];
    holes[n] = {...h, shots: h.shots.map((x, i) => ({...x, sg: x.sg == null ? null : onShot(pair, n, i, hcp)})),
      parts: h.parts && a?.parts && b?.parts ? Object.fromEntries(PARTS.map(p => [p, againstHandicap(a.parts[p], b.parts[p], hcp)])) : h.parts};
  }
  const r = againstHandicap(pair.scratch, pair.h18, hcp);
  return {...f, holes, sg: f.sg && r ? {...f.sg, ...r.parts, total: r.total} : f.sg};
}

// Scorecard marks for the story: strokes as on the card; a points round shows points in the same shapes
// (J13-5: a ring for 3 points, two rings for 4 or more, plain 2, a box for 1, two boxes for none, a dashed box "PU").
function pointsMark(points, pickedUp) {
  if (pickedUp) return '<i class="gm gm-pu">PU</i>';
  if (!Number.isInteger(points)) return '<i class="gm gm-par">–</i>';
  const kind = points >= 4 ? 'eagle' : points === 3 ? 'birdie' : points === 2 ? 'par' : points === 1 ? 'bogey' : 'double';
  return '<i class="gm gm-' + kind + '">' + points + '</i>';
}
const STROKE_KEY = [['eagle', 'Eagle or better'], ['birdie', 'Birdie'], ['bogey', 'Bogey'], ['double', 'Double or worse']];
const POINT_KEY = [['eagle', '4 points or more'], ['birdie', '3 points'], ['bogey', '1 point'], ['double', 'No points'], ['pu', 'Picked up']];
function marksKey(kinds, points) {
  const list = (points ? POINT_KEY : STROKE_KEY).filter(([k]) => kinds.has(k));
  if (!list.length) return '';
  return '<p class="sty-key">' + list.map(([k, label]) => '<span><i class="gm gm-key gm-' + k + '" aria-hidden="true"></i>' + label + '</span>').join('') +
    (points && kinds.has('par') ? '<span class="sty-key-plain">Plain: 2 points</span>' : '') + '</p>';
}
const kindOfStrokes = (g, par) => { const d = g - par; return d <= -2 ? 'eagle' : d === -1 ? 'birdie' : d === 0 ? 'par' : d === 1 ? 'bogey' : 'double'; };
const kindOfPoints = (p, pu) => pu ? 'pu' : p >= 4 ? 'eagle' : p === 3 ? 'birdie' : p === 2 ? 'par' : p === 1 ? 'bogey' : 'double';
// A points round reads in points (as story-facts.js decides): a competition, or a card with a pick-up or a gap.
const readsInPoints = rf => rf.points !== null && (rf.state?.mode === 'distances' || !rf.complete);

// The rounds kept on this phone, finished, for records and honours (story-facts.js and honours.js apply their own rules).
const phoneRounds = book => book.entries().filter(e => e.finishedAt);
function beforeRound(all, entry) {
  const at = entry.finishedAt ? new Date(entry.finishedAt).getTime() : Infinity;
  return all.filter(e => e.id !== entry.id && new Date(e.finishedAt).getTime() < at);
}
// What the story needs, worked out once per draw.
function storyFacts(ctx, entry, f) {
  const {clubTotal, unit = 'yd'} = ctx;
  const all = phoneRounds(ctx.book);
  const earlier = beforeRound(all, entry);
  const u = unitWord(unit);
  let headline = null, hod = null;
  try { headline = headlineFor(f, earlier, {clubTotal}); } catch { headline = null; }
  try { hod = holeOfDay(f, earlier, {clubTotal, unit: u}); } catch { hod = null; }
  if (!headline || !headline.title) {
    const st = readsInPoints(f) ? pointsStory(f) : story(f);
    headline = {title: st?.sentence || 'No scores on this round yet.', sub: '', qualifier: '', rule: 5};
  }
  const pairAll = f.tracking ? factsPair(entry, clubTotal) : null, pair = pairAll && f.sg && f.sg.holes >= 9 ? pairAll : null;
  // 42.0.7 (item 16): the practice card compares with the benchmark chosen on the shots card (42.0.6: always 18).
  const ref = chosenRef(f, entry.id);
  const practice = f.tracking ? onePracticeItem(factsAgainst(f, pairAll, ref.hcp), unit, ref.words) : null;
  // One hole needs one recap. Keep the map, score, putts and share action together.
  if (hod && f.scored === 1 && !f.pickedUp)
    return {all, earlier, headline, hod, pair, practice, ref, cards:['hole', 'share']};
  const cards = ['headline'];
  if (f.tracking && pair) cards.push('shots');
  if (hod) cards.push('hole');
  if (f.tracking && practice) cards.push('practise');
  cards.push('share');
  return {all, earlier, headline, hod, pair, practice, ref, cards};
}

function renderSubBar(backPath, backLabel, title, rightHtml = '') {
  return '<div class="sub-bar"><button type="button" class="back dark" data-go="' + esc(backPath) + '" aria-label="Back to ' + esc(backLabel) + '">' +
    icon('left') + esc(backLabel) + '</button><b>' + esc(title) + '</b>' + rightHtml + '</div>';
}

function bindCommonClicks(root, ctx, id, extra = null) {
  root.onclick = e => {
    const b = e.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (extra && extra(b) === true) return;
    if (b.dataset.go) ctx.go(b.dataset.go, b.hasAttribute('data-replace') ? {replace: true} : undefined);
    else if (b.dataset.ref) ctx.setPref?.('ref', b.dataset.ref);
    else if (b.hasAttribute('data-round-backup')) ctx.onBackup?.();
    else if (b.hasAttribute('data-round-delete')) ctx.onDelete?.(id);
    else if (b.hasAttribute('data-review-hole')) ctx.onReviewHole?.(Number(b.dataset.reviewHole));
    else if (b.hasAttribute('data-edit')) ctx.onEdit?.(id);
    else if (b.hasAttribute('data-hcp')) ctx.onHandicap?.(id);
    else if (b.hasAttribute('data-fullcard')) ctx.onFullCard?.(id, b);
    else if (b.hasAttribute('data-readback')) ctx.onReadBack?.(id, b);
    else if (b.dataset.replayHole) ctx.go('round/' + id + '/replay/' + b.dataset.replayHole + (ctx.fromSummary?'/saved':''));
  };
}

// Where the story was opened from, so Close and Done go back there (view only).
const STORY_FROM = new Map();

// ---- Screen 1: Round complete (J6-1, D12) ----
// Just saved: "Saved on this phone", the score, three counts, one hole to check, the story and Done; no delete.
// Opened from Rounds: the same, with Edit in the bar and Full card, Backup and Delete under one quiet "More".
function checkWords(c, unit) {
  const h = 'The ' + ordinal(c.hole) + ': ';
  if (c.kind === 'mismatch') return {text: h + 'the card says ' + c.gross + ', the shots and putts add to ' + c.tracked + '.', sub: 'Your ' + c.gross + ' is saved either way.'};
  if (c.kind === 'stretch' && Number.isFinite(c.yards)) return {text: h + clubText(c.club || 'Shot') + ' reads ' + yardsIn(c.yards, unit) + ' ' + unitWord(unit) + '.', sub: 'Longer than that club goes. Check where it finished.'};
  if (c.kind === 'noscore') return {text: h + (c.text === 'Hole skipped · no score' ? 'no score.' : 'play recorded, no score.'), sub: 'Add the score when you can.'};
  if (c.kind === 'noputts') return {text: h + 'we have ' + plural(c.shots, 'shot') + ' and no putts.', sub: 'Your ' + c.gross + ' is saved either way.'};
  return {text: h + (c.text || ''), sub: ''};
}
// 42.0.7 (item 15): the holes to check come from story-facts.js roundChecks(), the one list the card, the review sheet and
// the app's Fix route also read (42.0.6 added "no putts" here only, so its Fix led back to this page). Blank clubs are not
// a check: they wait on the quiet "Add your clubs" card below.
function clublessShots(entry) {
  if (!entry?.finishedAt || entry.source !== 'course' || entry.state?.tracking === false) return 0;
  let n = 0;
  for (const h of Object.values(entry.state.holes || {})) for (const s of h?.shots || []) if (!s.club) n++;
  return n;
}
// Recognise only the scores on this card, in playing order. A blank, a pick-up
// or a score other than par ends a run, including at a shotgun start.
function savedAchievement(f) {
  let run = 0, longest = 0, birdies = 0;
  for (const n of f.order) {
    const h = f.holes[n];
    const scored = h && !h.pickedUp && Number.isInteger(h.gross) && Number.isInteger(h.par);
    run = scored && h.gross === h.par ? run + 1 : 0;
    longest = Math.max(longest, run);
    if (scored && h.gross > 1 && h.gross === h.par - 1) birdies++;
  }
  const text = birdies > 1 ? birdies + ' birdies in ' + f.scored + ' scored holes'
    : longest >= 3 ? longest + ' pars in a row' : '';
  return text ? '<p class="sty-saved-achievement">' + xicon('trophy') + esc(text) + '</p>' : '';
}

// Describe the recorded finish, never an estimated putt length or a guessed club.
// A response to an earlier score must be on the very next hole in play order.
function savedMoment(f, pick, unit) {
  const h = f.holes[pick.hole], raw = f.state.holes[pick.hole];
  const previous = f.holes[f.order[f.order.indexOf(pick.hole) - 1]];
  const last = h.shots.at(-1);
  const tracked = f.tracking && !h.mismatch && !h.stretch && !!last;
  const reliable = tracked && !last.dropped && !last.approx && !last.reviewDistance &&
    !last.dropMissing && last.penalty === 0;
  const reachedGreen = reliable && last.endLie === 'green' && h.putts > 0 && raw.puttStart &&
    Number.isFinite(last.yards) && last.yards > 0;
  const recovery = reachedGreen && pick.toPar <= 0 && (last.lie === 'rough' || last.lie === 'sand');
  const details = ['Par ' + h.par, plural(h.gross, 'stroke')];
  if (Number.isInteger(h.putts)) details.push(plural(h.putts, 'putt'));
  let label = 'On your card';
  if (recovery) {
    label = last.lie === 'rough' ? 'From rough to green' : 'From bunker to green';
    const distance = yardsIn(last.yards, unit);
    if (last.clubSource === 'confirmed' && last.club && distance > 0) {
      details.splice(0, 2, clubText(last.club), distance + ' ' + unit);
    }
  } else if (pick.toPar <= 0 && previous && !previous.pickedUp && !previous.mismatch &&
      Number.isInteger(previous.gross) && Number.isInteger(previous.par) && previous.gross > previous.par) {
    const over = previous.gross - previous.par;
    label = 'After ' + (over <= 3 ? 'a ' + scoreName(previous.gross, previous.par).toLowerCase() : over + ' over par') +
      ' on the ' + ordinal(previous.number);
  } else if (pick.toPar <= 0 && f.scored > 1) {
    label = 'Hole of the day';
  }
  return {label, details, replay:tracked};
}

// Reuse the story's selection, including its points logic and tie-breaks.
function savedHolePreview(ctx, entry, f) {
  if (!entry.finishedAt || !f.scored) return '';
  let pick;
  try {
    pick = holeOfDay(f, beforeRound(phoneRounds(ctx.book), entry), {clubTotal:ctx.clubTotal, unit:unitWord(ctx.unit)});
  } catch { return ''; }
  if (!pick || !Number.isInteger(pick.hole) || pick.hole < 1 || pick.hole > 18) return '';
  const h = f.holes[pick.hole];
  if (h.pickedUp || !Number.isInteger(h.gross) || !Number.isInteger(h.par)) return '';
  const points = pick.kind === 'points' && Number.isInteger(pick.points);
  const result = points ? plural(pick.points, 'point') : pick.name;
  const {label, details, replay} = savedMoment(f, pick, unitWord(ctx.unit));
  return '<section class="sty-saved-hole">' +
    '<img src="covers/hole-' + String(pick.hole).padStart(2, '0') + '.webp" width="82" height="82" alt="">' +
    '<div><span>' + esc(label) + '</span>' +
    '<h2>' + esc(result + ' on the ' + ordinal(pick.hole)) + '</h2>' +
    '<p>' + esc(details.join(' · ')) + '</p></div>' +
    (replay ? '<button type="button" class="sty-highlight-replay" data-go="round/' + esc(entry.id) + '/replay/' + pick.hole + '/saved" aria-label="Replay the ' + ordinal(pick.hole) + '"><span>Replay</span></button>' : '') + '</section>';
}

// Keep the first view short. The golfer can expand the comparison in place.
function milestonePanel(f, comparison) {
  const {count, rows} = comparison;
  const top = rows.find(row => row.status === 'new') ||
    rows.find(row => row.status === 'tied' && row.value > 0);
  const title = !count ? 'Your first full 18 on these tees'
    : !top ? 'How this round compares'
    : (top.status === 'new' ? 'New best' : 'Best matched') + ' · ' +
      (top === rows[0] ? top.value + ' strokes' : top.value + ' ' + (top === rows[1] ? 'bogey-free in a row' : top.label.toLowerCase()));
  const scope = teeText(f.state) + ' · ' + (f.card === 'women' ? 'Women’s' : 'Men’s') + ' card';
  const note = count ? 'Compared with ' + count + ' earlier full ' + (count === 1 ? 'round' : 'rounds') + ' on this phone.'
    : 'This sets your baseline on this phone. Your next full round on these tees and card will be compared here.';
  return '<details class="sty-milestones"><summary>' + esc(title) + '</summary>' +
    '<p>' + esc(scope) + '</p><p>' + esc(note) + '</p>' +
    '<table aria-label="Personal milestones"><thead><tr><th>Measure</th><th>This round</th>' +
    (count ? '<th>Previous best</th>' : '') + '</tr></thead><tbody>' +
    rows.map(row => '<tr><th scope="row">' + row.label + '</th><td>' + row.value +
      (row.status === 'new' ? '<small>New best</small>' : row.status === 'tied' && row.value > 0 ? '<small>Matched</small>' : '') +
      '</td>' + (count ? '<td>' + row.best + '</td>' : '') + '</tr>').join('') + '</tbody></table></details>';
}

function renderRoundComplete(root, ctx, entry, f) {
  const {id, justSaved, unit = 'yd'} = ctx;
  if (justSaved) STORY_FROM.set(id, 'saved'); else if (!STORY_FROM.has(id)) STORY_FROM.set(id, 'round');
  const date = dayText(entry.finishedAt || entry.startedAt);
  const compSaved = !!entry.finishedAt && !ctx.sample && entry.state?.mode === 'distances';
  // A round with a pick-up has no full gross total: it leads with its points when it has them, and its strokes are
  // always said with their scope ("99 strokes on 17 holes"), as the 41.0.0 page did, so old rounds show what they showed.
  const pickUp = f.pickedUp > 0;
  const showGross = f.total != null && (!pickUp || f.points === null);
  const big = showGross ? String(f.total) : f.points !== null ? String(f.points) : '–';
  const bigLabel = showGross ? (f.complete ? '' : 'on ' + plural(f.scored, 'hole')) : f.points !== null ? 'points' : 'no score';
  const line = [
    showGross && !pickUp && f.toPar != null ? (f.toPar === 0 ? 'Level par' : Math.abs(f.toPar) + (f.toPar > 0 ? ' over par' : ' under par')) : null,
    pickUp && !showGross && f.total != null ? plural(f.total, 'stroke') + ' on ' + plural(f.scored, 'hole') : null,
    pickUp ? plural(f.pickedUp, 'pick-up') : !f.complete && f.scored && !showGross ? f.scored + ' of 18 scored' : null,
    showGross && f.points !== null ? plural(f.points, 'point') : null
  ].filter(Boolean).map(esc).join(' · ');
  const tee = f.tee || 'white';
  const kind = kindText(entry);
  const need = entry.finishedAt ? roundChecks(entry, {facts: f}) : [];
  const comparison = !ctx.sample && !need.length && entry.finishedAt
    ? personalMilestones(f, phoneRounds(ctx.book), ctx.clubTotal) : null;
  const achievement = comparison ? milestonePanel(f, comparison)
    : justSaved && entry.finishedAt && !need.length ? savedAchievement(f) : '';
  const splitParts = [];
  if (f.out.scored === 9 && !f.out.pickedUp) splitParts.push('Out ' + f.out.gross);
  if (f.in.scored === 9 && !f.in.pickedUp) splitParts.push('In ' + f.in.gross);
  if (showGross && !pickUp && f.toPar != null) splitParts.push(f.toPar === 0 ? 'Level par' : toPar(f.toPar) + ' to par');
  else if (pickUp) splitParts.push(plural(f.pickedUp, 'pick-up'));
  const compMetaParts = [
    teeText(entry.state),
    f.hcp !== null && f.rated ? 'Playing ' + handicapText(f.hcp) : null,
    'Competition'
  ].filter(Boolean);
  const compScoreTiles = [];
  if (showGross) compScoreTiles.push('<div class="sty-comp-tile is-lead"><small>Gross</small><b>' + esc(String(f.total)) + '</b></div>');
  if (f.rated && f.points !== null) compScoreTiles.push('<div class="sty-comp-tile' + (!showGross ? ' is-lead' : '') + '"><small>Points</small><b>' + esc(String(f.points)) + '</b></div>');
  if (showGross && !pickUp && f.net !== null) compScoreTiles.push('<div class="sty-comp-tile"><small>Net</small><b>' + esc(String(f.net)) + '</b></div>');
  const compHead = '<section class="card sty-done-card sty-comp-head">' +
    '<p class="sty-comp-meta">' + esc(compMetaParts.join(' · ')) + '</p>' +
    '<p class="sty-comp-saved">' + icon('check') + (justSaved ? 'Round saved' : 'Saved · ' + esc(date)) + '</p>' +
    (compScoreTiles.length
      ? '<div class="sty-comp-scores sty-comp-scores-' + compScoreTiles.length + '">' + compScoreTiles.join('') + '</div>'
      : '<p class="sty-big" aria-label="' + esc((big + ' ' + bigLabel).trim()) + '">' + big + (bigLabel ? '<small>' + esc(bigLabel) + '</small>' : '') + '</p>') +
    (splitParts.length ? '<p class="sty-comp-splits">' + esc(splitParts.join(' · ')) + '</p>' : '') +
    achievement + '</section>';
  const head = compSaved ? compHead : '<section class="card sty-done-card">' +
    (ctx.sample ? sampleBadge(ctx) : entry.finishedAt ? '<span class="chip chip-blue sty-saved">' + icon('check') + 'Saved on this phone</span>' : '') +
    '<p class="sty-big" aria-label="' + esc((big + ' ' + bigLabel).trim()) + '">' + big + (bigLabel ? '<small>' + esc(bigLabel) + '</small>' : '') + '</p>' +
    '<p class="sty-done-line">' + line + (line ? '<span class="sty-sep" aria-hidden="true"> · </span>' : '') + '<span class="sty-tee"><i class="tee-disc tee-disc-' + esc(tee) + '" aria-hidden="true"></i>' + esc(teeText(entry.state)) + '</span></p>' +
    '<p class="sty-done-meta">' + esc(date + ' · ' + (/^(Casual|Competition)$/.test(kind) ? kind + ' round' : kind)) + (f.hcp !== null && f.rated ? ' · <span style="white-space:nowrap">Playing handicap ' + esc(handicapText(f.hcp)) + '</span>' : '') + '</p>' + achievement + '</section>';
  const tile = (n, of, label) => '<div class="sty-count"><b>' + n + (of ? '<small> of ' + of + '</small>' : '') + '</b><span>' + label + '</span></div>';
  // If most scored holes have no green or putt record, lead with actual scores.
  const useScores = f.scored > 0 && !f.fairways.of && Math.max(f.greens.of, f.puttHoles) < f.scored / 2;
  const counts = [];
  if (useScores) {
    const scores = Object.values(f.holes).filter(h => h.gross != null && h.par != null).map(h => h.gross - h.par);
    for (const [test, label, many = label + 's'] of [
      [v => v <= -2, 'eagle or better', 'eagles or better'], [v => v === -1, 'birdie'],
      [v => v === 0, 'par'], [v => v === 1, 'bogey'], [v => v >= 2, 'double or worse', 'doubles or worse']
    ]) {
      const n = scores.filter(test).length;
      if (n) counts.push(tile(n, null, n === 1 ? label : many));
    }
  } else {
    if (f.fairways.of) counts.push(tile(f.fairways.hit, f.fairways.of, 'fairways hit'));
    if (f.greens.of) counts.push(tile(f.greens.hit, f.greens.of, 'greens in regulation'));
    if (f.putts != null) counts.push(tile(f.putts, null, (f.putts === 1 ? 'putt' : 'putts') +
      (f.puttHoles < 18 ? ' on ' + plural(f.puttHoles, 'hole') : '')));
  }
  const coverage = useScores && f.puttHoles
    ? '<p class="sty-done-meta">' + plural(f.putts, 'putt') + ' recorded on ' + f.puttHoles + ' of ' + plural(f.scored, 'hole') + ' scored.</p>' : '';
  const columns = counts.length === 4 ? 2 : Math.min(3, counts.length);
  const countsHtml = counts.length ? '<div class="sty-counts sty-counts-' + columns + '">' + counts.join('') + '</div>' + coverage : '';
  const highlight = justSaved && !need.length ? savedHolePreview(ctx, entry, f) : '';
  const checkHtml = need.length ? '<section class="card sty-check"><p class="sty-eyebrow">' + (need.length === 1 ? 'One hole to check' : plural(need.length, 'hole') + ' to check') + '</p>' +
    need.slice(0, 2).map(c => { const w = checkWords(c, unit); return '<div class="sty-check-row"><div><p class="sty-check-text">' + esc(w.text) + '</p>' + (w.sub ? '<p class="sty-check-sub">' + esc(w.sub) + '</p>' : '') + '</div>' +
      '<button type="button" class="btn btn-line sty-fix" data-review-hole="' + c.hole + '" aria-label="Fix the ' + ordinal(c.hole) + '">Fix</button></div>'; }).join('') +
    (need.length > 2 ? '<p class="sty-check-sub">And ' + (need.length - 2) + ' more on the card.</p>' : '') + '</section>' : '';
  const clubless = clublessShots(entry);
  const clubsHtml = clubless ? '<section class="card sty-clubs"><p><b>' + (clubless === 1 ? 'One shot has no club' : clubless + ' shots have no club') + '</b><span>Add the clubs you remember. Your score does not change.</span></p>' +
    '<button type="button" class="btn btn-line" data-go="round/' + esc(id) + '/clubs">Add your clubs</button></section>' : '';
  const compMarkerBlock = compSaved && (f.scored || f.pickedUp)
    ? '<div class="sty-comp-marker">' +
        '<button type="button" class="btn btn-gold wide sty-readback-btn" data-readback>Read back to marker' + icon('chevron') + '</button>' +
        '<button type="button" class="btn btn-line wide sty-fullcard-btn" data-fullcard>Full card' + icon('chevron') + '</button>' +
        '<p class="sty-personal-note">Personal record only</p>' +
      '</div>'
    : '';
  const storyBtn = f.scored || f.pickedUp
    ? '<button type="button" class="btn ' + (compSaved ? 'btn-line' : 'btn-gold') + ' wide sty-story-btn" data-go="round/' + esc(id) + '/story/1">' + xicon('book') + 'See your round story</button>'
    : '';
  const fullCardBtn = !ctx.sample && !justSaved && entry.finishedAt && !compSaved ? '<button type="button" class="btn btn-line wide" data-fullcard>Full scorecard</button>' : '';
  const hbh = !justSaved && f.sg ? '<button type="button" class="btn btn-line wide" data-go="round/' + esc(id) + '/holes">Shots gained and lost, hole by hole</button>' : '';
  const more = !ctx.sample && !justSaved && entry.finishedAt ? '<div class="sty-more"><button type="button" class="sty-more-btn" data-more aria-expanded="false" aria-controls="styMore">More<span aria-hidden="true">Show</span></button><div class="sty-more-list" id="styMore" hidden>' +
    (f.rated && f.hcp === null ? '<button type="button" class="btn btn-line" data-hcp>Add a handicap for points</button>' : '') +
    '<button type="button" class="btn btn-line" data-round-backup>Backup</button>' +
    (ctx.onDelete ? '<button type="button" class="btn btn-ink" data-round-delete>' + icon('close') + 'Delete saved round</button>' : '') + '</div></div>' : '';
  const bar = compSaved && justSaved
    ? renderSubBar('rounds', 'Rounds', '', '<button type="button" class="sub-edit" data-edit>' + icon('edit') + 'Edit</button>')
    : justSaved
      ? '<div class="sub-bar sty-bar"><img class="sty-crest" src="icons/crest.webp" alt="" width="40" height="46"><span class="sty-bar-words"><small>Roscommon Golf Club</small><b>' + (f.allAccounted ? 'Round complete' : 'Round saved') + '</b></span></div>'
      : renderSubBar('rounds', ctx.sample ? 'Sample stats' : 'Rounds', date, entry.finishedAt && !ctx.sample ? '<button type="button" class="sub-edit" data-edit>' + icon('edit') + 'Edit</button>' : '');
  const highlightsBtn = entry.finishedAt && ctx.competitionLocked === false
    ? '<button type="button" class="btn btn-line wide" data-go="elite/player/complete/1/7i/' + esc(encodeURIComponent(id)) + '">Round highlights' + (Object.values(f.holes).some(h=>h.shots?.some(s=>s.yards!=null)) ? ' &amp; replay' : '') + '</button>'
    : '';
  const compFooter = compSaved && justSaved
    ? '<div class="pair sty-comp-foot"><button type="button" class="btn btn-line" data-round-backup>Backup</button><button type="button" class="btn btn-line" data-go="home">Done</button></div>'
    : (justSaved ? '<button type="button" class="btn btn-line wide" data-go="home">Done</button>' : '');
  const bodyHtml = compSaved
    ? head + checkHtml + compMarkerBlock +
      (countsHtml || highlight ? '<h2 class="sty-analysis-h">Round analysis</h2>' + countsHtml + highlight : '') +
      clubsHtml +
      '<div class="sty-actions">' + highlightsBtn + storyBtn + hbh + compFooter + '</div>' + more
    : (justSaved ? '' : '<h1 class="sty-page-title">' + esc(ctx.sample ? 'Sample round' : entry.finishedAt ? 'Your round' : 'Round in play') + '</h1>') +
      head + highlight + countsHtml + checkHtml + clubsHtml +
      '<div class="sty-actions">' + highlightsBtn + storyBtn + fullCardBtn + hbh + (justSaved ? '<button type="button" class="btn btn-line wide" data-go="home">Done</button>' : '') + '</div>' + more;
  root.innerHTML = '<div class="page round-page sty-page sty-done' + (justSaved ? ' round-just-saved' : '') + (compSaved ? ' sty-comp-done' : '') + '">' + bar +
    '<div class="page-body sty-body">' + bodyHtml + '</div></div>';
  bindCommonClicks(root, ctx, id, b => {
    if (!b.hasAttribute('data-more')) return false;
    const open = b.getAttribute('aria-expanded') !== 'true', list = root.querySelector('#styMore');
    b.setAttribute('aria-expanded', String(open));
    b.querySelector('span').textContent = open ? 'Hide' : 'Show';
    if (list) list.hidden = !open;
    if (open) list?.scrollIntoView?.({block: 'nearest'});
    return true;
  });
}

// ---- The round story: up to five cards (J6-2 .. J6-5), three for a round kept as score only (J13-5) ----
function storyNines(f) {
  const front = [1, 2, 3, 4, 5, 6, 7, 8, 9], back = [10, 11, 12, 13, 14, 15, 16, 17, 18];
  return (f.order[0] || 1) >= 10 ? [['Back nine', back, f.in], ['Front nine', front, f.out]] : [['Front nine', front, f.out], ['Back nine', back, f.in]];
}
function cardHeadline(f, sf) {
  const h = sf.headline, points = readsInPoints(f);
  const kinds = new Set();
  const nine = ([name, list, t]) => {
    const total = points ? (t.points !== null ? plural(t.points, 'point') : '–') : t.scored ? (t.pickedUp ? plural(t.scored, 'hole') : String(t.gross)) : '–';
    const marks = list.map(n => {
      const hh = f.holes[n];
      let m, said;
      if (points) { m = pointsMark(hh.points, hh.pickedUp); if (hh.points !== null || hh.pickedUp) kinds.add(kindOfPoints(hh.points, hh.pickedUp)); said = hh.pickedUp ? 'picked up' : hh.points !== null ? plural(hh.points, 'point') : 'no score'; }
      else { m = hh.gross !== null ? mark(hh.gross, hh.par) : '<i class="gm gm-par">' + (hh.pickedUp ? 'PU' : '–') + '</i>'; if (hh.gross !== null) kinds.add(kindOfStrokes(hh.gross, hh.par)); said = hh.gross !== null ? hh.gross + ', ' + scoreName(hh.gross, hh.par) : hh.pickedUp ? 'picked up' : 'no score'; }
      return '<li aria-label="' + esc('Hole ' + n + ', ' + said) + '"><span class="sty-mark">' + m + '</span><small aria-hidden="true">' + n + '</small></li>';
    }).join('');
    return '<div class="sty-nine"><p class="sty-nine-head"><span>' + name + '</span><b>' + esc(total) + '</b></p><ol class="sty-marks">' + marks + '</ol></div>';
  };
  const nines = storyNines(f).map(nine).join('');
  const long = h.title.length > 44;
  const pointsFoot = points && f.points !== null ? '<p class="sty-points-foot"><b>' + esc([f.out.pointHoles ? f.out.points + ' out' : '', f.in.pointHoles ? f.in.points + ' in' : '', plural(f.points, 'point')].filter(Boolean).join(' · ')) + '</b>' +
    (f.pickedUp ? '<span>' + esc(plural(f.scored, 'hole') + ' scored, ' + f.pickedUp + ' picked up.' + (f.state.mode === 'distances' ? ' Picking up is fine in Stableford.' : '')) + '</span>' : '') + '</p>' : '';
  return '<h1 class="sty-headline' + (long ? ' is-long' : '') + '">' + esc(h.title) + '</h1>' +
    (h.sub ? '<p class="sty-sub">' + esc(h.sub) + '</p>' : '') +
    (h.qualifier ? '<p class="sty-qual">' + esc(h.qualifier) + '</p>' : '') +
    '<section class="sty-nines" aria-label="' + (points ? 'Points, hole by hole' : 'Scores, hole by hole') + '">' + nines + marksKey(kinds, points) + '</section>' + pointsFoot;
}
const GAIN_PHRASE = {driving: 'off the tee', approach: 'with your approach shots', short: 'around the green', putting: 'on the greens'};
const BACK_PHRASE = {driving: 'off the tee', approach: 'on your approach shots', short: 'around the green', putting: 'on the greens'};
function cardShots(f, sf, id) {
  const ref = chosenRef(f, id), r = againstHandicap(sf.pair.scratch, sf.pair.h18, ref.hcp);
  if (!r) return '<h1 class="sty-title">Where your shots went</h1><p class="sty-lead">Track 9 holes or more from tee to cup to see this.</p>';
  const all = r.holes === 18 && f.complete;
  const expectedScore = Math.round(r.expected);
  const lead = 'Against ' + ref.words + ', who would expect ' + expectedScore + (all ? ' here.' : ' on these ' + r.holes + ' holes.');
  const max = Math.max(1.5, ...PARTS.map(p => Math.abs(r.parts[p])));
  const rows = PARTS.map(p => {
    const v = r.parts[p], w = Math.min(50, Math.abs(v) / max * 50);
    const fill = Math.abs(v) < 0.05 ? '' : '<i class="' + (v > 0 ? 'is-gain' : 'is-loss') + '" style="' + (v > 0 ? 'left:50%' : 'right:50%') + ';width:' + w.toFixed(1) + '%"></i>';
    return '<div class="sty-part" role="group" aria-label="' + esc(PART_WORDS[p] + ', ' + deltaWords(v)) + '"><p><b>' + PART_WORDS[p] + '</b>' + deltaHtml(v) + '</p>' +
      '<span class="sty-meter" aria-hidden="true"><i class="zero"></i>' + fill + '</span></div>';
  }).join('');
  const best = PARTS.reduce((m, p) => r.parts[p] > r.parts[m] ? p : m, PARTS[0]);
  const worst = PARTS.reduce((m, p) => r.parts[p] < r.parts[m] ? p : m, PARTS[0]);
  const sentence = r.parts[best] > 0.05 && r.parts[worst] < -0.05
    ? 'You gained ' + GAIN_PHRASE[best] + ' and gave ' + (r.parts[worst] > -0.5 ? 'a little ' : '') + 'back ' + BACK_PHRASE[worst] + '.'
    : r.parts[worst] >= -0.05 ? 'You gave nothing back in any part of the game.'
      : 'Every part gave a little back; ' + PART_WORDS[worst].toLowerCase() + ' cost the most.';
  const strokes = r.strokes;
  return '<h1 class="sty-title">Where your shots went</h1><p class="sty-lead">' + esc(lead) + '</p>' +
    '<div class="sty-parts">' + rows + '<p class="sty-axis" aria-hidden="true"><span>' + xicon('west') + 'Worse</span><span>Better' + xicon('east') + '</span></p></div>' +
    '<p class="sty-inall"><b>In all · ' + strokes + ' against ' + expectedScore + '</b> ' + deltaHtml(r.total) + '</p>' +
    '<p class="sty-sentence">' + esc(sentence) + '</p>' +
    '<p class="sty-label">Compare with</p>' + refSeg(f, id) +
    '<button type="button" class="link sty-usual" data-go="round/' + esc(id) + '/usual">Compare with your usual</button>';
}
function holeShotsForMap(entry, n) {
  const raw = entry.state?.holes?.[n] || {}, rawShots = Array.isArray(raw.shots) ? raw.shots : [];
  const puttStart = puttStartForDistance(n, raw.puttStart);
  // 42.0.8 (item 4): a hole saved with no pin position (greenPin absent, or null when the middle was accepted) has its flag at
  // the middle of the green, drawn and labelled as the app's estimate.
  return {puttStart, pin: raw.greenPin, pinState: raw.greenPin ? 'recorded' : 'estimate',
    shots: rawShots.map((s, i) => ({...s, drop: !!s.drop, pos: s.pos || null, end: shotFinish(s || {}, rawShots[i + 1], puttStart), penalty: Number(s.penalty) || 0}))};
}
// The words beside a flag drawn as an estimate (item 4), with a small hollow flag like the one on the plan.
const pinNoteHtml = state => state === 'estimate' ? '<p class="sty-pin-note">' + PIN_ESTIMATE_GLYPH + '<span>' + esc(PIN_ESTIMATE_WORDS) + '</span></p>' : '';
function cardHole(entry, f, sf) {
  const hod = sf.hod, n = hod.hole, hh = f.holes[n];
  const m = holeShotsForMap(entry, n);
  const single = f.scored === 1 && !f.pickedUp;
  const markHtml = !single && readsInPoints(f) && !f.tracking ? pointsMark(hh.points, hh.pickedUp) : mark(hod.gross, hod.par);
  const summary = single ? sf.headline.title + ' · ' + sf.headline.sub : 'Hole of the day';
  const line = single ? hod.name + (hh.points == null ? '' : ' · ' + plural(hh.points, 'point')) : hod.line;
  return '<p class="sty-eyebrow">' + esc(summary) + '</p>' +
    '<div class="sty-hod-head"><h1 class="sty-title">' + esc(hod.title) + '</h1><span>' + esc(hod.meta || 'Par ' + hod.par) + '</span></div>' +
    '<div class="sty-hod-map">' + holeMiniSvg(n, {shots: m.shots, puttStart: m.puttStart, pin: m.pin, pinState: m.pinState, label: 'Plan of ' + hod.title + (m.shots.length ? ' with your shots' : '') + (m.pinState === 'estimate' ? '. ' + PIN_ESTIMATE_WORDS : '')}) + '</div>' + pinNoteHtml(m.pinState) +
    '<p class="sty-hod-line"><span class="sty-mark">' + markHtml + '</span><b>' + esc(line) + '</b></p>' +
    (hod.shotLine ? '<p class="sty-hod-shots">' + esc(hod.shotLine) + '</p>' : '');
}
function cardPractise(f, sf, unit, id) {
  const p = sf.practice;
  const tiles = p.holes.length ? '<ul class="sty-prac-holes">' + p.holes.map(h => '<li><b>' + ordinal(h.hole) + '</b><span>' + esc(h.fact) + '</span></li>').join('') + '</ul>' : '';
  return '<h1 class="sty-title">One thing to practise</h1>' +
    '<section class="card sty-prac"><h2>' + esc(p.title) + '</h2><p>' + esc(p.text) + '</p>' + tiles + '</section>' +
    '<section class="sty-drill"><p class="sty-eyebrow">' + xicon('target') + 'Try this</p><p class="sty-drill-text">' + esc(p.drill) + '</p>' + (p.note ? '<p class="sty-drill-note">' + esc(p.note) + '</p>' : '') + '</section>' +
    // 42.0.7 (item 16): the comparison stays in sight, the same choice as the shots card (it never changes points or handicap)
    '<p class="sty-label">Compared with ' + esc(sf.ref.words) + '</p>' + refSeg(f, id);
}
// Card 5: the share card. The picture is made on the phone when the card opens (share-card.js), so the tap can hand it
// to the share sheet inside the gesture (iOS asks for that). Nothing is uploaded. "Name on the card" is view only (D11).
const SHARE = new Map();   // round id -> {nameOff, blob, url, key, status}
function honoursLines(ctx, entry) {
  let h = null;
  try { h = honoursFor(phoneRounds(ctx.book), {clubTotal: ctx.clubTotal, fullShot: ctx.fullShot}); } catch { h = null; }
  if (!h) return [];
  const u = unitWord(ctx.unit), lines = [];
  if (h.best?.id === entry.id) lines.push('Best of your last 5 rounds on this phone · ' + h.best.total);
  if (h.bestNine?.id === entry.id) lines.push('Best ' + h.bestNine.nine + ' nine on this phone · ' + h.bestNine.total);
  if (h.longestDrive?.id === entry.id) lines.push('Longest drive on this phone · ' + (u === 'm' ? Math.round(h.longestDrive.metres) + ' m' : Math.round(h.longestDrive.yards) + ' yd') + ' on the ' + ordinal(h.longestDrive.hole));
  return lines;
}
function shareSpecAndKey(ctx, entry, f, sf, st) {
  const name = st?.nameOff ? '' : String(ctx.playerName || '').trim();
  const spec = shareSpecFor(f, sf.hod, sf.headline, {name, clubTotal: ctx.clubTotal});
  const key = spec ? JSON.stringify(spec) : (name + '|' + (entry.finishedAt || '') + '|' + (sf.hod?.hole || 0));
  return {spec, key};
}
function cardShare(ctx, entry, f, sf) {
  const st = SHARE.get(entry.id) || {nameOff: false};
  const {key} = shareSpecAndKey(ctx, entry, f, sf, st);
  const readyUrl = st.key === key ? st.url : null;
  const name = String(ctx.playerName || '').trim();
  const lines = honoursLines(ctx, entry);
  const latest = sf.all.length && sf.all.reduce((m, e) => new Date(e.finishedAt) > new Date(m.finishedAt) ? e : m).id === entry.id;
  const status = st.key === key ? (st.status === 'shared' ? 'Shared.' : st.status === 'saved' ? 'Saved as a picture on this phone.' : st.status === 'failed' ? 'The picture could not be made on this phone.' : '') : '';
  return '<h1 class="sty-title sty-share-title">Your round card</h1>' +
    '<figure class="sty-share-fig"><div class="sty-share-pic" data-share-pic>' + (readyUrl ? '<img src="' + readyUrl + '" alt="' + esc('Round card: ' + (sf.hod ? sf.hod.title : 'your round')) + '">' : '<p class="sty-share-wait">Making the picture on this phone…</p>') + '</div>' +
    '<figcaption>Made on this phone. Nothing is uploaded.</figcaption></figure>' +
    (name ? '<button type="button" class="sty-switch" role="switch" data-share-name aria-checked="' + !st.nameOff + '"><span>Name on the card</span><b>' + (st.nameOff ? 'Off' : 'On') + '</b><i aria-hidden="true"></i></button>' : '') +
    (lines.length ? '<section class="sty-board"><p class="sty-eyebrow">' + xicon('trophy') + (latest ? 'New on your honours board' : 'On your honours board') + '</p><ul>' + lines.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul></section>' : '') +
    '<p class="sty-share-status" role="status">' + esc(status) + '</p>';
}
async function prepareShare(root, ctx, entry, f, sf) {
  const id = entry.id, st = SHARE.get(id) || {nameOff: false};
  SHARE.set(id, st);
  const {spec, key} = shareSpecAndKey(ctx, entry, f, sf, st);
  if (st.key === key && (st.blob || st.busy)) return;
  st.key = key; st.blob = null; st.busy = true;
  const prevUrl = st.url; st.url = null;
  try {
    if (!spec) throw new Error('no hole of the day');
    const mod = await import('./share-card.js?v=ux-r451241r3');
    const blob = await mod.makeShareCard(spec);
    if (st.key !== key) { if (prevUrl) URL.revokeObjectURL(prevUrl); return; }
    if (!blob || !blob.size) throw new Error('empty picture');
    st.blob = blob; st.url = URL.createObjectURL(blob); st.status = st.status === 'failed' ? '' : st.status;
  } catch { if (st.key === key) st.status = 'failed'; }
  if (st.key !== key) { if (prevUrl) URL.revokeObjectURL(prevUrl); return; }
  st.busy = false;
  // draw it in if the card is still on screen
  const pic = root.querySelector('[data-share-pic]');
  if (pic && root.querySelector('.sty-page[data-card="share"][data-round="' + CSS.escape(id) + '"]')) {
    pic.innerHTML = st.url ? '<img src="' + st.url + '" alt="' + esc('Round card: ' + (sf.hod ? sf.hod.title : 'your round')) + '">' : '<p class="sty-share-wait">' + (st.status === 'failed' ? 'The picture could not be made on this phone.' : '') + '</p>';
    const btn = root.querySelector('[data-share]');
    if (btn) { btn.disabled = !st.blob; btn.setAttribute('aria-disabled', String(!st.blob)); }
  }
  if (prevUrl) URL.revokeObjectURL(prevUrl);
}

function renderStoryCard(root, ctx, entry, f, k) {
  const id = entry.id, sf = storyFacts(ctx, entry, f);
  const n = sf.cards.length, at = Math.min(Math.max(1, Number(k) || 1), n), kind = sf.cards[at - 1];
  const from = STORY_FROM.get(id) === 'saved' ? 'saved' : 'round';
  const closeTo = from === 'saved' ? 'round/' + id + '/saved' : 'round/' + id;
  const comp = f.counting;
  const eyebrow = '<div class="sub-bar sty-bar"><img class="sty-crest" src="icons/crest.webp" alt="" width="40" height="46"><span class="sty-bar-words"><small>Your round · ' + esc(dayText(entry.finishedAt || entry.startedAt)) + '</small>' +
    (comp ? '<b class="sty-comp">' + icon('lock') + 'Competition</b>' : '<b>Round story</b>') + '</span>' +
    '<button type="button" class="sub-edit sty-close" data-go="' + esc(closeTo) + '">' + icon('close') + 'Close</button></div>';
  let body = '';
  if (kind === 'headline') body = cardHeadline(f, sf);
  else if (kind === 'shots') body = cardShots(f, sf, id);
  else if (kind === 'hole') body = cardHole(entry, f, sf);
  else if (kind === 'practise') body = cardPractise(f, sf, ctx.unit, id);
  else body = cardShare(ctx, entry, f, sf);
  const dots = '<span class="sty-dots" aria-hidden="true">' + sf.cards.map((_, i) => '<i' + (i + 1 === at ? ' class="on"' : i + 1 < at ? ' class="done"' : '') + '></i>').join('') + '</span>';
  const pager = '<p class="sty-pager">' + dots + '<span>' + at + ' of ' + n + '</span></p>';
  const go = j => 'round/' + esc(id) + '/story/' + j;
  const back = at > 1 ? '<button type="button" class="btn btn-line sty-back" data-go="' + go(at - 1) + '" data-replace>' + icon('left') + 'Back</button>'
    : '<button type="button" class="btn btn-line sty-skip" data-go="' + go(n) + '" data-replace>Skip to the end</button>';
  const st = SHARE.get(id);
  const shareReady = kind === 'share' && !!st?.blob && st.key === shareSpecAndKey(ctx, entry, f, sf, st).key;
  const nav = at === 1 && n === 2 && kind === 'hole'
    ? '<div class="sty-nav sty-nav-last"><button type="button" class="btn btn-gold sty-next" data-go="' + go(2) + '" data-replace>Preview share card' + icon('right') + '</button></div>'
    : at < n
    ? '<div class="sty-nav">' + back + '<button type="button" class="btn btn-gold sty-next" data-go="' + go(at + 1) + '" data-replace>Next' + icon('right') + '</button></div>'
    : '<div class="sty-nav sty-nav-last"><button type="button" class="btn btn-gold wide sty-share-btn" data-share' + (shareReady ? '' : ' disabled aria-disabled="true"') + '>' + xicon('share') + 'Share round card</button>' +
      '<div class="sty-nav-pair">' + back + '<button type="button" class="btn btn-line" data-go="' + (from === 'saved' ? 'home' : 'round/' + esc(id)) + '">Done</button></div></div>';
  root.innerHTML = '<div class="page round-page sty-page sty-story" data-card="' + kind + '" data-round="' + esc(id) + '">' + eyebrow +
    '<div class="page-body sty-body sty-card">' + sampleBadge(ctx) + body + '</div>' + '<div class="sty-foot">' + pager + nav + '</div></div>';
  bindCommonClicks(root, ctx, id, b => {
    if (b.dataset.storyRef) { REF_STATE.set(id, b.dataset.storyRef); renderStoryCard(root, ctx, entry, f, at); root.querySelector('[data-story-ref="' + b.dataset.storyRef + '"]')?.focus({preventScroll: true}); return true; }
    if (b.hasAttribute('data-share-name')) {
      const s = SHARE.get(id) || {}; s.nameOff = !s.nameOff;
      if (s.url) { URL.revokeObjectURL(s.url); s.url = null; }
      s.blob = null; s.key = null; SHARE.set(id, s);
      renderStoryCard(root, ctx, entry, f, at); root.querySelector('[data-share-name]')?.focus({preventScroll: true}); return true;
    }
    if (b.hasAttribute('data-share')) {
      const s = SHARE.get(id);
      if (!s?.blob) return true;
      const day = new Date(entry.finishedAt || entry.startedAt);
      const file = 'roscommon-round-' + (Number.isNaN(day.getTime()) ? 'card' : day.toISOString().slice(0, 10)) + '.png';
      // called inside the tap, with the picture already made
      import('./share-card.js?v=ux-r451241r3').then(mod => mod.shareCard(s.blob, file)).then(result => {
        s.status = result === 'shared' || result === 'saved' ? result : s.status;
        const line = root.querySelector('.sty-share-status');
        if (line) line.textContent = result === 'shared' ? 'Shared.' : result === 'saved' ? 'Saved as a picture on this phone.' : '';
      }).catch(() => {});
      return true;
    }
    return false;
  });
  if (kind === 'share') prepareShare(root, ctx, entry, f, sf);
  if (ctx.focusStory !== false) root.querySelector('.sty-card h1')?.setAttribute('tabindex', '-1');
}

// ---- Screen 2: Hole by hole (J7-2) ----
// Shots gained and lost on each hole against a handicap (18 · Me · Scratch, D8), one nine at a time, with the picked
// hole under the chart. The bars are a picture; the picked hole moves with The 11th / The 13th (48 px buttons).
const HBH_STATE = new Map();   // round id -> {nine, hole} (view only)
function renderHoleByHole(root, ctx, entry, f) {
  const {id, clubTotal, unit = 'yd'} = ctx;
  const pair = factsPair(entry, clubTotal), ref = chosenRef(f, id);
  const tracked = n => holeSum(pair.h18.holes[n]) !== null;
  const st = HBH_STATE.get(id) || {};
  let sel = st.hole;
  if (!Number.isInteger(sel)) {
    let hod = null;
    try { hod = holeOfDay(f, phoneRounds(ctx.book).filter(e => e.id !== id && entry.finishedAt && new Date(e.finishedAt) < new Date(entry.finishedAt)), {clubTotal, unit: unitWord(unit)}); } catch { hod = null; }
    sel = hod?.hole || f.order.find(tracked) || 1;
  }
  const nine = st.nine || (sel >= 10 ? 'back' : 'front');
  const list = nine === 'front' ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : [10, 11, 12, 13, 14, 15, 16, 17, 18];
  if (!list.includes(sel)) sel = list.find(tracked) || list[0];
  HBH_STATE.set(id, {nine, hole: sel});
  const vals = list.map(n => ({n, v: onHole(pair, n, ref.hcp)}));
  const max = Math.max(1, ...vals.map(x => Math.abs(x.v ?? 0)));
  const cols = vals.map(({n, v}) => {
    const h = v === null ? 0 : Math.max(4, Math.abs(v) / max * 44);
    const cls = v === null ? 'is-none' : v >= 0.05 ? 'is-gain' : v <= -0.05 ? 'is-loss' : 'is-level';
    const label = v === null ? '–' : signed(v);
    const bar = v === null ? '' : '<i class="sty-col-bar ' + cls + '" style="' + (v >= 0 ? 'bottom:50%' : 'top:50%') + ';height:' + h.toFixed(1) + '%"></i>';
    const lab = '<b class="sty-col-val ' + cls + '" style="' + (v === null ? 'top:calc(50% - 10px)' : v >= 0 ? 'bottom:calc(50% + ' + h.toFixed(1) + '% + 2px)' : 'top:calc(50% + ' + h.toFixed(1) + '% + 2px)') + '">' + label + '</b>';
    return '<span class="sty-col' + (n === sel ? ' is-sel' : '') + '" role="img" aria-label="' + esc(ordinal(n) + ', ' + (v === null ? 'not tracked' : deltaWords(v, 'gained', 'lost'))) + '"><span class="sty-col-track">' + bar + lab + '</span><span class="sty-col-n">' + n + '</span></span>';
  }).join('');
  const sum = vals.filter(x => x.v !== null);
  const total = sum.reduce((t, x) => t + x.v, 0);
  const hh = f.holes[sel], hv = onHole(pair, sel, ref.hcp);
  let line = '';
  try { line = shotLineText(f, sel, unit); } catch { line = ''; }
  const prev = list.indexOf(sel) > 0 ? list[list.indexOf(sel) - 1] : null, next = list.indexOf(sel) < 8 ? list[list.indexOf(sel) + 1] : null;
  const scoreBit = hh.gross !== null ? scoreName(hh.gross, hh.par) + ' ' + hh.gross : hh.pickedUp ? 'Picked up' : 'No score';
  const pick = '<section class="card sty-pick" aria-live="polite"><div class="sty-pick-head"><span class="sty-mark">' + (hh.gross !== null ? mark(hh.gross, hh.par) : '<i class="gm gm-par">' + (hh.pickedUp ? 'PU' : '–') + '</i>') + '</span>' +
    '<div><h2>' + esc(holeTitle(sel)) + '</h2><p>' + esc(scoreBit) + (hv !== null ? ' · ' : '') + (hv !== null ? deltaHtml(hv, {better: 'gained', worse: 'lost'}) : '') + '</p></div></div>' +
    (line ? '<p class="sty-pick-line">' + esc(line) + '</p>' : '') +
    '<div class="sty-pick-nav">' + (prev ? '<button type="button" class="btn btn-line" data-hbh-hole="' + prev + '">' + icon('left') + 'The ' + ordinal(prev) + '</button>' : '<span></span>') +
    (next ? '<button type="button" class="btn btn-line" data-hbh-hole="' + next + '">The ' + ordinal(next) + icon('right') + '</button>' : '<span></span>') + '</div>' +
    '<button type="button" class="btn btn-ink wide" data-replay-hole="' + sel + '">Replay the ' + ordinal(sel) + '</button></section>';
  const eyebrow = dayText(entry.finishedAt || entry.startedAt) + (f.total != null && !f.pickedUp ? ' · ' + f.total : '');
  root.innerHTML = '<div class="page round-page rs-page sty-page sty-hbh">' +
    renderSubBar('round/' + id, 'Round', 'Hole by hole') +
    '<div class="page-body sty-body">' + sampleBadge(ctx) +
      '<header class="sty-hbh-head"><p class="sty-eyebrow">' + esc(eyebrow) + '</p><h1 class="sty-page-title">Shots gained and lost</h1></header>' +
      '<div class="seg sty-nines-seg" role="group" aria-label="Which nine"><button type="button" data-hbh-nine="front" aria-pressed="' + (nine === 'front') + '">Front nine</button><button type="button" data-hbh-nine="back" aria-pressed="' + (nine === 'back') + '">Back nine</button></div>' +
      '<section class="card sty-hbh-card"><p class="sty-hbh-against">Against ' + esc(ref.words) + '</p>' + refSeg(f, id, 'Against') +
        '<p class="sty-hbh-legend" aria-hidden="true"><span class="is-gain">' + xicon('up') + 'Gained</span><span class="is-loss">' + xicon('down') + 'Lost</span></p>' +
        '<div class="sty-chart">' + cols + '</div>' +
        '<p class="sty-hbh-all"><span>' + (nine === 'front' ? 'Front' : 'Back') + ' nine in all</span>' + (sum.length ? deltaHtml(total, {better: 'gained', worse: 'lost'}) : '<span class="sty-delta is-level">Not tracked</span>') + '</p>' +
      '</section>' + pick +
    '</div></div>';
  bindCommonClicks(root, ctx, id, b => {
    if (b.dataset.storyRef) { REF_STATE.set(id, b.dataset.storyRef); renderHoleByHole(root, ctx, entry, f); root.querySelector('[data-story-ref="' + b.dataset.storyRef + '"]')?.focus({preventScroll: true}); return true; }
    if (b.dataset.hbhNine) { const s = HBH_STATE.get(id); HBH_STATE.set(id, {nine: b.dataset.hbhNine, hole: b.dataset.hbhNine === 'back' ? 10 : 1}); const l = b.dataset.hbhNine === 'back' ? [10, 11, 12, 13, 14, 15, 16, 17, 18] : [1, 2, 3, 4, 5, 6, 7, 8, 9]; HBH_STATE.get(id).hole = l.find(tracked) || l[0]; renderHoleByHole(root, ctx, entry, f); root.querySelector('[data-hbh-nine="' + b.dataset.hbhNine + '"]')?.focus({preventScroll: true}); return true; }
    if (b.dataset.hbhHole) { HBH_STATE.set(id, {nine, hole: Number(b.dataset.hbhHole)}); renderHoleByHole(root, ctx, entry, f); root.querySelector('[data-hbh-hole="' + (Number(b.dataset.hbhHole) > sel ? Number(b.dataset.hbhHole) + 1 : Number(b.dataset.hbhHole) - 1) + '"]')?.focus({preventScroll: true}); return true; }
    return false;
  });
}
// "7 iron to 3 m, one putt." (story-facts.js), or the score alone for a hole with no tracked shots.
function shotLineText(f, n, unit) {
  // 42.0.8: shotLineFor takes {unit}; 42.0.7 passed the unit word bare, so this line was always in metres.
  return storyShotLine(f, n, {unit: unitWord(unit)});
}

// ---- Screen 3: Replay one hole (J11-2) ----
// The shots numbered on the plan and in a short list, each with what it gained or lost in words, against the same
// handicap as Hole by hole, and one sentence on what cost most.
// Saved rounds only. Weather is an estimate at course level. No extra storage for vectors.
function shotConditions(ctx, entry, number) {
  const h = entry.state?.holes?.[number];
  if (!entry.finishedAt || entry.source !== 'course' || ctx.sample || ctx.competitionLocked || !h?.shots?.length) return '';
  const clock = t => new Date(t).toLocaleTimeString('en-IE',{timeZone:'Europe/Dublin',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const fmt = n => Math.abs(n).toFixed(1).replace(/\.0$/,'');
  const ev = h.shots.map((_,i)=>shotEvidence(entry.state,number,i));
  const rows = ev.map(({weather:w, time, timing, confidence, headwind, crosswind, eligible},i)=>{
    const at = time ? (timing==='estimated'?'About ':'') + clock(time) : 'Time unknown';
    const meta = [], vector = [];
    if (Number.isFinite(w?.tempC)) meta.push(w.tempC+'°C');
    if (Number.isFinite(w?.mph)) meta.push(w.mph===0?'Calm':w.mph+' mph'+(Number.isFinite(w.deg)?' from '+compass(w.deg):''));
    if (Number.isFinite(w?.humidity)) meta.push(w.humidity+'% humidity');
    if (Number.isFinite(w?.pressure)) meta.push(w.pressure+' hPa');
    if (headwind) vector.push(fmt(headwind)+' mph '+(headwind>0?'into':'helping'));
    if (crosswind) vector.push(fmt(crosswind)+' mph from '+(crosswind>0?'right':'left'));
    const source = w?.source==='manual'?'Manual':w?.source==='historical'?'Backfilled forecast':w?.source==='forecast'?'Forecast':'Earlier record';
    const reading = w ? source+(Number.isFinite(w.at)?' at '+clock(w.at):' · age unknown') : 'Weather unavailable';
    const excluded = eligible ? '' : ' · Excluded from weather adjustment';
    return '<li><b>'+esc((i+1)+' · '+(h.shots[i].club || 'Club unknown')+' · '+at)+'</b>'+
      (vector.length?'<strong>'+esc(vector.join(' · '))+'</strong>':'')+
      '<span>'+esc([reading,...meta].join(' · '))+'</span><span>'+esc('Confidence · '+confidence+excluded)+'</span></li>';
  }).join('');
  return '<details class="sty-conditions"><summary>Shot conditions · '+ev.filter(v=>v.weather).length+' of '+ev.length+' recorded</summary>'+
    '<p>Course weather in Irish time. Wind is relative to each recorded shot line. Estimated shot times use neighbouring shots.</p>'+
    '<ul>'+rows+'</ul><p>Confidence applies to weather adjustment of full-shot totals. These distances can include roll.</p></details>';
}

function renderHoleShotReplay(root, ctx, entry, f, holeNum) {
  const {id, unit = 'yd', clubTotal} = ctx;
  const u = unitWord(unit);
  const h = f.holes[holeNum];
  const rawHole = entry.state?.holes?.[holeNum] || {};
  if (!h || !HOLES[holeNum]) { ctx.go('round/' + id + '/holes', {replace: true}); return; }
  const pair = factsPair(entry, clubTotal), ref = chosenRef(f, id);
  const m = holeShotsForMap(entry, holeNum);
  const rawShots = Array.isArray(rawHole.shots) ? rawHole.shots : [];

  // Where a shot finished, in words (the same reading of the stored shots as 41.0.0's replay).
  function finishWords(s, raw, nextRaw, finishPt, prevRaw) {
    const isRetee = !!(raw?.drop && raw.lie === 'tee');
    const hasPenNoFinish = (Number(s.penalty) || 0) > 0 && !raw?.end;
    const actualEndLie = hasPenNoFinish ? null
      : (raw?.end && (nextRaw?.drop || s.penalty)) ? (lieAt(holeNum, raw.end) || s.endLie)
      : (finishPt && !s.endLie ? lieAt(holeNum, finishPt) : s.endLie);
    const nextIsReplay = !!(nextRaw?.drop && (nextRaw.lie === 'tee' || (raw?.pos && nextRaw.pos && distanceYards(holeNum, raw.pos, nextRaw.pos) <= 5)));
    const start = isRetee ? 'Re-tee' : raw?.drop ? 'From a drop' : '';
    const where = nextIsReplay && actualEndLie !== 'water' ? 'Out of bounds or lost'
      : hasPenNoFinish ? 'Penalty'
      : actualEndLie === 'hole' ? 'Holed'
      : actualEndLie === 'green' ? 'On the green'
      : actualEndLie === 'fairway' ? 'Fairway'
      : actualEndLie === 'sand' ? 'In a bunker'
      : actualEndLie === 'rough' ? 'Rough'
      : actualEndLie === 'water' ? 'In water'
      : '';
    // an approach that stopped short says so; a drive only says where it lies
    const short = s.short && s.cat !== 'driving' && !['green', 'hole', 'water'].includes(actualEndLie) && !nextIsReplay && !hasPenNoFinish ? 'short of the green' : '';
    return [start, where, short].filter(Boolean).join(', ').replace(/^s/, 'S');
  }
  let stroke = 1;
  const rows = [], costs = [];
  h.shots.forEach((s, i) => {
    const no = stroke, pen = Number(s.penalty) || 0;
    stroke += 1 + pen;
    const raw = rawShots[i] || {};
    const v = onShot(pair, holeNum, i, ref.hcp);
    const club = s.club ? clubText(s.club) : 'Shot ' + no;
    const dist = s.yards != null ? yardsIn(s.yards, u) + ' ' + u : '';
    const words = finishWords(s, raw, rawShots[i + 1], m.shots[i]?.end, rawShots[i - 1]);
    // 42.0.8 (item 1): a shot with no recorded drop keeps its value (from where the next shot was played) and says so; a shot
    // holeFacts cannot value says "Not valued" and stays out of what cost most.
    const note = s.dropMissing ? DROP_MISSING_WORDS : '';
    const said = club + (dist ? ' ' + dist : '') + (words ? ', ' + words : '') + (pen ? ', ' + plural(pen, 'penalty shot') : '') + (note ? '. ' + note : '') +
      (v !== null ? ', ' + deltaWords(v, 'gained', 'lost') : ', ' + NOT_VALUED_WORDS.toLowerCase());
    rows.push('<li class="sty-rp-row" aria-label="' + esc('Shot ' + no + ': ' + said) + '"><span class="sty-rp-num' + (pen ? ' is-pen' : '') + '" aria-hidden="true">' + no + '</span>' +
      '<p><b>' + esc(club) + '</b>' + (dist ? '<span class="sty-rp-dist"> ' + esc(dist) + '</span>' : '') + (words || pen ? '<span>' + esc([words, pen ? '+' + plural(pen, 'penalty shot') : ''].filter(Boolean).join(' · ')) + '</span>' : '') +
      (note ? '<span class="sty-rp-note" data-drop-missing>' + esc(note) + '</span>' : '') + '</p>' +
      (v !== null ? deltaHtml(v, {better: 'gained', worse: 'lost'}) : '<span class="sty-delta is-none">' + NOT_VALUED_WORDS + '</span>') + '</li>');
    if (v !== null) costs.push({v, text: (s.club ? 'The ' + clubText(s.club).toLowerCase() : 'Shot ' + no) + (words ? ' (' + words.toLowerCase() + ')' : '')});
  });
  if (h.putts != null && h.putts > 0) {
    const v = onPutts(pair, holeNum, ref.hcp);
    // 42.0.8 (item 3): the first putt is holeFacts' own (out.firstPutt), the one length the putting value used, with its source.
    const first = firstPuttWords(h.firstPutt, u);
    const putts = plural(h.putts, 'putt') + (h.pickedUp ? ', picked up' : '');
    rows.push('<li class="sty-rp-row" aria-label="' + esc('Putting: ' + putts + (first ? '. ' + first.text : '') + (v !== null ? ', ' + deltaWords(v, 'gained', 'lost') : '')) + '"><span class="sty-rp-num is-flag" aria-hidden="true">' + icon('flag') + '</span>' +
      '<p><b>Putting</b><span>' + esc(putts) + '</span>' + (first ? '<span class="sty-rp-note" data-first-putt="' + first.source + '">' + esc(first.text) + '</span>' : '') + '</p>' +
      (v !== null ? deltaHtml(v, {better: 'gained', worse: 'lost'}) : '<span class="sty-delta is-level">–</span>') + '</li>');
    const fromText = first && !first.estimate ? ' from ' + first.length + ' (' + first.label + ')' : '';
    if (v !== null) costs.push({v, text: cap((h.putts === 1 ? 'One putt' : (['', 'One', 'Two', 'Three', 'Four', 'Five'][h.putts] || h.putts) + ' putts') + fromText)});
  }
  const worst = costs.length ? costs.reduce((a, c) => c.v < a.v ? c : a) : null;
  const sentence = !costs.length ? (h.shots.length ? '' : 'No shots were tracked on this hole.')
    : worst.v < -0.05 ? worst.text + ' cost most here.' : 'Nothing on this hole lost a shot against ' + ref.words + '.';
  const prevHole = holeNum > 1 ? holeNum - 1 : 18, nextHole = holeNum < 18 ? holeNum + 1 : 1;
  const nav = '<div class="rs-hole-nav sty-rp-nav">' +
    '<button type="button" class="rs-hnav-btn" data-replay-hole="' + prevHole + '" aria-label="Previous hole, the ' + ordinal(prevHole) + '">' + icon('left') + '</button>' +
    '<span class="sty-rp-of">' + holeNum + ' of 18</span>' +
    '<button type="button" class="rs-hnav-btn" data-replay-hole="' + nextHole + '" aria-label="Next hole, the ' + ordinal(nextHole) + '">' + icon('right') + '</button></div>';
  const metaBits = ['Par ' + h.par, h.index ? 'Index ' + h.index : ''].filter(Boolean).join(' · ');
  const scoreMark = h.gross !== null ? mark(h.gross, h.par) : '<i class="gm gm-par">' + (h.pickedUp ? 'PU' : '–') + '</i>';
  root.innerHTML = '<div class="page round-page rs-page sty-page sty-replay">' +
    renderSubBar('round/' + id + (ctx.fromSummary?'/saved':'/holes'), ctx.fromSummary?'Summary':'Hole by hole', 'The ' + ordinal(holeNum), nav) +
    '<div class="page-body sty-body">' + sampleBadge(ctx) +
      '<div class="sty-rp-head"><h1 class="sty-page-title">' + esc(holeTitle(holeNum)) + '</h1><span class="sty-rp-meta">' + esc(metaBits) + '</span><span class="sty-mark" aria-label="' + esc(h.gross !== null ? 'Score ' + h.gross + ', ' + scoreName(h.gross, h.par) : h.pickedUp ? 'Picked up' : 'No score') + '">' + scoreMark + '</span></div>' +
      (h.shots.length || h.putts ? '<p class="sty-rp-against">Against ' + esc(ref.words) + '</p>' : '') +
      (entry.finishedAt && entry.source==='course' && entry.state.tracking && !ctx.competitionLocked && !ctx.sample && ctx.onAnalysis ? '<button type="button" class="btn btn-line wide" id="storyReview20">Shot Review</button>' : '')+
      '<div class="sty-rp-map">' + holeMiniSvg(holeNum, {shots: m.shots, puttStart: m.puttStart, pin: m.pin, pinState: m.pinState, width: 320, height: 250, label: 'Plan of ' + holeTitle(holeNum) + ' with the shots numbered' + (m.pinState === 'estimate' ? '. ' + PIN_ESTIMATE_WORDS : '')}) + '</div>' + pinNoteHtml(m.pinState) +
      (rows.length ? '<ol class="sty-rp-list">' + rows.join('') + '</ol>' : '') +
      shotConditions(ctx,entry,holeNum) +
      (sentence ? '<p class="sty-rp-sum">' + esc(sentence) + '</p>' : '') +
      // 42.0.7 (item 16): the comparison is in sight and can be changed here too; it carries to every page of the review.
      (h.shots.length || h.putts ? '<p class="sty-label">Compare with</p>' + refSeg(f, id) : '') +
    '</div></div>';
  root.querySelector('#storyReview20')?.addEventListener('click',()=>ctx.onAnalysis(id,holeNum));
  bindCommonClicks(root, ctx, id, b => {
    if (!b.dataset.storyRef) return false;
    REF_STATE.set(id, b.dataset.storyRef); renderHoleShotReplay(root, ctx, entry, f, holeNum);
    root.querySelector('[data-story-ref="' + b.dataset.storyRef + '"]')?.focus({preventScroll: true});
    return true;
  });
}

// ---- Screen 4: Against your usual ----
// 42.0.7 (item 16): today and the usual are both against the benchmark chosen in the story (18 · Me · Scratch), through
// againstHandicap() on each round's scratch and 18-handicap facts, the same as every other page of the review (42.0.6
// used the Stats page's yardstick here and an 18 handicap in its practice card). f: today's 18-handicap facts; others: the
// earlier saved rounds of the same kind, oldest first.
function renderAgainstUsual(root, ctx, entry, f, others) {
  const {id, unit = 'yd', clubTotal} = ctx;
  const ref = chosenRef(f, id);
  const per18 = e => {
    const pr = factsPair(e, clubTotal), a = pr.scratch.sg && pr.h18.sg ? againstHandicap(pr.scratch, pr.h18, ref.hcp) : null;
    return a && a.holes >= 9 ? Object.fromEntries(PARTS.map(p => [p, a.parts[p] * 18 / a.holes])) : null;
  };
  const recentOthers = others.map(per18).filter(Boolean).slice(-20);
  const today = per18(entry), hasToday = !!today;
  const usual = recentOthers.length
    ? Object.fromEntries(PARTS.map(p => [p, recentOthers.reduce((t, r) => t + r[p], 0) / recentOthers.length]))
    : null;

  const allVals = [...(today ? Object.values(today) : []), ...(usual ? Object.values(usual) : []), 0];
  const lo = Math.min(-3, Math.floor(Math.min(...allVals) - 1));
  const hi = Math.max(5, Math.ceil(Math.max(...allVals) + 1));
  const pct = v => ((Math.max(lo, Math.min(hi, v)) - lo) / Math.max(1, hi - lo)) * 100;
  const zeroPct = pct(0).toFixed(1);

  const dumbbellRows = hasToday ? PARTS.map(p => {
    const tVal = today[p], uVal = usual ? usual[p] : null;
    const diff = uVal != null ? tVal - uVal : null;
    const peers = recentOthers.map(r => r[p]);
    const rnk = uVal != null && peers.length >= 2 ? rankText(tVal, peers) : null;
    const tag = rnk || (diff == null ? 'First round' : Math.abs(diff) < 0.35 ? 'About usual' : one(Math.abs(diff)) + (diff > 0 ? ' better' : ' worse') + ' than usual');
    const tone = diff == null || Math.abs(diff) < 0.35 ? 'neutral' : diff > 0 ? 'pos' : 'neg';
    const tPct = pct(tVal), uPct = uVal != null ? pct(uVal) : tPct;
    const barL = Math.min(tPct, uPct), barW = Math.abs(tPct - uPct);
    return '<div class="rs-db-row">' +
      '<div class="rs-db-head"><b>' + PART_WORDS[p] + '</b><span class="rs-db-tag ' + tone + '">' + esc(tag) + '</span></div>' +
      '<div class="rs-db-track" aria-hidden="true">' +
        '<span class="rs-db-zero" style="left:' + zeroPct + '%"></span>' +
        (uVal != null ? '<span class="rs-db-seg ' + tone + '" style="left:' + barL.toFixed(1) + '%;width:' + barW.toFixed(1) + '%"></span>' : '') +
        (uVal != null ? '<span class="rs-db-dot usual" style="left:' + uPct.toFixed(1) + '%"></span>' : '') +
        '<span class="rs-db-dot today ' + tone + '" style="left:' + tPct.toFixed(1) + '%"></span>' +
      '</div>' +
      '<div class="rs-db-vals"><span>Today <b>' + signed(tVal) + '</b></span>' +
      (uVal != null ? '<span>Usual ' + signed(uVal) + '</span>' : '<span>No earlier rounds yet</span>') + '</div></div>';
  }).join('') : '<p class="muted small">Track at least 9 holes with putts to compare parts of your game.</p>';

  const axisHtml = hasToday
    ? '<div class="rs-db-axis" aria-hidden="true"><span style="left:0%">' + lo + '</span><span style="left:' + zeroPct + '%">Level</span><span style="left:100%">+' + hi + '</span></div>'
    : '';

  const practice = f.tracking ? onePracticeItem(factsAgainst(f, factsPair(entry, clubTotal), ref.hcp), unit, ref.words) : null;
  const practiceCard = practice
    ? '<section class="card rs-practice-card"><small class="rs-eyebrow">One thing to practise · from today’s round</small>' +
      '<h2>' + esc(practice.title) + '</h2><p>' + esc(practice.text) + '</p>' +
      '<button type="button" class="link rs-trend-link" data-go="stats/play-like">See your 20-round game profile' + icon('chevron') + '</button></section>'
    : '';

  const wx = weatherScoreEstimate(entry, f);
  const wxCard = wx
    ? '<section class="rs-wx-est"><small class="rs-eyebrow">Weather-adjusted score · estimate</small>' +
      '<p class="rs-wx-lead"><b>about ' + wx.adjusted + '</b> on a calm, mild day</p>' +
      '<p class="muted small">Recorded weather: ' + esc(wx.desc) + '. Your ' + f.total + ' in those conditions was worth about ' + plural(wx.delta, 'shot') + ' better.</p></section>'
    : '';

  root.innerHTML = '<div class="page round-page rs-page">' +
    renderSubBar('round/' + id, 'Round', 'Against your usual') +
    '<div class="page-body rs-body">' + sampleBadge(ctx) +
      '<header class="rs-sub-head"><h1 class="serif">Against your usual</h1>' +
      '<p class="muted small">' + (recentOthers.length
        ? 'Today beside your previous ' + plural(recentOthers.length, 'tracked round') + ', both against ' + esc(ref.words) + '.'
        : 'Your first tracked round against ' + esc(ref.words) + '. Earlier completed rounds will form your usual baseline.') + '</p>' +
        refSeg(f, id, 'Against') + '</header>' +
      '<section class="card rs-db-card">' +
        '<div class="rs-db-legend"><span><i class="leg-today"></i>Today</span><span><i class="leg-usual"></i>Your usual</span></div>' +
        dumbbellRows + axisHtml +
      '</section>' +
      practiceCard +
      wxCard +
      '<div class="rs-actions">' +
        '<button type="button" class="btn btn-main wide" data-go="rounds">Done</button>' +
      '</div>' +
    '</div></div>';

  bindCommonClicks(root, ctx, id, b => {
    if (!b.dataset.storyRef) return false;
    REF_STATE.set(id, b.dataset.storyRef); renderAgainstUsual(root, ctx, entry, f, others);
    root.querySelector('[data-story-ref="' + b.dataset.storyRef + '"]')?.focus({preventScroll: true});
    return true;
  });
}

export function renderRoundStory(root, ctx) {
  const {book, id, go, clubTotal, subview = null, holeNum = null, card = null} = ctx;
  root.dataset.page = 'round';
  const entry = book.byId(id);
  if (!entry) { go('rounds'); return; }
  // The release 3 pages read the 18-handicap facts (the story's own yardsticks come from againstHandicap()). 42.0.7 (item 16):
  // so does Against your usual, with the story's benchmark; ctx.ref (the Stats page's yardstick) is no longer read here.
  const f18 = roundFacts(entry, 'h18', clubTotal, ctx.sample ? entry.playingHandicap : undefined);
  f18.sample = !!ctx.sample;
  if (subview === 'story') { renderStoryCard(root, ctx, entry, f18, card || 1); return; }
  if (subview === 'holes') { renderHoleByHole(root, ctx, entry, f18); return; }
  if (subview === 'replay') { renderHoleShotReplay(root, ctx, entry, f18, holeNum || 1); return; }
  if (subview === 'usual') {
    const entryTime = entry.finishedAt ? new Date(entry.finishedAt).getTime() : Infinity;
    const others = book.entries()
      .filter(e => e.finishedAt && e.id !== id && e.source === entry.source && new Date(e.finishedAt).getTime() < entryTime)
      .sort((a, b) => new Date(a.finishedAt) - new Date(b.finishedAt));
    renderAgainstUsual(root, ctx, entry, f18, others);
    return;
  }
  renderRoundComplete(root, ctx, entry, f18);
}

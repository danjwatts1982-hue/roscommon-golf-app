// DECADE Golf-inspired Tee-Shot Safe Corridor & Shotgun Cone overlay.
// Computes the real trouble-to-trouble playable corridor at each tee club's landing
// distance from surveyed rings, OB boundaries, and OPW LiDAR tree crowns.
import {HOLES, distanceYards, onGreen, lieAt, greenEdgesOnLine} from './map.js?v=ux-r451317r1';
import {teePlan, boundaries, classify, offset, bearingOf, missSet, YD, Z80} from './teeplan.js?v=ux-r451317r1';
import {expected} from './facts.js?v=ux-r451317r1';
import {reviewedCrowns, approachBlocked} from './tree-clearance.js?v=ux-r451317r1';

const DANGER_LABELS = {
  out: 'OB',
  water: 'Water',
  trees: 'Trees',
  gorse: 'Gorse',
  sand: 'Bunker',
  blocked: 'Trees'
};

function pointStatus(holeNumber, h, p, lines, crowns) {
  const kind = classify(holeNumber, h, p, lines);
  if (kind === 'fairway' || kind === 'rough') {
    if (approachBlocked(h, crowns, p, h.green, kind)) return {safe: false, danger: 'blocked'};
    return {safe: true, danger: null, kind};
  }
  if (kind === 'wide') return {safe: false, danger: null, openEdge: true};
  return {safe: false, danger: kind};
}

// Scan left-to-right at a given distance along the bearing to find the widest
// trouble-to-trouble corridor containing (or closest to) the aim line.
function scanSlice(holeNumber, h, from, bearing, distM, lines, crowns) {
  const step = 2, maxAcross = 54;
  const samples = [];
  for (let a = -maxAcross; a <= maxAcross; a += step) {
    const pt = offset(h, from, bearing, distM, a);
    samples.push({a, pt, ...pointStatus(holeNumber, h, pt, lines, crowns)});
  }
  const runs = [];
  let start = -1;
  for (let i = 0; i < samples.length; i++) {
    if (samples[i].safe) {
      if (start < 0) start = i;
    } else if (start >= 0) {
      runs.push([start, i - 1]);
      start = -1;
    }
  }
  if (start >= 0) runs.push([start, samples.length - 1]);
  if (!runs.length) return null;

  // Prefer the safe run containing 0 (aim line), else nearest to 0 that is at least 12 m wide.
  const midIdx = Math.floor(samples.length / 2);
  let chosen = runs.find(([i0, i1]) => i0 <= midIdx && i1 >= midIdx);
  if (!chosen) {
    chosen = runs.slice().sort((r1, r2) => {
      const c1 = (r1[0] + r1[1]) / 2, c2 = (r2[0] + r2[1]) / 2;
      const w1 = r1[1] - r1[0], w2 = r2[1] - r2[0];
      return (Math.abs(c1 - midIdx) - w1 * 0.25) - (Math.abs(c2 - midIdx) - w2 * 0.25);
    })[0];
  }

  const [i0, i1] = chosen;
  const leftAcross = samples[i0].a, rightAcross = samples[i1].a;
  const leftBorder = i0 > 0 ? samples[i0 - 1] : null;
  const rightBorder = i1 + 1 < samples.length ? samples[i1 + 1] : null;
  return {
    distM,
    leftAcross,
    rightAcross,
    widthM: Math.max(4, rightAcross - leftAcross),
    leftPt: samples[i0].pt,
    rightPt: samples[i1].pt,
    midPt: offset(h, from, bearing, distM, (leftAcross + rightAcross) / 2),
    leftDanger: leftBorder?.danger || null,
    rightDanger: rightBorder?.danger || null,
    leftOpen: !leftBorder?.danger,
    rightOpen: !rightBorder?.danger
  };
}

// Compute lateral clear % under a normal dispersion of std-dev sigmaM around the aim line.
function clearPercent(holeNumber, h, from, bearing, distM, sigmaM, lines, crowns) {
  let weightSum = 0, clearSum = 0;
  for (let z = -2.2; z <= 2.201; z += 0.2) {
    const w = Math.exp(-0.5 * z * z);
    const pt = offset(h, from, bearing, distM, z * sigmaM);
    const st = pointStatus(holeNumber, h, pt, lines, crowns);
    weightSum += w;
    if (st.safe || st.openEdge) clearSum += w;
  }
  return Math.round((clearSum / (weightSum || 1)) * 100);
}

// 45.12.52: the one reading of the room a tee shot has where it finishes. The Caddie picks with it (teeplan.js teePlan) and
// the hole screen draws it, so the club, the colour and the picture can never disagree.
//   green  the whole pattern (8 shots in 10) fits between the trouble, both sides, and penalty shots are rare
//   amber  playable: a little wide, or fits but is aimed past one edge, or 1 shot in 10 finishes in water or out of bounds,
//          or it is wider than the gap but the gap is OPEN_YD or more (`open`: the published width that is enough for Driver)
//   red    it is too wide, or 2 or more in 10 finish in water or out of bounds
// spill: metres of the pattern past each edge that has trouble on it (0 or less: inside; null: that side is open).
export const OPEN_YD = 65;
export function shotRoom(number, from, centre, acrossM, penalty = 0, lines = boundaries(number), crowns = reviewedCrowns(HOLES[number])) {
  const h = HOLES[number], bearing = bearingOf(h, from, centre);
  const distM = Math.hypot((centre.x - from.x) * h.widthM, (centre.y - from.y) * h.heightM);
  const midSlice = scanSlice(number, h, from, bearing, distM, lines, crowns);
  // Z80 * 1.4 was used in teeplan.js for the 8-in-10 oval half-width (~1.79 sigma).
  const clearPct = clearPercent(number, h, from, bearing, distM, acrossM / 1.79, lines, crowns);
  const corridorWidthM = midSlice ? midSlice.widthM : 36, coneWidthM = acrossM * 2;
  const ratio = corridorWidthM / Math.max(12, coneWidthM);
  const spill = {left: midSlice?.leftDanger ? acrossM + midSlice.leftAcross : null, right: midSlice?.rightDanger ? acrossM - midSlice.rightAcross : null};
  let verdict = clearPct >= 82 && ratio >= 1.0 ? 'green' : clearPct >= 68 && ratio >= 0.78 ? 'amber' : 'red';
  if (verdict === 'green' && (Math.max(spill.left ?? 0, spill.right ?? 0) > 1.5 || penalty >= .05)) verdict = 'amber';
  const side = Math.min(midSlice?.leftDanger ? -midSlice.leftAcross : 99, midSlice?.rightDanger ? midSlice.rightAcross : 99);
  const open = corridorWidthM >= OPEN_YD * YD && side >= 20 * YD && verdict === 'red';
  if (open) verdict = 'amber';
  if (penalty >= .15) verdict = 'red';
  return {open: open && verdict === 'amber', bearing, distM, midSlice, clearPct, corridorWidthM, coneWidthM, spill, verdict};
}

export function computeDecadeTee({holeNumber, from, carries, selectedClub = null, unit = 'yd'}) {
  const h = HOLES[holeNumber];
  if (!h || !from || !carries?.length) return null;
  const plan = teePlan({hole: holeNumber, from, carries, club: selectedClub || undefined});
  if (!plan?.main) return null;
  return decadeFromPlan({holeNumber, from, plan, selectedClub, unit});
}

// 44.1 (item 1): the same corridor-vs-cone reading for a plan already worked out (the Caddie's own teePlan, or a par-3
// answer's club rows), so the new hole screen reads each club's room from the app's plan, not from a copy. rows: the rows
// to compare (default: the first three of plan.others, as computeDecadeTee always did).
export function decadeFromPlan({holeNumber, from, plan, selectedClub = null, unit = 'yd', rows = null, rowCache = null}) {
  const h = HOLES[holeNumber];
  if (!h || !from || !plan?.main) return null;
  const lines = boundaries(holeNumber);
  const crowns = reviewedCrowns(h);
  const toUnit = m => Math.round(unit === 'm' ? m : m / YD);
  const unitLabel = unit === 'm' ? 'm' : 'yd';

  const evaluateRow = row => {
    if (rowCache?.has(row)) return rowCache.get(row);
    const bearing = bearingOf(h, from, row.centre);
    const distM = Math.hypot((row.centre.x - from.x) * h.widthM, (row.centre.y - from.y) * h.heightM);
    const acrossM = Math.max(10, row.acrossM || distM * 0.11);
    const alongM = Math.max(12, row.alongM || distM * 0.08);
    const sigmaM = acrossM / 1.79;
    const {midSlice, clearPct, corridorWidthM, coneWidthM, spill, verdict, open} = shotRoom(holeNumber, from, row.centre, acrossM, row.penalty || 0, lines, crowns);
    const measured = {
      row, bearing, distM, acrossM, alongM, sigmaM, midSlice, clearPct, spill, open,
      corridorWidthM, coneWidthM, verdict,
      distText: toUnit(distM) + ' ' + unitLabel,
      corridorText: toUnit(corridorWidthM) + ' ' + unitLabel,
      coneText: toUnit(coneWidthM) + ' ' + unitLabel
    };
    rowCache?.set(row, measured);
    return measured;
  };

  const candidates = rows || (plan.others || [plan.main]).slice(0, 3);
  const evals = candidates.map(evaluateRow);
  const activeEval = evals.find(e => e.row.name === (selectedClub || plan.main.name)) || evals[0];
  const bestFit = evals.find(e => e.verdict === 'green')
    || evals.slice().sort((a, b) => b.clearPct - a.clearPct)[0];
  const {bearing, distM, acrossM, alongM, midSlice, clearPct, verdict, spill, open} = activeEval;

  // Build a smooth 5-slice corridor polygon spanning the landing depth zone.
  const depthFracs = [-0.75, -0.38, 0, 0.38, 0.75];
  const slices = depthFracs.map(f => {
    const depth = Math.max(35, distM + f * alongM);
    // shotRoom already scanned the centre. Close to the green the drawing
    // starts at 35 metres, which can differ from the actual shot distance.
    if (depth !== distM) return scanSlice(holeNumber, h, from, bearing, depth, lines, crowns);
    return midSlice && {...midSlice, leftPt:{...midSlice.leftPt}, rightPt:{...midSlice.rightPt}};
  }).filter(Boolean);

  const corridorPoly = slices.length >= 2
    ? [...slices.map(s => s.leftPt), ...slices.slice().reverse().map(s => s.rightPt)]
    : [];

  const leftDangerKind = midSlice?.leftDanger || slices.find(s => s.leftDanger)?.leftDanger || null;
  const rightDangerKind = midSlice?.rightDanger || slices.find(s => s.rightDanger)?.rightDanger || null;
  const leftDangerPts = leftDangerKind ? slices.filter(s => s.leftDanger).map(s => s.leftPt) : [];
  const rightDangerPts = rightDangerKind ? slices.filter(s => s.rightDanger).map(s => s.rightPt) : [];

  // Build oval points for the 8-in-10 shotgun landing zone.
  const ovalPts = [];
  for (let i = 0; i < 36; i++) {
    const theta = (i / 36) * Math.PI * 2;
    ovalPts.push(offset(h, from, bearing, distM + Math.sin(theta) * alongM, Math.cos(theta) * acrossM));
  }
  const leftTangent = offset(h, from, bearing, distM, -acrossM);
  const rightTangent = offset(h, from, bearing, distM, acrossM);

  // Compose DECADE corridor-vs-cone headline & one-line tee cue.
  const stepAlt = bestFit && bestFit !== activeEval ? bestFit.row.label : null;
  const verdictWord = verdict === 'green'
    ? 'Green light'
    : verdict === 'amber'
      ? (stepAlt ? `Tight · try ${stepAlt}` : 'Tight window')
      : (stepAlt ? `Step down to ${stepAlt}` : 'Step down');
  let biasText = 'Centre of corridor';
  if (rightDangerKind && !leftDangerKind) {
    biasText = `Open left · bias away from ${DANGER_LABELS[rightDangerKind].toLowerCase()}`;
  } else if (leftDangerKind && !rightDangerKind) {
    biasText = `Open right · bias away from ${DANGER_LABELS[leftDangerKind].toLowerCase()}`;
  } else if (leftDangerKind && rightDangerKind) {
    biasText = `${DANGER_LABELS[leftDangerKind]} left · ${DANGER_LABELS[rightDangerKind].toLowerCase()} right`;
  }

  return {
    holeNumber,
    from,
    centre: activeEval.row.centre,
    bearing,
    distM,
    acrossM,
    alongM,
    unitLabel,
    clubName: activeEval.row.name,
    clubLabel: activeEval.row.label,
    corridorWidthText: activeEval.corridorText,
    coneWidthText: activeEval.coneText,
    clearPct,
    verdict,
    spill,
    open,
    verdictWord,
    summaryLine: `${activeEval.corridorText} corridor vs ${activeEval.coneText} ${activeEval.row.label} cone · ${verdictWord}`,
    biasText: `${clearPct}% clear · ${biasText}`,
    corridorPoly,
    midSlice,
    leftDanger: leftDangerPts.length >= 2 ? {kind: leftDangerKind, label: DANGER_LABELS[leftDangerKind], pts: leftDangerPts} : null,
    rightDanger: rightDangerPts.length >= 2 ? {kind: rightDangerKind, label: DANGER_LABELS[rightDangerKind], pts: rightDangerPts} : null,
    cone: {from, leftTangent, rightTangent, ovalPts, centre: activeEval.row.centre},
    clubs: evals.map(e => ({
      name: e.row.name,
      label: e.row.label,
      distText: e.distText,
      corridorText: e.corridorText,
      clearPct: e.clearPct,
      verdict: e.verdict,
      active: e === activeEval
    }))
  };
}

// Release 1 "Glance": two skins for the two painters below. DARK is what this file always drew, kept verbatim
// for the photo and the 3D terrain. DAY is for the light Plan and follows the colour grammar: no red against green.
// Room to miss is petrol and dashed, trouble is rust and solid, the spread is gold, a caution is amber; the words
// are in the Caddie card. The width chip is a paper plate with ink words, like every plate on the plan.
const DECADE_FONT = '"Atkinson Hyperlegible Next", system-ui, sans-serif';
const DECADE_SKIN = {
  dark: {
    corridor: 'rgba(46, 204, 113, 0.20)', corridorEdge: 'rgba(166, 247, 199, 0.78)',
    wallGlow: 'rgba(232, 78, 66, 0.38)', wall: 'rgba(255, 118, 106, 0.94)',
    cone: ['rgba(250, 219, 118, 0.06)', 'rgba(250, 219, 118, 0.16)', 'rgba(250, 219, 118, 0.22)'], rays: 'rgba(255, 232, 152, 0.85)',
    oval: {green: 'rgba(255, 234, 150, 0.15)', amber: 'rgba(255, 186, 82, 0.18)', red: 'rgba(240, 96, 84, 0.18)'}, ovalEdge: '#fff3c4',
    bracket: 'rgba(210, 255, 228, 0.85)', tick: '#d9ffea',
    badge: {green: 'rgba(18, 92, 54, 0.90)', amber: 'rgba(146, 84, 14, 0.90)', red: 'rgba(156, 42, 34, 0.90)'},
    badgeInk: {green: '#f4fff8', amber: '#f4fff8', red: '#f4fff8'}, badgeEdge: 'rgba(255, 255, 255, 0.68)',
    spread: ['rgba(46, 204, 113, 0.22)', 'rgba(246, 185, 72, 0.22)', 'rgba(232, 78, 66, 0.24)'], spreadEdge: ['#a6f7c7', '#ffe09a', '#ffb0a8'],
    arrowUnder: 'rgba(16, 39, 29, 0.72)', arrow: '#ffe594', dotPin: '#ff9e96', dot: '#ffe594', dotEdge: '#142a20'
  },
  day: {
    corridor: 'rgba(0, 86, 110, 0.10)', corridorEdge: '#00566e',
    wallGlow: 'rgba(148, 53, 9, 0.20)', wall: '#943509',
    cone: ['rgba(232, 191, 77, 0.08)', 'rgba(232, 191, 77, 0.24)', 'rgba(232, 191, 77, 0.34)'], rays: 'rgba(111, 83, 17, 0.85)',
    oval: {green: 'rgba(232, 191, 77, 0.30)', amber: 'rgba(90, 46, 0, 0.14)', red: 'rgba(148, 53, 9, 0.16)'}, ovalEdge: '#6f5311',
    bracket: '#0f2d23', tick: '#0f2d23',
    // The width chip is a plain paper plate: its number has no word beside it on the map, so it carries no verdict
    // colour. Safe, tight or risky is said in words in the Caddie strip.
    badge: {green: '#fffdf6', amber: '#fffdf6', red: '#fffdf6'},
    badgeInk: {green: '#0f2d23', amber: '#0f2d23', red: '#0f2d23'}, badgeEdge: '#0d1815',
    spread: ['rgba(0, 86, 110, 0.14)', 'rgba(90, 46, 0, 0.14)', 'rgba(148, 53, 9, 0.16)'], spreadEdge: ['#00566e', '#5a2e00', '#943509'],
    arrowUnder: '#6f5311', arrow: '#e8bf4d', dotPin: '#fffdf6', dot: '#e8bf4d', dotEdge: '#0f2d23'
  }
};

export function drawDecadeTee(ctx, hole, proj, decade, {is3D = false, day = false} = {}) {
  if (!decade?.cone) return;
  const skin = day ? DECADE_SKIN.day : DECADE_SKIN.dark;
  const dpr = window.devicePixelRatio || 1;
  const cw = ctx.canvas.width / dpr, ch = ctx.canvas.height / dpr;
  const xy = pt => proj.xy(pt, is3D ? 0.25 : 0);
  const ok = p => p && Number.isFinite(p.x) && Number.isFinite(p.y);

  ctx.save();

  // 1. Trouble-to-trouble Emerald Safe Corridor across the landing depth zone.
  if (decade.corridorPoly?.length >= 4) {
    const pts = decade.corridorPoly.map(xy).filter(ok);
    if (pts.length >= 4) {
      ctx.beginPath();
      pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.fillStyle = skin.corridor;
      ctx.fill();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = skin.corridorEdge;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // 2. Red danger walls ONLY where real trouble (trees / OB / water / bunker) borders the corridor.
  const drawDangerWall = wall => {
    if (!wall?.pts?.length) return;
    const pts = wall.pts.map(xy).filter(ok);
    if (pts.length < 2) return;
    ctx.beginPath();
    pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = skin.wallGlow;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = skin.wall;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  };
  drawDangerWall(decade.leftDanger);
  drawDangerWall(decade.rightDanger);

  // 3. DECADE "Shotgun Cone" & 8-in-10 Dispersion Oval (controlled by Spread On/Off).
  if (decade.showSpread !== false) {
    const pTee = xy(decade.cone.from);
    const pLeft = xy(decade.cone.leftTangent);
    const pRight = xy(decade.cone.rightTangent);
    const pCentre = xy(decade.cone.centre);
    const ovalScreen = decade.cone.ovalPts.map(xy).filter(ok);

    if (ok(pTee) && ok(pLeft) && ok(pRight)) {
      const grad = ctx.createLinearGradient(pTee.x, pTee.y, pCentre.x, pCentre.y);
      grad.addColorStop(0, skin.cone[0]);
      grad.addColorStop(0.65, skin.cone[1]);
      grad.addColorStop(1, skin.cone[2]);
      ctx.beginPath();
      ctx.moveTo(pTee.x, pTee.y);
      ctx.lineTo(pLeft.x, pLeft.y);
      ctx.lineTo(pRight.x, pRight.y);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Crisp outer shotgun rays.
      ctx.beginPath();
      ctx.moveTo(pTee.x, pTee.y);
      ctx.lineTo(pLeft.x, pLeft.y);
      ctx.moveTo(pTee.x, pTee.y);
      ctx.lineTo(pRight.x, pRight.y);
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = skin.rays;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 4. 8-in-10 Shotgun Dispersion Oval at the landing distance.
    if (ovalScreen.length >= 8) {
      ctx.beginPath();
      ovalScreen.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.fillStyle = decade.verdict === 'green'
        ? skin.oval.green
        : decade.verdict === 'amber'
          ? skin.oval.amber
          : skin.oval.red;
      ctx.fill();
      ctx.strokeStyle = skin.ovalEdge;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }

  // 5. Crisp Corridor Width Bracket + compact pill across the landing band.
  if (decade.midSlice) {
    const sL = xy(decade.midSlice.leftPt), sR = xy(decade.midSlice.rightPt);
    if (ok(sL) && ok(sR) && Math.hypot(sR.x - sL.x, sR.y - sL.y) >= 24) {
      ctx.beginPath();
      ctx.moveTo(sL.x, sL.y);
      ctx.lineTo(sR.x, sR.y);
      ctx.strokeStyle = skin.bracket;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // End ticks on the corridor bracket.
      for (const end of [sL, sR]) {
        ctx.beginPath();
        ctx.arc(end.x, end.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = skin.tick;
        ctx.fill();
      }

      const mx = (sL.x + sR.x) / 2, my = Math.min(sL.y, sR.y) - 21;
      const verdict = decade.verdict === 'green' || decade.verdict === 'amber' ? decade.verdict : 'red';
      const badgeColor = skin.badge[verdict];
      // Compact width chip only; full corridor vs cone copy lives in the DECADE drawer.
      const label = decade.corridorWidthText;
      // 14 px is the floor for anything written on the map; the chip grows from 18 to 24 px to hold it.
      ctx.font = '700 14px ' + DECADE_FONT;
      const tw = Math.max(44, ctx.measureText(label).width + 16);
      const bx = Math.max(10, Math.min(cw - tw - 10, mx - tw / 2));
      const by = Math.max(46, Math.min(ch - 140, my - 12));
      ctx.fillStyle = badgeColor;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 24, day ? 8 : 12);
      ctx.fill();
      ctx.strokeStyle = skin.badgeEdge;
      ctx.lineWidth = day ? 1.5 : 1;
      ctx.stroke();
      ctx.fillStyle = skin.badgeInk[verdict];
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + tw / 2, by + 12.5);
    }
  }

  ctx.restore();
}

// ---- DECADE Approach Target Selection Matrix (non-tee shots into the green) ----
function approachSpread(club, distYd, lie) {
  const lieScale = lie === 'sand' ? 1.28 : lie === 'rough' ? 1.18 : 1.0;
  const carry = club?.carryYd || distYd;
  const saBase = club?.carry8in10
    ? ((club.carry8in10[1] - club.carry8in10[0]) / 2 / Z80) * YD
    : distYd * 0.055 * YD;
  const scBase = ((club?.side8in10 ?? carry * 0.085) / Z80) * YD;
  // Scale dispersion cleanly when hitting a partial/shorter shot than full club carry.
  const ratio = Math.max(0.45, Math.min(1.15, distYd / Math.max(40, carry)));
  return {
    sa: Math.max(2.6, saBase * ratio * lieScale),
    sc: Math.max(2.8, scBase * ratio * lieScale)
  };
}

function evalApproachTarget(holeNumber, h, from, pinPt, target, bearing, sa, sc, lines, crowns, maxReachM = Infinity) {
  // 42.0.9 (item 1): every target compared here is scored on the hole's one fixed set of misses (teeplan.js missSet, 160 of
  // them for this matrix), never on misses drawn from the target's position.
  const N = 160, misses = missSet(holeNumber, N);
  const rawTargetM = Math.hypot((target.x - from.x) * h.widthM, (target.y - from.y) * h.heightM);
  const tBearing = bearingOf(h, from, target);
  const actualLandM = Number.isFinite(maxReachM) ? Math.min(rawTargetM, maxReachM) : rawTargetM;
  const shortOfTarget = actualLandM < rawTargetM - 0.5;
  const landPoint = shortOfTarget ? offset(h, from, tBearing, actualLandM, 0) : target;
  let gir = 0, water = 0, sand = 0, out = 0, trees = 0, strokes = 0;

  for (let i = 0; i < N; i++) {
    const da = misses[2 * i] * sa;
    const dc = misses[2 * i + 1] * sc;
    const stop = offset(h, from, tBearing, Math.max(2, actualLandM + da), dc);
    const dPinYd = distanceYards(holeNumber, stop, pinPt);
    if (onGreen(holeNumber, stop)) {
      gir++;
      strokes += expected('green', dPinYd * 3);
      continue;
    }
    const kind = classify(holeNumber, h, stop, lines);
    if (kind === 'water') {
      water++;
      strokes += 1 + expected('rough', Math.max(12, dPinYd));
    } else if (kind === 'out') {
      out++;
      strokes += 1.6 + expected('rough', Math.max(25, dPinYd));
    } else if (kind === 'sand') {
      sand++;
      strokes += expected('sand', Math.max(8, dPinYd));
    } else if (kind === 'trees' || kind === 'gorse' || approachBlocked(h, crowns, stop, pinPt, kind)) {
      trees++;
      strokes += expected('recovery', Math.max(15, dPinYd));
    } else {
      // Short-sided rough penalty: missing very close to a tucked edge leaves a trickier chip.
      strokes += expected('rough', Math.max(6, dPinYd));
    }
  }
  const hazard = water + sand + out + trees;
  return {
    point: landPoint,
    aimedAt: target,
    shortOfTarget,
    shortByYd: shortOfTarget ? Math.max(1, Math.round((rawTargetM - actualLandM) / YD)) : 0,
    girPct: Math.round((gir / N) * 100),
    hazardPct: Math.round((hazard / N) * 100),
    waterPct: Math.round((water / N) * 100),
    sandPct: Math.round((sand / N) * 100),
    score: 1 + strokes / N
  };
}

export function computeDecadeApproach({holeNumber, from, pin = null, carries = [], mode = 'decade', unit = 'yd', playsYd = null, recommendedClub = null, advice = null, lie = null}) {
  const h = HOLES[holeNumber];
  if (!h || !from || onGreen(holeNumber, from)) return null;
  const pinPt = pin || h.green;
  const distYd = distanceYards(holeNumber, from, pinPt);
  if (!(distYd >= 18 && distYd <= 245)) return null;

  const fromLie = lie || lieAt(holeNumber, from) || 'fairway';
  const isDriverClub = c => c?.id === 'driver'
    || /^driver$|^1w$/i.test(String(c?.name || '').trim())
    || (c?.aliases || []).some(a => /^driver$|^1w$/i.test(String(a).trim()))
    || (c?.group === 'Woods' && /\bdriver\b/i.test(String(c?.label || c?.name || '')));
  const usable = (carries || []).filter(c => c.carryYd > 0);
  const nonDriver = fromLie === 'tee' ? usable : usable.filter(c => !isDriverClub(c));
  const pool = nonDriver.length ? nonDriver : usable;
  const effectiveYd = Number.isFinite(playsYd) && playsYd > 0 ? playsYd : distYd;
  const kFactor = advice && Number.isFinite(advice.k)
    ? Math.max(0.5, 1 + advice.k)
    : (distYd > 0 && effectiveYd > 0 ? Math.max(0.5, effectiveYd / distYd) : 1);
  const syncedClubName = recommendedClub || (advice && !advice.silent && advice.kind !== 'tee' ? advice.club?.name : null);
  const exactPick = syncedClubName ? (pool.find(c => c.name === syncedClubName || c.label === syncedClubName) || usable.find(c => c.name === syncedClubName || c.label === syncedClubName)) : null;
  const clubReach = c => (Number.isFinite(c?.playingTotalYd) && c.playingTotalYd > 0) ? c.playingTotalYd : Number(c?.totalSoftYd ?? c?.carryYd ?? 0);
  const reachClubs = pool.filter(c => clubReach(c) >= effectiveYd).sort((a, b) => clubReach(a) - clubReach(b));
  const club = exactPick
    || reachClubs[0]
    || (pool.length ? pool.slice().sort((a, b) => Math.abs(clubReach(a) - effectiveYd) - Math.abs(clubReach(b) - effectiveYd))[0] : null);
  const clubNominalYd = club ? clubReach(club) : 0;
  const maxReachM = clubNominalYd > 0 ? (clubNominalYd / kFactor) * YD : Infinity;
  const {sa, sc} = approachSpread(club, Math.min(effectiveYd, clubNominalYd > 0 ? clubNominalYd : effectiveYd), fromLie);
  const lines = boundaries(holeNumber);
  const crowns = reviewedCrowns(h);
  const bearing = bearingOf(h, from, pinPt);

  const pinEval = evalApproachTarget(holeNumber, h, from, pinPt, pinPt, bearing, sa, sc, lines, crowns, maxReachM);
  const syncedAdvice = advice && !advice.silent && advice.kind !== 'tee' && advice.centre ? advice : null;
  let best = pinEval;
  if (syncedAdvice) {
    const advEval = evalApproachTarget(holeNumber, h, from, pinPt, syncedAdvice.centre, bearing, sa, sc, lines, crowns, maxReachM);
    const advShort = Boolean(syncedAdvice.shortOfGreen || advEval.shortOfTarget);
    const advDistM = Math.hypot((syncedAdvice.centre.x - from.x) * h.widthM, (syncedAdvice.centre.y - from.y) * h.heightM);
    const pinDistM = Math.hypot((pinPt.x - from.x) * h.widthM, (pinPt.y - from.y) * h.heightM);
    best = {
      ...advEval,
      point: syncedAdvice.centre,
      shortOfTarget: advShort,
      shortByYd: advShort ? Math.max(advEval.shortByYd || 0, Math.max(1, Math.round((pinDistM - advDistM) / YD))) : 0,
      girPct: Number.isFinite(syncedAdvice.greenPct) ? syncedAdvice.greenPct : advEval.girPct,
      hazardPct: Number.isFinite(syncedAdvice.hazardPct) ? syncedAdvice.hazardPct : advEval.hazardPct,
      waterPct: Number.isFinite(syncedAdvice.waterPct) ? syncedAdvice.waterPct : advEval.waterPct,
      sandPct: Number.isFinite(syncedAdvice.sandPct) ? syncedAdvice.sandPct : advEval.sandPct,
      score: Number.isFinite(syncedAdvice.score) ? syncedAdvice.score : advEval.score
    };
  } else {
    // Build candidate aim targets: pin, green centre, and a grid across the putting surface.
    const candidates = [pinPt, h.green];
    const baseM = Math.hypot((h.green.x - from.x) * h.widthM, (h.green.y - from.y) * h.heightM);
    const gBearing = bearingOf(h, from, h.green);
    for (let da = -10; da <= 10; da += 5) {
      for (let dc = -9; dc <= 9; dc += 4.5) {
        if (da === 0 && dc === 0) continue;
        const cand = offset(h, from, gBearing, Math.max(10, baseM + da), dc);
        if (onGreen(holeNumber, cand)) candidates.push(cand);
      }
    }
    for (let i = 1; i < candidates.length; i++) {
      const ev = evalApproachTarget(holeNumber, h, from, pinPt, candidates[i], bearing, sa, sc, lines, crowns, maxReachM);
      if (ev.score < best.score - 0.008) best = ev;
    }
  }

  // Offset of DECADE smart target relative to the pin in the golfer's approach frame.
  const dxM = (best.point.x - pinPt.x) * h.widthM;
  const dyM = -(best.point.y - pinPt.y) * h.heightM;
  const alongOffM = dxM * Math.sin(bearing) + dyM * Math.cos(bearing);
  const acrossOffM = dxM * Math.cos(bearing) - dyM * Math.sin(bearing);
  const offsetM = Math.hypot(alongOffM, acrossOffM);
  const offsetFt = Math.round(offsetM / 0.3048);
  const offsetUnit = unit === 'm' ? `${Math.round(offsetM)} m` : `${offsetFt} ft`;

  const activeMode = mode === 'pin' ? 'pin' : 'decade';
  const activeEval = activeMode === 'pin' ? pinEval : best;
  const smartShort = !!best.shortOfTarget;
  const pinShort = !!pinEval.shortOfTarget;
  const activeShort = activeMode === 'pin' ? pinShort : smartShort;
  const greenEdges = greenEdgesOnLine(h.rings?.green || [], from, pinPt);
  const frontPt = greenEdges?.front || pinPt;
  const frontDistM = Math.hypot((frontPt.x - from.x) * h.widthM, (frontPt.y - from.y) * h.heightM);
  const landDistM = Math.hypot((activeEval.point.x - from.x) * h.widthM, (activeEval.point.y - from.y) * h.heightM);
  const activeOnGreen = onGreen(holeNumber, activeEval.point);
  const shortOfFrontYd = !activeOnGreen && frontDistM - landDistM > 0.5 * YD ? Math.max(1, Math.round((frontDistM - landDistM) / YD)) : 0;
  const smartLandM = Math.hypot((best.point.x - from.x) * h.widthM, (best.point.y - from.y) * h.heightM);
  const smartShortFront = !onGreen(holeNumber, best.point) && frontDistM - smartLandM > 0.5 * YD;
  const shortRef = shortOfFrontYd > 0 ? 'front' : (activeMode === 'pin' ? 'pin' : (pin ? 'pin' : 'centre'));
  const displayShortByYd = shortOfFrontYd > 0 ? shortOfFrontYd : (activeEval.shortByYd || 0);

  // Traffic-light verdict for approach shot (computed before wording so dot and text always agree).
  const verdict = activeShort
    ? (activeEval.hazardPct > 18 ? 'red' : 'amber')
    : distYd <= 125 && fromLie === 'fairway' && pinEval.hazardPct <= 8
      ? 'green'
      : distYd <= 175 && fromLie !== 'sand' && pinEval.hazardPct <= 18
        ? 'amber'
        : 'red';
  const verdictWord = verdict === 'green'
    ? 'Safe'
    : verdict === 'amber'
      ? 'Careful'
      : 'Play safe';

  const fbWord = Math.abs(alongOffM) >= 2.1 ? (alongOffM > 0 ? 'long' : 'short') : '';
  const lrWord = Math.abs(acrossOffM) >= 1.8 ? (acrossOffM > 0 ? 'right' : 'left') : '';
  const dirWord = [fbWord, lrWord].filter(Boolean).join('-');
  const sharedAimLabel = !pin && syncedAdvice?.aimText
    ? syncedAdvice.aimText
      .replace(/\bof the green\b/i, 'of green')
      .replace(/^Centre of green$/i, 'Centre green')
      .replace(/^Short of the front edge$/i, 'Short of front edge')
    : '';
  const offsetPhrase = smartShort
    ? (smartShortFront ? 'Short of front edge' : (pin ? 'Short of pin' : 'Short of centre'))
    : offsetFt < 4 || !dirWord
      ? (pin ? 'At pin' : (sharedAimLabel || 'Centre green'))
      : (sharedAimLabel || `Aim ${offsetUnit} ${dirWord} of ${pin ? 'pin' : 'centre'}`);

  const activeBearing = bearingOf(h, from, activeEval.point);
  const activeM = Math.hypot((activeEval.point.x - from.x) * h.widthM, (activeEval.point.y - from.y) * h.heightM);
  // 8-in-10 2D ellipse radii (~1.794 sigma), matching caddie.js when synced.
  const alongR = activeMode === 'decade' && syncedAdvice?.alongM > 0 ? syncedAdvice.alongM : sa * 1.794;
  const acrossR = activeMode === 'decade' && syncedAdvice?.acrossM > 0 ? syncedAdvice.acrossM : sc * 1.794;
  const ovalPts = [];
  for (let i = 0; i < 36; i++) {
    const theta = (i / 36) * Math.PI * 2;
    ovalPts.push(offset(h, from, activeBearing, activeM + Math.sin(theta) * alongR, Math.cos(theta) * acrossR));
  }

  const avoidedParts = [];
  if (pinEval.waterPct > best.waterPct + 2) avoidedParts.push('water');
  if (pinEval.sandPct > best.sandPct + 2) avoidedParts.push('bunker');
  const savedStrokes = Math.max(0, pinEval.score - best.score);
  const pinLead = pinShort ? 'Short of pin' : 'At pin';
  const riskNote = activeMode === 'pin'
    ? `${pinLead} · ${pinEval.girPct}% green · ${pinEval.hazardPct}% trouble` + (savedStrokes >= 0.04 ? ` (+${savedStrokes.toFixed(2)} strokes risk)` : '')
    : `${best.girPct}% green · ${best.hazardPct}% trouble`
      + (pinEval.hazardPct > best.hazardPct + 2 ? ` (vs ${pinEval.hazardPct}% at pin)` : '')
      + (avoidedParts.length ? ` · avoids ${avoidedParts.join(' & ')}` : '');

  const mapPill = activeMode === 'pin'
    ? `${pinLead} · ${pinEval.girPct}% green · ${pinEval.hazardPct}% trouble`
    : (smartShort || offsetFt < 4 || !dirWord || sharedAimLabel
      ? `Smart aim · ${offsetPhrase} · ${best.girPct}% green`
      : `Smart aim · ${offsetUnit} ${dirWord} · ${best.girPct}% green`);

  return {
    holeNumber,
    from,
    pin: pinPt,
    centre: activeEval.point,
    smartPoint: best.point,
    activeMode,
    shortOfGreen: activeShort,
    shortByYd: displayShortByYd,
    shortOfFrontYd,
    shortRef,
    verdict,
    verdictWord,
    clubLabel: club?.label || club?.name || 'Approach',
    summaryLine: activeMode === 'pin'
      ? `${verdictWord} · ${pinLead} · ${pinEval.hazardPct}% trouble`
      : `${verdictWord} · ${offsetPhrase}`,
    biasText: riskNote,
    mapPill,
    ovalPts,
    offsetFt,
    decadeStats: {
      girPct: best.girPct,
      hazardPct: best.hazardPct,
      verdict: smartShort ? (best.hazardPct > 18 ? 'red' : 'amber') : (best.hazardPct <= 8 ? 'green' : best.hazardPct <= 16 ? 'amber' : 'red')
    },
    pinStats: {
      girPct: pinEval.girPct,
      hazardPct: pinEval.hazardPct,
      verdict: pinShort ? (pinEval.hazardPct > 18 ? 'red' : 'amber') : (pinEval.hazardPct <= 8 ? 'green' : pinEval.hazardPct <= 16 ? 'amber' : 'red')
    }
  };
}

export function drawDecadeApproach(ctx, hole, proj, approach, {is3D = false, day = false} = {}) {
  if (!approach?.ovalPts?.length) return;
  const skin = day ? DECADE_SKIN.day : DECADE_SKIN.dark;
  const dpr = window.devicePixelRatio || 1;
  const cw = ctx.canvas.width / dpr, ch = ctx.canvas.height / dpr;
  const xy = pt => proj.xy(pt, is3D ? 0.25 : 0);
  const ok = p => p && Number.isFinite(p.x) && Number.isFinite(p.y);

  const ovalScreen = approach.ovalPts.map(xy).filter(ok);
  const pTarget = xy(approach.centre);
  const pPin = xy(approach.pin);
  if (ovalScreen.length < 8 || !ok(pTarget)) return;

  ctx.save();

  // 1. Color-coded 8-in-10 Approach Dispersion Oval (controlled by Spread On/Off).
  if (approach.showSpread !== false) {
    const activeHaz = approach.activeMode === 'pin' ? approach.pinStats.hazardPct : approach.decadeStats.hazardPct;
    const band = activeHaz <= 8 ? 0 : activeHaz <= 16 ? 1 : 2;
    const fillCol = skin.spread[band];
    const strokeCol = skin.spreadEdge[band];

    ctx.beginPath();
    ovalScreen.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.closePath();
    ctx.fillStyle = fillCol;
    ctx.fill();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 2. Pin -> DECADE smart target offset arrow (when aiming off the pin).
  if (approach.activeMode === 'decade' && ok(pPin) && Math.hypot(pTarget.x - pPin.x, pTarget.y - pPin.y) >= 10) {
    ctx.beginPath();
    ctx.moveTo(pPin.x, pPin.y);
    ctx.lineTo(pTarget.x, pTarget.y);
    ctx.strokeStyle = skin.arrowUnder;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = skin.arrow;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 3. Target bullseye dot (no floating map pill over the flagstick — the unified Caddie card shows exact GIR/hazard %).
  ctx.beginPath();
  ctx.arc(pTarget.x, pTarget.y, 5, 0, Math.PI * 2);
  ctx.fillStyle = approach.activeMode === 'pin' ? skin.dotPin : skin.dot;
  ctx.fill();
  ctx.strokeStyle = skin.dotEdge;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.restore();
}

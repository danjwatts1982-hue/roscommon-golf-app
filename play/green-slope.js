// Animated green-slope heatmap, downhill grid beads, 3D rotatable turf slice,
// and Front->Pin->Back elevation cross-section for putting greens.
// Reads either a future high-resolution green DEM (e.g. 0.5 m iPhone Pro LiDAR)
// or the existing OPW/GSI 2011 LiDAR elevation grid from dist/survey/hole-*.js.

const surfaceCache = new Map();

function normalizeDem(survey) {
  if (survey?.greenDem?.rows?.length) {
    const d = survey.greenDem;
    return {
      rows: d.rows,
      originS: d.originS,
      originT: d.originT,
      stepM: d.stepM || 0.5,
      unitM: d.unitM ?? 1,
      label: d.label || `LiDAR green scan (${d.stepM || 0.5} m)`
    };
  }
  if (survey?.rows?.length) {
    return {
      rows: survey.rows,
      originS: survey.gridStartAlong ?? -20,
      originT: survey.gridStartRight ?? -40,
      stepM: survey.gridStep ?? 4,
      unitM: 0.1,
      label: 'OPW LiDAR (4 m)'
    };
  }
  return null;
}

// Smooth bilinear elevation sample in metres.
function sampleZ(dem, s, t) {
  const r = (s - dem.originS) / dem.stepM;
  const c = (t - dem.originT) / dem.stepM;
  const r0 = Math.floor(r), c0 = Math.floor(c);
  if (r0 < 0 || c0 < 0 || r0 + 1 >= dem.rows.length || c0 + 1 >= dem.rows[0].length) return null;
  const fr = r - r0, fc = c - c0;
  const z00 = dem.rows[r0][c0], z10 = dem.rows[r0 + 1][c0];
  const z01 = dem.rows[r0][c0 + 1], z11 = dem.rows[r0 + 1][c0 + 1];
  if (![z00, z10, z01, z11].every(Number.isFinite)) return null;
  const a = z00 + (z10 - z00) * fr;
  const b = z01 + (z11 - z01) * fr;
  return (a + (b - a) * fc) * dem.unitM;
}

// Smooth local downhill gradient in (along s, right t) metres/metre.
function downhillAt(dem, s, t) {
  const eps = Math.max(0.5, dem.stepM * 0.65);
  const sPlus = sampleZ(dem, s + eps, t), sMinus = sampleZ(dem, s - eps, t);
  const tPlus = sampleZ(dem, s, t + eps), tMinus = sampleZ(dem, s, t - eps);
  if (sPlus == null || sMinus == null || tPlus == null || tMinus == null) return null;
  const dzds = (sPlus - sMinus) / (2 * eps);
  const dzdt = (tPlus - tMinus) / (2 * eps);
  return {ds: -dzds, dt: -dzdt, pct: Math.hypot(dzds, dzdt) * 100};
}

function pointInRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-12) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

// Release 1 "Glance": text drawn here is 14 px or more, in the interface face.
const SLOPE_FONT = '"Atkinson Hyperlegible Next", system-ui, sans-serif';
// On the light Plan the green is drawn with the daylight skin: no red against green. Slope is a single ramp from
// light (flat) to dark (steep) with the percentage written on it; the good miss is petrol with a tick, the side to
// avoid is rust with a cross. Over the photo the older colours stay as they were.
function daySlopeColor(pct) {
  if (pct < 1.0) return 'rgba(255, 253, 246, 0.30)';
  if (pct < 2.2) return 'rgba(255, 253, 246, 0)';
  if (pct < 3.5) return 'rgba(15, 45, 35, 0.22)';
  return 'rgba(15, 45, 35, 0.42)';
}
// A tick or a cross drawn as strokes: neither glyph is in the interface face, and a fallback font draws them
// differently on every phone.
function drawSign(ctx, x, y, cross, colour, size = 5) {
  ctx.save();
  ctx.beginPath();
  if (cross) { ctx.moveTo(x - size * .8, y - size * .8); ctx.lineTo(x + size * .8, y + size * .8); ctx.moveTo(x + size * .8, y - size * .8); ctx.lineTo(x - size * .8, y + size * .8); }
  else { ctx.moveTo(x - size, y + size * .1); ctx.lineTo(x - size * .3, y + size * .8); ctx.lineTo(x + size, y - size * .7); }
  ctx.setLineDash([]); ctx.strokeStyle = colour; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}

function slopeRgb(pct) {
  if (pct < 1.0) return [74, 210, 149];
  if (pct < 2.2) return [246, 204, 72];
  if (pct < 3.5) return [244, 134, 48];
  return [232, 78, 66];
}

function slopeColor(pct, alpha) {
  const [r, g, b] = slopeRgb(pct);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function beadColor(pct) {
  if (pct < 1.0) return '#e9fff4';
  if (pct < 2.2) return '#fff3b0';
  if (pct < 3.5) return '#ffc266';
  return '#ff8a7a';
}

export async function loadGreenSlope(holeNumber, holeData) {
  if (surfaceCache.has(holeNumber)) return surfaceCache.get(holeNumber);
  const promise = (async () => {
    try {
      const url = holeNumber === 1
        ? '../survey/hole-1.js?v=ux-r451290r1'
        : `../survey/hole-${holeNumber}.js?v=ux-r451290r1`;
      const mod = await import(url);
      const survey = mod.default;
      const dem = normalizeDem(survey);
      if (!dem || !holeData?.rings?.green?.[0]?.length) return null;
      return buildGreenMesh(dem, holeData);
    } catch {
      return null;
    }
  })();
  surfaceCache.set(holeNumber, promise);
  return promise;
}

function buildGreenMesh(dem, hole) {
  const ring = hole.rings.green[0];
  const toNorm = (s, t) => ({
    x: 0.5 + (t - hole.source.mid) / hole.widthM,
    y: (hole.source.top - s) / hole.heightM
  });
  const toST = (x, y) => [
    hole.source.top - y * hole.heightM,
    (x - 0.5) * hole.widthM + hole.source.mid
  ];

  const stPts = ring.map(([x, y]) => toST(x, y));
  const sMin = Math.floor(Math.min(...stPts.map(p => p[0])) - 2);
  const sMax = Math.ceil(Math.max(...stPts.map(p => p[0])) + 2);
  const tMin = Math.floor(Math.min(...stPts.map(p => p[1])) - 2);
  const tMax = Math.ceil(Math.max(...stPts.map(p => p[1])) + 2);

  const [centreS, centreT] = toST(hole.green.x, hole.green.y);
  const zCentre = sampleZ(dem, centreS, centreT) ?? 0;

  let zMin = Infinity, zMax = -Infinity;
  let highPt = null, lowPt = null;
  let sumDs = 0, sumDt = 0, sampleCount = 0;

  // Fine heatmap & 3D relief cells (1.2 m) inside the green.
  const heatStep = 1.2;
  const heatCells = [];
  for (let s = sMin; s < sMax; s += heatStep) {
    for (let t = tMin; t < tMax; t += heatStep) {
      const sMid = s + heatStep * 0.5, tMid = t + heatStep * 0.5;
      const center = toNorm(sMid, tMid);
      if (!pointInRing(center.x, center.y, ring)) continue;
      const g = downhillAt(dem, sMid, tMid);
      const z0 = sampleZ(dem, s, t), z1 = sampleZ(dem, s, t + heatStep);
      const z2 = sampleZ(dem, s + heatStep, t + heatStep), z3 = sampleZ(dem, s + heatStep, t);
      const zm = sampleZ(dem, sMid, tMid);
      if (!g || ![z0, z1, z2, z3, zm].every(Number.isFinite)) continue;
      const relM = zm - zCentre;
      if (relM > zMax) { zMax = relM; highPt = {s: sMid, t: tMid, z: relM}; }
      if (relM < zMin) { zMin = relM; lowPt = {s: sMid, t: tMid, z: relM}; }
      sumDs += g.ds; sumDt += g.dt; sampleCount++;
      heatCells.push({
        corners: [
          toNorm(s, t), toNorm(s, t + heatStep),
          toNorm(s + heatStep, t + heatStep), toNorm(s + heatStep, t)
        ],
        st3d: [
          {s, t, z: z0 - zCentre},
          {s, t: t + heatStep, z: z1 - zCentre},
          {s: s + heatStep, t: t + heatStep, z: z2 - zCentre},
          {s: s + heatStep, t, z: z3 - zCentre}
        ],
        sMid, tMid, zMid: relM,
        ds: g.ds, dt: g.dt,
        pct: g.pct
      });
    }
  }

  // Perimeter ring with exact 3D heights for the cutaway soil skirt.
  const rim3d = stPts.map(([s, t]) => ({
    s, t, z: (sampleZ(dem, s, t) ?? zCentre) - zCentre
  }));

  // StrackaLine-style grid segments with downhill bead speed along each line.
  const gridStep = dem.stepM <= 1 ? 1.5 : 2.5;
  const sStart = Math.floor(sMin / gridStep) * gridStep;
  const tStart = Math.floor(tMin / gridStep) * gridStep;
  const segments = [];

  function pushSegment(sA, tA, sB, tB, axis) {
    const sMid = (sA + sB) * 0.5, tMid = (tA + tB) * 0.5;
    const mid = toNorm(sMid, tMid);
    if (!pointInRing(mid.x, mid.y, ring)) return;
    const g = downhillAt(dem, sMid, tMid);
    const zA = sampleZ(dem, sA, tA), zB = sampleZ(dem, sB, tB);
    if (!g || zA == null || zB == null) return;
    const comp = axis === 's' ? g.ds : g.dt;
    const forward = comp >= 0;
    const a = forward ? toNorm(sA, tA) : toNorm(sB, tB);
    const b = forward ? toNorm(sB, tB) : toNorm(sA, tA);
    const a3d = forward ? {s: sA, t: tA, z: zA - zCentre} : {s: sB, t: tB, z: zB - zCentre};
    const b3d = forward ? {s: sB, t: tB, z: zB - zCentre} : {s: sA, t: tA, z: zA - zCentre};
    segments.push({
      a, b, a3d, b3d,
      slopeAlong: Math.abs(comp) * 100,
      pct: g.pct,
      phase: ((sMid * 0.37 + tMid * 0.61) % 1 + 1) % 1
    });
  }

  for (let s = sStart; s <= sMax; s += gridStep) {
    for (let t = tStart; t < tMax; t += gridStep) pushSegment(s, t, s, t + gridStep, 't');
  }
  for (let t = tStart; t <= tMax; t += gridStep) {
    for (let s = sStart; s < sMax; s += gridStep) pushSegment(s, t, s + gridStep, t, 's');
  }

  // Pick up to 3 clean Tour-book style % slope callouts well inside the green (skip steep pond-edge rim).
  const callouts = [];
  const innerCandidates = heatCells.filter(c => {
    if (c.pct < 0.9 || c.pct > 6.5) return false;
    // Ensure all 4 points ~2.2 m around the cell are still inside the green ring.
    const rM = 2.2;
    return [[rM, 0], [-rM, 0], [0, rM], [0, -rM]].every(([ds, dt]) => {
      const p = toNorm(c.sMid + ds, c.tMid + dt);
      return pointInRing(p.x, p.y, ring);
    });
  }).slice().sort((a, b) => b.pct - a.pct);
  for (const c of innerCandidates) {
    if (callouts.length >= 3) break;
    if (callouts.every(prev => Math.hypot(prev.sMid - c.sMid, prev.tMid - c.tMid) >= 7.5)) {
      callouts.push({pt: toNorm(c.sMid, c.tMid), sMid: c.sMid, tMid: c.tMid, pct: c.pct});
    }
  }

  // Macro tilt wording (e.g. "Falls back-right to front-left").
  let tiltSummary = 'Mostly level';
  if (sampleCount > 0) {
    const avgDs = sumDs / sampleCount, avgDt = sumDt / sampleCount;
    const avgPct = Math.hypot(avgDs, avgDt) * 100;
    if (avgPct >= 0.4) {
      const fb = avgDs > 0.004 ? 'back' : avgDs < -0.004 ? 'front' : '';
      const lr = avgDt > 0.004 ? 'right' : avgDt < -0.004 ? 'left' : '';
      const dir = [fb, lr].filter(Boolean).join('-');
      tiltSummary = dir ? `Falls toward ${dir} (${avgPct.toFixed(1)}% avg)` : `Avg slope ${avgPct.toFixed(1)}%`;
    }
  }

  return {
    label: dem.label,
    dem,
    zCentre,
    zMin: Number.isFinite(zMin) ? zMin : -0.3,
    zMax: Number.isFinite(zMax) ? zMax : 0.3,
    centreS, centreT,
    spanM: Math.max(18, sMax - sMin, tMax - tMin),
    highPt, lowPt,
    tiltSummary,
    ring,
    rim3d,
    heatCells,
    segments,
    callouts,
    toST,
    toNorm,
    sampleRelZ(s, t) {
      const z = sampleZ(dem, s, t);
      return z == null ? 0 : z - zCentre;
    }
  };
}

function minDistToRingsM(s, t, rings, toST) {
  let best = Infinity;
  for (const ring of rings || []) {
    for (const [rx, ry] of ring) {
      const [rs, rt] = toST(rx, ry);
      const d = Math.hypot(s - rs, t - rt);
      if (d < best) best = d;
    }
  }
  return best;
}

// Compute Tour-caddie "Safe miss" (uphill putt, clear of bunkers & water) and
// "Dead side" (downhill / short-sided toward nearest hazard) for today's pin.
export function computeApproachZones(mesh, hole, pin = null) {
  if (!mesh?.heatCells?.length) return null;
  const pinPt = pin || hole.green;
  const [pS, pT] = mesh.toST(pinPt.x, pinPt.y);
  const pinZ = mesh.sampleRelZ(pS, pT);
  const sandRings = hole.rings?.sand || [];
  const waterRings = hole.rings?.water || [];

  let bestSafe = null, bestSafeScore = -Infinity;
  let bestDead = null, bestDeadScore = -Infinity;

  for (const cell of mesh.heatCells) {
    const distToPin = Math.hypot(cell.sMid - pS, cell.tMid - pT);
    if (distToPin < 3.2) continue; // Stay clear of the pin itself
    const dSand = minDistToRingsM(cell.sMid, cell.tMid, sandRings, mesh.toST);
    const dWater = minDistToRingsM(cell.sMid, cell.tMid, waterRings, mesh.toST);
    const uphillM = pinZ - cell.zMid; // >0 means ball is below pin (uphill putt!)

    // Safe miss: uphill putt, gentle slope, away from water & sand, modest distance from pin.
    const safeScore =
      uphillM * 5.2
      + Math.min(dWater, 26) * 0.24
      + Math.min(dSand, 18) * 0.26
      - cell.pct * 0.45
      - Math.abs(distToPin - 6.5) * 0.18;
    if (safeScore > bestSafeScore) { bestSafeScore = safeScore; bestSafe = {cell, uphillM, dSand, dWater}; }

    // Dead side: downhill putt and/or closest to water/sand hazard.
    const hazardPull = (dWater < 28 ? (28 - dWater) * 0.34 : 0) + (dSand < 18 ? (18 - dSand) * 0.36 : 0);
    const deadScore = -uphillM * 4.0 + hazardPull + cell.pct * 0.55;
    if (deadScore > bestDeadScore) { bestDeadScore = deadScore; bestDead = {cell, uphillM, dSand, dWater}; }
  }
  if (!bestSafe || !bestDead) return null;

  const sideName = (s, t) => {
    const fb = s - pS > 2.4 ? 'Back' : s - pS < -2.4 ? 'Front' : '';
    const lr = t - pT > 2.2 ? 'right' : t - pT < -2.2 ? 'left' : '';
    const raw = [fb, lr].filter(Boolean).join('-');
    return raw ? raw[0].toUpperCase() + raw.slice(1) : 'Centre';
  };

  const safeSide = sideName(bestSafe.cell.sMid, bestSafe.cell.tMid);
  const deadSide = sideName(bestDead.cell.sMid, bestDead.cell.tMid);
  const deadReason = bestDead.dWater < 22 ? 'water side' : bestDead.dSand < 14 ? 'bunker side' : 'downhill';
  const safeReason = bestSafe.uphillM > 0.04 ? 'uphill putt' : 'open side';

  return {
    safe: {
      s: bestSafe.cell.sMid, t: bestSafe.cell.tMid, z: bestSafe.cell.zMid,
      pt: mesh.toNorm(bestSafe.cell.sMid, bestSafe.cell.tMid),
      label: `Safe · ${safeSide}`
    },
    dead: {
      s: bestDead.cell.sMid, t: bestDead.cell.tMid, z: bestDead.cell.zMid,
      pt: mesh.toNorm(bestDead.cell.sMid, bestDead.cell.tMid),
      label: `Avoid · ${deadSide}`
    },
    caddieLine: `Best miss: ${safeSide.toLowerCase()} (${safeReason}) · Avoid ${deadSide.toLowerCase()} (${deadReason})`
  };
}

export function drawApproachZones2D(ctx, hole, proj, zones, avoidBoxes = [], day = false) {
  if (!zones?.safe || !zones?.dead) return;
  ctx.save();
  const radiusPx = Math.max(18, Math.min(34, Math.hypot(
    proj.xy({x: hole.green.x + 4.5 / hole.widthM, y: hole.green.y}).x - proj.xy(hole.green).x,
    proj.xy({x: hole.green.x, y: hole.green.y + 4.5 / hole.heightM}).y - proj.xy(hole.green).y
  ) * 0.72));

  // 1. Safe miss soft emerald target zone.
  const sp = proj.xy(zones.safe.pt);
  ctx.beginPath();
  ctx.arc(sp.x, sp.y, radiusPx, 0, Math.PI * 2);
  ctx.fillStyle = day ? 'rgba(217, 237, 242, 0.55)' : 'rgba(46, 204, 113, 0.24)';
  ctx.fill();
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = day ? '#00566e' : '#d9ffea';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 2. Dead side warning zone.
  const dp = proj.xy(zones.dead.pt);
  ctx.beginPath();
  ctx.arc(dp.x, dp.y, radiusPx * 0.92, 0, Math.PI * 2);
  ctx.fillStyle = day ? 'rgba(248, 228, 216, 0.55)' : 'rgba(229, 77, 66, 0.26)';
  ctx.fill();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = day ? '#943509' : '#ffd1cc';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.setLineDash([]);

  // 3. Compact circular ✓ / ✕ badges centered inside each zone (full copy lives cleanly in the bottom tip).
  function drawZoneDot(pt, cross, bg, fg) {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 11, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = day ? '#fffdf6' : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawSign(ctx, pt.x, pt.y, cross, fg);
  }
  drawZoneDot(sp, false, day ? '#00566e' : 'rgba(18, 92, 54, 0.94)', day ? '#ffffff' : '#f1fff6');
  drawZoneDot(dp, true, day ? '#943509' : 'rgba(156, 42, 34, 0.94)', day ? '#ffffff' : '#fff2f0');
  ctx.restore();
}

export function drawGreenSlope(ctx, hole, proj, mesh, nowMs = 0, reducedMotion = false, avoidBoxes = [], day = false) {
  if (!mesh?.ring?.length) return;
  ctx.save();

  // Clip strictly to the putting surface polygon.
  ctx.beginPath();
  mesh.ring.forEach(([x, y], i) => {
    const p = proj.xy({x, y});
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.clip();

  // 1. Soft slope heatmap wash.
  for (const cell of mesh.heatCells) {
    ctx.beginPath();
    cell.corners.forEach((pt, i) => {
      const p = proj.xy(pt);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fillStyle = day ? daySlopeColor(cell.pct) : slopeColor(cell.pct, 0.30);
    ctx.fill();
  }

  // 2. Subtle StrackaLine-style grid lines.
  ctx.strokeStyle = day ? 'rgba(15, 45, 35, 0.20)' : 'rgba(255, 255, 255, 0.30)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const seg of mesh.segments) {
    const a = proj.xy(seg.a), b = proj.xy(seg.b);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();

  // 3. Animated downhill beads (or static chevrons under prefers-reduced-motion).
  const sec = nowMs / 1000;
  for (const seg of mesh.segments) {
    if (seg.slopeAlong < 0.28) continue;
    const a = proj.xy(seg.a), b = proj.xy(seg.b);
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 6) continue;
    const fill = day ? '#fffdf6' : beadColor(seg.pct);

    if (reducedMotion) {
      const mx = a.x + dx * 0.54, my = a.y + dy * 0.54;
      const ux = dx / len, uy = dy / len;
      ctx.beginPath();
      ctx.moveTo(mx + ux * 3.5, my + uy * 3.5);
      ctx.lineTo(mx - ux * 2.5 - uy * 3, my - uy * 2.5 + ux * 3);
      ctx.lineTo(mx - ux * 2.5 + uy * 3, my - uy * 2.5 - ux * 3);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = 'rgba(18, 38, 28, 0.78)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      continue;
    }

    const speed = Math.min(1.15, 0.18 + seg.slopeAlong * 0.24);
    const beadCount = seg.slopeAlong >= 2.2 ? 2 : 1;
    for (let k = 0; k < beadCount; k++) {
      const t = (seg.phase + sec * speed + k / beadCount) % 1;
      const bx = a.x + dx * t, by = a.y + dy * t;
      const tailLen = Math.min(len * 0.28, 3.5 + seg.slopeAlong * 1.4);
      const ux = dx / len, uy = dy / len;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - ux * tailLen, by - uy * tailLen);
      ctx.strokeStyle = day ? 'rgba(15, 45, 35, 0.55)' : 'rgba(255, 255, 255, 0.48)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(bx, by, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = 'rgba(16, 39, 29, 0.85)';
      ctx.lineWidth = 1.05;
      ctx.stroke();
    }
  }

  // 4. Compact Tour-style % slope badges on key zones, skipping any box overlapping Front/Centre/Back/Pin labels.
  ctx.font = '700 14px ' + SLOPE_FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const overlaps = (box) => avoidBoxes.some(b =>
    box.left < b.right + 4 && box.right > b.left - 4 && box.top < b.bottom + 3 && box.bottom > b.top - 3
  );
  for (const c of mesh.callouts || []) {
    const p = proj.xy(c.pt);
    const label = c.pct.toFixed(1) + '%';
    const tw = ctx.measureText(label).width + 10;
    const box = {left: p.x - tw / 2, top: p.y - 10, right: p.x + tw / 2, bottom: p.y + 10};
    if (overlaps(box)) continue;
    ctx.fillStyle = day ? '#fffdf6' : 'rgba(16, 39, 29, 0.78)';
    ctx.beginPath();
    ctx.roundRect(box.left, box.top, tw, 20, 5);
    ctx.fill();
    if (day) { ctx.strokeStyle = '#0d1815'; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.fillStyle = day ? '#0f2d23' : '#fff9e6';
    ctx.fillText(label, p.x, p.y + 0.5);
  }

  ctx.restore();
}

// 3D rotatable turf cutaway slab of the green with exaggerated elevation relief,
// dark soil skirt, directional lighting + slope heatmap, and animated 3D beads.
export function drawGreenSlice3D(canvas, mesh, hole, {
  pin = null,
  zones = null,
  yaw = -0.32,   // radians; 0 = looking straight Front -> Back from fairway
  pitch = 0.58,  // radians; tilt from horizontal
  exaggeration = 4.2,
  nowMs = 0,
  reducedMotion = false
} = {}) {
  if (!canvas || !mesh?.heatCells?.length) return;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, rect.width), h = Math.max(1, rect.height);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const tw = Math.round(w * dpr), th = Math.round(h * dpr);
  if (canvas.width !== tw || canvas.height !== th) { canvas.width = tw; canvas.height = th; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Atmospheric slate-emerald studio backdrop so the 3D turf block floats cleanly.
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#183327');
  bg.addColorStop(1, '#264938');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
  const scale = Math.min(w * 0.92, h * 1.24) / (mesh.spanM * 0.86);
  const cx = w * 0.5, cy = h * 0.54;
  const slabBottomZ = mesh.zMin - 0.52; // Soil slice base thickness in real metres

  function project(s, t, z) {
    // Local coords centered at green centre: X = right (+t), Y = forward (+s), Z = up (+z).
    const lx = t - mesh.centreT;
    const ly = s - mesh.centreS;
    const lz = z * exaggeration;
    // Rotate around Z (yaw), then tilt by pitch.
    const rx = lx * cosY - ly * sinY;
    const ry = lx * sinY + ly * cosY;
    const depth = ry * cosP - lz * sinP;
    const persp = 1 / (1 + depth / 170);
    return {
      x: cx + rx * scale * persp,
      y: cy - (ry * sinP + lz * cosP) * scale * persp,
      depth
    };
  }

  // 1. Soft drop shadow beneath the floating 3D slab.
  ctx.save();
  ctx.beginPath();
  mesh.rim3d.forEach((pt, i) => {
    const p = project(pt.s, pt.t, slabBottomZ - 0.14);
    if (i === 0) ctx.moveTo(p.x, p.y + 6); else ctx.lineTo(p.x, p.y + 6);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(7, 18, 13, 0.42)';
  ctx.fill();
  ctx.restore();

  // 2. Cutaway soil rim quads (painter-sorted back-to-front).
  const rimQuads = [];
  const rim = mesh.rim3d;
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    const pA = project(a.s, a.t, a.z), pB = project(b.s, b.t, b.z);
    const bA = project(a.s, a.t, slabBottomZ), bB = project(b.s, b.t, slabBottomZ);
    const depth = (pA.depth + pB.depth + bA.depth + bB.depth) * 0.25;
    // Outward lighting shade from edge orientation.
    const edgeAngle = Math.atan2(b.s - a.s, b.t - a.t) + yaw;
    const shade = 0.72 + 0.28 * Math.sin(edgeAngle);
    rimQuads.push({pts: [pA, pB, bB, bA], depth, shade});
  }
  rimQuads.sort((a, b) => b.depth - a.depth);
  for (const q of rimQuads) {
    ctx.beginPath();
    q.pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.closePath();
    const r = Math.round(78 * q.shade), g = Math.round(58 * q.shade), b = Math.round(42 * q.shade);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(26, 19, 13, 0.35)';
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }

  // 3. Top turf surface cells (painter-sorted back-to-front) with 3D hillshade + slope heatmap.
  const surfQuads = mesh.heatCells.map(cell => {
    const pts = cell.st3d.map(v => project(v.s, v.t, v.z));
    const depth = (pts[0].depth + pts[1].depth + pts[2].depth + pts[3].depth) * 0.25;
    // Subtle sun hillshade from front-left so humps and valleys read immediately in 3D.
    const sun = Math.max(-0.22, Math.min(0.24, (cell.ds * -3.5 + cell.dt * 2.8)));
    return {pts, depth, pct: cell.pct, sun};
  });
  surfQuads.sort((a, b) => b.depth - a.depth);
  for (const q of surfQuads) {
    const [sr, sg, sb] = slopeRgb(q.pct);
    // Blend natural putting turf (#4c985a) with slope heatmap + 3D relief shading.
    const mix = 0.48;
    const shade = 1 + q.sun;
    const r = Math.min(255, Math.max(0, Math.round((76 * (1 - mix) + sr * mix) * shade)));
    const g = Math.min(255, Math.max(0, Math.round((152 * (1 - mix) + sg * mix) * shade)));
    const b = Math.min(255, Math.max(0, Math.round((90 * (1 - mix) + sb * mix) * shade)));
    ctx.beginPath();
    q.pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.closePath();
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fill();
  }

  // 4. Crisp turf lip outline around the top perimeter.
  ctx.beginPath();
  rim.forEach((pt, i) => {
    const p = project(pt.s, pt.t, pt.z);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.strokeStyle = 'rgba(230, 245, 224, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // 5. 3D grid mesh & live animated downhill beads sliding across the contoured surface.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (const seg of mesh.segments) {
    const a = project(seg.a3d.s, seg.a3d.t, seg.a3d.z + 0.01);
    const b = project(seg.b3d.s, seg.b3d.t, seg.b3d.z + 0.01);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();

  const sec = nowMs / 1000;
  for (const seg of mesh.segments) {
    if (seg.slopeAlong < 0.28) continue;
    const a = project(seg.a3d.s, seg.a3d.t, seg.a3d.z + 0.015);
    const b = project(seg.b3d.s, seg.b3d.t, seg.b3d.z + 0.015);
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 5) continue;
    const fill = beadColor(seg.pct);
    if (reducedMotion) {
      const mx = a.x + dx * 0.55, my = a.y + dy * 0.55;
      ctx.beginPath();
      ctx.arc(mx, my, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      continue;
    }
    const speed = Math.min(1.15, 0.18 + seg.slopeAlong * 0.24);
    const beadCount = seg.slopeAlong >= 2.2 ? 2 : 1;
    for (let k = 0; k < beadCount; k++) {
      const t = (seg.phase + sec * speed + k / beadCount) % 1;
      const bx = a.x + dx * t, by = a.y + dy * t;
      const ux = dx / len, uy = dy / len;
      const tail = Math.min(len * 0.26, 3 + seg.slopeAlong * 1.2);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - ux * tail, by - uy * tail);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 34, 25, 0.85)';
      ctx.lineWidth = 0.95;
      ctx.stroke();
    }
  }

  // 6. Front -> Back dashed line & 3D Flagstick at current pin position.
  const [fS, fT] = mesh.toST(hole.front.x, hole.front.y);
  const [bS, bT] = mesh.toST(hole.back.x, hole.back.y);
  const pF = project(fS, fT, mesh.sampleRelZ(fS, fT) + 0.02);
  const pB = project(bS, bT, mesh.sampleRelZ(bS, bT) + 0.02);
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = 'rgba(255, 253, 240, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(pF.x, pF.y);
  ctx.lineTo(pB.x, pB.y);
  ctx.stroke();
  ctx.restore();

  // Front / Back pill tags + High/Low elevation callouts (clamped inside canvas with collision avoidance).
  const placedTags = [];
  function tag(pt, text, bgFill = 'rgba(16, 39, 29, 0.86)') {
    ctx.font = '700 14px ' + SLOPE_FONT;
    const tw = ctx.measureText(text).width + 14;
    const clampTag = (x, y) => ({
      x: Math.max(tw / 2 + 6, Math.min(w - tw / 2 - 6, x)),
      y: Math.max(36, Math.min(h - 14, y))
    });
    const hits = (x, y) => placedTags.some(b =>
      x - tw / 2 < b.right + 4 && x + tw / 2 > b.left - 4 && y - 11 < b.bottom + 3 && y + 11 > b.top - 3
    );
    const offsets = [[0, 0], [0, 26], [0, -26], [70, 0], [-70, 0], [94, 0], [-94, 0], [64, 24], [-64, 24]];
    let chosen = clampTag(pt.x, pt.y);
    for (const [ox, oy] of offsets) {
      const cand = clampTag(pt.x + ox, pt.y + oy);
      if (!hits(cand.x, cand.y)) { chosen = cand; break; }
    }
    placedTags.push({left: chosen.x - tw / 2, top: chosen.y - 11, right: chosen.x + tw / 2, bottom: chosen.y + 11});
    const tx = chosen.x, ty = chosen.y;
    ctx.fillStyle = bgFill;
    ctx.beginPath();
    ctx.roundRect(tx - tw / 2, ty - 11, tw, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#fffdf5';
    ctx.textBaseline = 'middle';
    // The tick and the cross are drawn, not typed (see drawSign): the words follow them.
    const sign = text.startsWith('✓ ') ? 'tick' : text.startsWith('✕ ') ? 'cross' : '';
    if (sign) {
      ctx.textAlign = 'left';
      drawSign(ctx, tx - tw / 2 + 12, ty, sign === 'cross', '#fffdf5', 4.2);
      ctx.fillText(text.slice(2), tx - tw / 2 + 21, ty + 0.5);
    } else {
      ctx.textAlign = 'center';
      ctx.fillText(text, tx, ty + 0.5);
    }
  }
  tag({x: pF.x, y: pF.y + 13}, 'Front');
  tag({x: pB.x, y: pB.y - 13}, 'Back');

  if (mesh.highPt) {
    const hi = project(mesh.highPt.s, mesh.highPt.t, mesh.highPt.z + 0.05);
    tag({x: hi.x, y: hi.y - 12}, `High +${Math.round(mesh.highPt.z * 100)} cm`, 'rgba(182, 74, 34, 0.90)');
  }
  if (mesh.lowPt) {
    const lo = project(mesh.lowPt.s, mesh.lowPt.t, mesh.lowPt.z + 0.05);
    tag({x: lo.x, y: lo.y + 12}, `Low ${Math.round(mesh.lowPt.z * 100)} cm`, 'rgba(26, 98, 128, 0.90)');
  }

  if (zones?.safe) {
    const sp = project(zones.safe.s, zones.safe.t, zones.safe.z + 0.04);
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, 13, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(46, 204, 113, 0.28)';
    ctx.fill();
    ctx.strokeStyle = '#d9ffea';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    tag({x: sp.x, y: sp.y + 15}, '✓ ' + zones.safe.label, 'rgba(18, 92, 54, 0.92)');
  }
  if (zones?.dead) {
    const dp = project(zones.dead.s, zones.dead.t, zones.dead.z + 0.04);
    ctx.beginPath();
    ctx.arc(dp.x, dp.y, 12, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(229, 77, 66, 0.28)';
    ctx.fill();
    ctx.strokeStyle = '#ffd1cc';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    tag({x: dp.x, y: dp.y - 15}, '✕ ' + zones.dead.label, 'rgba(156, 42, 34, 0.92)');
  }

  // Flagstick planted right at the active pin on the 3D surface.
  const pinPt = pin || hole.green;
  const [pS, pT] = mesh.toST(pinPt.x, pinPt.y);
  const pinZ = mesh.sampleRelZ(pS, pT);
  const base = project(pS, pT, pinZ);
  const top = {x: base.x, y: base.y - 28};
  ctx.beginPath();
  ctx.arc(base.x, base.y, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = '#142a20';
  ctx.fill();
  ctx.strokeStyle = '#fffdf5';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.lineTo(top.x, top.y);
  ctx.strokeStyle = '#fffdf5';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(top.x + 14, top.y + 4.5);
  ctx.lineTo(top.x, top.y + 9.5);
  ctx.closePath();
  ctx.fillStyle = '#e8c468';
  ctx.fill();

  // Subtle corner overlay cues.
  ctx.font = '600 14px ' + SLOPE_FONT;
  ctx.fillStyle = 'rgba(235, 244, 232, 0.92)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const cue = '3D turf slice · 4× vertical scale', hint = 'Drag to rotate';
  ctx.fillText(cue, 10, 8);
  // At 14 px the two cues no longer share the top line on a narrow sheet: the hint drops to the foot.
  const oneLine = ctx.measureText(cue).width + ctx.measureText(hint).width + 36 <= w;
  ctx.textAlign = 'right';
  if (!oneLine) ctx.textBaseline = 'bottom';
  ctx.fillText(hint, w - 10, oneLine ? 8 : h - 8);
}

// Compact side-view elevation cross-section along Front -> Pin -> Back.
export function drawElevationSlice(canvas, mesh, hole, pin = null) {
  if (!canvas || !mesh) return;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, rect.width), h = Math.max(1, rect.height);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const tw = Math.round(w * dpr), th = Math.round(h * dpr);
  if (canvas.width !== tw || canvas.height !== th) { canvas.width = tw; canvas.height = th; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.fillStyle = '#f3f5ec';
  ctx.fillRect(0, 0, w, h);

  const [fS, fT] = mesh.toST(hole.front.x, hole.front.y);
  const [bS, bT] = mesh.toST(hole.back.x, hole.back.y);
  const pinPt = pin || hole.green;
  const [pS, pT] = mesh.toST(pinPt.x, pinPt.y);

  // Project pin onto Front -> Back axis (0 = front, 1 = back).
  const ds = bS - fS, dt = bT - fT;
  const lenM = Math.hypot(ds, dt) || 1;
  const pinFrac = Math.max(0.05, Math.min(0.95, ((pS - fS) * ds + (pT - fT) * dt) / (lenM * lenM)));

  const samples = [];
  const N = 28;
  for (let i = 0; i <= N; i++) {
    const f = i / N;
    const s = fS + ds * f, t = fT + dt * f;
    samples.push({f, z: mesh.sampleRelZ(s, t)});
  }
  const zFront = samples[0].z;
  const zBack = samples[N].z;
  const zPin = mesh.sampleRelZ(pS, pT);

  const zs = samples.map(p => p.z).concat([zPin]);
  const lo = Math.min(...zs) - 0.12;
  const hi = Math.max(...zs) + 0.16;
  const span = Math.max(0.45, hi - lo);

  const padL = 14, padR = 14, padT = 26, padB = 22;
  const plotW = w - padL - padR, plotH = h - padT - padB;
  const px = f => padL + f * plotW;
  const py = z => padT + (1 - (z - lo) / span) * plotH;

  // Header line inside slice strip.
  ctx.font = '700 14px ' + SLOPE_FONT;
  ctx.fillStyle = '#17392c';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const sliceTitle = 'Front → Back slice';
  ctx.fillText(sliceTitle, 10, 5);
  // The summary keeps to its own half: at 14 px it is drawn only where it does not run into the title.
  if (ctx.measureText(sliceTitle).width + ctx.measureText(mesh.tiltSummary || '').width + 32 <= w) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#476154';
    ctx.fillText(mesh.tiltSummary, w - 10, 5);
  }

  // Reference dashed line at Front elevation.
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = 'rgba(23, 57, 44, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padL, py(zFront));
  ctx.lineTo(w - padR, py(zFront));
  ctx.stroke();
  ctx.restore();

  // Soil cutaway fill beneath profile curve.
  ctx.beginPath();
  samples.forEach((pt, i) => {
    const x = px(pt.f), y = py(pt.z);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.lineTo(px(1), h - padB);
  ctx.lineTo(px(0), h - padB);
  ctx.closePath();
  const fillGrad = ctx.createLinearGradient(0, padT, 0, h - padB);
  fillGrad.addColorStop(0, 'rgba(74, 152, 92, 0.34)');
  fillGrad.addColorStop(1, 'rgba(92, 70, 50, 0.22)');
  ctx.fillStyle = fillGrad;
  ctx.fill();

  // Crisp green turf top curve.
  ctx.beginPath();
  samples.forEach((pt, i) => {
    const x = px(pt.f), y = py(pt.z);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = '#1f6e43';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Pin marker + delta cm vs Front.
  const pinX = px(pinFrac), pinY = py(zPin);
  const deltaPin = Math.round((zPin - zFront) * 100);
  const deltaBack = Math.round((zBack - zFront) * 100);
  const cmStr = v => (v > 0 ? `+${v}` : `${v}`) + ' cm';

  ctx.beginPath();
  ctx.moveTo(pinX, pinY);
  ctx.lineTo(pinX, Math.max(padT + 2, pinY - 12));
  ctx.strokeStyle = '#17392c';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pinX, pinY, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = '#e8c468';
  ctx.fill();
  ctx.strokeStyle = '#17392c';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Bottom labels: Front, Pin (±cm), Back (±cm).
  ctx.font = '650 14px ' + SLOPE_FONT;
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = '#3c5347';
  ctx.textAlign = 'left';
  ctx.fillText('Front 0', padL, h - 3);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#17392c';
  ctx.fillText(`Pin ${cmStr(deltaPin)}`, Math.max(padL + 96, Math.min(w - padR - 112, pinX)), h - 3);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#3c5347';
  ctx.fillText(`Back ${cmStr(deltaBack)}`, w - padR, h - 3);
}

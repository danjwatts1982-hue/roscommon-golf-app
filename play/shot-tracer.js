// TV-style animated Shot Tracer arc over 2D Plan Satellite and 3D Google Retina.
// Uses realistic golf ball climb/descent flight geometry (steeper descent than ascent),
// ground shadow line, glowing Pro-Tracer beam, and landing telemetry badge.

const STEPS = 54;

export function createShotTracer({
  from,
  to,
  club = 'Driver',
  carryText = '',
  apexM = 26,
  unit = 'm',
  windNote = '',
  curveM = 0,
  durationMs = 2200,
  startedAt = performance.now()
}) {
  if (!from || !to) return null;
  return {from, to, club, carryText, apexM, unit, windNote, curveM, durationMs, startedAt};
}

// Release 1 "Glance": two skins. DARK is what this file always drew, for the photo and the 3D terrain; DAY is for
// the light Plan, where a pale tracer would vanish: gold with a dark gold edge, ink ball, a paper plate with ink words.
const TRACER_FONT = '"Atkinson Hyperlegible Next", system-ui, sans-serif';
const TRACER_SKIN = {
  dark: {shadow: 'rgba(10, 24, 17, 0.38)', grad: ['rgba(255, 198, 72, 0.35)', 'rgba(255, 222, 102, 0.92)', 'rgba(255, 252, 232, 0.98)'],
    glow: 'rgba(255, 176, 46, 0.42)', ball: '#ffffff', ballEdge: 'rgba(23, 57, 44, 0.85)', ripple: '255, 235, 153',
    land: '#fff9df', landEdge: '#17392c', plate: 'rgba(16, 39, 29, 0.92)', plateEdge: '#f2cc6e', plateInk: '#fffdf5'},
  day: {shadow: 'rgba(15, 45, 35, 0.22)', grad: ['rgba(232, 191, 77, 0.55)', 'rgba(232, 191, 77, 1)', 'rgba(232, 191, 77, 1)'],
    glow: 'rgba(111, 83, 17, 0.85)', ball: '#ffffff', ballEdge: '#0f2d23', ripple: '111, 83, 17',
    land: '#ffffff', landEdge: '#0f2d23', plate: '#fffdf6', plateEdge: '#0d1815', plateInk: '#0f2d23'}
};
export function drawShotTracer(ctx, hole, proj, tracer, nowMs = performance.now(), {is3D = false, reducedMotion = false, day = false} = {}) {
  if (!tracer?.from || !tracer?.to) return false;
  const elapsed = Math.max(0, nowMs - tracer.startedAt);
  const progress = reducedMotion ? 1 : Math.min(1, elapsed / tracer.durationMs);
  // Smooth ease-out so the ball leaves the clubface hot and slows slightly on descent.
  const eased = 1 - Math.pow(1 - progress, 1.55);
  const maxStep = Math.max(1, Math.round(eased * STEPS));

  const dx = tracer.to.x - tracer.from.x;
  const dy = tracer.to.y - tracer.from.y;
  const distM = Math.hypot(dx * hole.widthM, dy * hole.heightM) || 1;
  // Perpendicular right vector in normalized units for subtle wind/shot curve.
  const perpX = -(dy * hole.heightM / distM) / hole.widthM;
  const perpY = (dx * hole.widthM / distM) / hole.heightM;
  const curveScale = (tracer.curveM || 0);

  const groundPts = [];
  const airPts = [];
  const screenStart = proj.xy(tracer.from, 0);
  const screenEnd = proj.xy(tracer.to, 0);
  const screenSpan = Math.hypot(screenEnd.x - screenStart.x, screenEnd.y - screenStart.y);
  // In 2D plan view, lift screen-y slightly to convey a broadcast arc; in 3D, use real altitude!
  const lift2DPx = Math.min(54, Math.max(22, screenSpan * 0.22));

  for (let i = 0; i <= maxStep; i++) {
    const u = i / STEPS;
    const bend = Math.sin(u * Math.PI) * curveScale;
    const pt = {
      x: tracer.from.x + dx * u + perpX * bend,
      y: tracer.from.y + dy * u + perpY * bend
    };
    // Golf flight profile: peaks around u ≈ 0.58 and drops steeper than it climbs.
    const shape = 4 * u * (1 - u) * (0.72 + 0.46 * u);
    const altM = tracer.apexM * shape;
    const gp = proj.xy(pt, 0);
    if (!Number.isFinite(gp?.x) || !Number.isFinite(gp?.y)) continue;
    groundPts.push(gp);
    if (is3D) {
      const ap = proj.xy(pt, altM);
      if (Number.isFinite(ap?.x) && Number.isFinite(ap?.y)) airPts.push(ap);
    } else {
      airPts.push({x: gp.x, y: gp.y - shape * lift2DPx});
    }
  }

  if (airPts.length < 2) return progress < 1;

  const skin = day ? TRACER_SKIN.day : TRACER_SKIN.dark;
  ctx.save();

  // 1. Soft ground shadow hugging the fairway beneath the flight arc.
  ctx.beginPath();
  groundPts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.strokeStyle = skin.shadow;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // 2. Broadcast Pro-Tracer outer glow.
  const grad = ctx.createLinearGradient(airPts[0].x, airPts[0].y, airPts.at(-1).x, airPts.at(-1).y);
  grad.addColorStop(0, skin.grad[0]);
  grad.addColorStop(0.55, skin.grad[1]);
  grad.addColorStop(1, skin.grad[2]);

  ctx.beginPath();
  airPts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.strokeStyle = skin.glow;
  ctx.lineWidth = day ? 6 : 9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // 3. Crisp glowing inner tracer ribbon.
  ctx.beginPath();
  airPts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.strokeStyle = grad;
  ctx.lineWidth = 3.4;
  ctx.stroke();

  // 4. Flying golf ball at the tip (or landing ripple when finished).
  const tip = airPts.at(-1);
  if (progress < 1) {
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 4.4, 0, Math.PI * 2);
    ctx.fillStyle = skin.ball;
    ctx.fill();
    ctx.strokeStyle = skin.ballEdge;
    ctx.lineWidth = day ? 2 : 1.2;
    ctx.stroke();
  } else {
    const settle = Math.min(1, (elapsed - tracer.durationMs) / 700);
    const land = groundPts.at(-1);
    if (settle < 1 && !reducedMotion) {
      ctx.beginPath();
      ctx.arc(land.x, land.y, 6 + settle * 20, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${skin.ripple}, ${(1 - settle) * 0.85})`;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(land.x, land.y, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = skin.land;
    ctx.fill();
    ctx.strokeStyle = skin.landEdge;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Compact broadcast telemetry pill beside landing.
    // Keep trajectory geometry in metres. Only convert the displayed height.
    const height = tracer.unit === 'yd' ? Math.round(tracer.apexM / .3048) + ' ft' : Math.round(tracer.apexM) + ' m';
    const parts = [tracer.club, tracer.carryText, 'Apex ' + height, tracer.windNote].filter(Boolean);
    const label = parts.join(' · ');
    // 14 px is the floor for anything written on the map; the pill grows to hold it.
    ctx.font = '700 14px ' + TRACER_FONT;
    const tw = ctx.measureText(label).width + 20;
    const cw = ctx.canvas.width / (window.devicePixelRatio || 1);
    const bx = Math.max(10, Math.min(cw - tw - 10, land.x - tw / 2));
    const by = Math.max(44, land.y - 40);
    ctx.fillStyle = skin.plate;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 28, day ? 8 : 14);
    ctx.fill();
    ctx.strokeStyle = skin.plateEdge;
    ctx.lineWidth = day ? 1.5 : 1.2;
    ctx.stroke();
    ctx.fillStyle = skin.plateInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + tw / 2, by + 14.5);
  }

  ctx.restore();
  // Keep animating through the 700 ms landing ripple settle.
  return !reducedMotion && elapsed < tracer.durationMs + 720;
}

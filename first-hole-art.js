// Artwork coordinates match the 720 × 740 first-hole cover.
const hoistX = 356.1;
const hoistY = 404;
const drops = [
  {x: 285, y: 444.2, period: 3.8, offset: 0.3},
  {x: 306, y: 442.0, period: 4.7, offset: 2.4},
  {x: 325, y: 439.9, period: 4.1, offset: 1.2}
];

function drawFlag(ctx, t, wind) {
  const strength = Math.min(1, Math.max(0, wind.mph / 22));
  const across = Math.min(1, Math.max(-1, wind.across));
  const gust = 0.86 + 0.14 * Math.sin(t * 0.73);
  const reach = 21 * Math.sqrt(strength) * gust;
  // Only the crosswind projects to full length. The cloth seen end-on still folds.
  const span = 3 * (1 - strength) + across * reach;
  const phase = t * (1.3 + 4.8 * strength) + 0.5 * Math.sin(t * 0.62);
  const sag = 13 - 9 * strength;
  const lift = (0.25 + 3.4 * strength) * gust;
  const steps = 10;

  ctx.beginPath();
  for (let i = 0; i <= 2 * steps; i++) {
    const u = i <= steps ? i / steps : (2 * steps - i) / steps;
    const wave = Math.sin(phase - u * 7.6);
    const x = hoistX + u * (span + (1 - Math.abs(across)) * lift * wave);
    const top = hoistY + u * (sag + u * lift * wave);
    const y = i <= steps ? top : top + 11.3 * (1 - u);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  const cloth = ctx.createLinearGradient(hoistX, hoistY, hoistX + span, hoistY + sag);
  cloth.addColorStop(0, '#fff0bd');
  cloth.addColorStop(0.39 + 0.09 * Math.sin(phase), '#d9c68d');
  cloth.addColorStop(0.73 + 0.08 * Math.sin(phase - 2), '#fff2bf');
  cloth.addColorStop(1, '#ebdaa4');
  ctx.fillStyle = cloth;
  ctx.fill();
}

export function drawFirstHole(ctx, patch, t, wind, wet) {
  if (wind && patch) {
    ctx.drawImage(patch, 348, 395);
    drawFlag(ctx, wind.mph === 0 ? 0 : t, wind);
  }
  if (!wet) return;

  // Low, short-lived rings stay inside the visible pond, below the far bank.
  ctx.lineWidth = 0.72;
  for (const drop of drops) {
    const age = (t + drop.offset) % drop.period;
    if (age >= 1.65) continue;
    const growth = age / 1.65;
    const radius = 0.8 + 4.9 * growth;
    ctx.strokeStyle = 'rgba(217,235,216,' + (0.5 * Math.sin(Math.PI * growth)) + ')';
    ctx.beginPath();
    ctx.ellipse(drop.x, drop.y, radius, radius * 0.21, 0, 0, 2 * Math.PI);
    ctx.stroke();
  }
}

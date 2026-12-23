// Release 3 "Belong", package B: the share card (plan item 8, D11, D13). A picture made on the phone, like a page of
// the yardage book: the crest, the plan of one hole with its shots, the score and a few words. Nothing is uploaded and
// no link is made: the picture goes to the phone's own share sheet, or is saved as a file where the browser cannot share.
//
// makeShareCard(spec) -> Promise<Blob>, a 1080 x 1350 PNG. The plan is drawn from the course data's rings (not from an
// SVG image, which could not use the web fonts), and the words after document.fonts.load(), so they are the app's faces.
// spec (see story-facts.js shareSpecFor() for the round card):
//   hole            the hole whose plan is drawn
//   shots           [{pos, end}] in the hole's own coordinates, drawn blue (on the record), with puttStart and pin
//   score           {gross, par, name} for a scorecard mark (ring = birdie, two rings = eagle or better, box = bogey,
//                   two boxes = double or worse, plain = par); or big: {value: '187', unit: 'm', label: 'Longest drive'}
//   meta            "Par 3 · 130 m"            title  "First birdie on The Twelfth"
//   line            "7 iron to 3 m, one putt."  name   "Declan" ('' leaves the name off: the "Name on the card" switch)
//   date            "Sat 12 Dec"               foot   "Round of 84 · Best back nine this year"
//   qualifier       "Of the 21 rounds on this phone": every record says its scope (plan rule 1.4)
// shareCard(blob, fileName) -> Promise<'shared' | 'saved' | 'cancelled'>. Call it inside the tap (iOS needs the gesture),
// so make the blob before the tap.
import {HOLES} from './map.js?v=ux-r451281r1';
import {DAY} from './map-palette.js?v=ux-r451281r1';

export const CARD_W = 1080, CARD_H = 1350;
const INK = '#0f2d23', PAPER = '#fbf9f1', RAISED = '#fffdf6', MUTED = '#3f5448', LINE = '#d3d8c9';
const GOLD = '#e8bf4d', BLUE = '#0f3d82', FLAG = '#a80f3a';
const UI = '"Hanken Grotesk", system-ui, sans-serif';
const SERIF = '"Hanken Grotesk", system-ui, sans-serif';
const valid = p => p && Number.isFinite(p.x) && Number.isFinite(p.y);

let crestPromise = null;
function loadCrest() {
  if (!crestPromise) {
    crestPromise = new Promise(resolve => {
      try {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = new URL('./icons/crest.webp', import.meta.url).href;
      } catch { resolve(null); }
    });
  }
  return crestPromise;
}
async function loadFonts() {
  const faces = ['600 96px ' + SERIF, '600 56px ' + SERIF, '700 52px ' + UI, '600 46px ' + UI];
  try { await Promise.all(faces.map(f => document.fonts?.load?.(f))); } catch { /* fall back to the system faces */ }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function wrap(ctx, text, maxW, maxLines = 4) {
  const words = String(text || '').split(/\s+/).filter(Boolean), lines = [];
  let line = '';
  for (const w of words) {
    const next = line ? line + ' ' + w : w;
    if (ctx.measureText(next).width <= maxW || !line) line = next;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1] + '…';
    while (ctx.measureText(last).width > maxW && last.length > 2) last = last.slice(0, -2) + '…';
    kept[maxLines - 1] = last;
    return kept;
  }
  return lines;
}
function textLines(ctx, lines, x, y, lh) {
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  return y + lines.length * lh;
}

// The plan of one hole in the box (x, y, w, h): rough, trees, fairway, sand, water, green, tee, then the shots.
function drawPlan(ctx, spec, x, y, w, h) {
  const hole = HOLES[spec.hole];
  const base = DAY.base;
  ctx.save();
  roundRect(ctx, x, y, w, h, 30);
  ctx.clip();
  ctx.fillStyle = base.rough;
  ctx.fillRect(x, y, w, h);
  if (!hole) { ctx.restore(); return; }
  // Fit the tee-to-green corridor (and every shot) to the box's height, centred across.
  const pts = [hole.tee, hole.green, hole.back, hole.front, ...(spec.shots || []).flatMap(s => [s.pos, s.end]), spec.puttStart, spec.pin].filter(valid);
  // Room above the green for the flag (110 px) and a little below the tee.
  const top = Math.min(...pts.map(p => p.y)), bottom = Math.max(...pts.map(p => p.y));
  const cx = (Math.min(...pts.map(p => p.x)) + Math.max(...pts.map(p => p.x))) / 2;
  const insetTop = 120, insetBottom = 50;
  const scale = (h - insetTop - insetBottom) / Math.max(1, (bottom - top) * hole.heightM);
  const P = p => ({x: x + w / 2 + (p.x - cx) * hole.widthM * scale, y: y + insetTop + (p.y - top) * hole.heightM * scale});
  const ring = (r, fill, stroke, lw = 3) => {
    if (!Array.isArray(r) || r.length < 3) return;
    ctx.beginPath();
    r.forEach(([px, py], i) => { const q = P({x: px, y: py}); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); });
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  };
  const rings = hole.rings || {};
  for (const r of rings.gorse || []) ring(r, base.gorse, base.gorseEdge, 2);
  for (const t of hole.trees || []) {
    const q = P(t), r = Math.max(6, (t.r || 5) * scale * 0.9);
    ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, Math.PI * 2);
    ctx.fillStyle = base.trees; ctx.fill(); ctx.strokeStyle = base.treeEdge; ctx.lineWidth = 2; ctx.stroke();
  }
  for (const r of rings.fairway || []) ring(r, base.fairway, base.stroke, 3);
  for (const r of rings.sand || []) ring(r, base.sand, base.sandEdge, 3);
  for (const r of rings.water || []) ring(r, base.water, base.waterEdge, 3);
  for (const r of rings.tee || []) ring(r, base.tee, base.stroke, 3);
  for (const r of rings.green || []) ring(r, base.green, base.greenEdge, 4);

  // The shots: one blue line through every start to where the last one finished.
  const shots = (spec.shots || []).filter(s => valid(s.pos));
  const path = shots.map(s => s.pos);
  const lastEnd = shots.at(-1)?.end || spec.puttStart || null;
  if (valid(lastEnd)) path.push(lastEnd);
  if (path.length >= 2) {
    const qs = path.map(P);
    for (const [colour, lw] of [[RAISED, 16], [BLUE, 8]]) {
      ctx.beginPath(); qs.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y));
      ctx.strokeStyle = colour; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    }
    for (const q of qs.slice(0, -1)) {
      ctx.beginPath(); ctx.arc(q.x, q.y, 13, 0, Math.PI * 2); ctx.fillStyle = BLUE; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = RAISED; ctx.stroke();
    }
  }
  // The flag, at today's pin or the middle of the green. 42.0.8 (item 4): with no pin recorded (spec.pinNote) it is the app's
  // estimate, drawn hollow on a dashed pole with an open cup, and the words beside the plan say so.
  const pin = P(valid(spec.pin) ? spec.pin : hole.green), estimate = !!spec.pinNote;
  ctx.lineCap = 'butt';
  ctx.strokeStyle = RAISED; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(pin.x, pin.y); ctx.lineTo(pin.x, pin.y - 92); ctx.stroke();
  if (estimate) ctx.setLineDash([14, 9]);
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(pin.x, pin.y); ctx.lineTo(pin.x, pin.y - 92); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(pin.x + 3, pin.y - 92); ctx.lineTo(pin.x + 56, pin.y - 74); ctx.lineTo(pin.x + 3, pin.y - 56); ctx.closePath();
  if (estimate) { ctx.fillStyle = RAISED; ctx.fill(); ctx.strokeStyle = FLAG; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke(); }
  else { ctx.fillStyle = FLAG; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); }
  if (estimate) { ctx.beginPath(); ctx.arc(pin.x, pin.y, 9, 0, Math.PI * 2); ctx.fillStyle = RAISED; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); }
  // The ball where the last shot finished.
  if (valid(lastEnd)) {
    const b = P(lastEnd);
    ctx.beginPath(); ctx.arc(b.x, b.y, 17, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  }
  ctx.restore();
  roundRect(ctx, x, y, w, h, 30);
  ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
}

// A scorecard mark: rings for under par, boxes for over, a plain number for par (kit .sc).
function drawScoreMark(ctx, score, x, y, size) {
  const d = score.gross - score.par, c = x + size / 2, m = y + size / 2;
  ctx.strokeStyle = INK; ctx.lineWidth = 8;
  if (d <= -1) {
    ctx.beginPath(); ctx.arc(c, m, size / 2 - 4, 0, Math.PI * 2); ctx.stroke();
    if (d <= -2) { ctx.beginPath(); ctx.arc(c, m, size / 2 - 20, 0, Math.PI * 2); ctx.lineWidth = 5; ctx.stroke(); }
  } else if (d >= 1) {
    ctx.strokeRect(x + 4, y + 4, size - 8, size - 8);
    if (d >= 2) { ctx.lineWidth = 5; ctx.strokeRect(x + 20, y + 20, size - 40, size - 40); }
  }
  ctx.fillStyle = INK; ctx.font = '700 ' + Math.round(size * 0.5) + 'px ' + UI;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(score.gross), c, m + 4);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}

async function toBlob(canvas) {
  if (typeof canvas.convertToBlob === 'function') return canvas.convertToBlob({type: 'image/png'});
  return new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('The picture could not be made.')), 'image/png'));
}

export async function makeShareCard(spec = {}) {
  await loadFonts();
  const crest = await loadCrest();
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W; canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  // The page: paper, an ink edge and a gold line inside it.
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, CARD_W, CARD_H);
  roundRect(ctx, 8, 8, CARD_W - 16, CARD_H - 16, 44); ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.stroke();
  roundRect(ctx, 24, 24, CARD_W - 48, CARD_H - 48, 32); ctx.lineWidth = 6; ctx.strokeStyle = GOLD; ctx.stroke();

  const pad = 64, left = pad, right = CARD_W - pad;
  // Head: the crest and the club's name over a gold rule.
  const headY = 60;
  if (crest) ctx.drawImage(crest, left, headY, 112, 112 * (crest.naturalHeight / crest.naturalWidth || 1));
  ctx.fillStyle = INK; ctx.font = '600 58px ' + SERIF; ctx.textBaseline = 'middle';
  ctx.fillText('Roscommon Golf Club', left + (crest ? 136 : 0), headY + 58);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = GOLD; ctx.fillRect(left, headY + 132, right - left, 7);

  // Body: the plan on the left, the words on the right.
  const bodyY = headY + 170, bodyH = CARD_H - bodyY - 70;
  const planW = 390;
  drawPlan(ctx, spec, left, bodyY, planW, bodyH);
  const tx = left + planW + 44, tw = right - tx;
  let y = bodyY;
  if (spec.big) {
    ctx.fillStyle = MUTED; ctx.font = '700 46px ' + UI;
    const label = wrap(ctx, spec.big.label || '', tw, 2);
    y = textLines(ctx, label, tx, y + 46, 56) - 56;
    ctx.fillStyle = INK; ctx.font = '700 170px ' + UI; ctx.fillText(String(spec.big.value ?? ''), tx, y + 210);
    const vw = ctx.measureText(String(spec.big.value ?? '')).width;
    ctx.font = '700 64px ' + UI; ctx.fillText(spec.big.unit || '', tx + vw + 16, y + 210);
    y += 250;
    if (spec.meta) { ctx.fillStyle = MUTED; ctx.font = '600 46px ' + UI; y = textLines(ctx, wrap(ctx, spec.meta, tw, 2), tx, y + 20, 56); }
  } else if (spec.score) {
    const size = 160;
    drawScoreMark(ctx, spec.score, tx, y, size);
    ctx.fillStyle = INK; ctx.font = '700 54px ' + UI; ctx.fillText(spec.score.name || '', tx + size + 28, y + 70);
    ctx.fillStyle = MUTED; ctx.font = '600 46px ' + UI;
    textLines(ctx, wrap(ctx, spec.meta || '', tw - size - 28, 2), tx + size + 28, y + 130, 54);
    y += size + 40;
  }
  // The headline.
  ctx.fillStyle = INK; ctx.font = '600 92px ' + SERIF;
  y = textLines(ctx, wrap(ctx, spec.title || '', tw, 4), tx, y + 84, 98);
  if (spec.line) { ctx.font = '600 50px ' + UI; y = textLines(ctx, wrap(ctx, spec.line, tw, 4), tx, y + 20, 62); }
  if (spec.pinNote) { ctx.fillStyle = MUTED; ctx.font = '600 44px ' + UI; y = textLines(ctx, wrap(ctx, spec.pinNote, tw, 3), tx, y + 14, 54); }
  // Foot: who, when, the round and the scope, at the bottom of the column (laid out from the bottom up).
  ctx.font = '600 46px ' + UI;
  const footLines = wrap(ctx, spec.foot || '', tw, 2), qualLines = spec.qualifier ? wrap(ctx, spec.qualifier, tw, 2) : [];
  const who = [spec.name, spec.date].filter(Boolean).join(' · ');
  const footH = 5 + 26 + (who ? 66 : 0) + footLines.length * 56 + (qualLines.length ? 10 + qualLines.length * 56 : 0);
  let fy = Math.max(y + 30, bodyY + bodyH - footH);
  ctx.fillStyle = LINE; ctx.fillRect(tx, fy, tw, 5);
  fy += 5 + 26;
  if (who) {
    ctx.fillStyle = INK;
    let whoSize = 54;
    ctx.font = '700 ' + whoSize + 'px ' + UI;
    while (whoSize > 38 && ctx.measureText(who).width > tw) { whoSize -= 2; ctx.font = '700 ' + whoSize + 'px ' + UI; }
    ctx.fillText(wrap(ctx, who, tw, 1)[0], tx, fy + 48);
    fy += 66;
  }
  ctx.fillStyle = MUTED; ctx.font = '600 46px ' + UI;
  for (const l of footLines) { ctx.fillText(l, tx, fy + 42); fy += 56; }
  if (qualLines.length) { fy += 10; for (const l of qualLines) { ctx.fillText(l, tx, fy + 42); fy += 56; } }
  return toBlob(canvas);
}

let lastSave = null;
export async function shareCard(blob, name = 'roscommon-round.png') {
  if (!blob) return 'cancelled';
  const fileName = /\.png$/i.test(name) ? name : name + '.png';
  let file = null;
  try { file = new File([blob], fileName, {type: 'image/png'}); } catch { file = null; }
  const nav = globalThis.navigator;
  if (file && typeof nav?.share === 'function' && typeof nav?.canShare === 'function') {
    let can = false;
    try { can = nav.canShare({files: [file]}); } catch { can = false; }
    if (can) {
      try { await nav.share({files: [file]}); return 'shared'; } catch (e) {
        if (e?.name === 'AbortError') return 'cancelled';
        // Anything else (no gesture, a share target that failed): save the picture instead.
      }
    }
  }
  // "Save picture": a download of the PNG made on this phone. The link stays in the page until the next save.
  try {
    if (lastSave) { URL.revokeObjectURL(lastSave.href); lastSave.remove(); }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    a.hidden = true;
    a.dataset.shareCard = '';
    document.body.append(a);
    lastSave = a;
    a.click();
    return 'saved';
  } catch { return 'cancelled'; }
}

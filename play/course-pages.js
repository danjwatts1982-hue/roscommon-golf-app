// The course pages (release 3, package D; frames J11-8 and J2-3): every hole from the golfer's tee, and a page of the
// yardage book for each hole. Nothing here is invented: lengths, par and index come from tee-cards.js holeInfo(), the
// plans from the course outlines (home.js holeThumb, round-story.js holeMiniSvg), "Your best here" from honours.js
// holeBest() over the rounds kept on this phone. The tee choice is a view only: nothing is stored.
// Local knowledge is drawn only from the club's own data file (play/data/local-knowledge.json, D24): the team writes
// none, and it is hidden while a competition round is in play (it is advice).
//
// renderCourse(root, ctx):      ctx = {tee, card, unit, go, back?, nine?}
// renderYardagePage(root, ctx): ctx = {hole, tee, card, unit, go, back, entries, competition, canFly, flyover(n)}
//   card: 'men' | 'women' (the golfer's card); when absent the card printed with that tee. competition: true while a
//   competition round is in play (no local knowledge, no fly-over). flyover(n): opens "Fly over the hole" (app.js).
import {esc, icon, scoreName} from './ui.js?v=ux-r451260r1';
import {HOLE_NUMBERS, FRONT_NINE, BACK_NINE, holeWord} from './course.js?v=ux-r451260r1';
import {TEE_COLORS, teeName, holeInfo, teeTotal, scoringCard, defaultCardForTee} from './tee-cards.js?v=ux-r451260r1';
import {holeThumb} from './home.js?v=ux-r451260r1';
import {holeMiniSvg} from './round-story.js?v=ux-r451260r1';
import {holeBest} from './honours.js?v=ux-r451260r1';

const cap = text => text.replace(/^./, c => c.toUpperCase());
const holeName = n => 'The ' + cap(holeWord(n));
const disc = tee => '<span class="tee-disc tee-disc-' + tee + ' crs-disc" aria-hidden="true">' + teeName(tee)[0] + '</span>';
const lengthOf = (info, unit) => unit === 'm' ? info.metres : info.yards;
const shortDate = value => { const d = new Date(value); return Number.isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat('en-IE', {day:'numeric', month:'short'}).format(d); };
const FLY = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
const thousands = v => Number.isFinite(v) ? v.toLocaleString('en-IE') : '';

// The tee shown: the one chosen on these pages while the app is open, else the golfer's own.
let viewTee = null, viewNine = null;
const teeOf = ctx => TEE_COLORS.includes(viewTee) ? viewTee : TEE_COLORS.includes(ctx.tee) ? ctx.tee : 'white';
const cardFor = (ctx, tee) => ['men', 'women'].includes(ctx.card) && holeInfo(1, tee, ctx.card).par != null ? ctx.card : defaultCardForTee(tee);

function teePicker(tee, cls = '') {
  return '<div class="crs-tees ' + cls + '" role="radiogroup" aria-label="Tees">' + TEE_COLORS.map(t =>
    '<button type="button" role="radio" class="crs-tee" data-cp-tee="' + t + '" aria-checked="' + (t === tee) + '">' + disc(t) + '<span>' + teeName(t) + '</span></button>').join('') + '</div>';
}

// ---- J11-8: all 18 holes ----
export function renderCourse(root, ctx = {}) {
  if (!root) return;
  const unit = ctx.unit === 'm' ? 'm' : 'yd', tee = teeOf(ctx), cardId = cardFor(ctx, tee), card = scoringCard(cardId);
  const nine = viewNine === 'back' || (viewNine == null && ctx.nine === 'back') ? 'back' : 'front';
  const holes = nine === 'back' ? BACK_NINE : FRONT_NINE;
  const par = card.pars.reduce((t, p) => t + (p || 0), 0), total = teeTotal(tee, unit);
  root.dataset.page = 'course';
  const row = n => {
    const info = holeInfo(n, tee, card), len = lengthOf(info, unit);
    return '<li><button type="button" class="crs-row" data-cp-hole="' + n + '" aria-label="' + esc(holeName(n) + ', par ' + info.par + ', index ' + info.index + (Number.isFinite(len) ? ', ' + len + ' ' + unit : '')) + '">' +
      '<span class="crs-thumb">' + holeThumb(n) + '</span>' +
      '<span class="crs-row-words"><b>' + holeName(n) + '</b><span>Par ' + info.par + ' · Index ' + info.index + '</span></span>' +
      '<span class="crs-len">' + (Number.isFinite(len) ? len + '<small> ' + unit + '</small>' : '') + '</span>' + icon('chevron') + '</button></li>';
  };
  root.innerHTML = '<div class="page crs-page">' +
    '<div class="crs-top"><button type="button" class="btn btn-quiet btn-sm crs-back" data-cp-back>' + icon('left') + 'Back</button><h1 class="crs-title">The course</h1></div>' +
    '<div class="crs-body">' + teePicker(tee) +
      '<p class="crs-card-line">' + esc(card.label) + ' · Par ' + par + (Number.isFinite(total) ? ' · ' + thousands(total) + ' ' + unit : '') + '</p>' +
      '<div class="seg crs-nines" role="group" aria-label="Which nine">' +
        '<button type="button" data-cp-nine="front" aria-pressed="' + (nine === 'front') + '">Front nine</button>' +
        '<button type="button" data-cp-nine="back" aria-pressed="' + (nine === 'back') + '">Back nine</button></div>' +
      '<ul class="crs-list">' + holes.map(row).join('') + '</ul>' +
      '<p class="crs-foot">Lengths from the club’s printed card, ' + teeName(tee).toLowerCase() + ' tees.</p>' +
    '</div></div>';
  root.onclick = event => {
    const b = event.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.hasAttribute('data-cp-back')) { ctx.back ? ctx.back() : ctx.go?.('home'); return; }
    if (b.dataset.cpHole) { ctx.go?.('course/' + b.dataset.cpHole); return; }
    if (b.dataset.cpTee) { viewTee = b.dataset.cpTee; renderCourse(root, ctx); root.querySelector('[data-cp-tee="' + viewTee + '"]')?.focus({preventScroll:true}); return; }
    if (b.dataset.cpNine) { viewNine = b.dataset.cpNine; renderCourse(root, ctx); root.querySelector('[data-cp-nine="' + viewNine + '"]')?.focus({preventScroll:true}); }
  };
}

// ---- the club's local knowledge (D24): only text the club supplies, in its own file ----
let knowledge, knowledgeAsked = false;
function loadKnowledge(after) {
  if (knowledgeAsked) return;
  knowledgeAsked = true;
  fetch(new URL('./data/local-knowledge.json', import.meta.url)).then(r => r.ok ? r.json() : null).then(data => {
    const holes = data && typeof data === 'object' && data.holes && typeof data.holes === 'object' ? data.holes : null;
    knowledge = holes && typeof data.from === 'string' && data.from.trim() ? {from:data.from.trim(), holes} : null;
    if (knowledge) after();
  }).catch(() => { knowledge = null; });
}
const knowledgeFor = n => {
  const text = knowledge?.holes?.[n];
  return typeof text === 'string' && text.trim() ? text.trim() : '';
};

// ---- J2-3: a page of the yardage book ----
export function renderYardagePage(root, ctx = {}) {
  if (!root) return;
  const n = HOLE_NUMBERS.includes(Number(ctx.hole)) ? Number(ctx.hole) : 1;
  const unit = ctx.unit === 'm' ? 'm' : 'yd', tee = teeOf(ctx), cardId = cardFor(ctx, tee), card = scoringCard(cardId);
  const info = holeInfo(n, tee, card), at = HOLE_NUMBERS.indexOf(n);
  const prev = HOLE_NUMBERS[at - 1], next = HOLE_NUMBERS[at + 1];
  root.dataset.page = 'course-hole';
  const tile = t => {
    const len = lengthOf(holeInfo(n, t, cardFor(ctx, t)), unit);
    return '<button type="button" role="radio" class="crs-len-tile" data-cp-tee="' + t + '" aria-checked="' + (t === tee) + '">' +
      '<span class="crs-len-tee">' + disc(t) + teeName(t) + '</span><b>' + (Number.isFinite(len) ? len + '<small> ' + unit + '</small>' : '—') + '</b></button>';
  };
  const lk = ctx.competition ? '' : knowledgeFor(n);
  const best = (() => { try { return holeBest(n, Array.isArray(ctx.entries) ? ctx.entries : []); } catch { return null; } })();
  const gross = Number.isInteger(best?.gross) ? best.gross : Number.isInteger(best?.score) ? best.score : null;
  const bestPar = Number.isInteger(best?.par) ? best.par : info.par;
  const bestLine = gross != null
    ? '<div class="crs-best"><span>Your best here<small>On this phone</small></span><b>' + esc([gross, bestPar ? scoreName(gross, bestPar) : '', shortDate(best.date ?? best.finishedAt)].filter(Boolean).join(' · ')) + '</b></div>'
    : '';
  const fly = typeof ctx.flyover === 'function' ? ctx.flyover : typeof ctx.flyOver === 'function' ? ctx.flyOver : null;
  const canFly = !ctx.competition && ctx.canFly !== false && !!fly;
  root.innerHTML = '<div class="page crs-page crs-hole-page" data-hole="' + n + '">' +
    '<div class="crs-top"><button type="button" class="btn btn-quiet btn-sm crs-back" data-cp-all>' + icon('left') + 'All holes</button>' +
      '<div class="crs-pager"><button type="button" class="btn btn-quiet btn-sm crs-step" data-cp-go="' + (prev || '') + '"' + (prev ? '' : ' disabled') + ' aria-label="' + (prev ? 'Previous hole, ' + esc(holeName(prev)) : 'No previous hole') + '">' + icon('left') + '</button>' +
      '<span class="crs-of">' + n + ' of ' + HOLE_NUMBERS.length + '</span>' +
      '<button type="button" class="btn btn-quiet btn-sm crs-step" data-cp-go="' + (next || '') + '"' + (next ? '' : ' disabled') + ' aria-label="' + (next ? 'Next hole, ' + esc(holeName(next)) : 'No next hole') + '">' + icon('right') + '</button></div></div>' +
    '<div class="crs-hole-head"><h1 class="crs-hole-title">' + holeName(n) + '</h1><span>Par ' + info.par + ' · Index ' + info.index + '</span></div>' +
    '<div class="crs-plan"><div class="crs-plan-svg" role="img" aria-label="Plan of ' + esc(holeName(n)) + '">' + holeMiniSvg(n) + '</div>' +
      (canFly ? '<button type="button" class="btn btn-quiet crs-fly" data-cp-fly>' + FLY + 'Fly over the hole</button>' : '') +
      (ctx.competition ? '' : '<button type="button" class="btn btn-quiet crs-fly" data-cp-study aria-haspopup="dialog">' + icon('flag') + 'Compare landings</button><small data-cp-status role="status" hidden></small>') + '</div>' +
    '<div class="crs-body crs-hole-body">' +
      '<div class="crs-lens" role="radiogroup" aria-label="Length from each tee">' + TEE_COLORS.map(tile).join('') + '</div>' +
      '<p class="crs-card-line">' + esc(card.label) + ' · Lengths from the club’s printed card</p>' +
      (lk || bestLine ? '<section class="crs-book">' +
        (lk ? '<div class="crs-lk"><span class="crs-caps">Local knowledge</span><p>' + esc(lk) + '</p><small>From ' + esc(knowledge.from) + '</small></div>' : '') +
        bestLine + '</section>' : '') +
    '</div></div>';
  loadKnowledge(() => { if (!ctx.competition && root.querySelector('.crs-hole-page[data-hole="' + n + '"]')) renderYardagePage(root, ctx); });
  root.onclick = event => {
    const b = event.target.closest('button');
    if (!b || !root.contains(b) || b.disabled) return;
    if (b.hasAttribute('data-cp-all')) { ctx.go?.('course'); return; }
    if (b.dataset.cpGo) { ctx.go?.('course/' + b.dataset.cpGo, {replace:true}); return; }
    if (b.hasAttribute('data-cp-fly')) { fly?.(n); return; }
    if (b.hasAttribute('data-cp-study')) {
      if (ctx.competition || b.getAttribute('aria-busy') === 'true') return;
      const notice = root.querySelector('[data-cp-status]');
      const warn = msg => { notice.hidden=false; notice.textContent=msg; };
      notice.hidden=true;
      b.setAttribute('aria-busy','true');
      import('./green-study.js?v=ux-r451260r1').then(({openGreenStudy})=>{
        if (!b.isConnected) return;
        if (ctx.isCompetitionActive?.()) { warn('Green study is off during competitions.'); return; }
        return openGreenStudy({hole:n,tee,unit,trigger:b});
      }).catch(()=>warn('Green study could not load. Check your connection and try again.'))
        .finally(()=>b.removeAttribute('aria-busy'));
      return;
    }
    if (b.dataset.cpTee) { viewTee = b.dataset.cpTee; renderYardagePage(root, ctx); root.querySelector('[data-cp-tee="' + viewTee + '"]')?.focus({preventScroll:true}); }
  };
}

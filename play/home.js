import {mapCredits} from '../map-credits.js?v=ux-r451317r1';
// Option B Clubhouse Home (Release 45.12.49): full-bleed Roscommon hero, 6-tile clubhouse grid,
// in-progress resume card, "Your game" strip for players with rounds, and single gold Start/Resume CTA.
import {esc, icon, dayText, ordinal, toPar, plural} from './ui.js?v=ux-r451317r1';
import {roundProgress} from './rounds-book.js?v=ux-r451317r1';
import {HOLE_NUMBERS, hasPlayViews} from './course.js?v=ux-r451317r1';
import {HOLES} from './map.js?v=ux-r451317r1';
import {holeInfo, teeName} from './tee-cards.js?v=ux-r451317r1';
import {homeAtmosphere} from './home-atmosphere.js?v=ux-r451317r1';
import {weatherAppearance} from './weather-icons.js?v=ux-r451317r1';
import {readLook, setLook} from './looks.js?v=ux-r451317r1';

export const VERSION = 'Roscommon Golf Club · Release 45.13.17 · All 18 holes';

// A small drawing of the hole from its own outlines: fairway, green, sand and water, and the line from the tee.
export function holeThumb(n) {
  const h = HOLES[n]; if (!h?.rings) return '';
  const W = 64, H = 110, sx = h.widthM, sy = h.heightM, k = Math.min((W - 8) / sx, (H - 8) / sy), ox = (W - sx * k) / 2, oy = (H - sy * k) / 2;
  const pt = (x, y) => (ox + x * sx * k).toFixed(1) + ',' + (oy + y * sy * k).toFixed(1);
  const poly = (rings, fill) => (rings || []).map(r => '<polygon points="' + r.map(([x, y]) => pt(x, y)).join(' ') + '" fill="' + fill + '"/>').join('');
  const [tx, ty] = pt(h.tee.x, h.tee.y).split(','), [gx, gy] = pt(h.green.x, h.green.y).split(',');
  return '<svg class="hole-thumb" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><rect width="' + W + '" height="' + H + '" rx="10" fill="#dfe6cd"/>' + poly(h.rings.fairway, '#a5cd7f') + poly(h.rings.water, '#7fb9de') + poly(h.rings.green, '#62a552') + poly(h.rings.sand, '#f2dba8') +
    '<line x1="' + tx + '" y1="' + ty + '" x2="' + gx + '" y2="' + gy + '" stroke="#0f2d23" stroke-width="1.4" stroke-dasharray="2 3"/><circle cx="' + tx + '" cy="' + ty + '" r="3" fill="#fffdf6" stroke="#0f2d23" stroke-width="1.2"/><circle cx="' + gx + '" cy="' + gy + '" r="2.4" fill="#0f2d23"/></svg>';
}

const amount = (value, suffix) => Number.isFinite(value) ? value + suffix : '';
const coverOf = hole => 'covers/hole-' + String(hole).padStart(2, '0') + '.webp';
const clock = value => { const d = new Date(value); return Number.isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat('en-IE', {hour:'2-digit', minute:'2-digit', hourCycle:'h23'}).format(d); };
const WORK_ON_LABEL = {driving: 'Tee shots', approach: 'Approach shots', short: 'Around the green', putting: 'Putting'};

function distanceText(h, unit) {
  return unit === 'm' ? amount(h.metres ?? (h.yards ? Math.round(h.yards * .9144) : null), ' m') : amount(h.yards, ' yd');
}
const COMPASS = {N:'north', NE:'north-east', E:'east', SE:'south-east', S:'south', SW:'south-west', W:'west', NW:'north-west'};
function windWords(w) {
  const mph = w?.windMph;
  if (!Number.isFinite(mph)) return '';
  if (mph < 4) return 'Calm';
  const from = COMPASS[String(w.direction || '').toUpperCase().replace(/^([NSEW]{1,2}).*$/, '$1')] || '';
  return (mph < 13 ? 'Light ' : mph < 25 ? 'Fresh ' : 'Strong ') + (from ? from + ' ' : '') + 'wind';
}
function initialsOf(name) {
  // 45.12.95: whole characters, and only words with a letter or number in them, so an emoji is never cut in half.
  const parts = String(name || '').trim().split(/\s+/).map(word => Array.from(word).filter(c => /[\p{L}\p{N}]/u.test(c))).filter(word => word.length);
  if (!parts.length) return '';
  return (parts.length === 1 ? parts[0].slice(0, 2).join('') : parts[0][0] + parts.at(-1)[0]).toUpperCase();
}

const lookIcon = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.500"/><path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor"/></svg>';
const LOOK_NAMES = [['dusk', 'Night'], ['daylight', 'Day'], ['sun', 'Sun']];
// 45.13.00: the three looks from the top of Home. The same setting as Display & controls.
function lookButton() {
  const now = readLook();
  return '<div class="hc-look"><button type="button" class="ch-avatar hc-look-btn" data-look-menu aria-expanded="false" aria-controls="hcLooks" aria-label="Screen look: ' + LOOK_NAMES.find(l => l[0] === now)[1] + '">' + lookIcon + '</button>' +
    '<div class="hc-look-menu" id="hcLooks" role="group" aria-label="Screen look" hidden>' +
      LOOK_NAMES.map(([id, name]) => '<button type="button" data-look-pick="' + id + '" aria-pressed="' + (id === now) + '">' + name + '</button>').join('') +
    '</div></div>';
}
const teeDot = tee => '<i class="ch-tee-dot ch-tee-dot-' + esc(tee) + '" aria-hidden="true"></i>';
const tick = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>';
// Each part stays whole when the line wraps; its dot stays with it.
const dots = bits => bits.map((b, i) => '<span class="hc-bit">' + esc(b) + (i < bits.length - 1 ? ' <i class="ch-meta-sep" aria-hidden="true">·</i>' : '') + '</span>').join(' ');

// 45.13.00: the round about to start, in one card: which kind, how it is set up, and Start.
function startCard(setup, caddieOn) {
  const comp = (setup.typeChosen || setup.type) === 'competition', tee = setup.tee || 'white';
  const hole = HOLE_NUMBERS.includes(setup.startHole) ? setup.startHole : 1;
  const bits = [teeName(tee) + ' tees', setup.tracking === false ? 'Just the score' : '',
    comp ? 'Advice off' : caddieOn ? 'Caddie on' : 'Caddie off',
    Number.isFinite(setup.handicap) ? 'Playing ' + (setup.handicap < 0 ? '+' + Math.abs(setup.handicap) : setup.handicap) : ''].filter(Boolean);
  const choice = (id, name, on) => '<button type="button" data-set-type="' + id + '" aria-pressed="' + on + '">' +
    (on ? (id === 'competition' ? icon('lock') : tick) : '') + name + '</button>';
  return '<section class="hc-round" aria-label="Your next round">' +
    '<div class="hc-type" role="group" aria-label="Type of round">' + choice('casual', 'Casual', !comp) + choice('competition', 'Competition', comp) + '</div>' +
    '<div class="hc-line"><p>' + teeDot(tee) + dots(bits) + '</p>' +
      '<button type="button" class="ch-setup-change" data-home="round-setup-page" aria-label="Change round setup">Change ›</button></div>' +
    '<button type="button" class="ch-cta" data-home="start">Start ' + (comp ? 'Competition' : 'Casual') + ' · Hole ' + hole + '</button>' +
  '</section>';
}
// The round being played: what it is, how far along, and Resume.
function playingCard({type, state, tee, hole, done, pct, at, trial}) {
  const comp = type === 'competition', name = comp ? 'Competition' : type === 'practice' ? 'Practice' : 'Casual', all = done === 18 && !trial;
  return '<section class="hc-round" aria-label="Round in play">' +
    '<div class="hc-now"><b>' + (comp ? icon('lock') : '<i class="ch-play-dot" aria-hidden="true"></i>') + (comp ? 'Competition' : name + ' round in play') + '</b>' + (at ? '<span>Saved ' + esc(at) + '</span>' : '') + '</div>' +
    '<p class="hc-sub">' + teeDot(tee) + dots([teeName(tee) + ' tees', comp ? state.tracking === false ? 'Score and distances only' : 'Shots tracked · No advice' : state.tracking === false ? 'Just the score' : ''].filter(Boolean)) + '</p>' +
    '<div class="ch-bar" role="progressbar" aria-label="Holes played" aria-valuenow="' + done + '" aria-valuemin="0" aria-valuemax="18"><i style="width:' + pct + '%"></i></div>' +
    (all ? '<button type="button" class="ch-cta" data-home="card">Review scorecard</button>'
      : '<button type="button" class="ch-cta" data-home="resume">Resume ' + (type === 'practice' ? 'practice' : name) + ' · Hole ' + hole + '</button>') +
    '<div class="hc-two">' +
      (all ? '<button type="button" data-home="resume">Back to Hole ' + hole + '</button>' : '<button type="button" data-home="card">See card</button>') +
      '<button type="button" data-home="finish">Save or exit</button></div>' +
  '</section>';
}

function sparklineSvg(totals) {
  if (!Array.isArray(totals) || totals.length < 2) return '';
  const pts = totals;
  const lo = Math.min(...pts), hi = Math.max(...pts), span = Math.max(1, hi - lo);
  const coords = pts.map((v, i) => {
    const x = 3 + (i / (pts.length - 1)) * 66;
    // Lower golf score = higher on chart (better).
    const y = 21 - ((hi - v) / span) * 16;
    return [x.toFixed(1), y.toFixed(1)];
  });
  const d = coords.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
  const last = coords.at(-1);
  return '<svg class="ch-spark" viewBox="0 0 72 24" aria-hidden="true">' +
    '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="3" fill="currentColor"/>' +
  '</svg>';
}

function yourGameStrip(stats) {
  if (!stats?.latest || !Number.isFinite(stats.latest.total)) return '';
  const last = stats.latest;
  const over = last.scored < 18 ? plural(last.scored, 'hole') + ' scored' : Number.isFinite(last.toPar)
    ? (last.toPar === 0 ? 'Level par' : last.toPar > 0 ? last.toPar + ' over par' : Math.abs(last.toPar) + ' under par')
    : plural(last.scored || 18, 'hole');
  const spark = sparklineSvg(stats.trend);
  const deltaText = Number.isFinite(stats.betterBy) && Math.abs(stats.betterBy) >= 0.5
    ? (stats.betterBy > 0 ? plural(Math.round(stats.betterBy), 'shot') + ' better' : plural(Math.round(Math.abs(stats.betterBy)), 'shot') + ' higher')
    : Number.isFinite(stats.avg) ? stats.avg.toFixed(1) + ' avg' : plural(stats.rounds || 1, 'round');
  const deltaClass = Number.isFinite(stats.betterBy) && stats.betterBy > 0.5 ? ' is-better' : '';
  // Score-only rounds do not identify a strokes-gained weakness.
  const focusName = WORK_ON_LABEL[stats.worstPart];
  const trendLabel = stats.full ? plural(stats.full, 'full round') : 'Round history';
  return '<section class="ch-you" aria-label="Your recent game">' +
    '<button type="button" class="ch-you-cell" data-home="round" data-id="' + esc(last.id) + '">' +
      '<span class="ch-you-lbl">Last round</span>' +
      '<b class="ch-you-num">' + last.total + '</b>' +
      '<small>' + esc(over) + '</small>' +
    '</button>' +
    '<button type="button" class="ch-you-cell" data-home="stats">' +
      '<span class="ch-you-lbl">' + trendLabel + '</span>' +
      (spark || '<b class="ch-you-num">' + (Number.isFinite(stats.avg) ? Math.round(stats.avg) : '—') + '</b>') +
      '<small class="ch-you-delta' + deltaClass + '">' + esc(deltaText) + '</small>' +
    '</button>' +
    '<button type="button" class="ch-you-cell" data-home="improve">' +
      '<span class="ch-you-lbl">' + (focusName ? 'Work on' : 'Practice') + '</span>' +
      '<strong class="ch-you-focus">' + esc(focusName || 'See drills') + '</strong>' +
      '<small>' + (focusName ? 'Most to gain' : 'Pick one to try') + '</small>' +
    '</button>' +
  '</section>';
}

function thrownRow(thrown) {
  const e = thrown?.entry;
  if (!e?.state) return '';
  const pg = roundProgress(e.state), done = (pg.scored || 0) + (pg.pickedUp || 0);
  const when = dayText(e.startedAt || thrown.at || Date.now());
  const holes = done ? plural(done, 'hole') : pg.started ? plural(pg.started, 'hole') + ' started' : 'No holes scored';
  return '<section class="hm-thrown ch-banner" aria-label="Round discarded"><span class="hm-thrown-ic" aria-hidden="true">' + icon('undo') + '</span><span class="hm-thrown-words"><b>Round discarded</b><span>' + esc(when + ' · ' + holes) + '</span></span>' +
    '<button type="button" class="btn btn-quiet btn-sm hm-thrown-btn" data-home="bring-back">Restore round</button></section>';
}

function restoredBanner(r) {
  if (!r) return '';
  if (typeof r === 'string') return '<p class="hm-restored ch-banner" role="status"><span class="hm-saved-tick" aria-hidden="true">' + icon('check') + '</span><b>' + esc(r) + '</b></p>';
  const bits = [Number.isInteger(r.rounds) ? plural(r.rounds, 'round') : 'your rounds', r.bag && 'your bag', r.handicap && 'your handicap'].filter(Boolean);
  const text = 'Restored: ' + (bits.length > 1 ? bits.slice(0, -1).join(', ') + ' and ' + bits.at(-1) : bits[0]);
  return '<p class="hm-restored ch-banner" role="status"><span class="hm-saved-tick" aria-hidden="true">' + icon('check') + '</span><b>' + esc(text) + '</b></p>';
}

function tile(act, ic, label) {
  return '<button type="button" class="ch-tile" data-home="' + act + '">' +
    '<span class="ch-tile-ic" aria-hidden="true">' + icon(ic) + '</span>' +
    '<span class="ch-tile-lbl">' + esc(label) + '</span></button>';
}

export function updateHomeWeather(root, sample, now = Date.now()) {
  const scene = root.querySelector('.rh-scene');
  if (!scene) return;
  const {light, sky, weather} = homeAtmosphere(HOLES[1].source, now, sample);
  const line = scene.querySelector('.hm-weather');
  if (line) {
    const label = sky === 'neutral' ? '' : weatherAppearance(weather?.weatherCode, light === 'night' ? 0 : 1).label;
    const text = [label, Number.isFinite(weather?.tempC) ? Math.round(weather.tempC) + '°' : '', windWords(weather)].filter(Boolean).join(' · ');
    if (line.textContent !== text) line.textContent = text;
    line.hidden = !text;
  }
}

let restoredNote = null;
export function renderHome(root, ctx) {
  const {book, setup = {}} = ctx, active = book.active, state = active?.state;
  const progress = active ? roundProgress(state) : null;
  const playing = !!active && (active.startedExplicitly || progress.hasProgress);
  if (ctx.restored) restoredNote = ctx.restored;
  if (playing) restoredNote = null;
  const restored = restoredNote;
  const type = playing ? (state.mode === 'distances' ? 'competition' : active.source === 'practice' ? 'practice' : 'casual') : (setup.typeChosen || setup.type || 'casual');
  const compPlaying = playing && type === 'competition';
  const coverHole = playing && HOLE_NUMBERS.includes(state?.hole) ? state.hole : (HOLE_NUMBERS.includes(setup.startHole) ? setup.startHole : 1);
  const tee = playing ? (state.tee || 'white') : (setup.tee || 'white');
  const card = playing ? (state.card || setup.card || 'men') : (setup.card || 'men');
  const playerName = ctx.clubhouseTrial ? 'Jamie' : (ctx.profile?.name || '');
  const firstName = playerName && playerName !== 'Golfer' ? playerName.trim().split(/\s+/)[0] : '';
  const initials = initialsOf(playerName);
  const done = playing ? (progress.scored || 0) + (progress.pickedUp || 0) : 0;
  const pct = Math.max(0, Math.min(100, Math.round((done / 18) * 100)));
  const activeHoleInfo = playing ? holeInfo(coverHole, tee, card) : null;
  const thruPar = playing && done > 0 && !progress.pickedUp && Number.isFinite(progress.toPar)
    ? ' · ' + (progress.toPar === 0 ? 'E' : (progress.toPar > 0 ? '+' + progress.toPar : progress.toPar)) + ' thru ' + done : '';
  // The hero has room for the weather already, so the buttons never move when it arrives. None at all in a competition round.
  const weatherLine = compPlaying ? '' : '<p class="hm-weather hc-weather" hidden></p>';
  const heroMiddle = '<div class="ch-title-wrap">' + (playing
    ? '<h1 class="ch-title">Hole ' + coverHole + (activeHoleInfo?.par ? ' · Par ' + activeHoleInfo.par : '') + '</h1>' +
      '<p class="ch-sub"><span>' + done + ' of 18 holes played' + esc(thruPar) + (progress.pickedUp ? ' · ' + progress.pickedUp + ' picked up' : '') + '</span></p>'
    : '<h1 class="ch-title">' + esc(firstName ? 'Welcome back, ' + firstName : 'Welcome') + '</h1>') + weatherLine + '</div>';

  root.dataset.page = 'home';
  root.innerHTML = '<div class="player-home rh-scene ch-home' + (compPlaying ? ' ch-comp' : '') + (playing ? ' ch-is-playing' : '') + '">' +
    '<section class="ch-hero">' +
      '<img class="ch-hero-img" alt="" width="720" height="740" src="' + coverOf(coverHole) + '">' +
      '<div class="ch-hero-scrim" aria-hidden="true"></div>' +
      '<header class="ch-top">' +
        '<span class="ch-brand"><img class="ch-crest" src="icons/crest.webp" alt="" width="28" height="28"><span>Roscommon Golf Club</span></span><span class="hc-top-btns">' + lookButton() +
        (initials
          ? '<button type="button" class="ch-avatar" data-home="settings" aria-label="' + esc(playerName + ' · Profile and settings') + '">' + esc(initials) + '</button>'
          : '<button type="button" class="ch-signin" data-home="settings" aria-label="Profile and settings">Profile</button>') +
      '</span></header>' +
      heroMiddle +
    '</section>' +
    '<div class="ch-main">' +
      (ctx.clubhouseTrial ? '<button class="set-row ch-banner" type="button" data-home="exit-test"><span><b>Exit test</b><small>Jamie’s test round stays in this tab.</small></span>' + icon('chevron') + '</button>' : '') +
      restoredBanner(restored) +
      (playing ? '' : thrownRow(ctx.thrownAway)) +
      (ctx.earlierCount ? '<button type="button" class="set-row ch-banner" data-home="earlier"><span><b>Recover earlier rounds</b><small>Choose the rounds you played on this phone.</small></span>' + icon('chevron') + '</button>' : '') +
      (playing ? playingCard({type, state, tee, hole:coverHole, done, pct, at:!ctx.clubhouseTrial && ctx.savedAt ? clock(ctx.savedAt) : '', trial:ctx.clubhouseTrial})
        : startCard(setup, ctx.caddieOn)) +
      (playing ? '' : yourGameStrip(ctx.stats)) +
      '<nav class="ch-grid" aria-label="Clubhouse">' +
        tile('rounds', 'rounds', 'My rounds') +
        tile('stats', 'stats', 'Statistics') +
        tile('bag', 'bag', 'My bag') +
        tile('course', 'guide', 'Course guide') +
        tile('gain-zone', 'gain', 'Gain Zone') +
        tile('improve', 'improve', 'Improve') +
      '</nav>' +
      '<div class="hc-end"><p class="ch-foot">' + (ctx.clubhouseTrial ? 'Test round only. Your own scorecard stays separate.' : ctx.designPreview ? 'This preview keeps shots only until you reload or exit.' : 'Rounds are kept on this phone. Back them up in your profile.') + '</p>' +
      mapCredits + '</div>' +
    '</div>' +
  '</div>';

  updateHomeWeather(root, ctx.weather);
  const menu = root.querySelector('.hc-look-menu'), lookBtn = root.querySelector('[data-look-menu]');
  const showLooks = open => { menu.hidden = !open; lookBtn.setAttribute('aria-expanded', String(open)); };
  root.onkeydown = event => { if (event.key === 'Escape' && !menu.hidden && menu.isConnected) { showLooks(false); lookBtn.focus(); } };
  root.onclick = event => {
    if (!menu.isConnected) return;
    const pick = event.target.closest('[data-look-pick]');
    if (pick) {
      const now = setLook(pick.dataset.lookPick);
      for (const b of menu.children) b.setAttribute('aria-pressed', String(b.dataset.lookPick === now));
      lookBtn.setAttribute('aria-label', 'Screen look: ' + LOOK_NAMES.find(l => l[0] === now)[1]);
      showLooks(false); lookBtn.focus({preventScroll:true});
      return;
    }
    if (event.target.closest('[data-look-menu]')) { showLooks(menu.hidden); return; }
    if (!menu.hidden) { showLooks(false); if (!event.target.closest('.hc-look')) return; }
    const kind = event.target.closest('[data-set-type]');
    if (kind) {
      // Only the card is drawn again, from the setup as saved. Both types share one tee and one tracking choice; the playing handicap differs.
      if (kind.getAttribute('aria-pressed') === 'true') return;
      const next = ctx.on('set-type', kind.dataset.setType);
      kind.closest('.hc-round').outerHTML = startCard(next || {...setup, type:kind.dataset.setType, typeChosen:kind.dataset.setType}, ctx.caddieOn);
      root.querySelector('[data-set-type="' + kind.dataset.setType + '"]')?.focus({preventScroll:true});
      return;
    }
    const b = event.target.closest('[data-home]');
    if (!b || !root.contains(b)) return;
    ctx.on(b.dataset.home, b.dataset.id);
  };
}

export function previewHtml(unit='yd',tee='white',card='men') {
  return '<div class="sheet-head"><h2 class="sheet-title">Plan a hole</h2><button type="button" class="btn btn-line" data-act="close">Close</button></div>' +
    '<p class="muted">' + esc(teeName(tee || 'white')) + ' tees · No GPS, shots or scoring</p><div class="preview-grid">' +
    HOLE_NUMBERS.map(n => '<button type="button" class="pv-tile" data-act="hole:' + n + '"><b>The ' + ordinal(n) +
      '</b><span>' + esc(holeLine(holeInfo(n,tee || 'white',card),unit,true)) + '</span><small>' + (hasPlayViews(n) ? 'Plan and 3D' : 'Plan') + '</small></button>').join('') + '</div>';
}
function holeLine(h, unit, hasTee) {
  return [h.par && 'Par ' + h.par, hasTee && distanceText(h, unit), h.index && 'SI ' + h.index].filter(Boolean).join(' · ');
}

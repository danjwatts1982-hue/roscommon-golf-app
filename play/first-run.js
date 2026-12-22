// Release 2 (package D): first run, the three steps after "Who's playing today?" (item 7; frames J1-3, J1-3b, J1-4).
// Route setup/<step>, drawn into #pageRoot by app.js. Reads and writes only through ctx, except two things the
// browser itself answers: the location question (asked here, before any round exists) and what this phone can prove
// for the ready ticks (location accuracy, the offline copy, the battery where the browser reports it).
//
// ctx (built by app.js firstRunCtx()) = {
//   unit:'m'|'yd', prefs, profile ({preferredCard}), setup (homeSetup(): tee is the default when none is picked, startHole,
//   typeChosen), comfort (comfortLevel(prefs)), hasCarries() -> bool, setComfort(level), setCard(card) -> Promise, setTee(tee),
//   setRoundType(type) [42.0.1: 'casual' | 'competition', saved as Home's round-type choice is],
//   useTypicalBag(), openCarries(), teeOff({type}) [42.0.1: starts the round in that mode],
//   go(step | 'home') [default location.hash = 'setup/' + step], exit() [optional]
// }
// 42.0.1 (review 03, fix 5): Ready to play offers Casual round | Competition, as Home's start card does, and "Tee off on the
// 1st" starts the round in the mode chosen. The choice is drawn only when the app can honour it (ctx.setRoundType).
// ctx.askLocation / ctx.location are not used: no round exists yet, so the browser is asked directly here.
import {readLook, setLook} from './looks.js?v=ux-r451260r1';
import {comfortChoicesHtml, COMFORT_LEVELS} from './comfort.js?v=ux-r451260r1';
import {esc, icon, ordinal, sheetOpen, openSheet} from './ui.js?v=ux-r451260r1';
import {defaultTeeForCard, holeInfo, scoringCard, teeChoices, teeName, teeOffCardNote, TEE_COLORS} from './tee-cards.js?v=ux-r451260r1';
import {holeWord, teeReference} from './course.js?v=ux-r451260r1';
import {formatIndex, validIndex} from './whs.js?v=ux-r451260r1';
import {handicapText} from './round-card.js?v=ux-r451260r1';

export const FIRST_RUN_STEPS = ['ready'];
// One-shot, per tab (sessionStorage), device level: {v:1, player, step, level, tee, askName, gps}
// welcome.js writes the same key by name (it does not import this module, to stay out of the landing page's graph).
export const FIRST_RUN_KEY = 'roscommon.first-run.v1';

function session() { try { return globalThis.sessionStorage || null; } catch { return null; } }
export function readFirstRun(player) {
  try {
    const flag = JSON.parse(session()?.getItem(FIRST_RUN_KEY) || 'null');
    return flag && flag.v === 1 && (!player || !flag.player || flag.player === player) ? flag : null;
  } catch { return null; }
}
function writeFirstRun(patch) {
  try { session()?.setItem(FIRST_RUN_KEY, JSON.stringify({...(readFirstRun() || {v:1}), ...patch, v:1})); } catch {}
}
export function clearFirstRun() { try { session()?.removeItem(FIRST_RUN_KEY); } catch {} }

// ---- what the phone can prove (D13: only ticks the phone can prove) ----
const loc = {state:'unknown', accuracy:null};
let locListeners = new Set();
const tellLocation = () => { for (const fn of [...locListeners]) fn(); };
function askLocation() {
  if (!globalThis.navigator?.geolocation) { loc.state = 'unavailable'; tellLocation(); return; }
  if (loc.state === 'asking') return;
  loc.state = 'asking';
  loc.accuracy = null;
  const failed = e => {
    loc.state = e?.code === 1 ? 'denied' : 'unavailable'; tellLocation();
  };
  try {
    navigator.geolocation.getCurrentPosition(p => {
      loc.state = 'granted'; loc.accuracy = Number.isFinite(p.coords?.accuracy) ? p.coords.accuracy : null; tellLocation();
    }, failed, {enableHighAccuracy:true, timeout:20000, maximumAge:30000});
  } catch (e) {
    // Embedded browsers can refuse immediately. Scoring must remain available.
    failed(e);
  }
}
// What is known now about location on this phone and site: 'unavailable' (no location in this browser), else the last answer.
const locationNow = () => !globalThis.navigator?.geolocation || (globalThis.isSecureContext === false) ? 'unavailable' : loc.state;
async function locationPermission() {
  try { return (await navigator.permissions?.query({name:'geolocation'}))?.state || 'prompt'; } catch { return 'prompt'; }
}
async function batteryLevel() {
  try { const b = await navigator.getBattery?.(); return b ? {level:Math.round(b.level * 100), charging:!!b.charging} : null; } catch { return null; }
}

// ---- pieces ----
const tick = '<span class="fr-tick" aria-hidden="true">' + icon('check') + '</span>';
const blueTick = '<span class="fr-tick fr-tick-blue" aria-hidden="true">' + icon('check') + '</span>';
const alert = '<span class="fr-tick fr-tick-warn" aria-hidden="true"><svg class="ic" viewBox="0 0 24 24"><path d="M12 4 2.8 20h18.4zM12 10v4.5"/><circle cx="12" cy="17.3" r=".6" fill="currentColor"/></svg></span>';
const disc = tee => '<span class="tee-disc tee-disc-' + tee + ' fr-disc">' + teeName(tee)[0] + '</span>';
const cardName = card => card === 'women' ? 'Women’s card' : 'Men’s card';
// Read ctx the way app.js builds it, with the plain names as a fallback.
const ctxCard = ctx => (ctx.card ?? ctx.setup?.card ?? ctx.profile?.preferredCard) === 'women' ? 'women' : 'men';
const ctxTee = ctx => ctx.tee ?? ctx.setup?.tee;
const ctxStart = ctx => ctx.startHole ?? ctx.setup?.startHole;
const ctxCarries = ctx => typeof ctx.hasCarries === 'function' ? !!ctx.hasCarries() : !!ctx.hasCarries;
// Unified round types (Fix 1 & Fix 2): Casual | Competition (handicap counting).
const ROUND_TYPES = [['casual', 'Casual'], ['competition', 'Competition']];
const offersType = ctx => typeof ctx.setRoundType === 'function';
const readyType = (ctx, flag) => ['casual', 'competition'].includes(flag.type) ? flag.type
  : (ctx.setup?.typeChosen ?? ctx.setup?.type) === 'competition' ? 'competition' : 'casual';

function top(step, n) {
  return '<div class="fr-top"><button type="button" class="btn btn-quiet btn-sm fr-back" data-fr="back">' + icon('left') + 'Back</button>' +
    '<span class="fr-step">Step ' + n + ' of 4</span></div>';
}
function row(key, lead, title, line, mark) {
  return '<div class="fr-row" data-row="' + key + '">' + (lead || '') + '<span class="fr-row-words"><b>' + title + '</b>' + (line ? '<span>' + line + '</span>' : '') + '</span>' + (mark || '') + '</div>';
}

// 42.0.7 (item 12): the tees offered are the card's (men Blue, White, Green; women Green, Red). The tee shown is the one
// tapped here, else one kept from before, else the card's default (White for men, Red for women), so the tee row always
// shows what Continue keeps. A tee chosen that is not on the card shown stays chosen, with one plain line, until another is.
function teeShown(ctx, flag, card) {
  if (TEE_COLORS.includes(flag.tee)) return flag.tee;
  const stored = ctxTee(ctx);
  if (TEE_COLORS.includes(stored) && stored !== defaultTeeForCard(ctxCard(ctx))) return stored;
  return defaultTeeForCard(card);
}
function teeRow(tee, card) {
  const note = teeOffCardNote(tee, card);
  return '<div class="fr-tees" role="group" aria-labelledby="frTeeLabel"' + (note ? ' aria-describedby="frTeeNote"' : '') + '>' +
    teeChoices(card, tee).map(t => '<button type="button" class="fr-tee" data-fr="tee" data-id="' + t + '" aria-pressed="' + (t === tee) + '">' + disc(t) + '<span>' + teeName(t) + '</span></button>').join('') + '</div>' +
    (note ? '<p class="fr-tee-note" id="frTeeNote">' + esc(note) + '</p>' : '');
}
function comfortStep(ctx, flag) {
  const level = COMFORT_LEVELS.includes(flag.level) ? flag.level : 'score';
  const card = flag.card || ctxCard(ctx);
  const tee = teeShown(ctx, flag, card);
  return top('comfort', 2) +
    '<h1 class="fr-title" tabindex="-1">How do you like your golf?</h1>' +
    comfortChoicesHtml(level, 'How do you like your golf?') +
    '<p class="fr-hint">Change this later in your profile.</p>' +
    '<div class="fr-group">' +
      '<span class="fr-label" id="frCardLabel">Your card · Sets par and your shots</span>' +
      '<div class="seg fr-cards" role="group" aria-labelledby="frCardLabel">' +
        ['men', 'women'].map(c => '<button type="button" data-fr="card" data-id="' + c + '" aria-pressed="' + (c === card) + '">' + cardName(c) + '</button>').join('') + '</div>' +
      '<span class="fr-label" id="frTeeLabel">Choose your tees</span>' +
      '<div class="fr-tee-slot">' + teeRow(tee, card) + '</div>' +
    '</div>' +
    '<button type="button" class="btn btn-gold fr-go" data-fr="next">Continue</button>';
}

// 42.0.7 (item 6, review p3): no sample "Allow" that looks tappable. Two real buttons: "Use my location" asks the browser,
// which shows the phone's own question, and "Keep score without GPS" goes on without asking. What the page says follows
// what the browser reports (Permissions API where it answers): asked before and refused, the gold button is the way on
// without GPS, because the phone will not ask again; no location in this browser at all, there is only that way on.
function locationWords(state) {
  if (state === 'denied') return {title:'Location access denied', lead:'Location is blocked for this site', line:'You can still keep score. To use GPS later, allow location for this site in your browser’s settings.'};
  if (state === 'unavailable') return {title:'GPS unavailable', lead:'No location fix is available right now', line:'You can still keep score.'};
  if (state === 'granted') return {title:'Your location on the course', lead:'Location is already on for this site', line:'Use GPS to measure distances and mark shots on the course.'};
  return {title:'One thing your phone will ask', lead:'Tap Use my location and your phone asks first', line:'Use GPS to measure distances and mark shots on the course.'};
}
const pinMark = '<span class="fr-tick fr-tick-pin" aria-hidden="true">' + icon('pin') + '</span>';
function locationStep(state) {
  const w = locationWords(state);
  const blocked = state === 'denied' || state === 'unavailable';
  const canRetry = !!globalThis.navigator?.geolocation && globalThis.isSecureContext !== false;
  const use = '<button type="button" class="btn ' + (blocked ? 'btn-quiet' : 'btn-gold') + ' fr-loc-use" data-fr="use-location">' + icon('pin') + (blocked ? 'Try my location again' : 'Use my location') + '</button>';
  const skip = '<button type="button" class="btn ' + (blocked ? 'btn-gold' : 'btn-quiet') + ' fr-loc-skip" data-fr="no-gps">Keep score without GPS</button>';
  return top('location', 3) +
    '<h1 class="fr-title" tabindex="-1">' + esc(w.title) + '</h1>' +
    '<div class="fr-card fr-ask" data-loc-state="' + esc(state) + '">' +
      '<p class="fr-ask-line">' + (blocked ? alert : state === 'granted' ? tick : pinMark) + '<span><b>' + esc(w.lead) + '.</b> ' + esc(w.line) + '</span></p>' +
    '</div>' +
    '<p class="fr-hint">Without GPS, the hole screen measures from the tee and you can place your ball on the map.</p>' +
    '<div class="fr-loc-actions">' + (!canRetry ? skip : blocked ? skip + use : use + skip) + '</div>';
}

function locationRow(unit, skipped = false) {
  const within = a => 'Within ' + Math.max(1, Math.round(unit === 'yd' ? a * 1.0936 : a)) + (unit === 'yd' ? ' yd' : ' m');
  // 42.0.7: the golfer chose "Keep score without GPS": the row says so (his choice, so no warning sign), whatever the phone allows.
  if (skipped) return row('location', '', 'Keeping score without GPS', 'The middle distance is from the tee to the green centre until you place the ball.', '');
  if (loc.state === 'granted' && Number.isFinite(loc.accuracy) && loc.accuracy <= 30) return row('location', '', 'We can see where you are', within(loc.accuracy), tick);
  if (loc.state === 'granted') return row('location', '', 'Finding where you are', Number.isFinite(loc.accuracy) ? within(loc.accuracy) + ' so far · Sharper outdoors' : 'Sharper outdoors', '');
  if (loc.state === 'asking' || loc.state === 'unknown') return row('location', '', 'Looking for where you are', 'Answer your phone if it asks', '');
  if (loc.state === 'denied') return row('location', '', 'Location off', 'You can still keep score', alert);
  if (loc.state === 'prompt') return row('location', '', 'Location not asked yet', 'Turn it on from the hole screen', '');
  return row('location', '', 'Location not available', 'You can still keep score', alert);
}
function offlineRow({state, maps} = {}) {
  const again = '<button type="button" class="btn btn-quiet btn-sm" data-fr="offline-retry">Retry</button>';
  switch (state) {
    case 'ready': return row('offline', '', 'Course saved on this phone', 'Offline scoring · 18 of 18 hole maps ready', blueTick);
    case 'partial': return row('offline', '', 'Offline scoring ready', maps + ' of 18 hole maps saved', again);
    case 'waiting': return row('offline', '', 'Update waiting', 'After your round, close all Roscommon tabs and reopen with signal.', '');
    case 'full': return row('offline', '', 'Not enough offline storage', 'Free up space and retry. Keep this site’s data to protect saved rounds.', again);
    case 'unavailable': return row('offline', '', 'Offline copy unavailable', 'Open in your browser with a connection.', window.roscommonOffline ? again : '');
    case 'unverified': return row('offline', '', 'Offline copy unconfirmed', 'Check your connection and try again.', again);
    case 'retrying': return row('offline', '', 'Checking offline copy', 'Keep the app open with signal.', '');
    default: return row('offline', '', 'Saving the course on this phone', 'Keep the app open with signal for a moment', '');
  }
}
function batteryRow(b) {
  if (!b) return '';
  if (b.charging) return row('battery', '', 'Battery ' + b.level + '%', 'Charging', tick);
  return b.level >= 60 ? row('battery', '', 'Battery ' + b.level + '%', 'Not charging', tick)
    : row('battery', '', 'Battery ' + b.level + '%', 'Charge it if you can', alert);
}

// The shell and each map are checked by the actual service workers. The
// initial state is deliberately neutral, even on a previously cached visit.
export const offlinePill = () => '<button type="button" class="fr-pill" data-slot="offline-pill" aria-haspopup="dialog">Checking offline…</button>';
export function watchOffline(page) {
  const button = page.querySelector('[data-slot="offline-pill"]');
  if (!button) return;
  let latest = {state:'checking'}, panel, timer, token = 0;
  function paint(status) {
    latest = status;
    const {state,maps} = status;
    const ready = state === 'ready' && maps === 18;
    const count = Number.isInteger(maps) ? maps + ' of 18' : 'Checking…';
    const labels = {checking:'Checking offline…', retrying:'Checking offline…', waiting:'Update waiting',
      saving:Number.isInteger(maps) ? 'Saving · ' + count : 'Saving course…', partial:count + ' maps · Retry', full:'Storage full', unavailable:'Offline unavailable', unverified:'Offline check'};
    const label = ready ? '18 holes ready offline' : labels[state] || 'Check offline';
    button.classList.toggle('is-ready', ready);
    button.innerHTML = (ready ? icon('check') : '') + '<span>' + esc(label) + '</span>';
    if (!panel?.body.isConnected) return;
    const note = {full:'Free up space on this phone, then retry. Keep this site’s data to protect your rounds.',
      waiting:'After your round, close all Roscommon tabs and reopen with signal to finish the update.',
      partial:'Some maps are missing. Reconnect and retry to finish saving the course.',
      unavailable:'Use a browser with offline storage and a secure connection.',
      unverified:'The offline copy could not be verified. Check your connection and retry.'};
    const saving = ['checking','saving','retrying'].includes(state);
    const core = ready || state === 'partial' ? 'Ready' : status.core ? 'Downloaded' : saving ? 'Checking…' : 'Unconfirmed';
    panel.body.querySelector('[data-check]').innerHTML =
      '<p>' + (ready ? 'The scorecard and all 18 hole maps are available offline.' : note[state] || 'Stay connected until the course is ready. You can play while it downloads.') + '</p>' +
      '<div class="offline-line">Scorecard <b>' + core + '</b></div>' +
      '<div class="offline-line">Hole maps <b>' + count + '</b></div>' +
      '<progress max="18" ' + (Number.isInteger(maps) ? 'value="' + maps + '"' : '') + ' aria-label="Hole maps saved"></progress>';
    panel.body.querySelector('[data-act="retry"]').hidden = ready || saving || state === 'waiting' || !window.roscommonOffline;
  }
  async function check(retry = false, started = Date.now()) {
    if (!button.isConnected) return;
    clearTimeout(timer);
    const my = ++token;
    if (retry) paint({state:'retrying'});
    let result;
    try { result = await window.roscommonOffline?.(retry); } catch { result = {state:'unverified'}; }
    if (!button.isConnected || token !== my) return;
    if (result?.state === 'saving') {
      if (Date.now() - started < 90000) timer = setTimeout(() => check(false, started), 1200);
      else result = {state:'unverified'};
    }
    paint(result || {state:'unavailable'});
  }
  button.onclick = () => {
    panel = openSheet({name:'offline-status',label:'Offline access',scrim:true,textScale:true,
      html:'<div class="offline-info"><h2>Offline access</h2><div data-check aria-live="polite"></div>' +
        '<button type="button" class="btn btn-line wide" data-act="retry" hidden>Retry download</button>' +
        '<button type="button" class="btn btn-gold wide" data-act="done">Done</button></div>',
      onClick(act, b, sheet) { if (act === 'retry') check(true); else sheet.close('done'); }});
    paint(latest);
    if (latest.state !== 'retrying') check();
  };
  check();
}
const modeHelper = type => type === 'competition'
  ? '<p class="rs2-comp-note fr-locked"><span>Flat distances only. Caddie and plays-like are off.</span></p>'
  : '';
function modeChoice(type) {
  return '<div class="fr-group fr-mode">' +
    '<div class="rs2-seg fr-types" role="group" aria-label="Round type">' +
      ROUND_TYPES.map(([id, words]) => '<button type="button" class="ph-type" data-fr="type" data-id="' + id + '" aria-pressed="' + (id === type) + '">' +
        (id === 'competition' && type === id ? icon('lock') : '') + '<span>' + words + '</span></button>').join('') +
    '</div>' + modeHelper(type) + '</div>';
}
function readyHandicapRow(ctx, tee, comp) {
  const s = ctx.setup || {};
  let value = comp ? 'Add for points' : 'Add (optional)';
  let highlight = comp;
  if (s.needsHandicapConfirm) {
    value = 'Check handicap';
  } else if (s.handicapRating === null && s.handicap == null) {
    value = 'No rating · Set manually';
  } else if (validIndex(s.handicapIndex)) {
    value = formatIndex(s.handicapIndex) + (s.handicap != null ? ' · Playing ' + handicapText(s.handicap) : '');
    highlight = false;
  } else if (s.handicap != null) {
    value = 'Playing ' + handicapText(s.handicap);
    highlight = false;
  }
  return '<button type="button" class="fr-u-row" data-row="handicap" data-fr="handicap">' +
    '<span class="fr-u-lbl">' + (s.handicapMethod === 'manual' || !s.handicapRating ? 'Handicap' : 'Handicap Index') + '</span>' +
    '<span class="fr-u-val' + (highlight ? ' is-accent' : '') + '">' + esc(value) + '<span class="rs2-chev" aria-hidden="true">' + icon('chevron') + '</span></span></button>';
}
let frSettingsOpen = false;
function readyStep(ctx, flag) {
  const tee = TEE_COLORS.includes(ctxTee(ctx)) ? ctxTee(ctx) : TEE_COLORS.includes(flag.tee) ? flag.tee : 'white';
  const card = ctxCard(ctx) || flag.card;
  const start = Number.isInteger(ctxStart(ctx)) && ctxStart(ctx) >= 1 && ctxStart(ctx) <= 18 ? ctxStart(ctx) : 1;
  const startInfo = holeInfo(start, tee, card);
  const carries = ctxCarries(ctx);
  const type = readyType(ctx, flag), comp = type === 'competition';
  const rawLevel = COMFORT_LEVELS.includes(flag.level) ? flag.level : ctx.setup?.tracking === false ? 'score' : ctx.comfort === 'caddie' ? 'caddie' : 'shots';
  const tracking = rawLevel !== 'score';
  const caddieOn = flag.caddie ?? (ctx.comfort === 'caddie');
  const unit = ctx.unit === 'yd' ? 'yd' : 'm';
  const canGps = !!globalThis.navigator?.geolocation && globalThis.isSecureContext !== false;
  const gpsOn = canGps && flag.gps !== false;
  const estimate = teeReference(start, tee);
  const showName = flag.askName !== false && (flag.askName === true || !ctx.profile?.name || ctx.profile.name === 'Golfer');
  const draftName = typeof flag.draftName === 'string' ? flag.draftName : (ctx.profile?.name && ctx.profile.name !== 'Golfer' ? ctx.profile.name : '');
  const nameCard = showName
    ? '<div class="fr-name-card">' +
        '<label class="fr-name-lbl" for="frNameInput">Guest</label>' +
        '<input id="frNameInput" class="fr-name-input" type="text" maxlength="24" autocomplete="given-name" autocapitalize="words" enterkeyhint="done" aria-label="Player name (optional)" placeholder="Add name (optional)" value="' + esc(draftName) + '">' +
      '</div><p class="fr-name-err" role="alert" hidden></p>'
    : '';
  const styleChoices = '<div class="fr-group fr-style-group">' +
    '<span class="fr-label" id="frStyleLabel">Play style</span>' +
    '<div class="rs2-seg rs2-seg-2" role="group" aria-labelledby="frStyleLabel">' +
      '<button type="button" data-fr="play-style" data-id="score" aria-pressed="' + String(!tracking) + '">Score only</button>' +
      '<button type="button" data-fr="play-style" data-id="shots" aria-pressed="' + String(tracking) + '">Track shots</button>' +
    '</div>' +
    (!comp
      ? '<div class="rs2-card rs2-caddie-card">' +
          '<button type="button" class="rs2-toggle-row" role="switch" aria-checked="' + String(caddieOn) + '" data-fr="toggle-caddie">' +
            '<span class="rs2-ic" aria-hidden="true">' + icon('caddie') + '</span>' +
            '<span class="rs2-copy"><b>Caddie</b><small>' + (caddieOn ? 'Club advice and plays-like on.' : 'Off · Flat distances only.') + '</small></span>' +
            '<span class="rs2-sw" aria-hidden="true"><i></i></span></button>' +
        '</div>'
      : '') +
    '</div>';
  const distances = !comp && caddieOn && !carries
    ? '<button type="button" class="rs2-carries-link fr-link" data-fr="carries">Sample bag · <b>Set my distances ›</b></button>' : '';
  const settingsSummary = 'Hole ' + start + ' · ' + (unit === 'm' ? 'Metres' : 'Yards') + ' · ' + (canGps ? (gpsOn ? 'GPS with permission' : 'GPS off') : 'GPS unavailable');
  const exceptionNote = !gpsOn && canGps
    ? '<p class="rs2-gps-note">GPS is off. Check the tee marker and place your ball on the map.</p>'
    : estimate?.tag === 'estimated'
      ? '<p class="rs2-amber-note">Estimated tee · Check today’s marker on the map.</p>'
      : '';
  const footHint = comp
    ? '<p class="fr-foot-hint">Personal copy on this phone.<br>Submit your score through the club.</p>' : '';
  return '<div class="fr-scroll-body">' +
    '<div class="fr-top fr-top-unified">' +
      '<button type="button" class="btn btn-quiet btn-sm fr-back" data-fr="back">' + icon('left') + 'Back</button>' +
      offlinePill() +
    '</div>' +
    '<h1 class="fr-title" tabindex="-1">Ready to play</h1>' +

    nameCard +
    (offersType(ctx) ? modeChoice(type) : '') +
    styleChoices +
    '<section class="fr-card fr-ready fr-ready-unified" aria-label="Course and handicap">' +
      '<button type="button" class="fr-u-row" data-row="tees" data-fr="open-tees">' +
        '<span class="fr-u-lbl">Tees &amp; card</span>' +
        '<span class="fr-u-val"><i class="fr-tee-dot fr-tee-dot-' + esc(tee) + '" aria-hidden="true"></i>' + esc(teeName(tee) + ' · ' + (card === 'women' ? 'Women’s' : 'Men’s')) + '<span class="fr-u-gold">Change ›</span></span></button>' +
      readyHandicapRow(ctx, tee, comp) +
    '</section>' +
    '<section class="rs2-card rs2-settings-card' + (frSettingsOpen ? ' is-open' : '') + '" aria-label="Course and phone settings">' +
      '<button type="button" class="rs2-settings-toggle" data-fr="toggle-settings" aria-expanded="' + String(frSettingsOpen) + '" aria-controls="frSettingsPanel">' +
        '<span class="rs2-settings-copy"><b>Course &amp; phone settings</b><small>' + esc(settingsSummary) + '</small></span>' +
        '<span class="rs2-chev rs2-settings-chev" aria-hidden="true">' + icon('chevron') + '</span>' +
      '</button>' +
      '<div class="rs2-settings-panel" id="frSettingsPanel"' + (frSettingsOpen ? '' : ' hidden') + '>' +
        '<button type="button" class="fr-u-row" data-row="start-hole" data-fr="start-hole">' +
          '<span class="fr-u-lbl">Starting hole</span>' +
          '<span class="fr-u-val">' + esc(ordinal(start) + (startInfo?.par ? ' · Par ' + startInfo.par : '')) + '<span class="rs2-chev" aria-hidden="true">' + icon('chevron') + '</span></span></button>' +
        '<div class="fr-u-row fr-u-static">' +
          '<span class="fr-u-lbl">Distances</span>' +
          '<div class="rs2-unit-seg" role="group" aria-label="Distance units">' +
            '<button type="button" data-fr="unit" data-id="m" aria-pressed="' + String(unit === 'm') + '">Metres</button>' +
            '<button type="button" data-fr="unit" data-id="yd" aria-pressed="' + String(unit === 'yd') + '">Yards</button>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="fr-u-row fr-u-gps" role="switch" aria-checked="' + String(gpsOn) + '" data-fr="toggle-gps"' + (canGps ? '' : ' disabled') + '>' +
          '<span class="fr-u-lbl">Live GPS</span>' +
          '<span class="fr-u-val">' +
            '<i class="fr-gps-dot" aria-hidden="true"></i>' +
            '<span>' + (canGps ? (gpsOn ? 'Ask on start' : 'Off') : 'Unavailable') + '</span>' +
            '<span class="rs2-sw" aria-hidden="true"><i></i></span>' +
          '</span></button>' +
    '<div class="fr-look-row fr-u-row" role="group" aria-labelledby="frLookLabel"><span class="fr-u-lbl" id="frLookLabel">Screen</span>' +
      '<div class="rs2-unit-seg fr-look-seg">' +
        [['dusk', 'Night'], ['daylight', 'Day'], ['sun', 'Sun']].map(([id, words]) => '<button type="button" data-fr="look" data-id="' + id + '" aria-pressed="' + (id === readLook()) + '">' + words + '</button>').join('') +
      '</div></div>' +
        exceptionNote +
      '</div>' +
    '</section>' +
    distances +
  '</div>' +
  '<div class="fr-foot-sticky">' +
    footHint +
    '<button type="button" class="btn btn-gold fr-go" data-fr="teeoff">' + (ctx.setup?.needsHandicapConfirm ? 'Check handicap' : icon('flag') + 'Start ' + (comp ? 'Competition' : 'Casual') + ' · Hole ' + start) + '</button>' +
  '</div>';
}

// ---- the page ----
let drawn = 0;
export function renderFirstRun(root, _step, ctx = {}) {
  if (!root) return;
  const ticket = ++drawn;
  const name = 'ready';
  const flag = readFirstRun(ctx.profile?.id) || {player:ctx.profile?.id};
  if (flag.step !== name) { clearFirstRun(); writeFirstRun({...flag, step:name}); }
  locListeners = new Set();
  const previousTop = root.querySelector('.fr-scroll-body')?.scrollTop || 0;
  if (root.dataset.page !== 'setup') frSettingsOpen = false;
  root.dataset.page = 'setup';
  root.innerHTML = '<section class="fr-page fr-page-unified" data-step="ready" aria-label="Ready to play">' +
    readyStep(ctx, flag) + '</section>';
  const page = root.firstElementChild;
  page.querySelector('.fr-scroll-body').scrollTop = previousTop;
  const current = () => ticket === drawn && page.isConnected;
  watchOffline(page);

  const nameInput = page.querySelector('#frNameInput');
  const nameErr = page.querySelector('.fr-name-err');
  const showNameErr = msg => {
    if (!nameErr) return;
    nameErr.textContent = msg || '';
    nameErr.hidden = !msg;
  };
  async function commitDraftName() {
    if (!nameInput) return true;
    const cleaned = nameInput.value.trim().replace(/\s+/g, ' ').slice(0, 24);
    writeFirstRun({draftName: cleaned});
    if (!cleaned || cleaned === ctx.profile?.name) { showNameErr(''); return true; }
    if (typeof ctx.setName !== 'function') return true;
    const res = await ctx.setName(cleaned);
    if (res && res.ok === false) {
      showNameErr(res.error || 'Could not save that name.');
      return false;
    }
    showNameErr('');
    return true;
  }
  if (nameInput) {
    nameInput.addEventListener('input', () => {
      writeFirstRun({draftName: nameInput.value});
      showNameErr('');
    });
    nameInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); nameInput.blur(); }
    });
    // Focus changes never commit a profile.
  }

  page.onclick = async event => {
    const b = event.target.closest('[data-fr]');
    if (!b || !page.contains(b)) return;
    const act = b.dataset.fr, id = b.dataset.id;
    if (page.dataset.starting) return;
    if (act === 'type' && offersType(ctx) && ROUND_TYPES.some(([k]) => k === id)) {
      writeFirstRun({type:id});
      ctx.setRoundType(id);
      renderFirstRun(root, name, {...ctx, setup:ctx.getSetup?.() || {...(ctx.setup || {}), type:id, typeChosen:id}});
    } else if (act === 'toggle-settings') {
      frSettingsOpen = !frSettingsOpen;
      renderFirstRun(root, name, ctx);
      if (frSettingsOpen) root.querySelector('#frSettingsPanel')?.scrollIntoView({block:'nearest'});
      else root.querySelector('.fr-scroll-body').scrollTop = 0;
      root.querySelector('[data-fr="toggle-settings"]')?.focus({preventScroll:true});
    } else if (act === 'toggle-caddie') {
      const now = readFirstRun() || {};
      const curLevel = now.level ?? (ctx.setup?.tracking === false ? 'score' : 'shots');
      const curCaddie = now.caddie ?? (ctx.comfort === 'caddie');
      const nextCaddie = !curCaddie;
      const nextLevel = curLevel === 'score' ? 'score' : (nextCaddie ? 'caddie' : 'shots');
      writeFirstRun({caddie: nextCaddie, level: nextLevel});
      renderFirstRun(root, name, {...ctx, comfort: nextLevel});
    } else if (act === 'play-style' && ['score', 'shots', 'track', 'caddie'].includes(id)) {
      const now = readFirstRun() || {};
      const curCaddie = typeof now.caddie === 'boolean' ? now.caddie : (ctx.comfort || 'caddie') === 'caddie';
      const level = id === 'score' ? 'score' : (id === 'caddie' ? 'caddie' : (curCaddie ? 'caddie' : 'shots'));
      writeFirstRun({level, caddie:curCaddie});
      renderFirstRun(root, name, {...ctx, comfort:level});
    } else if (act === 'unit' && (id === 'm' || id === 'yd')) {
      ctx.setUnit?.(id);
      renderFirstRun(root, name, {...ctx, unit:id});
    } else if (act === 'look' && ['dusk', 'daylight', 'sun'].includes(id)) {
      setLook(id);
      renderFirstRun(root, name, ctx);
    } else if (act === 'toggle-gps') {
      const now = readFirstRun() || {};
      const nextGps = now.gps === false;
      writeFirstRun({gps: nextGps});
      renderFirstRun(root, name, ctx);
    } else if (act === 'handicap') {
      ctx.openHandicap?.();
    } else if (act === 'open-tees') {
      ctx.openTees?.();
    } else if (act === 'start-hole') {
      ctx.openStartHole?.();
    } else if (act === 'back') {
      if (typeof ctx.exit === 'function') ctx.exit();
      else location.assign('../#welcome');
    } else if (act === 'carries') {
      ctx.openCarries?.();
      if (!sheetOpen()) return;
      const watch = new MutationObserver(() => {
        if (!current()) { watch.disconnect(); return; }
        if (sheetOpen()) return;
        watch.disconnect();
        renderFirstRun(root, name, ctx);
      });
      watch.observe(document.body, {childList:true});
    } else if (act === 'teeoff') {
      if (ctx.setup?.needsHandicapConfirm) { ctx.openHandicap?.(); return; }
      page.dataset.starting = 'true';
      const ok = await commitDraftName();
      if (!ok || !current()) { delete page.dataset.starting; nameInput?.focus(); return; }
      if (!ctxCarries(ctx)) ctx.useTypicalBag?.();
      const now = readFirstRun() || {};
      const type = offersType(ctx) ? readyType(ctx, now) : null;
      if (type) ctx.setRoundType(type);
      const tracking = now.level ? now.level !== 'score' : ctx.setup?.tracking !== false;
      ctx.setPlayStyle?.(tracking, now.caddie ?? (ctx.comfort === 'caddie'), type);
      clearFirstRun();
      const arg = {type, gps:now.gps !== false};
      if (Object.keys(arg).length) ctx.teeOff?.(arg); else ctx.teeOff?.();
    }
  };
  page.querySelector('.fr-title')?.focus?.({preventScroll:true});
}

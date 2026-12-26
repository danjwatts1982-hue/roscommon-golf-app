// The Home setup choices are drafts until the golfer picks a tee/hole or saves.
import {OFFER_SCORE_ONLY} from './comfort.js?v=ux-r451317r1';
import {esc, icon, openSheet, ordinal, plural} from './ui.js?v=ux-r451317r1';
import {HOLE_NUMBERS, teeReference} from './course.js?v=ux-r451317r1';
import {TEE_COLORS, teeName, teeTotal, scoringCard, defaultCardForTee, resolveRoundCard, teeChoices, teeOffCardNote} from './tee-cards.js?v=ux-r451317r1';

import {calculateHandicap, formatIndex, parseIndex, teeRating} from './whs.js?v=ux-r451317r1';

const TITLES = {tees: 'Pick your tees', scorecard: 'Scorecard for this round', 'start-hole': 'Starting hole', 'round-setup': 'Your round', handicap: 'Handicap'};
const ROUND_TYPES = [
  ['casual', 'Casual', 'Caddie and plays-like on.'],
  ['competition', 'Competition mode', 'Flat distances · Save on this phone. Submit through your club.']
];

function choice(mark, title, detail, action, value, selected, trailing = '') {
  return '<button type="button" class="hs-choice" data-act="' + action + '" data-value="' + esc(value) +
    '" aria-pressed="' + selected + '">' + mark + '<span class="hs-copy"><span class="hs-choice-title"><strong>' + esc(title) + '</strong>' +
    (trailing ? '<span class="hs-total">' + esc(trailing) + '</span>' : '') + '</span>' +
    (detail ? '<small>' + esc(detail) + '</small>' : '') + '</span><span class="hs-tick">' +
    (selected ? icon('check') : '') + '</span></button>';
}
function segment(action, value, label, selected) {
  return '<button type="button" data-act="' + action + '" data-value="' + esc(value) +
    '" aria-pressed="' + selected + '">' + esc(label) + '</button>';
}
function saveButton(label, disabled = false) {
  return '<button type="button" class="hs-save" data-act="save"' + (disabled ? ' disabled' : '') + '>' + esc(label) + '</button>';
}
function heading(title, detail = '') {
  return '<div class="hs-head"><div><h2 tabindex="-1">' + esc(title) + '</h2>' +
    (detail ? '<p>' + esc(detail) + '</p>' : '') + '</div><button type="button" class="hs-close" aria-label="Close" data-act="dismiss">' +
    icon('close') + '</button></div>';
}
function teeSheet(setup, unit, chosenCard) {
  const hole = setup.startHole || 1;
  // 42.0.7 (item 12): the tees of the round's card only (a stored tee off the card stays listed until another is picked).
  const onCard = chosenCard ?? setup.card ?? defaultCardForTee(setup.tee || 'white');
  const cardObj = scoringCard(onCard);
  const par = cardObj.verified ? cardObj.pars.reduce((s, v) => s + v, 0) : null;
  const cardSwitch = '<div class="hs-segments hs-card-seg" role="group" aria-label="Scorecard">' +
    segment('tee-card', 'men', 'Men’s card', onCard === 'men') +
    segment('tee-card', 'women', 'Women’s card', onCard === 'women') + '</div>';
  return heading('Tees & scorecard', 'Sets tees, par' + (par ? ' (' + par + ')' : '') + ', course rating and stroke index.') +
    cardSwitch +
    '<div class="hs-list">' + teeChoices(onCard, setup.tee).map(tee => {
      const reference = teeReference(hole, tee);
      const exact = reference.referenceTee === tee && ['marked', 'surveyed'].includes(reference.tag);
      const status = exact ? 'Tee spot saved' : 'Tee position estimated';
      const total = teeTotal(tee, unit);
      const distance = Number.isFinite(total) ? total.toLocaleString('en-IE') + ' ' + unit : 'Card length unavailable';
      const rating = teeRating(tee, onCard);
      const detail = rating
        ? 'CR ' + rating.courseRating.toFixed(1) + ' · Slope ' + rating.slopeRating + ' · ' + status
        : cardObj.label + ' · ' + status;
      return choice('<span class="hs-dot hs-dot-' + esc(tee) + '" aria-hidden="true"></span>', teeName(tee) + ' tees',
        detail, 'tee', tee, setup.tee === tee, distance);
    }).join('') + '</div><p class="hs-note">Card distances follow your tee. Your tee choice stays until you change it.</p>';
}
function scorecardSheet(setup) {
  const hole = setup.startHole || 1;
  const selected = setup.card ?? defaultCardForTee(setup.tee || 'white');
  return heading(TITLES.scorecard, 'Sets par and stroke index for all 18 holes.') +
    '<div class="hs-list">' + ['men','women'].map(id => {
      const card = scoringCard(id);
      const par = card.pars.reduce((sum, value) => sum + value, 0);
      const start = 'Hole ' + hole + ' · Par ' + card.pars[hole - 1] + ' · SI ' + card.indexes[hole - 1];
      const unrated = setup.tee && !teeRating(setup.tee, id) ? ' · No verified rating for ' + teeName(setup.tee).toLowerCase() + ' tees' : '';
      return choice('', card.label, start + unrated, 'scorecard', id, selected === id, 'Par ' + par);
    }).join('') + '</div>';
}
function startSheet(setup, grid) {
  const start = setup.startHole || 1;
  if (grid) {
    return heading('Choose a starting hole', 'For this round only') + '<div class="hs-holes">' +
      HOLE_NUMBERS.map(n => '<button type="button" data-act="hole" data-value="' + n + '" aria-label="Hole ' + n +
        '" aria-pressed="' + (n === start) + '">' + n + '</button>').join('') + '</div>';
  }
  return heading(TITLES['start-hole'], 'For this round only') + '<div class="hs-list">' +
    choice('', 'The 1st', '', 'hole', 1, start === 1) +
    choice('', 'The 10th', '', 'hole', 10, start === 10) +
    '<button type="button" class="hs-choice" data-act="all-holes"><span class="hs-copy"><strong>Another hole</strong>' +
    '<small>' + (start !== 1 && start !== 10 ? 'Selected · the ' + ordinal(start) : 'Choose from all 18 holes') +
    '</small></span>' + icon('chevron') + '</button></div>';
}
function roundSheet(type, tracking, saveLabel) {
  return heading(TITLES['round-setup']) + '<div class="hs-list">' +
    ROUND_TYPES.map(([id, title, detail]) => choice(id === 'competition' ? icon('lock', 'hs-lock') : '',
      title, detail, 'type', id, type === id)).join('') + '</div>' +
    (type === 'competition' ? '<p class="hs-mode-note">' + icon('lock') +
      '<span>Satellite &amp; plan maps show flat measured distances. Caddie, plays-like, 3D and Ground are locked off.</span></p>' : '') +
    (OFFER_SCORE_ONLY ? '<fieldset class="hs-field"><legend>Record</legend><div class="hs-segments">' +
    segment('record', 'score', 'Just the score', !tracking) + segment('record', 'shots', 'Every shot', tracking) +
    '</div></fieldset>' : '') + saveButton(saveLabel, !type);
}

function handicapText(n) { return n == null ? '' : n < 0 ? '+' + Math.abs(n) : String(n); }
function handicapValue(text) {
  const raw = text.trim();
  if (!/^\+?\d{1,2}$/.test(raw)) return null;
  const value = Number(raw);
  if (value > 99) return null;
  return raw.startsWith('+') && value !== 0 ? -value : value;
}
function handicapHint(n) {
  if (n === 0) return 'Play level. Gross and net are the same.';
  const magnitude = Math.abs(n), all = Math.floor(magnitude / 18), extra = magnitude % 18;
  const verb = n > 0 ? 'Receive' : 'Give back';
  if (!all && n === 16) return 'A stroke on every hole except SI 17 and 18.';
  const base = all ? all + (all === 1 ? ' stroke' : ' strokes') + ' on every hole' : '';
  if (!extra) return verb + ' ' + base + '.';
  const range = n > 0 ? (extra === 1 ? '1' : '1–' + extra) : (extra === 1 ? '18' : (19 - extra) + '–18');
  return verb + ' ' + (all ? base + ', plus one' : 'one stroke') + ' on SI ' + range + '.';
}
function ratingDetails(rating, tee, card) {
  const link = /^https:\/\//i.test(rating.sourceUrl || '') ? '<a href="' + esc(rating.sourceUrl) +
    '" target="_blank" rel="noopener noreferrer">' + esc(rating.source || 'Rating source') + '</a>' : esc(rating.source || '');
  return '<details class="hs-ratings"><summary>' + esc(tee) + ' rating details</summary><p>' + esc(scoringCard(card).label) + ' · Course Rating ' +
    esc(rating.courseRating.toFixed(1)) + ' · Slope Rating ' + esc(rating.slopeRating) + ' · Par ' + esc(rating.par) +
    '</p><p>The allowance applies to the unrounded course handicap.</p>' + (link ? '<p>' + link + '</p>' : '') + '</details>';
}
function handicapSheet(setup, method, text, scope, allowance, automatic, typical, rating) {
  const indexed = method === 'index', tee = setup.tee ? teeName(setup.tee) + ' tees' : 'Your tees';
  const name = indexed ? 'Handicap Index' : 'Playing handicap';
  const card = scoringCard(setup.card ?? defaultCardForTee(setup.tee || 'white'));
  const previous = [setup.handicapTee && teeName(setup.handicapTee) + ' tees',
    setup.handicapCard && scoringCard(setup.handicapCard).label].filter(Boolean).join(' · ');
  return heading(TITLES.handicap) +
    '<div class="hs-segments" role="group" aria-label="Handicap entry method">' +
    segment('method', 'index', 'Handicap Index', indexed) + segment('method', 'manual', 'Playing handicap', !indexed) + '</div>' +
    (!indexed && setup.needsHandicapConfirm ? '<p class="hs-mode-note">' + esc('Check your playing handicap for ' +
      tee + ' · ' + card.label + '. Your previous handicap was ' + handicapText(setup.handicap) + (previous ? ' (' + previous + ')' : '') + '.') + '</p>' : '') +
    '<div class="hs-input-label"><label for="hs-handicap-value">' + (indexed ? 'Your Handicap Index' : 'Your allocated strokes') +
    '</label><button type="button" class="hs-sign" data-act="sign" aria-pressed="false">Plus handicap</button></div>' +
    '<div class="hs-step"><button type="button" data-act="step" data-value="-1" aria-label="Decrease ' + name.toLowerCase() + '">' + icon('minus') + '</button>' +
    '<input id="hs-handicap-value" type="text" data-field="handicap" inputmode="' + (indexed ? 'decimal' : 'numeric') +
    '" autocomplete="off" spellcheck="false" placeholder="' + (indexed ? 'e.g. 6.8' : '0') + '" aria-label="' + name +
    '" aria-describedby="hs-handicap-hint" value="' + esc(text) + '">' +
    '<button type="button" data-act="step" data-value="1" aria-label="Increase ' + name.toLowerCase() + '">' + icon('plus') + '</button></div>' +
    '<p class="hs-hint" id="hs-handicap-hint" aria-live="polite"></p>' +
    (indexed ? '<div class="hs-calculation"><div class="hs-result" aria-live="polite"><span>Playing handicap</span>' +
      '<strong data-result="playing">—</strong></div><label class="hs-allowance">Allowance<select data-field="allowance">' +
      '<option value="auto"' + (automatic ? ' selected' : '') + '>Auto · ' + typical + '%</option>' +
      [100,95,90,85].map(v => '<option value="' + v + '"' + (!automatic && allowance === v ? ' selected' : '') + '>' + v + '%</option>').join('') +
      '</select></label></div><p class="hs-allowance-note">' + (setup.type === 'competition' ?
        'Check the allowance in your competition terms.' : 'Choose the allowance for your game.') + '</p>' +
      (rating ? ratingDetails(rating, tee, card.id) : '') : '') +
    '<fieldset class="hs-field"><legend>Use it for</legend><div class="hs-segments">' +
    segment('scope', 'round', 'This round', scope === 'round') + segment('scope', 'default', 'From now on', scope === 'default') +
    '</div></fieldset>' + saveButton('Save handicap', true) +
    '<button type="button" class="hs-skip" data-act="gross">Play without a handicap</button>';
}

// Both casual and competition track shots (comfort.js OFFER_SCORE_ONLY).
export function setupTracking(type, choice) {
  return OFFER_SCORE_ONLY && typeof choice === 'boolean' ? choice : true;
}

export function openHomeSetup(kind, ctx) {
  if (!TITLES[kind]) throw new Error('Unknown Home setup sheet: ' + kind);
  if (kind === 'handicap') return openHandicapSheet(ctx);
  const setup = ctx.setup;
  const unit = ctx.unit === 'm' ? 'm' : 'yd';
  let grid = false, type = setup.type || null, trackingChoice = setup.trackingChoice;
  let chosenCard = setup.card ?? defaultCardForTee(setup.tee || 'white');
  let method = setup.handicapMethod || (setup.handicap == null || setup.handicapIndex != null ? 'index' : 'manual');
  const drafts = {index:setup.handicapIndex != null ? formatIndex(setup.handicapIndex) : '', manual:handicapText(setup.handicap)};
  let text = drafts[method], scope = setup.handicapScope === 'default' ? 'default' : 'round';
  const typical = setup.type === 'competition' ? 95 : 100;
  let allowanceAuto = setup.handicapAllowanceAuto ?? (setup.handicapAllowance == null);
  let allowance = allowanceAuto ? typical : setup.handicapAllowance ?? typical;
  const rating = kind === 'handicap' && setup.tee ? (setup.handicapRating === undefined ? teeRating(setup.tee, setup.card ?? defaultCardForTee(setup.tee)) : setup.handicapRating) : null;
  const opener = document.activeElement;
  function body() {
    switch (kind) {
      case 'tees': return teeSheet(setup, unit, chosenCard);
      case 'scorecard': return scorecardSheet(setup);
      case 'start-hole': return startSheet(setup, grid);
      case 'round-setup': {
        const label = ctx.firstRun ? 'Review round setup' : 'Save choices';
        return roundSheet(type, setupTracking(type, trackingChoice), label);
      }
      case 'handicap': return handicapSheet(setup, method, text, scope, allowance, allowanceAuto, typical, rating);
    }
  }
  function save(patch) {
    sheet.close('saved');
    ctx.onSave(patch);
  }
  function handicapDraft() {
    const value = method === 'index' ? parseIndex(text) : handicapValue(text);
    const result = method === 'index' && value != null && rating ? calculateHandicap(value, rating, allowance) : null;
    return {value, playing:method === 'index' ? result?.playing ?? null : value};
  }
  function refreshHandicap() {
    const indexed = method === 'index', {value, playing} = handicapDraft();
    const input = sheet.body.querySelector('[data-field=handicap]');
    const hint = sheet.body.querySelector('.hs-hint'), button = sheet.body.querySelector('[data-act=save]');
    const plus = text.trimStart().startsWith('+');
    input.setAttribute('aria-invalid', String(value === null && text.trim() !== ''));
    sheet.body.querySelector('[data-act=sign]').setAttribute('aria-pressed', String(plus));
    if (indexed && setup.tee && !rating) hint.textContent = 'No verified rating for ' + teeName(setup.tee) + ' tees · ' +
      scoringCard(setup.card ?? defaultCardForTee(setup.tee)).label + '. You can save your index or enter a playing handicap for points and net.';
    else if (value === null) hint.textContent = indexed ? 'Enter your index to one decimal place, such as 6.8 or +1.2.' :
      'Enter the whole number from your club, or choose Handicap Index for a decimal.';
    else if (indexed && !rating) hint.textContent = 'Choose tees on Home to calculate your playing handicap.';
    else hint.textContent = indexed ? teeName(setup.tee) + ' tees · ' +
      scoringCard(setup.card ?? defaultCardForTee(setup.tee)).label + ' · ' + handicapHint(playing) : handicapHint(playing);
    if (indexed) sheet.body.querySelector('[data-result=playing]').textContent = playing == null ? '—' : handicapText(playing);
    button.disabled = value === null;
    button.textContent = ctx.firstRun ? 'Confirm handicap' : indexed && value !== null ?
      'Save index ' + formatIndex(value) : value !== null ? 'Save playing handicap ' + handicapText(value) : 'Save handicap';
    const limit = indexed ? 54 : 99;
    sheet.body.querySelector('[data-act=step][data-value="-1"]').disabled = value === -limit;
    sheet.body.querySelector('[data-act=step][data-value="1"]').disabled = value === limit;
  }
  function render(focusSelector) {
    sheet.set(body());
    if (kind === 'handicap') refreshHandicap();
    if (focusSelector) sheet.body.querySelector(focusSelector)?.focus({preventScroll: true});
  }
  const sheet = openSheet({
    name: 'setup-' + kind, html: body(), scrim: true, label: TITLES[kind],
    onClose(reason) {
      if (reason !== 'saved' && reason !== 'replaced') {
        if (opener?.isConnected) opener.focus({preventScroll: true});
        ctx.onCancel?.();
      }
    },
    onClick(act, button) {
      const v = button.dataset.value;
      if (act === 'dismiss') sheet.close('dismiss');
      if (act === 'tee') save(chosenCard !== (setup.card ?? defaultCardForTee(setup.tee || 'white')) ? {tee: v, card: chosenCard} : {tee: v});
      if (act === 'tee-card' && (v === 'men' || v === 'women')) {
        chosenCard = v;
        render('[data-act="tee-card"][data-value="' + v + '"]');
        return;
      }
      if (act === 'scorecard') save({card: v});
      if (act === 'hole') save({startHole: Number(v)});
      if (act === 'all-holes') { grid = true; render('h2'); }
      if (act === 'type') {
        type = v;
        render('[data-act="type"][data-value="' + v + '"]'); }
      if (act === 'record') { trackingChoice = v === 'shots'; render('[data-act="record"][data-value="' + v + '"]'); }
      if (act === 'scope') { scope = v; render('[data-act="scope"][data-value="' + v + '"]'); }
      if (act === 'method' && v !== method) {
        drafts[method] = text;
        if (v === 'index' && !drafts.index && /[.,]/.test(text) && parseIndex(text) !== null) drafts.index = text;
        method = v;
        text = drafts[method];
        render('[data-act="method"][data-value="' + method + '"]');
      }
      if (act === 'sign') {
        text = text.trimStart().startsWith('+') ? text.trimStart().slice(1) : '+' + text.trim();
        sheet.body.querySelector('[data-field=handicap]').value = text;
        refreshHandicap();
      }
      if (act === 'step') {
        const indexed = method === 'index', value = handicapDraft().value ?? 0;
        const scale = indexed ? 10 : 1, limit = indexed ? 54 : 99;
        const next = Math.min(limit, Math.max(-limit, (Math.round(value * scale) + Number(v)) / scale));
        text = indexed ? formatIndex(next) : handicapText(next);
        sheet.body.querySelector('[data-field=handicap]').value = text;
        refreshHandicap();
      }
      if (act === 'save' && kind === 'round-setup' && type) save(typeof trackingChoice === 'boolean' ? {type, tracking:trackingChoice} : {type});
      if (act === 'save' && kind === 'handicap') {
        const {value, playing} = handicapDraft();
        if (value !== null) save({handicap:playing, handicapIndex:method === 'index' ? value : null, handicapMethod:method,
          handicapAllowance:allowance, handicapAllowanceAuto:allowanceAuto, handicapScope:scope, handicapTee:setup.tee, handicapCard:setup.card});
      }
      if (act === 'gross') save({handicap:null, handicapIndex:null, handicapMethod:'manual', handicapAllowance:allowance,
        handicapAllowanceAuto:allowanceAuto, handicapScope:'round', handicapTee:setup.tee, handicapCard:setup.card});
    }
  });
  sheet.layer.querySelector('[role=dialog]').setAttribute('aria-modal', 'true');
  sheet.body.querySelector('h2').focus({preventScroll: true});
  if (kind === 'handicap') refreshHandicap();
  sheet.body.addEventListener('input', e => {
    if (e.target.matches('[data-field=handicap]')) { text = e.target.value; refreshHandicap(); }
  });
  sheet.body.addEventListener('change', e => {
    if (!e.target.matches('[data-field=allowance]')) return;
    allowanceAuto = e.target.value === 'auto';
    allowance = allowanceAuto ? typical : Number(e.target.value);
    refreshHandicap();
  });
  sheet.layer.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const controls = sheet.body.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,a[href]');
    const first = controls[0], last = controls[controls.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement.matches('h2'))) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  });
  return sheet;
}

// ---- Release 2 item 12 (J9-1, J9-2, J9-3): "Your handicap" ----
// The Handicap Index (-0.1 / +0.1, or typed), the card and the tees in one place, and the answer as shots. The
// allowance is automatic (100 % casual, 95 % competition) and Save is "from now on" (D18). "How this is worked out" is
// the only place rating, slope and allowance are named; it also holds "I only know my playing handicap" (D18), so a
// member without an Index is not stranded. A playing handicap already set by hand keeps working and is shown as such.
// onSave(patch) keeps the release 1 contract (handicapMethod, handicapIndex, handicap = playing, handicapAllowance,
// handicapAllowanceAuto, handicapScope, handicapTee, handicapCard) and adds card and tee.
// ctx.fixedTees: true when the sheet sets the handicap of a round already started (its card and tees cannot change).
const CARD_NAMES = {men: 'Men’s card', women: 'Women’s card'};
const shotsWord = n => n < 0 ? 'give back ' + Math.abs(n) + (Math.abs(n) === 1 ? ' shot' : ' shots') : 'get ' + n + (n === 1 ? ' shot' : ' shots');
function openHandicapSheet(ctx) {
  const setup = ctx.setup, fixed = !!ctx.fixedTees;
  const competition = setup.type === 'competition', typical = competition ? 95 : 100;
  const keepAllowance = setup.handicapAllowanceAuto === false && [85, 90, 95, 100].includes(setup.handicapAllowance);
  const allowance = keepAllowance ? setup.handicapAllowance : typical;
  const hand = setup.handicapMethod === 'manual' && setup.handicap != null;
  const state = {
    method: hand ? 'manual' : 'index',
    text: setup.handicapIndex != null ? formatIndex(setup.handicapIndex) : '',
    manual: hand ? setup.handicap : null,
    typing: setup.handicapIndex == null && !hand,
    card: ['men', 'women'].includes(setup.card) ? setup.card : defaultCardForTee(setup.tee || 'white'),
    tee: TEE_COLORS.includes(setup.tee) ? setup.tee : 'white',
    view: 'main', fromHand: hand
  };
  const opener = document.activeElement;
  const index = () => parseIndex(state.text);
  const rating = () => fixed && setup.handicapRating !== undefined ? setup.handicapRating : teeRating(state.tee, state.card);
  const result = () => {
    if (state.method === 'manual') return state.manual == null ? null : {playing: state.manual, course: null};
    const value = index(), r = rating();
    return value === null || !r ? null : calculateHandicap(value, r, allowance);
  };
  const head = (title, close = 'Close') => '<div class="hs-head"><div><h2 tabindex="-1">' + esc(title) + '</h2></div>' +
    '<button type="button" class="btn btn-line sheet-close-words" data-act="' + (close === 'Back' ? 'back' : 'dismiss') + '">' + icon(close === 'Back' ? 'left' : 'close') + close + '</button></div>';
  function indexBlock() {
    const value = index();
    const number = state.typing
      ? '<input id="hcIndex" class="hc-input" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" data-field="index" placeholder="e.g. 13.2" value="' + esc(state.text) + '" aria-label="Handicap Index" aria-describedby="hcIndexHint">'
      : '<output class="hc-big" id="hcIndex" aria-live="polite" aria-label="Handicap Index ' + esc(value === null ? 'not set' : formatIndex(value)) + '">' + esc(value === null ? '—' : formatIndex(value)) + '</output>';
    return '<section class="hc-block"><div class="hc-row-head"><h3 class="hc-h">Handicap Index</h3>' +
      (state.typing ? (value !== null ? '<button type="button" class="link" data-act="steps">Use − and +</button>' : '') : '<button type="button" class="link" data-act="type">Type it instead</button>') + '</div>' +
      '<div class="hc-stepper"><button type="button" class="btn btn-line hc-step" data-act="step" data-value="-1" aria-label="Down 0.1"' + (value === null ? ' disabled' : '') + '>' + icon('minus') + '0.1</button>' +
      number + '<button type="button" class="btn btn-line hc-step" data-act="step" data-value="1" aria-label="Up 0.1"' + (value === null ? ' disabled' : '') + '>' + icon('plus') + '0.1</button></div>' +
      '<p class="hc-hint" id="hcIndexHint">' + (state.typing && state.text.trim() && value === null ? 'Write it as on your app, like 13.2 or +1.4.' : 'The number from your Golf Ireland app.') + '</p></section>';
  }
  function manualBlock() {
    const v = state.manual;
    return '<section class="hc-block"><div class="hc-row-head"><h3 class="hc-h">Playing handicap</h3><button type="button" class="link" data-act="use-index">Use my Handicap Index</button></div>' +
      '<div class="hc-stepper"><button type="button" class="btn btn-line hc-step" data-act="mstep" data-value="-1" aria-label="One fewer"' + (v === -10 ? ' disabled' : '') + '>' + icon('minus') + '1</button>' +
      '<output class="hc-big" aria-live="polite">' + (v == null ? '—' : v < 0 ? '+' + Math.abs(v) : v) + '</output>' +
      '<button type="button" class="btn btn-line hc-step" data-act="mstep" data-value="1" aria-label="One more"' + (v === 54 ? ' disabled' : '') + '>' + icon('plus') + '1</button></div>' +
      '<p class="hc-hint">The whole number your club gave you for these tees and this card.</p></section>';
  }
  function cardBlock() {
    if (fixed) return '<p class="hc-fixed">' + esc(CARD_NAMES[state.card] + ' · ' + teeName(state.tee) + ' tees · this round') + '</p>';
    // 42.0.7 (item 12): the card's tees (men Blue, White, Green; women Green, Red: all rated). Changing the card does not
    // change the tee: a tee that is not on the card stays chosen and shown, with one plain line, until another is tapped.
    const note = teeOffCardNote(state.tee, state.card);
    const tees = teeChoices(state.card, state.tee).map(tee => {
      const rated = !!teeRating(tee, state.card);
      return '<button type="button" class="hc-tee' + (rated ? '' : ' no-rating') + '" data-act="tee" data-value="' + tee + '" data-tee="' + tee + '" aria-pressed="' + (state.tee === tee) + '"' + (rated ? '' : ' disabled') + '>' +
        '<i class="tee-disc tee-disc-' + tee + '" aria-hidden="true"></i>' + teeName(tee) + (rated ? '' : '<small> No rating</small>') + '</button>';
    }).join('');
    return '<section class="hc-block"><h3 class="hc-h" id="hcCardQ">Which card do you play?</h3><div class="seg hc-cards" role="group" aria-labelledby="hcCardQ">' +
      ['men', 'women'].map(id => '<button type="button" data-act="card" data-value="' + id + '" aria-pressed="' + (state.card === id) + '">' + CARD_NAMES[id] + '</button>').join('') + '</div>' +
      '<p class="hc-hint">This sets par, stroke index and how many shots you get.</p></section>' +
      '<section class="hc-block"><h3 class="hc-h" id="hcTeeQ">Playing from</h3><div class="hc-tees hc-tees-' + teeChoices(state.card, state.tee).length + '" role="group" aria-labelledby="hcTeeQ"' + (note ? ' aria-describedby="hcTeeNote"' : '') + '>' + tees + '</div>' +
      (note ? '<p class="hc-hint hc-tee-note" id="hcTeeNote">' + esc(note) + '</p>' : '') + '</section>';
  }
  function answerBlock() {
    const r = rating(), calc = result(), par = r?.par ?? scoringCard(state.card).pars.reduce((t, p) => t + p, 0);
    const where = 'From the ' + teeName(state.tee) + ' tees you';
    if (state.method === 'index' && !r) return '<div class="hc-answer hc-answer-none"><p class="hc-answer-lead">No rating</p><p class="hc-hint">The ' + esc(teeName(state.tee)) + ' tees have no rating on the ' + esc(CARD_NAMES[state.card]) + '. Choose ' + (state.card === 'women' ? 'Green or Red' : 'another tee') + ' to see your shots, or enter a playing handicap.</p><button type="button" class="btn btn-line" data-act="use-manual">Set playing handicap</button></div>';
    if (!calc) return '<div class="hc-answer hc-answer-none"><p class="hc-answer-lead">' + where + ' get</p><p class="hc-hint">Add your Handicap Index to see how many shots.</p></div>';
    const n = calc.playing, words = shotsWord(n).split(' ');
    const other = state.method === 'index' && state.card === 'women' ? calculateHandicap(index(), teeRating(state.tee, 'men'), allowance) : null;
    return '<div class="hc-answer"><div class="hc-answer-top"><div><p class="hc-answer-lead">' + esc(where + ' ' + words.slice(0, -2).join(' ')) + '</p>' +
      '<p class="hc-shots"><b>' + Math.abs(n) + '</b><span>' + esc(words.at(-1)) + '</span></p></div>' +
      (state.method === 'index' ? '<button type="button" class="link hc-how" data-act="working">How this is worked out</button>' : '') + '</div>' +
      (state.method === 'index' ? '<p class="hc-hint">Course handicap ' + calc.course + ' · Par ' + par + (keepAllowance ? ' · ' + allowance + '%, chosen earlier' : '') + '</p>' : '<p class="hc-hint">Set by hand · Par ' + par + '</p>') +
      (other && other.playing !== n ? '<p class="hc-why">On the men’s card these tees would give ' + other.playing + '. That is why we ask.</p>' : '') + '</div>';
  }
  function mainView() {
    const calc = result(), ready = state.method === 'manual' ? state.manual != null : !!calc;
    const note = state.fromHand && state.method === 'manual' && setup.handicap === state.manual
      ? '<p class="note-chip hc-note">Playing handicap ' + esc(handicapText(setup.handicap)) + ', set by hand</p>' : '';
    return head('Your handicap') + note +
      (state.method === 'manual' ? manualBlock() : indexBlock()) + cardBlock() + answerBlock() +
      '<div class="hc-foot"><button type="button" class="btn btn-line hc-none" data-act="gross">Play without a handicap</button>' +
      '<button type="button" class="hs-save hc-save" data-act="save"' + (ready ? '' : ' disabled') + '>Save</button></div>';
  }
  function workingView() {
    const r = rating(), calc = result(), value = index();
    const step = (k, title, num, detail = '') => '<div class="hc-step-row"><span class="hc-step-no" aria-hidden="true">' + k + '</span><b>' + title + '</b><span class="hc-step-num">' + esc(num) + '</span>' +
      (detail ? '<span class="hc-step-detail">' + detail + '</span>' : '') + '</div>';
    const atComp = r && value !== null ? calculateHandicap(value, r, 95)?.playing : null;
    return head('How this is worked out', 'Back') +
      (calc && r ? step(1, 'Your Handicap Index', formatIndex(value)) +
        step(2, 'This course from the ' + esc(teeName(state.tee)) + ' tees', String(calc.course), 'Course rating ' + r.courseRating.toFixed(1) + ', slope ' + r.slopeRating + ', par ' + r.par) +
        step(3, 'Today’s round: ' + (competition ? 'competition' : 'casual') + ', ' + (allowance === 100 ? 'all ' : allowance + '% of ') + plural(calc.course, 'shot'), String(calc.playing),
          competition ? 'A Stableford competition gives 95%.' : 'In a Stableford competition you get 95%: ' + atComp + '.') +
        '<p class="hc-source">Course handicap = Index × slope ÷ 113 + (course rating − par), rounded. Ratings from ' + esc(r.source || 'The R&A') + ', checked 30 Nov 2026.</p>'
        : '<p class="hc-hint">Add your Handicap Index and choose rated tees to see the working.</p>') +
      '<div class="hc-alt"><p class="hc-hint">No Handicap Index? Use the playing handicap your club gave you.</p><button type="button" class="btn btn-line" data-act="use-manual">I only know my playing handicap</button></div>';
  }
  const body = () => state.view === 'working' ? workingView() : mainView();
  function render(focus) {
    sheet.set(body());
    const target = focus && sheet.body.querySelector(focus);
    (target || sheet.body.querySelector('h2')).focus({preventScroll: true});
  }
  function patch() {
    const tees = fixed ? {} : {tee: state.tee, card: state.card};
    if (state.method === 'manual') return {handicap: state.manual, handicapIndex: null, handicapMethod: 'manual', handicapAllowance: allowance,
      handicapAllowanceAuto: !keepAllowance, handicapScope: 'default', handicapTee: state.tee, handicapCard: state.card, ...tees};
    return {handicap: result()?.playing ?? null, handicapIndex: index(), handicapMethod: 'index', handicapAllowance: allowance,
      handicapAllowanceAuto: !keepAllowance, handicapScope: 'default', handicapTee: state.tee, handicapCard: state.card, ...tees};
  }
  let saved = false;
  // Release 3 (D1): the handicap sheet is a reading sheet, so it follows the phone's text size.
  const sheet = openSheet({name: 'setup-handicap', html: body(), scrim: true, textScale: true, label: 'Your handicap',
    onClose(reason) {
      if (reason !== 'saved' && reason !== 'replaced') {
        if (opener?.isConnected) opener.focus({preventScroll: true});
        ctx.onCancel?.();
      }
    },
    onClick(act, button, me) {
      const v = button.dataset.value;
      if (act === 'dismiss') { me.close('dismiss'); return; }
      if (act === 'back') { state.view = 'main'; render('[data-act="working"]'); return; }
      if (act === 'working') { state.view = 'working'; render(); return; }
      if (act === 'type') { state.typing = true; render('[data-field="index"]'); return; }
      if (act === 'steps') { state.typing = false; render('[data-act="type"]'); return; }
      if (act === 'use-manual') { const playing = result()?.playing ?? null; state.method = 'manual'; state.view = 'main'; if (state.manual == null) state.manual = playing; render('[data-act="mstep"]'); return; }
      if (act === 'use-index') { state.method = 'index'; state.typing = index() === null; render(state.typing ? '[data-field="index"]' : '[data-act="type"]'); return; }
      if (act === 'card') { state.card = v; render('[data-act="card"][data-value="' + v + '"]'); return; }
      if (act === 'tee') { state.tee = v; render('[data-act="tee"][data-value="' + v + '"]'); return; }
      if (act === 'step') {
        const value = index();
        if (value === null) return;
        const next = Math.min(54, Math.max(-10, (Math.round(value * 10) + Number(v)) / 10));
        state.text = formatIndex(next);
        render('[data-act="step"][data-value="' + v + '"]');
        return;
      }
      if (act === 'mstep') {
        const next = Math.min(54, Math.max(-10, (state.manual ?? 0) + Number(v)));
        state.manual = next;
        render('[data-act="mstep"][data-value="' + v + '"]');
        return;
      }
      if (act === 'save') {
        const p = patch();
        if (p.handicapMethod === 'index' && (p.handicapIndex === null || p.handicap === null)) return;
        if (p.handicapMethod === 'manual' && p.handicap == null) return;
        saved = true;
        me.close('saved');
        ctx.onSave(p);
        return;
      }
      if (act === 'gross') {
        me.close('saved');
        ctx.onSave({handicap: null, handicapIndex: null, handicapMethod: 'manual', handicapAllowance: allowance,
          handicapAllowanceAuto: !keepAllowance, handicapScope: 'round', handicapTee: state.tee, handicapCard: state.card, ...(fixed ? {} : {tee: state.tee, card: state.card})});
      }
    }
  });
  sheet.layer.classList.add('hc-sheet');
  sheet.layer.querySelector('[role=dialog]').setAttribute('aria-modal', 'true');
  sheet.body.addEventListener('input', e => {
    if (!e.target.matches('[data-field="index"]')) return;
    state.text = e.target.value;
    // redraw what depends on the number without taking the caret away from the box
    const answer = sheet.body.querySelector('.hc-answer');
    if (answer) answer.outerHTML = answerBlock();
    const ok = index() !== null;
    for (const b of sheet.body.querySelectorAll('[data-act="step"]')) b.disabled = !ok;
    sheet.body.querySelector('[data-act="save"]').disabled = !result();
    sheet.body.querySelector('#hcIndexHint').textContent = state.text.trim() && !ok ? 'Write it as on your app, like 13.2 or +1.4.' : 'The number from your Golf Ireland app.';
  });
  sheet.body.querySelector(state.typing ? '[data-field="index"]' : 'h2')?.focus({preventScroll: true});
  return sheet;
}

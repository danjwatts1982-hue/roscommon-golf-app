import {readLook, setLook} from './looks.js?v=ux-r451290r1';
import {offlinePill, watchOffline} from './first-run.js?v=ux-r451290r1';
// Unified Ready to play setup screen (Release 45.12.47 — Competition Design Review 01).
import {teeReference} from './course.js?v=ux-r451290r1';
import {esc, icon, ordinal} from './ui.js?v=ux-r451290r1';
import {defaultCardForTee, scoringCard, teeName, teeOffCardNote} from './tee-cards.js?v=ux-r451290r1';
import {formatIndex, teeRating, validAllowance, validIndex} from './whs.js?v=ux-r451290r1';
import {handicapText} from './round-card.js?v=ux-r451290r1';

let settingsExpanded = false;

function handicapParts(setup) {
  if (setup.needsHandicapConfirm) {
    return {value: setup.handicap != null ? handicapText(setup.handicap) : '—', detail: 'Confirm before starting', action: 'Check', warn: true};
  }
  const hasPlaying = setup.handicap != null;
  const hasIndex = validIndex(setup.handicapIndex);
  const allowance = hasIndex && validAllowance(setup.handicapAllowance) ? setup.handicapAllowance : null;
  if (hasPlaying) {
    const detail = hasIndex
      ? 'Index ' + formatIndex(setup.handicapIndex) + (allowance ? ' · ' + allowance + '% allowance' : '')
      : '';
    return {value: handicapText(setup.handicap), detail, action: 'Edit', warn: false};
  }
  if (hasIndex) {
    return {value: '—', detail: 'Index ' + formatIndex(setup.handicapIndex) + ' · Check tees', action: 'Edit', warn: false};
  }
  return {value: '—', detail: 'Optional for points', action: 'Add', warn: false};
}

function rowButton(ic, label, value, act) {
  return '<button type="button" class="rs2-row" data-rs="' + act + '">' +
    '<span class="rs2-ic" aria-hidden="true">' + icon(ic) + '</span>' +
    '<span class="rs2-lbl">' + esc(label) + '</span>' +
    '<span class="rs2-val">' + esc(value) + '</span>' +
    '<span class="rs2-chev" aria-hidden="true">' + icon('chevron') + '</span></button>';
}

function toggleRow(ic, title, detail, act, checked, accent = '') {
  return '<button type="button" class="rs2-toggle-row" role="switch" aria-checked="' + String(!!checked) + '" data-rs="' + act + '">' +
    '<span class="rs2-ic' + (accent ? ' ' + accent : '') + '" aria-hidden="true">' + icon(ic) + '</span>' +
    '<span class="rs2-copy"><b>' + esc(title) + '</b><small>' + esc(detail) + '</small></span>' +
    '<span class="rs2-sw" aria-hidden="true"><i></i></span></button>';
}

export function renderRoundSetup(root, ctx) {
  const {setup, unit = 'm', caddieOn = true, gpsOn = true, personalCarries = 0} = ctx;
  const comp = setup.type === 'competition';
  const tee = setup.tee || 'white';
  const card = scoringCard(setup.card ?? defaultCardForTee(tee));
  const cardLabel = card.id === 'women' ? 'Women’s card' : 'Men’s card';
  const cardPar = card.verified && Array.isArray(card.pars) ? card.pars.reduce((s, p) => s + (p || 0), 0) : null;
  const rating = teeRating(tee, card.id);
  const hole = setup.startHole || 1;
  const tracking = setup.tracking !== false;
  const hcp = handicapParts(setup);
  const teeNote = teeOffCardNote(tee, card.id);
  const estimate = teeReference(hole, tee);
  const wasSetup = root.dataset.page === 'round-setup';
  if (!wasSetup) settingsExpanded = false;
  const prior = wasSetup && root.contains(document.activeElement)
    ? document.activeElement?.closest('[data-rs]') : null;
  const scroll = root.scrollTop;
  const optionsScroll = root.querySelector('.rs2-body')?.scrollTop ?? 0;

  const settingsSummary = 'Hole ' + hole + ' · ' + (unit === 'm' ? 'Metres' : 'Yards') + ' · ' + (gpsOn ? 'GPS with permission' : 'GPS off');
  const ratingLine = rating
    ? 'Course rating ' + rating.courseRating.toFixed(1) + ' · Slope ' + rating.slopeRating
    : 'No verified course rating for this card';
  const exceptionNote = !gpsOn
    ? '<p class="rs2-gps-note">GPS is off. Check the tee marker and place your ball on the map.</p>'
    : estimate?.tag === 'estimated'
      ? '<p class="rs2-amber-note">Estimated tee · Check today’s marker on the map.</p>'
      : '';

  root.dataset.page = 'round-setup';
  root.innerHTML = '<div class="rs2-page">' +
    '<header class="rs2-bar">' +
      '<button type="button" class="rs2-back" data-rs="back" aria-label="Back to Home">' + icon('left') + '</button>' +
      '<h1>Ready to play</h1>' + offlinePill() +
    '</header>' +
    '<div class="rs2-body">' +
      '<div class="rs2-type-wrap">' +
        '<div class="rs2-seg" role="group" aria-label="Round type">' +
          '<button type="button" data-rs="type" data-val="casual" aria-pressed="' + String(!comp) + '">Casual</button>' +
          '<button type="button" data-rs="type" data-val="competition" aria-pressed="' + String(comp) + '">' + (comp ? icon('lock') : '') + '<span>Competition</span></button>' +
        '</div>' +
        (comp ? '<p class="rs2-comp-note">' + icon('lock') + '<span>Flat distances only. Caddie and plays-like are off.</span></p>' : '') +
      '</div>' +
      '<div class="rs2-style-wrap">' +
        '<span class="rs2-kicker" id="rsStyleLbl">Play style</span>' +
        '<div class="rs2-seg rs2-seg-2" role="group" aria-labelledby="rsStyleLbl">' +
          '<button type="button" data-rs="play-style" data-val="score" aria-pressed="' + String(!tracking) + '">Score only</button>' +
          '<button type="button" data-rs="play-style" data-val="shots" aria-pressed="' + String(tracking) + '">Track shots</button>' +
        '</div>' +
        (!comp
          ? '<div class="rs2-card rs2-caddie-card">' +
              toggleRow('caddie', 'Caddie', caddieOn ? 'Suggests a club and adjusts for wind and slope.' : 'Off · Flat distances only.', 'toggle-caddie', caddieOn) +
            '</div>' +
            (caddieOn && !personalCarries
              ? '<button type="button" class="rs2-carries-link" data-rs="set-carries">Using typical distances · <b>Add yours for better advice ›</b></button>' : '')
          : '') +
      '</div>' +
      '<section class="rs2-card rs2-scoring-card" aria-label="Course and handicap">' +
        '<button type="button" class="rs2-score-head" data-rs="tees">' +
          '<div class="rs2-score-main">' +
            '<div class="rs2-score-title-row">' +
              '<b class="rs2-score-tee">' + esc(teeName(tee) + ' tees') + '</b>' +
              '<span class="rs2-gold-action">Change<span class="rs2-chev" aria-hidden="true">' + icon('chevron') + '</span></span>' +
            '</div>' +
            '<span class="rs2-score-card">' + esc(cardLabel + (cardPar ? ' · Par ' + cardPar : '')) + '</span>' +
            '<span class="rs2-score-rating">' + esc(ratingLine) + '</span>' +
          '</div>' +
        '</button>' +
        (teeNote ? '<button type="button" class="rs2-tee-note" data-rs="tees">' + esc(teeNote) + ' <b>Change tees</b></button>' : '') +
        '<button type="button" class="rs2-hcp-row' + (hcp.warn ? ' rs2-row-warn' : '') + '" data-rs="handicap">' +
          '<span class="rs2-hcp-copy"><b>Playing handicap</b>' + (hcp.detail ? '<small>' + esc(hcp.detail) + '</small>' : '') + '</span>' +
          '<span class="rs2-hcp-right">' +
            '<strong class="rs2-hcp-num">' + esc(hcp.value) + '</strong>' +
            '<span class="rs2-gold-action">' + esc(hcp.action) + '</span>' +
          '</span>' +
        '</button>' +
      '</section>' +
      '<section class="rs2-card rs2-settings-card' + (settingsExpanded ? ' is-open' : '') + '" aria-label="Course and phone settings">' +
        '<button type="button" class="rs2-settings-toggle" data-rs="toggle-settings" aria-expanded="' + String(settingsExpanded) + '" aria-controls="rs2SettingsPanel">' +
          '<span class="rs2-settings-copy"><b>Course &amp; phone settings</b><small>' + esc(settingsSummary) + '</small></span>' +
          '<span class="rs2-chev rs2-settings-chev" aria-hidden="true">' + icon('chevron') + '</span>' +
        '</button>' +
        '<div class="rs2-settings-panel" id="rs2SettingsPanel"' + (settingsExpanded ? '' : ' hidden') + '>' +
          rowButton('flag', 'Starting hole', ordinal(hole), 'start-hole') +
          '<div class="rs2-row rs2-row-static">' +
            '<span class="rs2-ic" aria-hidden="true">' + icon('landing') + '</span>' +
            '<span class="rs2-lbl">Distances</span>' +
            '<div class="rs2-unit-seg" role="group" aria-label="Distance units">' +
              '<button type="button" data-rs="unit" data-val="m" aria-pressed="' + String(unit === 'm') + '">Metres</button>' +
              '<button type="button" data-rs="unit" data-val="yd" aria-pressed="' + String(unit === 'yd') + '">Yards</button>' +
            '</div>' +
          '</div>' +
          toggleRow('gps', 'Live GPS', gpsOn ? 'Uses your location with permission.' : 'Off · Place your ball on the map.', 'toggle-gps', gpsOn) +
          '<div class="rs2-row rs2-look-row" role="group" aria-label="Screen theme"><span class="rs2-lbl">Theme</span>' +
            '<div class="rs2-unit-seg">' +
              [['dusk','Night'], ['daylight','Day'], ['sun','Sun']].map(([id, label]) => '<button type="button" data-rs="look" data-val="' + id + '" aria-pressed="' + (readLook() === id) + '">' + label + '</button>').join('') +
            '</div></div>' +
          exceptionNote +
        '</div>' +
      '</section>' +
    '</div>' +
    '<div class="rs2-foot">' +
      (comp ? '<p class="fr-foot-hint">Personal copy on this phone.<br>Submit your score through the club.</p>' : '') +
      '<button type="button" class="rs2-start" data-rs="start">' +
        (setup.needsHandicapConfirm ? '' : icon('flag')) +
        (setup.needsHandicapConfirm ? 'Check handicap' : 'Start ' + (comp ? 'Competition' : 'Casual') + ' · Hole ' + hole) + '</button>' +
    '</div>' +
  '</div>';

  watchOffline(root);
  root.querySelector('.rs2-body').scrollTop = optionsScroll;
  if (prior) {
    root.scrollTop = scroll;
    const match = [...root.querySelectorAll('[data-rs]')].find(button =>
      button.dataset.rs === prior.dataset.rs && button.dataset.val === prior.dataset.val);
    match?.focus({preventScroll:true});
  }
  root.onclick = event => {
    const b = event.target.closest('[data-rs]');
    if (!b || !root.contains(b)) return;
    if (b.dataset.rs === 'look') {
      setLook(b.dataset.val);
      renderRoundSetup(root, ctx);
      return;
    }
    if (b.dataset.rs === 'toggle-settings') {
      settingsExpanded = !settingsExpanded;
      renderRoundSetup(root, ctx);
      if (settingsExpanded) root.querySelector('#rs2SettingsPanel')?.scrollIntoView({block:'nearest'});
      else root.querySelector('.rs2-body').scrollTop = 0;
      return;
    }
    ctx.on(b.dataset.rs, b.dataset.val);
  };
}

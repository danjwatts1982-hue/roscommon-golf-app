// Unified Ready to play setup screen (Release 45.12.40 — Fix 1 & Fix 2).
import {teeReference} from './course.js?v=ux-r451240';
import {esc, icon, ordinal} from './ui.js?v=ux-r451240';
import {defaultCardForTee, scoringCard, teeName, teeOffCardNote} from './tee-cards.js?v=ux-r451240';
import {formatIndex, validIndex} from './whs.js?v=ux-r451240';
import {handicapText} from './round-card.js?v=ux-r451240';

function handicapRowParts(setup, tee) {
  if (setup.needsHandicapConfirm) {
    return {title:'Handicap Index', detail:'Confirm before starting', action:'Check'};
  }
  if (validIndex(setup.handicapIndex)) {
    const play = setup.handicap != null
      ? 'Playing handicap ' + handicapText(setup.handicap) + ' off ' + teeName(tee)
      : 'Check tees for playing handicap';
    return {title:'Handicap Index ' + formatIndex(setup.handicapIndex), detail:play, action:'Edit'};
  }
  if (setup.handicap != null) {
    return {title:'Playing handicap ' + handicapText(setup.handicap), detail:'Off ' + teeName(tee) + ' tees', action:'Edit'};
  }
  return {title:'Handicap Index', detail:setup.type === 'competition' ? 'Add for handicap scoring' : 'Optional for points', action:'Add'};
}

function actionRow(ic, title, detail, actionText, act, highlight = false) {
  return '<button type="button" class="rs2-row rs2-row-stack' + (highlight ? ' rs2-row-warn' : '') + '" data-rs="' + act + '">' +
    (ic ? '<span class="rs2-ic" aria-hidden="true">' + icon(ic) + '</span>' : '') +
    '<span class="rs2-copy"><b>' + esc(title) + '</b>' + (detail ? '<small>' + esc(detail) + '</small>' : '') + '</span>' +
    '<span class="rs2-action">' + esc(actionText) + '<span class="rs2-chev" aria-hidden="true">' + icon('chevron') + '</span></span></button>';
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
  const hole = setup.startHole || 1;
  const tracking = setup.tracking !== false;
  const style = !tracking ? 'score' : (!comp && caddieOn ? 'caddie' : 'shots');
  const hcp = handicapRowParts(setup, tee);
  const teeNote = teeOffCardNote(tee, card.id);
  const estimate = teeReference(hole, tee);
  const prior = root.dataset.page === 'round-setup' && root.contains(document.activeElement)
    ? document.activeElement?.closest('[data-rs]') : null;
  const scroll = root.scrollTop;
  const optionsScroll = root.querySelector('.rs2-body')?.scrollTop ?? 0;

  root.dataset.page = 'round-setup';
  root.innerHTML = '<div class="rs2-page">' +
    '<header class="rs2-bar">' +
      '<button type="button" class="rs2-back" data-rs="back" aria-label="Back to Home">' + icon('left') + '</button>' +
      '<h1>Ready to play</h1>' +
    '</header>' +
    '<div class="rs2-body">' +
      '<div class="rs2-type-wrap">' +
        '<div class="rs2-seg" role="group" aria-label="Round type">' +
          '<button type="button" data-rs="type" data-val="casual" aria-pressed="' + String(!comp) + '">Casual</button>' +
          '<button type="button" data-rs="type" data-val="competition" aria-pressed="' + String(comp) + '">' + icon('lock') + '<span>Competition</span></button>' +
        '</div>' +
        (comp ? '<p class="rs2-comp-note">' + icon('lock') + '<span>Caddie and plays-like off in Competition.</span></p>' : '') +
      '</div>' +
      '<div class="rs2-style-wrap">' +
        '<span class="rs2-kicker" id="rsStyleLbl">Play style</span>' +
        '<div class="rs2-seg ' + (comp ? 'rs2-seg-2' : 'rs2-seg-3') + '" role="group" aria-labelledby="rsStyleLbl">' +
          '<button type="button" data-rs="play-style" data-val="score" aria-pressed="' + String(style === 'score') + '">Score only</button>' +
          '<button type="button" data-rs="play-style" data-val="shots" aria-pressed="' + String(style === 'shots') + '">Track shots</button>' +
          (comp ? '' : '<button type="button" data-rs="play-style" data-val="caddie" aria-pressed="' + String(style === 'caddie') + '">Caddie as well</button>') +
        '</div>' +
        (!comp && style === 'caddie' && !personalCarries
          ? '<button type="button" class="rs2-carries-link" data-rs="set-carries">Starts with sample carries · <b>Set my club distances ›</b></button>' : '') +
      '</div>' +
      '<section class="rs2-card" aria-label="Course and handicap">' +
        rowButton('tee', 'Tees', teeName(tee), 'tees') +
        (teeNote ? '<button type="button" class="rs2-tee-note" data-rs="tees">' + esc(teeNote) + ' <b>Change tees</b></button>' : '') +
        rowButton('card', 'Scorecard', cardLabel, 'scorecard') +
        actionRow('handicap', hcp.title, hcp.detail, hcp.action, 'handicap', !!setup.needsHandicapConfirm) +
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
      '</section>' +
      (estimate?.tag === 'estimated'
        ? '<p class="rs2-amber-note">Estimated tee · Check today’s marker on the map.</p>' : '') +
    '</div>' +
    '<div class="rs2-foot">' +
      '<button type="button" class="rs2-start" data-rs="start">' +
        (setup.needsHandicapConfirm ? '' : icon('flag')) +
        (setup.needsHandicapConfirm ? 'Check handicap' : 'Tee off on the ' + ordinal(hole)) + '</button>' +
    '</div>' +
  '</div>';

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
    ctx.on(b.dataset.rs, b.dataset.val);
  };
}

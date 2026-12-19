// Option B Dedicated Round Setup page (Release 45.12.13): matches Setup-Casual & Setup-Competition.
import {teeReference} from './course.js?v=ux-r451213';
import {esc, icon} from './ui.js?v=ux-r451213';
import {defaultCardForTee, scoringCard, teeName, teeOffCardNote} from './tee-cards.js?v=ux-r451213';
import {formatIndex, validIndex} from './whs.js?v=ux-r451213';
import {handicapText} from './round-card.js?v=ux-r451213';

function handicapSummary(setup) {
  if (setup.needsHandicapConfirm) return 'Check handicap';
  if (validIndex(setup.handicapIndex)) {
    return 'Index ' + formatIndex(setup.handicapIndex) + (setup.handicap != null ? ' · Playing ' + handicapText(setup.handicap) : ' · Check tees');
  }
  if (setup.handicap != null) return handicapText(setup.handicap);
  return 'Add handicap';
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
  const cardShort = card.id === 'women' ? "Women's" : "Men's";
  const hole = setup.startHole || 1;
  const tracking = setup.tracking !== false;
  const hcpText = handicapSummary(setup);
  const teeNote = teeOffCardNote(tee, card.id);
  const estimate = teeReference(hole, tee);
  // A setting redraws this whole screen. Keep focus on the same control and
  // preserve the user's scroll position when it moves between saved states.
  const prior = root.dataset.page === 'round-setup' && root.contains(document.activeElement)
    ? document.activeElement?.closest('[data-rs]') : null;
  const scroll = root.scrollTop;
  const optionsScroll = root.querySelector(".rs2-body")?.scrollTop ?? 0;

  root.dataset.page = 'round-setup';
  root.innerHTML = '<div class="rs2-page">' +
    '<header class="rs2-bar">' +
      '<button type="button" class="rs2-back" data-rs="back" aria-label="Back to Home">' + icon('left') + '</button>' +
      '<h1>Round setup</h1>' +
    '</header>' +
    '<div class="rs2-body">' +
      '<div class="rs2-seg" role="group" aria-label="Round type">' +
        '<button type="button" data-rs="type" data-val="casual" aria-pressed="' + String(!comp) + '">Casual</button>' +
        '<button type="button" data-rs="type" data-val="competition" aria-pressed="' + String(comp) + '">Competition</button>' +
      '</div>' +
      '<section class="rs2-card" aria-label="Course and handicap">' +
        rowButton('tee', 'Tees', teeName(tee), 'tees') +
        rowButton('card', 'Scorecard', cardShort, 'scorecard') +
        (teeNote ? '<button type="button" class="rs2-tee-note" data-rs="tees">' + esc(teeNote) + ' <b>Change tees</b></button>' : '') +
        rowButton('flag', 'Starting hole', String(hole), 'start-hole') +
        (estimate?.tag === 'estimated' ? '<p class="rs2-estimate">Estimated tee · Confirm today’s marker on the hole map.' + (estimate.note ? ' ' + esc(estimate.note) : '') + '</p>' : '') +
        rowButton('handicap', 'Handicap', hcpText, 'handicap') +
        '<div class="rs2-row rs2-row-static">' +
          '<span class="rs2-ic" aria-hidden="true">' + icon('landing') + '</span>' +
          '<span class="rs2-lbl">Distances</span>' +
          '<div class="rs2-unit-seg" role="group" aria-label="Distance units">' +
            '<button type="button" data-rs="unit" data-val="m" aria-pressed="' + String(unit === 'm') + '">Metres</button>' +
            '<button type="button" data-rs="unit" data-val="yd" aria-pressed="' + String(unit === 'yd') + '">Yards</button>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<section class="rs2-card" aria-label="On-course features">' +
        '<div class="rs2-recording"><b>How do you want to play?</b><div class="rs2-seg" role="group" aria-label="Round recording"><button type="button" data-rs="tracking" data-val="score" aria-pressed="' + String(!tracking) + '">Score only</button><button type="button" data-rs="tracking" data-val="shots" aria-pressed="' + String(tracking) + '">Track shots</button></div><small>' + (tracking ? 'Record clubs and landings for personal insights.' : 'Just your score and optional putts. Quick and simple.') + '</small></div>' +
        (comp
          ? toggleRow('gps', 'Live GPS', gpsOn ? 'Uses your location with permission.' : 'Off. Place your ball on the map.', 'toggle-gps', gpsOn) +
            '<div class="rs2-locked-row">' +
              '<span class="rs2-ic" aria-hidden="true">' + icon('lock') + '</span>' +
              '<span class="rs2-copy"><b>Caddie and plays-like</b><small>Not available in a competition round.</small></span>' +
            '</div>'
          : toggleRow('caddie', 'Caddie', 'Suggests a club and where to aim.', 'toggle-caddie', caddieOn, 'rs2-ic-violet') + (caddieOn && !personalCarries ? '<div class="rs2-estimate"><p>Advice starts with sample distances until you enter your own.</p><button type="button" class="btn btn-line wide" data-rs="set-carries">Set my club distances</button></div>' : '') +
            toggleRow('gps', 'Live GPS', gpsOn ? 'Uses your location with permission.' : 'Off. Place your ball on the map.', 'toggle-gps', gpsOn)) +
      '</section>' +
    '</div>' +
    '<div class="rs2-foot">' +
      '<button type="button" class="rs2-start" data-rs="start">' +
        (setup.needsHandicapConfirm ? '' : icon('flag')) + (setup.needsHandicapConfirm ? 'Check handicap' : 'Start round · Hole ' + esc(hole)) + '</button>' +
    '</div>' +
  '</div>';

  root.querySelector(".rs2-body").scrollTop = optionsScroll;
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

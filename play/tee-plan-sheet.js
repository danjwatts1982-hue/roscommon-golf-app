import {esc, icon, plural} from './ui.js?v=ux-r451281r1';
import {closeCallText, distanceBasisText, planBasisHtml} from './caddie-card.js?v=ux-r451281r1';

// 42.0.9 (item 4, package A): the tee plan says what it rests on, in the same words as Why? (caddie-card.js): the app's Handicap 18
// model, and a club whose distance rests on few confirmed shots ("3-wood · distance from 16 shots to confirm."). Each club row of
// "Choose a tee club" carries its own mark where B marks it (teeplan.js row.basis), in place of the bare bag tag. Words only: no
// club changes. Casual only, as the sheet itself (never opened in a round that counts).
const basisNote = row => { const t = distanceBasisText(row?.basis); return t ? t[0].toUpperCase() + t.slice(1) : ''; };

// "Plan uses the app's Handicap 18 model, whichever benchmark Stats shows." (planBasisHtml's first line, as text).
function planModelLine(plan) { return planBasisHtml({club: {}, others: [], model: plan.model}).replace(/<[^>]+>/g, '').replace(/&#39;|&rsquo;/g, '’'); }

export function teePlanSheetHtml({plan, planOwner, picking, fromWhy, distance, originLabel, aimSymbol, detailsOpen}) {
  const {main, boundary} = plan;
  // 42.0.10 (item 2): B's close call ({label, gap, ahead, kept, supported, ...}); an older shape without a gap is not shown.
  // supportedClose: for a provisional pick whose nearest close call is thin, the better-supported club within the margin.
  const close = Number.isFinite(plan.close?.gap) ? plan.close : null, supportedClose = Number.isFinite(plan.supportedClose?.gap) ? plan.supportedClose : null;
  const closeLines = [close, supportedClose].map(closeCallText).filter(Boolean);
  const back = picking ? ['plan', 'Back to tee plan'] : fromWhy ? ['backwhy', 'Back to Caddie plan'] : null;
  const backButton = back ? '<button type="button" class="sheet-x" data-act="' + back[0] + '" aria-label="' + back[1] + '" title="' + back[1] + '">' + icon('left') + '</button>' : '';
  const title = picking ? 'Choose a tee club' : esc(main.label) + ' tee plan';
  const heading = '<div class="sheet-head tee-plan-head"><div><h2 class="sheet-title"><span class="why-key-title"><span>' + title + '</span>' +
    (picking ? '' : aimSymbol) + '</span></h2>' + (picking ? '' : '<p class="tee-plan-aim">' + (planOwner ? esc(planOwner) + ' · ' : '') + esc(main.aimLabel) + '</p>') + '</div>' +
    '<span class="tee-plan-nav">' + backButton +
    '<button type="button" class="sheet-x" data-act="close" aria-label="Close tee plan">' + icon('close') + '</button></span></div>';

  if (picking) {
    const rows = plan.others.map(option => {
      const club = option.chosen ? main : option;
      return  '<button class="tee-club-option" type="button" data-act="club:' + esc(club.name) + '" aria-pressed="' + option.chosen + '">' +
      '<span><b>' + esc(club.label) + '</b>' + (basisNote(club) ? '<small>' + esc(basisNote(club)) + '</small>' : club.tag ? '<small>' + esc(club.tag) + '</small>' : '') + '<small>' + club.tenths.fairway + ' fairway · ' + club.tenths.trees + ' trees' +
      (club.tenths.water ? ' · ' + club.tenths.water + ' water' : '') + '</small></span><span><b>Leaves ' + distance(club.leaves) + '</b><small>then ' + esc(club.then) + '</small></span>' +
      '<span class="tee-club-check" aria-hidden="true">' + (option.chosen ? icon('check') : '') + '</span></button>';
    }).join('');
    return heading + rows + '<p class="tee-plan-source">Estimated finishes per 10 tee shots. ' + esc(planModelLine(plan)) + '</p>' +
      // 42.0.10 (item 2): a close call names the other club and its gap, in Why?'s words (caddie-card.js closeCallText).
      closeLines.map(t => '<p class="tee-plan-source">' + esc(t) + '</p>').join('');
  }

  const metric = (label, value) => '<div><dt>' + label + '</dt><dd>' + distance(value) + '</dd></div>';
  const outcomes = Object.entries(main.tenths).filter(([, count]) => count > 0);
  const marks = outcomes.map(([lie, count]) => ('<i class="seg-' + esc(lie) + '"></i>').repeat(count)).join('');
  const counts = outcomes.map(([lie, count]) => '<span>' + count + ' ' + esc(lie) + '</span>').join(' · ');
  // 42.0.9 (item 4): a marked club says it under the outcomes (planBasisHtml below), so the summary does not say it twice.
  const source = basisNote(main) ? '' : [main.tag === 'few shots' && main.shots ? '' : main.tag, main.shots ? plural(main.shots, 'shot') : ''].filter(Boolean).map(esc).join(' · ');
  const action = (act, label) => '<button type="button" class="btn btn-line" data-act="' + act + '">' + label + '</button>';
  const boundaryDetails = boundary ? '<p>Out of bounds · ' + (boundary.outShare < .01 ? 'under 1 in 100' : '1 in ' + Math.round(1 / boundary.outShare)) +
    '. The boundary is ' + distance(boundary.fromMiddleYd) + ' ' + esc(boundary.side) + ' of the fairway middle (' +
    (boundary.tag === 'moved' ? 'set by you' : 'estimated') + ').</p>' + action('drag', 'Drag the boundary line') : '';
  return heading +
    '<dl class="tee-plan-metrics">' + metric('Planned total', main.plan) + metric('Carry', main.carry) + metric('Left to centre', main.leaves) + '</dl>' +
    '<p class="tee-plan-edges">Left to front <b>' + distance(main.front) + '</b> · back <b>' + distance(main.back) + '</b></p>' +
    '<section class="tee-plan-outcomes"><h3>Where 10 tee shots finish</h3><span class="ten" aria-hidden="true">' + marks +
    '</span><p>' + counts + '</p></section>' +
    // 42.0.10 (items 2, 3): the model, the close call with its gap ("Close call: 4-iron is 0.05 strokes behind.") and a club on
    // few confirmed shots ("2-iron · provisional · distance from 2 shots."), as Why? says them.
    planBasisHtml({club: main, close, supportedClose, others: [], model: plan.model}) +
    '<details class="tee-plan-details"' + (detailsOpen ? ' open' : '') + '><summary>Pattern details' + (source ? '<small>' + source + '</small>' : '') + '</summary>' +
    '<p>The oval covers 8 in 10 landings and is ' + distance(plan.widthYd) + ' wide. Left or right bias is unknown.</p>' +
    [close, supportedClose].filter(Boolean).map(c => '<p>' + esc(c.label) + ' leaves ' + distance(c.leaves) + '.</p>').join('') +
    (originLabel ? '<p>Measured from ' + esc(originLabel) + '.</p>' : '') +
    (main.source === 'trackman' ? '<p>Range shots at 25 °C. Carry can be shorter on a cold day.</p>' : '') +
    (main.soft ? '<p>Soft ground ' + distance(main.soft) + (main.firm ? ' · Firm ground ' + distance(main.firm) : '') + '.</p>' : '') +
    boundaryDetails + '</details>' +
    '<div class="pair">' + action('other', 'Other club') + (plan.aims.length > 1 ? action('aim', 'Move aim') : '') + '</div>';
}

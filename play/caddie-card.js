// The Caddie card (Hole 12 first). One card above the gold button, the same in Plan, 3D and Ground.
//
//   134 m  to aim · left half                   measured: the fact, the same number as the line on the map
//   plays 133 → 9-iron                     ›    plays-like in the quiet tint, then the one club to hit
//   One club more: headwind +8                  only when the conditions change the club
//
// One club only: the club for the plays-like distance. The gold button names the same club.
// Self-contained (no DOM at load), so it can be tested on its own.
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const ARROW = '<svg class="cc-arrow" viewBox="0 0 16 12" aria-hidden="true"><path d="M1 6h12M9 2l4 4-4 4"/></svg>';
const GO = '<svg class="cc-go" viewBox="0 0 7 12" aria-hidden="true"><path d="M1 1l5 5-5 5"/></svg>';
const CROSS = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9"/></svg>';
const RING = '<span class="cc-ring" aria-hidden="true"></span>';
const CROSSHAIR = '<svg class="cc-mark" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5.2"/><path d="M12 2.6v4.2M12 17.2v4.2M2.6 12h4.2M17.2 12h4.2"/></svg>';
const MINUS = '−';

const CHANGE = {1:'One club more', 2:'Two clubs more', '-1':'One club less', '-2':'Two clubs less'};
const CAUSE = {
  wind:[['headwind', 'tailwind']],
  height:[['uphill', 'downhill']],
  temp:[['cold', 'warm']]
};

// What the conditions did, in a few words, when they change the club.
//   steps    clubs the plays-like club is longer (+) or shorter (-) than the club for the measured distance
//   parts    {wind, height, temp} in the golfer's unit, + plays longer
// "One club more: headwind +8" · "One club less: downhill −9, tailwind −7". At most two causes,
// biggest first; anything under 2 is left out. Nothing when the club is the same.
export function conditionsLine(steps, parts = {}) {
  const words = CHANGE[String(Math.max(-2, Math.min(2, Math.round(steps || 0))))];
  if (!words) return '';
  const causes = Object.entries(parts)
    .filter(([key, v]) => CAUSE[key] && Number.isFinite(v) && Math.abs(Math.round(v)) >= 2)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 2)
    .map(([key, v]) => {
      const n = Math.round(v), [up, down] = CAUSE[key][0];
      return (n > 0 ? up + ' +' : down + ' ' + MINUS) + Math.abs(n);
    });
  return causes.length ? words + ': ' + causes.join(', ') : words;
}

// A short club name never cut: "9-iron", "58° wedge", "PW".
// Release 2: wedges by name, as the storyboard writes them ("Sand wedge"). Display only.
const WEDGE_WORDS = {PW: 'Pitching wedge', GW: 'Gap wedge', SW: 'Sand wedge', LW: 'Lob wedge'};
export function clubWords(name) {
  const s = String(name || '').trim();
  if (WEDGE_WORDS[s.toUpperCase()]) return WEDGE_WORDS[s.toUpperCase()];
  if (/^\d+i$/i.test(s)) return s.slice(0, -1) + '-iron';
  if (/^\d+w$/i.test(s)) return s.slice(0, -1) + '-wood';
  if (/^\d+h$/i.test(s)) return s.slice(0, -1) + '-hybrid';
  if (/^\d+°$/.test(s)) return s + ' wedge';
  return s;
}

// 42.0.7 (item 10): Why? when the shot plays between two of his clubs (caddie()'s advice.between). Both clubs, each with the
// app's estimate of how many in 10 finish on the green, then "Add a club". Existing Why classes only (no new CSS):
// .why-cap, .why-note, .why-row.plan-row (.why-best for the club on the card), .why-actions.
//   current   the club the card shows now: Caddie's, or the golfer's own choice. That row is marked. The other row is a
//             button: Caddie's club goes back to Caddie's plan (data-act="caddieplan"), any other club is used for this
//             shot (data-act="use:<name>"), as the Why sheet's plan rows already do.
//   "Add a club" is data-act="addclub" (the app takes him to the Bag).
export function betweenClubsHtml(between, {current = null} = {}) {
  if (!between?.options?.length) return '';
  const shown = current || between.recommended;
  const rows = between.options.map(o => {
    const text = o.stockText + ' · ' + o.onGreenText + ' on the green' + (o.note ? ' · ' + o.note : '');
    const inner = '<b>' + esc(o.words) + '</b><span>' + esc(text) + '</span>';
    const said = o.words + ', ' + text.replace(' · ', ': estimated ');
    if (o.name === shown) {
      return '<div class="why-row plan-row why-best" role="group" aria-label="' + esc(said) + '">' + inner +
        '<em>' + (o.recommended ? 'Caddie' : 'Your choice') + '</em></div>';
    }
    return '<button type="button" class="why-row plan-row" data-act="' + (o.recommended ? 'caddieplan' : 'use:' + esc(o.name)) + '" aria-label="' +
      esc((o.recommended ? 'Use Caddie’s plan. ' : 'Use for this shot. ') + said) + '">' + inner + '<em>' + (o.recommended ? 'Caddie' : 'Use') + '</em></button>';
  });
  return '<div class="why-between" role="group" aria-label="' + esc(between.head) + '">' +
    '<p class="why-cap">' + esc(between.head) + '</p>' +
    '<p class="why-note">' + esc(between.gapText) + '</p>' + rows.join('') +
    '<p class="why-note">The app’s estimate from your Bag: how many of 10 shots finish on the green.</p>' +
    '<p class="why-actions"><button type="button" class="btn btn-line" data-act="addclub">Add a club</button></p></div>';
}

// ---- 42.0.9 (item 4): what the advice rests on, in Why? ----
// The tee plan and the Caddie score every option with the app's Handicap 18 model, whatever benchmark Stats is set to
// (advice.model / plan.model, 'h18'). A club whose distance rests on few confirmed shots is marked (advice.club.basis,
// advice.others[].basis, plan rows' basis: course-profile.js distanceBasis). Words only: nothing here changes a club.
const MODEL_NAMES = {h18: 'Handicap 18', scratch: 'Scratch', tour: 'Tour pro'};
export function planModelText(model = 'h18') {
  return 'Plan uses the app’s ' + (MODEL_NAMES[model] || (/^hcp-\d+$/.test(model) ? 'Handicap ' + model.slice(4) + ' (interpolated)' : MODEL_NAMES.h18)) + ' model';
}
// "distance from 2 shots", "distance from 16 shots to confirm"; '' when the distance does not rest on few confirmed shots.
// 42.0.10 (item 3): the Caddie's own pick on few confirmed shots carries basis.provisional (teeplan.js teePlan, caddie.js
// caddie()): "provisional · distance from 2 shots", so the hole screen, Why? and the tee plan say it with no change of their own.
export function distanceBasisText(basis) {
  if (!basis?.few || !(basis.shots >= 0)) return '';
  const pre = basis.provisional ? 'provisional · ' : '';
  if (!basis.confirmed && basis.unconfirmed) return pre + 'distance from ' + basis.unconfirmed + ' shot' + (basis.unconfirmed === 1 ? '' : 's') + ' to confirm';
  return pre + 'distance from ' + basis.confirmed + ' shot' + (basis.confirmed === 1 ? '' : 's');
}

// ---- 42.0.10 (item 2): close calls ----
// close (advice.close from caddie(), plan.close from teePlan()): {name, label, basis, gap, ahead, kept, supported, margin}.
// gap: the two clubs' difference in the app's expected strokes; ahead: the other club scores better (the answer was kept
// inside the margin: kept 'longer' | 'penalty' | 'shown' | 'yours'); supported: shown because its distance rests on more
// confirmed shots than a provisional pick's. Figures are rounded after the comparison.
//   "Close call: 4-iron is 0.04 strokes behind."
//   "Close call: 4-iron scores 0.04 strokes better; within 0.05 the app keeps the longer club."
//   "Close call: 4-iron is 0.02 strokes behind and its distance rests on 24 confirmed shots."
// '' when there is no close call. Words only: nothing here changes a club.
const KEPT = {
  longer: 'within {m} the app keeps the longer club',
  penalty: 'within {m} the app keeps the club with fewer penalty shots',
  driver: 'when it is this close the app takes Driver, if it has the room',
  fits: 'when it is this close the app takes the longest club that fits the gap',
  shown: 'within {m} the app keeps the answer it already showed',
  yours: 'you chose this club'
};
export function closeCallText(close) {
  if (!close || !Number.isFinite(close.gap)) return '';
  // Two places, or three where two would read as the margin itself ("0.045", not "0.05", inside a 0.05 margin).
  const m = String(close.margin ?? .05), g = close.gap < .005 ? 'under 0.01' : close.gap.toFixed(2) === Number(m).toFixed(2) ? close.gap.toFixed(3) : close.gap.toFixed(2);
  if (close.coursePick) {
    const pick = close.coursePick, chosen = clubWords(pick.label || pick.name), other = clubWords(close.label || close.name);
    const gap = close.gap < 1e-12 ? 'Both clubs have the same projected score.' :
      (close.ahead ? other : chosen) + ' leads by ' + g + ' strokes.';
    return gap + ' Caddie favours ' + chosen + ' with ' + pick.courseShots + ' qualifying course shots against ' +
      (close.basis?.courseShots || 0) + ' for ' + other + '.';
  }
  // A thin close-call club says so after its name (lead): "Close call: 4-iron · distance from 3 shots · is 0.04 strokes behind."
  const thin = close.supported ? '' : distanceBasisText(close.basis);
  let t = 'Close call: ' + clubWords(close.label || close.name) + (thin ? ' · ' + thin + ' ·' : '') + (close.ahead ? ' scores ' + g + ' strokes better' : ' is ' + g + ' strokes behind');
  if (close.ahead && KEPT[close.kept]) t += '; ' + KEPT[close.kept].replace('{m}', m);
  if (close.supported) {
    const b = close.basis || {};
    if (b.source === 'trackman' && b.confirmed > 0) t += (close.ahead ? ', and' : ' and') + ' its distance rests on ' + b.confirmed + ' confirmed shot' + (b.confirmed === 1 ? '' : 's');
    else if (b.source === 'typed') t += (close.ahead ? ', and' : ' and') + ' its distance is the one you entered';
  }
  return t + '.';
}
// "2-iron · distance from 2 shots", or the club alone.
export function clubBasisLabel(label, basis) {
  const note = distanceBasisText(basis), words = clubWords(label);
  return note ? words + ' · ' + note : words;
}
// The Why? lines: the model, then (42.0.10) the close call (advice.close), then each club named in the answer whose distance
// rests on few confirmed shots (at most three). A thin close-call club says so in its own line (closeCallText).
// advice.supportedClose (lead, item 3): a second close-call line, the better-supported club, when the nearest one is thin.
// Existing Why class only (.why-note).
export function planBasisHtml(advice) {
  return planBasisLines(advice).map(t => '<p class="why-note">' + esc(t) + '</p>').join('');
}
// 44.1 (B2): the same lines as text, in the same order (model, close call, better-supported close call, thin clubs), for a
// screen that draws them itself (the new hole screen's plan sheet, holePlanWords below).
export function planBasisLines(advice) {
  if (!advice || advice.silent) return [];
  const clubs = [advice.club, ...(advice.others || [])].filter(c => c && !c.synthetic && distanceBasisText(c.basis));
  const seen = new Set(), lines = [];
  for (const c of clubs) { if (seen.has(c.name)) continue; seen.add(c.name); lines.push(clubBasisLabel(c.label || c.name, c.basis) + '.'); }
  const close = closeCallText(advice.close), better = closeCallText(advice.supportedClose);
  return [planModelText(advice.model) + ' · modelled, not measured personal scoring; range Scratch–18.', advice.weatherBasis, close, better, ...lines.slice(0, 3)].filter(Boolean);
}

// ---- 44.1 (B2): the Caddie's plan with legs, in 42.0.10's words, for the new hole screen (play/first/) ----
// From the hole screen's own plan, never a second one: advice = app.js planCaddieShot (caddieAdvice), legs = caddie.js
// nextLegs, next = caddie.js nextClub, exactly what the hole screen's caddie line and Why? are built from.
//   lead, said    target-strip.js caddieLineHtml's line: "Caddie’s plan" over "Driver, 7-iron, pitching wedge" (chain, 2+
//                 legs), or with one leg "Caddie suggests" over "Driver, right half of the fairway"
//   basis, cross  the lines under it (app.js caddieBasisLine(advice, true), adviceCross(advice).text), passed in
//   title, steps  app.js openWhy's plan sheet: "Driver, then 7i"; "1 Driver · middle of the fairway · leaves 252" with its
//                 first reason, "2 then 7i · right half of the fairway", "3 then PW · front of the green"
//   notes         Why?'s lines under the steps (planBasisHtml({...advice, others: []})): the model, the close call(s), the
//                 provisional / thin distance of the Caddie's club; sample: Why?'s sample-bag line, passed in
// null when there is no plan to show: no legs, his own choice (personal), or "You're between clubs" (that line leads instead).
// num: a distance in yards to the golfer's unit, as app.js num. Words only.
export function holePlanWords({advice, legs = [], next = null, num = y => String(Math.round(y)), basis = [], cross = '', sample = ''}) {
  if (!advice || advice.silent || !advice.club || advice.personal || advice.between || !legs?.length) return null;
  const lower = t => t ? t[0].toLowerCase() + t.slice(1) : '';
  const items = [advice.club.label && advice.club.label !== advice.club.name ? advice.club.label : clubWords(advice.club.name),
    ...legs.map(l => clubWords(l.club?.name || ''))].filter(Boolean);
  const chain = legs.length >= 2 && items.length > 1 ? next&&!next.sure&&Number.isFinite(legs[0].leaves) ? items[0]+', then lay up to '+num(legs[0].leaves) : items.map((c, i) => i ? String(c).replace(/^./, x => x.toLowerCase()) : String(c)).join(', ') : '';
  const isSample = advice.club.source === 'sample';
  // One leg after this shot: the line is caddieLineHtml's "Caddie suggests" over "Driver, right half of the fairway"; its Why?
  // is still the plan sheet (the steps below), as on the hole screen.
  const said = chain || items[0] + (advice.aimText ? ', ' + lower(String(advice.aimText).trim()) : '');
  const leg2 = legs[0], sure = next?.sure, nextLabel = next?.label || leg2.club?.name || '';
  const steps = [
    {n: 1, head: advice.club.name + ' · ' + lower(advice.aimText) + (advice.reasons?.[0]?.includes('leaves ')?'':' · leaves ' + num(advice.leaves)), sub: (advice.reasons?.[0] || '').replace('; leaves ','. Leaves ')},
    {n: 2, head: nextLabel.replace(/^./, c=>c.toUpperCase()) + ' · ' + lower(leg2.aimText),
      sub: sure || !next ? ((leg2.reasons || []).find(r => / in 10 finish| is (water|sand)/.test(r)) || '') :
        (legs[1] && Number.isFinite(leg2.leaves) ? 'Lay up to leave '+num(leg2.leaves)+' to the centre. Check the lie before choosing a club.' : 'Check your lie and distance after the tee shot.')}];
  if (legs[1]) steps.push({n: 3, head: clubWords(legs[1].club.name) + ' · ' + lower(legs[1].aimText), sub: ''});
  return {lead: (chain ? 'Caddie’s plan' : 'Caddie suggests') + (isSample ? ' · sample bag' : ''), chain, said, basis: (Array.isArray(basis) ? basis : [basis]).filter(Boolean), cross: cross || '',
    title: (advice.club.label || advice.club.name) + (next?.label ? ', then ' + next.label : ''), steps,
    notes: planBasisLines({...advice, others: []}), sample: sample || '', club: advice.club.name, legs: legs.length,
    // Where each leg's ball is planned to stop (picture points), as the hole screen draws its legs: the Caddie's aim, then each leg's.
    centres: [advice.centre, ...legs.map(l => l.centre)].filter(Boolean).map(c => ({x: c.x, y: c.y}))};
}

// ---- 42.0.9 (item 5): crosswind beside the club ----
// advice.crosswind {mph, side, allow} (wind.js crosswind, on the line of the shot the Caddie names). From 10 mph:
// "Allow for crosswind from the right". No drift yardage. '' below 10 mph or with no wind.
export function crosswindText(c) {
  return c?.allow && c.side ? 'Allow for crosswind from the ' + c.side : '';
}

// card: {
//   num, unit, where       "134", "m", "to aim · left half"
//   plays                  "133" or null (Plays-like off, or the same as num)
//   club, clubDashed       the club to hit; dashed when there is no data for it
//   line3, line3Kind       the conditions line, a pause note ('pause') or a warning ('warn')
//   why                    attributes of the button that opens Why this club?
//   side                   {text, attrs} a second, smaller action on the right (the target's "10 m to centre ›")
//   foot                   {text, attrs} a full-width line under the card (the target's cost)
//   clear                  attributes of the clear button, or '' for none
//   weak                   the card is paused: everything dashed and dimmed
//   target                 the golfer's own target: a crosshair, not the Caddie's ring
//   cross                  42.0.9 (item 5): "Allow for crosswind from the right" (crosswindText), beside the club, always shown
// }
export function caddieCardHtml(card) {
  if (!card) return '';
  const clear = card.clear ? '<button type="button" class="cc-clear" ' + card.clear + ' aria-label="Clear target">' + CROSS + '</button>' : '';
  if (card.message) {
    return '<section class="caddie-card' + (card.weak ? ' is-weak' : '') + '" aria-label="Caddie"><div class="cc-row">' +
      '<p class="cc-message">' + esc(card.message) + '</p>' + clear + '</div></section>';
  }
  if (card.num == null) return '';
  const plays = card.plays != null && String(card.plays) !== String(card.num) ? String(card.plays) : null;
  const club = card.club ? '<b class="cc-club' + (card.clubDashed ? ' is-guess' : '') + '">' + esc(clubWords(card.club)) + '</b>' : '';
  const short = card.short > 0 ? card.short + ' ' + card.unit + ' short' : '';
  const l2 = (plays ? '<span class="cc-plays">plays ' + esc(plays) + '</span>' + (club ? ARROW + club : '') : club) +
    (short ? '<span class="cc-short">' + esc(short) + '</span>' : '') +
    (card.cross ? '<span class="cc-short cc-cross">' + esc(card.cross) + '</span>' : '');
  const l3 = card.line3 ? '<span class="cc-l3' + (card.line3Kind ? ' is-' + card.line3Kind : '') + '">' + esc(card.line3) + '</span>' : '';
  const spoken = [card.num + ' ' + (card.unit === 'yd' ? 'yards' : 'metres') + ' ' + (card.where || ''),
    plays ? 'plays ' + plays : '', card.club ? clubWords(card.club) : '', short, card.cross || '', card.line3 || ''].filter(Boolean).join(', ');
  const face = (card.target ? CROSSHAIR : RING) + '<span class="cc-text"><span class="cc-l1"><b>' + esc(card.num) + '</b><small>' + esc(card.unit) +
    '</small><span class="cc-where">' + esc(card.where || '') + '</span></span>' + (l2 ? '<span class="cc-l2">' + l2 + '</span>' : '') + (card.inWater ? '' : l3) + '</span>';
  const main = card.why
    ? '<button type="button" class="cc-main" ' + card.why + ' aria-haspopup="dialog" aria-label="' + esc(spoken + '. Why this club?') + '">' + face + (card.side ? '' : GO) + '</button>'
    : '<div class="cc-main"><span class="sr-only">' + esc(spoken) + '</span><span class="cc-face" aria-hidden="true">' + face + '</span></div>';
  const side = card.side ? '<button type="button" class="cc-side" ' + card.side.attrs +
    (card.side.label ? ' aria-label="' + esc(card.side.label) + '"' : '') + '><span>' +
    (card.side.origin ? '<small class="cc-origin">' + esc(card.side.origin) + '</small>' : '') + esc(card.side.text) + '</span>' + GO + '</button>' : '';
  const foot = card.foot ? '<button type="button" class="cc-foot" ' + card.foot.attrs + '>' + esc(card.foot.text) + GO + '</button>' : '';
  return '<section class="caddie-card' + (card.weak ? ' is-weak' : '') + (card.target ? ' is-target' : '') + (card.inWater ? ' is-water' : '') + '" aria-label="Caddie">' +
    '<div class="cc-row">' + main + side + clear + '</div>' +
    (card.inWater ? '<div class="cc-notice" aria-hidden="true">' + l3 + '</div>' : '') + foot + '</section>';
}

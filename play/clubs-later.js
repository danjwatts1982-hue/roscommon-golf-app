// Release 3 item 11 (J13-6): "Add your clubs" after the round. Keeps the J5-2 promise "Or add it after the round":
// each shot of a finished round that has no club gets a picker that opens the bag in its fixed order (the families,
// then that family's clubs; never sorted by distance), or stays "Not sure". This page only says what the golfer chose;
// the app stores it through book.editSavedShots(), which changes nothing but those shots' club and clubSource.
// ctx = {entry, shots, families, unit, on(action, value)} (plan 5a), as app.js passes it:
//   entry     the finished round
//   shots     [{hole, shotId, number, lie, pos, end, yards, penalty, drop}]: every shot of the round with no club
//   families  [{name:'Woods'|'Hybrids'|'Irons'|'Wedges', clubs:[bag names in bag order]}]
//   on('save', [{hole, shotId, club}]) -> false when the book refused; on('back')
import {esc, icon, dayText, plural, ordinal, yardsIn} from './ui.js?v=ux-r451317r1';
import {playedOn} from './round-card.js?v=ux-r451317r1';
import {roundFacts} from './facts.js?v=ux-r451317r1';
import {teeEstimateLabel} from './round.js?v=ux-r451317r1';
import {holeMiniSvg} from './round-story.js?v=ux-r451317r1';
import {clubText} from './fix-sheet.js?v=ux-r451317r1';

const FAMILY_WORD = {Woods: 'Wood', Hybrids: 'Hybrid', Irons: 'Iron', Wedges: 'Wedge'};
const STROKE_WORD = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
const familyName = name => FAMILY_WORD[name] || String(name || '');
// The choices are view state until Save: round id -> {picks: Map(shotId -> club), family: Map(shotId -> family open), error}
const STATE = new Map();
// 42.0.2 (review 2, fix 4): which shot got which club, for the Bag's one-shot note, so it can say for each shot whether it
// counts in the golfer's distances (a penalty shot, an estimated one ... does not). bagview.js reads it beside app.js's note
// ('roscommon.clubs-added.v1': {id, at, clubs}) and removes it. Session storage only: nothing about the round is stored here.
// Written before on('save'), because a saved round goes straight to the Bag.
const CLUBS_ADDED_SHOTS_KEY = 'roscommon.clubs-added-shots.v1';

function shotWords(s) {
  if (s.drop) return 'From a drop';
  if (s.number === 1 && (s.lie === 'tee' || !s.lie)) return 'Tee shot';
  return (STROKE_WORD[s.number] || 'Shot ' + s.number) + (STROKE_WORD[s.number] ? ' shot' : '');
}
// A small plan of the hole with the shot drawn as a line (no numbers: at this size they could not be read).
function planOf(s) {
  const line = ({px, py}) => s.pos ? (s.end
    ? '<line x1="' + px(s.pos).toFixed(1) + '" y1="' + py(s.pos).toFixed(1) + '" x2="' + px(s.end).toFixed(1) + '" y2="' + py(s.end).toFixed(1) + '" stroke="#0f3d82" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="' + px(s.end).toFixed(1) + '" cy="' + py(s.end).toFixed(1) + '" r="7" fill="#fffdf6" stroke="#0f3d82" stroke-width="4"/>'
    : '') + '<circle cx="' + px(s.pos).toFixed(1) + '" cy="' + py(s.pos).toFixed(1) + '" r="8" fill="#0f3d82" stroke="#fffdf6" stroke-width="3"/>' : '';
  return holeMiniSvg(s.hole, {extraOverlay: line, label: 'Plan of the ' + ordinal(s.hole)});
}

export function renderClubsLater(root, ctx = {}) {
  if (!root) return;
  const {entry = null, shots = [], families = [], unit = 'yd', on = () => {}} = ctx;
  root.dataset.page = 'round';
  const u = unit === 'm' ? 'm' : 'yd';
  const id = entry?.id || '';
  const st = STATE.get(id) || {picks: new Map(), family: new Map(), error: ''};
  STATE.set(id, st);
  // Legacy guesses are deliberately left open. Saving one answer may never
  // silently confirm the other clubs suggested in a previous app version.
  st.open ??= new Set();
  const suggested = shots.filter(s => s.suggested).length, blank = shots.length - suggested;
  const known = new Set(shots.map(s => s.shotId));
  const fams = (families || []).filter(f => f && f.name && Array.isArray(f.clubs) && f.clubs.length);
  const allowed = new Set(fams.flatMap(f => f.clubs));
  for (const [k,v] of st.picks) if (!known.has(k) || !allowed.has(v)) st.picks.delete(k);
  const date = entry ? dayText(playedOn(entry)) : '';
  const head = '<div class="sub-bar clx-bar"><button type="button" class="back dark" data-clx-back aria-label="Back">' + icon('left') + 'Back</button>' +
    '<h1 class="clx-title">' + (suggested ? 'Check' : 'Add') + ' your clubs</h1><img class="clx-crest" src="icons/crest.webp" alt="" width="36" height="42"></div>';
  if (!entry || !shots.length) {
    root.innerHTML = '<div class="page round-page clx-page">' + head + '<div class="page-body clx-body"><p class="clx-intro">' +
      (entry ? 'Every club in this round is confirmed.' : 'This round is not on this phone.') + '</p>' +
      '<button type="button" class="btn btn-line wide" data-clx-back>Back</button></div></div>';
    bind();
    return;
  }
  // Each shot carries its own picker, always open (one tap fewer than a menu): the families in bag order, then that
  // family's clubs in bag order; "Not sure" is always there and leaves the shot without a club.
  const rows = shots.map(s => {
    const sid = s.shotId, club = st.picks.get(sid) || null, famName = st.family.get(sid) || null;
    const fam = famName ? fams.find(f => f.name === famName) : null;
    const origin = teeEstimateLabel(entry.state?.holes?.[s.hole]?.shots?.find(shot => shot.id === sid));
    const dist = [Number.isFinite(s.yards) ? yardsIn(s.yards, u) + ' ' + u : '', origin].filter(Boolean).join(' · ');
    const what = 'The ' + ordinal(s.hole) + ', ' + shotWords(s).toLowerCase() + (dist ? ', ' + dist : '');
    const long = s.suggested && s.far && !club ? '<span>Too far for ' + (/^[aeiou8]/i.test(clubText(s.suggested)) ? 'an ' : 'a ') + esc(clubText(s.suggested).toLowerCase()) + '</span>' : '';
    const status = club && !st.open.has(sid) ? '<button type="button" class="clx-status clx-edit" data-clx-open="' + esc(sid) + '" aria-label="' + esc(clubText(club) + '. Change the club') + '">' + esc(clubText(club)) + icon('edit') + '</button>'
      : club ? '<span class="clx-status is-set"><span class="clx-tick">' + icon('check') + '</span>' + esc(clubText(club)) + '</span>'
      : '<span class="clx-status">No club yet</span>';
    const unsure = '<button type="button" class="btn btn-line clx-choice clx-unsure" data-clx-unsure="' + esc(sid) + '" aria-pressed="' + !club + '">Not sure</button>';
    const picker = club && !st.open.has(sid) ? '' : fam
      ? '<div class="clx-picker" role="group" aria-label="' + esc(what + ': ' + familyName(fam.name)) + '"><div class="clx-choices clx-clubs">' +
        fam.clubs.map(c => '<button type="button" class="btn btn-line clx-choice" data-clx-club="' + esc(c) + '" data-clx-shot="' + esc(sid) + '" aria-pressed="' + (club === c) + '">' + esc(clubText(c)) + '</button>').join('') + '</div>' +
        '<div class="clx-pair"><button type="button" class="link clx-again" data-clx-families="' + esc(sid) + '">' + icon('left') + 'Another family</button>' + unsure + '</div></div>'
      : '<div class="clx-picker" role="group" aria-label="' + esc(what + ': which club') + '"><div class="clx-choices clx-fams">' +
        fams.map(f => '<button type="button" class="btn btn-line clx-choice" data-clx-family="' + esc(f.name) + '" data-clx-shot="' + esc(sid) + '">' + esc(familyName(f.name)) + '</button>').join('') + '</div>' +
        unsure + '</div>';
    return '<li class="clx-row' + (club ? ' is-set' : '') + '" aria-label="' + esc(what) + '"><div class="clx-shot"><div class="clx-plan">' + planOf(s) + '</div>' +
      '<p class="clx-words"><b>The ' + ordinal(s.hole) + '</b><span>' + esc(shotWords(s)) + '</span>' + (dist ? '<span>' + esc(dist) + '</span>' : '') + long + '</p>' + status + '</div>' + picker + '</li>';
  }).join('');
  const f = roundFacts(entry);
  const scoreText = (f.pickedUp ? plural(f.scored, 'hole') + ' scored' : f.total != null ? String(f.total) : '') + (f.points !== null ? (f.pickedUp || f.total != null ? ' · ' : '') + plural(f.points, 'point') : '');
  const chosen = shots.filter(s => st.picks.get(s.shotId)).length;
  root.innerHTML = '<div class="page round-page clx-page">' + head +
    '<div class="page-body clx-body">' +
      '<p class="clx-intro">' + (suggested ? esc((suggested === 1 ? 'The app suggested one of these.' : 'The app suggested ' + (blank ? suggested + ' of these' : 'these ' + suggested) + ' while you walked.') + ' Pick the clubs you remember. Guesses stay unconfirmed.') : esc((shots.length === 1 ? 'One shot' : shots.length + ' shots') + ' from ' + date + (shots.length === 1 ? ' has' : ' have') + ' no club. Add what you remember.')) + '</p>' +
      '<ul class="clx-list">' + rows + '</ul>' +
      '<p class="clx-order">Choose the club type, then the club you played.</p>' +
    '</div>' +
    '<div class="clx-foot">' +
      (scoreText ? '<p class="clx-same"><b>' + (f.points !== null ? 'Your score and points do not change: ' : 'Your score does not change: ') + '<span class="clx-nowrap">' + esc(scoreText) + '.</span></b></p>' : '') +
      (st.error ? '<p class="clx-error" role="alert">' + esc(st.error) + '</p>' : '') +
      '<button type="button" class="btn ' + (chosen ? 'btn-gold' : 'btn-line') + ' wide clx-save" data-clx-save' + (chosen ? '' : ' disabled aria-disabled="true"') + '>' + (chosen ? icon('check') : '') +
      (chosen ? (suggested ? 'Confirm ' : 'Save ') + plural(chosen, 'club') : 'Choose a club to save') + '</button>' +
    '</div></div>';
  bind();

  function redraw(focus) {
    renderClubsLater(root, ctx);
    if (focus) root.querySelector(focus)?.focus({preventScroll: false});
  }
  function bind() {
    root.onclick = e => {
      const b = e.target.closest('button');
      if (!b || !root.contains(b) || b.disabled) return;
      if (b.hasAttribute('data-clx-back')) { on('back'); return; }
      if (b.dataset.clxOpen) { const open = b.dataset.clxOpen; st.open.add(open); redraw('[data-clx-shot="' + CSS.escape(open) + '"]'); return; }
      const sid = b.dataset.clxShot || b.dataset.clxUnsure || b.dataset.clxFamilies;
      const row = sel => '[data-clx-shot="' + CSS.escape(sid) + '"]' + sel;
      if (b.dataset.clxFamily) { st.family.set(sid, b.dataset.clxFamily); st.error = ''; redraw(row('[data-clx-club]')); return; }
      if (b.hasAttribute('data-clx-families')) { st.family.delete(sid); redraw(row('[data-clx-family]')); return; }
      if (b.dataset.clxClub) { st.picks.set(sid, b.dataset.clxClub); st.family.delete(sid); st.open.delete(sid); st.error = ''; redraw('[data-clx-open="' + CSS.escape(sid) + '"]'); return; }
      if (b.hasAttribute('data-clx-unsure')) { st.picks.delete(sid); st.family.delete(sid); redraw('[data-clx-unsure="' + CSS.escape(sid) + '"]'); return; }
      if (b.hasAttribute('data-clx-save')) {
        const edits = shots.filter(s => st.picks.get(s.shotId)).map(s => ({hole: s.hole, shotId: s.shotId, club: st.picks.get(s.shotId)}));
        if (!edits.length) return;
        try { sessionStorage.setItem(CLUBS_ADDED_SHOTS_KEY, JSON.stringify({id, at: Date.now(), shots: edits})); } catch {}
        const result = on('save', edits);
        if (result === false) {
          try { sessionStorage.removeItem(CLUBS_ADDED_SHOTS_KEY); } catch {}
          st.error = 'Not saved. The round could not be changed on this phone.'; redraw('[data-clx-save]'); return;
        }
        STATE.delete(id);
      }
    };
  }
}

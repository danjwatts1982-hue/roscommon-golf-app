// Release 2 item 10: "Fix shot 2" (J4-2) and "Add a shot you forgot" (J4-4). They only say what the golfer chose; the
// app makes the change through round.js, so every fix keeps today's one-step Undo.
import {esc, icon, openSheet} from './ui.js?v=ux-r451290r1';
import {teeEstimateLabel} from './round.js?v=ux-r451290r1';

// Clubs spelled out, as on the storyboard: "7 iron", "Pitching wedge", "3 wood". Names the bag does not know stay as typed.
const LONG = {PW: 'Pitching wedge', GW: 'Gap wedge', SW: 'Sand wedge', LW: 'Lob wedge', AW: 'Approach wedge'};
export function clubText(name) {
  const s = String(name ?? '').trim();
  if (LONG[s.toUpperCase()]) return LONG[s.toUpperCase()];
  const m = /^(\d+)\s*([iwh])$/i.exec(s);
  if (m) return m[1] + ' ' + ({i: 'iron', w: 'wood', h: 'hybrid'})[m[2].toLowerCase()];
  return s;
}
const closeButton = '<button type="button" class="btn btn-line sheet-close-words" data-act="close">' + icon('close') + 'Close</button>';
const glyphs = {
  club: '<path d="m8.5 7.8 8.3 2.7-3.5 10a1.5 1.5 0 0 1-1.9 1l-4.6-1.5a1.5 1.5 0 0 1-.9-1.9zM10.5 8.4l.9-4.2H8.2M14 9.5l2.3-7.1h3"/>',
  move: '<path d="M12 3v18M3 12h18M12 3l-3 3m3-3 3 3M12 21l-3-3m3 3 3-3M3 12l3-3m-3 3 3 3M21 12l-3-3m3 3-3 3"/>',
  water: '<path d="M12 3.5c3.6 4.3 6 7.6 6 10.5a6 6 0 0 1-12 0c0-2.9 2.4-6.2 6-10.5Z"/>',
  lost: '<path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4.5M12 17.5v.1"/>',
  penalty: '<path d="M12 5v14M5 12h14"/>',
  remove: '<path d="m6 6 12 12M18 6 6 18"/>'
};
const glyph = name => '<svg class="ic fx-glyph" viewBox="0 0 24 24" aria-hidden="true">' + glyphs[name] + '</svg>';

// J4-2: six plain choices for one shot. ctx (plan 5a): {shot, number, isLast, competition, on(action)}; optional
// detail ("7 iron, 131 m": the app's own distance words) and unit. on() receives 'club', 'move', 'water', 'lost',
// 'penalty' or 'delete' after the sheet has closed. "Lost or out of bounds" is for the last shot only (D22): for an
// earlier shot it is shown but cannot be chosen, with the reason under it.
export function openFixShot({shot = {}, number = 1, isLast = true, competition = false, on, detail = null, unit = 'yd'} = {}) {
  const words = detail || [shot.club ? clubText(shot.club) : competition ? 'No club yet' : 'Club not set',
    Number.isFinite(shot.yards) ? Math.round(unit === 'm' ? shot.yards * .9144 : shot.yards) + ' ' + (unit === 'm' ? 'm' : 'yd') : ''].filter(Boolean).join(', ');
  const tile = (act, name, label, {plus = false, off = false, note = ''} = {}) =>
    '<button type="button" class="fx-tile' + (act === 'delete' ? ' fx-tile-remove' : '') + '" data-act="' + act + '"' + (off ? ' disabled aria-describedby="fxLostNote"' : '') + '>' +
    '<span class="fx-tile-top">' + glyph(name) + (plus ? '<span class="fx-plus">+1 shot</span>' : '') + '</span><span class="fx-tile-words">' + label + '</span>' + note + '</button>';
  const html = '<div class="sheet-head fx-shot-head"><span class="fx-disc" aria-hidden="true">' + number + '</span><div><h2 class="sheet-title">Fix shot ' + number + '</h2><p>' + esc([words, teeEstimateLabel(shot)].filter(Boolean).join(' · ')) + '</p></div>' + closeButton + '</div>' +
    '<div class="fx-tiles">' +
    tile('club', 'club', 'Change club') +
    tile('move', 'move', 'Move where it finished') +
    tile('water', 'water', 'It went in water', {plus: true}) +
    tile('lost', 'lost', 'Lost or out of bounds', {plus: true, off: !isLast}) +
    tile('penalty', 'penalty', 'Add a penalty') +
    tile('delete', 'remove', 'Delete this shot') + '</div>' +
    (!isLast ? '<p class="fx-foot" id="fxLostNote">Lost or out of bounds is for your last shot only. For this one use Add a penalty.</p>' : '') +
    '<p class="fx-foot">' + icon('rounds') + 'You can undo any of these.</p>';
  let chosen = null;
  const sheet = openSheet({name: 'fix-shot', label: 'Fix shot ' + number, scrim: true, html,
    onClick(act, _b, me) {
      if (act === 'close') { me.close('dismiss'); return; }
      if (!['club', 'move', 'water', 'lost', 'penalty', 'delete'].includes(act) || (act === 'lost' && !isLast)) return;
      chosen = act;
      me.close('chosen');
      on?.(act);
    },
    onClose(reason) { if (reason === 'dismiss' && !chosen) on?.('close'); }
  });
  sheet.layer.classList.add('fx-sheet');
  const heading = sheet.body.querySelector('.sheet-title');
  heading?.setAttribute('tabindex', '-1');
  heading?.focus({preventScroll:true});
  return sheet;
}

// J4-4: a shot the golfer forgot to track. ctx (plan 5a): {gaps, clubs, competition, families, on(action, value)}.
//   gaps      where it can go: [{after:1, before:2, label?}, ...] (before null = after the last shot). The first is chosen
//             unless ctx.gap names another index; "Change" lists them all.
//   clubs     casual: club names in bag order. ctx.suggested (up to four names) are shown first; "Other" shows the rest.
//   families  competition: [{name:'Wood', clubs:[...]}, ...] in bag order (Rule 4.3: nothing chosen or sorted by
//             distance). A family shows its clubs; "No club" adds the shot without one ("Or add it after the round").
//   on('add', {gap, gapIndex, club}) when Add shot is tapped (club may be null); on('close') when dismissed.
// Optional: club (a name chosen at the start), note (the words under the clubs).
export function openForgotShot({gaps = [], clubs = [], competition = false, families = [], on, gap = 0, suggested = null, club = null,
  note = 'Estimated shots stay out of club distances.'} = {}) {
  const places = gaps.length ? gaps : [{after: 1, before: 2}];
  const placeText = g => g.label || (Number.isInteger(g.before) ? 'Goes between shots ' + g.after + ' and ' + g.before : 'Goes after shot ' + g.after);
  const familyList = (families || []).map(f => typeof f === 'string' ? {name: f, clubs: []} : f).filter(f => f && f.name);
  const state = {gap: Math.min(Math.max(0, gap | 0), places.length - 1), club, places: false, other: false, family: null, noClub: false};
  const quick = () => (Array.isArray(suggested) && suggested.length ? suggested : clubs).slice(0, 4);
  function clubButtons(list) {
    return list.map(name => '<button type="button" class="fg-club" data-act="club:' + esc(name) + '" aria-pressed="' + (state.club === name) + '">' + esc(clubText(name)) + '</button>').join('');
  }
  function clubPart() {
    if (competition) {
      const fam = familyList.find(f => f.name === state.family);
      return '<p class="fx-q" id="fgClubQ">Which club?</p>' +
        '<div class="fg-families" role="group" aria-labelledby="fgClubQ">' + familyList.map(f => '<button type="button" class="fg-club" data-act="family:' + esc(f.name) + '" aria-pressed="' + (state.family === f.name) + '">' + esc(f.name) + '</button>').join('') + '</div>' +
        (fam && fam.clubs?.length ? '<div class="fg-clubs fg-more" role="group" aria-label="' + esc(fam.name) + ' clubs">' + clubButtons(fam.clubs) + '</div>' : '') +
        '<button type="button" class="link fg-noclub" data-act="noclub" aria-pressed="' + state.noClub + '">No club · add it after the round</button>';
    }
    const shown = quick(), rest = clubs.filter(c => !shown.includes(c));
    return '<p class="fx-q" id="fgClubQ">Which club?</p><div class="fg-clubs" role="group" aria-labelledby="fgClubQ">' + clubButtons(shown) +
      (rest.length ? '<button type="button" class="fg-club" data-act="other" aria-expanded="' + state.other + '">Other</button>' : '') + '</div>' +
      (state.other && rest.length ? '<div class="fg-clubs fg-more" role="group" aria-label="Other clubs">' + clubButtons(rest) + '</div>' : '');
  }
  function html() {
    const where = places[state.gap];
    const placeList = state.places && places.length > 1 ? '<div class="fg-places" role="group" aria-label="Where the shot goes">' + places.map((g, i) =>
      '<button type="button" class="btn btn-line" data-act="gap:' + i + '" aria-pressed="' + (i === state.gap) + '">' + esc(placeText(g)) + '</button>').join('') + '</div>' : '';
    const ready = !!state.club || state.noClub || (!competition && !clubs.length);
    return '<div class="sheet-head"><div><h2 class="sheet-title">Add a shot you forgot</h2></div>' + closeButton + '</div>' +
      '<div class="fg-where"><b>' + esc(placeText(where)) + '</b>' + (places.length > 1 ? '<button type="button" class="btn btn-line" data-act="places" aria-expanded="' + state.places + '">Change</button>' : '') + '</div>' +
      placeList + clubPart() + '<p class="fx-foot">' + esc(note) + '</p>' +
      '<button type="button" class="btn btn-main wide fx-save" data-act="add"' + (ready ? '' : ' disabled') + '>' + icon('plus') + 'Add shot</button>';
  }
  const draw = focusAct => {
    sheet.set(html());
    if (focusAct) sheet.body.querySelector('[data-act="' + focusAct.replace(/"/g, '\\"') + '"]')?.focus({preventScroll:true});
  };
  let added = false;
  const sheet = openSheet({name: 'forgot-shot', label: 'Add a shot you forgot', scrim: true, html: html(),
    onClick(act, _b, me) {
      if (act === 'close') { me.close('dismiss'); return; }
      if (act === 'places') state.places = !state.places;
      else if (act.startsWith('gap:')) { state.gap = Number(act.slice(4)); state.places = false; draw('places'); return; }
      else if (act === 'other') state.other = !state.other;
      else if (act.startsWith('family:')) { const name = act.slice(7); state.family = state.family === name ? null : name; }
      else if (act === 'noclub') { state.noClub = !state.noClub; if (state.noClub) state.club = null; }
      else if (act.startsWith('club:')) { const name = act.slice(5); state.club = state.club === name ? null : name; if (state.club) state.noClub = false; }
      else if (act === 'add') {
        added = true;
        me.close('chosen');
        on?.('add', {gap: places[state.gap], gapIndex: state.gap, club: state.club});
        return;
      }
      draw(act);
    },
    onClose(reason) { if (!added && reason === 'dismiss') on?.('close'); }
  });
  sheet.layer.classList.add('fg-sheet');
  const heading = sheet.body.querySelector('.sheet-title');
  heading?.setAttribute('tabindex', '-1');
  heading?.focus({preventScroll:true});
  return sheet;
}


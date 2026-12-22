// Release 2 item 5 (J8-6, J13-3, J5-1): the View sheet, opened from the rail's View. Six choices at most:
//   Map: Plan | Photo | From the tee · Distance rings · Hazard distances · (with Caddie) Where my shots finish ·
//   Fly over the hole · 3D.
// It only says what the golfer chose; the app does it. ctx (plan 5a):
//   surface      'plan' | 'photo' | 'tee' | '3d'   the map shown now (42.0.1: '3d' while the 3D renderer is on screen; then no
//                                                Map chip is selected and the 3D button is, so the sheet says what is shown)
//   rings        true | false                  distance rings 100, 150 and 200 from the green are drawn
//   hazards      true | false                  distances to bunkers and water are drawn
//   shotsFinish  true | false | null           "Where my shots finish"; null when it cannot be offered
//   can          {tee, threeD, flyover, shotsFinish}: false hides the choice (competition: all false)
//   on(action, value)  'surface' ('plan'|'photo'|'tee'), 'rings' (bool), 'hazards' (bool), 'shotsFinish' (bool),
//                      'flyover', 'threeD', 'close'
// Plan, Photo and the three switches keep the sheet open (no scrim, so the map behind shows the change); From the tee,
// Fly over and 3D close it first, because they take over the screen. Returns the sheet, with update(partialCtx).
import {esc, icon, openSheet} from './ui.js?v=ux-r451260r1';

const SURFACES = [['plan', 'Plan'], ['photo', 'Photo'], ['tee', 'From the tee']];

function switchRow(key, title, detail, on) {
  return '<button type="button" class="vw-switch" role="switch" data-act="' + key + '" aria-checked="' + on + '">' +
    '<span class="vw-switch-words"><b>' + esc(title) + '</b><span>' + esc(detail) + '</span></span><span class="rg-toggle" aria-hidden="true"></span></button>';
}

export function openViewSheet({surface = 'plan', rings = false, hazards = true, shotsFinish = null, can = {}, on} = {}) {
  const state = {surface, rings: !!rings, hazards: hazards !== false, shotsFinish, can: {...can}};
  const offered = () => SURFACES.filter(([id]) => id !== 'tee' || state.can.tee);
  function html() {
    const choices = offered();
    const surfaceNow = choices.some(([id]) => id === state.surface) ? state.surface : state.surface === '3d' ? '' : 'plan';
    const caddie = state.can.shotsFinish && state.shotsFinish !== null && state.shotsFinish !== undefined;
    return '<div class="sheet-head"><div><h2 class="sheet-title">View</h2></div><button type="button" class="btn btn-line sheet-close-words" data-act="close">' + icon('close') + 'Close</button></div>' +
      '<p class="vw-label" id="vwMapLabel">Map</p><div class="seg vw-surface" role="group" aria-labelledby="vwMapLabel">' +
      choices.map(([id, label]) => '<button type="button" data-act="surface:' + id + '" aria-pressed="' + (surfaceNow === id) + '">' + label + '</button>').join('') + '</div>' +
      '<div class="vw-switches">' +
      switchRow('rings', 'Distance rings', '100, 150 and 200 from the green', state.rings) +
      switchRow('hazards', 'Hazard distances', 'To bunkers and water', state.hazards) +
      (caddie ? '<div class="vw-caddie"><p class="vw-caps">With Caddie</p>' +
        switchRow('shotsFinish', 'Where my shots finish', 'The shape your shots usually make, from your own rounds', !!state.shotsFinish) + '</div>' : '') +
      '</div>' +
      ((state.can.flyover || state.can.threeD) ? '<div class="vw-actions">' +
        (state.can.flyover ? '<button type="button" class="btn btn-line" data-act="flyover">' + icon('play') + 'Fly over the hole</button>' : '') +
        (state.can.threeD ? '<button type="button" class="btn btn-line" data-act="threeD" aria-pressed="' + (state.surface === '3d') + '">' + icon('layers') + '3D</button>' : '') + '</div>' : '');
  }
  const draw = focusAct => {
    sheet.set(html());
    if (focusAct) sheet.body.querySelector('[data-act="' + focusAct + '"]')?.focus({preventScroll:true});
  };
  const sheet = openSheet({name: 'view', label: 'View', html: html(),
    onClick(act, _b, me) {
      if (act === 'close') { me.close('dismiss'); return; }
      if (act.startsWith('surface:')) {
        const value = act.slice(8);
        if (value === 'tee') { me.close('chosen'); on?.('surface', 'tee'); return; }
        if (state.surface === value) return;
        state.surface = value;
        draw(act);
        on?.('surface', value);
        return;
      }
      if (act === 'rings' || act === 'hazards' || act === 'shotsFinish') {
        state[act] = !state[act];
        draw(act);
        on?.(act, state[act]);
        return;
      }
      if (act === 'flyover' || act === 'threeD') { me.close('chosen'); on?.(act); }
    },
    onClose(reason) { if (reason === 'dismiss') on?.('close'); }
  });
  sheet.layer.classList.add('vw-sheet');
  sheet.update = next => { Object.assign(state, next || {}); if (next?.can) state.can = {...next.can}; draw(); };
  sheet.body.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  return sheet;
}

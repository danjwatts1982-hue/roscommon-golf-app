// Release 2 "Thumb", package A: the one strip above the dock (plan item 1, 2, 9, 10; REVISION 2 rule 1).
// A tick, what happened, at most one extra action and Undo (or Change) at the far right. Some strips carry a
// second row: "Driver · Change club", the four club families in competition, or a two-way question.
// No timers: a strip stays until the golfer's next action. app.js decides when that is and calls hide().
//
// createStrip(host, hooks)
//   host   the strip element (#undoBar) or a function returning it.
//   hooks  optional: beforeShow(spec), afterShow(spec), afterHide(), leave(): app.js places the element, records
//          what the strip belongs to and hides it. A tapped strip button calls leave() first (unless the button
//          says stay:true), then its own action, the same order as release 1's showBar().
import {esc, icon} from './ui.js?v=ux-r451281r1';

const ordinalOf = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({1: 'st', 2: 'nd', 3: 'rd'})[n % 10] || 'th');
const FAMILY_WORD = {Woods: 'Wood', Hybrids: 'Hybrid', Irons: 'Iron', Wedges: 'Wedge'};
export const familyWord = name => FAMILY_WORD[name] || name;

export function createStrip(host, hooks = {}) {
  const el = () => (typeof host === 'function' ? host() : host);
  let current = null, actions = new Map(), seq = 0;

  const key = fn => { const k = 's' + (++seq); actions.set(k, fn); return k; };
  const btn = (b, cls = 'bar-btn2') => '<button type="button" class="' + cls + (b.cls ? ' ' + b.cls : '') + '" data-bar="' + key(b) + '"' +
    (b.aria ? ' aria-label="' + esc(b.aria) + '"' : '') + (b.pressed != null ? ' aria-pressed="' + !!b.pressed + '"' : '') + '>' +
    (b.html ?? esc(b.label)) + '</button>';
  const words = (title, sub) => '<div class="strip-words"><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>';

  function rowHtml(r) {
    if (r.type === 'wide') return '<div class="strip-row2">' + btn(r, 'strip-wide') + '</div>';
    if (r.type === 'choices') return '<div class="strip-choices' + (r.lead ? ' has-lead' : '') + '" role="group"' + (r.aria ? ' aria-label="' + esc(r.aria) + '"' : '') + '>' +
      (r.lead ? '<span class="strip-lead">' + esc(r.lead) + '</span>' : '') + r.items.map(i => btn(i, 'strip-choice')).join('') + '</div>';
    if (r.type === 'note') return '<p class="strip-note">' + esc(r.text) + '</p>';
    if (r.type === 'line') return '<div class="bar-line">' + words(r.title, r.sub) + (r.label ? btn({label: r.label, fn: r.fn}) : '') + '</div>';
    return '';
  }

  // The general strip. Release 1's showBar() arguments are accepted as they were:
  // {title, sub, buttons:[{label, fn}], link:{label, fn}, second:{title, sub, label, fn}}.
  function show(spec = {}) {
    const bar = el();
    if (!bar) return null;
    hooks.beforeShow?.(spec);
    actions = new Map();
    const {kind = 'note', tick = true, title = '', sub = '', buttons = [], link = null, second = null, rows = []} = spec;
    const linkHtml = link ? '<button type="button" class="bar-link" data-bar="' + key(link) + '">' + esc(link.label) + '</button>' : '';
    // 42.0.7 (item 8): the head's buttons travel together. On a narrow phone (320 px) they move under the words as one group
    // rather than sit over them (glance-round.css).
    const head = '<div class="bar-line strip-head">' + (tick ? '<span class="strip-tick" aria-hidden="true">' + icon('check') + '</span>' : '') +
      '<div class="strip-words"><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + linkHtml + '</div>' +
      (buttons.length ? '<span class="strip-btns">' + buttons.map(b => btn(b)).join('') + '</span>' : '') + '</div>';
    const extra = [...rows, ...(second ? [{type: 'line', ...second}] : [])];
    bar.innerHTML = head + extra.map(rowHtml).join('');
    bar.dataset.strip = kind;
    bar.classList.toggle('has-rows', extra.length > 0);
    bar.onclick = e => {
      const b = e.target.closest('[data-bar]');
      if (!b || !bar.contains(b)) return;
      const action = actions.get(b.dataset.bar);
      if (!action) return;
      if (!action.stay) hooks.leave?.(action);
      action.fn?.();
    };
    current = {...spec, kind};
    hooks.afterShow?.(current);
    return current;
  }

  // Buttons carry their visible words as their names (no aria-label): the strip's title says what they act on.
// Item 1 (J3-2, J5-2): "Shot 1 tracked" with Track another and Undo; row 2 is the club.
  // on(action, value): 'another', 'undo', 'change-club', 'family' (value = bag group name, e.g. 'Irons').
  // 42.0.2 (review 01): the strip comes back after the club is named, so Track another stays in reach. In competition
  // family (the bag group of the club already added) is pressed, in blue (saved), and the note names the club.
  // 42.0.7 (item 1): sub, a second line under the title, e.g. "From shot 2's spot · Rough" for a replay.
  function showTracked({number, club = null, competition = false, families = [], family = null, sub = '', on = () => {}} = {}) {
    const named = competition && !!club && families.includes(family);
    const rows = competition
      ? [{type: 'choices', lead: 'Club:', aria: (named ? 'Change the club for shot ' : 'Add the club for shot ') + number,
          items: families.map(f => ({label: familyWord(f), pressed: named ? f === family : null, fn: () => on('family', f)}))},
         {type: 'note', text: named ? club + ' recorded. Change it here or after the round.' : 'Or add it after the round.'}]
      : [{type: 'wide', html: club ? '<span><b>' + esc(club) + '</b> · Change club</span>' : '<span>Add the club</span>', fn: () => on('change-club')}];
    return show({kind: 'tracked', title: 'Shot ' + number + ' tracked', sub, number,
      buttons: [{label: 'Track another', fn: () => on('another')}, {label: 'Undo', fn: () => on('undo')}], rows});
  }

  // Item 2 (J3-5): "The 1st saved · 4, par" with Change. second: the turn's front-nine line on the 10th tee.
  function showSaved({hole, text, sub = '', second = null, on = () => {}} = {}) {
    return show({kind: 'saved', hole, title: text, sub, second, buttons: [{label: 'Change', fn: () => on('change')}]});
  }

  // Item 9 (J12-2): "The 2nd changed · 5, bogey" with Undo.
  function showChanged({hole, text, sub = '', on = () => {}, undo = null} = {}) {
    return show({kind: 'changed', hole, title: text, sub, buttons: [{label: 'Undo', fn: () => (undo ? undo() : on('undo'))}]});
  }

  // Item 10. stage 'another' (J12-4): "Another ball from the tee", Provisional | Replaying, Undo.
  // 42.0.1 (review 01): a third choice, "Play my ball from here", for a ball that went only a short way (a topped shot):
  // an ordinary next shot from where the golfer stands, no penalty. Four controls in all (Undo and three choices).
  // stage 'found' (D4): "Found your first ball?", First ball | It's lost. on(action): 'provisional', 'replaying',
  // 'play-here', 'undo', 'found', 'lost'. 42.0.5 (Rule 18.3c), canContinue: Keep playing provisional ('continue').
  // stage 'which' (42.0.6 fix 2): Track tapped while a provisional is pending. "Which ball is this?" First ball | It's lost,
  // Keep playing provisional, and Cancel ('cancel'); the note says the stroke each answer gives (strokes: {found, lost, provisional}).
  // Four controls in all. The app records the shot from where Track was tapped once he answers.
  // 42.0.7 (item 5): each choice carries the stroke it records under its name ("First ball" over "Shot 2"); the name is read
  // first ("First ball · Shot 2"). strokes: {found, lost, provisional, provStrokes}.
  function withStroke(label, line) {
    return {label, cls: 'has-sub', html: '<span>' + esc(label) + '</span><span class="sr-only"> · </span><small>' + esc(line) + '</small>'};
  }
  function showProvisionalQuestion({stage = 'another', playHere = true, canContinue = false, strokes = null, on = () => {}} = {}) {
    if (stage === 'which') {
      const made = strokes?.provStrokes || 1;
      return show({kind: 'question-which', tick: false, title: 'Which ball is this?',
        buttons: [{label: 'Cancel', fn: () => on('cancel')}],
        rows: [
          {type: 'choices', aria: 'Which ball is this?', items: [
            {...withStroke('First ball', 'Shot ' + strokes?.found), fn: () => on('found')},
            {...withStroke("It's lost", 'Shot ' + strokes?.lost + ', with the +1'), fn: () => on('lost')}]},
          {type: 'wide', ...withStroke('Keep playing provisional', 'Provisional stroke ' + strokes?.provisional + ' · shot ' + strokes?.lost + ' if lost'),
            cls: 'strip-choice has-sub', fn: () => on('continue')},
          {type: 'note', text: 'First ball: the provisional is not counted. It\'s lost: the provisional\'s ' + (made === 1 ? 'stroke counts.' : made + ' strokes count.')}
        ]});
    }
    if (stage === 'found') return show({kind: 'question-found', tick: false, title: 'Found your first ball?',
      rows: [
        {type: 'choices', aria: 'Found your first ball?', items: [{label: 'First ball', fn: () => on('found')}, {label: "It's lost", fn: () => on('lost')}]},
        ...(canContinue ? [
          {type: 'wide', cls: 'strip-choice', label: 'Keep playing provisional', fn: () => on('continue')},
          {type: 'note', text: 'Still looking? Keep playing the provisional until you reach where your first ball might be.'}
        ] : [])
      ]});
    const title = playHere ? 'Another ball, or play this one?' : 'Another ball from the tee';
    return show({kind: 'question-another', tick: false, title,
      buttons: [{label: 'Undo', fn: () => on('undo')}],
      rows: [{type: 'choices', aria: title, items: [{label: 'Provisional', fn: () => on('provisional')}, {label: 'Replaying', fn: () => on('replaying')}]},
        ...(playHere ? [{type: 'wide', cls: 'strip-choice', label: 'Play my ball from here', fn: () => on('play-here')}] : []),
        {type: 'note', text: 'Provisional: your first may be found. Replaying: it is lost or out.' +
          (playHere ? ' Play my ball: it went only a short way, no penalty.' : '')}]});
  }

  // Item 10 outcomes. kind 'found' (J12-5), 'lost' (J12-6, the first ball), 'lost-shot' (J4-3), 'retee'.
  // text and sub come from app.js, which knows the stroke numbers. action: 'change' (default) or 'undo'.
  function showOutcome({kind, text, sub = '', action = 'change', on = () => {}} = {}) {
    const label = action === 'undo' ? 'Undo' : 'Change';
    return show({kind: 'outcome-' + kind, title: text, sub, buttons: [{label, fn: () => on(action)}]});
  }

  // Item 10 (J12-8, D17): after the phone closed. "Restored from this phone · Nothing lost" with Card.
  // 42.0.2 (review 01): another:true adds Track another on a full-width second row (the last shot is still inside its hold).
  // on(action): 'card', 'another'.
  function showRestored({another = false, on = () => {}} = {}) {
    return show({kind: 'restored', another: !!another, title: 'Restored from this phone', sub: 'Nothing lost',
      buttons: [{label: 'Card', fn: () => on('card')}],
      rows: another ? [{type: 'wide', label: 'Track another', fn: () => on('another')}] : []});
  }

  function hide() {
    const bar = el();
    current = null; actions = new Map();
    if (bar) { bar.hidden = true; delete bar.dataset.strip; bar.classList.remove('has-rows'); }
    hooks.afterHide?.();
  }

  return {
    show, showTracked, showSaved, showChanged, showProvisionalQuestion, showOutcome, showRestored, hide,
    get kind() { return current?.kind || null; },
    get current() { return current; }
  };
}

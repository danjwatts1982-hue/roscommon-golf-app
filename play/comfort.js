// Release 2 (package D): "What the app does", the three comfort levels (item 4; first run J1-3, settings J8-1 / J11-6).
// Pure. No new stored key: the level is read from, and written to, the prefs the app already keeps
// (simpleView, caddie, start.tracking), so a golfer with old data keeps the level their settings imply (D8).

export const COMFORT_LEVELS = ['score', 'shots', 'caddie'];

const LEVELS = {
  score: {name:'Distances and score', line:'Big numbers to the green and a simple scorecard.'},
  shots: {name:'Track my shots too', line:'One tap per shot. See how far you really hit each club.'},
  caddie: {name:'Caddie as well', line:'Club and aim suggestions in casual rounds. Always off in competitions.'}
};

export const comfortName = level => (LEVELS[level] || LEVELS.caddie).name;
export const comfortLine = level => (LEVELS[level] || LEVELS.caddie).line;

// Old data: no key is needed. Simple view means "Distances and score"; the caddie switched off means
// "Track my shots too"; anything else is today's full casual, "Caddie as well".
export function comfortLevel(prefs) {
  const p = prefs || {};
  if (p.simpleView === true) return 'score';
  if (p.caddie === false) return 'shots';
  return 'caddie';
}

// The existing keys to write with savePrefs(). Other keys in prefs.start (counts, ...) are kept.
// start.tracking is the default for the NEXT round; a round in play keeps its own tracking.
export function comfortPrefs(level, prefs) {
  const start = {...(prefs && typeof prefs.start === 'object' && prefs.start ? prefs.start : {})};
  if (level === 'score') return {simpleView:true, caddie:false, start:{...start, tracking:false}};
  if (level === 'shots') return {simpleView:false, caddie:false, start:{...start, tracking:true}};
  return {simpleView:false, caddie:true, start:{...start, tracking:true}};
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const tick = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';

// The three choices as radio cards. Each button carries data-act="comfort:<level>" (for openSheet's onClick)
// and data-comfort="<level>" (for pages that listen themselves).
export function comfortChoicesHtml(level, label = 'What the app does') {
  const on = COMFORT_LEVELS.includes(level) ? level : null;
  return '<div class="cf-choices" role="radiogroup" aria-label="' + esc(label) + '">' + COMFORT_LEVELS.map(k =>
    '<button type="button" class="cf-choice" role="radio" data-act="comfort:' + k + '" data-comfort="' + k + '" aria-checked="' + (k === on) + '">' +
      '<b class="cf-name">' + esc(LEVELS[k].name) + '</b><span class="cf-line">' + esc(LEVELS[k].line) + '</span>' +
      '<span class="cf-mark" aria-hidden="true">' + (k === on ? tick : '') + '</span>' +
    '</button>').join('') + '</div>';
}

// The settings sheet body, opened from "What the app does · <level> · Change".
// A tap on a level is the choice (data-act="comfort:<level>"): the caller saves comfortPrefs(level, prefs) and
// redraws with comfortSheetHtml(level). data-act="close" leaves. No gold button: nothing waits to be confirmed.
export function comfortSheetHtml(level) {
  return '<div class="sheet-head"><h2 class="sheet-title">What the app does</h2>' +
      '<button type="button" class="btn btn-quiet btn-sm cf-close" data-act="close">Close</button></div>' +
    '<div class="cf-sheet">' + comfortChoicesHtml(level) +
    '<p class="cf-note">Saved as you tap. Competitions never show the caddie.</p></div>';
}

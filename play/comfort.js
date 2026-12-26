// 45.13.04 (Daniel): every round tracks every shot; "Just the score" is no longer offered. One line to bring the choice back: true here.
// Rounds already started or saved with just the score stay as they are.
export const OFFER_SCORE_ONLY = false;
// A live Casual round has its own advice choice. Existing quiet-mode rounds
// stay quiet until completed. Choosing next round's settings never modifies play.
export function liveAdvice(prefs) {
  return prefs?.simpleView !== true && prefs?.caddie !== false;
}
export function nextAdvice(prefs) {
  return typeof prefs?.start?.caddie === 'boolean' ? prefs.start.caddie : liveAdvice(prefs);
}
export function scoringControls(tracking, advice) {
  return (OFFER_SCORE_ONLY ? '<p class="field">Scoring</p><div class="seg" role="group" aria-label="Scoring">' +
    '<button data-act="score:only" aria-pressed="' + !tracking + '">Just the score</button>' +
    '<button data-act="score:shots" aria-pressed="' + tracking + '">Every shot</button></div>' : '') +
    '<button class="set-switch-row" role="switch" aria-checked="' + advice + '" data-act="advice">' +
    '<span><b>Caddie</b><small>Club advice and plays-like in Casual</small></span>' +
    '<i class="rg-toggle" aria-hidden="true"></i></button>' +
    '<p class="muted small">Competition always uses flat distances with advice off.</p>' +
    '<button type="button" class="btn btn-gold" data-act="save-style">Save preferences</button>';
}

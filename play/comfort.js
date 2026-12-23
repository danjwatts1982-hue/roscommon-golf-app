// A live Casual round has its own advice choice. Existing quiet-mode rounds
// stay quiet until completed. Choosing next round's settings never modifies play.
export function liveAdvice(prefs) {
  return prefs?.simpleView !== true && prefs?.caddie !== false;
}
export function nextAdvice(prefs) {
  return typeof prefs?.start?.caddie === 'boolean' ? prefs.start.caddie : liveAdvice(prefs);
}
export function scoringControls(tracking, advice) {
  return '<p class="field">Scoring</p><div class="seg" role="group" aria-label="Scoring">' +
    '<button data-act="score:only" aria-pressed="' + !tracking + '">Score only</button>' +
    '<button data-act="score:shots" aria-pressed="' + tracking + '">Track shots</button></div>' +
    '<button class="set-switch-row" role="switch" aria-checked="' + advice + '" data-act="advice">' +
    '<span><b>Caddie</b><small>Club advice and plays-like in Casual</small></span>' +
    '<i class="rg-toggle" aria-hidden="true"></i></button>' +
    '<p class="muted small">Competition always uses flat distances with advice off.</p>' +
    '<button type="button" class="btn btn-gold" data-act="save-style">Save preferences</button>';
}

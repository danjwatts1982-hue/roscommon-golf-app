export function groundLegAction({id, usesAim, greenAim, greenAvailable, canMove, hasDetails, preview}) {
  if (preview) return null;
  if (id === 'out' && greenAvailable && (!usesAim || greenAim)) return 'green';
  if (id === 'in') return canMove ? 'viewpoint' : null;
  return hasDetails ? 'details' : null;
}

// Pick a destination before measuring or choosing a club. The landing target,
// green centre (or today's pin) and Caddie's suggested finish can all differ.
// stop: where the shot to the target really finishes when no stock club reaches it.
// The next shot is then measured from there, not from a spot the ball will not reach.
export function groundPlanRows({
  originLabel, origin, via = null, viaLabel = 'Target', goal, goalLabel = 'Green centre',
  aim = null, aimLabel = 'Caddie aim', useAim = false, stop = null, stopLabel = 'Shot finish', measure
}) {
  const rows = [];
  function add(id, from, to, start, end, usesAim) {
    rows.push({id, from, to, label:start + ' to ' + end.toLowerCase(), usesAim,
      ...measure(from, to, {id, usesAim})});
  }
  if (via) add('in', origin, via, originLabel, viaLabel, false);
  const usesAim = Boolean(useAim && aim);
  const short = via && stop ? stop : null;
  add('out', short || via || origin, usesAim ? aim : goal, short ? stopLabel : via ? viaLabel : originLabel,
    usesAim ? aimLabel : goalLabel, usesAim);
  return rows;
}

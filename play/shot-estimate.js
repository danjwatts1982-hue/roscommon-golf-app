// Release 2, package B: where a forgotten shot is placed (item 10, D21). Pure; uses distanceYards only.
// The golfer says he forgot a shot between two he tracked. We do not know where it started, so we
// estimate: on the straight line from the shot before to the next start (or the first putt), as far
// along as the earlier club usually goes, but never closer than 30 % or further than 85 % of the gap.
// The shot is stored as estimated (approx) and the one before it is kept out of club distances.
import {distanceYards} from './map.js?v=ux-r451260r1';

const NEAREST = .3, FURTHEST = .85;
const valid = p => !!p && Number.isFinite(p.x) && Number.isFinite(p.y);

// hole: hole number. before: the shot before the gap ({pos}). after: the next shot ({pos}) or the first putt ({x, y}).
// totalYd: the earlier club's usual total distance in yards (null when unknown: the middle of the gap is used).
// Returns {x, y} in the hole's map coordinates, or null when the gap cannot be measured.
export function estimateForgottenStart({ hole, before, after, totalYd } = {}) {
  const from = before?.pos ?? before, to = after?.pos ?? after;
  if (!valid(from) || !valid(to)) return null;
  const gap = distanceYards(Number(hole), from, to);
  if (!(gap > 0)) return null;
  const share = Number.isFinite(totalYd) && totalYd > 0 ? totalYd / gap : .5;
  const t = Math.min(FURTHEST, Math.max(NEAREST, share));
  // The map's x and y have different scales, but a straight line keeps its proportions, so t of the way is t of the yards.
  return {x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t};
}

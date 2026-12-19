import {elevation} from './map.js?v=ux-r451241r3';
import {surveyGroundHeight, surveyGroundState} from './survey-ground.js?v=ux-r451241r3';

const groundAt = (hole, point) => {
  const height = hole?.elevation ? elevation(hole, point) : surveyGroundHeight(hole, point);
  return Number.isFinite(height) ? height : 0;
};

// Only individually reviewed crowns have two radii. Colour and cast shadows
// on the map do not describe an obstacle or change the ground lie.
// 42.0.9 (item 1): a crown's ground height is read from the same ground as the ball's. Crowns first worked out before the
// hole's survey arrived stood on flat ground (0 m) while the ball then flew from the real ground (45 m on the 18th), so
// no drive could touch a tree: the plan then depended on which loaded first. They are worked out again when the ground does.
const courseCrowns = new WeakMap();

export function reviewedCrowns(hole) {
  const ground = hole?.elevation ? 'grid' : surveyGroundState(hole?.number);
  if (courseCrowns.get(hole)?.ground !== ground) {
    const crowns = (hole.trees || []).filter(tree => tree.radiusAlong > 0 && tree.radiusRight > 0).map(tree => ({
      tree, ground: groundAt(hole, tree), rx: tree.radiusRight / hole.widthM, ry: tree.radiusAlong / hole.heightM
    }));
    courseCrowns.set(hole, {ground, crowns});
  }
  return courseCrowns.get(hole).crowns;
}

export function beneathCrown(crowns, point) {
  return crowns.some(({tree, rx, ry}) => ((point.x-tree.x)/rx)**2 + ((point.y-tree.y)/ry)**2 <= 1);
}

// Estimated peak height as a fraction of carry. The Bag supplies carry and
// dispersion, but does not measure a golfer's launch angle or shot shape.
export function flightRise(club) {
  const name = String(club.name);
  if (/driver/i.test(name)) return .12;
  if (club.group === 'Woods' || /wood|hybrid|^[2-5]\s*(?:w|h|i)|^[2-5]-iron/i.test(name)) return .16;
  if (club.group === 'Wedges' || /wedge|°|^[pglsa]w$/i.test(name)) return .25;
  return .20;
}

// Intersect the airborne path with the ellipsoidal crown above local terrain.
// Horizontal clipping first keeps expensive height checks off clear lines.
export function firstCanopyContact(hole, crowns, from, land, rise) {
  if (!crowns.length) return null;
  const dx = land.x-from.x, dy = land.y-from.y;
  let first = Infinity, zFrom, zLand, peak;
  for (const {tree, rx, ry, ground} of crowns) {
    if (tree.x+rx < Math.min(from.x, land.x) || tree.x-rx > Math.max(from.x, land.x) ||
        tree.y+ry < Math.min(from.y, land.y) || tree.y-ry > Math.max(from.y, land.y)) continue;
    const x = (from.x-tree.x)/rx, y = (from.y-tree.y)/ry;
    const vx = dx/rx, vy = dy/ry, length2 = vx*vx+vy*vy;
    if (length2 < 1e-12) continue;
    const closest = -(x*vx+y*vy)/length2;
    const radial2 = (x+closest*vx)**2 + (y+closest*vy)**2;
    if (radial2 > 1) continue;
    const half = Math.sqrt((1-radial2)/length2);
    const enter = Math.max(0,closest-half), exit = Math.min(1,closest+half,first);
    if (exit <= enter) continue;
    if (zFrom === undefined) {
      zFrom = groundAt(hole,from);
      zLand = groundAt(hole,land);
      peak = Math.min(35, Math.hypot(dx*hole.widthM,dy*hole.heightM)*rise);
    }
    const crownBase = tree.crownBase ?? tree.h*.32;
    const rz = (tree.h-crownBase)/2, centreZ = ground+crownBase+rz;
    const zAt = t => (zFrom+(zLand-zFrom)*t+4*peak*t*(1-t)*(.65+.7*t)-centreZ)/rz;
    // Two short chords follow the ball through the crown; solve each chord
    // against the unit sphere to retain even a grazing branch encounter.
    let a = enter, az = zAt(a);
    for (const b of [(enter+exit)/2, exit]) {
      const px = x+a*vx, py = y+a*vy, wx = (b-a)*vx, wy = (b-a)*vy;
      const bz = zAt(b), wz = bz-az;
      const A = wx*wx+wy*wy+wz*wz, B = px*wx+py*wy+az*wz;
      const C = px*px+py*py+az*az-1, disc = B*B-A*C;
      const t = C <= 0 ? 0 : disc >= 0 && A > 0 ? (-B-Math.sqrt(disc))/A : -1;
      if (t >= 0 && t <= 1) { first = a+(b-a)*t; break; }
      a = b; az = bz;
    }
  }
  return Number.isFinite(first) ? {kind:'trees', point:{x:from.x+first*dx, y:from.y+first*dy}} : null;
}

// Score obstructed approach lines as recovery shots, keeping the lie of the
// preceding shot (including fairway) visible in the landing distribution.
export function approachBlocked(hole, crowns, from, goal, lie) {
  return (lie === 'rough' || lie === 'fairway') && !!firstCanopyContact(hole, crowns, from, goal, .20);
}

// The course guide's GSI/OPW bare-earth surveys, CC BY 4.0. Tracker positions
// are normalized map coordinates; the source grids use metres along/right of
// the guide's reference tee line. The selected playing tee is a point in it.
import course from './maps/hole-2-shared-course.js?v=ux-r451241r3';

const surveys = new Map();
const loading = new Set();
const unavailable = new Set();
globalThis.addEventListener?.('online', () => unavailable.clear());

// Only the first caller starts a load. An unsuccessful read leaves distances
// and other available adjustments usable; don't loop requests on every render.
export function ensureSurveyGround(number) {
  const hole = course[number];
  if (!hole || hole.elevation || surveys.has(number) || loading.has(number) || unavailable.has(number)) return null;
  loading.add(number);
  return import(`../survey/hole-${number}.js?v=ux-r451241r3`).then(({default:g}) => {
    const latScale = 111195;
    const lonScale = latScale * Math.cos(g.tee[0] * Math.PI / 180);
    const east = (g.centreLL[1] - g.tee[1]) * lonScale;
    const north = (g.centreLL[0] - g.tee[0]) * latScale;
    const length = Math.hypot(east, north);
    if (g.n !== number || !length || !g.rows?.length) throw new Error('Invalid hole survey');
    const source = hole.source;
    surveys.set(number, {
      forwardEast:east / length, forwardNorth:north / length,
      deltaEast:(source.lon - g.tee[1]) * lonScale, deltaNorth:(source.lat - g.tee[0]) * latScale,
      datum:g.heightOrigin ?? 39, detail:g.terrainDetail,
      coarse:{rows:g.rows, step:g.gridStep ?? 4, s0:g.gridStartAlong ?? -20, t0:g.gridStartRight ?? -40, unit:0.1}
    });
    return true;
  }).catch(() => {
    unavailable.add(number);
    return false;
  }).finally(() => loading.delete(number));
}

// 42.0.9 (item 1): where a hole's ground heights stand, so a plan is never worked out from half-loaded ground.
// 'ready' (loaded, or the hole carries its own grid), 'loading', 'unavailable' (the read failed: flat ground until online),
// 'none' (not asked for yet). Read-only: it starts nothing.
export function surveyGroundState(number) {
  const hole = course[number];
  if (!hole) return 'unavailable';
  if (hole.elevation || surveys.has(number)) return 'ready';
  return loading.has(number) ? 'loading' : unavailable.has(number) ? 'unavailable' : 'none';
}

// Use the same triangle diagonal as the guide's terrain mesh. The 2 m detail
// grids and the wider 4 m grids have different integer height units.
function sample(grid, along, right) {
  if (!grid) return null;
  const row = (along - grid.s0) / grid.step, col = (right - grid.t0) / grid.step;
  const lastRow = grid.rows.length - 1, lastCol = grid.rows[0].length - 1;
  if (row < 0 || col < 0 || row > lastRow || col > lastCol) return null;
  const i = Math.min(Math.floor(row), lastRow - 1), j = Math.min(Math.floor(col), lastCol - 1);
  const u = row - i, v = col - j, lo = grid.rows[i], hi = grid.rows[i + 1];
  const z = u + v <= 1 ? lo[j] * (1-u-v) + hi[j] * u + lo[j+1] * v
    : hi[j+1] * (u+v-1) + lo[j+1] * (1-u) + hi[j] * (1-v);
  return Number.isFinite(z) ? z * grid.unit : null;
}

export function surveyGroundHeight(hole, point) {
  const g = surveys.get(hole.number);
  if (!g || !Number.isFinite(point?.x) || !Number.isFinite(point?.y)) return null;
  const h = hole.source;
  const along = h.top - point.y * hole.heightM, right = (point.x - 0.5) * hole.widthM + h.mid;
  const east = g.deltaEast + along * h.east + right * h.north;
  const north = g.deltaNorth + along * h.north - right * h.east;
  const s = east * g.forwardEast + north * g.forwardNorth;
  const t = east * g.forwardNorth - north * g.forwardEast;
  const z = sample(g.detail, s, t) ?? sample(g.coarse, s, t);
  return z === null ? null : g.datum + z;
}

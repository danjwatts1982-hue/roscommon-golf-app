// LOADED BY: the welcome page's hole previews (guest-terrain.js; read by survey/geometry.js, guest-plan.js).
// NOT the Shot Tracker: that uses play/guide/terrain/hole-ranges.js, which differs
// (sets window.CourseRanges here, window.RoscommonSurvey.CourseRanges there). See ops/reports/W0-04-duplicates.md.
// Fixed horizontal distances to the green centre on mapped fairways. Coordinates use the
// hole survey's local frame [metres along the hole, metres right, height].
(() => {
  'use strict';
  const cache = new WeakMap();
  const colors = {100: '#fff4d0', 150: '#f2bb58', 200: '#55c8ff'};

  // Each fairway boundary can cross the same approach arc more than twice.
  function edgeAngles(ring, [greenS, greenT], radius) {
    const angles = [];
    for (let index = 0; index < ring.length; index++) {
      const [s, t] = ring[index];
      const [nextS, nextT] = ring[(index + 1) % ring.length];
      const ds = nextS - s, dt = nextT - t;
      const a = ds * ds + dt * dt;
      const b = (s - greenS) * ds + (t - greenT) * dt;
      const c = (s - greenS) ** 2 + (t - greenT) ** 2 - radius ** 2;
      const det = b * b - a * c;
      if (a === 0 || det < 0) continue;
      for (const u of [(-b - Math.sqrt(det)) / a, (-b + Math.sqrt(det)) / a]) {
        if (u >= 0 && u < 1 && s + u * ds < greenS) {
          angles.push(Math.atan2(t + u * dt - greenT, greenS - s - u * ds));
        }
      }
    }
    return angles;
  }

  function contains(ring, s, t) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[i], [c, d] = ring[j];
      if ((b > t) !== (d > t) && s < a + (c - a) * (t - b) / (d - b)) inside = !inside;
    }
    return inside;
  }

  function fairwaySpans(hole, metres) {
    const [s, t] = hole.centre;
    const cuts = [-Math.PI / 2, Math.PI / 2, ...hole.fairways.flatMap(
      ring => edgeAngles(ring, hole.centre, metres)
    )].sort((a, b) => a - b);
    const spans = [];
    for (let i = 1; i < cuts.length; i++) {
      const left = cuts[i - 1], right = cuts[i];
      if (right - left < 1e-10) continue;
      const mid = (left + right) / 2;
      const along = s - metres * Math.cos(mid), across = t + metres * Math.sin(mid);
      if (!hole.fairways.some(ring => contains(ring, along, across))) continue;
      const last = spans.at(-1);
      if (last && Math.abs(left - last[1]) < 1e-10) last[1] = right;
      else spans.push([left, right]);
    }
    return spans;
  }

  function turfHeight(hole, s, t) {
    // Sample the same survey as the hole model, then lift the guide above the turf.
    // The legacy terrain stores decimetres; the detailed strip specifies its unit.
    const detail = [2, 3, 4, 5, 7, 10, 13, 14, 15, 17].includes(hole.n) ? hole.terrainDetail : null;
    const rows = detail?.rows ?? hole.rows;
    const step = detail?.step ?? hole.gridStep ?? 4;
    const row = Math.max(0, Math.min(rows.length - 1, (s - (detail?.s0 ?? hole.gridStartAlong ?? -20)) / step));
    const column = Math.max(0, Math.min(rows[0].length - 1, (t - (detail?.t0 ?? hole.gridStartRight ?? -40)) / step));
    const i = Math.min(rows.length - 2, Math.floor(row));
    const j = Math.min(rows[0].length - 2, Math.floor(column));
    const y = row - i, x = column - j;
    const a = rows[i], b = rows[i + 1];
    const sample = (1 - y) * (a[j] * (1 - x) + a[j + 1] * x)
      + y * (b[j] * (1 - x) + b[j + 1] * x);
    return (detail ? sample * detail.unit : sample / 10) + .19;
  }

  function range(hole, metres, [left, right]) {
    const [greenS, greenT] = hole.centre;
    const color = colors[metres];
    const spans = Math.max(2, 2 * Math.ceil((right - left) * metres / 3));
    const points = Array.from({length: spans + 1}, (_, i) => {
      const angle = left + (right - left) * i / spans;
      const s = greenS - metres * Math.cos(angle);
      const t = greenT + metres * Math.sin(angle);
      return [s, t, turfHeight(hole, s, t)];
    });
    const yards = 5 * Math.round(metres / .9144 / 5);
    const arc = {metres, yards, color, label: metres + ' m / ' + yards + ' yd', points, anchor: points[spans / 2]};
    if (hole.n === 1) arc.labelOnFairway = true;
    return arc;
  }

  window.CourseRanges = {
    compactLabel(range, unit) {
      return unit === 'm' ? range.metres + 'm' : range.yards + 'y';
    },
    describe(ranges, unit) {
      const distances = [...new Map(ranges.map(range => [range.metres, range])).values()];
      if (!distances.length) return '';
      const prefix = distances.length === 1 ? 'Fairway line marks ' : 'Fairway lines mark ';
      if (unit === 'm' || unit === 'yd') {
        const metric = unit === 'm';
        const values = distances.map(r => String(metric ? r.metres : r.yards));
        return prefix + (metric ? '' : 'about ') + new Intl.ListFormat('en-GB').format(values)
          + (metric ? ' metres' : ' yards') + ' to green centre.';
      }
      const items = distances.map(r => r.metres + ' metres (about ' + r.yards + ' yards)');
      const final = items.pop();
      const list = items.length ? items.join(', ') + (items.length > 1 ? ', and ' : ' and ') + final : final;
      return prefix + list + ' to green centre.';
    },
    forHole(hole) {
      if (!hole?.fairways?.length || hole.par === 3) return [];
      if (!cache.has(hole)) {
        const distances = [100, 150];
        if (hole.par === 5) distances.push(200);
        const ranges = distances.flatMap(m => fairwaySpans(hole, m).map(span => range(hole, m, span)));
        cache.set(hole, ranges);
      }
      return cache.get(hole);
    }
  };
})();

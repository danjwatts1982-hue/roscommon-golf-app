import course from './maps/hole-2-shared-course.js?v=ux-r451241r3';

const METRES_PER_DEGREE = 111195;
export const MAX_AGE_MS = 15000;
export const MAX_ACCURACY_M = 25;

// A confirmed tee supplies the starting position until the drive is logged.
// In score-only play, walking away is the handoff. A GPS outage later in the
// hole must not silently put the golfer back at the tee.
export function createTeeLocationHandoff() {
  const initialFixes = new Map(), departed = new Set();
  function confirm(key, fix) {
    departed.delete(key);
    if (fix) initialFixes.set(key, {...fix});
    else initialFixes.delete(key);
  }
  function signalFor({key, round, tee, fix, within}) {
    if (!tee || !round.canSetTeeStart()) return null;
    if (!round.state.tracking) {
      if (departed.has(key)) return null;
      const initial = initialFixes.get(key);
      if (initial && fix && !within(fix, initial, 5)) initialFixes.delete(key);
      if (fix && !initialFixes.has(key) && !within(fix, tee, 15)) {
        departed.add(key);
        return null;
      }
    }
    return {kind:'placed', point:tee, roundTee:true};
  }
  return {confirm, signalFor};
}

// A fresh fix that puts the phone far from this hole: home, the car park, another hole.
// A fix too rough to plot (indoors) still counts when even its error circle is nowhere near.
// Today's tee never stands in for the ball then (39.8.1, carried into 39.8.2).
export function fixAwayFromHole(number, s, yardsToGreen, limitYards) {
  if (s?.status === 'outside' && s.point) return yardsToGreen(s.point) > limitYards;
  if (s?.status !== 'inaccurate' || !Number.isFinite(s.lat) || !Number.isFinite(s.lon)) return false;
  const p = positionOnHole(number, s.lat, s.lon);
  return !!p && yardsToGreen(p) > limitYards + (Number.isFinite(s.accuracy) ? s.accuracy * 1.0936 : 0);
}

export function positionOnHole(number, latitude, longitude) {
  const hole = course[number];
  if (!hole || !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  const {lat, lon, east, north, top, mid} = hole.source;
  // Inverse of the local east/north frame used to place the satellite tiles.
  const dEast = (longitude - lon) * METRES_PER_DEGREE * Math.cos(lat * Math.PI / 180);
  const dNorth = (latitude - lat) * METRES_PER_DEGREE;
  const along = dEast * east + dNorth * north;
  const across = dEast * north - dNorth * east;
  return {x: .5 + (across - mid) / hole.widthM, y: (top - along) / hole.heightM};
}

// The line of play: tee, the mapped fairway points, then the green.
export function playLine(hole) {
  const mids = (hole.steps || []).slice(1, -1).filter(s => Number.isFinite(s.x) && Number.isFinite(s.y));
  return [hole.tee, ...mids, hole.green];
}
export function metresFromLine(hole, p) {
  const line = playLine(hole);
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const ax = line[i].x * hole.widthM, ay = line[i].y * hole.heightM, bx = line[i + 1].x * hole.widthM, by = line[i + 1].y * hole.heightM;
    const px = p.x * hole.widthM, py = p.y * hole.heightM, dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(px - ax - t * dx, py - ay - t * dy));
  }
  return best;
}
export function withinHole(hole, p) {
  if (!p || p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) return false;
  // Include the mapped tee approach (including the near side of the first-tee car park).
  if (Math.hypot((p.x - hole.tee.x) * hole.widthM, (p.y - hole.tee.y) * hole.heightM) <= 65) return true;
  // A buffer either side of the line of play permits the rough. The line bends where the hole bends.
  return metresFromLine(hole, p) <= 65;
}

const labels = {
  off: 'GPS off',
  waiting: 'Finding your position…',
  ready: 'Live GPS',
  inaccurate: 'Weak GPS signal',
  outside: 'Outside this hole',
  stale: 'Waiting for a fresh fix',
  denied: 'Location permission is off',
  unavailable: 'Location unavailable'
};

// Watches and raw GPS fixes stay in memory. Only a player-initiated shot is stored by the round book.
export function createGolfLocation({onUpdate = () => {}, geolocation, now = Date.now,
  setTimer = setTimeout, clearTimer = clearTimeout} = {}) {
  let hole = 1, generation = 0, watchId = null, geo = null;
  let watching = false, timer = null, fix = null, lastSeen = 0;
  let current = {status:'off', point:null, accuracy:null, timestamp:null, watching:false, label:labels.off};

  function publish(status, point = null, sample = null) {
    const next = {
      status, point, accuracy: Number.isFinite(sample?.accuracy) ? sample.accuracy : null,
      timestamp: sample?.time ?? null, watching, label: labels[status],
      lat: Number.isFinite(sample?.lat) ? sample.lat : null, lon: Number.isFinite(sample?.lon) ? sample.lon : null
    };
    if (status === 'ready') next.label += ' · ±' + Math.ceil(next.accuracy) + ' m';
    if (status === 'inaccurate' && next.accuracy > 0) next.label += ' · ±' + Math.ceil(next.accuracy) + ' m';
    const changed = current.status !== status || current.timestamp !== next.timestamp ||
      current.accuracy !== next.accuracy || current.watching !== watching ||
      current.point?.x !== point?.x || current.point?.y !== point?.y;
    current = next;
    if (changed) onUpdate(next);
    return next;
  }
  function cancelTimer() {
    if (timer !== null) clearTimer(timer);
    timer = null;
  }
  function refresh() {
    if (!watching || !fix) return current;
    const age = now() - fix.time;
    if (age >= MAX_AGE_MS) return publish('stale', null, fix);
    if (!(fix.accuracy > 0 && fix.accuracy <= MAX_ACCURACY_M)) return publish('inaccurate', null, fix);
    const p = positionOnHole(hole, fix.lat, fix.lon);
    if (!p) return publish('unavailable');
    // Off the line of the hole the distance to this green is still true, so the point is kept.
    if (!withinHole(course[hole], p)) return publish('outside', p, fix);
    return publish('ready', p, fix);
  }
  function release() {
    generation++;
    watching = false;
    cancelTimer();
    if (watchId !== null) geo?.clearWatch?.(watchId);
    watchId = null;
    fix = null;
    lastSeen = 0;
  }
  function stop() {
    release();
    return publish('off');
  }
  function setHole(value) {
    if (!course[value]) return stop();
    hole = Number(value);
    return refresh();
  }
  function start(value = hole) {
    if (!course[value]) return stop();
    if (watching) return setHole(value);
    hole = Number(value);
    release();
    const attempt = generation;
    try { geo = geolocation === undefined ? globalThis.navigator?.geolocation : geolocation; }
    catch { return publish('unavailable'); }
    if (!geo?.watchPosition) return publish('unavailable');
    watching = true;
    publish('waiting');
    timer = setTimer(() => { if (attempt === generation && !fix) publish('unavailable'); }, MAX_AGE_MS);
    try {
      const id = geo.watchPosition(position => {
        if (attempt !== generation || !watching) return;
        // The phone's clock and the GPS chip's clock can disagree, so a fix is timed from when it arrives here.
        const time = now();
        lastSeen = time;
        cancelTimer();
        fix = {lat:position.coords?.latitude, lon:position.coords?.longitude,
          accuracy:position.coords?.accuracy, time};
        refresh();
        if (attempt === generation && watching && fix && now() - time < MAX_AGE_MS) {
          timer = setTimer(() => { if (attempt === generation) refresh(); }, Math.max(1, time + MAX_AGE_MS - now()));
        }
      }, error => {
        if (attempt !== generation || !watching) return;
        cancelTimer();
        if (error?.code === 1) { fix = null; release(); publish('denied'); }
        else {
          const previousFix = fix;
          fix = null;
          publish(previousFix ? 'stale' : 'unavailable', null, previousFix);
        }
      }, {enableHighAccuracy:true, maximumAge:5000, timeout:MAX_AGE_MS});
      if (attempt === generation && watching) watchId = id;
      else geo.clearWatch?.(id);
    } catch {
      if (attempt === generation) { release(); publish('unavailable'); }
    }
    return current;
  }
  return {start, stop, setHole, read:refresh, get state() { return current; }};
}

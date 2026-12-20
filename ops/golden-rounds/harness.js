// Golden rounds harness: serves the repository, opens the app in a headless
// phone-sized Chromium, and removes every source of variation (clock, random
// numbers, network weather, GPS) so the same script gives the same answers.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const {chromium} = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
// Saturday 20 June 2026, 09:00 Irish summer time. Every round starts here.
const START_TIME = Date.parse('2026-06-20T08:00:00Z');
// Fixed weather for every run: 10 mph from the west-south-west, 12 °C, overcast.
const WEATHER = {temperature_2m: 12, weather_code: 3, is_day: 1, wind_speed_10m: 10, wind_direction_10m: 240};

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8'
};

function startServer() {
  const server = http.createServer((req, res) => {
    let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    try {
      if (fs.statSync(file).isDirectory()) {
        if (!rel.endsWith('/')) { res.writeHead(301, {Location: rel + '/'}); return res.end(); }
        file = path.join(file, 'index.html');
      }
      const body = fs.readFileSync(file);
      res.writeHead(200, {'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store'});
      res.end(body);
    } catch {
      res.writeHead(404); res.end('Not found');
    }
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

// Runs in the page before any app code.
function pageFakes({seed}) {
  // Repeatable random numbers.
  let s = seed >>> 0;
  Math.random = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let n = 0;
  if (globalThis.crypto) {
    try {
      Object.defineProperty(crypto, 'randomUUID', {configurable: true, value: () => {
        n += 1;
        return '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
      }});
    } catch {}
  }
  // Scripted GPS. The test sets a fix with window.__gps.set(lat, lon, accuracy).
  const watchers = new Map();
  let fix = null, nextId = 1;
  const position = () => ({
    coords: {latitude: fix.lat, longitude: fix.lon, accuracy: fix.accuracy, altitude: null, altitudeAccuracy: null, heading: null, speed: null},
    timestamp: Date.now()
  });
  const geo = {
    getCurrentPosition(ok, fail) {
      setTimeout(() => fix ? ok(position()) : fail && fail({code: 2, message: 'No fix yet'}), 0);
    },
    watchPosition(ok, fail) {
      const id = nextId++;
      watchers.set(id, {ok, fail});
      if (fix) setTimeout(() => watchers.has(id) && ok(position()), 0);
      return id;
    },
    clearWatch(id) { watchers.delete(id); }
  };
  try { Object.defineProperty(Navigator.prototype, 'geolocation', {configurable: true, get: () => geo}); } catch {}
  if (navigator.permissions?.query) {
    const query = navigator.permissions.query.bind(navigator.permissions);
    navigator.permissions.query = d => d?.name === 'geolocation'
      ? Promise.resolve({state: 'granted', name: 'geolocation', onchange: null, addEventListener() {}, removeEventListener() {}})
      : query(d);
  }
  window.__gps = {
    set(lat, lon, accuracy = 4) {
      fix = {lat, lon, accuracy};
      for (const w of watchers.values()) w.ok(position());
    },
    watchers: () => watchers.size
  };
}

async function openBrowser() {
  const browser = await chromium.launch();
  const server = await startServer();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  return {browser, server, base, async close() { await browser.close(); server.close(); }};
}

async function newPhone(env, {seed = 1} = {}) {
  const context = await env.browser.newContext({
    viewport: {width: 390, height: 844}, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
    serviceWorkers: 'block', locale: 'en-IE', timezoneId: 'Europe/Dublin', reducedMotion: 'reduce'
  });
  let now = START_TIME;
  await context.route(/^https?:\/\//, route => {
    const url = route.request().url();
    if (url.startsWith(env.base)) return route.continue();
    if (url.includes('api.open-meteo.com')) {
      return route.fulfill({status: 200, contentType: 'application/json',
        body: JSON.stringify({current: {time: Math.floor(now / 1000), ...WEATHER}})});
    }
    return route.abort();
  });
  await context.addInitScript(pageFakes, {seed});
  const errors = [];
  const phone = {
    context, errors, page: null,
    // Move the fixed clock on. Rounds take time; each step is a fixed number of minutes.
    async advance(minutes) { now += minutes * 60000; await phone.page.clock.setFixedTime(now); },
    get now() { return now; },
    // Close the tab and open the app again, as a golfer would after the phone killed the browser.
    async reopen(url) {
      await phone.page.close();
      await open();
      await phone.page.goto(url);
      await phone.page.waitForTimeout(2000);
    }
  };
  async function open() {
    const page = await context.newPage();
    await page.clock.setFixedTime(now);
    page.on('pageerror', e => errors.push(e.message));
    phone.page = page;
  }
  await open();
  return phone;
}

// A point on a hole, in the map's own 0..1 frame, from a simple description:
// 'tee' (the chosen tee), 'green' (centre), 'front', 'back', 'fairway' (the mapped
// fairway point), or {from, to, t} for a fraction of the way between two of those,
// or {x, y} as is. Returns the GPS latitude and longitude of that point.
async function holePoint(page, hole, where, tee = 'white') {
  return page.evaluate(async ({hole, where, tee}) => {
    // Import the app's own modules at the page's current release stamp.
    const stamp = (document.querySelector('[href*="?v="],[src*="?v="]')?.getAttribute('href') ||
      document.querySelector('[src*="?v="]')?.getAttribute('src') || '').split('?v=')[1] || '';
    const at = file => new URL('/play/' + file + (stamp ? '?v=' + stamp : ''), location.origin).href;
    const {default: course} = await import(at('maps/course-data.js'));
    const {teeReference} = await import(at('course.js'));
    const h = course[hole];
    const named = name => {
      if (name === 'tee') return teeReference(hole, tee)?.point || h.tee;
      if (name === 'green') return h.green;
      if (name === 'front') return h.front;
      if (name === 'back') return h.back;
      if (name === 'fairway') return h.steps.find(s => s.label === 'Fairway') || h.steps[1];
      throw new Error('Unknown point ' + name);
    };
    const resolve = w => typeof w === 'string' ? named(w)
      : (w.from ? (() => { const a = resolve(w.from), b = resolve(w.to);
        return {x: a.x + (b.x - a.x) * w.t, y: a.y + (b.y - a.y) * w.t}; })() : w);
    const p = resolve(where);
    const {lat, lon, east, north, top, mid} = h.source;
    const across = (p.x - .5) * h.widthM + mid, along = top - p.y * h.heightM;
    const dEast = along * east + across * north, dNorth = along * north - across * east;
    return {x: p.x, y: p.y, lat: lat + dNorth / 111195, lon: lon + dEast / (111195 * Math.cos(lat * Math.PI / 180))};
  }, {hole, where, tee});
}

// Stand at a point on a hole: sends a GPS fix there and lets the app settle.
async function standAt(page, hole, where, {tee = 'white', accuracy = 4, settle = 600} = {}) {
  const p = await holePoint(page, hole, where, tee);
  await page.evaluate(({lat, lon, accuracy}) => window.__gps.set(lat, lon, accuracy), {lat: p.lat, lon: p.lon, accuracy});
  await page.waitForTimeout(settle);
  return p;
}

module.exports = {openBrowser, newPhone, holePoint, standAt, START_TIME, WEATHER, ROOT};

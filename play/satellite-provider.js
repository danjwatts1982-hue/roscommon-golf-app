// Shared satellite tile provider: Google Map Tiles API (2D Satellite) with
// automatic circuit-breaker fallback to Esri World Imagery High-Res (Z19/Z18)
// when no key is set or when Google's daily/monthly quota cap returns HTTP 429.

// Flip to false to pause Google Map Tiles API calls and fall back to free Esri.
export const GOOGLE_TILES_ENABLED = true;

const KEY_STORAGE = 'roscommon.googleTilesKey.v1';
const SESSION_STORAGE = 'roscommon.googleTilesSession.v2';
const ESRI_BASE = 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile';
const GOOGLE_CREATE_SESSION = 'https://tile.googleapis.com/v1/createSession';
const GOOGLE_TILES_BASE = 'https://tile.googleapis.com/v1/2dtiles';

export const CREDITS = Object.freeze({
  google: {
    text: 'Imagery © Google',
    url: 'https://www.google.com/help/terms_maps/'
  },
  mixed: {
    text: 'Imagery © Google & Esri · Partial fallback',
    url: 'https://www.google.com/help/terms_maps/'
  },
  esri: {
    text: 'Imagery © Esri, Vantor, Earthstar Geographics & the GIS community',
    url: 'https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9'
  }
});

export function tileSource(googleCount, esriCount) {
  return googleCount ? (esriCount ? 'mixed' : 'google') : 'esri';
}

let sessionPromise = null;
let fallbackReason = null; // null | 'quota' | 'auth' | 'network'
let lastError = null;
let lastHttpStatus = null;
let stats = {googleTiles: 0, esriTiles: 0, cacheHits: 0, fallbackEvents: 0};
const MAX_TILE_CACHE = 240;
const tileCache = new Map();
const inFlight = new Map();

// Optional one-time ?gkey=... handoff: saves to localStorage and strips from URL immediately.
try {
  if (globalThis.location?.search && globalThis.history?.replaceState) {
    const params = new URLSearchParams(globalThis.location.search);
    const incoming = params.get('gkey')?.trim();
    if (incoming) {
      globalThis.localStorage?.setItem(KEY_STORAGE, incoming);
      globalThis.localStorage?.removeItem(SESSION_STORAGE);
      params.delete('gkey');
      const qs = params.toString();
      const nextUrl = globalThis.location.pathname + (qs ? '?' + qs : '') + (globalThis.location.hash || '');
      globalThis.history.replaceState(null, '', nextUrl);
    }
  }
} catch {}

function clearTileCache() {
  for (const entry of tileCache.values()) {
    try { entry.evict?.(); } catch {}
  }
  tileCache.clear();
}

function getCachedTile(cacheKey) {
  const entry = tileCache.get(cacheKey);
  if (!entry) return null;
  tileCache.delete(cacheKey);
  tileCache.set(cacheKey, entry);
  stats.cacheHits++;
  return {image: entry.image, provider: entry.provider, crop: entry.crop, zoomUsed: entry.zoomUsed, cached: true, revoke: () => {}};
}

function setCachedTile(cacheKey, entry) {
  if (tileCache.has(cacheKey)) {
    const old = tileCache.get(cacheKey);
    if (old !== entry) { try { old.evict?.(); } catch {} }
    tileCache.delete(cacheKey);
  }
  tileCache.set(cacheKey, entry);
  while (tileCache.size > MAX_TILE_CACHE) {
    const oldestKey = tileCache.keys().next().value;
    const oldest = tileCache.get(oldestKey);
    tileCache.delete(oldestKey);
    try { oldest?.evict?.(); } catch {}
  }
}

let tabKey = null;

export function getGoogleTilesKey() {
  if (tabKey !== null) return tabKey;
  try {
    const stored = globalThis.localStorage?.getItem(KEY_STORAGE)?.trim();
    if (stored) return stored;
  } catch {}
  return typeof globalThis.ROSCOMMON_GOOGLE_TILES_KEY === 'string'
    ? globalThis.ROSCOMMON_GOOGLE_TILES_KEY.trim() : '';
}

let lastKey = getGoogleTilesKey();
let keyRevision = 0;

function syncKey() {
  const key = getGoogleTilesKey();
  if (key !== lastKey) {
    lastKey = key;
    keyRevision++;
    resetGoogleCircuit();
  }
  return key;
}

export function setGoogleTilesKey(key) {
  const clean = String(key || '').trim();
  fallbackReason = null;
  lastError = null;
  lastHttpStatus = null;
  sessionPromise = null;
  clearTileCache();
  try {
    if (clean) globalThis.localStorage.setItem(KEY_STORAGE, clean);
    else globalThis.localStorage.removeItem(KEY_STORAGE);
    tabKey = null;
  } catch {
    tabKey = clean;
  }
  try {
    globalThis.localStorage?.removeItem(SESSION_STORAGE);
    globalThis.sessionStorage?.removeItem(SESSION_STORAGE);
  } catch {}
  lastKey = getGoogleTilesKey();
  keyRevision++;
  return clean;
}

export function clearGoogleTilesKey() {
  return setGoogleTilesKey('');
}

export function resetGoogleCircuit() {
  fallbackReason = null;
  lastError = null;
  lastHttpStatus = null;
  sessionPromise = null;
  clearTileCache();
}

export function retryUnavailableGoogle() {
  if (fallbackReason && fallbackReason !== 'paused') {
    try {
      globalThis.localStorage?.removeItem(SESSION_STORAGE);
      globalThis.sessionStorage?.removeItem(SESSION_STORAGE);
    } catch {}
    keyRevision++;
    resetGoogleCircuit();
  }
}

export function diagnoseGoogleError(status, message) {
  const msg = String(message || '').toLowerCase();
  if (status === 429 || msg.includes('quota') || msg.includes('rate limit')) {
    return 'Daily/monthly Google Map Tiles quota reached — using free Esri imagery.';
  }
  if (msg.includes('referer') || msg.includes('referrer')) {
    return 'This host hides or changes the website address. In Google Cloud → Credentials → your key, set Application restrictions to None (keep API restrictions on Map Tiles API) and click Save.';
  }
  if (msg.includes('eea') || msg.includes('region') || msg.includes('not available for your account')) {
    return 'Google restricts raw Map Tiles API satellite tiles on newer EEA-billed projects.';
  }
  if (msg.includes('has not been used') || msg.includes('not enabled') || msg.includes('not authorized') || msg.includes('api restrictions')) {
    return 'In Google Cloud, enable Map Tiles API and make sure Map Tiles API is ticked under API restrictions on this key.';
  }
  if (msg.includes('api key not valid') || msg.includes('invalid')) {
    return 'Check that the full API key was copied cleanly with no extra spaces.';
  }
  if (status === 403 || status === 401) {
    return 'In Google Cloud → Credentials → your key, check Application restrictions (set to None for preview hosts) and API restrictions (tick Map Tiles API).';
  }
  return 'Could not reach Google Map Tiles API — check your connection or try again in a moment.';
}

export function getSatelliteStatus() {
  const hasKey = Boolean(syncKey());
  return {
    enabled: GOOGLE_TILES_ENABLED,
    hasKey,
    tabOnly: tabKey !== null,
    keyRevision,
    provider: GOOGLE_TILES_ENABLED && hasKey && !fallbackReason ? 'google' : 'esri',
    fallbackReason: GOOGLE_TILES_ENABLED ? fallbackReason : 'paused',
    lastError,
    lastHttpStatus,
    lastHint: fallbackReason ? diagnoseGoogleError(lastHttpStatus, lastError) : null,
    ...stats
  };
}

function keyTag(key) {
  return key.slice(0, 6) + ':' + key.slice(-4) + ':' + key.length;
}

function readCachedSession(key) {
  try {
    const rawStr = globalThis.localStorage?.getItem(SESSION_STORAGE) || globalThis.sessionStorage?.getItem(SESSION_STORAGE) || 'null';
    const raw = JSON.parse(rawStr);
    if (raw && raw.tag === keyTag(key) && raw.session && Number(raw.expiry) * 1000 > Date.now() + 60_000) {
      return raw.session;
    }
  } catch {}
  return null;
}

function writeCachedSession(key, session, expiry) {
  const payload = JSON.stringify({tag: keyTag(key), session, expiry});
  try {
    globalThis.localStorage?.setItem(SESSION_STORAGE, payload);
  } catch {
    try { globalThis.sessionStorage?.setItem(SESSION_STORAGE, payload); } catch {}
  }
}

function tripGoogleFallback(reason, status = null, message = null) {
  if (!fallbackReason) stats.fallbackEvents++;
  fallbackReason = reason;
  lastHttpStatus = status;
  lastError = message ? String(message).slice(0, 260) : (status ? 'HTTP ' + status : reason);
  sessionPromise = null;
}

async function readGoogleError(response) {
  try {
    const body = await response.clone().json();
    const msg = body?.error?.message || body?.message;
    if (msg) return String(msg);
  } catch {}
  try {
    const text = (await response.clone().text()).trim();
    if (text && !text.startsWith('<')) return text.slice(0, 220);
  } catch {}
  return response.statusText || ('HTTP ' + response.status);
}

export async function getGoogleSession(signal) {
  if (!GOOGLE_TILES_ENABLED) return null;
  const key = getGoogleTilesKey();
  if (!key || fallbackReason) return null;
  const cached = readCachedSession(key);
  if (cached) return {key, session: cached};
  if (!sessionPromise) {
    sessionPromise = (async () => {
      try {
        const response = await fetch(`${GOOGLE_CREATE_SESSION}?key=${encodeURIComponent(key)}`, {
          method: 'POST',
          referrerPolicy: 'origin',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            mapType: 'satellite',
            language: 'en-IE',
            region: 'IE',
            scale: 'scaleFactor2x',
            highDpi: true
          })
        });
        if (response.status === 429) { tripGoogleFallback('quota', 429, await readGoogleError(response)); return null; }
        if (response.status === 400 || response.status === 401 || response.status === 403) {
          tripGoogleFallback('auth', response.status, await readGoogleError(response));
          return null;
        }
        if (!response.ok) { tripGoogleFallback('network', response.status, await readGoogleError(response)); return null; }
        const data = await response.json();
        if (!data?.session) { tripGoogleFallback('auth', response.status, 'No session returned by Google Map Tiles API.'); return null; }
        lastError = null;
        lastHttpStatus = null;
        writeCachedSession(key, data.session, data.expiry);
        return {key, session: data.session};
      } catch (err) {
        tripGoogleFallback('network', null, err?.message || 'Network request blocked or offline.');
        return null;
      } finally {
        sessionPromise = null;
      }
    })();
  }
  const result = await sessionPromise;
  if (signal?.aborted) throw new DOMException('Satellite request cancelled', 'AbortError');
  return result;
}

export async function testGoogleKey(key) {
  const clean = setGoogleTilesKey(key);
  if (!clean) return {ok: false, reason: 'empty', message: 'Enter an API key first.', hint: ''};
  if (!GOOGLE_TILES_ENABLED) return {ok: false, reason: 'paused', message: 'Google tiles are currently paused in code.', hint: ''};
  const auth = await getGoogleSession();
  if (auth?.session) return {ok: true, provider: 'google'};
  return {
    ok: false,
    status: lastHttpStatus,
    reason: fallbackReason || 'auth',
    message: lastError || 'Google rejected this key.',
    hint: diagnoseGoogleError(lastHttpStatus, lastError)
  };
}

function loadImageElement(url, signal, timeoutMs = 8500) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(new DOMException('Satellite request cancelled', 'AbortError')); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    const cleanup = () => {
      clearTimeout(timer);
      img.onload = img.onerror = null;
      signal?.removeEventListener('abort', onAbort);
    };
    const onAbort = () => {
      cleanup();
      img.removeAttribute('src');
      reject(new DOMException('Satellite request cancelled', 'AbortError'));
    };
    const timer = setTimeout(() => {
      cleanup();
      img.removeAttribute('src');
      reject(new Error('Satellite timeout'));
    }, timeoutMs);
    signal?.addEventListener('abort', onAbort, {once: true});
    img.onload = () => { cleanup(); if (img.naturalWidth > 0) resolve(img); else reject(new Error('Empty tile')); };
    img.onerror = () => { cleanup(); reject(new Error('Tile unavailable')); };
    img.src = url;
  });
}

async function fetchGoogleTile(z, x, y, signal) {
  const cacheKey = `google:${z}:${x}:${y}`;
  const cached = getCachedTile(cacheKey);
  if (cached) return cached;
  const auth = await getGoogleSession(signal);
  if (!auth) return null;
  if (inFlight.has(cacheKey)) {
    const shared = await inFlight.get(cacheKey);
    if (signal?.aborted) throw new DOMException('Satellite request cancelled', 'AbortError');
    return shared ? {image: shared.image, provider: shared.provider, crop: shared.crop, zoomUsed: shared.zoomUsed, cached: true, revoke: () => {}} : null;
  }
  const url = `${GOOGLE_TILES_BASE}/${z}/${x}/${y}?session=${encodeURIComponent(auth.session)}&key=${encodeURIComponent(auth.key)}`;
  const task = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8500);
    try {
      const response = await fetch(url, {signal: controller.signal, referrerPolicy: 'origin'});
      if (response.status === 429) { tripGoogleFallback('quota', 429, await readGoogleError(response)); return null; }
      if (response.status === 401 || response.status === 403) { tripGoogleFallback('auth', response.status, await readGoogleError(response)); return null; }
      if (!response.ok) return null;
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      try {
        const img = await loadImageElement(objectUrl, null, 4000);
        stats.googleTiles++;
        const entry = {image: img, provider: 'google', crop: null, zoomUsed: z, evict: () => URL.revokeObjectURL(objectUrl)};
        setCachedTile(cacheKey, entry);
        return entry;
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        throw err;
      }
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
      inFlight.delete(cacheKey);
    }
  })();
  inFlight.set(cacheKey, task);
  const entry = await task;
  if (signal?.aborted) throw new DOMException('Satellite request cancelled', 'AbortError');
  return entry ? {image: entry.image, provider: entry.provider, crop: entry.crop, zoomUsed: entry.zoomUsed, revoke: () => {}} : null;
}

export async function fetchEsriTile(z, x, y, signal, base = ESRI_BASE) {
  try {
    const img = await loadImageElement(`${base}/${z}/${y}/${x}`, signal);
    stats.esriTiles++;
    return {image: img, provider: 'esri', crop: null, zoomUsed: z};
  } catch (err) {
    if (signal?.aborted || z <= 18) throw err;
    const parentZ = z - 1;
    const px = Math.floor(x / 2), py = Math.floor(y / 2);
    const img = await loadImageElement(`${base}/${parentZ}/${py}/${px}`, signal);
    stats.esriTiles++;
    return {
      image: img,
      provider: 'esri',
      crop: [(x & 1) * 128, (y & 1) * 128, 128, 128],
      zoomUsed: parentZ
    };
  }
}

export async function fetchBestSatelliteTile(z, x, y, {signal, preferGoogle = true, googleZoom = z} = {}) {
  if (GOOGLE_TILES_ENABLED && preferGoogle && getGoogleTilesKey() && !fallbackReason) {
    const google = await fetchGoogleTile(googleZoom, x, y, signal);
    if (google) return google;
  }
  return fetchEsriTile(z, x, y, signal);
}

globalThis.RoscommonSatellite = Object.freeze({
  CREDITS,
  tileSource,
  getGoogleTilesKey,
  setGoogleTilesKey,
  clearGoogleTilesKey,
  resetGoogleCircuit,
  retryUnavailableGoogle,
  getSatelliteStatus,
  getGoogleSession,
  testGoogleKey,
  diagnoseGoogleError,
  fetchBestSatelliteTile,
  fetchEsriTile
});

// Release 3 "Belong", package B: text size and look, set for the whole phone (plan item 2 and 3, D1, D2).
// Two device keys, outside the player's data and outside backups: absent means Standard and Daylight, which is
// exactly how 41.0.0 looks. The shells' head line reads the same two keys before first paint (no flash); this
// module keeps the page in step afterwards and when the golfer changes them.
// Text size is CSS zoom on reading surfaces only (glance-core.css). A page never lays out narrower than 320 CSS px,
// so on a 360 px phone Largest equals Large. The hole screen's map, rail, dock and green sheets are never zoomed.
export const TEXT_KEY = 'roscommon.text-size.v1';
export const LOOK_KEY = 'roscommon.look.v1';
export const TEXT_SIZES = ['standard', 'large', 'largest'];
export const LOOKS = ['dusk', 'daylight', 'sun'];
const SCALE = {standard: 1, large: 1.125, largest: 1.25};
// The browser bar's colour per look: ground in Night, surface in Daylight/Sun.
const THEME = {dusk: '#0a110f', daylight: '#fbf9f1', sun: '#ffffff'};

// The keys belong to the phone, not to a golfer or a preview: the head line reads localStorage directly, so this
// module reads and writes the same store (a preview entry's in-memory store would make the two disagree).
function store() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}
function read(key) {
  try { return store()?.getItem(key) ?? null; } catch { return null; }
}
function write(key, value) {
  const s = store();
  if (!s) return false;
  try {
    if (value === null) s.removeItem(key); else s.setItem(key, value);
    return true;
  } catch { return false; }
}

export function readTextSize() {
  const v = read(TEXT_KEY);
  return v === 'large' || v === 'largest' ? v : 'standard';
}
// size: 'standard' | 'large' | 'largest'. Standard removes the key (absent = Standard).
export function setTextSize(size) {
  const v = size === 'large' || size === 'largest' ? size : 'standard';
  write(TEXT_KEY, v === 'standard' ? null : v);
  applyLooks();
  return v;
}

export function readLook() {
  const v = read(LOOK_KEY);
  return v === 'daylight' || v === 'sun' ? v : 'dusk';
}
// look: 'dusk' (Night, default) | 'daylight' | 'sun'. Night removes the key (absent = Night default).
export function setLook(look) {
  const v = look === 'daylight' || look === 'sun' ? look : 'dusk';
  write(LOOK_KEY, v === 'dusk' ? null : v);
  applyLooks();
  return v;
}

// The zoom for a text size on a screen `width` CSS px wide: never below 1 (Standard is untouched) and never so
// large that the page lays out narrower than 320 px.
export function textZoom(size, width = globalThis.innerWidth || 412) {
  const want = SCALE[size] ?? 1;
  const cap = Number.isFinite(width) && width > 0 ? width / 320 : want;
  return Math.max(1, Math.min(want, cap));
}

let zoomCache = null;
export function zoomSupported() {
  if (zoomCache === null) {
    try { zoomCache = !!globalThis.CSS?.supports?.('zoom', '1.25'); } catch { zoomCache = false; }
  }
  return zoomCache;
}

let listening = false;
// Sets data-text, data-look and --text-zoom on the root (removed for Standard / Daylight, so 41.0.0's rules apply
// untouched), and the browser bar's colour. Keeps --text-zoom right when the phone turns.
export function applyLooks(root = globalThis.document?.documentElement) {
  if (!root) return {text: 'standard', look: 'dusk', zoom: 1};
  const text = readTextSize();
  const look = readLook();
  const zoom = textZoom(text, globalThis.innerWidth);
  if (text === 'standard') {
    delete root.dataset.text;
    root.style.removeProperty('--text-zoom');
  } else {
    root.dataset.text = text;
    root.style.setProperty('--text-zoom', String(zoom));
  }
  root.dataset.look = look;
  syncThemeColor(root);
  if (!listening && typeof globalThis.addEventListener === 'function') {
    listening = true;
    globalThis.addEventListener('resize', () => applyLooks(root));
  }
  return {text, look, zoom};
}
function syncThemeColor(root) {
  const doc = root.ownerDocument;
  const meta = doc?.querySelector?.('meta[name="theme-color"]');
  if (!meta) return;
  const look = root.dataset.look === 'daylight' || root.dataset.look === 'sun' ? root.dataset.look : 'dusk';
  if (meta.getAttribute('content') !== THEME[look]) meta.setAttribute('content', THEME[look]);
}

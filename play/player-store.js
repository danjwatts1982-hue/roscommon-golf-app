// Named golfers on this browser. Display names can change; round storage stays with the ID.
export const PROFILE_KEY = 'roscommon.player.profile.v1';
export const MEMBER_KEY = 'qr-welcome-member';
export const BOOK_KEY = 'roscommon.shot-tracking.rounds.v2';
export const PREFS_KEY = 'roscommon.shot-tracker.practice-controls.v1';
export const BAG_KEY = 'roscommon.player.bag.v1';
export const COURSE_KEYS = ['roscommon.course.marks.v1','roscommon.course.boundary.v1'];
export const ELITE_PRACTICE_KEY='roscommon.elite.practice.v1';
export const BACKUP_KEYS = [ELITE_PRACTICE_KEY, BOOK_KEY, PREFS_KEY, BAG_KEY, ...COURSE_KEYS];
const cleanName = name => String(name || '').trim().replace(/\s+/gu, ' ').slice(0, 24);
const matchName = name => cleanName(name).normalize('NFC').toLowerCase();
const newId = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);

const rowKey = id => 'roscommon.player.record.' + id;
const nameKey = name => 'roscommon.player.name.' + matchName(name);
function readJSON(raw,key) {
  try { return JSON.parse(raw?.getItem(key) || 'null'); } catch { return null; }
}
function findName(raw,name) {
  const id = raw.getItem(nameKey(name));
  const row = id ? readJSON(raw,rowKey(id)) : null;
  return row && matchName(row.name) === matchName(name) ? row : null;
}
function makeProfile(raw,name,card,since) {
  // Concurrent first sign-ins under the same name choose the same initial ID.
  // A reused name after a rename selects a new ID and never opens its old rounds.
  const initialId = 'p-' + Array.from(matchName(name), c => c.codePointAt(0).toString(16)).join('-');
  const existing = readJSON(raw,rowKey(initialId));
  const id = existing && matchName(existing.name) !== matchName(name) ? newId() : initialId;
  const row = {id, name:cleanName(name), since:since || new Date().toISOString()};
  if (card === 'men' || card === 'women') row.preferredCard = card;
  return row;
}
function remember(raw,row) {
  raw.setItem(rowKey(row.id),JSON.stringify(row));
  raw.setItem(nameKey(row.name),row.id);
}
export function readPlayerProfile(raw) {
  const saved = readJSON(raw,PROFILE_KEY);
  if (!saved?.name) return {};
  if (saved.id) return readJSON(raw,rowKey(saved.id)) || saved;
  // v32 knew the last name and some scorecard choices, but recorded no round owners.
  try {
    for (const [name,card] of Object.entries(saved.otherScorecards || {})) {
      if (name && matchName(name) !== matchName(saved.name) && !findName(raw,name)) remember(raw,makeProfile(raw,name,card));
    }
    const current = findName(raw,saved.name) || makeProfile(raw,saved.name,saved.preferredCard,saved.since);
    remember(raw,current);
    raw.setItem(PROFILE_KEY,JSON.stringify(current));
    return current;
  } catch { return {}; }
}
export function listSavedPlayers(raw) {
  if (!raw) return [];
  const rows = [], seen = new Set();
  const last = readJSON(raw, PROFILE_KEY);
  const add = row => {
    if (!row?.id || !row?.name || seen.has(row.id)) return;
    seen.add(row.id);
    rows.push(row);
  };
  if (last?.id) add(readJSON(raw, rowKey(last.id)) || last);
  try {
    for (let i = 0; i < raw.length; i++) {
      const k = raw.key(i);
      if (k && k.startsWith('roscommon.player.record.')) add(readJSON(raw, k));
    }
  } catch {}
  return rows;
}
export function activePlayer(raw) {
  try { return raw?.getItem(MEMBER_KEY) === 'sample' ? readPlayerProfile(raw) : {}; } catch { return {}; }
}
export function signInPlayer(raw, value) {
  const name = cleanName(value);
  if (!name) throw new Error('Enter your name to sign in.');
  readPlayerProfile(raw);
  const existing = findName(raw,name);
  const current = existing ? {...existing, name} : makeProfile(raw,name);
  remember(raw,current);
  raw.setItem(PROFILE_KEY,JSON.stringify(current));
  raw.setItem(MEMBER_KEY,'sample');
  return current;
}
export function updatePlayer(raw,id,patch) {
  const profile = activePlayer(raw);
  if (!id || id !== profile.id) throw new Error('Sign in to your profile again.');
  const current = {...profile};
  if (Object.hasOwn(patch,'name')) {
    const name = cleanName(patch.name);
    if (!name) throw new Error('Enter a name for this player.');
    const existing = findName(raw,name);
    if (existing && existing.id !== id) throw new Error('That name already has a profile on this phone.');
    current.name = name;
  }
  if (Object.hasOwn(patch,'preferredCard')) {
    if (['men','women'].includes(patch.preferredCard)) current.preferredCard = patch.preferredCard;
    else delete current.preferredCard;
  }
  remember(raw,current);
  raw.setItem(PROFILE_KEY,JSON.stringify(current));
  if (nameKey(current.name) !== nameKey(profile.name) && raw.getItem(nameKey(profile.name)) === id) raw.removeItem(nameKey(profile.name));
  return current;
}
export const withProfileChange = fn => globalThis.navigator?.locks ? navigator.locks.request('roscommon-local-profile',async () => fn()) : Promise.resolve().then(fn);
// Bind once per document. A stale tab can never write to the newly selected golfer's keys.
export function playerStorage(raw, id) {
  if (!raw || !id) return null;
  const prefix = 'roscommon.local-player.' + id + '.';
  return {
    getItem: key => raw.getItem(prefix + key),
    setItem: (key, value) => raw.setItem(prefix + key, value),
    removeItem: key => raw.removeItem(prefix + key)
  };
}

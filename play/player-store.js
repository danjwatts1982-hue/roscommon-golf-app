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
export const matchName = name => cleanName(name).normalize('NFC').toLowerCase();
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
// A new guest remains local to the setup tab. No player, profile selection or
// draft scorecard is written to the phone's player list until Start succeeds.
export const GUEST_KEY = 'roscommon.new-guest.v1';
export function beginGuest(raw, tab, unit) {
  if (!raw || !tab) throw new Error('Storage unavailable.');
  const id = 'guest-' + newId();
  tab.setItem(GUEST_KEY, JSON.stringify({v:1, player:id, previous:activePlayer(raw).id || null,
    step:'ready', askName:true, draftName:'', unit}));
  return id;
}
export function readGuest(raw, tab, id) {
  const d = readJSON(tab,GUEST_KEY);
  return raw && d?.v === 1 && d.player === id && /^guest-[a-z0-9-]+$/.test(id) &&
    d.previous === (activePlayer(raw).id || null) && !raw.getItem(rowKey(id)) ? d : null;
}
function nextGuestName(raw) {
  const taken = new Set(listSavedPlayers(raw).map(p => matchName(p.name)));
  let i = 1;
  while (taken.has('guest '+i) || raw.getItem(nameKey('Guest '+i))) i++;
  return 'Guest '+i;
}
export function guestSession(raw, tab, id, memory) {
  const draft = readGuest(raw,tab,id);
  if (!draft) return null;
  let store = memory;
  const device = {
    get length(){return store.length;}, key:i => store.key(i),
    getItem:k => store.getItem(k), setItem:(k,v) => store.setItem(k,v), removeItem:k => store.removeItem(k)
  };
  const initial = {id, name:nextGuestName(raw), since:new Date().toISOString()};
  remember(memory,initial);
  memory.setItem(PROFILE_KEY,JSON.stringify(initial));
  memory.setItem(MEMBER_KEY,'sample');
  if (['m','yd'].includes(draft.unit)) playerStorage(memory,id).setItem(PREFS_KEY,JSON.stringify({unit:draft.unit}));
  const valid = () => !!readGuest(raw,tab,id);
  function checkName(name) {
    if (raw.getItem(nameKey(name)) || listSavedPlayers(raw).some(p => matchName(p.name) === matchName(name))) {
      throw new Error('This player already exists. Go back and choose them from Players.');
    }
  }
  function cancel() {
    if (readJSON(tab,GUEST_KEY)?.player === id) tab.removeItem(GUEST_KEY);
  }
  // The caller holds the profile lock. Check the original selection, new ID
  // and name again in case a second tab started first. Publish selection last.
  function commit() {
    if (!valid()) throw new Error('The player changed. Return to Welcome.');
    const current = activePlayer(memory);
    const prefix = 'roscommon.local-player.'+id+'.';
    const book = readJSON(playerStorage(memory,id),BOOK_KEY);
    if (current.id !== id || !book?.rounds?.some(r => r.id === book.activeId && r.startedExplicitly)) throw new Error('Start the round again.');
    const entered = cleanName(readJSON(tab,GUEST_KEY)?.draftName || '');
    current.name = entered || nextGuestName(raw);
    checkName(current.name);
    const undo = [];
    const write = (key,value) => {
      const was = raw.getItem(key);
      if (was === value) return;
      raw.setItem(key,value);
      undo.push([key,was]);
    };
    try {
      for (let i=0; i<memory.length; i++) {
        const key = memory.key(i);
        if (!key.startsWith(prefix)) continue;
        if (raw.getItem(key) !== null) throw new Error('Open Players and try again.');
        write(key,memory.getItem(key));
      }
      remember({setItem:write},current);
      write(PROFILE_KEY,JSON.stringify(current));
      write(MEMBER_KEY,'sample');
    } catch (error) {
      for (const [k,v] of undo.reverse()) v === null ? raw.removeItem(k) : raw.setItem(k,v);
      throw error;
    }
    store = raw;
    try { cancel(); } catch {}
  }
  return {device,valid,checkName,cancel,commit,get pending(){return store === memory;}};
}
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

import {ELITE_PRACTICE_KEY,activePlayer, BACKUP_KEYS, BAG_KEY, BOOK_KEY, COURSE_KEYS, PREFS_KEY, updatePlayer, withProfileChange} from './player-store.js?v=ux-r451241r3';
import {earlierRoundOwnerKey} from './earlier-rounds.js?v=ux-r451241r3';
import {createRoundBook, roundProgress} from './rounds-book.js?v=ux-r451241r3';

const PROTOTYPE = 'roscommon.shot-tracking.prototype.v1';
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const invalid = () => new Error('This backup contains unreadable data. Your saved rounds are unchanged.');
function jsonRecord(value) {
  let obj;
  try { obj = JSON.parse(value); } catch { throw invalid(); }
  if (!record(obj)) throw invalid();
  return obj;
}
function validHoles(holes) {
  return record(holes) && holes[1] && holes[9] && Object.values(holes).every(h =>
    record(h) && Array.isArray(h.shots) && h.shots.every(s => record(s) && Number.isFinite(s.pos?.x) && Number.isFinite(s.pos?.y)));
}
function parseBook(value) {
  const b = jsonRecord(value);
  if (b.v !== 2 || !Array.isArray(b.rounds)) throw invalid();
  const ids = new Set();
  for (const r of b.rounds) {
    if (typeof r?.id !== 'string' || !r.id || ids.has(r.id) || !validHoles(r.state?.holes)) throw invalid();
    const history = r.state.weatherHistory;
    if (history !== undefined && (!Array.isArray(history) || history.length > 128 ||
        history.some(w=>!record(w) || !Number.isSafeInteger(w.at) || w.at <= 0 ||
          (!Number.isFinite(w.tempC) && !Number.isFinite(w.mph))))) throw invalid();
    ids.add(r.id);
  }
  if (b.activeId != null && !b.rounds.some(r => r.id === b.activeId && !r.finishedAt)) throw invalid();
  return b;
}
// An optional v3 field, never an imported storage key or source profile ID.
// Older personal backups have no drills and leave existing practice intact.
const drillKey = owner => 'roscommon.improve.' + owner + '.drills';
const parts = ['driving', 'approach', 'short', 'putting'];
const score = n => Number.isInteger(n) && n >= 0 && n <= 10;
function validateDrills(data) {
  if (!record(data) || !Object.keys(data).length) throw invalid();
  for (const [field, value] of Object.entries(data)) {
    if (parts.includes(field)) {
      if (!score(value)) throw invalid();
    } else if (parts.some(part => field === part + 'Recent')) {
      if (!Array.isArray(value) || value.length > 5 || !value.every(score)) throw invalid();
    } else if (field === 'sessions') {
      if (!Array.isArray(value) || value.length > 30) throw invalid();
      for (const s of value) {
        if (!record(s) || Object.keys(s).length !== 4 || !parts.includes(s.part) ||
            !score(s.score) || !['h18','scratch','tour'].includes(s.ref) ||
            typeof s.at !== 'string' || !Number.isFinite(Date.parse(s.at)) ||
            new Date(s.at).toISOString() !== s.at) throw invalid();
      }
    } else throw invalid();
  }
  return data;
}
export function backupDrills(device, owner) {
  try {
    if (!owner || activePlayer(device).id !== owner) return undefined;
    const raw = device.getItem(drillKey(owner));
    if (raw) return validateDrills(jsonRecord(raw));
  } catch { /* A damaged optional log must not prevent a round backup. */ }
}
export function readPlayerBackup(text) {
  const data = jsonRecord(text);
  if (data.app !== 'roscommon-shot-tracker' || !record(data.keys)) throw invalid();
  const personal = String(data.version) === '3';
  if (personal ? !data.player?.name || typeof data.player.name !== 'string' : !/^[12](?:\.|$)/.test(data.version)) throw invalid();
  const keys = {};
  for (const key of [...BACKUP_KEYS, PROTOTYPE]) {
    if (!Object.hasOwn(data.keys,key)) continue;
    const value = data.keys[key];
    if (typeof value !== 'string') throw invalid();
    const obj = jsonRecord(value);
    if(key===ELITE_PRACTICE_KEY && !record(obj.weeks))throw invalid();
    if (key === BOOK_KEY) {
      parseBook(value);
    }
    if (key === PROTOTYPE && (obj.v !== 1 || !validHoles(obj.round?.holes))) throw invalid();
    if (key === BAG_KEY && (![1,2].includes(obj.v) || !Array.isArray(obj.clubs))) throw invalid();
    if (key === PREFS_KEY && obj.byRound != null && !record(obj.byRound)) throw invalid();
    keys[key] = value;
  }
  if ((personal && !keys[BOOK_KEY]) || !Object.keys(keys).length) throw invalid();
  if (personal && data.player.preferredCard != null && !['men','women'].includes(data.player.preferredCard)) throw invalid();
  const backup = {personal, player:personal ? data.player : null, keys, made:data.made};
  if (personal && Object.hasOwn(data,'drills')) backup.drills = validateDrills(data.drills);
  return backup;
}

function fromPrototype(value,id) {
  let converted;
  createRoundBook({storage:{getItem:key => key === PROTOTYPE ? value : null, setItem:(key,raw) => { if (key === BOOK_KEY) converted = raw; }},sessionStorage:null,id:() => id,now:() => null});
  return parseBook(converted);
}
async function stageEarlier(device, keys, set) {
  const oldText = device.getItem(BOOK_KEY), proto = device.getItem(PROTOTYPE);
  const old = oldText ? parseBook(oldText) : proto ? fromPrototype(proto,'earlier-prototype') : {v:2, rounds:[], activeId:null};
  let incoming = {rounds:[]};
  if (keys[BOOK_KEY]) incoming = parseBook(keys[BOOK_KEY]);
  else if (keys[PROTOTYPE]) {
    const bytes = new TextEncoder().encode(keys[PROTOTYPE]);
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    const hash = Array.from(digest,byte => byte.toString(16).padStart(2,'0')).join('');
    incoming = fromPrototype(keys[PROTOTYPE],proto === keys[PROTOTYPE] ? 'earlier-prototype' : 'earlier-' + hash);
  }
  const eligible = incoming.rounds.filter(r => (r.finishedAt || r.startedExplicitly || roundProgress(r.state).hasProgress) && !device.getItem(earlierRoundOwnerKey(r.id)));
  const existing = new Set(old.rounds.map(r => r.id));
  const additions = eligible.filter(r => !existing.has(r.id));
  if (additions.length) {
    const activeId = old.activeId || additions.find(r => r.id === incoming.activeId && !r.finishedAt)?.id || null;
    set(device,BOOK_KEY,JSON.stringify({...old,activeId,rounds:[...old.rounds,...additions]}));
  }
  const savedPrefs = keys[PREFS_KEY];
  if (savedPrefs) {
    const {byRound,...defaults} = jsonRecord(savedPrefs), current = jsonRecord(device.getItem(PREFS_KEY) || '{}');
    const imported = Object.fromEntries(eligible.filter(r => byRound?.[r.id]).map(r => [r.id,byRound[r.id]]));
    const values = {...defaults,...current,byRound:{...imported,...current.byRound}};
    set(device,PREFS_KEY,JSON.stringify(values));
  }
  for (const key of [BAG_KEY,...COURSE_KEYS]) {
    if (keys[key] && !device.getItem(key)) set(device,key,keys[key]);
  }
  return additions.length;
}
export async function restorePlayerBackup(backup,{device, storage, owner}) {
  const apply = async () => {
    if (!owner || activePlayer(device).id !== owner) throw new Error('Sign in to your profile again.');
    const undo = [];
    function set(target,key,value) {
      const previous = target.getItem(key);
      if (previous === value) return;
      if (value === null) target.removeItem(key); else target.setItem(key,value);
      undo.push({target,key,previous});
    }
    try {
      if (!backup.personal) return await stageEarlier(device,backup.keys,set);
      if (Object.hasOwn(backup,'drills')) set(device,drillKey(owner),JSON.stringify(validateDrills(backup.drills)));
      for (const key of BACKUP_KEYS) {
        const shared = COURSE_KEYS.includes(key), value = backup.keys[key];
        if(key===ELITE_PRACTICE_KEY && value===undefined)continue;
        if (!shared || value !== undefined) set(shared ? device : storage,key,value ?? null);
      }
      const profileStorage = {
        getItem:key => device.getItem(key),
        setItem:(key,value) => set(device,key,value),
        removeItem:key => set(device,key,null)
      };
      await updatePlayer(profileStorage,owner,{preferredCard:backup.player.preferredCard ?? null});
      return null;
    } catch (error) {
      for (const {target,key,previous} of undo.reverse()) {
        if (previous === null) target.removeItem(key); else target.setItem(key,previous);
      }
      throw error;
    }
  };
  const restore = () => withProfileChange(apply);
  return globalThis.navigator?.locks ? navigator.locks.request('roscommon-earlier-rounds',restore) : restore();
}
export function backupFileName(name, date = new Date()) {
  const label = String(name || 'player').trim().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'') || 'player';
  return 'roscommon-' + label + '-' + date.toISOString().slice(0,10) + '.json';
}

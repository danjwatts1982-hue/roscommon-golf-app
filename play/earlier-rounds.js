import {createRoundBook, roundProgress} from './rounds-book.js?v=ux-r451241r3';
import {activePlayer, BAG_KEY, BOOK_KEY, PREFS_KEY} from './player-store.js?v=ux-r451241r3';

const prototypeKey = 'roscommon.shot-tracking.prototype.v1';
export const earlierRoundOwnerKey = id => 'roscommon.earlier-round-owner.' + id;
function preferences(raw) {
  try {
    const value = JSON.parse(raw?.getItem(PREFS_KEY) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}
function datedHandicap(prefs, entry) {
  const values = Array.isArray(prefs.handicaps) ? prefs.handicaps : [prefs.handicap];
  const when = entry.startedAt ? new Date(entry.startedAt).getTime() : Date.now();
  const valid = values.filter(item => Number.isInteger(item?.value) && Math.abs(item.value) <= 99 &&
    (!item.from || new Date(item.from).getTime() <= when + 1000));
  return valid.sort((a,b) => String(b.from || '').localeCompare(String(a.from || '')))[0]?.value ?? null;
}

export function earlierRoundRecovery(raw, store, owner, book) {
  let lastBook, lastPrototype, candidates = [];
  function earlier() {
    const source = raw.getItem(BOOK_KEY), proto = source ? null : raw.getItem(prototypeKey);
    if (source === lastBook && proto === lastPrototype) return candidates;
    lastBook = source; lastPrototype = proto;
    if (!source && !proto) { candidates = []; return candidates; }
    // Read through the production loader to upgrade older formats in memory.
    const readonly = {getItem:k => k === BOOK_KEY ? source : k === prototypeKey ? proto : null, setItem() {}};
    const old = createRoundBook({storage:readonly, sessionStorage:null, id:() => 'earlier-prototype', now:() => null});
    candidates = old.entries();
    const known = new Set(candidates.map(entry => entry.id));
    let records;
    try { records = JSON.parse(source)?.rounds; } catch { /* Prototype only. */ }
    for (const record of Array.isArray(records) ? records : []) {
      if (!record?.finishedAt && record?.startedExplicitly && !known.has(record.id)) {
        const entry = old.byId(record.id);
        if (entry) candidates.unshift(entry);
      }
    }
    return candidates;
  }
  function available() {
    if (!owner || activePlayer(raw).id !== owner) return [];
    const entries = earlier();
    if (!entries.length) return [];
    const owned = new Set(book.entries().map(entry => entry.id));
    if (book.active) owned.add(book.active.id);
    return entries.filter(entry => {
      const holder = raw.getItem(earlierRoundOwnerKey(entry.id));
      return (!holder || holder === owner) && !owned.has(entry.id);
    });
  }
  function move(id) {
    if (activePlayer(raw).id !== owner) throw new Error('Sign in to your profile again.');
    const entry = available().find(r => r.id === id);
    if (!entry) throw new Error('That round has already been recovered.');
    const active = book.active;
    if (!entry.finishedAt && active && (active.startedExplicitly || roundProgress(active.state).hasProgress)) {
      throw new Error('Finish your current round before recovering an unfinished one.');
    }
    // Reserve ownership before copying. A failed transfer remains retryable by this
    // golfer and the original stays intact until a durable copy exists.
    raw.setItem(earlierRoundOwnerKey(id),owner);
    const oldPrefs = preferences(raw);
    if (oldPrefs.byRound?.[id]) {
      const prefs = JSON.parse(store.getItem(PREFS_KEY) || '{}');
      store.setItem(PREFS_KEY, JSON.stringify({...prefs, byRound:{...prefs.byRound,[id]:oldPrefs.byRound[id]}}));
    }
    const restored = Object.hasOwn(entry.state,'playingHandicap') ? entry :
      {...entry,state:{...entry.state, playingHandicap:datedHandicap(oldPrefs,entry)}};
    book.importEarlier(restored);
    const archive = JSON.parse(raw.getItem(BOOK_KEY) || 'null');
    if (archive?.rounds) {
      archive.rounds = archive.rounds.filter(r => r.id !== id);
      if (archive.activeId === id) archive.activeId = null;
      try { raw.setItem(BOOK_KEY,JSON.stringify(archive)); } catch { /* Ownership already committed. Keep the archived copy on cleanup failure. */ }
    }
    return entry;
  }
  const lock = fn => globalThis.navigator?.locks ? navigator.locks.request('roscommon-earlier-rounds',async () => fn()) : Promise.resolve().then(fn);
  function metadataAvailable() {
    if (!owner || activePlayer(raw).id !== owner) return false;
    const holder = raw.getItem('roscommon.earlier-settings.owner');
    if ((holder && holder !== owner) || raw.getItem('roscommon.earlier-settings.done')) return false;
    const prefs = preferences(raw);
    return !!raw.getItem(BAG_KEY) || prefs.defaultPlayingHandicap != null || prefs.handicap != null ||
      !!prefs.handicaps?.length || !!prefs.tee;
  }
  function recoverSettings() {
    return lock(() => {
      if (!metadataAvailable()) throw new Error('These settings have already been recovered.');
      raw.setItem('roscommon.earlier-settings.owner',owner);
      const earlier = preferences(raw);
      const current = JSON.parse(store.getItem(PREFS_KEY) || '{}');
      const {byRound, ...defaults} = earlier;
      store.setItem(PREFS_KEY, JSON.stringify({...current,...defaults,byRound:current.byRound}));
      const oldBag = raw.getItem(BAG_KEY);
      if (oldBag) store.setItem(BAG_KEY,oldBag);
      raw.setItem('roscommon.earlier-settings.done','1');
    });
  }
  return {available, claim:id => lock(() => move(id)), metadataAvailable, recoverSettings};
}

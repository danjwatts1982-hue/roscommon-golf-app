import {deviceStorage} from './device-storage.js?v=ux-r451317r1';
import {alignGreenLanding, createRound, estimatedTee, holeAudit, recoverDeletedLanding} from './round.js?v=ux-r451317r1';

const BOOK_KEY = 'roscommon.shot-tracking.rounds.v2';
const LEGACY_KEY = 'roscommon.shot-tracking.prototype.v1';
const SELECTION_KEY = 'roscommon.shot-tracking.review.v2';
// Release 3 (D14): the last round thrown away, kept in one slot until the next round starts. Not in backups.
export const THROWN_AWAY_KEY = 'roscommon.shot-tracking.thrown-away.v1';
import {HOLE_NUMBERS as HOLES} from './course.js?v=ux-r451317r1';
import {restoreCard, roundCardHole, snapshotCard, snapshotHandicap} from './round-card.js?v=ux-r451317r1';


export function holeStatus(h) {
  if (Number.isInteger(h?.gross) && h.gross > 0) return 'scored';
  if (h?.pickedUp) return 'pickedUp';
  if (h?.shots?.length || h?.putts != null || h?.puttStart != null) return 'started';
  return 'blank';
}

export function roundProgress(state) {
  const counts = {scored: 0, pickedUp: 0, started: 0, blank: 0};
  let shots = 0, putts = 0, gross = 0, par = 0, parKnown = true;
  for (const number of HOLES) {
    const h = state?.holes?.[number], status = holeStatus(h);
    counts[status]++;
    shots += h?.shots?.length || 0;
    if (status === 'scored') {
      gross += h.gross;
      const holePar = roundCardHole(state, number).par;
      if (holePar == null) parKnown = false;
      else par += holePar;
    }
    if (Number.isInteger(h?.putts)) putts += h.putts;
  }
  return {...counts, shots, putts, gross, toPar: counts.scored && parKnown ? gross - par : null,
    hasProgress: counts.blank < HOLES.length, complete: counts.scored === HOLES.length,
    allAccounted: counts.scored + counts.pickedUp === HOLES.length, holes: HOLES.length};
}

// Check the live entry, never a saved card or the data in a sample report.
export function competitionInPlay(entry) {
  return entry?.state?.mode === 'distances' && !entry.finishedAt &&
    (entry.startedExplicitly === true || roundProgress(entry.state).hasProgress);
}

export function holeCountText({scored, pickedUp, started, blank}) {
  return [scored + ' scored', pickedUp && pickedUp + ' picked up', started && started + ' started',
    blank && blank + ' blank'].filter(Boolean).join(' · ');
}

// Holes whose card score and shot log disagree. Listed wherever the round is shown.
export function roundFlags(state) {
  if (!state || state.tracking === false) return [];
  return HOLES.filter(number => holeAudit(state.holes?.[number]).mismatch)
    .map(number => ({hole: number, gross: state.holes[number].gross, tracked: holeAudit(state.holes[number]).tracked}));
}

function rawState(options, record) {
  const initial = {getItem:()=>JSON.stringify(record), setItem:()=>{}};
  return createRound({...options,storage:initial}).state;
}

export function createRoundBook(options = {}) {
  const storage = Object.hasOwn(options,'storage') ? options.storage : deviceStorage('localStorage');
  const session = Object.hasOwn(options,'sessionStorage') ? options.sessionStorage : deviceStorage('sessionStorage');
  const key = options.key || BOOK_KEY;
  const lockKey = key + '.write-lock';
  const holdSync = typeof options.holdSync === 'function' ? options.holdSync : () => false;
  const selectedKey = options.key ? key + '.selection' : SELECTION_KEY;
  const binKey = options.key ? key + '.thrown-away' : THROWN_AWAY_KEY;
  const now = options.now || (()=>new Date().toISOString());
  const makeId = options.id || (()=>globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
  const writerId = makeId();
  let writeSeq = 0, writeLocked = false;
  let snapshot, serialized, selected, controller, controllerBase, storageAvailable = !!storage;
  let holePreview = null, review = null;
  let dirty = false, storedRaw = null, corruptRaw = null, corruptBackupSaved = false, repaired = false, repairedOriginal = null, saveFailureReason = null;
  const CORRUPT_BACKUP_KEY = key + '.corrupt-backup';
  const report = () => options.onStorageStatus?.(dirty || !!corruptRaw);
  const unsaved = () => { dirty = true; storageAvailable = false; report(); };

  function quarantineCorrupt(raw) {
    corruptRaw = raw;
    storageAvailable = false;
    corruptBackupSaved = false;
    try {
      storage?.setItem(CORRUPT_BACKUP_KEY, raw);
      corruptBackupSaved = storage?.getItem(CORRUPT_BACKUP_KEY) === raw;
    } catch { corruptBackupSaved = false; }
    report();
  }
  // 45.12.94: one tap read the whole book from the phone over 1,700 times, so the hole screen slowed with every saved round.
  // Another tab's change can only be seen between turns, so one look per turn is enough. write() still checks the phone itself.
  let looked = false, checkedState = null;
  const stale = () => { looked = false; checkedState = null; };
  function read() {
    if (looked && snapshot) return;
    if (!storage || dirty || (snapshot && holdSync())) return;
    looked = true;
    queueMicrotask(stale);
    try {
      const raw = storage.getItem(key);
      storedRaw = raw;
      // A second tab may remove the book entirely. A previously loaded snapshot
      // must not be written back by an open card. Keep first-load migration intact.
      if (raw === null && serialized && !corruptRaw) {
        snapshot = {v:2,activeId:null,rounds:[]};
        serialized = selected = controller = controllerBase = review = repairedOriginal = null;
        repaired = false;
        remember(null);
      }
      if (!raw || serialized === raw) return;
      const data = JSON.parse(raw);
      if (data?.v !== 2 || !Array.isArray(data.rounds)) { quarantineCorrupt(raw); return; }
      const seenIds = new Set();
      const entries = [];
      let anyRepaired = false;
      for (const r of data.rounds) {
        if (!r || typeof r.id !== 'string' || !r.id || seenIds.has(r.id) || !r.state?.holes || typeof r.state.holes !== 'object' || Array.isArray(r.state.holes)) continue;
        seenIds.add(r.id);
        entries.push(r);
      }
      const droppedUnrecoverable = entries.length < data.rounds.length;
      if (droppedUnrecoverable) anyRepaired = true;
      for (const entry of entries) {
        entry.startedExplicitly = entry.startedExplicitly === true;
        Object.assign(entry.state, restoreCard(entry.state));
        // Any missing hole slot is restored as blank while preserving all other saved scores on the card.
        for (const n of HOLES) {
          if (!entry.state.holes[n] || typeof entry.state.holes[n] !== 'object' || Array.isArray(entry.state.holes[n])) {
            entry.state.holes[n] = {shots: [], puttStart: null, putts: null, gross: null};
            anyRepaired = true;
          } else {
            if (!Array.isArray(entry.state.holes[n].shots)) {
              entry.state.holes[n].shots = [];
              anyRepaired = true;
            } else {
              const validShots = entry.state.holes[n].shots.filter(s => s && typeof s === 'object' && !Array.isArray(s) && Number.isFinite(s.pos?.x) && Number.isFinite(s.pos?.y));
              // History reads these rows directly, before createRound cleans the selected round.
              for (const shot of validShots) {
                if (shot.fix && Object.hasOwn(shot.fix,'estimatedTee') && !estimatedTee(shot)) delete shot.fix.estimatedTee;
              }
              if (validShots.length !== entry.state.holes[n].shots.length) {
                entry.state.holes[n].shots = validShots;
                anyRepaired = true;
              }
            }
            alignGreenLanding(n, entry.state.holes[n]);
            recoverDeletedLanding(n, entry.state.holes[n]);
          }
        }
      }
      const nextActiveId = entries.some(r=>r.id===data.activeId && !r.finishedAt)?data.activeId:null;
      if (nextActiveId !== (data.activeId ?? null)) anyRepaired = true;
      snapshot = {v:2,activeId:nextActiveId,rounds:entries};
      repaired = anyRepaired;
      repairedOriginal = anyRepaired ? raw : null;
      if (droppedUnrecoverable) {
        quarantineCorrupt(raw);
      } else {
        corruptRaw = null;
        corruptBackupSaved = false;
        serialized = raw;
        storageAvailable = true;
      }
    } catch {
      if (storedRaw) quarantineCorrupt(storedRaw);
      else storageAvailable = false;
    }
  }
  function write(next = snapshot) {
    stale();
    const value = JSON.stringify(next);
    if (!storage) {saveFailureReason = 'storage'; unsaved(); return false;}
    if (corruptRaw !== null) {saveFailureReason = 'storage'; unsaved(); return false;}
    if (writeLocked) {saveFailureReason = 'conflict'; unsaved(); return false;}
    writeLocked = true;
    const token = JSON.stringify({owner:writerId, seq:++writeSeq, at:Date.now()});
    let ownsLock = false;
    try {
      const onDisk = storage.getItem(key);
      if (onDisk === value) {
        snapshot = next;
        storedRaw = serialized = value;
        storageAvailable = true;
        dirty = false;
        saveFailureReason = null;
        repaired = false;
        repairedOriginal = null;
        report();
        return true;
      }
      // Never overwrite a newer version written by another tab or process.
      if (onDisk !== storedRaw) {
        saveFailureReason = 'conflict';
        unsaved();
        return false;
      }
      // Serialize concurrent scorebook writes across tabs with a short-lived lock token.
      let existingLock = null;
      try { existingLock = JSON.parse(storage.getItem(lockKey) || 'null'); } catch { existingLock = null; }
      if (existingLock && existingLock.owner !== writerId && Number.isFinite(existingLock.at) && (Date.now() - existingLock.at) < 2000) {
        saveFailureReason = 'conflict';
        unsaved();
        return false;
      }
      try {
        storage.setItem(lockKey, token);
        ownsLock = storage.getItem(lockKey) === token;
      } catch {
        // Storage full or unavailable while claiming lock.
        saveFailureReason = 'storage';
        unsaved();
        return false;
      }
      if (!ownsLock || storage.getItem(key) !== storedRaw) {
        saveFailureReason = 'conflict';
        unsaved();
        return false;
      }
      storage.setItem(key, value);
      if (storage.getItem(key) !== value) {
        saveFailureReason = 'conflict';
        unsaved();
        return false;
      }
      snapshot = next;
      storedRaw = serialized = value;
      storageAvailable = true;
      dirty = false;
      saveFailureReason = null;
      repaired = false;
      repairedOriginal = null;
      report();
      return true;
    } catch {saveFailureReason = 'storage'; unsaved(); return false;}
    finally {
      if (ownsLock) {
        try { if (storage.getItem(lockKey) === token) storage.removeItem(lockKey); } catch {}
      }
      writeLocked = false;
    }
  }
  function remember(id) {
    try {
      if (id) session?.setItem(selectedKey,id);
      else session?.removeItem(selectedKey);
    } catch { /* Selection is still retained on this tab. */ }
  }
  function blank(config={},startedExplicitly=false) {
    const state=rawState(options,null);
    if (config.tracking===false) state.tracking=false;
    if (config.mode==='distances') state.mode='distances';
    if (HOLES.includes(Number(config.startHole))) state.startHole=Number(config.startHole);
    state.hole=HOLES.includes(Number(config.hole)) ? Number(config.hole) : state.startHole;
    if (startedExplicitly) Object.assign(state, snapshotCard(config));
    // New rounds have explicit club assignment. Leave legacy confirmations untouched.
    return {id:makeId(),startedAt:now(),finishedAt:null,startedExplicitly,explicitClubTags:true,source:config.source==='course'?'course':'practice',state};
  }
  read();
  if (!snapshot) {
    if (corruptRaw !== null) {
      // Never overwrite a damaged rounds record; keep an empty in-memory book until the golfer backs it up.
      snapshot = {v:2,activeId:null,rounds:[]};
    } else {
      const first=blank();
      let legacy=null;
      try {legacy=JSON.parse(storage?.getItem(LEGACY_KEY)||'null');} catch {}
      if (legacy?.v===1 && legacy.round?.holes) {
        first.state=rawState(options,legacy);
        if (roundProgress(first.state).hasProgress) first.startedAt=null;
      }
      snapshot={v:2,activeId:first.id,rounds:[first]};
      write();
    }
  }
  try {selected=session?.getItem(selectedKey);} catch {}
  function byId(id) {return snapshot.rounds.find(r=>r.id===id)||null;}
  function getCurrent() {
    return holePreview?.entry || byId(selected)||byId(snapshot.activeId)||snapshot.rounds.at(-1)||null;
  }
  function selectedRound({mutate = false} = {}) {
    if (holePreview) return holePreview.round;
    if (!mutate) read();
    const entry=getCurrent();
    if (!entry) throw new Error('Select a round to continue.');
    if (!mutate && controller?.id===entry.id && checkedState===entry.state) return controller.instance;
    const base=JSON.stringify(entry.state);
    if (controller && controller.id===entry.id && (mutate || controllerBase===base)) {
      if (mutate) stale();
      else { checkedState=entry.state; queueMicrotask(stale); }
      return controller.instance;
    }
    const adapter={
      getItem:()=>JSON.stringify({v:1,round:entry.state}),
      setItem:(_key,value)=>{
        const update=JSON.parse(value).round;
        if (storage && !dirty) {
          let onDisk;
          try { onDisk = storage.getItem(key); } catch { onDisk = storedRaw; }
          if (onDisk !== storedRaw) {
            const current=byId(entry.id);
            if (current) {
              current.state=update;
              controllerBase=JSON.stringify(update);
            }
            saveFailureReason='conflict';
            unsaved();
            return;
          }
        }
        read();
        const current=byId(entry.id);
        if (!current) return;
        if (!dirty && JSON.stringify(current.state) !== controllerBase) {
          current.state=update;
          controllerBase=JSON.stringify(update);
          saveFailureReason='conflict';
          unsaved();
          return;
        }
        current.state=update;
        controllerBase=JSON.stringify(update);
        write();
      }
    };
    controller={id:entry.id,instance:createRound({...options,storage:adapter,reviewHole:()=>review?.id===entry.id ? review.hole : null})};
    controllerBase=base;
    return controller.instance;
  }
  // Keep the same facade when moving between a saved round and the active round.
  const round = {
    get state(){return selectedRound().state;},
    get storageAvailable(){return storageAvailable;},
    get changes(){return selectedRound().changes;},
    canSetTeeStart(hole){
      read();
      const current=getCurrent();
      if (holePreview || review || !current || current.id!==snapshot.activeId || current.finishedAt ||
          (!current.startedExplicitly && !roundProgress(current.state).hasProgress)) return false;
      return selectedRound().canSetTeeStart(hole);
    },
    setTeeStart(location){return round.canSetTeeStart() && selectedRound({mutate:true}).setTeeStart(location);},
    beginHoleReview(hole){
      read();
      const entry=getCurrent();
      if (!HOLES.includes(hole) || holePreview || !entry) return false;
      review={id:entry.id, hole};
      return true;
    },
    endHoleReview(){review=null;}
  };
  const READ_METHODS = new Set(['hole','teeStart','recap','provisional','canChangeProvisional','replayOf','replayStart']);
  for (const method of ['hole','teeStart','pickUp','clearScore','configure','recordWeather','mark','edit','remove','restoreDeletedShot','restoreHole','keepAim','undo','batch','join','startPutting','movePuttStart','setPutts','saveGreen','saveTrackedGreen','saveScore','recap','resetHole','trackProvisional','continueProvisional','resolveProvisional','provisional','canChangeProvisional','ballDecision','changeBallDecision','replayOf','replayStart','takeBackBall']) {
    round[method]=(...args)=>selectedRound({mutate:!READ_METHODS.has(method)})[method](...args);
  }
  function pick(r) {
    if (!r) return null;
    if (review?.id!==r.id) review=null;
    selected=r.id;
    remember(selected);
    return r;
  }
  function start(config={}) {
    if (holePreview) return null;
    read();
    const prior=byId(snapshot.activeId);
    if (prior && (prior.startedExplicitly || roundProgress(prior.state).hasProgress)) return null;
    const next=blank(config,true);
    if (prior) snapshot.rounds.splice(snapshot.rounds.indexOf(prior),1,next);
    else snapshot.rounds.push(next);
    snapshot.activeId=next.id;
    // 45.12.83: keep the restorable round until the new one is safely stored.
    if (write()) clearThrownAway();
    return pick(next);
  }
  // Browsing after a finished round should never change the archived scorecard.
  function openGuide() {
    if (holePreview) return holePreview.entry;
    read();
    const active=byId(snapshot.activeId);
    if (active) return pick(active);
    const last=snapshot.rounds.at(-1);
    const guide=blank({tracking:last?.state.tracking,mode:last?.state.mode});
    snapshot.rounds.push(guide);
    snapshot.activeId=guide.id;
    write();
    return pick(guide);
  }
  function openHolePreview(hole = 1, config = {}) {
    if (!HOLES.includes(hole)) return null;
    const card = snapshotCard(config), previous = holePreview?.round.state;
    if (previous?.hole !== hole || previous.tee !== card.tee || previous.card !== card.card) {
      review=null;
      const round = createRound({...options, storage:null, initialRound:{hole, ...card}});
      const entry = {id: 'preview-hole-' + hole, source: 'practice', startedExplicitly: false, get state() {return round.state;}};
      holePreview = {round, entry};
    }
    return holePreview.entry;
  }
  function finish({allowPartial=false,expectedEntry=null}={}) {
    read();
    const active=byId(snapshot.activeId);
    if (!active || getCurrent()?.id!==active.id) return null;
    if (expectedEntry !== null && JSON.stringify(active) !== expectedEntry) return null;
    const pg=roundProgress(active.state);
    if (!pg.hasProgress || (!pg.allAccounted && !allowPartial)) return null;
    const finished = {...active, finishedAt:now()};
    const next = {...snapshot, activeId:null, rounds:snapshot.rounds.map(r => r === active ? finished : r)};
    // Keep the playable round and its scores available for a retry or backup.
    return write(next) ? pick(finished) : null;
  }
  // The confirmation holds a serialized copy of the active entry as the golfer saw it.
  // keep (release 3, D14): the round goes into the thrown-away slot first, then leaves the book, so nothing is lost
  // if either write fails; bringBack() returns it.
  function discardIfUnchanged(expectedEntry, {keep = false} = {}) {
    if (holePreview) return 'changed';
    read();
    const active = byId(snapshot.activeId);
    if (!active || active.finishedAt || JSON.stringify(active) !== expectedEntry) return 'changed';
    if (!storage) return 'failed';

    const next = {...snapshot, activeId:null, rounds:snapshot.rounds.filter(entry => entry.id !== active.id)};
    const value = JSON.stringify(next);
    let binned = false;
    try {
      // Unrelated changes observed by read() are in next. Refuse a stale write, also
      // when a local score was waiting to be saved and read() kept the in-memory copy.
      if (storage.getItem(key) !== (dirty ? storedRaw : serialized)) return 'changed';
      if (keep) {
        const bin = JSON.stringify({v:1, at:now(), entry:active});
        storage.setItem(binKey, bin);
        if (storage.getItem(binKey) !== bin) throw new Error('thrown-away slot not written');
        binned = true;
      }
      storage.setItem(key, value);
    } catch {
      // The round is still in the book: an old copy in the slot would offer to bring back a round that never left.
      if (binned) { try { storage.removeItem(binKey); } catch {} }
      return 'failed';
    }

    // Only a durable deletion clears the current selection or an unsaved score.
    snapshot = next;
    storedRaw = serialized = value;
    dirty = false;
    storageAvailable = true;
    if (selected === active.id) { selected = null; remember(null); }
    controller = null;
    review = null;
    report();
    return 'discarded';
  }
  function discard() {
    read();
    const active = byId(snapshot.activeId);
    return !!active && discardIfUnchanged(JSON.stringify(active)) === 'discarded';
  }
  function removeSaved(id, expectedEntry = null) {
    if (holePreview) return 'changed';
    read();
    const target = byId(id);
    if (!target || !target.finishedAt) return 'changed';
    if (expectedEntry != null && JSON.stringify(target) !== expectedEntry) return 'changed';
    if (!storage) return 'failed';
    const next = {...snapshot, rounds:snapshot.rounds.filter(entry => entry.id !== target.id)};
    const value = JSON.stringify(next);
    try {
      if (storage.getItem(key) !== (dirty ? storedRaw : serialized)) return 'changed';
      storage.setItem(key, value);
    } catch { return 'failed'; }
    snapshot = next;
    storedRaw = serialized = value;
    dirty = false;
    storageAvailable = true;
    if (selected === target.id) { selected = null; remember(null); }
    controller = null;
    review = null;
    report();
    return 'deleted';
  }
  function setPlayingHandicap(id, value, details = {}) {
    read();
    const entry = byId(id);
    if (!entry) return false;
    const update = snapshotHandicap({...details, playingHandicap:value}, entry.state);
    if (!update) return false;
    stale();
    Object.assign(entry.state, update);
    write();
    return true;
  }
  // Adopt only the earlier round explicitly selected by this golfer. Commit before
  // changing the in-memory book so a full device can safely retry the transfer.
  function importEarlier(entry) {
    read();
    if (dirty || !storage) throw new Error('Save your current rounds before recovering an earlier one.');
    if (byId(entry.id)) return;
    const active = byId(snapshot.activeId);
    if (!entry.finishedAt && active && (active.startedExplicitly || roundProgress(active.state).hasProgress)) {
      throw new Error('Finish your current round before recovering an unfinished one.');
    }
    const rounds = !entry.finishedAt && active ? snapshot.rounds.filter(r => r.id !== active.id) : snapshot.rounds.slice();
    rounds.push(entry);
    rounds.sort((a,b) => String(a.startedAt || '').localeCompare(String(b.startedAt || '')));
    const next = {...snapshot, rounds, activeId:entry.finishedAt ? snapshot.activeId : entry.id};
    const nextRaw = JSON.stringify(next);
    storage.setItem(key, nextRaw);
    stale();
    controller = null;
    controllerBase = null;
    dirty = false;
    saveFailureReason = null;
    storedRaw = null;
    serialized = null;
    read();
    if (!entry.finishedAt) pick(byId(entry.id));
    report();
  }
  function byIdPublic(id){read();return byId(id);}
  // ---- Release 3 (package B) ----
  // Item 11 "Add your clubs": give clubs to shots of a saved round. edits: [{hole, shotId, club}].
  // Each club goes through the round engine's own edit() (the same call as Rounds > Edit > Shots > Change club), so a
  // club is cleaned and marked 'confirmed' exactly as there. The engine works on a copy; only the named shots' club and
  // clubSource are copied back, and the book is written once. Nothing else on the round can change.
  // Returns 'saved', 'unchanged', 'changed' (no such saved round, the round is in play, a shot is not on that hole,
  // or the book changed underneath) or 'failed' (storage).
  function editSavedShots(id, edits = []) {
    if (holePreview) return 'changed';
    read();
    const entry = byId(id);
    if (!entry || !entry.finishedAt || entry.id === snapshot.activeId) return 'changed';
    if (!storage || corruptRaw !== null || dirty) return 'failed';
    const list = (Array.isArray(edits) ? edits : []).filter(e => HOLES.includes(Number(e?.hole)) && e?.shotId != null && Object.hasOwn(e, 'club'));
    if (!list.length) return 'unchanged';
    let viewing = null, scratch = JSON.stringify({v:1, round:entry.state});
    const engine = createRound({...options, storage:{getItem:() => scratch, setItem:(_key, value) => { scratch = value; }}, reviewHole:() => viewing});
    const copy = JSON.parse(JSON.stringify(entry));
    let changed = false;
    for (const e of list) {
      viewing = Number(e.hole);
      const done = engine.edit(e.shotId, {club:e.club});
      if (!done) return 'changed';
      const h = copy.state.holes[viewing];
      const target = h?.shots?.find(s => s?.id === e.shotId) || (h?.provisional?.shot?.id === e.shotId ? h.provisional.shot : h?.provisional?.extraShots?.find(s => s?.id === e.shotId) || null);
      if (!target) return 'changed';
      if (target.club !== done.club || target.clubSource !== done.clubSource) {
        target.club = done.club;
        target.clubSource = done.clubSource;
        changed = true;
      }
    }
    if (!changed) return 'unchanged';
    const next = {...snapshot, rounds:snapshot.rounds.map(r => r === entry ? copy : r)};
    if (!write(next)) return 'failed';
    controller = null;
    return 'saved';
  }
  // Edit the saved score on a scratch copy without inventing or
  // altering tracked shots, writes atomically via write() with cross-tab conflict protection, and
  // reports 'saved' | 'unchanged' | 'conflict' | 'changed' | 'failed'.
  function editSavedScore(id, holeNum, gross, putts, {pickedUp = false} = {}) {
    const hNum = Number(holeNum), g = Number(gross);
    if (holePreview || !HOLES.includes(hNum) || (pickedUp ? pickedUp !== true || gross !== null :
        !Number.isInteger(g) || g < 1 || g > 99)) return {status:'changed'};
    read();
    const entry = byId(id);
    if (!entry || !entry.finishedAt || entry.id === snapshot.activeId) return {status:'changed'};
    if (!storage || corruptRaw !== null || dirty) return {status:saveFailureReason === 'conflict' ? 'conflict' : 'failed', reason:saveFailureReason || 'storage'};
    const currentHole = entry.state?.holes?.[hNum];
    if (!currentHole) return {status:'changed'};
    // Omission keeps the entry. Null means unrecorded and zero means no putts.
    const previous = currentHole.putts ?? null;
    const count = putts === undefined ? previous : putts;
    if (count !== null && (!Number.isInteger(count) || count < 0 || (pickedUp ? count > 19 : count >= g))) return {status:'failed', reason:'putts'};
    if (count === previous && (pickedUp ? currentHole.pickedUp : !currentHole.pickedUp && currentHole.gross === g)) return {status:'unchanged', entry};
    // Use the round engine's putt-distance rules on this hole without changing
    // the playing hole, an existing review or any recorded strokes.
    const engine = createRound({...options, storage:null, initialRound:entry.state, reviewHole:() => hNum});
    const change = {putts:count === previous ? undefined : count};
    if (!(pickedUp ? engine.pickUp(change) : engine.saveScore({...change, gross:g}))) return {status:'failed', reason:'invalid'};
    const updatedHole = engine.state.holes[hNum];
    const copy = JSON.parse(JSON.stringify(entry));
    const target = copy.state.holes[hNum];
    target.gross = updatedHole.gross;
    target.putts = updatedHole.putts;
    if (updatedHole.pickedUp) target.pickedUp = true; else delete target.pickedUp;
    if (count !== previous) {
      if (count === 0) target.puttStart = null;
      for (const key of ['paces', 'firstPuttFt', 'puttDistancesFt']) {
        if (updatedHole[key] != null) target[key] = updatedHole[key];
        else delete target[key];
      }
    }
    const next = {...snapshot, rounds:snapshot.rounds.map(r => r === entry ? copy : r)};
    if (!write(next)) {
      // Only the isolated copy was edited. Keep the draft in the sheet and
      // retain the clean snapshot so the same write can be retried safely.
      dirty = false;
      report();
      return {status:saveFailureReason === 'conflict' ? 'conflict' : 'failed', reason:saveFailureReason || 'storage'};
    }
    controller = null;
    return {status:'saved', entry:byId(id)};
  }
  // D14: the thrown-away round, or null. {at, entry, id, startedAt, holes} where holes counts the holes it had
  // anything on. A slot whose round is back in the book is ignored.
  function thrownAway() {
    if (!storage) return null;
    let bin = null;
    try { bin = JSON.parse(storage.getItem(binKey) || 'null'); } catch { return null; }
    const entry = bin?.entry;
    if (bin?.v !== 1 || !entry || typeof entry.id !== 'string' || !entry.state?.holes || typeof entry.state.holes !== 'object') return null;
    read();
    if (byId(entry.id)) return null;
    const pg = roundProgress(entry.state);
    return {at:bin.at || null, entry, id:entry.id, startedAt:entry.startedAt || null, holes:pg.scored + pg.pickedUp + pg.started};
  }
  // Puts the thrown-away round back in play, through the same path as recovering an earlier round. Returns 'restored',
  // 'refused' (another round is in play: it was started, or has anything on it), 'changed' (no thrown-away round) or
  // 'failed' (storage).
  function bringBack() {
    if (holePreview) return 'refused';
    const bin = thrownAway();
    if (!bin) return 'changed';
    read();
    const active = byId(snapshot.activeId);
    if (active && (active.startedExplicitly || roundProgress(active.state).hasProgress)) return 'refused';
    try { importEarlier(bin.entry); } catch { return dirty || !storage ? 'failed' : 'refused'; }
    read();
    if (!byId(bin.id) || snapshot.activeId !== bin.id) return 'failed';
    clearThrownAway();
    return 'restored';
  }
  function clearThrownAway() {
    if (!storage) return false;
    try { storage.removeItem(binKey); return true; } catch { return false; }
  }
  return {
    round, start, finish, openGuide, openHolePreview, discard, discardIfUnchanged, removeSaved, setPlayingHandicap, importEarlier, byId:byIdPublic,
    editSavedShots, editSavedScore, thrownAway, bringBack, clearThrownAway,
    closeHolePreview() {holePreview = null;},
    get current(){read();return getCurrent();},
    get active(){read();return byId(snapshot.activeId);},
    get isEditing(){read();return !!getCurrent()?.finishedAt;},
    get storageAvailable(){return storageAvailable;},
    get hasUnsavedChanges(){return dirty;},
    // While an editor holds its snapshot, check for a newer book without
    // adopting it underneath a draft. The write lock still guards the commit.
    get hasExternalChanges(){
      if (!storage || holePreview) return false;
      try { return storage.getItem(key) !== storedRaw; }
      catch { return false; } // Existing storage-failure handling owns this case.
    },
    get saveFailureReason(){return saveFailureReason;},
    get corruptData(){return corruptRaw;},
    get corruptBackupSaved(){return corruptBackupSaved;},
    get repairedOriginal(){return repairedOriginal;},
    acknowledgeCorrupt(){
      if (!corruptRaw) return {ok: true, adopted: false};
      let currentRaw = null;
      try { currentRaw = storage?.getItem(key); } catch { return {ok: false, reason: 'storage'}; }
      if (currentRaw !== corruptRaw) {
        corruptRaw = null;
        corruptBackupSaved = false;
        dirty = false;
        serialized = null;
        storedRaw = null;
        snapshot = null;
        read();
        if (!snapshot) snapshot = {v:2,activeId:null,rounds:[]};
        report();
        return {ok: true, adopted: true};
      }
      let savedBackup = null;
      try { savedBackup = storage?.getItem(CORRUPT_BACKUP_KEY); } catch {}
      if (savedBackup !== corruptRaw) {
        try {
          storage?.setItem(CORRUPT_BACKUP_KEY, corruptRaw);
          savedBackup = storage?.getItem(CORRUPT_BACKUP_KEY);
        } catch { savedBackup = null; }
      }
      corruptBackupSaved = savedBackup === corruptRaw;
      if (!corruptBackupSaved) return {ok: false, reason: 'no-backup'};
      const healthy = Array.isArray(snapshot?.rounds) ? snapshot.rounds : [];
      const fresh = {v:2, activeId:healthy.some(r => r.id === snapshot?.activeId && !r.finishedAt) ? snapshot.activeId : null, rounds:healthy};
      const value = JSON.stringify(fresh);
      try {
        storage.setItem(key, value);
        snapshot = fresh;
        corruptRaw = null;
        corruptBackupSaved = false;
        storedRaw = serialized = value;
        storageAvailable = true;
        dirty = false;
        saveFailureReason = null;
      } catch {
        unsaved();
        return {ok: false, reason: 'storage'};
      }
      report();
      return {ok: true, adopted: false};
    },
    retrySave(){return dirty ? write() : storageAvailable;},
    pendingBackup(){return (dirty || repaired || corruptRaw !== null) && snapshot ? {[key]:JSON.stringify(snapshot)} : {};},
    entries(){read();return snapshot.rounds.filter(r=>r.finishedAt || roundProgress(r.state).hasProgress).slice().reverse();},
    edit(id){read();return pick(byId(id));},
    resume(){read();return pick(byId(snapshot.activeId));}
  };
}

// After the 18th a shotgun start continues on the 1st.
export function playOrder(state) {
  const first = Math.max(0, HOLES.indexOf(state?.startHole));
  return [...HOLES.slice(first), ...HOLES.slice(0,first)];
}
export const holeDone = h => !!h && (Number.isInteger(h.gross) || h.pickedUp === true);

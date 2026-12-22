import {activePlayer, BAG_KEY, BOOK_KEY, playerStorage, PREFS_KEY, signInPlayer, updatePlayer, withProfileChange} from '../play/player-store.js?v=ux-r451260r1';

const sampleId = 'roscommon.white-tees-study.2026-12';
const sampleKeys = [BOOK_KEY, BAG_KEY, PREFS_KEY];

// Stage the sign-in and sample together. If the device is full, return it to
// its original state, including the golfer who was signed in before the tap.
export async function openStudyProfile(device, backup) {
  if (!device) throw new Error('Allow site storage in this browser to open the test player.');
  if (!backup.personal || backup.player?.name !== 'Rory Demo' || !backup.keys[BOOK_KEY]) {
    throw new Error('The sample rounds could not be loaded.');
  }
  return withProfileChange(() => {
    const changes = new Map();
    const staged = {
      getItem:key => changes.has(key) ? changes.get(key) : device.getItem(key),
      setItem:(key, value) => changes.set(key, String(value)),
      removeItem:key => changes.set(key, null)
    };
    const previous = activePlayer(device);
    const golfer = signInPlayer(staged, backup.player.name);
    const player = playerStorage(staged, golfer.id);
    if (player.getItem(sampleId) !== '1') {
      // A real player may already use this display name on this browser.
      if (device.getItem('roscommon.player.record.' + golfer.id) || previous.id === golfer.id ||
          sampleKeys.some(key => player.getItem(key) !== null)) {
        throw new Error('This browser already has a player named Rory Demo. Open this link in a private window to try the sample.');
      }
      for (const key of sampleKeys) {
        if (typeof backup.keys[key] === 'string') player.setItem(key, backup.keys[key]);
      }
      updatePlayer(staged, golfer.id, {preferredCard:backup.player.preferredCard});
      player.setItem(sampleId, '1');
    }
    const undo = [];
    try {
      for (const [key, value] of changes) {
        const before = device.getItem(key);
        if (before === value) continue;
        if (value === null) device.removeItem(key);
        else device.setItem(key, value);
        undo.push([key, before]);
      }
    } catch (error) {
      for (const [key, before] of undo.reverse()) {
        if (before === null) device.removeItem(key);
        else device.setItem(key, before);
      }
      throw error;
    }
    return golfer;
  });
}

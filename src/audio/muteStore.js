import { SOUND } from '../config/index.js';

// Remembers the player's mute choice in the browser (SS-19). Sound is on unless 'off' is saved. A
// storage that can't be reached or throws is treated as empty, and saving to it does nothing, so the
// toggle still works for the visit.

/** The browser's local storage, or null where it can't be reached. */
function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Whether the saved choice is muted.
 * @param {Pick<Storage, 'getItem'> | null} [storage] in place of localStorage (null: none)
 */
export function loadMuted(storage = defaultStorage()) {
  try {
    return storage?.getItem(SOUND.storageKey) === 'off';
  } catch {
    return false;
  }
}

/**
 * Save the choice. Returns whether it was saved.
 * @param {boolean} muted
 * @param {Pick<Storage, 'setItem'> | null} [storage] in place of localStorage (null: none)
 */
export function saveMuted(muted, storage = defaultStorage()) {
  try {
    if (!storage) return false;
    storage.setItem(SOUND.storageKey, muted ? 'off' : 'on');
    return true;
  } catch {
    return false;
  }
}

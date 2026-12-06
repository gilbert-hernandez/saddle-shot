import { SOUND } from '../config/index.js';
import { loadMuted, saveMuted } from './muteStore.js';

// The game's one sound player (SS-19). Everything plays through it by key, so mute, the first-input
// rule and the dev log hold on every screen.
//
// - Nothing plays before the player's first key, click or tap: those sounds are dropped, not queued.
//   It doesn't wait for Phaser's `sound.locked`, which clears a frame after the gesture and would drop
//   the confirm for the very first Enter. The first gesture also lets Phaser resume its audio
//   context in the same event (design decision 6).
// - Muting stops every sound, is saved in the browser, and emits SOUND_CHANGED so open SOUND buttons
//   relabel. M toggles it on every screen.
// - The bow creak keeps its sound object so a fire, a cancel or a pause can stop it.
// - Development builds log every sound started in `window.__SOUNDS__` for browser tests.

/** The game event emitted after mute changes, with the new muted value. */
export const SOUND_CHANGED = 'sound-changed';

/** The sound with a handle, stopped by stopDraw. */
const DRAW = 'bowDraw';

/**
 * @typedef {object} SoundManagerLike the parts of Phaser's sound manager the player uses
 * @property {(key: string, config: {volume: number}) => unknown} play
 * @property {(key: string) => {play: (config: {volume: number}) => unknown, stop: () => unknown, destroy: () => unknown}} add
 * @property {() => unknown} stopAll
 */

/**
 * @typedef {object} PlayerDeps
 * @property {SoundManagerLike} manager
 * @property {(key: string) => boolean} has whether the sound's audio is loaded
 * @property {(muted: boolean) => void} [changed] told after mute changes
 * @property {Pick<Storage, 'getItem' | 'setItem'> | null} [storage] in place of localStorage
 * @property {() => number} [now] ms clock for the gaps
 * @property {{key: string, at: number}[] | null} [log] where started sounds are logged (dev builds)
 * @property {(message: string) => void} [warn]
 */

/**
 * A sound player over a sound manager. Pure apart from what its deps do, so it is unit-tested with
 * fakes.
 * @param {PlayerDeps} deps
 */
export function createPlayer({ manager, has, changed = () => {}, storage, now = () => 0, log = null, warn }) {
  let muted = loadMuted(storage);
  let unlocked = false;
  /** @type {Map<string, number>} key -> time of its last start */
  const lastStart = new Map();
  /** @type {ReturnType<SoundManagerLike['add']> | null} */
  let draw = null;
  const warned = new Set();

  function stopDraw() {
    if (!draw) return;
    draw.stop();
    draw.destroy();
    draw = null;
  }

  /**
   * Play a sound by key, unless muted, before the first input, too soon after its last start, or not
   * loaded. Returns whether it started.
   * @param {string} key
   * @param {number} [at] logged with it: the ride's tick, or the clock when left out
   */
  function play(key, at) {
    const entry = SOUND.sounds[key];
    if (!entry) throw new Error(`Unknown sound: ${key}`);
    if (muted || !unlocked) return false;
    if (!has(key)) {
      if (warn && !warned.has(key)) warn(`[sound] ${key} (${entry.file}) isn't loaded`);
      warned.add(key);
      return false;
    }
    const time = now();
    const last = lastStart.get(key);
    if (entry.gapMs !== undefined && last !== undefined && time - last < entry.gapMs) return false;
    lastStart.set(key, time);
    if (key === DRAW) {
      stopDraw();
      draw = manager.add(key);
      draw.play({ volume: entry.volume });
    } else {
      manager.play(key, { volume: entry.volume });
    }
    log?.push({ key, at: at ?? time });
    return true;
  }

  return {
    play,
    stopDraw,
    /**
     * One engine tick's sounds: stop the creak if asked, then play each.
     * @param {{sounds: string[], stopDraw: boolean}} tick from soundsForTick
     * @param {number} [at] the engine tick
     */
    playTick(tick, at) {
      if (tick.stopDraw) stopDraw();
      for (const key of tick.sounds) play(key, at);
    },
    /** The player's first key, click or tap: sounds may play from now on. */
    unlock() {
      unlocked = true;
    },
    unlocked: () => unlocked,
    muted: () => muted,
    /**
     * Turn sound off or on, save the choice and tell the game.
     * @param {boolean} [value] the new muted value; toggles when left out
     */
    setMuted(value = !muted) {
      muted = value;
      if (muted) {
        stopDraw();
        manager.stopAll();
      }
      saveMuted(muted, storage);
      changed(muted);
    },
  };
}

/** @type {ReturnType<typeof createPlayer> | null} */
let player = null;
let listening = false;

/**
 * Set up the game's player (BootScene, once) and the page listeners: the first input and the M key.
 * The listeners are added once per page, so a dev hot reload can't double them.
 * @param {import('phaser').Game} game
 */
export function installPlayer(game) {
  /** @type {{key: string, at: number}[] | null} */
  let log = null;
  if (import.meta.env.DEV) {
    log = /** @type {any} */ (window).__SOUNDS__ ?? [];
    /** @type {any} */ (window).__SOUNDS__ = log;
  }
  player = createPlayer({
    manager: /** @type {any} */ (game.sound),
    has: (key) => game.cache.audio.exists(key),
    changed: (muted) => game.events.emit(SOUND_CHANGED, muted),
    now: () => performance.now(),
    log,
    warn: import.meta.env.DEV ? (message) => console.warn(message) : undefined,
  });
  if (listening) return;
  listening = true;
  // Capture phase on the window: this runs before Phaser's own input handlers, so the very input
  // that starts the game can already play its confirm sound.
  const first = () => {
    player?.unlock();
    for (const type of ['keydown', 'pointerdown', 'touchstart']) window.removeEventListener(type, first, true);
  };
  for (const type of ['keydown', 'pointerdown', 'touchstart']) window.addEventListener(type, first, true);
  window.addEventListener('keydown', (event) => {
    if (event.code === SOUND.muteKeyCode && !event.repeat) player?.setMuted();
  });
}

/** The game's player, set up by installPlayer. */
export function sound() {
  if (!player) throw new Error('installPlayer has not run');
  return player;
}

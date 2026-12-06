// Sound effects (SS-19). Every sound the game plays, by key. Files are in src/assets/sfx/ and were
// made with the arcade-sfx MCP; their editable source is assets-src/sfx/saddle-shot.sfx.json.
//
//   file     the WAV's name in src/assets/sfx/ (the arcade-sfx slug)
//   volume   0..1, applied on top of the volume baked into the WAV
//   gapMs    optional: the sound doesn't start again within this long of its last start
//
// Volumes, gaps and stride lengths are starting values, tuned by ear.

/** @typedef {{file: string, volume: number, gapMs?: number}} SoundEntry */

/** @type {Record<string, SoundEntry>} */
const sounds = {
  // Rider
  hoofTrot: { file: 'hoof-trot.wav', volume: 0.35 },
  hoofCanter: { file: 'hoof-canter.wav', volume: 0.35 },
  hoofGallop: { file: 'hoof-gallop.wav', volume: 0.35 },
  jump: { file: 'jump.wav', volume: 0.6 },
  land: { file: 'land.wav', volume: 0.6 },
  mudSplash: { file: 'mud-splash.wav', volume: 0.6, gapMs: 250 },
  crash: { file: 'crash.wav', volume: 0.8 },
  paceUp: { file: 'pace-up.wav', volume: 0.5 },
  paceDown: { file: 'pace-down.wav', volume: 0.5 },
  // Bow and arrows
  bowDraw: { file: 'bow-draw.wav', volume: 0.5 },
  bowRelease: { file: 'bow-release.wav', volume: 0.7 },
  bowDry: { file: 'bow-dry.wav', volume: 0.6, gapMs: 150 },
  arrowThunkOuter: { file: 'arrow-thunk-outer.wav', volume: 0.7 },
  arrowThunkMid: { file: 'arrow-thunk-mid.wav', volume: 0.7 },
  arrowThunkInner: { file: 'arrow-thunk-inner.wav', volume: 0.7 },
  bullseye: { file: 'bullseye.wav', volume: 0.7 },
  arrowMiss: { file: 'arrow-miss.wav', volume: 0.5 },
  // Crowd
  crowdCheer: { file: 'crowd-cheer.wav', volume: 0.6, gapMs: 800 },
  crowdGroan: { file: 'crowd-groan.wav', volume: 0.6, gapMs: 800 },
  royalVolley: { file: 'royal-volley.wav', volume: 0.7, gapMs: 500 },
  penaltyHit: { file: 'penalty-hit.wav', volume: 0.7 },
  // Pickups
  pickupArrows: { file: 'pickup-arrows.wav', volume: 0.6 },
  // Flow
  courseClear: { file: 'course-clear.wav', volume: 0.7 },
  gameOver: { file: 'game-over.wav', volume: 0.7 },
  timeUp: { file: 'time-up.wav', volume: 0.7 },
  // Menus
  uiMove: { file: 'ui-move.wav', volume: 0.4, gapMs: 40 },
  uiSelect: { file: 'ui-select.wav', volume: 0.6 },
  uiBack: { file: 'ui-back.wav', volume: 0.6 },
};

export const SOUND = {
  sounds,
  /** Target thunk by ring band (inclusive). Dead center adds `bullseye` on top of the inner thunk. */
  rings: { outer: [1, 4], mid: [5, 7], inner: [8, 10] },
  /** Engine ticks (60 Hz) per hoofbeat at each pace, and the sound it plays. */
  strides: {
    trot: { ticks: 24, sound: 'hoofTrot' },
    canter: { ticks: 20, sound: 'hoofCanter' },
    gallop: { ticks: 16, sound: 'hoofGallop' },
  },
  /** localStorage key holding 'off' when the player muted sound. */
  storageKey: 'saddle-shot.sound',
  /** KeyboardEvent.code that toggles sound on every screen. */
  muteKeyCode: 'KeyM',
};

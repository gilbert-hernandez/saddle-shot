import { RULES, SOUND } from '../config/index.js';
import { crowdLevelUp } from '../view/cheer.js';

// Which sounds one engine tick's events play (SS-19). Pure: no Phaser, so it is unit-tested in Node.
// Reads events only, so a replay sounds the same and sound can't change a run.
//
// An arrow's `arrowLanded` comes first, and its `targetHit` or `penaltyHit` (if any) follows before
// the next `arrowLanded` (see scoreLandings in src/core/engine.js). A landing that nothing follows
// is a miss.

/** @typedef {import('../core/engine.js').Event} Event */

/** One-to-one sounds, by event type. */
const DIRECT = {
  drawStarted: 'bowDraw',
  fired: 'bowRelease',
  dryDraw: 'bowDry',
  penaltyHit: 'penaltyHit',
  jumped: 'jump',
  landed: 'land',
  enteredMud: 'mudSplash',
  crashed: 'crash',
  volleyReady: 'royalVolley',
  pickedUp: 'pickupArrows',
  finished: 'courseClear',
  outOfHorseshoes: 'gameOver',
  timeUp: 'timeUp',
};

/** Crowd drops that groan; a Royal Volley spending the meter doesn't. */
const GROAN_REASONS = ['crash', 'penalty'];

/**
 * The thunk for a target hit in `ring` (1..10).
 * @param {number} ring
 */
export function thunkFor(ring) {
  const { outer, mid } = SOUND.rings;
  if (ring <= outer[1]) return 'arrowThunkOuter';
  if (ring <= mid[1]) return 'arrowThunkMid';
  return 'arrowThunkInner';
}

/**
 * The sounds one tick's events play, in order and each at most once, and whether the bow creak
 * should stop (an arrow fired or a draw cancelled). Apply `stopDraw` before playing `sounds`.
 * @param {readonly Event[]} events
 * @returns {{sounds: string[], stopDraw: boolean}}
 */
export function soundsForTick(events) {
  /** @type {string[]} */
  const sounds = [];
  const add = (/** @type {string} */ key) => {
    if (!sounds.includes(key)) sounds.push(key);
  };
  let stopDraw = false;
  let pendingLanding = false;
  for (const event of events) {
    if (event.type === 'arrowLanded') {
      if (pendingLanding) add('arrowMiss');
      pendingLanding = true;
      continue;
    }
    if (event.type === 'targetHit' || event.type === 'penaltyHit') pendingLanding = false;
    if (event.type === 'fired' || event.type === 'drawCancelled') stopDraw = true;
    if (event.type === 'targetHit') {
      add(thunkFor(event.ring));
      if (event.deadCenter) add('bullseye');
    } else if (event.type === 'crowdChanged') {
      if (crowdLevelUp(event)) add('crowdCheer');
      else if (event.to < event.from && GROAN_REASONS.includes(event.reason)) add('crowdGroan');
    } else if (event.type === 'paceChanged') {
      add(RULES.paces.indexOf(event.to) > RULES.paces.indexOf(event.from) ? 'paceUp' : 'paceDown');
    } else if (event.type in DIRECT) {
      add(DIRECT[event.type]);
    }
  }
  if (pendingLanding) add('arrowMiss');
  return { sounds, stopDraw };
}

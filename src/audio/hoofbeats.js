import { SOUND } from '../config/index.js';

// Hoofbeats (SS-19): one per stride, a sound and stride length for each pace. The engine has no
// stride event, so this counts engine ticks while the rider is on the ground and riding. Called once
// per engine tick, it stops by itself while the ride is paused or held by hit-stop.

/**
 * Whether the rider's hooves are on the ground and moving: not airborne, not crashed (or waiting to
 * respawn), and the ride not over.
 * @param {Pick<import('../core/engine.js').State, 'rider' | 'over' | 'finished' | 'timeUp'>} state
 */
export function galloping(state) {
  return state.rider.air === 0 && state.rider.crash === 0 && !state.over && !state.finished && !state.timeUp;
}

/**
 * Advance the stride counter by one engine tick. Returns the new counter and the hoof sound to play
 * this tick, if any. Off the ground the counter restarts, so the first hoofbeat after a landing (or
 * a respawn) waits a full stride.
 * @param {number} counter ticks into the current stride
 * @param {Parameters<typeof galloping>[0]} state the engine state after the tick
 * @returns {{counter: number, sound: string | null}}
 */
export function nextHoof(counter, state) {
  if (!galloping(state)) return { counter: 0, sound: null };
  const stride = SOUND.strides[state.rider.pace];
  const next = counter + 1;
  if (next >= stride.ticks) return { counter: 0, sound: stride.sound };
  return { counter: next, sound: null };
}

import { rideFor, step } from './engine.js';
import { addRideEvents, createRideStats } from './stats.js';

// Replays (SS-14): a ride's inputs are the mask of every tick the engine ran, run-length encoded as
// [mask, ticks] pairs. Replaying them from the ride's starting state gives back its final state and
// stats exactly, in the browser and in Node.

/** @typedef {number[][]} Inputs each entry is [mask, ticks] */

/** @returns {Inputs} */
export function createInputLog() {
  return [];
}

/**
 * Record one tick's mask at the end of the log, in place: it is the scene's own working copy.
 * @param {Inputs} log
 * @param {number} mask
 */
export function recordInput(log, mask) {
  const last = log[log.length - 1];
  if (last && last[0] === mask) last[1] += 1;
  else log.push([mask, 1]);
}

/**
 * Total ticks in a log.
 * @param {Inputs} inputs
 */
export function inputTicks(inputs) {
  let ticks = 0;
  for (const [, n] of inputs) ticks += n;
  return ticks;
}

/**
 * Step `start` through every recorded tick, counting stats as the scenes do.
 * @param {import('./engine.js').State} start
 * @param {Inputs} inputs
 * @param {import('./engine.js').CourseLike} [course] the ride's own unless a test supplies one
 * @returns {{state: import('./engine.js').State, stats: import('./stats.js').RideStats}}
 */
export function playRide(start, inputs, course = rideFor(start)) {
  let state = start;
  let stats = createRideStats();
  for (const [mask, ticks] of inputs) {
    for (let i = 0; i < ticks; i += 1) {
      const out = step(state, mask, course);
      state = out.state;
      stats = addRideEvents(stats, out.events);
    }
  }
  return { state, stats };
}

/**
 * How a ride has ended, once it has settled: `'finished'` when the rider crossed the finish line,
 * `'out'` when the ride is over (last horseshoe lost, or a range ended) and the crash has played out,
 * and null while it should keep running. Waits for every arrow in flight to land, so the score is final.
 * @param {{finished: boolean, over: boolean, rider: {crash: number}, arrows: readonly unknown[]}} state
 * @returns {'finished' | 'out' | null}
 */
export function courseOutcome(state) {
  if (state.arrows.length > 0) return null;
  if (state.finished) return 'finished';
  if (state.over && state.rider.crash === 0) return 'out';
  return null;
}

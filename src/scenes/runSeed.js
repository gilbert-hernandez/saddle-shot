import { DEBUG } from '../config/index.js';
import { seedFrom } from '../util/runFlow.js';

/**
 * A run seed for a new tournament (SS-12): `?seed=` in dev builds, else a new one from the clock.
 * The engine never reads the clock; only this choice of seed does.
 */
export function runSeed() {
  return seedFrom(window.location.search, DEBUG.enabled, Date.now() >>> 0);
}

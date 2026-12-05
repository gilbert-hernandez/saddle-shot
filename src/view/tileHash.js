import { VIEW } from '../config/index.js';

/**
 * A well-mixed unsigned 32-bit hash of two integers (SS-17), for picking tile variants and animation
 * start frames: the same inputs always give the same value, and neighbors look unrelated. Integer
 * math only, so it never depends on Math.random or the clock.
 * @param {number} a
 * @param {number} b
 * @param {number} [seed]
 */
export function tileHash(a, b, seed = VIEW.hashSeed) {
  let h = (seed ^ Math.imul(a | 0, 0x85ebca6b) ^ Math.imul(b | 0, 0xc2b2ae35)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Which of `count` variants or frames to show for (a, b).
 * @param {number} a
 * @param {number} b
 * @param {number} count
 */
export const pick = (a, b, count) => (count <= 1 ? 0 : tileHash(a, b) % count);

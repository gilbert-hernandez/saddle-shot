import { RULES, SUB } from '../config/rules.js';

// The world scrolls forward on its own: each tick it moves by the rider's forward speed.

/**
 * @typedef {object} World
 * @property {number} distance how far the rider has travelled, in sub-pixels
 */

/** @returns {World} */
export function createWorld() {
  return { distance: 0 };
}

/**
 * @param {World} world
 * @param {number} speed forward speed, sub-px per tick (always above zero)
 * @returns {World}
 */
export function scrollWorld(world, speed) {
  return { distance: world.distance + speed };
}

/** The trail's edges in sub-pixels from the playfield's left edge: {left, right}. */
export function trailBounds() {
  const first = Math.floor((RULES.columns - RULES.trailColumns) / 2);
  return { left: first * RULES.tile * SUB, right: (first + RULES.trailColumns) * RULES.tile * SUB };
}

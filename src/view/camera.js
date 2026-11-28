import { SUB } from '../config/rules.js';

// Camera maths for the course view. Pure, so it can be unit-tested without Phaser.
//
// World space: x = playfield left + engine x / SUB, y = -(engine y / SUB), so riding forward is
// moving up the screen. The camera scrolls so the rider sits at an anchor height on screen.

/**
 * Exponential ease toward a target, independent of frame rate.
 * @param {number} current
 * @param {number} target
 * @param {number} dtMs time since the last frame
 * @param {number} tauMs time constant
 */
export function easeToward(current, target, dtMs, tauMs) {
  if (tauMs <= 0 || dtMs <= 0) return dtMs > 0 ? target : current;
  return target + (current - target) * Math.exp(-dtMs / tauMs);
}

/**
 * The rider's screen y for a pace.
 * @param {import('../core/rider.js').Pace} pace
 * @param {{course: {rider: object}}} layout the resolved layout (each `bottom` turned into a `y`)
 * @returns {number}
 */
export function anchorFor(pace, layout) {
  return /** @type {Record<string, {y: number}>} */ (layout.course.rider)[pace].y;
}

/**
 * The camera's scrollY that puts a rider `scrolledPx` along the course at screen height `anchorY`,
 * in whole pixels.
 * @param {number} scrolledPx engine distance in px
 * @param {number} anchorY
 */
export function cameraScrollY(scrolledPx, anchorY) {
  return Math.round(-scrolledPx - anchorY);
}

/**
 * Where an engine position (sub-px) is in world space.
 * @param {number} x0 the playfield's left edge on screen
 * @param {number} x sub-px from the playfield's left edge
 * @param {number} y sub-px along the course
 */
export function toWorld(x0, x, y) {
  return { x: x0 + x / SUB, y: -y / SUB };
}

/**
 * True when a thing of height `h` centered at world y is within the camera's view plus a margin.
 * @param {{top: number, bottom: number}} view world y range the camera shows
 */
export function inView(view, y, h, margin) {
  return y + h / 2 > view.top - margin && y - h / 2 < view.bottom + margin;
}

import { SUB, VIEW } from '../config/index.js';
import { arrowPosition } from '../core/bow.js';

// Arrow trails (SS-18): where an arrow was drawn over its last few ticks, from the same path as the
// arrow itself (its flight plus the drawn arc), so the trail follows it exactly and never reaches
// back past the spot it was fired from. Pure, so it can be tested without Phaser.

/**
 * Where the view draws an arrow `age` ticks into its flight, world px (the arc lifts it mid-flight).
 * @param {import('../core/bow.js').Arrow} arrow
 * @param {number} age
 * @param {number} x0 the playfield's left edge in world px
 */
export function drawnArrowAt(arrow, age, x0) {
  const at = arrowPosition({ ...arrow, age });
  const t = age / arrow.flight;
  return { x: x0 + at.x / SUB, y: -at.y / SUB - 4 * VIEW.arcPx * t * (1 - t) };
}

/**
 * The trail behind an arrow, newest point (the arrow) first. A point every `ticksPerSegment` ticks
 * back, up to `segments` segments, none before the release.
 * @param {import('../core/bow.js').Arrow} arrow
 * @param {number} x0
 * @param {{segments: number, ticksPerSegment: number}} [trail]
 * @returns {{x: number, y: number}[]} one more point than segments drawn
 */
export function trailPoints(arrow, x0, { segments, ticksPerSegment } = VIEW.juice.trail) {
  const points = [drawnArrowAt(arrow, arrow.age, x0)];
  for (let k = 1; k <= segments; k += 1) {
    const age = arrow.age - k * ticksPerSegment;
    if (age < 0) {
      // The last bit reaches exactly back to the release, then stops.
      if (arrow.age - (k - 1) * ticksPerSegment > 0) points.push(drawnArrowAt(arrow, 0, x0));
      break;
    }
    points.push(drawnArrowAt(arrow, age, x0));
  }
  return points;
}

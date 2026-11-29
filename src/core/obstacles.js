import { RULES, SUB } from '../config/rules.js';
import { BY_KIND } from '../courses/legend.js';
import { trailBounds } from './world.js';

// Where obstacles are and whether the rider touches them. Moving obstacles are placed by how far
// the rider is from them, not by time, so their positions need no state and replay exactly.
// Positions are sub-pixels: x from the playfield's left edge, y along the course (row r starts at
// r × 32 px, which the rider reaches when its distance is that much).

/** @typedef {import('./courseCheck.js').Placed} Placed */

/** @typedef {{left: number, right: number, bottom: number, top: number}} Box */

const TILE = RULES.tile * SUB;

/**
 * Integer division rounding toward zero, so positions mirror exactly for either direction.
 * @param {number} a
 * @param {number} b positive
 */
function div(a, b) {
  return a < 0 ? -Math.floor(-a / b) : Math.floor(a / b);
}

/** @param {number} col */
export function columnCenter(col) {
  return col * TILE + (TILE >> 1);
}

/** The center x of each trail lane, left to right. */
export function laneCenters() {
  const { left } = trailBounds();
  return Array.from({ length: RULES.trailColumns }, (_, i) => left + i * TILE + (TILE >> 1));
}

/**
 * Where an object is when the rider has come `distance`: its center x and the y its first row
 * starts at. Still objects never move.
 * @param {Placed} object
 * @param {number} distance
 * @returns {{x: number, y: number}}
 */
export function objectPosition(object, distance) {
  const { moves } = BY_KIND[object.kind];
  const x = columnCenter(object.col);
  const y = object.row * TILE;
  if (!moves) return { x, y };
  const dir = object.dir ?? 1;
  const gap = y - distance; // how far the rider is from meeting it (positive before)
  if (moves === 'cross') {
    const { num, den } = RULES.obstacles.cross[/** @type {'chicken' | 'pig'} */ (object.kind)];
    return { x: x - dir * div(gap * num, den), y };
  }
  const { cutStartRows, cutEndRows } = RULES.obstacles.rival;
  // Built courses give each rival its day's speed (SS-12); test fixtures use the default.
  const { num, den } = object.ride ?? RULES.obstacles.rival;
  const start = cutStartRows * TILE;
  const end = cutEndRows * TILE;
  let shift = 0; // how far it still has to go to reach its column
  if (gap >= start) shift = TILE;
  else if (gap > end) shift = div((gap - end) * TILE, start - end);
  return { x: x - dir * shift, y: y - div(gap * num, den) };
}

/**
 * How far the rider can be from a rival's written row, short of it (`before`) and past it (`after`),
 * while their hitboxes can overlap at that speed (sub-px). The gap between them closes at
 * (1 - num/den) of the rider's speed, so a faster rival stays alongside further past its row.
 * @param {{num: number, den: number}} [ride] the rival's speed, the default if none
 * @returns {{before: number, after: number}}
 */
export function rivalReach(ride = RULES.obstacles.rival) {
  const { num, den } = ride;
  const { rider, boxes } = RULES.obstacles;
  const ahead = (rider.front - boxes.rival.bottom) * SUB; // rival bottom inside the rider's front
  const behind = (boxes.rival.top + rider.back) * SUB; // rival top still past the rider's back
  /** @param {number} px */
  const reach = (px) => Math.floor((px * den + den - num - 1) / (den - num)); // rounded up
  return { before: reach(ahead), after: reach(behind) };
}

/**
 * An object's hitbox at a distance.
 * @param {Placed} object
 * @param {number} distance
 * @returns {Box}
 */
export function objectBox(object, distance) {
  const { halfWidth, bottom, top } =
    RULES.obstacles.boxes[/** @type {keyof typeof RULES.obstacles.boxes} */ (object.kind)];
  const { x, y } = objectPosition(object, distance);
  return { left: x - halfWidth * SUB, right: x + halfWidth * SUB, bottom: y + bottom * SUB, top: y + top * SUB };
}

/**
 * The rider's hitbox.
 * @param {number} x rider center
 * @param {number} distance
 * @returns {Box}
 */
export function riderBox(x, distance) {
  const { halfWidth, front, back } = RULES.obstacles.rider;
  return {
    left: x - halfWidth * SUB,
    right: x + halfWidth * SUB,
    bottom: distance - back * SUB,
    top: distance + front * SUB,
  };
}

/**
 * True when two boxes overlap. Boxes that only touch don't.
 * @param {Box} a
 * @param {Box} b
 */
export function overlaps(a, b) {
  return a.left < b.right && b.left < a.right && a.bottom < b.top && b.bottom < a.top;
}

/**
 * The objects whose first row is within lookRows rows of the rider's row, in course order.
 * @param {readonly Placed[]} objects sorted by row
 * @param {number} distance
 * @returns {Placed[]}
 */
export function nearby(objects, distance) {
  const row = Math.floor(distance / TILE);
  const from = row - RULES.obstacles.lookRows;
  const to = row + RULES.obstacles.lookRows;
  let lo = 0;
  let hi = objects.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (objects[mid].row < from) lo = mid + 1;
    else hi = mid;
  }
  const found = [];
  for (let i = lo; i < objects.length && objects[i].row <= to; i += 1) found.push(objects[i]);
  return found;
}

/**
 * The obstacles the rider's box overlaps, in course order.
 * @param {readonly Placed[]} objects sorted by row
 * @param {number} x rider center
 * @param {number} distance
 * @returns {Placed[]}
 */
export function touching(objects, x, distance) {
  const box = riderBox(x, distance);
  return nearby(objects, distance).filter(
    (object) => object.category === 'obstacle' && overlaps(box, objectBox(object, distance)),
  );
}

/**
 * An object's key: its tile, unique because no two objects share one. Used for pickups and targets.
 * @param {Placed} object
 */
export function tileKey(object) {
  return object.row * RULES.columns + object.col;
}

/**
 * The pickups the rider's box overlaps, in course order.
 * @param {readonly Placed[]} objects sorted by row
 * @param {number} x rider center
 * @param {number} distance
 * @returns {Placed[]}
 */
export function touchingPickups(objects, x, distance) {
  const box = riderBox(x, distance);
  return nearby(objects, distance).filter((object) => {
    if (object.category !== 'pickup') return false;
    const { halfWidth, bottom, top } = RULES.pickups[/** @type {keyof typeof RULES.pickups} */ (object.kind)].box;
    const cx = columnCenter(object.col);
    const y = object.row * TILE;
    return overlaps(box, {
      left: cx - halfWidth * SUB,
      right: cx + halfWidth * SUB,
      bottom: y + bottom * SUB,
      top: y + top * SUB,
    });
  });
}

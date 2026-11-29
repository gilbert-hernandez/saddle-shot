import { RULES, SUB } from '../config/rules.js';
import { BY_KIND } from '../courses/legend.js';
import { byRowThenCol } from './courseCheck.js';
import { columnCenter, nearby, tileKey } from './obstacles.js';

// Targets: where they are, which ring an arrow lands in, what it scores, and when an unhit target
// counts as missed. Distances are compared squared, in integers, so no square root is needed and
// ring lines are exact. Positions are sub-pixels, as in obstacles.js.
//
// Moving targets (SS-11) are placed by a clock, {tick, distance}: swinging and cart targets by the
// tick (they keep moving whatever the rider does), carried targets by the rider's distance (they
// meet the rider wherever it is). Either way the position needs no state and replays exactly.

/** @typedef {import('./courseCheck.js').Placed} Placed */

/** @typedef {{tick: number, distance: number}} Clock */

/** @typedef {import('./rider.js').Pace} Pace */

/** @typedef {keyof typeof RULES.targets.kinds} TargetKind */

const TILE = RULES.tile * SUB;

/**
 * A target kind's size, in px, and what each ring is worth.
 * @param {string} kind
 * @returns {{radius: number, deadCenter: number, value: number}}
 */
export function targetSize(kind) {
  const size = RULES.targets.kinds[/** @type {TargetKind} */ (kind)];
  if (!size) throw new Error(`Not a target kind: ${kind}`);
  return size;
}

/**
 * One full swing as integers, sin × 256 in 32 steps, so the engine never needs Math.sin (whose last
 * bits can differ between engines).
 */
export const SWING = [
  0, 50, 98, 142, 181, 213, 237, 251, 256, 251, 237, 213, 181, 142, 98, 50, 0, -50, -98, -142, -181, -213, -237, -251,
  -256, -251, -237, -213, -181, -142, -98, -50,
];

/**
 * Integer division rounding toward zero, so positions mirror exactly either side of zero.
 * @param {number} a
 * @param {number} b positive
 */
function div(a, b) {
  return a < 0 ? -Math.floor(-a / b) : Math.floor(a / b);
}

/** A cart target's full cycle in ticks: out to one end of its stretch, back to the other and home. */
export function cartCycle() {
  const { travelRows, speed } = RULES.targets.cart;
  return 2 * Math.floor((2 * travelRows * TILE) / speed);
}

/**
 * The phase range the course builder draws from for a moving target: 0..cycle-1, or 0 for a kind
 * with no phase.
 * @param {string} kind
 */
export function phaseCycle(kind) {
  const { moves } = BY_KIND[kind];
  if (moves === 'swing') return RULES.targets.swing.periodTicks;
  if (moves === 'roll') return cartCycle();
  return 0;
}

/** True for targets whose center moves. @param {Placed} object */
export function isMovingTarget(object) {
  return object.category === 'target' && BY_KIND[object.kind].moves !== null;
}

/**
 * A swinging target's offset along the course from its tile center (sub-px).
 * @param {number} tick
 * @param {number} phase
 */
export function swingOffset(tick, phase) {
  const { periodTicks, amplitudePx } = RULES.targets.swing;
  const i = Math.floor((((tick + phase) % periodTicks) * SWING.length) / periodTicks);
  return div(amplitudePx * SUB * SWING[i], 256);
}

/**
 * A cart target's offset along its column from the middle of its two rows (sub-px): a triangle wave
 * from -travelRows rows to +travelRows rows and back, at a steady speed.
 * @param {number} tick
 * @param {number} phase
 */
export function cartOffset(tick, phase) {
  const { travelRows, speed } = RULES.targets.cart;
  const cycle = cartCycle();
  const span = 2 * travelRows * TILE;
  const s = (tick + phase) % cycle;
  const u = s < cycle / 2 ? s : cycle - s;
  return -travelRows * TILE + Math.min(span, u * speed);
}

/**
 * Where a carrier's row starts when the rider has come `distance`: waiting until the rider is
 * rideRows rows short of its written row, then riding up at num/den of the rider's speed, level with
 * its row when the rider gets there, and on past it.
 * @param {number} row
 * @param {number} distance
 */
export function carrierY(row, distance) {
  const { num, den, rideRows } = RULES.targets.carried;
  const y = row * TILE;
  const gap = Math.min(y - distance, rideRows * TILE);
  return y - div(gap * num, den);
}

/**
 * A target's center. Still targets sit in the middle of their tile and ignore the clock; moving
 * targets need it.
 * @param {Placed} object
 * @param {Clock} [clock] the tick and the rider's distance
 * @returns {{x: number, y: number}}
 */
export function targetCenter(object, clock) {
  const x = columnCenter(object.col);
  const middle = object.row * TILE + (TILE >> 1);
  const { moves } = BY_KIND[object.kind];
  if (!moves || object.category !== 'target') return { x, y: middle };
  if (!clock) throw new Error(`A moving target needs a clock: ${object.kind}`);
  const phase = object.phase ?? 0;
  if (moves === 'swing') return { x, y: middle + swingOffset(clock.tick, phase) };
  if (moves === 'roll') return { x, y: object.row * TILE + TILE + cartOffset(clock.tick, phase) };
  return { x, y: carrierY(object.row, clock.distance) + (TILE >> 1) };
}

/** Moving targets per course, cached: courses are frozen, so the list never goes stale. */
const MOVING = new WeakMap();

/**
 * A course's moving targets, in course order.
 * @param {readonly Placed[]} objects sorted by row
 * @returns {Placed[]}
 */
export function movingTargets(objects) {
  let list = MOVING.get(objects);
  if (!list) {
    list = objects.filter(isMovingTarget);
    MOVING.set(objects, list);
  }
  return list;
}

/**
 * The ring an arrow lands in on a target of `kind`, from its offset to the center (sub-px). Ring
 * points run 10 (inner) to 1 (outer); 0 is a miss. A landing exactly on a ring line scores the
 * higher ring, and one on the outer edge scores 1.
 * @param {string} kind
 * @param {number} dx
 * @param {number} dy
 * @returns {{ring: number, deadCenter: boolean}}
 */
export function ringFor(kind, dx, dy) {
  const { radius, deadCenter } = targetSize(kind);
  const { rings } = RULES.targets;
  const r = radius * SUB;
  const d2 = dx * dx + dy * dy;
  // Ring band k (1 = innermost) reaches out to k × r / rings: inside when rings² × d² ≤ (k × r)².
  const scaled = rings * rings * d2;
  for (let k = 1; k <= rings; k += 1) {
    if (scaled <= k * r * (k * r)) {
      const core = deadCenter * SUB;
      return { ring: rings + 1 - k, deadCenter: d2 <= core * core };
    }
  }
  return { ring: 0, deadCenter: false };
}

/**
 * A hit's points: ring points (the ring times the kind's value) plus any dead-center bonus, times
 * the pace multiplier rounded down, then times the crowd multiplier (a whole number, so no more
 * rounding).
 * @param {number} ring 1..10
 * @param {boolean} deadCenter
 * @param {Pace} pace the pace the arrow was fired at
 * @param {number} [crowd] the crowd multiplier the arrow was fired with (SS-10)
 * @param {number} [value] what each ring of the target's kind is worth (SS-11)
 * @returns {{base: number, points: number}}
 */
export function hitPoints(ring, deadCenter, pace, crowd = 1, value = 1) {
  const base = ring * value + (deadCenter ? RULES.scoring.deadCenterBonus : 0);
  const { num, den } = RULES.scoring.pace[pace];
  return { base, points: Math.floor((base * num) / den) * crowd };
}

/**
 * The target an arrow landing at (x, y) hits, if any: the one whose center is nearest among those
 * it lands on, ties to the first in course order. Moving targets are taken where the clock puts them.
 * @param {readonly Placed[]} objects sorted by row
 * @param {number} x
 * @param {number} y
 * @param {Clock} [clock] the landing tick and the rider's distance; needed when there are moving targets
 * @returns {{target: Placed, ring: number, deadCenter: boolean, dx: number, dy: number} | null}
 */
export function targetAt(objects, x, y, clock) {
  /** @type {{target: Placed, ring: number, deadCenter: boolean, dx: number, dy: number} | null} */
  let best = null;
  let bestD2 = 0;
  /** @param {Placed} object */
  const consider = (object) => {
    const center = targetCenter(object, clock);
    const dx = x - center.x;
    const dy = y - center.y;
    const { ring, deadCenter } = ringFor(object.kind, dx, dy);
    if (ring === 0) return;
    const d2 = dx * dx + dy * dy;
    if (best === null || d2 < bestD2 || (d2 === bestD2 && byRowThenCol(object, best.target) < 0)) {
      best = { target: object, ring, deadCenter, dx, dy };
      bestD2 = d2;
    }
  };
  for (const object of nearby(objects, y)) {
    if (object.category === 'target' && !isMovingTarget(object)) consider(object);
  }
  for (const object of movingTargets(objects)) consider(object);
  return best;
}

/**
 * The rider distance past which a target counts as missed: missRows rows beyond the farthest its
 * center reaches (its tile center, the far end of its swing or its cart's stretch), or for a carrier,
 * the distance at which its center is missRows rows behind the rider.
 * @param {Placed} object
 */
export function missLine(object) {
  const { missRows, swing, cart, carried } = RULES.targets;
  const rows = missRows * TILE;
  const y = object.row * TILE;
  const { moves } = BY_KIND[object.kind];
  if (moves === 'swing') return y + (TILE >> 1) + swing.amplitudePx * SUB + rows;
  if (moves === 'roll') return y + TILE + cart.travelRows * TILE + rows;
  if (moves === 'carried') {
    // Past its row the center is y + TILE/2 + (d - y) × num/den; it is `rows` behind when
    // (d - y) × (den - num)/den = rows + TILE/2.
    const span = carried.den - carried.num;
    return y + Math.floor(((rows + (TILE >> 1)) * carried.den + span - 1) / span);
  }
  return y + (TILE >> 1) + rows;
}

/**
 * The targets whose miss line the rider passed moving from `from` to `to`: from ≤ line < to.
 * @param {readonly Placed[]} objects sorted by row
 * @param {number} from the distance before the tick
 * @param {number} to the distance after it
 * @returns {Placed[]} in course order
 */
export function targetsPassed(objects, from, to) {
  if (to <= from) return [];
  const back = RULES.targets.missRows * TILE + (TILE >> 1);
  const firstRow = Math.floor((from - back) / TILE);
  let lo = 0;
  let hi = objects.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (objects[mid].row < firstRow) lo = mid + 1;
    else hi = mid;
  }
  /** @param {Placed} object */
  const passed = (object) => {
    const line = missLine(object);
    return from <= line && line < to;
  };
  const found = [];
  for (let i = lo; i < objects.length && objects[i].row * TILE <= to - back; i += 1) {
    const object = objects[i];
    if (object.category !== 'target' || isMovingTarget(object)) continue;
    if (passed(object)) found.push(object);
  }
  const moving = movingTargets(objects).filter(passed);
  if (moving.length === 0) return found;
  return [...found, ...moving].sort(byRowThenCol);
}

/**
 * The targets neither hit nor reported missed, in course order.
 * @param {readonly Placed[]} objects sorted by row
 * @param {readonly number[]} hit keys of the targets hit
 * @param {readonly number[]} missed keys of the targets reported missed
 * @returns {Placed[]}
 */
export function unresolvedTargets(objects, hit, missed) {
  return objects.filter((o) => {
    if (o.category !== 'target') return false;
    const key = tileKey(o);
    return !hit.includes(key) && !missed.includes(key);
  });
}

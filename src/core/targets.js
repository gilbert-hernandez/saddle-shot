import { RULES, SUB } from '../config/rules.js';
import { columnCenter, nearby, tileKey } from './obstacles.js';

// Targets: where they are, which ring an arrow lands in, what it scores, and when an unhit target
// counts as missed. Distances are compared squared, in integers, so no square root is needed and
// ring lines are exact. Positions are sub-pixels, as in obstacles.js.

/** @typedef {import('./courseCheck.js').Placed} Placed */

/** @typedef {import('./rider.js').Pace} Pace */

/** @typedef {keyof typeof RULES.targets.kinds} TargetKind */

const TILE = RULES.tile * SUB;

/**
 * A target kind's size, in px.
 * @param {string} kind
 * @returns {{radius: number, deadCenter: number}}
 */
export function targetSize(kind) {
  const size = RULES.targets.kinds[/** @type {TargetKind} */ (kind)];
  if (!size) throw new Error(`Not a target kind: ${kind}`);
  return size;
}

/**
 * A target's center: the middle of its tile. Still targets never move; SS-11's moving targets will
 * take a distance here, like objectPosition.
 * @param {Placed} object
 * @returns {{x: number, y: number}}
 */
export function targetCenter(object) {
  return { x: columnCenter(object.col), y: object.row * TILE + (TILE >> 1) };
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
 * A hit's points: ring points plus any dead-center bonus, times the pace multiplier rounded down,
 * then times the crowd multiplier (a whole number, so no more rounding).
 * @param {number} ring 1..10
 * @param {boolean} deadCenter
 * @param {Pace} pace the pace the arrow was fired at
 * @param {number} [crowd] the crowd multiplier the arrow was fired with (SS-10)
 * @returns {{base: number, points: number}}
 */
export function hitPoints(ring, deadCenter, pace, crowd = 1) {
  const base = ring + (deadCenter ? RULES.scoring.deadCenterBonus : 0);
  const { num, den } = RULES.scoring.pace[pace];
  return { base, points: Math.floor((base * num) / den) * crowd };
}

/**
 * The target an arrow landing at (x, y) hits, if any: the one whose center is nearest among those
 * it lands on, ties to the first in course order.
 * @param {readonly Placed[]} objects sorted by row
 * @param {number} x
 * @param {number} y
 * @returns {{target: Placed, ring: number, deadCenter: boolean, dx: number, dy: number} | null}
 */
export function targetAt(objects, x, y) {
  /** @type {{target: Placed, ring: number, deadCenter: boolean, dx: number, dy: number} | null} */
  let best = null;
  let bestD2 = 0;
  for (const object of nearby(objects, y)) {
    if (object.category !== 'target') continue;
    const center = targetCenter(object);
    const dx = x - center.x;
    const dy = y - center.y;
    const { ring, deadCenter } = ringFor(object.kind, dx, dy);
    if (ring === 0) continue;
    const d2 = dx * dx + dy * dy;
    if (best === null || d2 < bestD2) {
      best = { target: object, ring, deadCenter, dx, dy };
      bestD2 = d2;
    }
  }
  return best;
}

/**
 * The distance past which a target counts as missed: missRows rows beyond its center.
 * @param {Placed} object
 */
export function missLine(object) {
  return targetCenter(object).y + RULES.targets.missRows * TILE;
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
  const found = [];
  for (let i = lo; i < objects.length && objects[i].row * TILE <= to - back; i += 1) {
    const object = objects[i];
    if (object.category !== 'target') continue;
    const line = missLine(object);
    if (from <= line && line < to) found.push(object);
  }
  return found;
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

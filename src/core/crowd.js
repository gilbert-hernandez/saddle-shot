import { RULES, SUB } from '../config/rules.js';
import { nearby, tileKey } from './obstacles.js';
import { targetCenter } from './targets.js';

// The Crowd (SS-10): the meter that inner-ring hits build and mistakes drop, the crowd multiplier it
// sets, penalty objects and the Royal Volley. Pure functions of plain integer data; the engine calls
// them where hits and crashes already happen. Missed targets leave the meter alone.

/** @typedef {import('./courseCheck.js').Placed} Placed */

/**
 * @typedef {object} Crowd
 * @property {number} meter 0..RULES.crowd.full
 * @property {boolean} volley a Royal Volley is ready
 * @property {number} peak the highest multiplier reached this run
 */

/** @typedef {'hit' | 'crash' | 'penalty' | 'volley'} CrowdReason */

/**
 * @typedef {{type: 'crowdChanged', tick: number, from: number, to: number, multiplier: number, reason: CrowdReason}
 *   | {type: 'volleyReady', tick: number}} CrowdEvent
 */

/** @typedef {keyof typeof RULES.crowd.penalties} PenaltyKind */

/** @returns {Crowd} */
export function createCrowd() {
  return { meter: 0, volley: false, peak: 1 };
}

/**
 * The crowd multiplier for a meter value: 1 + meter / levelEvery, rounded down, at most maxLevel.
 * @param {number} meter
 */
export function crowdLevel(meter) {
  const { levelEvery, maxLevel } = RULES.crowd;
  return Math.min(maxLevel, 1 + Math.floor(meter / levelEvery));
}

/**
 * Move the meter by `delta`, kept within 0..full. Reports `crowdChanged` only when the meter moves,
 * keeps the peak multiplier, and calls a Royal Volley (`volleyReady`) when the meter rises to full
 * while none is ready.
 * @param {Crowd} crowd
 * @param {number} delta
 * @param {CrowdReason} reason
 * @param {number} tick
 * @param {{push: (event: CrowdEvent) => unknown}} events where crowd events are added
 * @returns {Crowd}
 */
export function applyCrowd(crowd, delta, reason, tick, events) {
  const { full } = RULES.crowd;
  const from = crowd.meter;
  const to = Math.max(0, Math.min(full, from + delta));
  if (to === from) return crowd;
  const multiplier = crowdLevel(to);
  events.push({ type: 'crowdChanged', tick, from, to, multiplier, reason });
  const callVolley = to === full && !crowd.volley;
  if (callVolley) events.push({ type: 'volleyReady', tick });
  return {
    meter: to,
    volley: crowd.volley || callVolley,
    peak: Math.max(crowd.peak, multiplier),
  };
}

/**
 * Firing a Royal Volley: the volley is spent and the meter falls to meterAfter (never rises to it).
 * @param {Crowd} crowd
 * @param {number} tick
 * @param {{push: (event: CrowdEvent) => unknown}} events where crowd events are added
 * @returns {Crowd}
 */
export function spendVolley(crowd, tick, events) {
  const spent = { ...crowd, volley: false };
  return applyCrowd(spent, Math.min(0, RULES.crowd.volley.meterAfter - crowd.meter), 'volley', tick, events);
}

/**
 * A penalty kind's rules.
 * @param {string} kind
 */
export function penaltyRules(kind) {
  const rules = RULES.crowd.penalties[/** @type {PenaltyKind} */ (kind)];
  if (!rules) throw new Error(`Not a penalty kind: ${kind}`);
  return rules;
}

/**
 * The penalty object an arrow landing at (x, y) hits, if any: the one whose center is nearest among
 * those whose circle holds the spot (edge included), ties to the first in course order.
 * @param {readonly Placed[]} objects sorted by row
 * @param {number} x
 * @param {number} y
 * @returns {{object: Placed, key: number} | null}
 */
export function penaltyAt(objects, x, y) {
  /** @type {Placed | null} */
  let best = null;
  let bestD2 = 0;
  for (const object of nearby(objects, y)) {
    if (object.category !== 'penalty') continue;
    const center = targetCenter(object);
    const dx = x - center.x;
    const dy = y - center.y;
    const d2 = dx * dx + dy * dy;
    const r = penaltyRules(object.kind).radius * SUB;
    if (d2 > r * r) continue;
    if (best === null || d2 < bestD2) {
      best = object;
      bestD2 = d2;
    }
  }
  return best && { object: best, key: tileKey(best) };
}

/**
 * The three arrows of a Royal Volley: one landing spreadPx behind the aimed arrow, the aimed arrow,
 * and one spreadPx ahead, all otherwise the same.
 * @template {{toY: number}} A
 * @param {A} arrow
 * @returns {A[]}
 */
export function volleyArrows(arrow) {
  const spread = RULES.crowd.volley.spreadPx * SUB;
  return [{ ...arrow, toY: arrow.toY - spread }, arrow, { ...arrow, toY: arrow.toY + spread }];
}

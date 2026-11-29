import { RULES, SUB } from '../config/rules.js';
import { volleyArrows } from './crowd.js';
import { INPUT, pressed } from './input.js';
import { nextInt } from './rng.js';

// The bow: drawing, releasing, arrows in flight and landing. Pure functions of plain integer data.
// An arrow is stored by where it was fired from and where it will land, worked out at release, so
// its flight needs no per-tick physics and its landing spot is exact.

/** -1 = left, 1 = right. @typedef {-1 | 1} Side */

/**
 * @typedef {object} Bow
 * @property {-1 | 0 | 1} side the side being drawn (0 = idle)
 * @property {number} draw ticks the current draw has been held
 * @property {number} reload ticks left before a new draw can start
 */

/**
 * @typedef {object} Arrow
 * @property {Side} side
 * @property {number} fromX where it was fired from, sub-px
 * @property {number} fromY
 * @property {number} toX where it lands, sub-px
 * @property {number} toY
 * @property {number} age ticks flown
 * @property {number} flight ticks from release to landing
 * @property {import('./rider.js').Pace} pace the rider's pace at release, for scoring
 * @property {number} crowd the crowd multiplier at release, for scoring (SS-10)
 */

/**
 * @typedef {{type: 'drawStarted', tick: number, side: SideName}
 *   | {type: 'fired', tick: number, side: SideName, range: number, quiver: number, volley: boolean}
 *   | {type: 'drawCancelled', tick: number, side: SideName}
 *   | {type: 'dryDraw', tick: number, side: SideName}
 *   | {type: 'arrowLanded', tick: number, side: SideName, x: number, y: number, offField: boolean}} BowEvent
 */

/** @typedef {'left' | 'right'} SideName */

/** @param {number} side -1 or 1 */
export function sideName(side) {
  return /** @type {SideName} */ (side < 0 ? 'left' : 'right');
}

/** Integer ceiling of a / b for a ≥ 0, b > 0. */
function ceilDiv(a, b) {
  return Math.floor((a + b - 1) / b);
}

/** The most ticks a draw counts: enough to reach the wobble cap. */
export const MAX_DRAW =
  RULES.bow.fullDrawTicks + ceilDiv(RULES.bow.wobble.max * RULES.bow.wobble.den, RULES.bow.wobble.num);

/** @returns {Bow} */
export function createBow() {
  return { side: 0, draw: 0, reload: 0 };
}

/**
 * Sideways range for a draw held `draw` ticks, in sub-px: minRange at the minimum draw, rising
 * linearly to maxRange at full draw and staying there.
 * @param {number} draw
 */
export function drawRange(draw) {
  const { minDrawTicks, fullDrawTicks, minRange, maxRange } = RULES.bow;
  const s = Math.max(minDrawTicks, Math.min(draw, fullDrawTicks));
  const px =
    minRange * SUB + Math.floor(((maxRange - minRange) * SUB * (s - minDrawTicks)) / (fullDrawTicks - minDrawTicks));
  return px;
}

/**
 * How far the aim wobbles for a draw held `draw` ticks, in px (0 at or before full draw).
 * @param {number} draw
 */
export function wobbleAmount(draw) {
  const { fullDrawTicks, wobble } = RULES.bow;
  if (draw <= fullDrawTicks) return 0;
  return Math.min(wobble.max, Math.floor(((draw - fullDrawTicks) * wobble.num) / wobble.den));
}

/**
 * Where a release with these values would land before any wobble, and the wobble for the draw (px).
 * buildArrow starts from this spot, so a clean release lands exactly here.
 * @param {{side: Side, x: number, y: number, speed: number, draw: number}} shot
 *   x and y: the rider's position; speed: its forward speed (sub-px per tick)
 * @returns {{x: number, y: number, flight: number, range: number, wobble: number}}
 */
export function aimFor({ side, x, y, speed, draw }) {
  const range = drawRange(draw);
  const flight = Math.max(1, ceilDiv(range, RULES.bow.arrowSpeed));
  return { x: x + side * range, y: y + speed * flight, flight, range, wobble: wobbleAmount(draw) };
}

/**
 * The aim of the draw in progress, from the rider's current position and speed, or null when the
 * bow is idle or the rider is crashing. Reads the state only.
 * @param {{bow: Bow, rider: import('./rider.js').Rider, world: {distance: number}}} state
 */
export function aimOf({ bow, rider, world }) {
  if (bow.side === 0 || rider.crash > 0) return null;
  const side = /** @type {Side} */ (bow.side);
  return { side, ...aimFor({ side, x: rider.x, y: world.distance, speed: rider.speed, draw: bow.draw }) };
}

/**
 * The arrow fired by a release. Wobble shifts the landing spot sideways, then forward, by amounts
 * drawn from the run RNG; with no wobble nothing is drawn.
 * @param {{side: Side, x: number, y: number, speed: number, pace: import('./rider.js').Pace, crowd?: number, draw: number, rng: number}} shot
 *   x and y: the rider's position; speed and pace: its forward speed and pace at release; crowd: the
 *   crowd multiplier at release (1 when left out)
 * @returns {{arrow: Arrow, rng: number, range: number}}
 */
export function buildArrow({ side, x, y, speed, pace, crowd = 1, draw, rng }) {
  const aim = aimFor({ side, x, y, speed, draw });
  if (aim.wobble === 0) {
    const arrow = { side, fromX: x, fromY: y, toX: aim.x, toY: aim.y, age: 0, flight: aim.flight, pace, crowd };
    return { arrow, rng, range: aim.range };
  }
  const amp = aim.wobble * SUB;
  const a = nextInt(rng, 2 * amp + 1);
  const b = nextInt(a.rng, 2 * amp + 1);
  const toX = aim.x + a.value - amp;
  const flight = Math.max(1, ceilDiv(Math.abs(toX - x), RULES.bow.arrowSpeed));
  const toY = y + speed * flight + b.value - amp;
  return { arrow: { side, fromX: x, fromY: y, toX, toY, age: 0, flight, pace, crowd }, rng: b.rng, range: aim.range };
}

/**
 * Where an arrow is now, interpolated between its endpoints.
 * @param {Arrow} arrow
 * @returns {{x: number, y: number}}
 */
export function arrowPosition({ fromX, fromY, toX, toY, age, flight }) {
  const t = Math.min(age, flight);
  return {
    x: fromX + Math.floor(((toX - fromX) * t) / flight),
    y: fromY + Math.floor(((toY - fromY) * t) / flight),
  };
}

/** True when a landing spot is off the playfield. @param {number} x sub-px */
export function isOffField(x) {
  return x < 0 || x >= RULES.columns * RULES.tile * SUB;
}

/**
 * Advance every arrow one tick; those that reach their flight time land and leave the list.
 * `landed` holds them in the same order as their arrowLanded events.
 * @param {Arrow[]} arrows
 * @param {number} tick
 * @returns {{arrows: Arrow[], landed: Arrow[], events: BowEvent[]}}
 */
export function advanceArrows(arrows, tick) {
  if (arrows.length === 0) return { arrows, landed: [], events: [] };
  /** @type {BowEvent[]} */
  const events = [];
  /** @type {Arrow[]} */
  const flying = [];
  /** @type {Arrow[]} */
  const landed = [];
  for (const arrow of arrows) {
    const age = arrow.age + 1;
    if (age >= arrow.flight) {
      events.push({
        type: 'arrowLanded',
        tick,
        side: sideName(arrow.side),
        x: arrow.toX,
        y: arrow.toY,
        offField: isOffField(arrow.toX),
      });
      landed.push(arrow);
    } else {
      flying.push({ ...arrow, age });
    }
  }
  return { arrows: flying, landed, events };
}

/**
 * End a draw in progress without firing (a crash). Idle bows are returned as they are.
 * @param {Bow} bow
 * @param {number} tick
 * @returns {{bow: Bow, events: BowEvent[]}}
 */
export function cancelDraw(bow, tick) {
  if (bow.side === 0) return { bow, events: [] };
  return {
    bow: { ...bow, side: 0, draw: 0 },
    events: [{ type: 'drawCancelled', tick, side: sideName(bow.side) }],
  };
}

/** @param {number} side */
function bitFor(side) {
  return side < 0 ? INPUT.DRAW_LEFT : INPUT.DRAW_RIGHT;
}

/**
 * One tick of the bow, after the rider has moved. A draw starts when exactly one draw bit is held
 * while the bow is idle and the quiver isn't empty, and that bit was just pressed or the reload
 * ended this tick. Letting go of the drawing side's bit fires (or cancels a draw too short). With
 * `volley` set, a release that fires sends the three arrows of a Royal Volley for one from the
 * quiver; `fired.volley` says so, and the caller spends the volley.
 * @param {{bow: Bow, quiver: number, arrows: Arrow[], rng: number}} bowState
 * @param {{held: number, input: number, reloadEnded: boolean, x: number, y: number, speed: number, pace: import('./rider.js').Pace, crowd?: number, volley?: boolean, tick: number}} ctx
 * @returns {{bow: Bow, quiver: number, arrows: Arrow[], rng: number, events: BowEvent[]}}
 */
export function updateBow(bowState, { held, input, reloadEnded, x, y, speed, pace, crowd = 1, volley = false, tick }) {
  const { bow } = bowState;
  /** @type {BowEvent[]} */
  const events = [];

  if (bow.side !== 0) {
    if ((input & bitFor(bow.side)) !== 0) {
      const draw = Math.min(MAX_DRAW, bow.draw + 1);
      return { ...bowState, bow: draw === bow.draw ? bow : { ...bow, draw }, events };
    }
    const side = /** @type {Side} */ (bow.side);
    if (bow.draw < RULES.bow.minDrawTicks) {
      events.push({ type: 'drawCancelled', tick, side: sideName(side) });
      return { ...bowState, bow: { ...bow, side: 0, draw: 0 }, events };
    }
    const shot = buildArrow({ side, x, y, speed, pace, crowd, draw: bow.draw, rng: bowState.rng });
    const quiver = bowState.quiver - 1;
    events.push({ type: 'fired', tick, side: sideName(side), range: shot.range, quiver, volley });
    const fired = volley ? volleyArrows(shot.arrow) : [shot.arrow];
    return {
      bow: { side: 0, draw: 0, reload: RULES.bow.reloadTicks },
      quiver,
      arrows: [...bowState.arrows, ...fired],
      rng: shot.rng,
      events,
    };
  }

  if (bow.reload > 0) return { ...bowState, events };
  const left = (input & INPUT.DRAW_LEFT) !== 0;
  const right = (input & INPUT.DRAW_RIGHT) !== 0;
  if (left === right) return { ...bowState, events };
  const side = left ? -1 : 1;
  const edge = pressed(held, input, bitFor(side));
  if (!edge && !reloadEnded) return { ...bowState, events };
  if (bowState.quiver === 0) {
    if (edge) events.push({ type: 'dryDraw', tick, side: sideName(side) });
    return { ...bowState, events };
  }
  events.push({ type: 'drawStarted', tick, side: sideName(side) });
  return { ...bowState, bow: { ...bow, side, draw: 1 }, events };
}

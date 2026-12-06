import { RULES, SUB } from '../config/rules.js';
import { BY_KIND } from '../courses/index.js';
import { aimFor } from '../core/bow.js';
import { INPUT, step } from '../core/engine.js';
import { columnCenter, laneCenters, objectPosition, tileKey } from '../core/obstacles.js';
import { targetAt, targetCenter } from '../core/targets.js';

// A deliberately simple test rider for whole-course tests (SS-9). It reads the course ahead: it
// keeps to a free trail column, steers around blocking obstacles, jumps the jumpable ones, and
// starts a draw toward a verge target on the tick that will put the shot on it, and lets go when the
// aim lands on it. It treats moving
// obstacles as if they stood where they are now, and reacts late, so it crashes now and then. It
// leads moving targets (SS-11): it lets go when the aim lands where the target will be on the
// landing tick.
// Not a balancing bot, but `npm run sim` (SS-12) rides it over many seeds to see how the days compare.
// It lives in src/sim/ so tests, the sim and `npm run record` share it; the game never imports it.
// It rides at Trot unless told a pace (SS-13: the sim rides Bonus Ranges at Canter to beat the clock).
//
// SS-18: `skill: 'player'` is the balancing bot `npm run sim` rides. It shoots the same way, but
// rides like a careful player: it forecasts its own plan (a trail column to keep to, and whether to
// jump now) with the engine itself a short way ahead, and when that plan would crash it tries the
// other columns, with and without a jump, and takes the first that rides clear (or the one that
// crashes latest). Moving obstacles are where the engine will have them. The forecast uses only
// steering and jumping, never the run's RNG, and its result is thrown away: the bot only ever
// presses keys, so its rides are ordinary runs. The test bot's path below is untouched by it.

const TILE = RULES.tile * SUB;
/** How many rows ahead it looks for obstacles. */
const LOOK_ROWS = 4;
/** It presses jump when a jumpable obstacle is this close ahead (sub-px). */
const JUMP_LEAD = 20 * SUB;
/** It lets go of a draw that has gone this far past full draw without lining up. */
const GIVE_UP = RULES.bow.fullDrawTicks + 30;
/** It aims only at targets at most this many rows ahead. */
const TARGET_ROWS = 8;

/**
 * The balancing bot's forecast: how many ticks a plan must ride clear (a jump and its cooldown and a
 * little more, so it can plan again after landing), and how often a plan that rides clear is
 * re-checked.
 */
export const PLAYER = {
  lookTicks: RULES.jump.airTicks + RULES.jump.cooldownTicks + 6,
  // Like a player, not a machine (calibrated against playtests in SS-18): it looks at its plan again
  // only every reactTicks ticks, so it notices trouble late, the more so the faster it rides; and it
  // presses a jump it has decided on 0..jumpSlop ticks late, picked from the seed and tick; and when
  // it first looks at a plan that would crash, lapsePct times in 100 it doesn't notice until its next
  // look (once it has noticed, it stays alert until a plan rides clear). While it draws the bow it
  // watches its aim, not the trail: it doesn't look at its plan unless it is already alert.
  // Its shots slip too: it lets go of a draw 0..aimSlop ticks after the aim lands on the target.
  reactTicks: 20,
  jumpSlop: 18,
  lapsePct: 75,
  aimSlop: 1,
};

/** @typedef {{col: number, jump: boolean}} Plan a trail column to keep to, and whether to jump now */
/**
 * @typedef {{plan?: Plan, checkAt?: number, jumpAt?: number, alert?: boolean, releaseAt?: number}} Memory
 *   what the balancing bot carries from tick to tick
 */

/**
 * @param {import('../core/engine.js').State} state
 * @param {{objects: readonly import('../core/courseCheck.js').Placed[]}} course
 * @param {{pace?: import('../core/rider.js').Pace, skill?: 'test' | 'player', memory?: Memory}} [options]
 *   the pace to spur up to (Trot by default); the bot (the test bot by default, or the balancing
 *   bot, SS-18); for the balancing bot, an object it keeps its plan in for the ride (without one it
 *   plans afresh every tick, which rides the same but slower)
 * @returns {number} the input mask for the next tick
 */
export function autopilot(state, course, { pace = 'trot', skill = 'test', memory = {} } = {}) {
  if (state.rider.crash > 0 || state.over || state.finished) return 0;
  // The balancing bot forecasts with the engine, which takes the course's own (mutable) type.
  const ride = /** @type {import('../core/engine.js').CourseLike} */ (/** @type {unknown} */ (course));
  return skill === 'player' ? playerBot(state, ride, pace, memory) : testBot(state, course, pace);
}

/**
 * The test bot (SS-9): reads four rows ahead, treats moving obstacles as standing still.
 * @param {import('../core/engine.js').State} state
 * @param {{objects: readonly import('../core/courseCheck.js').Placed[]}} course
 * @param {import('../core/rider.js').Pace} pace
 */
function testBot(state, course, pace) {
  const { rider, world, held } = state;
  const distance = world.distance;
  const col = Math.floor(rider.x / TILE);
  const ahead = course.objects.filter(
    (o) => o.row * TILE + TILE > distance && o.row * TILE < distance + LOOK_ROWS * TILE,
  );
  const columnOf = (o) => (BY_KIND[o.kind].moves ? Math.floor(objectPosition(o, distance).x / TILE) : o.col);
  const blockedIn = (c) => ahead.some((o) => BY_KIND[o.kind].blocks && columnOf(o) === c);

  let mask = 0;

  // Pace: spur up to the asked pace. Spur acts on the press, so let go between.
  if (RULES.paces.indexOf(rider.pace) < RULES.paces.indexOf(pace) && (held & INPUT.SPUR) === 0) mask |= INPUT.SPUR;

  // Steer: stay in this column unless something blocks it, then head for the nearest free one.
  const lanes = laneCenters();
  const cols = lanes.map((x) => Math.floor(x / TILE));
  let goal = col;
  if (blockedIn(col)) {
    const free = cols.filter((c) => !blockedIn(c)).sort((a, b) => Math.abs(a - col) - Math.abs(b - col));
    if (free.length > 0) goal = free[0];
  }
  const goalX = columnCenter(goal);
  if (goalX < rider.x - 4 * SUB) mask |= INPUT.STEER_LEFT;
  else if (goalX > rider.x + 4 * SUB) mask |= INPUT.STEER_RIGHT;

  // Jump: a jumpable obstacle in this column just ahead. Jump acts on the press, so let go between.
  const hurdle = ahead.some((o) => {
    const { jump, blocks } = BY_KIND[o.kind];
    const gap = o.row * TILE - distance;
    return jump && !blocks && columnOf(o) === col && gap >= 0 && gap <= JUMP_LEAD;
  });
  if (hurdle && rider.air === 0 && (held & INPUT.JUMP) === 0) mask |= INPUT.JUMP;

  return mask | shoot(state, course);
}

/**
 * Spur up to `pace`. Spur acts on the press, so let go between.
 * @param {import('../core/engine.js').State} state
 * @param {import('../core/rider.js').Pace} pace
 */
function spur({ rider, held }, pace) {
  const short = RULES.paces.indexOf(rider.pace) < RULES.paces.indexOf(pace);
  return short && (held & INPUT.SPUR) === 0 ? INPUT.SPUR : 0;
}

/**
 * Steer towards a column's center, letting go within 4 px of it.
 * @param {import('../core/engine.js').State} state
 * @param {number} col
 */
function steerTo(state, col) {
  const goalX = columnCenter(col);
  if (goalX < state.rider.x - 4 * SUB) return INPUT.STEER_LEFT;
  if (goalX > state.rider.x + 4 * SUB) return INPUT.STEER_RIGHT;
  return 0;
}

/**
 * The tick, counted from now, the rider would crash on if it kept to `plan` (steering and jumping
 * only), or Infinity if it rides clear for PLAYER.lookTicks.
 * @param {import('../core/engine.js').State} state
 * @param {import('../core/engine.js').CourseLike} course
 * @param {Plan} plan
 */
function crashTick(state, course, plan) {
  let s = state;
  for (let i = 0; i < PLAYER.lookTicks; i += 1) {
    const jump = plan.jump && i === 0 && (s.held & INPUT.JUMP) === 0 ? INPUT.JUMP : 0;
    const out = step(s, steerTo(s, plan.col) | jump, course);
    if (out.events.some((e) => e.type === 'crashed')) return i;
    s = out.state;
    if (s.finished || s.over) return Infinity;
  }
  return Infinity;
}

/**
 * The plan to ride now: the current one while it rides clear, otherwise the first of the trail
 * columns (nearest first), each without then with a jump, that rides clear, or the one that crashes
 * latest.
 * @param {import('../core/engine.js').State} state
 * @param {import('../core/engine.js').CourseLike} course
 * @param {Memory} memory
 */
function planFor(state, course, memory) {
  const col = Math.floor(state.rider.x / TILE);
  const current = memory.plan ?? { col, jump: false };
  if (memory.checkAt !== undefined && state.tick < memory.checkAt) return current;
  if (state.bow.side !== 0 && !memory.alert) return current;
  const clear = crashTick(state, course, current) === Infinity;
  if (clear || (!memory.alert && mix(state.seed, ~state.tick) % 100 < PLAYER.lapsePct)) {
    if (clear) memory.alert = false;
    memory.checkAt = state.tick + PLAYER.reactTicks;
    return current;
  }
  memory.alert = true;
  const cols = laneCenters()
    .map((x) => Math.floor(x / TILE))
    .sort((a, b) => Math.abs(a - col) - Math.abs(b - col));
  let best = current;
  let bestTick = -1;
  for (const c of cols) {
    for (const jump of [false, true]) {
      const plan = { col: c, jump };
      const tick = crashTick(state, course, plan);
      if (tick === Infinity) {
        memory.checkAt = state.tick + PLAYER.reactTicks;
        return plan;
      }
      if (tick > bestTick) [best, bestTick] = [plan, tick];
    }
  }
  // Nothing rides clear: look again next tick. Wait in this column while the crash is still a few
  // ticks off (a jump may ride clear soon); only then take the plan that crashes latest.
  memory.checkAt = state.tick;
  const waiting = { col: current.col, jump: false };
  return crashTick(state, course, waiting) > 2 ? waiting : best;
}

/**
 * The balancing bot (SS-18).
 * @param {import('../core/engine.js').State} state
 * @param {import('../core/engine.js').CourseLike} course
 * @param {import('../core/rider.js').Pace} pace
 * @param {Memory} memory
 */
function playerBot(state, course, pace, memory) {
  const plan = planFor(state, course, memory);
  memory.plan = plan;
  let mask = spur(state, pace) | steerTo(state, plan.col);
  if (plan.jump) {
    // Decided: pressed a little late, as a player would.
    memory.jumpAt ??= state.tick + (mix(state.seed, state.tick) % (PLAYER.jumpSlop + 1));
    if (state.tick >= memory.jumpAt && (state.held & INPUT.JUMP) === 0) {
      mask |= INPUT.JUMP;
      // A jump is pressed once; the plan goes on in its column.
      memory.plan = { col: plan.col, jump: false };
      memory.jumpAt = undefined;
    }
  }
  return mask | slipShot(state, shoot(state, course), memory);
}

/**
 * The balancing bot's shot: the test bot's, but let go 0..aimSlop ticks late.
 * @param {import('../core/engine.js').State} state
 * @param {number} shot the test bot's draw bits for this tick
 * @param {Memory} memory
 */
function slipShot({ bow, tick, seed }, shot, memory) {
  if (bow.side === 0) {
    memory.releaseAt = undefined;
    return shot;
  }
  const drawBit = bow.side < 0 ? INPUT.DRAW_LEFT : INPUT.DRAW_RIGHT;
  if ((shot & drawBit) !== 0) return shot;
  // The test bot lets go now: hold on a little longer.
  memory.releaseAt ??= tick + (mix(seed, tick ^ 0x5bd1e995) % (PLAYER.aimSlop + 1));
  return tick < memory.releaseAt ? shot | drawBit : shot;
}

/**
 * A small unsigned hash of two integers, for the bot's slips (never the run's RNG).
 * @param {number} a
 * @param {number} b
 */
function mix(a, b) {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  return (h ^ (h >>> 13)) >>> 0;
}

/**
 * Keep drawing until the aim lands on a target, or start a draw on the tick that will (SS-9).
 * @param {import('../core/engine.js').State} state
 * @param {{objects: readonly import('../core/courseCheck.js').Placed[]}} course
 */
function shoot(state, course) {
  const { rider, world, bow, held } = state;
  const distance = world.distance;
  let mask = 0;
  if (bow.side !== 0) {
    const side = /** @type {-1 | 1} */ (bow.side);
    const aim = aimFor({ side, x: rider.x, y: distance, speed: rider.speed, draw: bow.draw });
    const landing = { tick: state.tick + aim.flight, distance: distance + rider.speed * aim.flight };
    const onTarget = targetAt(course.objects, aim.x, aim.y, landing) !== null;
    const keepDrawing = bow.draw < RULES.bow.minDrawTicks || (!onTarget && bow.draw < GIVE_UP);
    if (keepDrawing) mask |= side < 0 ? INPUT.DRAW_LEFT : INPUT.DRAW_RIGHT;
  } else if (bow.reload === 0 && state.quiver > 0 && (held & (INPUT.DRAW_LEFT | INPUT.DRAW_RIGHT)) === 0) {
    const shot = shotNow(state, course);
    if (shot) mask |= shot < 0 ? INPUT.DRAW_LEFT : INPUT.DRAW_RIGHT;
  }
  return mask;
}

/**
 * The clock moving targets are placed by, now.
 * @param {import('../core/engine.js').State} state
 */
function clockOf(state) {
  return { tick: state.tick, distance: state.world.distance };
}

/**
 * The side to start drawing on now, if a draw started this tick and let go when its range reaches
 * an unsettled target would land on it (where a moving target will be by then), or 0.
 * @param {import('../core/engine.js').State} state
 * @param {{objects: readonly import('../core/courseCheck.js').Placed[]}} course
 * @returns {number}
 */
function shotNow(state, course) {
  const { rider, world } = state;
  const distance = world.distance;
  const { minDrawTicks, fullDrawTicks } = RULES.bow;
  // Objects are sorted by row; a carrier can be a few rows short of its row, or well past it.
  const { objects } = course;
  const fromRow = Math.floor(distance / TILE) - 2 * TARGET_ROWS;
  let i = 0;
  for (let step = 1 << 16; step > 0; step >>= 1) {
    if (i + step <= objects.length && objects[i + step - 1].row < fromRow) i += step;
  }
  for (; i < objects.length; i += 1) {
    const o = objects[i];
    if (o.row * TILE > distance + 2 * TARGET_ROWS * TILE) break;
    if (o.category !== 'target') continue;
    const key = tileKey(o);
    if (state.targetsHit.includes(key) || state.targetsMissed.includes(key)) continue;
    const now = targetCenter(o, clockOf(state));
    const ahead = now.y - distance;
    if (ahead < 0 || ahead > TARGET_ROWS * TILE) continue;
    const side = now.x < rider.x ? -1 : 1;
    for (let draw = minDrawTicks; draw <= fullDrawTicks; draw += 1) {
      const y = distance + rider.speed * draw;
      const aim = aimFor({ side, x: rider.x, y, speed: rider.speed, draw });
      const landing = { tick: state.tick + draw + aim.flight, distance: y + rider.speed * aim.flight };
      if (targetAt(course.objects, aim.x, aim.y, landing)?.target === o) return side;
    }
  }
  return 0;
}

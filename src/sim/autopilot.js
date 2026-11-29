import { RULES, SUB } from '../config/rules.js';
import { BY_KIND } from '../courses/index.js';
import { aimFor } from '../core/bow.js';
import { INPUT } from '../core/engine.js';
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
 * @param {import('../core/engine.js').State} state
 * @param {{objects: readonly import('../core/courseCheck.js').Placed[]}} course
 * @param {{pace?: import('../core/rider.js').Pace}} [options] the pace to spur up to, Trot by default
 * @returns {number} the input mask for the next tick
 */
export function autopilot(state, course, { pace = 'trot' } = {}) {
  const { rider, world, bow, held } = state;
  if (rider.crash > 0 || state.over || state.finished) return 0;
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

  // Shoot.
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

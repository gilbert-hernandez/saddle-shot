import { RULES, SUB } from '../../src/config/rules.js';
import { BY_KIND } from '../../src/courses/index.js';
import { aimFor } from '../../src/core/bow.js';
import { INPUT } from '../../src/core/engine.js';
import { columnCenter, laneCenters, objectPosition, tileKey } from '../../src/core/obstacles.js';
import { targetAt, targetCenter } from '../../src/core/targets.js';

// A deliberately simple test rider for whole-course tests (SS-9). It reads the course ahead: it
// keeps to a free trail column, steers around blocking obstacles, jumps the jumpable ones, and
// draws toward the next verge target, letting go when the aim lands on it. It treats moving
// obstacles as if they stood where they are now, and reacts late, so it crashes now and then.
// Not a balancing bot: that's `npm run sim` (SS-12).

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
 * @param {import('../../src/core/engine.js').State} state
 * @param {{objects: readonly import('../../src/core/courseCheck.js').Placed[]}} course
 * @returns {number} the input mask for the next tick
 */
export function autopilot(state, course) {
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
    const onTarget = targetAt(course.objects, aim.x, aim.y) !== null;
    const keepDrawing = bow.draw < RULES.bow.minDrawTicks || (!onTarget && bow.draw < GIVE_UP);
    if (keepDrawing) mask |= side < 0 ? INPUT.DRAW_LEFT : INPUT.DRAW_RIGHT;
  } else if (bow.reload === 0 && state.quiver > 0 && (held & (INPUT.DRAW_LEFT | INPUT.DRAW_RIGHT)) === 0) {
    const next = nextTarget(state, course);
    if (next) mask |= targetCenter(next).x < rider.x ? INPUT.DRAW_LEFT : INPUT.DRAW_RIGHT;
  }
  return mask;
}

/**
 * The nearest target ahead that hasn't been hit or missed, within reach.
 * @param {import('../../src/core/engine.js').State} state
 * @param {{objects: readonly import('../../src/core/courseCheck.js').Placed[]}} course
 */
function nextTarget(state, course) {
  const distance = state.world.distance;
  return (
    course.objects.find((o) => {
      if (o.category !== 'target') return false;
      const key = tileKey(o);
      if (state.targetsHit.includes(key) || state.targetsMissed.includes(key)) return false;
      const ahead = targetCenter(o).y - distance;
      return ahead > 2 * TILE && ahead < TARGET_ROWS * TILE;
    }) ?? null
  );
}

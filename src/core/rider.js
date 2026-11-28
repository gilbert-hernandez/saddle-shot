import { RULES, SUB } from '../config/rules.js';
import { trailBounds } from './world.js';

// The rider: steering across the trail, pace, and jumping. Pure functions of the rider state.

/** @typedef {'trot' | 'canter' | 'gallop'} Pace */

/**
 * @typedef {object} Rider
 * @property {number} x center, sub-px from the playfield's left edge
 * @property {number} vx sideways speed, sub-px per tick (negative = left)
 * @property {Pace} pace
 * @property {number} speed forward speed, sub-px per tick; eases toward the pace's speed
 * @property {number} air ticks left in the air (0 = on the ground)
 * @property {number} height height above the ground, sub-px (0 on the ground)
 * @property {number} cooldown ticks left before the rider can jump again
 * @property {number} crash ticks left in a crash (0 = riding)
 * @property {number} safe ticks left of invulnerability after respawning
 */

/** The x range the rider's center may use: inside the trail by half the horse's width. */
export function steerBounds() {
  const { left, right } = trailBounds();
  const half = RULES.rider.halfWidth * SUB;
  return { min: left + half, max: right - half };
}

/** @returns {Rider} a rider standing in the middle of the trail, at Trot */
export function createRider() {
  const { min, max } = steerBounds();
  return {
    x: (min + max) >> 1,
    vx: 0,
    pace: /** @type {Pace} */ (RULES.paces[0]),
    speed: RULES.paceSpeeds[0],
    air: 0,
    height: 0,
    cooldown: 0,
    crash: 0,
    safe: 0,
  };
}

/**
 * Accelerate while a direction is held, slow to a stop when released, stay inside the trail.
 * @param {Rider} rider
 * @param {number} dir -1, 0 or 1
 * @returns {Rider}
 */
export function steer(rider, dir) {
  const { acceleration, friction, maxSpeed } = RULES.steer;
  let vx = rider.vx;
  if (dir !== 0) {
    vx = Math.max(-maxSpeed, Math.min(maxSpeed, vx + dir * acceleration));
  } else if (vx > 0) {
    vx = Math.max(0, vx - friction);
  } else if (vx < 0) {
    vx = Math.min(0, vx + friction);
  }
  const { min, max } = steerBounds();
  let x = rider.x + vx;
  if (x <= min || x >= max) {
    x = Math.max(min, Math.min(max, x));
    vx = 0;
  }
  return { ...rider, x, vx };
}

/**
 * Move `steps` paces faster (positive) or slower (negative), within Trot..Gallop.
 * @param {Rider} rider
 * @param {number} steps
 * @returns {Rider}
 */
export function changePace(rider, steps) {
  const index = RULES.paces.indexOf(rider.pace);
  const next = Math.max(0, Math.min(RULES.paces.length - 1, index + steps));
  return next === index ? rider : { ...rider, pace: /** @type {Pace} */ (RULES.paces[next]) };
}

/**
 * Move the forward speed toward the pace's speed by the easing amount.
 * @param {Rider} rider
 * @returns {Rider}
 */
export function easeSpeed(rider) {
  const target = RULES.paceSpeeds[RULES.paces.indexOf(rider.pace)];
  const step = RULES.paceEasing;
  const speed = rider.speed < target ? Math.min(target, rider.speed + step) : Math.max(target, rider.speed - step);
  return speed === rider.speed ? rider : { ...rider, speed };
}

/**
 * Height for a jump with `air` ticks left: an integer arc, above zero on every airborne tick and
 * zero on the ground.
 * @param {number} air
 */
export function jumpHeight(air) {
  if (air <= 0) return 0;
  const span = RULES.jump.airTicks + 1;
  const t = span - air; // 1 on take-off .. airTicks on the last airborne tick
  return Math.floor((4 * RULES.jump.peakHeight * SUB * t * (span - t)) / (span * span));
}

/**
 * Advance the jump timers, then start a jump if asked and allowed.
 * @param {Rider} rider
 * @param {boolean} jumpPressed
 * @returns {{rider: Rider, jumped: boolean, landed: boolean}}
 */
export function updateJump(rider, jumpPressed) {
  let { air, cooldown } = rider;
  let landed = false;
  if (air > 0) {
    air -= 1;
    if (air === 0) {
      landed = true;
      cooldown = RULES.jump.cooldownTicks;
    }
  } else if (cooldown > 0) {
    cooldown -= 1;
  }
  const jumped = jumpPressed && air === 0 && cooldown === 0 && !landed;
  if (jumped) air = RULES.jump.airTicks;
  if (air === rider.air && cooldown === rider.cooldown) return { rider, jumped, landed };
  return { rider: { ...rider, air, cooldown, height: jumpHeight(air) }, jumped, landed };
}

/**
 * The rider after a crash ends: in the middle of its nearest lane, at Trot, not moving sideways or
 * jumping, and invulnerable for a while.
 * @param {Rider} rider
 * @param {number[]} lanes lane centers, sub-px
 * @returns {Rider}
 */
export function respawnRider(rider, lanes) {
  let x = lanes[0];
  for (const lane of lanes) if (Math.abs(lane - rider.x) < Math.abs(x - rider.x)) x = lane;
  return {
    ...createRider(),
    x,
    safe: RULES.crash.safeTicks,
  };
}

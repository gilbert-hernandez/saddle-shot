import { RULES_VERSION } from '../config/rules.js';
import { INPUT, pressed, steerDirection } from './input.js';
import { changePace, createRider, easeSpeed, steer, updateJump } from './rider.js';
import { seedRng } from './rng.js';
import { createWorld, scrollWorld } from './world.js';

// The rules engine: createState(seed) starts a run, step(state, input) advances it one 60 Hz tick.
// State is plain JSON data, all integers, so it can be copied, compared and replayed. step never
// changes the state it is given.

export { INPUT } from './input.js';
export { RULES_VERSION } from '../config/rules.js';

/**
 * @typedef {object} State
 * @property {number} rulesVersion the rules this run was created with
 * @property {number} tick ticks run so far
 * @property {number} rng seeded RNG state
 * @property {number} held last tick's input mask, for press edges
 * @property {import('./rider.js').Rider} rider
 * @property {import('./world.js').World} world
 */

/**
 * What happened in a tick, for rendering. Events aren't part of the state. `tick` is the tick
 * being run: the state's tick before the step.
 * @typedef {{type: 'paceChanged', tick: number, from: import('./rider.js').Pace, to: import('./rider.js').Pace}
 *   | {type: 'jumped', tick: number}
 *   | {type: 'landed', tick: number}} Event
 */

/**
 * @param {number} seed unsigned 32-bit integer
 * @returns {State}
 */
export function createState(seed) {
  return {
    rulesVersion: RULES_VERSION,
    tick: 0,
    rng: seedRng(seed),
    held: 0,
    rider: createRider(),
    world: createWorld(),
  };
}

/**
 * Run one tick. Order: press edges → pace → speed easing → steering → jump → scroll.
 * @param {State} state
 * @param {number} input this tick's mask (INPUT bits)
 * @returns {{state: State, events: Event[]}}
 */
export function step(state, input) {
  /** @type {Event[]} */
  const events = [];
  const { tick, held } = state;

  const paceSteps = (pressed(held, input, INPUT.SPUR) ? 1 : 0) - (pressed(held, input, INPUT.REIN) ? 1 : 0);
  let rider = changePace(state.rider, paceSteps);
  if (rider.pace !== state.rider.pace)
    events.push({ type: 'paceChanged', tick, from: state.rider.pace, to: rider.pace });
  rider = easeSpeed(rider);
  rider = steer(rider, steerDirection(input));

  const jump = updateJump(rider, pressed(held, input, INPUT.JUMP));
  rider = jump.rider;
  if (jump.landed) events.push({ type: 'landed', tick });
  if (jump.jumped) events.push({ type: 'jumped', tick });

  const world = scrollWorld(state.world, rider.speed);
  return { state: { ...state, tick: tick + 1, held: input, rider, world }, events };
}

/**
 * A 32-bit FNV-1a hash of the state, to compare runs across machines.
 * @param {State} state
 * @returns {number}
 */
export function fingerprint(state) {
  const text = JSON.stringify(state);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return hash;
}

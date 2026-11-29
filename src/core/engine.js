import { RULES, RULES_VERSION, SUB } from '../config/rules.js';
import { BY_KIND } from '../courses/legend.js';
import { advanceArrows, cancelDraw, createBow, updateBow } from './bow.js';
import { courseFor, finishLine, rangeFor } from './course.js';
import { applyCrowd, createCrowd, crowdLevel, penaltyAt, penaltyRules, spendVolley } from './crowd.js';
import { hashJson } from './hash.js';
import { INPUT, pressed, steerDirection } from './input.js';
import { laneCenters, tileKey, touching, touchingPickups } from './obstacles.js';
import { changePace, createRider, easeSpeed, respawnRider, steer, updateJump } from './rider.js';
import { seedRng } from './rng.js';
import { hitPoints, targetAt, targetSize, targetsPassed, unresolvedTargets } from './targets.js';
import { createWorld, scrollWorld } from './world.js';

// The rules engine: createState(seed, day) starts a run, step(state, input) advances it one 60 Hz
// tick. A run is a day's course, or with {range: true} that day's Bonus Range (SS-13): a range ends on
// a crash (no horseshoe lost), its finish line or its clock. State is plain JSON data, all integers, so it can be copied, compared and replayed. step
// never changes the state it is given. The course isn't in the state: it is rebuilt (and cached)
// from the day and seed.

export { INPUT } from './input.js';
export { RULES_VERSION } from '../config/rules.js';

/**
 * @typedef {object} State
 * @property {number} rulesVersion the rules this run was created with
 * @property {number} seed the run seed
 * @property {number} day 1..7, the course being ridden
 * @property {true} [range] set on a Bonus Range run (SS-13); course runs don't have the field, so their
 *   fingerprints are what they were
 * @property {true} [timeUp] set once a range's time has run out (SS-13)
 * @property {number} tick ticks run so far
 * @property {number} rng seeded RNG state
 * @property {number} held last tick's input mask, for press edges
 * @property {number} horseshoes lives left
 * @property {boolean} over true once the last horseshoe is lost
 * @property {boolean} finished true once the rider reaches the finish line
 * @property {number} quiver arrows left
 * @property {import('./bow.js').Bow} bow
 * @property {import('./bow.js').Arrow[]} arrows arrows in flight, oldest first
 * @property {number[]} picked keys of the pickups collected, ascending (see tileKey)
 * @property {number} score points scored so far
 * @property {number[]} targetsHit keys of the targets hit at least once, ascending
 * @property {number[]} targetsMissed keys of the targets passed without a hit, ascending
 * @property {import('./crowd.js').Crowd} crowd the crowd meter, Royal Volley and peak multiplier
 * @property {import('./rider.js').Rider} rider
 * @property {import('./world.js').World} world
 */

/** @typedef {Pick<import('./course.js').Course, 'objects'> & {length?: number}} CourseLike */

/**
 * What happened in a tick, for rendering. Events aren't part of the state. `tick` is the tick
 * being run: the state's tick before the step.
 * @typedef {{type: 'paceChanged', tick: number, from: import('./rider.js').Pace, to: import('./rider.js').Pace}
 *   | {type: 'jumped', tick: number}
 *   | {type: 'landed', tick: number}
 *   | {type: 'enteredMud', tick: number}
 *   | {type: 'crashed', tick: number, kind: string, horseshoes: number}
 *   | {type: 'respawned', tick: number}
 *   | {type: 'outOfHorseshoes', tick: number}
 *   | {type: 'finished', tick: number}
 *   | {type: 'timeUp', tick: number}
 *   | {type: 'pickedUp', tick: number, kind: string, quiver: number}
 *   | TargetHit
 *   | {type: 'targetMissed', tick: number, kind: string, key: number}
 *   | PenaltyHit
 *   | import('./crowd.js').CrowdEvent
 *   | import('./bow.js').BowEvent} Event
 */

/**
 * An arrow landing on a target. `base` is ring points (ring × the kind's value) plus any dead-center bonus; `points` is that
 * times the pace multiplier (rounded down) times `crowd`, the crowd multiplier the arrow was fired
 * with. x, y is the landing spot and dx, dy its offset from the target's center (sub-px), for the
 * hit mark.
 * @typedef {{type: 'targetHit', tick: number, kind: string, key: number, ring: number,
 *   deadCenter: boolean, crowd: number, base: number, points: number, x: number, y: number, dx: number, dy: number}} TargetHit
 */

/**
 * An arrow landing on a penalty object (and on no target). `points` is what the score actually lost:
 * the kind's cost, or less when the score was lower.
 * @typedef {{type: 'penaltyHit', tick: number, kind: string, key: number, points: number, x: number, y: number}} PenaltyHit
 */

/** Mixed into a range run's RNG so it never draws what its day's course draws (SS-13). */
const RANGE_SALT = 0x27d4eb2f;

/**
 * Start a run of Day `day` on `seed`. A tournament (SS-12) passes the horseshoes it carries. The
 * run's random draws start from the seed mixed with the day: Day 1 starts from the seed itself, so
 * every day of one seed draws differently (the course builder mixes the day in its own way).
 * `range: true` starts that day's Bonus Range instead (SS-13), with its own draws.
 * @param {number} seed unsigned 32-bit integer
 * @param {number} [day] 1..7
 * @param {{horseshoes?: number, range?: boolean}} [options] horseshoes 1..RULES.horseshoes.max, the
 *   starting number by default
 * @returns {State}
 */
export function createState(seed, day = 1, { horseshoes = RULES.horseshoes.start, range = false } = {}) {
  seedRng(seed);
  (range ? rangeFor : courseFor)(day, seed); // checks the day and warms the cache
  if (!Number.isInteger(horseshoes) || horseshoes < 1 || horseshoes > RULES.horseshoes.max) {
    throw new Error(`Horseshoes must be an integer from 1 to ${RULES.horseshoes.max}, got ${String(horseshoes)}`);
  }
  const dayRng = (seed ^ Math.imul(day - 1, 0x85ebca6b)) >>> 0;
  const rng = range ? (dayRng ^ RANGE_SALT) >>> 0 : dayRng;
  return {
    rulesVersion: RULES_VERSION,
    seed,
    day,
    ...(range ? { range: /** @type {true} */ (true) } : {}),
    tick: 0,
    rng,
    held: 0,
    horseshoes,
    over: false,
    finished: false,
    quiver: RULES.quiver.start,
    bow: createBow(),
    arrows: [],
    picked: [],
    score: 0,
    targetsHit: [],
    targetsMissed: [],
    crowd: createCrowd(),
    rider: createRider(),
    world: createWorld(),
  };
}

/**
 * True when the rider is on the ground over mud.
 * @param {CourseLike} course
 * @param {import('./rider.js').Rider} rider
 * @param {number} distance
 */
function onMud(course, rider, distance) {
  return rider.air === 0 && touching(course.objects, rider.x, distance).some((o) => o.kind === 'mud');
}

/**
 * Collect the pickups the rider touches that it hasn't collected before, while the quiver has room.
 * @param {CourseLike} course
 * @param {{quiver: number, picked: number[]}} held
 * @param {number} x
 * @param {number} distance
 * @param {number} tick
 * @param {Event[]} events
 */
function collectPickups(course, { quiver, picked }, x, distance, tick, events) {
  for (const object of touchingPickups(course.objects, x, distance)) {
    const key = tileKey(object);
    if (quiver >= RULES.quiver.max || picked.includes(key)) continue;
    const { arrows } = RULES.pickups[/** @type {keyof typeof RULES.pickups} */ (object.kind)];
    quiver = Math.min(RULES.quiver.max, quiver + arrows);
    picked = [...picked, key].sort((a, b) => a - b);
    events.push({ type: 'pickedUp', tick, kind: object.kind, quiver });
  }
  return { quiver, picked };
}

/**
 * Insert `key` into a sorted list, returning a new list.
 * @param {number[]} list
 * @param {number} key
 */
function insertSorted(list, key) {
  return [...list, key].sort((a, b) => a - b);
}

/**
 * Score arrows that just landed, in landing order. Each hit's targetHit or penaltyHit follows its
 * arrowLanded, and any crowd change it causes follows that.
 * @param {CourseLike} course
 * @param {{score: number, targetsHit: number[], crowd: import('./crowd.js').Crowd, world: import('./world.js').World}} scored
 * @param {import('./bow.js').Arrow[]} landed
 * @param {import('./bow.js').BowEvent[]} landings the arrowLanded events, one per landed arrow
 * @param {Event[]} events
 */
function scoreLandings(course, { score, targetsHit, crowd, world }, landed, landings, events) {
  for (let i = 0; i < landed.length; i += 1) {
    const arrow = landed[i];
    const landing = landings[i];
    const { tick } = landing;
    events.push(landing);
    // Moving targets are where they are on the landing tick, with the rider where it started it.
    const hit = targetAt(course.objects, arrow.toX, arrow.toY, { tick, distance: world.distance });
    if (!hit) {
      const struck = penaltyAt(course.objects, arrow.toX, arrow.toY);
      if (!struck) continue;
      const rules = penaltyRules(struck.object.kind);
      const points = Math.min(score, rules.points);
      score -= points;
      events.push({
        type: 'penaltyHit',
        tick,
        kind: struck.object.kind,
        key: struck.key,
        points,
        x: arrow.toX,
        y: arrow.toY,
      });
      crowd = applyCrowd(crowd, -rules.drop, 'penalty', tick, events);
      continue;
    }
    const { target, ring, deadCenter, dx, dy } = hit;
    const key = tileKey(target);
    const { base, points } = hitPoints(ring, deadCenter, arrow.pace, arrow.crowd, targetSize(target.kind).value);
    score += points;
    if (!targetsHit.includes(key)) targetsHit = insertSorted(targetsHit, key);
    events.push({
      type: 'targetHit',
      tick,
      kind: target.kind,
      key,
      ring,
      deadCenter,
      crowd: arrow.crowd,
      base,
      points,
      x: arrow.toX,
      y: arrow.toY,
      dx,
      dy,
    });
    if (ring >= RULES.crowd.innerRing) crowd = applyCrowd(crowd, 1, 'hit', tick, events);
  }
  return { score, targetsHit, crowd };
}

/**
 * Report the unhit targets whose miss line the rider passed this tick, once each.
 * @param {CourseLike} course
 * @param {{targetsHit: number[], targetsMissed: number[]}} held
 * @param {number} from
 * @param {number} to
 * @param {number} tick
 * @param {Event[]} events
 */
function collectMisses(course, { targetsHit, targetsMissed }, from, to, tick, events) {
  for (const target of targetsPassed(course.objects, from, to)) {
    const key = tileKey(target);
    if (targetsHit.includes(key) || targetsMissed.includes(key)) continue;
    targetsMissed = insertSorted(targetsMissed, key);
    events.push({ type: 'targetMissed', tick, kind: target.kind, key });
  }
  return targetsMissed;
}

/**
 * Once a finished course has nothing left in flight, every target not yet hit or missed counts as
 * missed, in course order. Returns the new missed list.
 * @param {CourseLike} course
 * @param {number[]} targetsHit
 * @param {number[]} targetsMissed
 * @param {number} tick
 * @param {Event[]} events
 */
function missLeftovers(course, targetsHit, targetsMissed, tick, events) {
  for (const target of unresolvedTargets(course.objects, targetsHit, targetsMissed)) {
    const key = tileKey(target);
    targetsMissed = insertSorted(targetsMissed, key);
    events.push({ type: 'targetMissed', tick, kind: target.kind, key });
  }
  return targetsMissed;
}

/**
 * Run one tick. Crowd changes happen where their causes do (hits, penalty hits, crashes, a Royal
 * Volley fired). Order: arrows land and score → (finished, or a range over, nothing in flight: leftover
 * targets missed) → reload → (crash, over or finished: timers only) → (range out of time: timeUp) → press edges → pace → speed easing → steering → jump →
 * scroll → mud → missed targets → finish line → collisions → pickups → bow.
 * @param {State} state
 * @param {number} input this tick's mask (INPUT bits)
 * @param {CourseLike} [course] the course to ride; the run's own unless a test supplies one
 * @returns {{state: State, events: Event[]}}
 */
export function step(state, input, course = rideFor(state)) {
  /** @type {Event[]} */
  const events = [];
  const { tick, held } = state;

  // Arrows fly every tick, even during a crash or after the run is over, and score where they land.
  const flight = advanceArrows(state.arrows, tick);
  const scored = scoreLandings(course, state, flight.landed, flight.events, events);
  let { targetsMissed } = state;
  let { crowd } = scored;
  // A range that ended early (crash or time up, SS-13) settles its targets like a finished course.
  const ended = state.finished || (state.range === true && state.over);
  if (ended && flight.arrows.length === 0) {
    targetsMissed = missLeftovers(course, scored.targetsHit, targetsMissed, tick, events);
  }
  const reload = Math.max(0, state.bow.reload - 1);
  const reloadEnded = state.bow.reload === 1;
  const next = {
    ...state,
    tick: tick + 1,
    held: input,
    arrows: flight.arrows,
    score: scored.score,
    targetsHit: scored.targetsHit,
    targetsMissed,
    crowd,
    bow: reload === state.bow.reload ? state.bow : { ...state.bow, reload },
  };

  // A crash freezes everything; input is ignored but still remembered, so no press edge fires after.
  if (state.rider.crash > 0) {
    const crash = state.rider.crash - 1;
    if (crash > 0 || state.over) return { state: { ...next, rider: { ...state.rider, crash } }, events };
    const tileSub = RULES.tile * SUB;
    const back = state.world.distance - RULES.crash.respawnRows * tileSub;
    const distance = Math.max(0, Math.floor(back / tileSub) * tileSub);
    events.push({ type: 'respawned', tick });
    return {
      state: { ...next, rider: respawnRider(state.rider, laneCenters()), world: { ...state.world, distance } },
      events,
    };
  }
  if (state.over || state.finished) return { state: next, events };

  // A range's clock (SS-13): once it has run out the range is over, as at a finish line but not
  // finished. A draw in progress is put away; arrows in flight still land and score.
  if (state.range && tick >= RULES.range.timeTicks) {
    const cancelled = cancelDraw(next.bow, tick);
    events.push(...cancelled.events);
    events.push({ type: 'timeUp', tick });
    const rider = { ...state.rider, vx: 0, air: 0, height: 0, cooldown: 0 };
    if (next.arrows.length === 0) {
      targetsMissed = missLeftovers(course, next.targetsHit, targetsMissed, tick, events);
    }
    return {
      state: { ...next, bow: cancelled.bow, over: true, timeUp: /** @type {true} */ (true), rider, targetsMissed },
      events,
    };
  }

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
  const { distance } = world;

  // Mud caps the speed the next tick scrolls by.
  if (onMud(course, rider, distance)) {
    if (rider.speed > RULES.mud.speed) rider = { ...rider, speed: RULES.mud.speed };
    if (!onMud(course, state.rider, state.world.distance)) events.push({ type: 'enteredMud', tick });
  }
  targetsMissed = collectMisses(course, next, state.world.distance, distance, tick, events);

  // The finish line ends the run: a draw in progress is put away and nothing else happens this tick.
  if (distance >= finishLine(course)) {
    const cancelled = cancelDraw(next.bow, tick);
    events.push(...cancelled.events);
    events.push({ type: 'finished', tick });
    // The rider comes to rest on the line: on the ground, not drifting sideways.
    rider = { ...rider, vx: 0, air: 0, height: 0, cooldown: 0 };
    if (next.arrows.length === 0) {
      targetsMissed = missLeftovers(course, next.targetsHit, targetsMissed, tick, events);
    }
    return { state: { ...next, bow: cancelled.bow, finished: true, rider, world, targetsMissed, crowd }, events };
  }

  // Collisions. Invulnerability lasts its ticks and then until the rider is clear.
  const solid = touching(course.objects, rider.x, distance).filter((o) => {
    const { blocks, jump: jumpable } = BY_KIND[o.kind];
    return blocks || jumpable;
  });
  if (rider.safe > 0) {
    const safe = rider.safe > 1 || solid.length === 0 ? rider.safe - 1 : 1;
    if (safe !== rider.safe) rider = { ...rider, safe };
  } else {
    const hit = solid.find((o) => BY_KIND[o.kind].blocks || rider.air === 0);
    if (hit) {
      // In a range (SS-13) a crash ends the run and costs no horseshoe.
      const horseshoes = state.range ? state.horseshoes : state.horseshoes - 1;
      rider = { ...rider, vx: 0, air: 0, height: 0, cooldown: 0, crash: RULES.crash.ticks };
      // A crash ends a draw in progress; the arrow stays in the quiver.
      const cancelled = cancelDraw(next.bow, tick);
      events.push(...cancelled.events);
      events.push({ type: 'crashed', tick, kind: hit.kind, horseshoes });
      crowd = applyCrowd(crowd, -RULES.crowd.drops.crash, 'crash', tick, events);
      const over = state.range === true || horseshoes === 0;
      if (horseshoes === 0) events.push({ type: 'outOfHorseshoes', tick });
      return { state: { ...next, bow: cancelled.bow, horseshoes, over, rider, world, targetsMissed, crowd }, events };
    }
  }

  const pickups = collectPickups(course, next, rider.x, distance, tick, events);
  const shot = updateBow(
    { bow: next.bow, quiver: pickups.quiver, arrows: next.arrows, rng: next.rng },
    {
      held,
      input,
      reloadEnded,
      x: rider.x,
      y: distance,
      speed: rider.speed,
      pace: rider.pace,
      crowd: crowdLevel(crowd.meter),
      volley: crowd.volley,
      tick,
    },
  );
  events.push(...shot.events);
  // Firing a Royal Volley spends it; the meter's drop follows the fired event.
  if (shot.events.some((e) => e.type === 'fired' && e.volley)) crowd = spendVolley(crowd, tick, events);
  const { bow, quiver, arrows, rng } = shot;
  return {
    state: { ...next, picked: pickups.picked, bow, quiver, arrows, rng, rider, world, targetsMissed, crowd },
    events,
  };
}

/**
 * The course a run rides: its day's course, or for a range run its day's range.
 * @param {Pick<State, 'day' | 'seed' | 'range'>} state
 */
export function rideFor(state) {
  return state.range ? rangeFor(state.day, state.seed) : courseFor(state.day, state.seed);
}

/**
 * A 32-bit FNV-1a hash of the state, to compare runs across machines.
 * @param {State} state
 * @returns {number}
 */
export function fingerprint(state) {
  return hashJson(state);
}

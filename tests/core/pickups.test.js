import { describe, expect, it } from 'vitest';
import { RULES, SUB } from '../../src/config/rules.js';
import { INPUT, createState, step } from '../../src/core/engine.js';
import { pickupKey, touchingPickups } from '../../src/core/obstacles.js';
import { fixtureCourse, run } from './helpers.js';

// Arrow bundle pickups on fixture courses. Fixtures start 10 rows in; the rider starts in the
// middle lane (column 6), so a bundle written in column 6 is in its path.

const TILE = 32 * SUB;
const BUNDLE = RULES.pickups.arrowBundle.arrows;
const bundle = fixtureCourse(['.....a.....']);

/** A fresh state with `quiver` arrows. */
const withQuiver = (quiver) => ({ ...createState(1), quiver });

/** @param {any[]} events */
const pickups = (events) => events.filter((e) => e.type === 'pickedUp');

describe('arrow bundle pickups', () => {
  it('finds a bundle only when the rider box overlaps it', () => {
    const [object] = bundle.objects;
    const x = 176 * SUB;
    expect(touchingPickups(bundle.objects, x, object.row * TILE + 16 * SUB)).toEqual([object]);
    expect(touchingPickups(bundle.objects, x, object.row * TILE - 2 * TILE)).toEqual([]);
    expect(touchingPickups(bundle.objects, 144 * SUB, object.row * TILE + 16 * SUB)).toEqual([]);
    expect(pickupKey(object)).toBe(object.row * RULES.columns + object.col);
  });

  it('adds the bundle size to the quiver', () => {
    const { state, events } = run(withQuiver(3), 0, 400, bundle);
    expect(pickups(events)).toEqual([
      expect.objectContaining({ type: 'pickedUp', kind: 'arrowBundle', quiver: 3 + BUNDLE }),
    ]);
    expect(state.quiver).toBe(3 + BUNDLE);
    expect(state.picked).toEqual([pickupKey(bundle.objects[0])]);
  });

  it('caps the quiver at 12', () => {
    expect(run(withQuiver(10), 0, 400, bundle).state.quiver).toBe(12);
  });

  it('leaves a bundle alone with a full quiver', () => {
    const { state, events } = run(createState(1), 0, 400, bundle);
    expect(pickups(events)).toEqual([]);
    expect(state.picked).toEqual([]);
  });

  it('collects each bundle once, even after respawning behind it', () => {
    // A bundle, then a barrel a row later in the same lane: collect, crash, respawn behind it.
    const course = fixtureCourse(['.....b.....', '...........', '.....a.....']);
    const { state, events } = run(withQuiver(2), 0, 600, course);
    expect(events.some((e) => e.type === 'respawned')).toBe(true);
    expect(pickups(events)).toHaveLength(1);
    expect(state.quiver).toBe(2 + BUNDLE);
  });

  it('can still collect a bundle passed with a full quiver, after firing and respawning', () => {
    const course = fixtureCourse(['.....b.....', '...........', '.....a.....']);
    let state = createState(1);
    const events = [];
    // Ride past the bundle with a full quiver until the crash.
    while (!events.some((e) => e.type === 'crashed')) {
      const out = step(state, 0, course);
      state = out.state;
      events.push(...out.events);
    }
    expect(pickups(events)).toEqual([]);
    // Wait out the crash, fire once on the way back past the bundle, then ride on.
    const after = run(state, 0, RULES.crash.ticks, course).state;
    const fired = run(run(after, INPUT.DRAW_LEFT, 10, course).state, 0, 300, course);
    expect(pickups(fired.events)).toHaveLength(1);
    expect(fired.state.quiver).toBe(12);
  });

  it('collects a bundle in the air', () => {
    const [object] = bundle.objects;
    let state = withQuiver(4);
    // Ride to just short of the bundle, then jump over it.
    while (state.world.distance < object.row * TILE - 40 * SUB) state = step(state, 0, bundle).state;
    state = step(state, INPUT.JUMP, bundle).state;
    let airAtPickup = -1;
    for (let i = 0; i < 30 && airAtPickup < 0; i += 1) {
      const out = step(state, 0, bundle);
      state = out.state;
      if (pickups(out.events).length > 0) airAtPickup = state.rider.air;
    }
    expect(airAtPickup).toBeGreaterThan(0);
  });

  it("doesn't collect during a crash", () => {
    const [object] = bundle.objects;
    let state = withQuiver(4);
    while (state.world.distance < object.row * TILE) state = step(state, 0, bundle).state;
    const crashing = { ...state, quiver: 4, picked: [], rider: { ...state.rider, crash: 10 } };
    expect(pickups(run(crashing, 0, 9, bundle).events)).toEqual([]);
  });
});

import { parseSegment } from '../../src/core/courseCheck.js';
import { step } from '../../src/core/engine.js';

/** Deep-freeze an object so any write to it throws. */
export function deepFreeze(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

/** Every number anywhere in `value`. */
export function numbersIn(value, out = []) {
  if (typeof value === 'number') out.push(value);
  else if (value && typeof value === 'object') for (const child of Object.values(value)) numbersIn(child, out);
  return out;
}

/** A course with nothing on it, for tests that ride open ground. */
export function emptyCourse() {
  return { objects: [] };
}

/**
 * A course from inline ASCII rows (top line first, as in segments), starting at `offset` rows from
 * the course start so the rider has a run-up. `dirs` gives each moving object's direction in
 * course order (default 1).
 * @param {string[]} rows
 * @param {{offset?: number, dirs?: number[]}} [options]
 */
export function fixtureCourse(rows, { offset = 10, dirs = [] } = {}) {
  const { objects } = parseSegment({ id: 'fixture', tier: 1, rows });
  let moving = 0;
  return {
    objects: objects.map((o) => {
      const placed = { ...o, row: o.row + offset };
      return ['chicken', 'pig', 'rival'].includes(o.kind) ? { ...placed, dir: dirs[moving++] ?? 1 } : placed;
    }),
  };
}

/**
 * Step `state` with `input` for `ticks` ticks, on open ground unless a course is given.
 * @returns {{state: import('../../src/core/engine.js').State, events: import('../../src/core/engine.js').Event[]}}
 */
export function run(state, input, ticks, course = emptyCourse()) {
  const events = [];
  for (let i = 0; i < ticks; i += 1) {
    const out = step(state, input, course);
    state = out.state;
    events.push(...out.events);
  }
  return { state, events };
}

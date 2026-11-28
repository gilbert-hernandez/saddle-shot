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

/**
 * Step `state` with `input` for `ticks` ticks.
 * @returns {{state: import('../../src/core/engine.js').State, events: import('../../src/core/engine.js').Event[]}}
 */
export function run(state, input, ticks) {
  const events = [];
  for (let i = 0; i < ticks; i += 1) {
    const out = step(state, input);
    state = out.state;
    events.push(...out.events);
  }
  return { state, events };
}

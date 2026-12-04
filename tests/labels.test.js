import { describe, expect, it } from 'vitest';
import { RULES } from '../src/config/rules.js';
import { INPUT, createState, step } from '../src/core/engine.js';
import { drawReadout, popupLines } from '../src/view/labels.js';
import { emptyCourse } from './core/helpers.js';

const { fullDrawTicks } = RULES.bow;

/** The state after holding `mask` until the bow has counted `draw` ticks. */
function drawn(mask, draw) {
  let state = createState(1);
  const course = emptyCourse();
  for (let i = 0; i < 1000 && state.bow.draw < draw; i += 1) state = step(state, mask, course).state;
  expect(state.bow.draw).toBe(draw);
  return state;
}

describe('drawReadout', () => {
  it('shows no side and an empty meter with no draw', () => {
    expect(drawReadout(createState(1))).toEqual({ side: null, share: 0 });
  });

  it('fills with the draw on the side being drawn', () => {
    expect(drawReadout(drawn(INPUT.DRAW_LEFT, fullDrawTicks / 2))).toEqual({ side: 'L', share: 0.5 });
    expect(drawReadout(drawn(INPUT.DRAW_RIGHT, fullDrawTicks))).toEqual({ side: 'R', share: 1 });
  });

  it('stays full past full draw', () => {
    expect(drawReadout(drawn(INPUT.DRAW_RIGHT, fullDrawTicks + 10))).toEqual({ side: 'R', share: 1 });
  });

  it('is empty while the rider crashes', () => {
    const state = drawn(INPUT.DRAW_LEFT, 10);
    expect(drawReadout({ ...state, rider: { ...state.rider, crash: 5 } })).toEqual({ side: null, share: 0 });
  });
});

describe('popupLines', () => {
  const hit = { points: 6, ring: 6, crowd: 1, deadCenter: false };

  it('shows the points and the ring, with no multiplier at ×1', () => {
    expect(popupLines(hit)).toEqual(['+6', 'RING 6']);
  });

  it('adds the crowd multiplier above ×1', () => {
    expect(popupLines({ ...hit, points: 36, ring: 8, crowd: 3 })).toEqual(['+36', 'RING 8 ×3']);
  });

  it('adds DEAD CENTER under the ring', () => {
    expect(popupLines({ points: 30, ring: 10, crowd: 2, deadCenter: true })).toEqual([
      '+30',
      'RING 10 ×2',
      'DEAD CENTER',
    ]);
  });
});

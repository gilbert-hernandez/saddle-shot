import { RULES } from '../config/rules.js';
import { aimOf } from '../core/bow.js';

// Pure helpers for what the view shows (SS-15): no Phaser, so they are unit-tested. The scenes and
// view pieces only place what these return.

/**
 * What a draw meter shows: the side being drawn and the draw strength, 0..1, full at full draw.
 * With no draw in progress, or while the rider crashes (whenever there is no aim), no side and 0.
 * The HUD's meter and the one above the rider both read this, so they always agree.
 * @param {import('../core/engine.js').State} state
 * @returns {{side: 'L' | 'R' | null, share: number}}
 */
export function drawReadout(state) {
  if (aimOf(state) === null) return { side: null, share: 0 };
  const { draw, side } = state.bow;
  return { side: side < 0 ? 'L' : 'R', share: Math.min(draw, RULES.bow.fullDrawTicks) / RULES.bow.fullDrawTicks };
}

/**
 * The lines a target hit's popup floats: the points, the ring with the crowd multiplier the arrow
 * was fired at (left out at ×1), and DEAD CENTER when it applies.
 * @param {{points: number, ring: number, crowd: number, deadCenter: boolean}} hit a `targetHit` event
 * @returns {string[]}
 */
export function popupLines({ points, ring, crowd, deadCenter }) {
  const lines = [`+${points}`, crowd > 1 ? `RING ${ring} ×${crowd}` : `RING ${ring}`];
  if (deadCenter) lines.push('DEAD CENTER');
  return lines;
}

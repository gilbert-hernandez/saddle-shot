// The per-tick input mask: one integer whose bits are what the player holds this tick. Keyboard,
// touch and replays all produce the same masks.

export const INPUT = {
  STEER_LEFT: 1,
  STEER_RIGHT: 2,
  SPUR: 4,
  REIN: 8,
  DRAW_LEFT: 16, // held: draw the bow on the left; let go to fire (SS-6)
  DRAW_RIGHT: 32, // held: draw the bow on the right; let go to fire
  JUMP: 64,
};

/**
 * True on the tick a bit turns on.
 * @param {number} prev last tick's mask
 * @param {number} now this tick's mask
 * @param {number} bit
 */
export function pressed(prev, now, bit) {
  return (now & bit) !== 0 && (prev & bit) === 0;
}

/**
 * Sideways steering direction: -1 left, 1 right, 0 for neither or both.
 * @param {number} mask
 */
export function steerDirection(mask) {
  return ((mask & INPUT.STEER_RIGHT) !== 0 ? 1 : 0) - ((mask & INPUT.STEER_LEFT) !== 0 ? 1 : 0);
}

// Hit-stop (SS-18): after a dead-center hit the ride holds its engine ticks for a moment. It counts
// down rendered-frame time, so a pause (which stops the frames) keeps the time left for after it.
// No tick is dropped: the held ticks simply run later, so the run, its inputs and its score are the
// same with or without a hold.

export function createHitStop() {
  let leftMs = 0;
  return {
    /** Hold for `ms` from now (a longer hold already running is kept). @param {number} ms */
    start(ms) {
      leftMs = Math.max(leftMs, ms);
    },
    /** True while holding. */
    holding() {
      return leftMs > 0;
    },
    /**
     * Spend a frame's time on the hold.
     * @param {number} deltaMs time since the last frame
     * @returns {number} the part of it left over for the engine (0 while the hold lasts)
     */
    consume(deltaMs) {
      const spent = Math.min(leftMs, Math.max(0, deltaMs));
      leftMs -= spent;
      return Math.max(0, deltaMs) - spent;
    },
  };
}

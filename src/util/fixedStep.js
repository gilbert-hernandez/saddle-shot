import { RULES } from '../config/rules.js';

// Turns rendered-frame time into whole engine ticks. The leftover is kept in "ms × ticks per second"
// units, so 1000 of them make one tick and 1/60 s never needs rounding. Outside the core, so it may
// take Phaser's fractional frame times.

/**
 * @param {number} [maxTicks] the most ticks one frame may run; time past that is dropped
 * @param {number} [ticksPerSecond]
 */
export function createFixedStep(maxTicks = RULES.maxTicksPerFrame, ticksPerSecond = RULES.ticksPerSecond) {
  let leftover = 0;
  return {
    /**
     * @param {number} deltaMs time since the last frame
     * @returns {number} how many ticks to run now
     */
    advance(deltaMs) {
      leftover += Math.max(0, deltaMs) * ticksPerSecond;
      const ticks = Math.floor(leftover / 1000);
      if (ticks > maxTicks) {
        leftover = 0;
        return maxTicks;
      }
      leftover -= ticks * 1000;
      return ticks;
    },
    /** Forget any leftover time, e.g. after a pause. */
    reset() {
      leftover = 0;
    },
  };
}

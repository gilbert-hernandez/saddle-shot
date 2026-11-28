// Rules tunables: everything the engine (src/core/) reads. Pure and import-free, integers only, so
// the same values give the same run in every browser and in Node.
//
// Units: positions are sub-pixels (1/256 px) and speeds are sub-pixels per tick, at 60 ticks a
// second. Times are in ticks.

/** Rises with any change that affects scores or bot behavior. Scores compare only within one. */
export const RULES_VERSION = 1;

export const SUB = 256;

export const RULES = {
  ticksPerSecond: 60,
  // Playfield: 11 tiles of 32 px; the 3 middle ones are the trail, the rest are verges.
  tile: 32,
  columns: 11,
  trailColumns: 3,
  rider: {
    // Half the horse's width, in px. Its center stays this far inside the trail edges.
    halfWidth: 10,
  },
  // Forward speed per pace (sub-px per tick): 90, 135 and 180 px/s. A run starts at Trot.
  paces: ['trot', 'canter', 'gallop'],
  paceSpeeds: [384, 576, 768],
  // How fast the forward speed moves toward the pace's speed (sub-px per tick, per tick).
  paceEasing: 8,
  steer: {
    acceleration: 48, // sub-px per tick, per tick, while a direction is held
    friction: 64, // sub-px per tick, per tick, once released
    maxSpeed: 512, // sub-px per tick (120 px/s)
  },
  jump: {
    airTicks: 36,
    peakHeight: 16, // px
    cooldownTicks: 12,
  },
  // The most ticks one rendered frame may run; time past that is dropped.
  maxTicksPerFrame: 5,
};

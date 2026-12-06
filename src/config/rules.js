// Rules tunables: everything the engine (src/core/) reads. Pure and import-free, integers only, so
// the same values give the same run in every browser and in Node.
//
// Units: positions are sub-pixels (1/256 px) and speeds are sub-pixels per tick, at 60 ticks a
// second. Times are in ticks.

/**
 * Rises with any change that affects scores or bot behavior. Scores compare only within one.
 * 5 (SS-12): rivals ride at their day's speed, and Days 2-7 draw from a day-mixed RNG.
 * 6 (SS-13): run scores include each day's Bonus Range, and Day 7 is won after its range.
 * 7 (SS-18): the juice-and-balance pass: obstacle boxes fitted to the art, and days, crowd, special
 *   targets and the Bonus Range tuned with the balancing bot and playtests.
 */
export const RULES_VERSION = 7;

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
  // What a valid course is (SS-4), in 32 px rows. Set for Gallop, the hardest case: about 3 px a
  // tick forward and at most 2 px a tick sideways.
  course: {
    seamRows: 2, // rows at both ends of a segment with no obstacle on the trail, so any two join
    laneChangeRows: 2, // clear rows both lanes need for a one-column move (32 px takes ~1.5 rows)
    jumpGapRows: 5, // rows between jumps on one route (air plus cooldown is 48 ticks, ~4.5 rows)
    // Rows between targets on the same side. Checked against draw time in SS-6 and kept: at Gallop,
    // a shot to the inner verge column plus the reload fits in 3 rows; outer ones need a slower pace.
    targetGapRows: 3,
  },
  // Obstacles (SS-5). A box is in px: halfWidth either side of the column's center, and bottom..top
  // measured up from the start of the object's first row. The rider's box is front/back of its
  // distance. SS-18: fitted to david's art, about 2 px inside what any frame of the strip draws, so
  // near misses read as fair (art extents in the comments: halfWidth, bottom..top).
  obstacles: {
    // Rows either side of the rider searched for collisions: enough for the fastest rival in the day
    // table, which can still overlap the rider rows past its written row (SS-12; checked in tests).
    lookRows: 6,
    rider: { halfWidth: 10, front: 12, back: 12 },
    boxes: {
      hay: { halfWidth: 12, bottom: 7, top: 22 }, // art 14, 5..24
      fence: { halfWidth: 14, bottom: 14, top: 19 }, // art 16, 12..21
      barrel: { halfWidth: 12, bottom: 4, top: 26 }, // art 14, 2..28
      cart: { halfWidth: 13, bottom: 2, top: 61 }, // art 15, 0..63
      mud: { halfWidth: 13, bottom: 6, top: 25 }, // art 15, 4..27
      squire: { halfWidth: 10, bottom: 7, top: 22 }, // art 16 with its arms out, 5..24
      chicken: { halfWidth: 6, bottom: 11, top: 19 }, // art 8, 9..21
      pig: { halfWidth: 12, bottom: 9, top: 22 }, // art 16, 7..24
      rival: { halfWidth: 9, bottom: 2, top: 46 }, // art 11, 0..48
    },
    // Crossers run sideways num/den px for each px the rider moves forward.
    cross: {
      chicken: { num: 1, den: 2 },
      pig: { num: 1, den: 3 },
    },
    // A rival covers num/den of the ground the rider does, and moves one column across while the
    // rider is between cutStartRows and cutEndRows short of meeting it. num/den here is the default
    // for test fixtures: built courses give each rival its day's speed from the day table (SS-12).
    rival: { num: 1, den: 2, cutStartRows: 6, cutEndRows: 3 },
  },
  mud: {
    speed: 256, // the forward speed cap on mud, sub-px per tick (60 px/s, below Trot)
  },
  crash: {
    ticks: 45, // frozen after a crash
    respawnRows: 3, // how far back the rider restarts
    safeTicks: 90, // invulnerable after respawning, and until clear of obstacles
  },
  // Lives (SS-5). A tournament (SS-12) carries them from day to day; a clean course (no crash) adds
  // one, up to max.
  horseshoes: {
    start: 3,
    max: 5,
  },
  // The bow (SS-6). Draw time sets the range sideways from the rider, linearly from minRange at
  // minDrawTicks to maxRange at fullDrawTicks (px). An arrow flies sideways at arrowSpeed (sub-px per
  // tick) and keeps the rider's forward speed at release. Past full draw the aim wobbles by
  // num/den px per extra tick, up to max px, drawn from the run RNG at release.
  bow: {
    minDrawTicks: 6, // a shorter draw cancels and keeps the arrow
    fullDrawTicks: 40,
    reloadTicks: 18,
    minRange: 40,
    maxRange: 200,
    arrowSpeed: 1536, // 6 px per tick
    wobble: { num: 1, den: 3, max: 24 },
  },
  quiver: {
    start: 12,
    max: 12,
  },
  // Pickups: what each gives and its box (px, measured like obstacle boxes).
  pickups: {
    arrowBundle: { arrows: 6, box: { halfWidth: 8, bottom: 8, top: 24 } },
  },
  // Targets (SS-7): circles centered on their tile, radius and dead-center radius in px, 10 rings of
  // equal width. A target with no hits is missed once the rider is missRows rows past its center;
  // tests/core/targets.test.js checks that's far enough that a missed target can't be hit after.
  // Each ring scores its number times the kind's value (SS-11: pennants are worth 2 per ring).
  // Special targets (SS-11): a swinging target moves along the course around its tile center by up
  // to amplitudePx, once every periodTicks; a cart target rolls travelRows rows either way along its
  // column at speed sub-px per tick; a carried target waits until the rider is rideRows rows short of
  // it, then rides up its verge covering num/den of the rider's ground. Starting values; tuned in SS-18.
  targets: {
    kinds: {
      targetLarge: { radius: 16, deadCenter: 1, value: 1 },
      targetSmall: { radius: 12, deadCenter: 1, value: 1 },
      pennant: { radius: 8, deadCenter: 1, value: 2 },
      targetSwing: { radius: 12, deadCenter: 1, value: 1 },
      targetCart: { radius: 14, deadCenter: 1, value: 1 },
      targetCarried: { radius: 12, deadCenter: 1, value: 1 },
    },
    rings: 10,
    missRows: 6,
    swing: { periodTicks: 96, amplitudePx: 8 },
    cart: { travelRows: 2, speed: 128 },
    carried: { num: 1, den: 2, rideRows: 8 },
  },
  // Points: ring points (10 inner .. 1 outer) plus the dead-center bonus, times the multiplier for
  // the pace the arrow was fired at (num/den, rounded down).
  scoring: {
    deadCenterBonus: 5,
    pace: {
      trot: { num: 1, den: 1 },
      canter: { num: 3, den: 2 },
      gallop: { num: 2, den: 1 },
    },
  },
  // The Crowd (SS-10). Each target hit in ring innerRing or better adds one to the meter (0..full);
  // the crowd multiplier is 1 + meter / levelEvery, rounded down, up to x5. A crash
  // and a penalty object hit drop it. Penalty objects (spectators, heralds, royal banners) are circles
  // of radius px centered on their tile; an arrow landing in one (and on no target) costs `points`
  // (never below a score of 0) and `drop` meter. A full meter calls a Royal Volley: the next release
  // fires three arrows, spreadPx px apart along the course, then the meter falls to meterAfter.
  // Starting values; tuned in SS-18.
  crowd: {
    innerRing: 5,
    full: 12,
    levelEvery: 3,
    maxLevel: 5,
    drops: { crash: 6 },
    penalties: {
      spectator: { radius: 10, points: 20, drop: 3 },
      herald: { radius: 10, points: 30, drop: 6 },
      banner: { radius: 10, points: 50, drop: 12 },
    },
    volley: { spreadPx: 16, meterAfter: 6 },
  },
  // The Bonus Range (SS-13): a range ends when timeTicks have run (18 s), when the rider crosses its
  // finish line, or on a crash, which costs no horseshoe. Crossing the line in time adds finishBonus
  // points. The clock is set so a Trot can't reach the end of any range and a Canter always can
  // (checked against the range table in tests/core/range.test.js). Starting values; tuned in SS-18.
  range: {
    timeTicks: 1080,
    finishBonus: 200,
  },
  // The most ticks one rendered frame may run; time past that is dropped.
  maxTicksPerFrame: 5,
};

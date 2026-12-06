// Drawing-only tunables for the course view (SS-8). Nothing here affects the engine or scores.
export const VIEW = {
  camera: {
    // Time constant of the camera's ease to a new pace height, ms (about 63% of the way per easeMs).
    easeMs: 250,
  },
  rider: {
    // Frames per second of each pace's strip.
    frameRate: { trot: 6, canter: 9, gallop: 12 },
    jumpFrameRate: 10,
    crashFrameRate: 8, // david's SS-22 timing (SS-18)
    // How long the shoot strip shows after a release, ms.
    shootMs: 160,
    // Extra scale per px of jump height (1/64: +25% at the 16 px peak).
    jumpScale: 1 / 64,
    // The shadow under the rider (SS-17): offset from the rider's ground position, px.
    shadowOffset: { x: 0, y: 2 },
  },
  marks: {
    stuck: 48, // most stuck-arrow marks kept; the oldest is reused
    hits: 64, // most hit marks kept on targets
  },
  popup: {
    ms: 600,
    rise: 16,
    color: '#ffffff',
    deadCenterColor: '#fde047',
    penaltyColor: '#f87171', // a penalty object hit's -N (SS-10)
    volleyColor: '#fbbf24', // ROYAL VOLLEY!
  },
  // Course object strips (SS-17): frames per second of each animated kind. A target cart's wheels turn
  // only while it rolls; a swinging target's frame follows its swing instead of a rate.
  objects: {
    frameRate: {
      squire: 8,
      chicken: 12,
      pig: 10,
      rival: 12,
      targetCarried: 12,
      spectator: 6,
      herald: 3,
      targetCart: 8,
    },
    // Verge objects drawn facing left (towards the trail from the right-hand verge): mirrored on the
    // left-hand verge so they face the trail too.
    facesLeft: ['herald'],
  },
  // The ground (SS-17): how many of the outermost columns on each side show the day's scenery, and
  // what each of them shows, outermost first. `tile` is the texture, `frames` the variants it may pick
  // from (all of them when left out) and `drawnFor` the side of the course an edge piece is drawn for:
  // on the other side it is mirrored. A scenery with fewer columns than sceneryColumns repeats its
  // innermost one.
  ground: {
    sceneryColumns: 2,
    scenery: {
      // Grass, then the barrier (the lists).
      lists: [{ tile: 'tile_grass' }, { tile: 'tile_lists' }],
      // Thatched eaves at the edge of the screen (drawn on the right of the tile), then the lane
      // with its wattle fence against the grass (drawn for the left-hand verge).
      village: [
        { tile: 'tile_village', frames: [3], drawnFor: 'right' },
        { tile: 'tile_village', frames: [2], drawnFor: 'left' },
      ],
      // The curtain wall at the edge of the screen (drawn for the left-hand verge), then flagstones and
      // raked gravel.
      castle: [
        { tile: 'tile_castle', frames: [2], drawnFor: 'left' },
        { tile: 'tile_castle', frames: [0, 1] },
      ],
    },
  },
  // Impact effects (SS-17): frames per second of each, and how many of each can play at once.
  fx: { frameRate: { fx_hit: 20, fx_bullseye: 16, fx_splash: 14 }, pool: 6 },
  // Juice (SS-18). Drawing only: none of it changes a tick, an input or a score. Shakes and hit-stops
  // are skipped while the browser prefers reduced motion.
  juice: {
    // The course camera's shake on a crash: how long, ms, and how strong (a share of the view).
    shake: { ms: 200, intensity: 0.01 },
    // How long the ride holds its ticks after a dead-center hit, ms. The held ticks run afterwards.
    hitStopMs: 80,
    // The streak behind an arrow in flight: a point every ticksPerSegment ticks back, up to segments
    // segments, fading from `alpha` at the arrow to nothing; line width px, colour.
    trail: { segments: 4, ticksPerSegment: 2, alpha: 0.6, width: 2, color: 0xfff4dc },
    // A crowd level-up: spectators play their strip rateScale times faster for ms, and the HUD's
    // crowd text and meter flash for flashMs.
    cheer: { rateScale: 2, ms: 1000, flashMs: 400 },
  },
  // Picks tile variants and animation start frames (SS-17): any odd constant; change it to reshuffle.
  hashSeed: 0x9e3779b1,
  // The Royal Volley flourish over the rider (SS-10).
  volley: { frameRate: 12 },
  // Height of an arrow's drawn arc at mid-flight, px.
  arcPx: 12,
  // Missed targets are drawn at this alpha.
  missedAlpha: 0.5,
  aim: {
    ringColor: 0xfde047,
    ringAlpha: 0.8,
    clampedAlpha: 0.4, // marker alpha when the landing is off the playfield
  },
  // Objects this far outside the camera's view are hidden, px.
  cullMargin: 32,
  // Draw order, back to front. The dev labels sit above all of these.
  depth: {
    ground: 0,
    objects: 1,
    marks: 2,
    fx: 2.5,
    shadow: 2.75,
    rider: 3,
    arrows: 4,
    aim: 5,
    flourish: 6,
    popups: 7,
    label: 100,
  },
};

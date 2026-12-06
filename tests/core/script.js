// A fixed 3,600-tick input script (one minute), shared by the Node determinism test and the browser
// test. Plain data, no imports, so the browser can load it as is. Bits match src/core/input.js.

const L = 1;
const R = 2;
const SPUR = 4;
const REIN = 8;
const DRAW_L = 16;
const DRAW_R = 32;
const JUMP = 64;

// [mask, ticks] pairs, repeated until 3,600 ticks.
const PATTERN = [
  [0, 30],
  [R, 50],
  [R | SPUR, 2],
  [R, 40],
  [JUMP, 3],
  [0, 20],
  [L | DRAW_L, 70],
  [L | JUMP, 5],
  [SPUR, 1],
  [0, 15],
  [L | R, 20],
  [DRAW_R, 45],
  [R | JUMP, 4],
  [REIN, 2],
  [0, 10],
  [REIN | SPUR, 1],
  [L, 90],
  [JUMP, 1],
  [0, 1],
  [JUMP, 1],
  [REIN, 1],
  [0, 40],
];

/** @param {boolean} [withDraw] keep the draw bits (false strips them) */
export function inputScript(withDraw = true) {
  const masks = [];
  while (masks.length < 3600) {
    for (const [mask, ticks] of PATTERN) {
      for (let i = 0; i < ticks && masks.length < 3600; i += 1) {
        masks.push(withDraw ? mask : mask & ~(DRAW_L | DRAW_R));
      }
    }
  }
  return masks;
}

export const SCRIPT_SEED = 12345;

// The final-state fingerprint of SCRIPT_SEED + inputScript(), recorded on purpose. When a rules
// change moves it, bump RULES_VERSION if scores or bot behavior changed, then update this value.
// SS-9: the run gained `finished` (rules version 2).
// SS-10: the run gained `crowd`, and arrows carry the crowd multiplier (rules version 3).
// SS-11: special targets (rules version 4); only the recorded rules version moved it.
// SS-12: tournament, faster rivals (rules version 5); only the recorded rules version moved it.
// SS-13: Bonus Range (rules version 6); only the recorded rules version moved it.
// SS-18: obstacle boxes fitted to the art (rules version 7).
export const SCRIPT_FINGERPRINT = 3517086952;

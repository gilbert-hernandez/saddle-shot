// What each character in a segment means. Data only.
//
//   kind       the object's name, used by later tickets and the scene
//   category   'obstacle' and 'pickup' go on the trail; 'target' and 'penalty' go on the verges
//   rows       how many 32 px rows it covers, upward from where it's written
//   blocks     the rider can't pass through it, on the ground or in the air (a crash)
//   jump       the rider must be in the air to pass it (a crash on the ground)
//   moves      null for a still object; 'cross' runs sideways across the trail, 'rival' rides up
//              the trail and cuts one lane across. A moving obstacle is written at the tile where the
//              rider meets it, and the course builder gives it a direction (SS-5). Moving targets
//              (SS-11): 'swing' swings along the course on its post, 'roll' rolls up and down its
//              verge column, 'carried' is a rival riding up the verge (written where the rider meets
//              it). The builder gives swinging and rolling targets a phase.
//   footprint  for a moving object, the tiles it can crash the rider on, as [rows, columns] from the
//              tile it's written on, for one moving right; mirrored for one moving left. Checked
//              against the real engine by tests/core/agreement.test.js. A rival's rows come from its
//              speed (SS-12): the checker stretches its footprint over every row the rider can be in
//              while they overlap (courseCheck.js).
//
// '.' is an empty tile. Special targets (SS-11) use capital letters, like the target butt T.

/** @typedef {'obstacle' | 'pickup' | 'target' | 'penalty'} Category */

/** @typedef {'cross' | 'rival' | 'swing' | 'roll' | 'carried'} Motion */

/**
 * @typedef {object} Symbol
 * @property {string} kind
 * @property {Category} category
 * @property {number} rows
 * @property {boolean} blocks
 * @property {boolean} jump
 * @property {Motion | null} moves
 * @property {[number, number][] | null} footprint
 */

export const EMPTY = '.';

/**
 * @param {string} kind
 * @param {Category} category
 * @param {Partial<Symbol>} [extra]
 * @returns {Symbol}
 */
const symbol = (kind, category, extra = {}) => ({
  kind,
  category,
  rows: 1,
  blocks: false,
  jump: false,
  moves: null,
  footprint: null,
  ...extra,
});

/** A crosser can catch a rider in the lane it runs into, just after the meeting row. */
const CROSS_FOOTPRINT = /** @type {[number, number][]} */ ([
  [0, 0],
  [0, 1],
  [1, 1],
]);

/**
 * A rival blocks its own column. It is slower than the rider, so it stays alongside for a few rows
 * past the meeting row: how many depends on its speed, so the checker adds those rows (SS-12).
 */
const RIVAL_FOOTPRINT = /** @type {[number, number][]} */ ([[0, 0]]);

/** @type {Record<string, Symbol>} */
export const LEGEND = {
  h: symbol('hay', 'obstacle', { jump: true }),
  f: symbol('fence', 'obstacle', { jump: true }),
  b: symbol('barrel', 'obstacle', { blocks: true }),
  c: symbol('cart', 'obstacle', { rows: 2, blocks: true }),
  q: symbol('squire', 'obstacle', { blocks: true }),
  '~': symbol('mud', 'obstacle'),
  k: symbol('chicken', 'obstacle', { jump: true, moves: 'cross', footprint: CROSS_FOOTPRINT }),
  p: symbol('pig', 'obstacle', { blocks: true, moves: 'cross', footprint: CROSS_FOOTPRINT }),
  r: symbol('rival', 'obstacle', { blocks: true, moves: 'rival', footprint: RIVAL_FOOTPRINT }),
  a: symbol('arrowBundle', 'pickup'),
  T: symbol('targetLarge', 'target'),
  t: symbol('targetSmall', 'target'),
  P: symbol('pennant', 'target'),
  S: symbol('targetSwing', 'target', { moves: 'swing' }),
  C: symbol('targetCart', 'target', { rows: 2, moves: 'roll' }),
  R: symbol('targetCarried', 'target', { moves: 'carried' }),
  s: symbol('spectator', 'penalty'),
  e: symbol('herald', 'penalty'),
  n: symbol('banner', 'penalty'),
};

/** Kind → symbol, for printing a course back as ASCII. */
export const SYMBOL_OF = Object.fromEntries(Object.entries(LEGEND).map(([char, { kind }]) => [kind, char]));

/** Kind → legend entry. */
export const BY_KIND = Object.fromEntries(Object.values(LEGEND).map((entry) => [entry.kind, entry]));

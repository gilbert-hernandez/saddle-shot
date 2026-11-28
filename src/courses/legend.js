// What each character in a segment means. Data only.
//
//   kind      the object's name, used by later tickets and the scene
//   category  'obstacle' and 'pickup' go on the trail; 'target' and 'penalty' go on the verges
//   rows      how many 32 px rows it covers, upward from where it's written
//   blocks    the rider can't pass through it (a crash, SS-5)
//   jump      the rider must jump it (a crash otherwise, SS-5)
//
// '.' is an empty tile. SS-5 and SS-11 add moving objects and pennants here.

/** @typedef {'obstacle' | 'pickup' | 'target' | 'penalty'} Category */

/** @typedef {{kind: string, category: Category, rows: number, blocks: boolean, jump: boolean}} Symbol */

export const EMPTY = '.';

/** @type {Record<string, Symbol>} */
export const LEGEND = {
  h: { kind: 'hay', category: 'obstacle', rows: 1, blocks: false, jump: true },
  f: { kind: 'fence', category: 'obstacle', rows: 1, blocks: false, jump: true },
  b: { kind: 'barrel', category: 'obstacle', rows: 1, blocks: true, jump: false },
  c: { kind: 'cart', category: 'obstacle', rows: 2, blocks: true, jump: false },
  '~': { kind: 'mud', category: 'obstacle', rows: 1, blocks: false, jump: false },
  a: { kind: 'arrowBundle', category: 'pickup', rows: 1, blocks: false, jump: false },
  T: { kind: 'targetLarge', category: 'target', rows: 1, blocks: false, jump: false },
  t: { kind: 'targetSmall', category: 'target', rows: 1, blocks: false, jump: false },
  s: { kind: 'spectator', category: 'penalty', rows: 1, blocks: false, jump: false },
  e: { kind: 'herald', category: 'penalty', rows: 1, blocks: false, jump: false },
  n: { kind: 'banner', category: 'penalty', rows: 1, blocks: false, jump: false },
};

/** Kind → symbol, for printing a course back as ASCII. */
export const SYMBOL_OF = Object.fromEntries(Object.entries(LEGEND).map(([symbol, { kind }]) => [kind, symbol]));

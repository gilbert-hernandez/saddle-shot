import { RULES } from '../config/rules.js';
import { EMPTY, LEGEND } from '../courses/legend.js';

// Reading segments and checking that a segment or a whole course is fair. A grid is a column of 32 px
// rows: row 0 is the first row the rider meets. Segments are written top row first, as on screen, so
// errors about a segment count rows the way they're written (1 = top line).

/**
 * @typedef {object} Placed one object in a grid
 * @property {string} kind
 * @property {import('../courses/legend.js').Category} category
 * @property {number} col tile column, 0..10
 * @property {number} row the row it starts on (its bottom end)
 * @property {number} rows how many rows it covers
 */

/**
 * @typedef {object} Grid
 * @property {string} name segment id, or 'Day n' for a course
 * @property {boolean} segment true for a segment (seams are checked, rows named as written)
 * @property {number} height rows
 * @property {Placed[]} objects sorted by row, then column
 */

/** @typedef {{id: string, tier: number, rows: string[]}} Segment */

/** The trail's first and last column (inclusive). */
export function trailColumns() {
  const first = Math.floor((RULES.columns - RULES.trailColumns) / 2);
  return { first, last: first + RULES.trailColumns - 1 };
}

/** @param {number} col */
function onTrail(col) {
  const { first, last } = trailColumns();
  return col >= first && col <= last;
}

/** @param {{row: number, col: number}} a @param {{row: number, col: number}} b */
export function byRowThenCol(a, b) {
  return a.row - b.row || a.col - b.col;
}

/**
 * Read a segment's ASCII rows into a grid. Throws on a row of the wrong width or an unknown symbol,
 * since nothing else can be checked then.
 * @param {Segment} segment
 * @returns {Grid}
 */
export function parseSegment(segment) {
  const { id, rows } = segment;
  if (!Array.isArray(rows) || rows.length === 0) throw new Error(`Segment ${id}: no rows`);
  const height = rows.length;
  /** @type {Placed[]} */
  const objects = [];
  rows.forEach((line, i) => {
    const where = `Segment ${id}, row ${i + 1}`;
    if (typeof line !== 'string' || line.length !== RULES.columns) {
      throw new Error(`${where}: must be ${RULES.columns} characters, got ${JSON.stringify(line)}`);
    }
    for (let col = 0; col < line.length; col += 1) {
      const char = line[col];
      if (char === EMPTY) continue;
      const symbol = LEGEND[char];
      if (!symbol) throw new Error(`${where}: unknown symbol ${JSON.stringify(char)} in column ${col + 1}`);
      objects.push({ kind: symbol.kind, category: symbol.category, col, row: height - 1 - i, rows: symbol.rows });
    }
  });
  return { name: id, segment: true, height, objects: objects.sort(byRowThenCol) };
}

/** A legend entry by kind. */
const BY_KIND = Object.fromEntries(Object.values(LEGEND).map((symbol) => [symbol.kind, symbol]));

/**
 * Everything wrong with a grid: placement, overlaps, seams, target spacing, and whether the rider can
 * get through. An empty list means it's valid.
 * @param {Grid} grid
 * @returns {string[]}
 */
export function validateGrid(grid) {
  const { name, height, objects } = grid;
  const { seamRows, targetGapRows } = RULES.course;
  /** @param {number} row */
  const at = (row) => (grid.segment ? `row ${height - row}` : `row ${row}`);
  /** @type {string[]} */
  const problems = [];

  // Placement and overlaps. cells[row][col] is the object covering that tile.
  /** @type {(Placed | undefined)[][]} */
  const cells = Array.from({ length: height }, () => []);
  for (const object of objects) {
    const { kind, category, col, row, rows } = object;
    const trail = category === 'obstacle' || category === 'pickup';
    if (trail !== onTrail(col)) {
      problems.push(
        `${name}: ${kind} at ${at(row)}, column ${col + 1} must be ${trail ? 'on the trail' : 'on a verge'}`,
      );
    }
    if (row + rows > height) {
      problems.push(`${name}: ${kind} at ${at(row)}, column ${col + 1} runs past the top`);
    }
    for (let r = row; r < Math.min(height, row + rows); r += 1) {
      const other = cells[r][col];
      if (other) {
        problems.push(
          `${name}: ${other.kind} at ${at(other.row)} and ${kind} at ${at(row)} overlap in column ${col + 1}`,
        );
      } else {
        cells[r][col] = object;
      }
    }
  }

  // Seams: segment ends stay clear so any two segments join.
  if (grid.segment) {
    for (const { kind, category, col, row, rows } of objects) {
      if (category !== 'obstacle') continue;
      if (row < seamRows || row + rows > height - seamRows) {
        problems.push(`${name}: ${kind} at ${at(row)}, column ${col + 1} is in the first or last ${seamRows} rows`);
      }
    }
  }

  // Targets on one side need time between them.
  for (const side of ['left', 'right']) {
    const rows = objects
      .filter((o) => o.category === 'target' && o.col < trailColumns().first === (side === 'left'))
      .map((o) => o.row);
    for (let i = 1; i < rows.length; i += 1) {
      if (rows[i] - rows[i - 1] < targetGapRows) {
        problems.push(
          `${name}: ${side} targets at ${at(rows[i - 1])} and ${at(rows[i])} are closer than ${targetGapRows} rows`,
        );
      }
    }
  }

  const blocked = findBlockage(height, cells);
  if (blocked) problems.push(`${name}: no way through at ${at(blocked.row)}${blocked.detail(at)}`);
  return problems;
}

/**
 * Search for a route up the trail, using the rider's limits at Gallop: one lane wide, never into a
 * blocking obstacle, jumps at least jumpGapRows apart, and a one-column move only where both lanes
 * have no obstacle for laneChangeRows rows. Rows outside the grid count as clear.
 * @param {number} height
 * @param {(Placed | undefined)[][]} cells
 * @returns {null | {row: number, detail: (at: (row: number) => string) => string}} null if a route exists
 */
function findBlockage(height, cells) {
  const { jumpGapRows: gap, laneChangeRows: change } = RULES.course;
  const { first, last } = trailColumns();
  /** @param {number} row @param {number} col */
  const cell = (row, col) => {
    const object = row >= 0 && row < height ? cells[row][col] : undefined;
    if (!object || object.category !== 'obstacle') return 'clear';
    const { blocks, jump } = BY_KIND[object.kind];
    return blocks ? 'block' : jump ? 'jump' : 'ground';
  };

  // A state is [row, col, rows since the last jump (capped at the gap)]. The rider starts below row 0.
  /** @type {[number, number, number][]} */
  const queue = [];
  const seen = new Set();
  /** @param {number} row @param {number} col @param {number} since */
  const visit = (row, col, since) => {
    const key = `${row},${col},${since}`;
    if (!seen.has(key)) {
      seen.add(key);
      queue.push([row, col, since]);
    }
  };
  for (let col = first; col <= last; col += 1) visit(-1, col, gap);

  let furthest = -1;
  /** @type {number[]} rows of jumps refused for being too close, at the furthest stop */
  let tooClose = [];
  for (let i = 0; i < queue.length; i += 1) {
    const [row, col, since] = queue[i];
    if (row >= height - 1) return null;
    if (row > furthest) {
      furthest = row;
      tooClose = [];
    }

    // Straight on.
    const next = cell(row + 1, col);
    if (next === 'jump') {
      if (since + 1 >= gap) visit(row + 1, col, 0);
      else if (row === furthest) tooClose = [row + 1 - since - 1, row + 1];
    } else if (next !== 'block') {
      visit(row + 1, col, Math.min(gap, since + 1));
    }

    // One column across, over the next `change` rows, both lanes clear of obstacles.
    for (const to of [col - 1, col + 1]) {
      if (to < first || to > last) continue;
      let clear = true;
      for (let r = row + 1; r <= row + change && clear; r += 1) {
        clear = cell(r, col) === 'clear' && cell(r, to) === 'clear';
      }
      if (clear) visit(row + change, to, Math.min(gap, since + change));
    }
  }
  const [jumpA, jumpB] = tooClose;
  return {
    row: furthest + 1,
    detail: (at) => (tooClose.length ? ` (jumps at ${at(jumpA)} and ${at(jumpB)} are too close)` : ''),
  };
}

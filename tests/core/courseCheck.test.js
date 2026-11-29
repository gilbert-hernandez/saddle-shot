import { describe, expect, it } from 'vitest';
import { FASTEST_RIVAL, footprintTiles, parseSegment, trailColumns, validateGrid } from '../../src/core/courseCheck.js';
import { LEGEND } from '../../src/courses/legend.js';

// Segment fixtures are written as on screen: top line first, rider enters from the bottom.
// Columns 0-3 and 7-10 are verges; 4-6 (the middle three characters of `....xxx....`) is the trail.

const grid = (rows, id = 'test') => parseSegment({ id, tier: 1, rows });
const problems = (rows) => validateGrid(grid(rows));

describe('parseSegment', () => {
  it('reads rows bottom-up, so row 0 is the last line', () => {
    const g = grid([
      '...........', //
      '...........',
      'T...h......',
      '.....a....s',
      '...........',
      '...........',
    ]);
    expect(g.height).toBe(6);
    expect(g.segment).toBe(true);
    expect(g.objects).toEqual([
      { kind: 'arrowBundle', category: 'pickup', col: 5, row: 2, rows: 1 },
      { kind: 'spectator', category: 'penalty', col: 10, row: 2, rows: 1 },
      { kind: 'targetLarge', category: 'target', col: 0, row: 3, rows: 1 },
      { kind: 'hay', category: 'obstacle', col: 4, row: 3, rows: 1 },
    ]);
  });

  it('writes a cart once, at its bottom row, covering two rows', () => {
    const g = grid(['...........', '...........', '...........', '....c......', '...........', '...........']);
    expect(g.objects).toEqual([{ kind: 'cart', category: 'obstacle', col: 4, row: 2, rows: 2 }]);
    expect(validateGrid(g)).toEqual([]);
  });

  it('rejects a row of the wrong width, naming the segment and row', () => {
    expect(() => grid(['...........', '..........'], 'short')).toThrow(/Segment short, row 2: must be 11 characters/);
  });

  it('rejects an unknown symbol, naming the segment, row and character', () => {
    expect(() => grid(['...........', '....X......'], 'odd')).toThrow(/Segment odd, row 2: unknown symbol "X"/);
  });

  it('rejects a segment with no rows', () => {
    expect(() => grid([], 'empty')).toThrow(/Segment empty: no rows/);
  });

  it('knows the trail columns', () => {
    expect(trailColumns()).toEqual({ first: 4, last: 6 });
  });
});

describe('validateGrid: placement', () => {
  const pad = ['...........', '...........'];

  it('accepts a well-formed segment', () => {
    expect(problems([...pad, 'T...h.....t', '...........', '.s...a..e..', ...pad])).toEqual([]);
  });

  it('rejects a barrel on a verge', () => {
    expect(problems([...pad, '..b........', ...pad])).toEqual(['test: barrel at row 3, column 3 must be on the trail']);
  });

  it('rejects a target on the trail', () => {
    expect(problems([...pad, '.....T.....', ...pad])).toEqual([
      'test: targetLarge at row 3, column 6 must be on a verge',
    ]);
  });

  it('rejects a cart running into another object', () => {
    expect(problems([...pad, '....b......', '....c......', ...pad])).toContain(
      'test: cart at row 4 and barrel at row 3 overlap in column 5',
    );
  });

  it('rejects a cart running past the top', () => {
    expect(validateGrid({ ...grid(['....c......']), segment: false })).toContain(
      'test: cart at row 0, column 5 runs past the top',
    );
  });
});

describe('validateGrid: seams and spacing', () => {
  it('rejects an obstacle in the first or last seam rows', () => {
    expect(problems(['...........', '.....h.....', '...........', '...........', '...........'])).toEqual([
      'test: hay at row 2, column 6 is in the first or last 2 rows',
    ]);
    expect(problems(['...........', '...........', '...........', '.....~.....', '...........'])).toEqual([
      'test: mud at row 4, column 6 is in the first or last 2 rows',
    ]);
  });

  it('allows pickups and verge objects in the seams', () => {
    expect(problems(['T....a.....', '...........', '...........', '...........', '.....a....n'])).toEqual([]);
  });

  it('rejects targets too close on one side, but not on opposite sides', () => {
    expect(problems(['...........', 'T..........', '...........', '.T.........', '...........'])).toEqual([
      'test: left targets at row 4 and row 2 are closer than 3 rows',
    ]);
    expect(problems(['...........', 'T..........', '..........T', '...........'])).toEqual([]);
  });
});

describe('validateGrid: passability', () => {
  const pad = ['...........', '...........'];

  it('rejects a wall of barrels across the trail', () => {
    expect(problems([...pad, '....bbb....', ...pad])).toEqual(['test: no way through at row 3']);
  });

  it('accepts a row of hay with clear rows around it', () => {
    expect(problems([...pad, '....hhh....', ...pad])).toEqual([]);
  });

  it('accepts a cart blocking two lanes when the third is open', () => {
    expect(problems([...pad, '...........', '....cc.....', '...........', ...pad])).toEqual([]);
  });

  it('rejects jumps closer than the gap on the only route', () => {
    expect(problems([...pad, '....fff....', '...........', '...........', '....hhh....', ...pad])).toEqual([
      'test: no way through at row 3 (jumps at row 6 and row 3 are too close)',
    ]);
  });

  it('accepts jumps the gap apart', () => {
    const between = Array(4).fill('...........');
    expect(problems([...pad, '....fff....', ...between, '....hhh....', ...pad])).toEqual([]);
  });

  it('rejects a lane change without room, and accepts one with room', () => {
    // Only the left lane open, then only the middle one right after: no room to cross.
    expect(problems([...pad, '....b.b....', '.....bb....', ...pad])).toEqual(['test: no way through at row 3']);
    expect(problems([...pad, '....b.b....', '...........', '...........', '.....bb....', ...pad])).toEqual([]);
  });

  it('accepts a zig-zag through the trail', () => {
    const open = '...........';
    expect(
      problems([
        ...pad,
        '....b.b....',
        open,
        open,
        '....bb.....',
        open,
        open,
        '....b.b....',
        open,
        open,
        '.....bb....',
        ...pad,
      ]),
    ).toEqual([]);
  });

  it('lets the rider pass through mud and pickups but not change lanes on mud', () => {
    expect(problems([...pad, '....~a~....', ...pad])).toEqual([]);
    expect(problems([...pad, '......b....', '....~~.....', '....bb.....', ...pad])).toEqual([
      'test: no way through at row 3',
    ]);
  });

  it('names course rows from the start for a course grid', () => {
    const g = { ...grid([...pad, '....bbb....', ...pad]), name: 'Day 1', segment: false };
    expect(validateGrid(g)).toEqual(['Day 1: no way through at row 2']);
  });
});

describe('moving obstacles', () => {
  const pad = (...rows) => [
    '...........',
    '...........',
    '...........',
    ...rows,
    '...........',
    '...........',
    '...........',
  ];

  it('marks chicken, pig and rival as moving obstacles with footprints, and the moving targets without', () => {
    const moving = Object.values(LEGEND).filter((s) => s.moves && s.category === 'obstacle');
    expect(moving.map((s) => s.kind).sort()).toEqual(['chicken', 'pig', 'rival']);
    const targets = Object.values(LEGEND).filter((s) => s.moves && s.category === 'target');
    expect(targets.map((s) => s.kind).sort()).toEqual(['targetCarried', 'targetCart', 'targetSwing']);
    for (const symbol of Object.values(LEGEND)) {
      expect(Boolean(symbol.footprint)).toBe(Boolean(symbol.moves) && symbol.category === 'obstacle');
    }
    expect(LEGEND.P).toMatchObject({ kind: 'pennant', category: 'target', moves: null });
    expect(LEGEND.S).toMatchObject({ kind: 'targetSwing', moves: 'swing' });
    expect(LEGEND.C).toMatchObject({ kind: 'targetCart', rows: 2, moves: 'roll' });
    expect(LEGEND.R).toMatchObject({ kind: 'targetCarried', moves: 'carried', blocks: false, jump: false });
    expect(LEGEND.k).toMatchObject({ jump: true, blocks: false, moves: 'cross' });
    expect(LEGEND.p).toMatchObject({ blocks: true, moves: 'cross' });
    expect(LEGEND.r).toMatchObject({ blocks: true, moves: 'rival' });
    expect(LEGEND.q).toMatchObject({ kind: 'squire', blocks: true, moves: null });
  });

  it("blocks a rival's column for the rows its speed keeps it alongside, the fastest speed in a segment (SS-12)", () => {
    /** @type {import('../../src/core/courseCheck.js').Placed} */
    const rival = { kind: 'rival', category: 'obstacle', col: 5, row: 10, rows: 1, dir: 1 };
    const rows = (object) => footprintTiles(object).map((t) => t.row);
    expect(rows({ ...rival, ride: { num: 1, den: 2 } })).toEqual([9, 10, 11, 12, 13]);
    expect(rows({ ...rival, ride: { num: 2, den: 3 } })).toEqual([9, 10, 11, 12, 13, 14, 15]);
    expect(FASTEST_RIVAL).toEqual({ num: 2, den: 3 });
    expect(rows(rival)).toEqual(rows({ ...rival, ride: FASTEST_RIVAL }));
    expect(footprintTiles(rival).every((t) => t.col === 5)).toBe(true);
  });

  it('mirrors a footprint for a left-moving object and combines both without a direction', () => {
    /** @type {import('../../src/core/courseCheck.js').Placed} */
    const pig = { kind: 'pig', category: 'obstacle', col: 5, row: 10, rows: 1 };
    const key = (tiles) => tiles.map((t) => `${t.row},${t.col}`).sort();
    expect(key(footprintTiles({ ...pig, dir: 1 }))).toEqual(['10,5', '10,6', '11,6']);
    expect(key(footprintTiles({ ...pig, dir: -1 }))).toEqual(['10,4', '10,5', '11,4']);
    expect(key(footprintTiles(pig))).toEqual(
      key([...footprintTiles({ ...pig, dir: 1 }), ...footprintTiles({ ...pig, dir: -1 })]),
    );
    // Clipped to the trail.
    expect(key(footprintTiles({ ...pig, col: 6, dir: 1 }))).toEqual(['10,6']);
  });

  it('fails a segment where a pig closes the only lane, in either direction', () => {
    expect(problems(pad('....bbp....'))).toEqual([expect.stringMatching(/test: no way through at row 4/)]);
    expect(problems(pad('....bpb....'))).toHaveLength(1);
  });

  it('passes a pig with an open lane', () => {
    expect(problems(pad('......p....'))).toEqual([]);
  });

  it('checks a segment against both directions but a course against its own', () => {
    // A pig in column 7 running left would reach column 6 just past its row, closing the lane
    // beside the barrel; running right it leaves the trail.
    expect(problems(pad('....b.p....'))).toHaveLength(1);
    const objects = grid(pad('....b.p....')).objects.map((o) => (o.kind === 'pig' ? { ...o, dir: 1 } : o));
    const course = { name: 'Day 1', segment: false, height: 13, objects };
    expect(validateGrid(course)).toEqual([]);
    const left = objects.map((o) => (o.kind === 'pig' ? { ...o, dir: -1 } : o));
    expect(validateGrid({ ...course, objects: left })).toHaveLength(1);
  });

  it('lets the rider jump chickens across a row', () => {
    expect(problems(pad('....k.k....'))).toEqual([]);
  });

  it('keeps the rows a moving object reaches out of the seams', () => {
    // A rival reaches a row behind its own, so written on row 3 from the bottom it touches row 2.
    const rows = [
      '...........',
      '...........',
      '...........',
      '...........',
      '.....r.....',
      '...........',
      '...........',
    ];
    expect(problems(rows)).toEqual([expect.stringMatching(/rival at row 5, column 6 is in the first or last 2 rows/)]);
    expect(problems(rows.map((r) => r.replace('r', 'b')))).toEqual([]);
  });
});

describe('validateGrid: cart and carried targets (SS-11)', () => {
  // 14 rows; `line` is the written line (0 = top), so the row is 13 - line.
  const blank = () => Array.from({ length: 14 }, () => '...........');
  /** @param {[number, number, string][]} placed [line, col, symbol] */
  const rowsWith = (placed) => {
    const rows = blank();
    for (const [line, col, char] of placed) rows[line] = rows[line].slice(0, col) + char + rows[line].slice(col + 1);
    return rows;
  };

  it('accepts a cart and a carrier with clear columns', () => {
    expect(
      problems(
        rowsWith([
          [8, 9, 'C'],
          [8, 2, 'R'],
        ]),
      ),
    ).toEqual([]);
  });

  it('rejects a cart rolling into a spectator, naming both', () => {
    // The cart covers rows 5-6 and rolls over rows 3-8; the spectator is on row 8.
    expect(
      problems(
        rowsWith([
          [8, 9, 'C'],
          [5, 9, 's'],
        ]),
      ),
    ).toEqual(['test: targetCart at row 9 crosses spectator at row 6 in column 10']);
  });

  it('rejects a cart rolling past the segment', () => {
    expect(problems(rowsWith([[12, 9, 'C']]))).toEqual(['test: targetCart at row 13, column 10 moves past the bottom']);
  });

  it('rejects a carrier riding past the top of its segment', () => {
    // Written on row 7, a carrier is missed on row 14, past the top row 13.
    expect(problems(rowsWith([[6, 2, 'R']]))).toEqual(['test: targetCarried at row 7, column 3 moves past the top']);
  });

  it('rejects a carrier riding through a target in its column', () => {
    expect(
      problems(
        rowsWith([
          [8, 2, 'R'],
          [11, 2, 'T'],
        ]),
      ),
    ).toEqual(['test: targetCarried at row 9 crosses targetLarge at row 12 in column 3']);
  });

  it('never blocks the trail with a carrier next to it', () => {
    expect(
      problems(
        rowsWith([
          [8, 3, 'R'],
          [8, 4, 'b'],
          [8, 5, 'b'],
        ]),
      ),
    ).toEqual([]);
  });
});
